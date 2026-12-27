#!/usr/bin/env python3
"""Publish whole-image assets through the stable R82 renderer APIs.

This script only reads PNG pixels to measure alpha bounds. Artwork editing and
resolution export have separate, recorded owners. No screenshot fragments,
cropped textures or anisotropic component fits are created here.
"""
import sys
from pathlib import Path, PurePosixPath
sys.path.insert(0, str(Path(__file__).resolve().parent))
import hashlib
import json
import re
import shutil
import numpy as np
from PIL import Image
from export_textures_r82 import FRAME84, FRAME84_SHA256, R85_KEYS, digest

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'authoring/original-assets-r82'
INK = ROOT / 'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
MENU = ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'
NATIVE = ROOT / 'native/GridInventory/src/ui'
THEME = ROOT / 'authoring/theme'

def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(value)

def copy_atomic(source, destination):
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.is_file() and hashlib.sha256(source.read_bytes()).digest() == hashlib.sha256(destination.read_bytes()).digest():
        return
    temporary = destination.with_name(destination.name + '.r82-new')
    shutil.copy2(source, temporary)
    temporary.replace(destination)

def compact(value):
    return json.dumps(value, separators=(',', ':'))

def floats(values):
    return '{' + ','.join(f'{float(v):.8f}f' for v in values) + '}'

def name(key):
    return ''.join(part.title() for part in key.split('-'))

def runtime_asset_path(key):
    return ('r85/' if key in R85_KEYS else 'r82/') + key + '.png'

def library_path(asset_path):
    return str(PurePosixPath(asset_path).with_suffix('.swf'))

def validate_exports(root=ROOT):
    """Reject stale production art before publishing any runtime copies."""
    rows = json.loads((root / 'authoring/texture-exports-r82.json').read_text())['files']
    exports = {row['key']: row for row in rows}
    for key in R85_KEYS:
        master = root / 'authoring/generated-assets-r85' / (key + '.png')
        production = root / 'authoring/original-assets-r82' / (key + '.png')
        row = exports.get(key, {})
        if (not master.is_file() or not production.is_file()
                or row.get('source') != master.relative_to(root).as_posix()
                or row.get('sourceSha256') != digest(master)
                or row.get('sha256') != digest(production)):
            raise ValueError(f'R85 {key} has no current verified export; run export_textures_r82.py first')
    for frame in (root / FRAME84, root / 'authoring/original-assets-r82/menu-frame.png'):
        if not frame.is_file() or digest(frame) != FRAME84_SHA256:
            raise ValueError('Publishing would change the approved R84 frame bytes')
    return exports

def system_layout_source(text, layout):
    """Refresh existing declarations without inventing or changing layout fields."""
    def declaration(match):
        name, kind = match.group(1, 2)
        value = layout[name[0].lower() + name[1:]]
        valid = isinstance(value, list) if kind == 'Array' else type(value) in (int, float)
        if not valid:
            raise ValueError(f'Wrong System/Stats layout type for {name}')
        return f'static var {name}:{kind}={compact(value)};'
    result, count = re.subn(r'static var (\w+):(Array|Number)=[^;]*;', declaration, text)
    if count != 29:
        raise ValueError(f'Expected 29 System/Stats declarations, found {count}')
    return result

def fitted(asset, box):
    x,y,w,h = box
    bx,by,bw,bh = asset['opticalBounds']
    scale = min(w/bw, h/bh)
    return [x+(w-bw*scale)/2-bx*scale, y+(h-bh*scale)/2-by*scale,
            asset['size'][0]*scale, asset['size'][1]*scale]

def as2_metadata(class_name, metadata):
    lines = ['// Generated whole-image dimensions and optical placement.', 'class ' + class_name + ' {',
             ' static function info(key:String):Object {']
    for key, a in metadata.items():
        value = '{width:%s,height:%s,optical:%s,alignX:%s,movie:%s}' % (a['width'], a['height'], compact(a['optical']), json.dumps(a.get('alignX','center')), json.dumps(a['movie']))
        lines.append('  if(key==' + json.dumps(key) + ')return ' + value + ';')
    lines += ['  return undefined;', ' }', '}']
    return '\n'.join(lines) + '\n'

