#!/usr/bin/env python3
"""Compile the current controller only after its real image libraries are complete.

MTASC writes a new temporary file. A validated result replaces the destination
atomically, so a preserved release sharing its old inode is never overwritten.
This is an authoring operation; package validation must not regenerate hashes.
"""
from pathlib import Path, PurePosixPath
import argparse
import hashlib
import json
import os
import re
import struct
import subprocess
import tempfile
import zlib

ROOT = Path(__file__).resolve().parents[1]
OWNER = Path('runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros')
OUTPUT = OWNER / 'ouroboros_theme.swf'
LIBRARY_MANIFEST = Path('build-tools/R82AuthoredAssets.json')
REGISTRY = Path('authoring/original-assets-r81.json')
SYSTEM_SYMBOLS = {
    'Banner82': 'banner', 'Divider82': 'nordic-divider',
    'StandingStone82': 'system-standing-stone', 'Landscape82': 'quest-main',
}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def swf(path):
    raw = path.read_bytes()
    if len(raw) < 12 or raw[:3] not in (b'FWS', b'CWS'):
        raise ValueError(f'Missing supported SWF header: {path}')
    body = raw[8:] if raw[:3] == b'FWS' else zlib.decompress(raw[8:])
    declared = struct.unpack_from('<I', raw, 4)[0]
    if len(body) + 8 != declared:
        raise ValueError(f'SWF inflated length differs from its header: {path}')
    rect_bytes = (5 + 4 * (body[0] >> 3) + 7) // 8
    offset = rect_bytes + 4
    exports = []
    ended = False
    while offset + 2 <= len(body):
        record = struct.unpack_from('<H', body, offset)[0]
        offset += 2
        code, length = record >> 6, record & 63
        if length == 63:
            if offset + 4 > len(body):
                raise ValueError(f'Truncated SWF tag length: {path}')
            length = struct.unpack_from('<I', body, offset)[0]
            offset += 4
        end = offset + length
        if end > len(body):
            raise ValueError(f'Truncated SWF tag payload: {path}')
        if code == 56:
            count = struct.unpack_from('<H', body, offset)[0]
            cursor = offset + 2
            for _ in range(count):
                cursor += 2  # Exported character ID.
                stop = body.index(b'\0', cursor, end)
                exports.append(body[cursor:stop].decode('utf-8'))
                cursor = stop + 1
        offset = end
        if code == 0:
            ended = True
            break
    if not ended:
        raise ValueError(f'SWF has no complete End tag: {path}')
    return {
        'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest(),
        'version': raw[3], 'inflatedBytes': declared, 'exports': exports,
    }, body


def metadata(path):
    # These are the actual generated AS2 return records, not a fallback table.
    pattern = r'if\(key=="([^"]+)"\)return\s*\{width:(\d+),height:(\d+),optical:(\[[^\]]+\]),alignX:"([^"]+)",movie:"([^"]+)"'
    return {key: {'width': int(width), 'height': int(height),
                  'optical': json.loads(optical), 'alignX': align, 'movie': movie}
            for key, width, height, optical, align, movie in re.findall(pattern, path.read_text())}


