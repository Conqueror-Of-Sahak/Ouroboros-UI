"""Fail-closed checks for whole-image dependencies using the stable R82 schema."""
from pathlib import Path, PurePosixPath
import hashlib
import json

MOVIE_ROOT = 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/'

def validate_r82(root, spec):
    root = Path(root)
    errors = []
    verified = 0
    exported = {k:a for k,a in spec['assets'].items() if a['asset'].startswith(('r82/', 'r85/'))}
    revision = spec.get('revision', 82)
    try:
        exports = json.loads((root/'authoring/texture-exports-r82.json').read_text())
        by_key = {row['key']:row for row in exports['files']}
        if exports.get('revision') != revision or set(by_key) != set(exported):
            errors.append('Texture export manifest does not cover exactly the active originals and revision')
        for key,asset in exported.items():
            if max(asset['size']) != 2048:
                errors.append('Menu texture is not a 2K export: '+key)
            expected_movie = str(PurePosixPath(asset['asset']).with_suffix('.swf'))
            if revision >= 85 and asset.get('movie') != expected_movie:
                errors.append('Active texture has a stale movie path: '+key)
            row = by_key.get(key)
            if row is None:
                continue
            if row['size'] != asset['size'] or row['sha256'] != asset['sha256']:
                errors.append('R82 export metadata differs from active texture: '+key)
            source = root/row['export']
            if not source.is_file() or hashlib.sha256(source.read_bytes()).hexdigest() != asset['sha256']:
                errors.append('R82 authoring original missing or altered: '+key)
        authored = json.loads((root/'build-tools/R82AuthoredAssets.json').read_text())
        wanted = {MOVIE_ROOT+str(PurePosixPath(asset['asset']).with_suffix('.swf')) for asset in exported.values()}
        wanted |= {MOVIE_ROOT+name for name in ('r82/system-chrome.swf','r81/menu-assets.swf','r81/menu-material.swf','book-covers/ash-silver.swf')}
        wanted |= {MOVIE_ROOT+'r81/'+key+'.swf' for key in exported if key.startswith('quest-') and key!='quest-book'}
        rows = authored['files']
        if authored.get('revision') != revision or {row['path'] for row in rows} != wanted or len(rows) != len(wanted):
            errors.append('Compiled library manifest does not cover exactly the active art dependencies and revision')
        for row in rows:
            path = root/row['path']
            if not path.is_file():
                errors.append('Missing R82 compiled library: '+row['path'])
                continue
            raw = path.read_bytes()
            if len(raw)!=row['bytes'] or hashlib.sha256(raw).hexdigest()!=row['sha256']:
                errors.append('R82 compiled library changed: '+row['path'])
                continue
            for image in row['assets']:
                current = spec['assets'].get(image['key'])
                if current is None or image['png']!=current['asset'] or image['sha256']!=current.get('sha256') or image['size']!=current['size']:
                    errors.append('R82 compiled library has stale image dependency: '+row['path'])
            verified += 1
    except (OSError,ValueError,KeyError,TypeError) as exc:
        errors.append('Cannot verify R82 menu dependencies: '+str(exc))
    return {'r82_textures':len(exported),'r82_compiled_libraries_verified':verified,'errors':errors}