def main():
    exports = validate_exports()
    spec_path = ROOT / 'authoring/original-assets-r81.json'
    spec = json.loads(spec_path.read_text())
    assets = spec['assets']
    for path in sorted(SOURCE.glob('*.png')):
        with Image.open(path) as image:
            image.load()
            width,height = image.size
            if image.mode == 'RGBA':
                threshold = 16 if path.stem.startswith(('journal-strip-', 'journal-detail-', 'system-standing-')) else 128
                bounds = image.getchannel('A').point(lambda a: 255 if a >= threshold else 0).getbbox()
                if not bounds:
                    raise ValueError(f'Empty alpha: {path}')
                x,y,right,bottom = bounds
            else:
                x,y,right,bottom = 0,0,width,height
        relative = runtime_asset_path(path.stem)
        assets[path.stem] = {'asset': relative, 'movie': library_path(relative), 'size': [width,height],
                            'opticalBounds': [x,y,right-x,bottom-y], 'wholeImage': True,
                            'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
                            'textureTier': '2K', 'source': path.relative_to(ROOT).as_posix(),
                            'alignX': 'end' if path.stem.startswith('journal-strip-') else 'center'}
        if path.stem in exports:
            export = exports[path.stem]
            assets[path.stem].update(masterSource=export['source'], masterSize=export['sourceSize'],
                                    native2KSource=export['native2KSource'])
        for base in (INK, MENU):
            copy_atomic(path, base / assets[path.stem]['asset'])
    spec.update(revision=85, sharedFrame='menu-frame', material='menu-leather',
                approvedFrame=FRAME84,
                rendering='complete PNG, uniform aspect-preserving display fit, full UV 0..1')
    frame_review = ROOT / 'authoring/frame-thickness-review-r83/review-contract.json'
    if frame_review.exists():
        spec['frameThicknessReview'] = json.loads(frame_review.read_text())
    layout = json.loads((ROOT / 'authoring/approved-inventory-layout-r79.json').read_text())
    for key, component in spec['components'].items():
        if key=='EquipmentBase': component['target']=layout['equipment']['base']
        elif key=='IdentityPortrait': component['target']=layout['identity']['fields']['portraitFrame']
        elif key=='IdentityXP': component['target']=layout['identity']['fields']['xpFrame']
        elif key.startswith('Card'): component['target']=layout['stats']['cells'][key[4:].lower()]
        elif key.startswith('Glyph'): component['target']=layout['stats']['icons'][key[5:].lower()]
        elif key.startswith('Party'): component['target']=layout['party']['cells'][int(key[5:])]['rect']
        elif key.startswith('Tab'): component['target']=layout['nav']['tabs'][int(key[3:])]['rect']
        asset = assets[component['assetKey']]
        component['asset'] = asset['asset']
        component['bounds'] = [0,0,*asset['size']]
    write(spec_path, json.dumps(spec, indent=2) + '\n')
    write(ROOT / 'authoring/original-assets-r82.json', json.dumps(spec, indent=2) + '\n')
    path = ROOT / 'PC-Preview/original-assets-r81.js'
    text = path.read_text()
    text = re.sub(r'const DATA=.*?,BASE=', lambda _: 'const DATA=' + compact(spec) + ',BASE=', text, count=1)
    text = text.replace('Original independent R81 assets', 'Approved R82 whole-image assets; stable renderer API')
    text = text.replace('x+(w-bw*s)/2-bx*s', "x+(w-bw*s)*(a.alignX==='end'?1:.5)-bx*s")
    write(path, text)
    path = NATIVE / 'OuroborosOriginalAssets81.h'
    text = path.read_text()
    declarations = '\n'.join(f'inline constexpr Asset {name(key)}{{"{a["asset"]}",{floats(a["opticalBounds"])},{a["size"][0]}.f,{a["size"][1]}.f}};' for key,a in sorted(assets.items()))
    start = text.index('inline constexpr Asset ')
    end = text.index('inline Rect Fit(', start)
    write(path, text[:start] + declarations + '\n' + text[end:])
    path = NATIVE / 'OuroborosApprovedReference79.h'
    text = path.read_text()
    for key, component in spec['components'].items():
        pattern = r'inline constexpr Component ' + re.escape(key) + r'\{.*?;'
        declaration = f'inline constexpr Component {key}{{{floats(component["bounds"])},{floats(component["target"])},&OuroborosOriginalAssets81::{name(component["assetKey"])}' + '};'
        text = re.sub(pattern, lambda _, d=declaration: d, text)
    write(path, text)

    # The seal is geometry only; the complete frame PNG is never cut up.
    frame = assets['menu-frame']
    pixels = np.asarray(Image.open(SOURCE / 'menu-frame.png').getchannel('A'))
    height,width = pixels.shape
    centre = pixels[:,int(width*.25):int(width*.75)]
    coverage = np.mean(centre > 160, axis=1)
    top_candidates = np.flatnonzero(coverage[:height//2] > .65)
    bottom_candidates = np.flatnonzero(coverage[height//2:] > .65) + height//2
    if not len(top_candidates) or not len(bottom_candidates):
        raise ValueError('Frame needs a continuous upper and lower seam')
    top = int(top_candidates[0]) + 3
    bottom = int(bottom_candidates[0]) + 5
    rows = []
    for y in range(top, bottom, 4):
        end = min(y+4, bottom)
        xs = np.flatnonzero(np.all(pixels[y:end] > 160, axis=0))
        if len(xs) > 1 and xs[-1]-xs[0] > 8:
            rows.append([float(xs[0]+2),float(xs[-1]-2),float(xs[0]+2),float(xs[-1]-2),y,end])
    contour = [[r[0],r[4]] for r in rows] + [[r[1],r[5]] for r in reversed(rows)]
    layout = json.loads((ROOT / 'authoring/approved-inventory-layout-r79.json').read_text())
    outer = layout['rects']['outerFrame']
    fit = fitted(frame, outer)
    scale = fit[2]/width
    points = [[fit[0]+x*scale,fit[1]+y*scale] for x,y in contour]
    inventory = []
    aperture = layout['equipment']['aperture']
    for left,right,_,__,y0,y1 in rows:
        left,right = fit[0]+left*scale,fit[0]+right*scale
        y0,y1 = fit[1]+y0*scale,fit[1]+y1*scale
        intervals = [(left,right)] if y1 <= aperture[1] or y0 >= aperture[1]+aperture[3] else [(left,aperture[0]),(aperture[0]+aperture[2],right)]
        for a,b in intervals:
            if b>a:
                inventory.append([a,b,a,b,y0,y1])
    frame_spec = {'revision':82,'asset':frame['asset'],'sourceSize':frame['size'],
                  'opticalBounds':frame['opticalBounds'],'sealContour':contour,
                  'inventoryGround':{'keep':[points]},'wholeImage':True}
    write(ROOT / 'authoring/approved-menu-frame-r81.json', json.dumps(frame_spec,indent=2)+'\n')
    write(ROOT / 'authoring/approved-menu-frame-r82.json', json.dumps(frame_spec,indent=2)+'\n')
    def array(key, values):
        return f'inline constexpr std::array<Quad,{len(values)}> {key}{{{{' + ','.join(floats(v) for v in values) + '}};'
    text = '''#pragma once
#include "ui/OuroborosOriginalAssets81.h"
#include <array>
namespace FUI::OuroborosOuterFrame79 {
using Rect=OuroborosLayout::Rect;
struct Quad{float tl,tr,bl,br,top,bottom;};
inline constexpr const char* Asset="__ASSET__";
inline constexpr float SourceWidth=__WIDTH__.f,SourceHeight=__HEIGHT__.f,Corner=32.f;
__ROWS__
inline ImVec2 Point(Rect r,float,float x,float y){auto f=OuroborosOriginalAssets81::Fit(OuroborosOriginalAssets81::MenuFrame,r);float s=f.w/SourceWidth;return {f.x+x*s,f.y+y*s};}
inline bool Paint(ImDrawList*d,Rect r,float=1.f){return OuroborosOriginalAssets81::Paint(d,OuroborosOriginalAssets81::MenuFrame,r);}
template<class UV> inline void Ground(ImDrawList*d,Rect r,float u,ImTextureID t,UV uv){if(!d)return;for(const auto&q:GroundQuads){const auto a=Point(r,u,q.tl,q.top),b=Point(r,u,q.tr,q.top),c=Point(r,u,q.br,q.bottom),e=Point(r,u,q.bl,q.bottom);d->AddImageQuad(t,a,b,c,e,uv(a),uv(b),uv(c),uv(e));}}
}
'''.replace('__ASSET__',frame['asset']).replace('__WIDTH__',str(width)).replace('__HEIGHT__',str(height)).replace('__ROWS__',array('GroundQuads',rows)+'\n'+array('InventoryGround',inventory))
    write(NATIVE / 'OuroborosOuterFrame79.h', text)
    path = ROOT / 'PC-Preview/nordic-frame-r71.js'
    text = path.read_text()
    text = re.sub(r'const EXACT_OUTER79=.*?;\n',lambda _: 'const EXACT_OUTER79='+compact(frame_spec)+';\n',text,count=1)
    text = re.sub(r"const EXACT='[^']+';", "const EXACT=window.OuroborosOriginal81.url('menu-frame');", text,count=1)
    text = text.replace("s=f[2]/1672", "s=f[2]/EXACT_OUTER79.sourceSize[0]")
    text = text.replace("source:[0,0,1672,941],rect:f", "source:[0,0,...EXACT_OUTER79.sourceSize],rect:f")
    text = text.replace("asset===EXACT?[1672,941]", "asset===EXACT?EXACT_OUTER79.sourceSize")
    text = text.replace("p.asset===EXACT?[1672,941]", "p.asset===EXACT?EXACT_OUTER79.sourceSize")
    write(path,text)
    path = ROOT / 'PC-Preview/concept-inventory-r62.js'
    text = re.sub(r'const OUTER_GROUND79=.*?;\n',lambda _: 'const OUTER_GROUND79='+compact(frame_spec['inventoryGround'])+';\n',path.read_text(),count=1)
    write(path,text)
    bx,by,bw,bh = frame['opticalBounds']
    write(THEME / 'OuroborosOuterFrame79.as', f'''// R82 approved shared frame; complete PNG and one uniform placement.
class OuroborosOuterFrame79 {{
 static var Ground:Array={compact(contour)};
 static function fitted(x:Number,y:Number,w:Number,h:Number):Array {{var s:Number=Math.min(w/{bw},h/{bh});return [x+(w-{bw}*s)/2-{bx}*s,y+(h-{bh}*s)/2-{by}*s,s];}}
 static function seal(mc:MovieClip,x:Number,y:Number,w:Number,h:Number):Void {{
  var f:Array=fitted(x,y,w,h);mc.clear();mc.beginFill(0xFFFFFF,100);
  for(var i:Number=0;i<Ground.length;++i){{var p:Array=Ground[i],px:Number=f[0]+p[0]*f[2],py:Number=f[1]+p[1]*f[2];if(i==0)mc.moveTo(px,py);else mc.lineTo(px,py);}}mc.endFill();
 }}
}}
''')
    metadata = {key:{'width':a['size'][0], 'height':a['size'][1], 'optical':a['opticalBounds'],
                     'alignX':a.get('alignX','center'), 'movie':a.get('movie',library_path(a['asset']))} for key,a in assets.items()}
    write(THEME / 'OuroborosArtMetadata82.as', as2_metadata('OuroborosArtMetadata82', metadata))
    symbols = {'Banner82':'banner','Divider82':'nordic-divider','StandingStone82':'system-standing-stone','Landscape82':'quest-main'}
    system_metadata = {key:metadata[value] for key,value in symbols.items() if value in metadata}
    write(THEME / 'OuroborosR82ArtMetadata.as', as2_metadata('OuroborosR82ArtMetadata', system_metadata))
    write(THEME / 'OuroborosOriginal81.as', '''// Stable API; R82 independently authored whole-image libraries.
class OuroborosOriginal81 {
 static var Keys:Array=["main","college","companions","thieves","brotherhood","daedric","civilwar","dawnguard","dragonborn","side"];
 static function paint(parent:MovieClip,key:String,r:Array):MovieClip {
   var a:Object=OuroborosArtMetadata82.info(key);if(parent==undefined||a==undefined||a.movie==undefined||r==undefined||!(r[2]>0&&r[3]>0))return undefined;
  var depth:Number=parent.getNextHighestDepth();
  var holder:MovieClip=parent.createEmptyMovieClip("Original82_"+depth,depth);
  OuroborosConceptArt62.passive(holder);holder._x=r[0];holder._y=r[1];holder.__artKey82=key;
  var lib:MovieClip=holder.createEmptyMovieClip("Library82",1),loader:MovieClipLoader=new MovieClipLoader(),listener:Object={};
  holder.__loader82=loader;holder.__listener82=listener;
  listener.onLoadInit=function(target:MovieClip):Void {
   if(holder.Library82!=target||holder.__artKey82!=key)return;
   var art:MovieClip=target.attachMovie("Original82","Image82",1),b:Array=a.optical,s:Number=Math.min(r[2]/b[2],r[3]/b[3]);
   if(art==undefined){holder.__failed82=true;return;}
   OuroborosConceptArt62.passive(art);art._x=(r[2]-b[2]*s)*(a.alignX=="end"?1:.5)-b[0]*s;art._y=(r[3]-b[3]*s)/2-b[1]*s;art._xscale=art._yscale=s*100;holder.__ready82=true;
  };
  listener.onLoadError=function():Void {holder.__failed82=true;};
   loader.addListener(listener);loader.loadClip("Ouroboros/"+a.movie,lib);return holder;
 }
 static function quest(parent:MovieClip,family:Number,r:Object):MovieClip {
  return paint(parent,"quest-"+Keys[family],[r.x,r.y,r.w,r.h]);
 }
}
''')
    path = THEME / 'OuroborosSystemLayout82.as'
    system_layout = json.loads((ROOT / 'authoring/system-stats-layout-r82.json').read_text())
    write(path, system_layout_source(path.read_text(), system_layout))
    # The third live material owner retains its stable path for dialogue HTML.
    copy_atomic(SOURCE / 'menu-leather.png', ROOT / 'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/r81/menu-leather.png')
    print(f'Published {len(list(SOURCE.glob("*.png")))} whole-image assets with R85 overrides, the unchanged R84 frame and AS2 metadata.')

if __name__ == '__main__':
    main()
