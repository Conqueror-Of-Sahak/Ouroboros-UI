#!/usr/bin/env python3
"""Prepare and verify the complete R85 source from its extracted ZIP parts.

No downloads, deletion of source files, or replacement of existing files.
The complete manifest is checked before any missing identical copy is made.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import stat
import sys
import tempfile


class PrepareError(Exception):
    pass


RESERVED = re.compile(r"^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)", re.I)
HEX256 = re.compile(r"^[0-9a-fA-F]{64}$")


def relative_path(value: object) -> str:
    if not isinstance(value, str) or not value:
        raise PrepareError('The source inventory contains an empty or invalid path.')
    if '\\' in value or ':' in value or value.startswith('/'):
        raise PrepareError(f'Unsafe path in source inventory: {value!r}')
    parts = value.split('/')
    if any(not p or p in ('.', '..') or p.endswith((' ', '.'))
           or RESERVED.match(p) or any(ord(c) < 32 or c in '<>"|?*' for c in p)
           for p in parts):
        raise PrepareError(f'Unsafe path in source inventory: {value!r}')
    if PurePosixPath(value).is_absolute():
        raise PrepareError(f'Unsafe path in source inventory: {value!r}')
    return value


def is_redirect(st: os.stat_result) -> bool:
    return stat.S_ISLNK(st.st_mode) or bool(getattr(st, 'st_file_attributes', 0) & 0x400)


def safe_path(path: Path, *, allow_missing: bool = False, directory: bool = False) -> bool:
    """Check every existing component without resolving links or junctions."""
    absolute = Path(os.path.abspath(path))
    chain = list(reversed(absolute.parents)) + [absolute]
    for index, part in enumerate(chain):
        try:
            info = part.lstat()
        except FileNotFoundError:
            if allow_missing:
                return False
            raise PrepareError(f'Missing source file: {absolute}. Extract all ZIP parts into the same fresh folder.')
        if is_redirect(info):
            raise PrepareError(f'A link or redirected folder cannot be used: {part}')
        last = index == len(chain) - 1
        if not last or directory:
            if not stat.S_ISDIR(info.st_mode):
                raise PrepareError(f'A folder is required here: {part}')
        elif not stat.S_ISREG(info.st_mode):
            raise PrepareError(f'A regular file is required here: {part}')
    return True


def fingerprint(path: Path) -> tuple:
    st = path.stat()
    return (str(path), st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns)


def file_hash(path: Path, cache: dict) -> tuple[int, str]:
    safe_path(path)
    before = fingerprint(path)
    if before not in cache:
        h = hashlib.sha256()
        flags = os.O_RDONLY | getattr(os, 'O_BINARY', 0) | getattr(os, 'O_NOFOLLOW', 0)
        try:
            fd = os.open(path, flags)
        except OSError as exc:
            raise PrepareError(f'Cannot read source file: {path}: {exc}') from exc
        with os.fdopen(fd, 'rb') as stream:
            if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
                raise PrepareError(f'A regular file is required here: {path}')
            for block in iter(lambda: stream.read(1024 * 1024), b''):
                h.update(block)
        safe_path(path)
        if fingerprint(path) != before:
            raise PrepareError(f'This file changed while it was being checked: {path}. Close other programs and try again.')
        cache[before] = (before[3], h.hexdigest())
    return cache[before]


def load_inventory(root: Path) -> list[dict]:
    manifest = root / 'SOURCE-INVENTORY.json'
    safe_path(manifest)
    try:
        data = json.loads(manifest.read_text(encoding='utf-8-sig'))
    except (OSError, ValueError) as exc:
        raise PrepareError('SOURCE-INVENTORY.json cannot be read. Extract all ZIP parts again.') from exc
    if not isinstance(data, dict) or data.get('revision') != 85 or not isinstance(data.get('files'), list) or not data['files']:
        raise PrepareError('SOURCE-INVENTORY.json is not a complete R85 source inventory.')
    entries, by_path = [], {}
    for raw in data['files']:
        if not isinstance(raw, dict):
            raise PrepareError('The source inventory contains an invalid file entry.')
        path, source = relative_path(raw.get('path')), relative_path(raw.get('source_path'))
        size, digest = raw.get('bytes'), raw.get('sha256')
        if path.casefold() == 'source-inventory.json' or source.casefold() == 'source-inventory.json':
            raise PrepareError('The source inventory must not list itself as a source file.')
        if isinstance(size, bool) or not isinstance(size, int) or size < 0 or not isinstance(digest, str) or not HEX256.fullmatch(digest):
            raise PrepareError(f'Invalid size or checksum in source inventory: {path}')
        key = path.casefold()
        if key in by_path:
            raise PrepareError(f'Two source entries use the same Windows path: {path}')
        row = {'path': path, 'source_path': source, 'bytes': size, 'sha256': digest.lower()}
        entries.append(row)
        by_path[key] = row
    for row in entries:
        canonical = by_path.get(row['source_path'].casefold())
        if canonical is None or canonical['path'] != row['source_path'] or canonical['source_path'] != canonical['path']:
            raise PrepareError(f'The inventory has no complete source entry for: {row["source_path"]}')
        if (canonical['bytes'], canonical['sha256']) != (row['bytes'], row['sha256']):
            raise PrepareError(f'Conflicting checksums in source inventory: {row["path"]}')
    return entries


def ensure_parent(path: Path) -> None:
    chain = list(reversed(path.parents)) + [path]
    for part in chain:
        try:
            info = part.lstat()
        except FileNotFoundError:
            try:
                part.mkdir()
            except FileExistsError:
                pass
        safe_path(part, directory=True)


def check_row(path: Path, row: dict, cache: dict, description: str) -> None:
    if file_hash(path, cache) != (row['bytes'], row['sha256']):
        raise PrepareError(f'{description}: {row["path"]}. Keep any edits and extract the package into a fresh folder.')


def copy_missing(root: Path, row: dict, cache: dict) -> bool:
    source, destination = root / row['source_path'], root / row['path']
    check_row(source, row, cache, 'A source file does not match the package')
    if safe_path(destination, allow_missing=True):
        check_row(destination, row, cache, 'An existing file differs from the package')
        return False
    ensure_parent(destination.parent)
    safe_path(source)
    temp: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(prefix='.ouroboros-r85-', suffix='.tmp', dir=destination.parent, delete=False) as out:
            temp = Path(out.name)
            with source.open('rb') as src:
                for block in iter(lambda: src.read(1024 * 1024), b''):
                    out.write(block)
            out.flush()
            os.fsync(out.fileno())
        check_row(temp, row, {}, 'A copied source file did not verify')
        safe_path(destination.parent, directory=True)
        if safe_path(destination, allow_missing=True):
            check_row(destination, row, cache, 'An existing file differs from the package')
            return False
        try:
            if os.name == 'nt':
                # Windows rename fails if the target exists; it cannot replace it.
                os.rename(temp, destination)
            else:
                # An atomic no-replace commit on POSIX, on the same filesystem.
                os.link(temp, destination, follow_symlinks=False)
                temp.unlink()
        except FileExistsError:
            check_row(destination, row, cache, 'An existing file differs from the package')
            return False
        temp = None
        return True
    finally:
        if temp is not None:
            temp.unlink(missing_ok=True)


def prepare_source(root: Path, progress=None) -> dict:
    root = Path(os.path.abspath(root))
    safe_path(root, directory=True)
    entries = load_inventory(root)
    cache, missing = {}, []
    # Check every path and canonical file before beginning expensive hashes.
    sources = {}
    for row in entries:
        sources.setdefault(row['source_path'], row)
        safe_path(root / row['source_path'])
        if not safe_path(root / row['path'], allow_missing=True):
            missing.append(row)
    tasks = [(root / path, row, 'A source file does not match the package') for path, row in sources.items()]
    tasks.extend((root / row['path'], row, 'An existing file differs from the package')
                 for row in entries if (root / row['path']).exists())
    for index, (path, row, description) in enumerate(tasks, 1):
        check_row(path, row, cache, description)
        if progress and (index == 1 or index % 100 == 0 or index == len(tasks)):
            progress('Checking', index, len(tasks))
    # All hashes and existing destinations passed; copies may now begin.
    created = 0
    for index, row in enumerate(missing, 1):
        created += int(copy_missing(root, row, cache))
        if progress and (index == 1 or index % 100 == 0 or index == len(missing)):
            progress('Preparing', index, len(missing))
    for index, row in enumerate(entries, 1):
        check_row(root / row['path'], row, cache, 'A source file did not verify')
        if progress and (index == 1 or index % 100 == 0 or index == len(entries)):
            progress('Verifying', index, len(entries))
    return {'revision': 85, 'verified_files': len(entries), 'created_files': created, 'source_root': str(root)}


def main() -> int:
    parser = argparse.ArgumentParser(description='Prepare and verify the complete extracted R85 source.')
    parser.add_argument('source_root', nargs='?', type=Path, default=Path(__file__).parent)
    parser.add_argument('--json', action='store_true', help='Print the result as JSON without progress messages.')
    args = parser.parse_args()
    progress = None if args.json else lambda stage, done, total: print(f'{stage} source files: {done} / {total}', flush=True)
    try:
        result = prepare_source(args.source_root, progress)
    except (PrepareError, OSError) as exc:
        print(f'Source preparation stopped: {exc}', file=sys.stderr)
        print('Existing source files were not replaced. Correct the issue, then run this again.', file=sys.stderr)
        return 1
    if args.json:
        print(json.dumps(result))
    else:
        print(f'Ready. All {result["verified_files"]:,} source files are verified.')
        print('Open PC-Preview/START.html to preview, or run RUN-ME.bat on Windows to build.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
