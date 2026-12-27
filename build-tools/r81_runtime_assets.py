"""Track compiled R81 artwork after authoring, never during the native build.

The checked-in hashes identify the supplied movies. Updating this file is an
authoring operation; a package preflight must only verify it, never refresh it.
"""
from pathlib import Path
import argparse
import hashlib
import json

MOVIE_OWNER = 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'
MOVIE_MANIFEST = 'build-tools/R81RuntimeAssets.json'
DIALOGUE_LEATHER = 'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/r81/menu-leather.png'


def expected_movies(assets):
    names = ['r81/menu-assets.swf', 'r81/auxiliary-chrome.swf',
             'r81/menu-material.swf', 'book-covers/ash-silver.swf',
             'ouroboros_theme.swf']
    names += [f'r81/{key}.swf' for key in sorted(assets)
              if key.startswith('quest-') and key != 'quest-book']
    return sorted(f'{MOVIE_OWNER}/{name}' for name in names)


def write_movie_manifest(root):
    root = Path(root).resolve()
    spec = json.loads((root / 'authoring/original-assets-r81.json').read_text())
    rows = []
    for relative in expected_movies(spec['assets']):
        data = (root / relative).read_bytes()
        if len(data) < 8 or data[:3] not in (b'FWS', b'CWS', b'ZWS'):
            raise ValueError('Compiled SWF header is missing: ' + relative)
        rows.append({'path': relative, 'bytes': len(data),
                     'sha256': hashlib.sha256(data).hexdigest()})
    target = root / MOVIE_MANIFEST
    temporary = target.with_name(target.name + '.new')
    temporary.write_text(json.dumps({
        'revision': 81,
        'note': 'Legacy-compatible compiled menu artwork and controller. Refresh only after a successful authoring build; native/package builds verify these hashes without changing them.',
        'files': rows,
    }, indent=2) + '\n')
    temporary.replace(target)
    return len(rows)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    print(f'Recorded {write_movie_manifest(args.root)} compiled R81 movies.')
