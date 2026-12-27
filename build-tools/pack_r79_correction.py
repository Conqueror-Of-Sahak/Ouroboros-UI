#!/usr/bin/env python3
"""Package a corrected R79 tree, retaining the five source parts and update scope.

Requires the baseline file/hash/part map and the previous cumulative update.
It never removes the previous archives or modifies supplied reference artwork.
"""
import argparse
import concurrent.futures
import hashlib
import json
import shutil
import zipfile
import zlib
from pathlib import Path


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def source_files(root):
    return sorted(p for p in root.rglob('*') if p.is_file()
                  and '__pycache__' not in p.parts
                  and p.suffix not in ('.pyc', '.pyo', '.tmp')
                  and not any(part.startswith('.pytest_cache') for part in p.parts))


def archive(target, root, names, prefix, hashes):
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED, compresslevel=6, allowZip64=True) as out:
        for relative in sorted(names):
            out.write(root / relative, prefix + relative)
    with zipfile.ZipFile(target) as check:
        if check.testzip() is not None:
            raise RuntimeError(f'CRC failure: {target.name}')
        for info in check.infolist():
            relative = info.filename[len(prefix):]
            h = hashlib.sha256()
            with check.open(info) as stream:
                for block in iter(lambda: stream.read(1024 * 1024), b''):
                    h.update(block)
            if h.hexdigest() != hashes[relative]:
                raise RuntimeError(f'Source hash mismatch: {relative}')
    return {'file': target.name, 'bytes': target.stat().st_size,
            'sha256': digest(target), 'files': len(names),
            'crcAndSourceHashesVerified': True}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, required=True)
    parser.add_argument('--baseline', type=Path, required=True)
    parser.add_argument('--previous-update', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    root, output = args.root.resolve(), args.output.resolve()
    if output == root or root in output.parents:
        raise ValueError('Deliveries must be outside the source tree')
    output.mkdir(parents=True, exist_ok=True)
    baseline = json.loads(args.baseline.read_text())['files']
    files = source_files(root)
    ledgers = {'SOURCE-MANIFEST.json', 'SOURCE-FILES-SHA256.json'}
    hashes = {str(p.relative_to(root)): digest(p) for p in files if str(p.relative_to(root)) not in ledgers}
    (root / 'SOURCE-FILES-SHA256.json').write_text(json.dumps(hashes, indent=2, sort_keys=True) + '\n')
    hashes['SOURCE-FILES-SHA256.json'] = digest(root / 'SOURCE-FILES-SHA256.json')
    manifest = json.loads((root / 'SOURCE-MANIFEST.json').read_text())
    manifest['files'] = [{'path': name, 'bytes': (root / name).stat().st_size, 'sha256': sha}
                         for name, sha in sorted(hashes.items())]
    manifest['file_count'] = len(hashes) + 1
    manifest['hash_scope'] = 'Complete current source tree except this manifest and temporary Python/compiler caches. All five source parts reconstruct this tree.'
    (root / 'SOURCE-MANIFEST.json').write_text(json.dumps(manifest, indent=2) + '\n')
    hashes['SOURCE-MANIFEST.json'] = digest(root / 'SOURCE-MANIFEST.json')
    changed = sorted(name for name, sha in hashes.items() if name not in baseline or baseline[name]['sha256'] != sha)
    missing = sorted(set(baseline) - set(hashes))
    if missing:
        raise ValueError(f'Baseline source files were unexpectedly removed: {missing}')

    part_names = [f'Ouroboros_UI_R79_Weathered_Silver_Source_Part_{i:02d}_of_05.zip' for i in range(1, 6)]
    groups = {name: [] for name in part_names}
    sizes = {name: 0 for name in part_names}
    for name in sorted(hashes):
        if name in baseline:
            owner = Path(baseline[name]['archive']).name
            groups[owner].append(name)
            sizes[owner] += (root / name).stat().st_size
    for name in sorted(set(hashes) - set(baseline), key=lambda n: -(root / n).stat().st_size):
        owner = min(part_names, key=lambda p: sizes[p])
        groups[owner].append(name)
        sizes[owner] += (root / name).stat().st_size
    # Balance compressed bytes, not raw PNG/SVG sizes, below the per-file cap.
    old_sizes = {}
    for previous in sorted({m['archive'] for m in baseline.values()}):
        with zipfile.ZipFile(previous) as z:
            for info in z.infolist():
                if not info.is_dir(): old_sizes[info.filename.split('/', 1)[1]] = info.compress_size
    weights = {}
    for name in hashes:
        if name in baseline and hashes[name] == baseline[name]['sha256']:
            size = old_sizes[name]
        else:
            compressor = zlib.compressobj(6, zlib.DEFLATED, -15);size = 0
            with (root/name).open('rb') as stream:
                for block in iter(lambda: stream.read(1024*1024), b''):
                    size += len(compressor.compress(block))
            size += len(compressor.flush())
        weights[name] = size + 150 + 2*len(name.encode('utf8'))
    projected = {part: sum(weights[n] for n in names) for part,names in groups.items()}
    ceiling = 533_000_000
    if sum(projected.values()) > ceiling*5: raise ValueError('Five source parts exceed the safe upload budget')
    while max(projected.values()) > ceiling:
        donor = max(part_names,key=lambda n:projected[n]);recipient = min(part_names,key=lambda n:projected[n])
        room = ceiling-projected[recipient];need = projected[donor]-ceiling+100_000
        candidates = [n for n in groups[donor] if weights[n] <= room]
        if not candidates: raise ValueError('Cannot balance source parts')
        item = min(candidates,key=lambda n:abs(weights[n]-need))
        groups[donor].remove(item);groups[recipient].append(item)
        projected[donor]-=weights[item];projected[recipient]+=weights[item]
    print(json.dumps({'estimatedSourcePartBytes':projected}),flush=True)
    with zipfile.ZipFile(args.previous_update) as old:
        update_names = {i.filename for i in old.infolist() if not i.is_dir()}
    if not update_names.issubset(hashes):
        raise ValueError('An existing cumulative update entry is absent from the source tree')
    update_names.update(changed)
    jobs = [(output / part, names, root.name + '/') for part, names in groups.items()]
    jobs.append((output / 'Ouroboros_UI_R79_Weathered_Silver_Update.zip', sorted(update_names), ''))
    results = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        pending = {pool.submit(archive, path, root, names, prefix, hashes): path.name for path, names, prefix in jobs}
        for future in concurrent.futures.as_completed(pending):
            result = future.result()
            results.append(result)
            print(json.dumps({'completed': result['file'], 'files': result['files'], 'bytes': result['bytes']}), flush=True)
    results.sort(key=lambda r: r['file'])
    assert all(r['bytes'] < 512*1024*1024 for r in results), 'Archive exceeds512MiB' 
    report = {'revision': 79, 'correction': 'Dark loading landscape with native model and caustics preserved; agreed message frame; main-menu clipping, dialogue frames, quest tracker and compass; changing-content transitions; previous fixed153-slot grid and System stats retained',
              'passed': True, 'sourceFiles': len(hashes),
              'sourceBytes': sum((root / name).stat().st_size for name in hashes),
              'sourceParts': 5, 'allSourcePartsRequired': True,
              'earlierSourceRequiredForFullSet': False, 'sourceChangesFromPreviousR79': len(changed),
              'cumulativeUpdateFiles': len(update_names),
              'updateBase': 'Complete R75, R76, R77, R78 or previous R79',
              'archives': results, 'windowsNativeBuilt': False, 'skyrimTested': False,
              'renderingEvidence': 'Static production-source layouts; no browser or Skyrim screenshot'}
    (output / 'Ouroboros_UI_R79_Package_Checks.json').write_text(json.dumps(report, indent=2) + '\n')
    (output / 'Ouroboros_UI_R79_SHA256SUMS.txt').write_text(''.join(f'{r["sha256"]}  {r["file"]}\n' for r in results))
    shutil.copyfile(root / 'README-R79.txt', output / 'Ouroboros_UI_R79_README.txt')
    shutil.copyfile(root / 'docs/qa-r79/verification.json', output / 'Ouroboros_UI_R79_Verification.json')
    print(json.dumps({'passed': True, 'sourceFiles': len(hashes), 'changed': len(changed), 'updateFiles': len(update_names)}), flush=True)


if __name__ == '__main__':
    main()
