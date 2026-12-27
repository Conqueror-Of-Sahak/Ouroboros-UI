#!/usr/bin/env python3
"""Publish individually generated originals without cropping or resampling pixels.

Optical bounds are placement metadata only. Renderers always sample the complete
image, at one uniform scale, with UV 0..1. One outer frame serves every menu.
"""
from pathlib import Path
import hashlib, json, shutil, re, runpy
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'authoring/original-assets-r81'
INK = ROOT / 'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
MENU = ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'

def write(p, text):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text)

def cpp(r):
    return '{' + ','.join(f'{float(v):.6f}f' for v in r) + '}'

def fit(asset, dest):
    x,y,w,h=dest; bx,by,bw,bh=asset['opticalBounds']; iw,ih=asset['size']
    s=min(w/bw,h/bh)
    return [x+(w-bw*s)/2-bx*s,y+(h-bh*s)/2-by*s,iw*s,ih*s]

def build():
    assets={}
    for p in sorted(SRC.glob('*.png')):
        im=Image.open(p); im.load()
        if im.mode=='RGBA':
            x,y,r,b=im.getchannel('A').point(lambda v:255 if v>=128 else 0).getbbox()
        else: x,y,r,b=0,0,*im.size
        assets[p.stem]={'asset':f'r81/{p.name}','size':list(im.size),'opticalBounds':[x,y,r-x,b-y],
            'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'wholeImage':True}
        for base in [INK,MENU]:
            d=base/'r81'/p.name; d.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,d)
    assert 'menu-leather' in assets
    L=json.loads((ROOT/'authoring/approved-inventory-layout-r79.json').read_text())
    L['revision']=81
    for p in L['party']['cells']:
        p['selectedRect'][2:]=p['rect'][2:]
    L['storage']['accessAsset']='r81/quest-book.png'
    L['storage']['access']=[34,133,96,183]
    # The pedestal artwork has its own correct bottom position, never a source-atlas coordinate.
    L['equipment']['base']=[633,806,412,73]
    L['rects']['characterBase']=L['equipment']['base']
    L['identity']['fields']['portrait']=[1131,120,96,113]
    write(ROOT/'authoring/approved-inventory-layout-r79.json',json.dumps(L,indent=2)+'\n')
    runpy.run_path(str(ROOT/'authoring/build_approved_inventory_layout_r79.py'))

    comps={}
    def component(name, asset, target):
        a=assets[asset]
        comps[name]={'asset':a['asset'],'assetKey':asset,'bounds':[0,0,*a['size']],
                     'target':target,'keep':[],'holes':[],'wholeImage':True}
    component('EquipmentBase','pedestal',L['equipment']['base'])
    component('IdentityPortrait','portrait-frame',L['identity']['fields']['portraitFrame'])
    component('IdentityXP','xp-frame',L['identity']['fields']['xpFrame'])
    for key,r in L['stats']['cells'].items():
        if key in ['health','magicka','stamina','armor','damage','carry','fire','frost','shock','poison']:
            component('Card'+key.title(),'stat-frame' if key in ['health','magicka','stamina','armor','damage','carry'] else 'resist-frame',r)
    for i,p in enumerate(L['party']['cells']): component('Party'+str(i),'portrait-frame',p['rect'])
    for i,t in enumerate(L['nav']['tabs']): component('Tab'+str(i),'tab-'+t['id'],t['rect'])
    glyphs={'health':'r60/sigil-health.png','magicka':'r60/sigil-magicka.png','stamina':'r60/sigil-stamina.png',
        'armor':'r60/stat-armor.png','damage':'r60/stat-damage.png','carry':'r60/stat-carry.png',
        'fire':'r50/original-fire.png','frost':'r50/original-frost.png','shock':'r50/original-shock.png','poison':'r50/original-poison.png'}
    for key,path in glyphs.items():
        p=INK/path;im=Image.open(p)
        assets['glyph-'+key]={'asset':path,'size':list(im.size),'opticalBounds':[0,0,*im.size],'wholeImage':True,'existingStandaloneGlyph':True}
        component('Glyph'+key.title(),'glyph-'+key,L['stats']['icons'][key])
        # Menu-theme renderer needs the same standalone glyph, not a screenshot fragment.
        d=MENU/path;d.parent.mkdir(parents=True,exist_ok=True)
        if not d.exists():shutil.copy2(p,d)
    spec={'revision':81,'assets':assets,'components':comps,'sharedFrame':'menu-frame',
          'material':'menu-leather','backgroundChoices':False,'rendering':'whole PNG, uniform aspect-preserving display scale; no image edits or screenshot crops'}
    write(ROOT/'authoring/original-assets-r81.json',json.dumps(spec,indent=2)+'\n')
    write(ROOT/'PC-Preview/original-assets-r81.js','''/* Original independent R81 assets. Optical bounds never crop source pixels. */
(()=>{'use strict';
const DATA=__DATA__,BASE='../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/',NS='http://www.w3.org/2000/svg';
function fitted(key,dest){const a=DATA.assets[key],[x,y,w,h]=dest,[bx,by,bw,bh]=a.opticalBounds,s=Math.min(w/bw,h/bh);return [x+(w-bw*s)/2-bx*s,y+(h-bh*s)/2-by*s,a.size[0]*s,a.size[1]*s];}
function svg(parent,key,dest){const a=DATA.assets[key];if(!parent||!a)return null;const r=fitted(key,dest),n=document.createElementNS(NS,'image');for(const[k,v]of Object.entries({href:BASE+a.asset,x:r[0],y:r[1],width:r[2],height:r[3],preserveAspectRatio:'xMidYMid meet','data-original81':key}))n.setAttribute(k,v);parent.append(n);return n;}
function node(parent,key){if(!parent)return;let n=parent.querySelector(':scope>svg[data-original-asset81]');if(!n){n=document.createElementNS(NS,'svg');n.setAttribute('data-original-asset81',key);n.setAttribute('preserveAspectRatio','xMidYMid meet');n.setAttribute('aria-hidden','true');n.style.cssText='position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none';parent.prepend(n);}const w=parent.clientWidth,h=parent.clientHeight,stamp=[key,w,h].join(':');if(w&&h&&n.dataset.fit81!==stamp){n.dataset.fit81=stamp;n.setAttribute('viewBox',`0 0 ${w} ${h}`);n.replaceChildren();svg(n,key,[0,0,w,h]);}return n;}
window.OuroborosOriginal81={data:DATA,base:BASE,fitted,svg,node,url:key=>BASE+DATA.assets[key].asset};
})();
'''.replace('__DATA__',json.dumps(spec,separators=(',',':'))))
    native=ROOT/'native/GridInventory/src/ui'
    defs=[]
    for key,a in assets.items():
        name=''.join(s.title() for s in key.split('-'))
        defs.append(f'inline constexpr Asset {name}{{"{a["asset"]}",{cpp(a["opticalBounds"])},{a["size"][0]}.f,{a["size"][1]}.f}};')
    write(native/'OuroborosOriginalAssets81.h','''#pragma once
#include "ui/OuroborosLayout.h"
#include <imgui.h>
#include <algorithm>
namespace FUI::Theme {bool RasterAssetInfo(const char*,ImTextureID&,int&,int&);}
namespace FUI::OuroborosOriginalAssets81 {
using Rect=OuroborosLayout::Rect;
struct Asset {const char* path;Rect optical;float width,height;};
__DEFS__
inline Rect Fit(const Asset&a,Rect d){const auto&b=a.optical;const float s=(std::min)(d.w/b.w,d.h/b.h);return {d.x+(d.w-b.w*s)*.5f-b.x*s,d.y+(d.h-b.h*s)*.5f-b.y*s,a.width*s,a.height*s};}
inline bool Paint(ImDrawList*d,const Asset&a,Rect box,ImU32 tint=IM_COL32_WHITE){ImTextureID t{};int w=0,h=0;if(!d||box.w<=0||box.h<=0||!Theme::RasterAssetInfo(a.path,t,w,h))return false;auto r=Fit(a,box);d->AddImage(t,{r.x,r.y},{r.Right(),r.Bottom()},{0,0},{1,1},tint);return true;}
}
'''.replace('__DEFS__','\n'.join(defs)))
    write(native/'OuroborosApprovedReferenceRenderer79.h','''#pragma once
#include "ui/OuroborosOriginalAssets81.h"
#include <span>
namespace FUI::OuroborosApprovedReference79 {
using Rect=OuroborosLayout::Rect;
struct Quad {float tl,tr,bl,br,top,bottom;};
struct Patch {Rect source,target;};
struct Component {Rect bounds,target;const OuroborosOriginalAssets81::Asset* original;std::span<const Quad> quads{};std::span<const Patch> patches{};};
inline bool PaintAt(ImDrawList*d,const Component&p,Rect dest){return p.original&&OuroborosOriginalAssets81::Paint(d,*p.original,dest);}
inline bool PaintFrameAt(ImDrawList*d,const Component&p,Rect dest,float,float=24.f,float=28.f){return PaintAt(d,p,dest);}
}
''')
    defs=[]
    for name,c in comps.items():
        key=''.join(s.title() for s in c['assetKey'].split('-'))
        defs.append(f'inline constexpr Component {name}{{{cpp(c["bounds"])},{cpp(c["target"])},&OuroborosOriginalAssets81::{key}'+'};')
    # Geometry of the LIVE portrait only; frame remains a separate complete PNG.
    defs.append('inline constexpr std::array<OuroborosLayout::Point,9> IdentityPortraitInterior{{{.5f,0},{.85f,.1f},{1,.3f},{1,1},{0,1},{0,.3f},{.15f,.1f},{.35f,.02f},{.5f,0}}};')
    write(native/'OuroborosApprovedReference79.h','#pragma once\n#include "ui/OuroborosApprovedReferenceRenderer79.h"\n#include <array>\nnamespace FUI::OuroborosApprovedReference79 {\n'+'\n'.join(defs)+'\n}\n')
    p=ROOT/'PC-Preview/concept-inventory-r62.js';text=p.read_text()
    text=re.sub(r'const APPROVED79=.*?;\n',lambda _: 'const APPROVED79=window.OuroborosOriginal81.data;\n',text,count=1)
    p.write_text(text)

    # Conservative background seal measured from alpha; the PNG itself is untouched.
    frame=assets['menu-frame'];rgba=np.array(Image.open(SRC/'menu-frame.png'))
    rows=[]
    for y in range(55,881,4):
        xs=np.flatnonzero(np.all(rgba[y:y+4,:,3]>160,axis=0))
        if len(xs):rows.append([float(xs[0]+5),float(xs[-1]-5),float(xs[0]+5),float(xs[-1]-5),y,y+4])
    contour=[[r[0],r[4]] for r in rows]+[[r[1],r[5]] for r in reversed(rows)]
    outer=L['rects']['outerFrame'];f=fit(frame,outer);s=f[2]/frame['size'][0]
    mapped=lambda p:[f[0]+p[0]*s,f[1]+p[1]*s]
    ground=[mapped(p) for p in contour];op=L['equipment']['aperture'];invrows=[]
    for a,b,_,__,top,bottom in rows:
        a,b=f[0]+a*s,f[0]+b*s;top,bottom=f[1]+top*s,f[1]+bottom*s
        intervals=[(a,b)] if bottom<=op[1] or top>=op[1]+op[3] else [(a,op[0]),(op[0]+op[2],b)]
        for x,z in intervals:
            if z>x:invrows.append([x,z,x,z,top,bottom])
    def array(name,vs):return f'inline constexpr std::array<Quad,{len(vs)}> {name}{{{{'+','.join(cpp(v) for v in vs)+'}};'
    write(native/'OuroborosOuterFrame79.h','''#pragma once
#include "ui/OuroborosOriginalAssets81.h"
#include <array>
namespace FUI::OuroborosOuterFrame79 {
using Rect=OuroborosLayout::Rect;
struct Quad{float tl,tr,bl,br,top,bottom;};
inline constexpr const char* Asset="r81/menu-frame.png";
inline constexpr float SourceWidth=1672.f,SourceHeight=941.f,Corner=32.f;
__ROWS__
inline ImVec2 Point(Rect r,float,float x,float y){auto f=OuroborosOriginalAssets81::Fit(OuroborosOriginalAssets81::MenuFrame,r);float s=f.w/SourceWidth;return {f.x+x*s,f.y+y*s};}
inline bool Paint(ImDrawList*d,Rect r,float=1.f){return OuroborosOriginalAssets81::Paint(d,OuroborosOriginalAssets81::MenuFrame,r);}
template<class UV> inline void Ground(ImDrawList*d,Rect r,float u,ImTextureID t,UV uv){if(!d)return;for(const auto&q:GroundQuads){const auto a=Point(r,u,q.tl,q.top),b=Point(r,u,q.tr,q.top),c=Point(r,u,q.br,q.bottom),e=Point(r,u,q.bl,q.bottom);d->AddImageQuad(t,a,b,c,e,uv(a),uv(b),uv(c),uv(e));}}
}
'''.replace('__ROWS__',array('GroundQuads',rows)+'\n'+array('InventoryGround',invrows)))
    frameSpec={'revision':81,'asset':'r81/menu-frame.png','sourceSize':frame['size'],'opticalBounds':frame['opticalBounds'],'sealContour':contour,'inventoryGround':{'keep':[ground]},'wholeImage':True}
    write(ROOT/'authoring/approved-menu-frame-r81.json',json.dumps(frameSpec,indent=2)+'\n')
    # Existing preview API retained; all five menus use this single image.
    p=ROOT/'PC-Preview/nordic-frame-r71.js';text=p.read_text()
    text=re.sub(r'const EXACT_OUTER79=.*?;\n',lambda _:'const EXACT_OUTER79='+json.dumps(frameSpec,separators=(',',':'))+';\n',text,count=1)
    text=text.replace('r80/menu-frame.png','r81/menu-frame.png')
    start=text.index('function outerAxes79(') if 'function outerAxes79(' in text else text.index('function outerPoint79(')
    end=text.index('function pieces(',start)
    text=text[:start]+'''function outerPoint79(p,r){const f=window.OuroborosOriginal81.fitted('menu-frame',r),s=f[2]/1672;return [f[0]+p[0]*s,f[1]+p[1]*s];}
function outerGroundPoints(r){return EXACT_OUTER79.sealContour.map(p=>outerPoint79(p,r));}
function outerPieces79(r){const f=window.OuroborosOriginal81.fitted('menu-frame',r);return [{tile:'Whole81',source:[0,0,1672,941],rect:f,asset:EXACT}];}
'''+text[end:]
    text=re.sub(r'function groundAsset\(\)\{[^\n]*\}',"function groundAsset(){return window.OuroborosOriginal81.url('menu-leather');}",text,count=1)
    p.write_text(text)
    # Inventory material seal uses the identical transformed frame boundary.
    p=ROOT/'PC-Preview/concept-inventory-r62.js';text=p.read_text()
    text=re.sub(r'const OUTER_GROUND79=.*?;\n',lambda _:'const OUTER_GROUND79='+json.dumps(frameSpec['inventoryGround'],separators=(',',':'))+';\n',text,count=1)
    p.write_text(text)
    print('Published',len(assets),'whole original/standalone assets; one shared frame, one material.')

if __name__=='__main__':build()
