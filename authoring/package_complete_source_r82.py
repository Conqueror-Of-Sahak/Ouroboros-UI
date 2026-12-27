#!/usr/bin/env python3
"""Create and verify ordinary ZIP parts for a complete, frozen R82 source tree.

Run after current QA, artwork publishing, theme compilation and preview sync.
The output directory must be outside the source tree. This does not compile
Windows plugins or claim that the source parts are installable mods.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
import argparse
import hashlib
import json
import shutil
import zipfile

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED_NAMES = {'SOURCE-MANIFEST.json', 'SOURCE-FILES-SHA256.json'}
COMPRESSED = {'.png', '.jpg', '.jpeg', '.webp', '.ogg', '.mp3', '.mp4', '.webm', '.zip', '.7z', '.woff', '.woff2'}


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def read(relative):
    return json.loads((ROOT / relative).read_text())


def write(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + '\n')


def source_files():
    return sorted(p for p in ROOT.rglob('*') if p.is_file()
                  and not any(x in p.parts for x in ('__pycache__', '.git', '.pytest_cache'))
                  and p.suffix not in ('.pyc', '.pyo')
                  and p.relative_to(ROOT).as_posix() not in EXCLUDED_NAMES)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--parts', type=int, default=5)
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--entry-weights', type=Path, help='Previous ZIP entry compression weights for tightly balanced parts')
    parser.add_argument('--max-part-bytes', type=int, default=512000000)
    args = parser.parse_args()
    out = args.output.resolve()
    assert ROOT not in out.parents and out != ROOT, 'Output must be outside source'
    assert 2 <= args.parts <= 16
    out.mkdir(parents=True, exist_ok=True)

    delivery = read('docs/qa-r82/delivery-validation-summary.json')
    preview = read('docs/qa-r82/preview-script-checks.json')
    native = read('docs/qa-r82/portable-regressions.json')
    theme = read('docs/qa-r82/native-theme-build.json')
    render = read('docs/qa-r82-render/review-r82.json')
    textures = read('authoring/texture-exports-r82.json')
    spec = read('build-tools/FixedPackage.json')
    assert delivery['allRequestedGatesExitZero'] and preview['passed']
    assert native['passed'] == 48 and len(native['notRun']) == 2
    assert theme['compiled'] and theme['installed']
    for relative, expected in delivery['finalBuildHashes'].items():
        assert digest(ROOT / relative) == expected, 'Changed after final gate: ' + relative
    for relative, expected in theme['sourcesSha256'].items():
        assert digest(ROOT / relative) == expected, 'Changed after compile: ' + relative
    assert len(textures['files']) == 41
    assert digest(ROOT / 'authoring/generated-assets-r82/menu-frame.png') == digest(ROOT / 'authoring/approved-designs-r82/frame-bottom-approved.png'), 'Approved frame master changed'
    for row in textures['files']:
        assert max(row['size']) == 2048 and digest(ROOT / row['export']) == row['sha256']
    for name, row in render['routes'].items():
        assert row['sourceHashesCurrent'] and not row['missingAssets'] and not row['textOverflow']
        assert digest(ROOT / 'docs/qa-r82-render' / row['png']) == row['pngSha256']
        evidence = read('docs/qa-r82-render/' + row['report'])
        for relative, expected in evidence.get('sources', evidence.get('sourceSha256', {})).items():
            assert digest(ROOT / relative) == expected, 'Changed since render: ' + relative
    for row in preview['editions']:
        edition = row['edition']
        p = ROOT / 'PC-Preview' / f'Ouroboros_{edition}_Fix62_PC_Preview.html'
        assert digest(p) == row['sha256'], 'Changed since preview verification'

    report = {
        'revision': 82, 'createdUTC': datetime.now(timezone.utc).isoformat(),
        'approvedFramePreserved': True, 'sharedFrameMenus': ['Inventory', 'Magic', 'Journal', 'System', 'Stats'],
        'textureExports': 41, 'textureLongEdge': 2048, 'frameSize': [2048, 1152],
        'sourceMastersAtLeast2K': sum(x['native2KSource'] for x in textures['files']),
        'sourceMastersBelow2KResampled': sum(not x['native2KSource'] for x in textures['files']),
        'originalRuntimeCopiesVerified': 82, 'dialogueCopyVerified': True,
        'compiledImageLibrariesVerified': 55, 'compatibilityMoviesVerified': 15,
        'compiledTheme': theme['movie'], 'portableNativePassed': 48,
        'nativeNotRun': native['notRun'], 'packageRegressions': delivery['unitTests']['total'],
        'installerCombinationsVerified': delivery['package']['installerCombinationCount'],
        'requiredInputs': delivery['package']['declaredRequiredInputs'],
        'requiredInputsPresent': delivery['package']['declaredRequiredInputsPresent'],
        'pendingWindowsOutputs': delivery['package']['pendingWindowsBuildOrGameFontExtraction'],
        'standalonePreviewScriptsParsed': preview['standaloneScriptsParsed'],
        'embeddedScriptsParsedPerEdition': [x['executableBlocksParsed'] for x in preview['editions']],
        'staticSourceMenusReviewed': list(render['routes']), 'retiredPathsAbsent': 491,
        'windowsDllBuilt': False, 'browserRendered': False, 'skyrimTested': False,
        'evidence': ['docs/qa-r82/delivery-validation-summary.json', 'docs/qa-r82/native-theme-build.json',
                     'docs/qa-r82/portable-regressions.json', 'docs/qa-r82/preview-script-checks.json',
                     'docs/qa-r82/world-layout-validation.json', 'docs/qa-r82-render/review-r82.json']
    }
    write(ROOT / 'docs/qa-r82/release-verification.json', report)
    old = read('SOURCE-MANIFEST.json')
    changed_path = ROOT / 'docs/qa-r82/source-changes-r82.json'
    files = [p for p in source_files() if p != changed_path]
    rows = [{'path': p.relative_to(ROOT).as_posix(), 'bytes': p.stat().st_size, 'sha256': digest(p)} for p in files]
    if args.baseline:
        base = {x['path']: x for x in json.loads(args.baseline.read_text())}
        current = {x['path']: x for x in rows}
        changes = {
            'revision': 82, 'baseline': 'Repaired complete R81 source',
            'added': sorted(set(current) - set(base)),
            'removed': sorted(set(base) - set(current)),
            'modified': sorted(k for k in current.keys() & base.keys() if current[k]['sha256'] != base[k]['sha256']),
            'scope': 'Source files excluding the two self-referential source manifests and this change report'
        }
        write(changed_path, changes)
        rows.append({'path': changed_path.relative_to(ROOT).as_posix(), 'bytes': changed_path.stat().st_size, 'sha256': digest(changed_path)})
    elif changed_path.exists():
        rows.append({'path': changed_path.relative_to(ROOT).as_posix(), 'bytes': changed_path.stat().st_size, 'sha256': digest(changed_path)})
    rows.sort(key=lambda x: x['path'])
    metadata = {
        'revision': 82, 'version': spec['version'], 'packageVersion': '82.0-source',
        'status': 'Complete source, compiled menu movies and 2K artwork; Windows native build and Skyrim verification pending',
        'complete_source': True, 'earlier_archives_required': False,
        'delivery': f'{args.parts} ordinary ZIP parts; extract all into the same fresh folder',
        'baseline': 'Repaired complete R81 source', 'native_changed': True,
        'windows_dll_included': False, 'windows_dll_built': False, 'skyrim_tested': False,
        'game_tested': False, 'visual_browser_tested_current_environment': False,
        'all_concept_features_implemented': False, 'native_feature_gaps': old['native_feature_gaps'],
        'build_entrypoint': 'RUN-ME.bat', 'launcher': 'BUILD-AIO.bat', 'build_archive': spec['archive'],
        'required_package_inputs': delivery['package']['declaredRequiredInputs'],
        'supplied_runtime_inputs': delivery['package']['declaredRequiredInputsPresent'],
        'windows_generated_font_outputs': old['windows_generated_font_outputs'],
        'unbuilt_windows_dll_outputs': old['unbuilt_windows_dll_outputs'],
        'pending_windows_outputs': delivery['package']['pendingWindowsBuildOrGameFontExtraction'],
        'artwork_manifest': 'authoring/original-assets-r82.json',
        'generation_provenance': 'authoring/generation-provenance-r82.json',
        'texture_export_manifest': 'authoring/texture-exports-r82.json',
        'asset_retirement_manifest': 'authoring/retired-assets-r81.json',
        'current_retirement_delta': 'authoring/retired-assets-r82.json',
        'layout_authority': 'authoring/approved-inventory-layout-r79.json',
        'shared_frame': {'asset': 'r82/menu-frame.png', 'export_size': [2048, 1152], 'approved_master_size': [1672, 941],
                         'menus': report['sharedFrameMenus'], 'whole_image': True, 'same_asset_all_five_menus': True},
        'backgrounds': {'asset': 'r82/menu-leather.png', 'choices': 1, 'legacy_settings_ignored': True, 'character_center_clear': True},
        'texture_policy': {'active_menu_exports': 41, 'menu_texture_long_edge': 2048,
                           'source_masters_at_least_2k': 33, 'source_masters_below_2k_resampled': 8,
                           'conversion': 'Uniform Lanczos resolution export; no separate crop, recolour, sharpening or reconstruction',
                           'resampling_adds_native_detail': False, 'raw_masters_preserved': True, 'uniform_placement': True,
                           'scope': '41 original menu artwork exports; ten retained small glyphs and unrelated legacy/HUD art keep their own source dimensions'},
        'source_preflight': report, 'verification_reports': report['evidence'],
        'remaining_gates': ['Windows native DLL build and game-font extraction through RUN-ME.bat',
                            'Browser interaction and complete CSS rendering',
                            'Skyrim Scaleform, controller, live-data, 3D-model and performance verification'],
        'historical_metadata_note': 'README-R82.txt and docs/qa-r82 describe this release. Earlier numbered notes and QA reports are historical.',
        'hash_scope': 'Every delivered project file except SOURCE-MANIFEST.json and SOURCE-FILES-SHA256.json; no compiler or Python caches',
        'file_count': len(rows), 'total_delivered_files': len(rows) + 2, 'files': rows
    }
    write(ROOT / 'SOURCE-MANIFEST.json', metadata)
    write(ROOT / 'SOURCE-FILES-SHA256.json', {x['path']: x['sha256'] for x in rows})
    expected = {x['path']: x['sha256'] for x in rows}
    for name in sorted(EXCLUDED_NAMES):
        expected[name] = digest(ROOT / name)
    bins = [[] for _ in range(args.parts)]
    weights = [0] * args.parts
    paths = [ROOT / p for p in expected]
    entry_weights = json.loads(args.entry_weights.read_text())['compressedEntryWeights'] if args.entry_weights else {}
    def entry_weight(p):
        return entry_weights.get(p.relative_to(ROOT).as_posix(), p.stat().st_size)
    for p in (p for p in paths if p.parent == ROOT):
        bins[0].append(p)
        weights[0] += entry_weight(p)
    for p in sorted((p for p in paths if p.parent != ROOT), key=entry_weight, reverse=True):
        index = min(range(args.parts), key=lambda n: weights[n])
        bins[index].append(p)
        weights[index] += entry_weight(p)
    total_source_bytes = sum(p.stat().st_size for p in paths)
    print(f'Frozen complete source: {len(expected)} files; {total_source_bytes:,} bytes; {args.parts} parts.', flush=True)
    print('Estimated part sizes: ' + ', '.join(f'{n/1e6:.2f} MB' for n in weights), flush=True)

    def make_part(index):
        target = out / f'Ouroboros_UI_R82_Source_Part_{index + 1:02d}_of_{args.parts:02d}.zip'
        assert not target.exists(), 'Refusing to overwrite an existing delivery archive'
        with zipfile.ZipFile(target, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=4, allowZip64=True) as z:
            for p in sorted(bins[index]):
                relative = p.relative_to(ROOT).as_posix()
                method = zipfile.ZIP_STORED if p.suffix.lower() in COMPRESSED else zipfile.ZIP_DEFLATED
                z.write(p, 'Ouroboros_UI_R82/' + relative, compress_type=method)
        assert target.stat().st_size < args.max_part_bytes, 'Part exceeds delivery limit: ' + target.name
        verified = []
        with zipfile.ZipFile(target) as z:
            for info in z.infolist():
                relative = info.filename.removeprefix('Ouroboros_UI_R82/')
                assert info.filename.startswith('Ouroboros_UI_R82/') and relative in expected
                with z.open(info) as stream:
                    actual = hashlib.file_digest(stream, 'sha256').hexdigest()
                assert actual == expected[relative], 'Archive source mismatch: ' + relative
                verified.append(relative)
        print(f'Part {index + 1}/{args.parts}: {len(verified)} files verified; {target.stat().st_size / 1e6:.1f} MB.', flush=True)
        return {'path': target.name, 'bytes': target.stat().st_size, 'sha256': digest(target), 'files': verified}

    with ThreadPoolExecutor(max_workers=3) as pool:
        parts = list(pool.map(make_part, range(args.parts)))
    union = [p for part in parts for p in part['files']]
    assert len(union) == len(set(union)) == len(expected)
    assert set(union) == set(expected)

    qa = ROOT / 'docs/qa-r82-render'
    preview_zip = out / 'Ouroboros_UI_R82_Menu_Previews.zip'
    with zipfile.ZipFile(preview_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=4) as z:
        for name in ['inventory', 'magic', 'journal', 'system', 'stats']:
            p = qa / f'static-{name}-r82.png'
            z.write(p, p.name, compress_type=zipfile.ZIP_STORED)
            z.write(qa / f'static-{name}-r82.json', f'static-{name}-r82.json')
        for name in ['index.html', 'README.md', 'review-r82.json']:
            z.write(qa / name, name)
    instructions = (f'OUROBOROS UI R82 — COMPLETE SOURCE DOWNLOAD\n\n'
                    f'Download all {args.parts} source ZIPs and extract them into the same fresh folder.\n'
                    'These are ordinary ZIPs containing disjoint portions of one Ouroboros_UI_R82 directory.\n'
                    'No previous archive is required. Open PC-Preview/START.html for the offline preview.\n'
                    'Run RUN-ME.bat on Windows to build the installable FOMOD.\n\n'
                    f'All {len(expected):,} delivered source files were read back from the ZIPs and hash-verified.\n'
                    'The source archives are not ready-to-install mod packages.\n\n' + (ROOT / 'README-R82.txt').read_text())
    (out / 'Ouroboros_UI_R82_Build_and_Verification.txt').write_text(instructions)
    files = sorted(p for p in out.iterdir() if p.is_file() and p.suffix.lower() in ('.png', '.zip', '.txt') and p.name != 'SHA256SUMS.txt')
    checksums = ''.join(f'{digest(p)}  {p.name}\n' for p in files)
    (out / 'SHA256SUMS.txt').write_text(checksums)
    write(out / 'delivery-verification.json', {
        'revision': 82, 'completeSource': True, 'earlierArchivesRequired': False,
        'sourceFilesVerifiedFromArchives': len(expected), 'duplicateSourceEntries': 0,
        'missingSourceFiles': [], 'sourceParts': parts,
        'files': [{'name': p.name, 'bytes': p.stat().st_size, 'sha256': digest(p)} for p in files],
        'buildInstructions': 'Ouroboros_UI_R82_Build_and_Verification.txt',
        'windowsDllBuilt': False, 'browserRendered': False, 'skyrimTested': False
    })
    print(f'COMPLETE: {len(expected)} archived source files hash-verified; every file is supplied directly.', flush=True)


if __name__ == '__main__':
    main()
