#!/usr/bin/env python3
"""Fail closed if a retired menu image returns, even under a different name."""
from pathlib import Path
import argparse, hashlib, json, struct
from r81_runtime_assets import DIALOGUE_LEATHER, MOVIE_MANIFEST, expected_movies

ROOT=Path(__file__).resolve().parents[1]
OWNERS=('runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink',
        'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros')
MEDIA={'.png','.jpg','.jpeg','.svg','.webp','.bmp','.dds','.tga','.gif','.swf'}
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def validate(root):
    spec=json.loads((root/'authoring/original-assets-r81.json').read_text())
    retired=json.loads((root/'authoring/retired-assets-r81.json').read_text())['files']
    errors=[];verified=0;scanned=0;movies_verified=0;dialogue_verified=0
    def check_image(p, asset):
        relative=p.relative_to(root).as_posix()
        if not p.is_file():errors.append('Missing original: '+relative);return False
        raw=p.read_bytes();good=True
        if hashlib.sha256(raw).hexdigest()!=asset['sha256']:
            errors.append('Original bytes changed: '+relative);good=False
        if len(raw)<24 or raw[:8]!=b'\x89PNG\r\n\x1a\n':
            errors.append('Invalid PNG header: '+relative);good=False
        elif list(struct.unpack('>II',raw[16:24]))!=asset['size']:
            errors.append('Original dimensions changed: '+relative);good=False
        return good
    for row in retired:
        if (root/row['path']).exists():errors.append('Retired path returned: '+row['path'])
    for key,a in spec['assets'].items():
        if 'sha256' not in a:continue
        for owner in OWNERS:
            p=root/owner/a['asset']
            if check_image(p,a):verified+=1
    # Dialogue is a third runtime owner of the same fixed leather. Its bytes
    # must match the approved original, just like the native and AS2 copies.
    if check_image(root/DIALOGUE_LEATHER,spec['assets']['menu-leather']):dialogue_verified=1
    try:
        movie_spec=json.loads((root/MOVIE_MANIFEST).read_text())
        rows=movie_spec['files']
        wanted=expected_movies(spec['assets'])
        if movie_spec.get('revision')!=81 or sorted(row['path'] for row in rows)!=wanted:
            errors.append('Compiled R81 movie manifest does not cover exactly the current menu dependencies')
        by_path={row['path']:row for row in rows}
        for relative in wanted:
            row=by_path.get(relative);p=root/relative
            if row is None:continue
            if not p.is_file():errors.append('Missing compiled R81 movie: '+relative);continue
            raw=p.read_bytes()
            if len(raw)!=row['bytes'] or hashlib.sha256(raw).hexdigest()!=row['sha256']:
                errors.append('Compiled R81 movie changed: '+relative)
            else:movies_verified+=1
    except (OSError,ValueError,KeyError,TypeError) as exc:
        errors.append('Cannot read compiled R81 movie manifest: '+str(exc))
    bad_hashes={v['sha256'] for v in retired if v.get('blockHash',True)}
    for folder in ('runtime','PC-Preview','installer'):
        for p in (root/folder).rglob('*'):
            if p.is_file() and p.suffix.lower() in MEDIA:
                scanned+=1
                if digest(p) in bad_hashes:errors.append('Retired artwork returned under this name: '+str(p.relative_to(root)))
    extra={}
    if spec.get('revision',81)>=82:
        from r82_asset_gate import validate_r82
        extra=validate_r82(root,spec)
        errors.extend(extra.pop('errors'))
    return {'revision':spec.get('revision',81),'original_files_verified':verified,
            'dialogue_original_files_verified':dialogue_verified,
            'compiled_movies_verified':movies_verified,'media_files_scanned':scanned,
            'retired_paths_absent':len(retired),'errors':errors,'passed':not errors,
            'browser_or_game_render_verified':False,**extra}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=ROOT);p.add_argument('--report',type=Path);a=p.parse_args()
    result=validate(a.root.resolve());out=json.dumps(result,indent=2)+'\n'
    if a.report:a.report.parent.mkdir(parents=True,exist_ok=True);a.report.write_text(out)
    print(out);raise SystemExit(0 if result['passed'] else 1)
