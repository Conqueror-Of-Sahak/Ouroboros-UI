#!/usr/bin/env python3
"""Compile registered whole 2K PNG libraries without changing preserved inodes."""
from pathlib import Path, PurePosixPath
import argparse
import hashlib
import json
import sys
from build_movies import Art
from build_book_cover_backgrounds import movie, finish_exports, compile_movie

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'

def asset_library_path(asset):
    relative = asset['asset']
    if not relative.startswith(('r82/', 'r85/')):
        return None
    expected = str(PurePosixPath(relative).with_suffix('.swf'))
    if asset.get('movie') != expected:
        raise ValueError(f'Stale movie path for {relative}; publish the asset metadata first')
    return expected

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--mtasc', type=Path, required=True)
    parser.add_argument('--std', type=Path, required=True)
    args = parser.parse_args()
    spec = json.loads((ROOT / 'authoring/original-assets-r81.json').read_text())
    # Check every generic library before writing any binary. The loader and
    # builder must both use the exact movie path published beside each PNG.
    generic_paths = {key: asset_library_path(asset) for key,asset in spec['assets'].items()}
    rows = []
    def library(relative, items, controller=None):
        art = Art()
        exports = []
        dependencies = []
        for symbol,key,logical in items:
            asset = spec['assets'][key]
            width,height = logical or asset['size']
            shape = art.picture((0,width,0,height), asset['asset'])
            cid = art.id()
            art.defs.append(art.sprite(cid,[shape]))
            exports.append((cid,symbol))
            dependencies.append({'key':key,'png':asset['asset'],
                                 'sha256':asset.get('sha256'),'size':asset['size']})
        finish_exports(art,exports)
        target = OUT / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        temporary = target.with_name(target.stem + '.r82-new.swf')
        movie(art,1672,941).write(temporary)
        if controller:
            compile_movie(args.mtasc,args.std,temporary,controller)
        temporary.replace(target)
        raw = target.read_bytes()
        rows.append({'path':target.relative_to(ROOT).as_posix(), 'bytes':len(raw),
                     'sha256':hashlib.sha256(raw).hexdigest(), 'assets':dependencies,
                     'exports':[symbol for symbol,_,__ in items]})
    # Stable library paths remain valid for all existing passive menu owners.
    library('r81/menu-assets.swf', [('OuterWhole81','menu-frame',None),
                                   ('MenuLeather81','menu-leather',(1672,941))])
    library('r81/menu-material.swf', [('ConceptAtlas','menu-leather',(1672,941))])
    for key,asset in sorted(spec['assets'].items()):
        if generic_paths[key]:
            library(generic_paths[key], [('Original82',key,None)])
        if key.startswith('quest-') and key != 'quest-book':
            library('r81/'+key+'.swf', [('Original81',key,(2172,724))])
    library('r82/system-chrome.swf', [('Banner82','banner',None),
        ('Divider82','nordic-divider',None), ('StandingStone82','system-standing-stone',None),
        ('Landscape82','quest-main',None)])
    entry = ROOT / 'authoring/theme/OuroborosMaterial81.as'
    width,height = spec['assets']['menu-leather']['size']
    entry.write_text('class OuroborosMaterial81 {static function main(mc:MovieClip):Void {mc.__bookMaterial=new OuroborosBookCoverRaster(mc,{material:['+str(width)+','+str(height)+']});}}\n')
    library('book-covers/ash-silver.swf', [('Material','menu-leather',None)], entry)
    report = ROOT / 'build-tools/R82AuthoredAssets.json'
    report.write_text(json.dumps({'revision':85, 'wholeImages':True, 'files':rows},indent=2)+'\n')
    print(f'Compiled {len(rows)} image libraries with complete 2K PNGs; controller compilation is a separate gate.')

if __name__ == '__main__':
    main()