def verify_inputs():
    spec = json.loads((ROOT / REGISTRY).read_text())
    if spec.get('revision') != 85:
        raise ValueError('The active artwork registry must be revision 85')
    assets = spec['assets']
    for key, asset in assets.items():
        if (asset['asset'].startswith(('r82/', 'r85/'))
                and asset.get('movie') != str(PurePosixPath(asset['asset']).with_suffix('.swf'))):
            raise ValueError(f'Artwork movie path is absent or stale: {key}')
    expected_metadata = {
        key: {'width': a['size'][0], 'height': a['size'][1],
               'optical': a['opticalBounds'], 'alignX': a.get('alignX', 'center'),
               'movie': a.get('movie', str(PurePosixPath(a['asset']).with_suffix('.swf')))}
        for key, a in assets.items()
    }
    actual = metadata(ROOT / 'authoring/theme/OuroborosArtMetadata82.as')
    if actual != expected_metadata:
        raise ValueError('Actual AS2 artwork metadata differs from the current registry')
    actual = metadata(ROOT / 'authoring/theme/OuroborosR82ArtMetadata.as')
    if actual != {symbol: expected_metadata[key] for symbol, key in SYSTEM_SYMBOLS.items()}:
        raise ValueError('Actual System chrome metadata is absent, incomplete or stale')
    report = json.loads((ROOT / LIBRARY_MANIFEST).read_text())
    if report.get('revision') != 85 or report.get('wholeImages') is not True:
        raise ValueError('Current whole-image library manifest is absent or invalid')
    required = {
        (OWNER / 'r81/menu-assets.swf').as_posix(),
        (OWNER / 'r81/menu-material.swf').as_posix(),
        (OWNER / 'book-covers/ash-silver.swf').as_posix(),
        (OWNER / 'r82/system-chrome.swf').as_posix(),
    }
    required.update((OWNER / a['movie']).as_posix()
                    for a in assets.values() if a['asset'].startswith(('r82/', 'r85/')))
    required.update((OWNER / 'r81' / (key + '.swf')).as_posix()
                    for key in assets if key.startswith('quest-') and key != 'quest-book')
    rows = report['files']
    recorded = [row['path'] for row in rows]
    if len(recorded) != len(set(recorded)) or set(recorded) != required:
        raise ValueError('Authored libraries do not cover exactly the current asset keys')
    if OUTPUT.as_posix() in recorded:
        raise ValueError('The controller must be built separately from the image libraries')
    pngs = set()
    for row in rows:
        path = ROOT / row['path']
        current, _ = swf(path)
        if current['sha256'] != row['sha256'] or current['bytes'] != row['bytes']:
            raise ValueError(f'Compiled image library changed: {row["path"]}')
        # MTASC also exports its linked AS2 classes for the material controller.
        # The asset manifest names the image symbols; validate both kinds.
        image_exports = [name for name in current['exports'] if not name.startswith('__Packages.')]
        packages = [name for name in current['exports'] if name.startswith('__Packages.')]
        if sorted(image_exports) != sorted(row['exports']):
            raise ValueError(f'Actual SWF exports differ from the library manifest: {row["path"]}')
        for name in packages:
            if not (ROOT / 'authoring/theme' / (name.removeprefix('__Packages.') + '.as')).is_file():
                raise ValueError(f'Compiled library links a class without authoring source: {name}')
        for dependency in row['assets']:
            key = dependency['key']
            a = assets[key]
            if (dependency['png'], dependency['sha256'], dependency['size']) != (a['asset'], a['sha256'], a['size']):
                raise ValueError(f'Compiled library records a stale PNG dependency: {key}')
            path = ROOT / OWNER / a['asset']
            if path not in pngs:
                if digest(path) != a['sha256']:
                    raise ValueError(f'PNG changed after library compilation: {key}')
                pngs.add(path)
    system = next(row for row in rows if row['path'].endswith('/r82/system-chrome.swf'))
    if set(system['exports']) != set(SYSTEM_SYMBOLS):
        raise ValueError('The System chrome library is missing a required exported image')
    return {'librariesVerified': len(rows), 'pngDependenciesVerified': len(pngs),
            'metadataEntriesVerified': len(expected_metadata),
            'systemExportsVerified': sorted(SYSTEM_SYMBOLS),
            'controllerExcludedFromImageManifest': True}


