#!/usr/bin/env python3
"""Restore byte-identical files omitted from the four-part R80 source download."""
from pathlib import Path
import argparse
import hashlib
import json
import shutil


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1048576), b''):
            h.update(block)
    return h.hexdigest()


def safe(root, name):
    if not name or '\\' in name or ':' in name:
        raise ValueError('Invalid source path: ' + name)
    path = (root / name).resolve()
    if not path.is_relative_to(root) or path == root:
        raise ValueError('Path escapes the source folder: ' + name)
    return path


def restore(root, manifest, check_only=False):
    root = root.resolve()
    if (root / "authoring/original-assets-r81.json").exists():
        raise ValueError("R80 restoration is retired for R81; use the complete current source.")
    spec = json.loads(manifest.read_text())
    if spec.get('format') != 1 or spec.get('revision') != 80:
        raise ValueError('Unsupported reconstruction manifest.')
    errors, missing, checked = [], [], {}
    for row in spec['files']:
        source, target = safe(root, row['source']), safe(root, row['path'])
        for file in {source, target}:
            if file in checked:
                continue
            checked[file] = digest(file) if file.is_file() else None
        if checked[source] != row['sha256']:
            errors.append('Missing or damaged source; extract all four parts: ' + row['source'])
        if target.exists() and checked[target] != row['sha256']:
            errors.append('Existing file differs; nothing will be overwritten: ' + row['path'])
        if not target.exists():
            missing.append((source, target))
    if errors:
        raise ValueError('No files changed.\n' + '\n'.join(dict.fromkeys(errors)))
    if not check_only:
        for source, target in missing:
            target.parent.mkdir(parents=True, exist_ok=True)
            # The preflight checked every canonical input before any writes.
            # Exclusive creation also protects a concurrent user's new file.
            with source.open('rb') as src, target.open('xb') as dst:
                shutil.copyfileobj(src, dst, 1048576)
            shutil.copystat(source, target)
    return {'filesVerified': len(spec['files']), 'duplicateFiles': len(missing),
            'checkOnly': check_only, 'completeSource': not check_only}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    default_root = Path(__file__).resolve().parents[1]
    parser.add_argument('--root', type=Path, default=default_root)
    parser.add_argument('--manifest', type=Path)
    parser.add_argument('--check-only', action='store_true')
    args = parser.parse_args()
    if (args.root / 'authoring/original-assets-r81.json').exists():
        raise SystemExit('R80 duplicate restoration is retired for R81. Use the complete four R81 source parts.')
    manifest = args.manifest or args.root.parent / 'R80-SOURCE-RECONSTRUCTION.json'
    try:
        print(json.dumps(restore(args.root, manifest, args.check_only), indent=2))
    except (OSError, ValueError) as error:
        raise SystemExit(str(error))