def source_hashes():
    paths = sorted((ROOT / 'authoring/theme').glob('*.as'))
    paths += [ROOT / REGISTRY, ROOT / LIBRARY_MANIFEST,
              ROOT / 'authoring/system-stats-layout-r82.json', Path(__file__).resolve()]
    return {p.relative_to(ROOT).as_posix(): digest(p) for p in paths}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--mtasc', type=Path, required=True)
    parser.add_argument('--std', type=Path, required=True)
    parser.add_argument('--output', type=Path, default=ROOT / OUTPUT)
    parser.add_argument('--report', type=Path, default=ROOT / 'docs/qa-r85/native-theme-build.json')
    parser.add_argument('--protected-theme', type=Path,
                        help='Optional preserved baseline movie whose hash must remain unchanged')
    parser.add_argument('--check-only', action='store_true', help='Compile and validate without replacing the destination')
    args = parser.parse_args()
    destination = args.output.resolve()
    if args.protected_theme and args.protected_theme.resolve() == destination:
        raise ValueError('The preserved baseline cannot be the output destination')
    protected_before = digest(args.protected_theme) if args.protected_theme else None
    inputs = verify_inputs()
    sources = source_hashes()
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='r85-controller-', dir=destination.parent) as directory:
        temporary = Path(directory) / 'ouroboros_theme.swf'
        command = [str(args.mtasc.resolve()), '-cp', str(args.std.resolve()),
                   '-cp', str((args.std.parent / 'std8').resolve()),
                   '-cp', str(ROOT / 'authoring/theme'), '-swf', str(temporary),
                   '-header', '1280:720:30', '-version', '8', '-main',
                   str(ROOT / 'authoring/theme/OuroborosTheme.as')]
        subprocess.run(command, check=True)
        compiled, body = swf(temporary)
        if compiled['version'] != 8:
            raise ValueError('The controller is not a Flash 8 movie')
        required = ['OuroborosSystemChrome82', 'Ouroboros/r82/system-chrome.swf',
                    '__SaveThumbnailURL82', '__RaceLevel82', 'OuroborosOriginal81',
                    'r85/grid-cell.swf', 'r85/equipment-slot.swf', 'r85/sculpted-divider.swf']
        if any(value.encode() not in body for value in required):
            raise ValueError('The compiled controller is missing a required adapter/library reference')
        if sources != source_hashes():
            raise ValueError('Authoring sources changed during compilation; rerun the build')
        if args.protected_theme and digest(args.protected_theme) != protected_before:
            raise ValueError('The preserved baseline changed during compilation')
        if not args.check_only:
            os.replace(temporary, destination)
            if digest(destination) != compiled['sha256']:
                raise ValueError('Installed controller differs from the compiled result')
    protected_after = digest(args.protected_theme) if args.protected_theme else None
    if protected_after != protected_before:
        raise ValueError('The preserved baseline changed after controller installation')
    result = {
        'revision': 85, 'compiled': True, 'installed': not args.check_only,
        'atomicReplacement': not args.check_only, 'output': str(destination),
        'compiler': {'path': str(args.mtasc.resolve()), 'sha256': digest(args.mtasc)},
        'buildArguments': ['-header', '1280:720:30', '-version', '8', '-main', 'OuroborosTheme.as'],
        'inputValidation': inputs, 'sourcesSha256': sources, 'movie': compiled,
        'compiledReferencesVerified': required,
        'protectedBaseline': ({'path': str(args.protected_theme.resolve()),
                               'sha256Before': protected_before, 'sha256After': protected_after,
                               'unchanged': protected_before == protected_after}
                              if args.protected_theme else None),
        'limits': ['MTASC source compilation and file/dependency validation only',
                   'No Skyrim/Scaleform execution or Windows SKSE DLL compilation',
                   'Per-row native save screenshot provider remains absent; only real supplied URLs are consumed'],
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(result, indent=2) + '\n')
    print(f'Compiled R85 controller: {compiled["bytes"]} bytes, SHA256 {compiled["sha256"]}')
    print(f'Validated {inputs["librariesVerified"]} image libraries; installed={not args.check_only}; baseline unchanged={protected_after == protected_before}')


if __name__ == '__main__':
    main()
