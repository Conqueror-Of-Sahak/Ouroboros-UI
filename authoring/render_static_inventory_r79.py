#!/usr/bin/env python3
"""Reproducible static source-layout check of the approved R79 inventory.

No browser/game is launched. Production SVG helpers execute in an SVG-only
recorder; geometry comes from approved-inventory-layout-r79.json. Existing
preview portraits/mannequin and labelled fixture text are context, not a save.
"""
from pathlib import Path
from hashlib import sha256
import argparse,base64,io,json,re,subprocess,tempfile
import xml.etree.ElementTree as ET
from PIL import Image
from render_static_tooltips_r79 import fixture_records,Canvas,SOURCES as TOOLTIP_SOURCES
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/qa-r79-ui-fixes'
NS='http://www.w3.org/2000/svg';XL='http://www.w3.org/1999/xlink'
ET.register_namespace('',NS);ET.register_namespace('xlink',XL)
def run(args,**kwargs):
    result=subprocess.run(args,text=True,capture_output=True,**kwargs)
    if result.returncode:
        raise RuntimeError(f"Command failed ({result.returncode}): {args[0]}\n{result.stderr}")
    return result.stdout

def preview_svg_commands(layout,work,owned_cells=153,storage=False):
    """Execute the shipping rim, arch, recovered-slice and tab painters."""
    driver=r'''const fs=require('fs'),vm=require('vm'),path=require('path');
const root=process.argv[2],state=JSON.parse(fs.readFileSync(process.argv[3],'utf8')),L=JSON.parse(fs.readFileSync(path.join(root,'authoring/approved-inventory-layout-r79.json'),'utf8'));
class E{constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.dataset={};this.style={};}
 setAttribute(k,v){this.attrs[k]=String(v)}append(...n){this.children.push(...n)}prepend(...n){this.children.unshift(...n)}replaceChildren(...n){this.children=n}querySelector(){return null}querySelectorAll(){return this.children.filter(n=>n.dataset.action)}get firstElementChild(){return this.children[0]}}
const document={documentElement:{dataset:{}},createElementNS:(_,t)=>new E(t),createElement:t=>new E(t)},window={};
const c={document,window};vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(root,'PC-Preview/nordic-frame-r71.js'),'utf8'),c);
const shell=new E('g'),grid=new E('g'),nav=new E('g'),underlay=new E('g');
const map=JSON.parse(fs.readFileSync(path.join(root,'authoring/recovered-silver-r79.json'),'utf8')).inventory;
const s=fs.readFileSync(path.join(root,'PC-Preview/concept-inventory-r62.js'),'utf8');
function functionSource(start,end){const a=s.indexOf(start),b=s.indexOf(end,a);if(a<0||b<a)throw Error('Missing production helper '+start);return s.slice(a,b)}
c.SILVER79=map;c.L=L;c.rect=()=>{};c.APPROVED79=JSON.parse(fs.readFileSync(path.join(root,'authoring/approved-reference-chrome-r79.json'),'utf8'));
c.element=(tag,attrs={})=>{const e=new E(tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);return e};
vm.runInContext(functionSource('function approvedGeometry79(','function identity(){'),c);
c.D=JSON.parse(fs.readFileSync(path.join(root,'authoring/concept-inventory-r62.json'),'utf8'));c.layer=()=>underlay;
vm.runInContext(functionSource('function surface(){','function patch('),c);c.surface();
vm.runInContext(functionSource('function outerFrame79(','// OUTER_FRAME79_END'),c);
shell.append(...c.outerFrame79(new E('div')).children);
for(const key of ['EquipmentArch','EquipmentBase'])shell.append(...c.approvedChrome79(new E('div'),key).children);
// No ornamental grid frame.
vm.runInContext(functionSource('function inventoryTab79(','function nav(options='),c);
vm.runInContext(functionSource('function gridLines75(','function grid(){'),c);
const navigation=c.navigationLayout79();
for(const [i,tab] of navigation.tabs.entries())c.inventoryTab79(nav,tab.rect,i);
const pieces={};for(const key of [...L.stats.chromeComponents,'IdentityPortrait','IdentityXP',...['Health','Magicka','Stamina','Armor','Damage','Carry','Fire','Frost','Shock','Poison'].map(k=>'Glyph'+k)])pieces[key]=c.approvedChrome79(new E('div'),key);
const party=L.party.cells.map((p,i)=>c.approvedChrome79(new E('div'),'party-'+i,{...c.APPROVED79.components['Party'+i],targetFrameMode:'nine-slice',sourceEdgeX:12,sourceEdgeY:12,edgeScale:p.rect[2]/c.APPROVED79.components['Party'+i].bounds[2]},i===0?p.selectedRect:p.rect,i===0?p.selectedRect:p.rect));
const locks=new E('g'),lockIndices=[];
for(let index=state.ownedCells;index<L.grid.totalCells;index++){
 const row=Math.floor(index/L.grid.columns);
 c.lockedCell79(locks,[L.grid.rect[0]+index%L.grid.columns*L.grid.cell,L.grid.rect[1]+row*L.grid.cell,L.grid.cell,L.grid.cell]);lockIndices.push(index);
}
const rows=L.grid.visibleRows,F=1536/1672;
const nodes={board:{dataset:{rows},scrollTop:0},backpack:new E('div'),sideStorage65:new E('div')};
nodes.backpack.append=(...children)=>{for(const n of children)nodes[n.id]=n};
nodes.sideStorage65.append=nodes.backpack.append;
c.$=id=>nodes[id];c.F=F;c.rect=(n,r)=>n.rect=r;c.write=(n,k,v)=>n.style[k]=String(v);
const core=fs.readFileSync(path.join(root,'PC-Preview/preview-core-r45.js'),'utf8');
vm.runInContext(core.slice(core.indexOf('function packPreviewSurface79('),core.indexOf('function usePreviewSurface79(')),c);
const keysSurface=c.packPreviewSurface79(Array.from({length:40},(_,i)=>({i,w:1,h:1})),6,3);
window.OuroborosSpecialTray={selected:'keys'};
const gridLines=new E('g');c.gridLines75(gridLines,L.grid.columns*33,L.grid.visibleRows*33,33,L.grid.totalCells);
const storageLines=new E('g');c.gridLines75(storageLines,198,99);
const storageFrame=new E('g');window.OuroborosNordicFrame71.draw(storageFrame,L.storage.frame,13/F,1/F);
vm.runInContext(functionSource('function updateRange(){','function active(){'),c);c.updateRange();
const pagers=Object.fromEntries(['main','quest','keys'].map(board=>[board,nodes['inventoryPager79-'+board]]).filter(([,host])=>host));
const reference=fs.readFileSync(path.join(root,'PC-Preview/reference-layout-r34.js'),'utf8');
const footerHost=new E('div');nodes.referenceControls34=footerHost;
Object.assign(c,{footer:footerHost,promptDevice:'gamepad',invTab:'INVENTORY',focus:{board:'main'},footerKey:'',glyph35:key=>key,remember:()=>{},el:(tag,cls,parent)=>{const n=new E(tag);n.className=cls;parent?.append(n);return n}});
vm.runInContext(reference.slice(reference.indexOf('function footerSync(){'),reference.indexOf('function refresh(){',reference.indexOf('function footerSync(){'))),c);c.footerSync();
vm.runInContext(functionSource('function footer(){','function updateRange(){'),c);c.footer();
const footer={hidden:footerHost.style.display==='none',rect:footerHost.rect||null,actions:footerHost.style.display==='none'?[]:footerHost.children.filter(n=>n.style.display!=='none').map(n=>({action:n.dataset.action,ariaLabel:n.attrs['aria-label'],column:Number(n.style['grid-column']),row:Number(n.style['grid-row'])}))};
const partySource=fs.readFileSync(path.join(root,'PC-Preview/fix43-party.js'),'utf8');
window.OuroborosReference34={previewPortrait:id=>'preview-assets/reference-r41/portrait_'+id+'_r41.png'};
vm.runInContext(partySource.slice(partySource.indexOf('function samplePortrait79('),partySource.indexOf('\nbook.images',partySource.indexOf('function samplePortrait79('))),c);
const portraits=['player','inigo','lucien','auri','serana'].map(id=>c.partyPortrait79(id));
const identityPortrait=c.identityPortraitGeometry79(),identityPhoto=c.samplePortrait79('player');
const rail=nodes.conceptInventoryScroll62;
const scrollbar=rail?{rect:rail.rect,thumbTop:parseFloat(rail.firstElementChild.style.top)/F,thumbHeight:parseFloat(rail.firstElementChild.style.height)/F}:null;
const storage=!state.storage?null:{visible:keysSurface,fit:c.pageGridGeometry79(6,3,L.storage.grid),frame:storageFrame,lines:storageLines};
process.stdout.write(JSON.stringify({shell,grid,gridLines,nav,underlay,navigation,party,portraits,identityPortrait,identityPhoto,footer,locks,lockIndices,scrollbar,pagers,storage,...pieces}));'''
    node=work/'record.cjs';node.write_text(driver)
    state=work/'grid-state.json';state.write_text(json.dumps({'ownedCells':owned_cells,'storage':storage}))
    return json.loads(run(['node',str(node),str(ROOT),str(state)]))

def xp_commands(layout,work):
    """Record the actual native Experience material painter at fixture70%."""
    asset=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/hud-energy-liquid-v20.png'
    with Image.open(asset) as im:iw,ih=im.size
    stub=r"""#pragma once
#include <cstdint>
#include <iostream>
#include <string>
using ImU32=std::uint32_t;using ImTextureID=std::uintptr_t;
struct ImVec2{float x,y;};struct ImVec4{float x,y,z,w;};
#define IM_COL32(R,G,B,A) (ImU32(R)|(ImU32(G)<<8)|(ImU32(B)<<16)|(ImU32(A)<<24))
#define IM_COL32_WHITE IM_COL32(255,255,255,255)
namespace ImGui{inline ImVec4 ColorConvertU32ToFloat4(ImU32 c){return {float(c&255)/255,float((c>>8)&255)/255,float((c>>16)&255)/255,float((c>>24)&255)/255};}}
struct ImDrawList{bool comma=false;
 void start(const char* k){if(comma)std::cout<<',';comma=true;std::cout<<"{\"kind\":\""<<k<<"\"";}
 void box(ImVec2 a,ImVec2 b){std::cout<<",\"rect\":["<<a.x<<','<<a.y<<','<<b.x-a.x<<','<<b.y-a.y<<']';}
 void AddRectFilled(ImVec2 a,ImVec2 b,ImU32 color,float radius=0){start("rect");box(a,b);std::cout<<",\"colour\":"<<color<<",\"radius\":"<<radius<<'}';}
 void PushClipRect(ImVec2 a,ImVec2 b,bool){start("clip");box(a,b);std::cout<<'}';}
 void PopClipRect(){start("pop");std::cout<<'}';}
 void AddImage(ImTextureID,ImVec2 a,ImVec2 b,ImVec2 uv0,ImVec2 uv1,ImU32 color){start("image");box(a,b);std::cout<<",\"uv\":["<<uv0.x<<','<<uv0.y<<','<<uv1.x<<','<<uv1.y<<"],\"colour\":"<<color<<'}';}
 void AddRectFilledMultiColor(ImVec2 a,ImVec2 b,ImU32 c0,ImU32 c1,ImU32 c2,ImU32 c3){start("gradient");box(a,b);std::cout<<",\"colours\":["<<c0<<','<<c1<<','<<c2<<','<<c3<<"]}";}
};
"""
    (work/'imgui.h').write_text(stub)
    x,y,w,h=layout['identity']['fields']['xp']
    cpp='#include "ui/OuroborosCrystalBar.h"\nnamespace FUI::Theme {bool RasterAssetInfo(const char*,ImTextureID& t,int& w,int& h){t=1;w='+str(iw)+';h='+str(ih)+';return true;}}\nint main(){ImDrawList d;std::cout<<\'[\';FUI::OuroborosCrystalBar::Draw(&d,{'+str(x)+'f,'+str(y)+'f},{'+str(x+w)+'f,'+str(y+h)+'f},.7f,IM_COL32(178,193,207,255),FUI::OuroborosCrystalBar::Material::Experience);std::cout<<\']\';}'
    (work/'xp.cpp').write_text(cpp);exe=work/'xp'
    run(['g++','-std=c++20','-I'+str(work),'-I'+str(ROOT/'native/GridInventory/src'),str(work/'xp.cpp'),'-o',str(exe)])
    return json.loads(run([str(exe)]))

def inventory_fit(work,width=1920,height=1080):
    """Read the actual native fit, so evidence cannot silently use stale padding."""
    cpp=work/'fit.cpp';exe=work/'fit'
    cpp.write_text('#include "ui/OuroborosLayout.h"\n#include <iostream>\n#include <iomanip>\nint main(){auto l=FUI::OuroborosLayout::FitInventory('+str(width)+','+str(height)+',10);std::cout<<std::setprecision(12)<<"["<<l.scale*(1536.0/1672.0)<<","<<l.offset.x<<","<<l.offset.y<<"]";}')
    run(['g++','-std=c++20','-I'+str(ROOT/'native/GridInventory/src'),str(cpp),'-o',str(exe)])
    return json.loads(run([str(exe)]))

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--owned-cells',type=int,default=77);parser.add_argument('--storage',action='store_true');parser.add_argument('--output',default='static-inventory-layout');args=parser.parse_args()
    OUT.mkdir(parents=True,exist_ok=True)
    source_files=['authoring/render_static_inventory_r79.py','authoring/approved-inventory-layout-r79.json','authoring/concept-inventory-r62.json','authoring/recovered-silver-r79.json','PC-Preview/nordic-frame-r71.js','PC-Preview/concept-inventory-r62.js','PC-Preview/concept-inventory-r62.css','PC-Preview/reference-layout-r34.js','PC-Preview/preview-core-r45.js','native/GridInventory/src/ui/OuroborosLayout.h','native/GridInventory/src/ui/OuroborosInventoryFit79.h','authoring/inventory-fit-r79.json','native/GridInventory/src/ui/OuroborosInventoryLayout79.h','native/GridInventory/src/ui/OuroborosConceptInventory62.h','native/GridInventory/src/ui/OuroborosConceptNavigation62.h']
    source_files+=['native/GridInventory/src/ui/OuroborosCrystalBar.h','PC-Preview/fix43-party.js','authoring/approved-reference-chrome-r79.json','native/GridInventory/src/ui/OuroborosApprovedReference79.h','native/GridInventory/src/ui/OuroborosApprovedReferenceRenderer79.h','native/GridInventory/src/ui/OuroborosStatsPanel.cpp']+[str(p.relative_to(ROOT)) for p in (ROOT/'authoring/approved-reference-chrome-r79').glob('*.json')]
    source_files+=['authoring/outer-frame-r79.json','authoring/build_outer_frame_r79.py','native/GridInventory/src/ui/OuroborosOuterFrame79.h','native/GridInventory/src/game/OuroborosPortraitGeometry79.h','native/GridInventory/src/game/OuroborosPortrait.cpp','native/GridInventory/src/game/OuroborosPortrait.h']
    source_files=sorted(set(source_files+TOOLTIP_SOURCES+['native/GridInventory/src/ui/Grid.cpp','native/GridInventory/src/ui/OuroborosInventoryViewport.h']))
    source_hashes={p:sha256((ROOT/p).read_bytes()).hexdigest() for p in source_files}
    L=json.loads((ROOT/'authoring/approved-inventory-layout-r79.json').read_text())
    owned=max(0,min(L['grid']['totalCells'],args.owned_cells));rows=L['grid']['visibleRows']
    assert L['grid']['columns']==17 and rows==9 and L['grid']['totalCells']==153
    inventory=json.loads((ROOT/'authoring/concept-inventory-r62.json').read_text())
    with tempfile.TemporaryDirectory(prefix='static-r79-') as tmp:
        commands=preview_svg_commands(L,Path(tmp),owned,args.storage);tooltips=fixture_records(Path(tmp));xp=xp_commands(L,Path(tmp));factor,ox,oy=inventory_fit(Path(tmp))
        viewport_checks=[]
        for width,height in [(1280,720),(1920,1080),(2560,1440),(3440,1440)]:
            scale,offset_x,offset_y=inventory_fit(Path(tmp),width,height)
            gx,gy,gw,gh=L['grid']['rect'];frame=[offset_x+gx*scale,offset_y+gy*scale,gw*scale,gh*scale]
            assert frame[0]>=0 and frame[1]>=0 and frame[0]+frame[2]<=width and frame[1]+frame[3]<=height
            assert abs(gw/17-gh/9)<1e-5
            viewport_checks.append({'viewport':[width,height],'grid':frame,'visibleCells':153,'squareCells':True,'scrolling':False})
    assert commands['scrollbar'] is None and 'main' not in commands['pagers']
    assert len(commands['lockIndices'])==153-owned
    svg=ET.Element(f'{{{NS}}}svg',{'width':'2560','height':'1440','viewBox':'0 0 1920 1080'})
    defs=ET.SubElement(svg,f'{{{NS}}}defs')
    textures={};asset_hashes={};serial=0
    def el(parent,tag,**attrs):
        return ET.SubElement(parent,f'{{{NS}}}{tag}',{k.replace('_','-'):str(v) for k,v in attrs.items()})
    def texture(path):
        path=path.resolve()
        if path not in textures:
            assert path.is_file(),str(path)
            with Image.open(path) as im: size=im.size
            tid='texture-'+str(len(textures));raw=path.read_bytes()
            node=el(defs,'image',id=tid,width=size[0],height=size[1],preserveAspectRatio='none')
            node.set(f'{{{XL}}}href','data:image/png;base64,'+base64.b64encode(raw).decode())
            textures[path]=(tid,size);asset_hashes[str(path.relative_to(ROOT))]=sha256(raw).hexdigest()
        return textures[path]
    def use(parent,path,x=0,y=0,w=None,h=None,**attrs):
        tid,size=texture(path);w=size[0] if w is None else w;h=size[1] if h is None else h
        n=el(parent,'use',transform=f'translate({x} {y}) scale({w/size[0]} {h/size[1]})',**attrs)
        n.set(f'{{{XL}}}href','#'+tid);return n
    def exact_pixel_crop(parent,path,source):
        # Preclip only this repeated23x29 source viewport. Inkscape otherwise
        # allocates a full atlas surface for every visible lock. These pixels
        # are unchanged and the recorded production SVG fit remains exact.
        path=path.resolve();sx,sy,sw,sh=source
        assert all(float(v).is_integer() for v in source)
        key=(path,tuple(source))
        if key not in textures:
            with Image.open(path) as im:
                assert 0<=sx<sx+sw<=im.width and 0<=sy<sy+sh<=im.height
                pixels=im.crop((int(sx),int(sy),int(sx+sw),int(sy+sh)))
                encoded=io.BytesIO();pixels.save(encoded,format='PNG')
            tid='texture-'+str(len(textures));node=el(defs,'image',id=tid,width=sw,height=sh,preserveAspectRatio='none')
            node.set(f'{{{XL}}}href','data:image/png;base64,'+base64.b64encode(encoded.getvalue()).decode())
            textures[key]=(tid,(sw,sh));asset_hashes[str(path.relative_to(ROOT))]=sha256(path.read_bytes()).hexdigest()
        n=el(parent,'use');n.set(f'{{{XL}}}href','#'+textures[key][0])
    def polygon(parent,points,**attrs):
        return el(parent,'polygon',points=' '.join(f'{p[0]},{p[1]}' for p in points),**attrs)
    def clip(points):
        nonlocal serial
        serial+=1;cid=f'clip-{serial}';n=el(defs,'clipPath',id=cid,clipPathUnits='userSpaceOnUse')
        polygon(n,points);return cid
    def crop(parent,path,src,dst,size=None):
        x,y,w,h=dst
        n=el(parent,'svg',x=x,y=y,width=w,height=h,viewBox=' '.join(map(str,src)),preserveAspectRatio='none',overflow='hidden')
        physical=texture(path)[1] if size is None else size
        sx,sy,sw,sh=src
        viewport=el(n,'g',clip_path='url(#'+clip([[sx,sy],[sx+sw,sy],[sx+sw,sy+sh],[sx,sy+sh]])+')')
        use(viewport,path,w=physical[0],h=physical[1]);return n
    def text(parent,value,r,size,align='center',colour='#e7e3dc',family='DejaVu Serif',weight='normal'):
        x,y,w,h=r;anchor={'left':'start','center':'middle','right':'end'}[align]
        xx=x if align=='left' else x+w if align=='right' else x+w/2
        n=el(parent,'text',x=xx,y=y+h*.5+size*.34,font_size=size,font_family=family,
             text_anchor=anchor,fill=colour,font_weight=weight)
        n.text=value;return n
    def from_command(parent,node,unwrap=False):
        if unwrap:
            for child in node['children']:from_command(parent,child)
            return
        attrs=node['attrs'].copy();tag=node['tag']
        # Browser SVG accepts CSS hexadecimal alpha, but this Inkscape version
        # needs the equivalent explicit opacity attributes for the same paint.
        for paint in ['fill','stroke']:
            value=attrs.get(paint,'')
            if re.fullmatch(r'#[0-9a-fA-F]{4}',value):value='#'+''.join(c*2 for c in value[1:])
            if re.fullmatch(r'#[0-9a-fA-F]{8}',value):
                attrs[paint]=value[:7];attrs[paint+'-opacity']=str(int(value[7:],16)/255*float(attrs.get(paint+'-opacity',1)))
        if tag=='svg' and attrs.get('data-locked79-marker')=='silver-padlock':
            source=list(map(float,attrs['viewBox'].split()));assert len(node['children'])==1
            image=node['children'][0];assert image['tag']=='image'
            path=(ROOT/'PC-Preview'/image['attrs']['href']).resolve()
            attrs['viewBox']=f'0 0 {source[2]} {source[3]}'
            n=el(parent,tag,**attrs);exact_pixel_crop(n,path,source);return
        if tag=='image':
            path=(ROOT/'PC-Preview'/attrs.pop('href')).resolve()
            x,y,w,h=[float(attrs.get(k,0)) for k in ['x','y','width','height']]
            group=el(parent,'g',**{k:v for k,v in attrs.items() if k in ['clip-path','mask','opacity']})
            if attrs.get('preserveAspectRatio','none')!='none':
                iw,ih=texture(path)[1];scale=(max if 'slice' in attrs.get('preserveAspectRatio','') else min)(w/iw,h/ih)
                x+=(w-iw*scale)/2;y+=(h-ih*scale)/2;w=iw*scale;h=ih*scale
            use(group,path,x,y,w,h)
            return
        for key in ['x','y','width','height']:
            if key in attrs:assert re.fullmatch(r'-?\d+(?:\.\d+)?(?:e[+-]?\d+)?',attrs[key],re.I),attrs
        n=el(parent,tag,**attrs);children=n
        if tag=='svg' and 'viewBox' in attrs:
            # Inkscape does not consistently enforce nested SVG overflow
            # when a referenced bitmap is used. Make the exact same source
            # viewport explicit; production browser/native crop geometry is
            # unchanged.
            sx,sy,sw,sh=map(float,attrs['viewBox'].split())
            children=el(n,'g',clip_path='url(#'+clip([[sx,sy],[sx+sw,sy],[sx+sw,sy+sh],[sx,sy+sh]])+')')
        for child in node['children']:from_command(children,child)
    use(svg,ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/inventory-world-r75.png',w=1920,h=1080)
    el(svg,'rect',width=1920,height=1080,fill='#080b0d',fill_opacity='.35')
    stage=el(svg,'g',transform=f'translate({ox} {oy}) scale({factor})')
    material=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/black-leather-r62.png'
    original=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/02_Inventory.png'
    assert len(commands['underlay']['children'])==1
    from_command(stage,commands['underlay']['children'][0],unwrap=True)
    from_command(stage,commands['shell'],unwrap=True)
    # The entire normal14×17 grid and all85 sealed cells are simultaneously visible.
    x,y,w,h=L['grid']['rect'];cell=L['grid']['cell']
    from_command(stage,commands['locks'],unwrap=True)
    padding=[]
    lines=el(stage,'g',transform=f'translate({x} {y}) scale({cell/33})')
    from_command(lines,commands['gridLines']['children'][0],unwrap=True)
    from_command(stage,commands['grid'],unwrap=True)
    scrollbar=commands['scrollbar']
    from_command(stage,commands['nav'],unwrap=True)
    def chip(label,r,size=16):
        x,y,w,h=r;el(stage,'rect',x=x,y=y,width=w,height=h,rx=w*.15,fill='none',stroke='#9f9d95',stroke_width=1)
        text(stage,label,r,size,family='DejaVu Sans')
    chip('LB',L['nav']['previous']);chip('RB',L['nav']['next'])
    # Existing offline preview portraits. The selected player's tab is raised.
    def portrait(path,r,polygon=None,contain=False):
        nonlocal serial
        serial+=1;cid='portrait-'+str(serial);cl=el(defs,'clipPath',id=cid,clipPathUnits='userSpaceOnUse')
        x,y,w,h=r;a=w/2;d=f'M{x},{y+h}V{y+a}A{a},{a} 0 0 1 {x+w},{y+a}V{y+h}Z'
        if polygon:el(cl,'polygon',points=' '.join(f'{x+px*w},{y+py*h}' for px,py in polygon))
        else:el(cl,'path',d=d)
        g=el(stage,'g',clip_path='url(#'+cid+')')
        iw,ih=texture(path)[1];scale=(min if contain else max)(w/iw,h/ih);use(g,path,x+(w-iw*scale)/2,y+(h-ih*scale)/2,iw*scale,ih*scale)
    for i,(name,cell) in enumerate(zip(['player','inigo','lucien','auri','serana'],L['party']['cells'])):
        portrait(ROOT/'PC-Preview'/commands['portraits'][i],cell['selectedPhotoRect'] if i==0 else cell['photoRect'],contain=i==0)
        from_command(stage,commands['party'][i],unwrap=True)
    chip('LT',L['party']['previous'],19);chip('RT',L['party']['next'],19)
    # The dedicated side book opens the default-closed Quest/Keys overlay.
    x,y,w,h=L['storage']['access'];use(stage,ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'/L['storage']['accessAsset'],x,y,w,h)
    identity=commands['identityPortrait'];portrait(ROOT/'PC-Preview'/commands['identityPhoto'],identity['rect'],identity['polygon'])
    for key in [*L['stats']['chromeComponents'],'IdentityPortrait','IdentityXP',*['Glyph'+v for v in ['Health','Magicka','Stamina','Armor','Damage','Carry','Fire','Frost','Shock','Poison']]]:from_command(stage,commands[key],unwrap=True)
    fields=L['identity']['fields']
    z=1
    text(stage,'DOVAHKIIN',fields['name'],18*z,'left')
    race=fields['race'];level=fields['level'];text(stage,'Nord · Level 24',[race[0],race[1],level[0]+level[2]-race[0],race[3]],14*z,'left')
    text(stage,'XP 700 / 1000',fields['xpText'],14*z,'left')
    fixture_values={'health':'320','magicka':'240','stamina':'100','armor':'365','damage':'74','carry':'0 / 77','fire':'45%','frost':'30%','shock':'25%','poison':'15%','regen_health':'1.2%','regen_magicka':'3.0%','regen_stamina':'5.0%','gold':'2,864'}
    captions={'health':'HEALTH','magicka':'MAGICKA','stamina':'STAMINA','armor':'ARMOR','damage':'DAMAGE','carry':'CARRY SLOTS','fire':'FIRE','frost':'FROST','shock':'SHOCK','poison':'POISON','regen_health':'Health Regen.','regen_magicka':'Magicka Regen.','regen_stamina':'Stamina Regen.','gold':'Septims'}
    colours={'health':'#ee9694','magicka':'#9dceed','stamina':'#badb98','armor':'#c2cedc','damage':'#e4ada1','carry':'#c1c9d5','fire':'#e6a38d','frost':'#a8dceb','shock':'#83b5ed','poison':'#bfd992','regen_health':'#e4e6e8','regen_magicka':'#e4e6e8','regen_stamina':'#e4e6e8'}
    for key,label in captions.items():
        regen=key.startswith('regen_');resist=key in ['fire','frost','shock','poison'];f=L['stats']['fields']
        size=14*z
        text(stage,label,f[key+'Label'],size,'left' if regen or resist or key=='gold' else 'center','#e4e6e8')
        text(stage,fixture_values[key],f[key+'Value'],16*z,'right' if regen or resist or key=='gold' else 'center',colours.get(key,'#e7e3dc'))
    # The available authored actor is an opaque screenshot crop. Keep this
    # static fixture's world aperture clear, as the live game actor would be.
    ax,ay,aw,ah=L['equipment']['model']
    text(stage,'Live character preview',[ax,ay+ah-48,aw,25],12,'center','#c8cbc6','DejaVu Sans')
    approved=json.loads((ROOT/'authoring/approved-reference-chrome-r79.json').read_text())['components'];stats=approved['Stats'];bx,by,bw,bh=stats['bounds'];tx,ty,tw,th=stats['target']
    heading=L['stats']['resistanceHeading']
    text(stage,'RESISTANCES',heading,14*z)
    # Production crystal commands retain their continuous texture crop and
    # measured70% clip. The original pointed inner rail supplies the outer clip.
    xp_spec=approved['IdentityXP'];bx,by,bw,bh=xp_spec['bounds'];tx,ty,tw,th=xp_spec['target']
    points=[[tx+(x-bx)*tw/bw,ty+(y-by)*th/bh] for x,y in xp_spec['holes'][0]]
    xp_parent=el(stage,'g',clip_path='url(#'+clip(points)+')');xp_group=xp_parent
    def rgba(value):return '#%02x%02x%02x'%(value&255,(value>>8)&255,(value>>16)&255),((value>>24)&255)/255
    for i,cmd in enumerate(xp):
        kind=cmd['kind']
        if kind=='pop':xp_group=xp_parent;continue
        x,y,w,h=cmd['rect']
        if kind=='clip':xp_group=el(xp_parent,'g',clip_path='url(#'+clip([[x,y],[x+w,y],[x+w,y+h],[x,y+h]])+')');continue
        if kind=='rect':
            colour,alpha=rgba(cmd['colour']);el(xp_group,'rect',x=x,y=y,width=w,height=h,rx=cmd['radius'],fill=colour,fill_opacity=alpha)
        elif kind=='gradient':
            gid='xp-gradient-'+str(i);g=el(defs,'linearGradient',id=gid,x1=0,y1=0,x2=0,y2=1)
            for offset,c in [(0,cmd['colours'][0]),(1,cmd['colours'][2])]:
                colour,alpha=rgba(c);el(g,'stop',offset=offset,stop_color=colour,stop_opacity=alpha)
            el(xp_group,'rect',x=x,y=y,width=w,height=h,fill='url(#'+gid+')')
        elif kind=='image':
            asset=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/hud-energy-liquid-v20.png';iw,ih=texture(asset)[1];u0,v0,u1,v1=cmd['uv']
            fid='xp-tint-'+str(i);f=el(defs,'filter',id=fid,color_interpolation_filters='sRGB');c=cmd['colour'];r,g,b,a=[((c>>shift)&255)/255 for shift in [0,8,16,24]]
            el(f,'feColorMatrix',type='matrix',values=f'{r} 0 0 0 0  0 {g} 0 0 0  0 0 {b} 0 0  0 0 0 {a} 0')
            group=el(xp_group,'g',filter='url(#'+fid+')');crop(group,asset,[u0*iw,v0*ih,(u1-u0)*iw,(v1-v0)*ih],[x,y,w,h])

    # Execute native content flow and the exact shipping preview shell painter.
    # This moderate sample is fixture content, positioned over the character.
    card=next(c for c in tooltips['cards'] if c['tier']==0 and c['mode']==0)
    tooltip_canvas=Canvas(1920,1080);tooltip_canvas.root=svg;tooltip_canvas.defs=defs
    tooltip_canvas.card(svg,card,card['placed'][0],card['placed'][1]);asset_hashes.update(tooltip_canvas.hashes)
    # Optional collection fixture uses the shipping packer, fit, frame painter
    # and updateRange controls. Items are explicit sample keys;18 fit and22 remain recorded as excess.
    storage=commands['storage']
    if storage:
        sx,sy,sw,sh=L['storage']['frame'];el(stage,'rect',x=sx,y=sy,width=sw,height=sh,fill='#101111')
        use(stage,material,sx,sy,sw,sh)
        from_command(stage,storage['frame'],unwrap=True)
        for i,label in enumerate(['QUEST ITEMS','KEYS']):text(stage,label,L['storage']['tabs'][i],18,'center','#e7e3dc')
        sx,sy,sw,sh=L['storage']['grid'];cell=sw/6
        group=el(stage,'g',transform=f'translate({sx} {sy}) scale({cell/33})')
        from_command(group,storage['lines']['children'][0],unwrap=True)
        for item in storage['visible']['items']:
            use(stage,ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r60/key.png',sx+item['x']*cell+2,sy+item['y']*cell+2,cell-4,cell-4)
        text(stage,str(len(storage['visible']['unplaced']))+' items need free slots',[sx,sy+sh+3,sw,18],14,'left','#dcdbd2')
    # Production footer() intentionally keeps the original stone pedestal clear.
    assert commands['footer']['hidden'] and not commands['footer']['actions']
    footer_css=(ROOT/'PC-Preview/concept-inventory-r62.css').read_text()
    # Explicitly labelled focus fixture: the border comes from the shipping CSS.
    focus_colour,focus_width=re.search(r'#screen #padFocus34\{border:(\d+)px solid (#[0-9a-f]{6})',footer_css).groups()[::-1]
    focus_rect=[L['grid']['rect'][0]+L['grid']['cell'],L['grid']['rect'][1]+L['grid']['cell'],L['grid']['cell'],L['grid']['cell']]
    preview_factor=1536/1672
    inset=float(focus_width)/preview_factor/2
    if not storage:el(stage,'rect',x=focus_rect[0]+inset,y=focus_rect[1]+inset,width=focus_rect[2]-2*inset,height=focus_rect[3]-2*inset,fill='none',stroke=focus_colour,stroke_width=2*inset)
    text(svg,'STATIC SOURCE FIXTURE · NOT IN-GAME',[1110,8,780,23],11,'right','#b4bec8','DejaVu Sans',weight='bold')
    text(svg,'153 slots · 77 usable / 76 padlocked · sample data · live actor placeholder',[1110,27,780,21],10,'right','#8995a1','DejaVu Sans')
    svg_path=OUT/(args.output+'.svg');png_path=OUT/(args.output+'.png')
    ET.ElementTree(svg).write(svg_path,encoding='utf-8',xml_declaration=True)
    run(['inkscape',str(svg_path),'--export-type=png','--export-filename='+str(png_path),'--export-width=2560','--export-height=1440'])
    with Image.open(png_path) as result:assert result.size==(2560,1440)
    changed=[p for p,h in source_hashes.items() if sha256((ROOT/p).read_bytes()).hexdigest()!=h]
    proof={'label':'Static source layout check','dimensions':[2560,1440],'renderer':'Inkscape SVG rasterization','browserRendered':False,'skyrimTested':False,'interim':False,'tooltipIncluded':True,'productionFunctions':['surface','outerFrame79','OuroborosNordicFrame71::outer','OuroborosLayout::FitInventory','approvedGeometry79','approvedChrome79','inventoryTab79','OuroborosTooltipContent79::Fit','OuroborosTooltipLayout::PlaceOverCharacter','compactShell79'],'fixtureContent':'Existing offline preview portraits, live actor placeholder and subdued inventory-world-r75 background; representative explicit fixture stats and input labels.','tooltip':{k:v for k,v in card.items() if k not in ['runs','shell']},'geometryContract':'authoring/approved-inventory-layout-r79.json','geometry':{'factor':factor,'offset':[ox,oy]},'assetSha256':asset_hashes,'sourceSha256':source_hashes,'sourcesChangedDuringRender':changed,'svgSha256':sha256(svg_path.read_bytes()).hexdigest(),'pngSha256':sha256(png_path.read_bytes()).hexdigest()}
    proof['productionFunctions']+=['lockedCell79','updateRange','navigationLayout79','footerSync','footer','samplePortrait79','identityPortraitGeometry79','partyPortrait79','gridLines75','packPreviewSurface79','pageGridGeometry79'];proof['experience']={'progress':0.7,'productionFunction':'OuroborosCrystalBar::Draw','commands':xp,'clip':'IdentityXP original pointed interior'};proof['productionFunctions']+=['OuroborosCrystalBar::Draw'];proof['footer']=commands['footer'];proof['navigation']=commands['navigation'];proof['portraits']=commands['portraits'];proof['focusFixture']={'rect':focus_rect,'source':'PC-Preview/concept-inventory-r62.css #padFocus34','emptyCell':True};proof['scrollbar']=scrollbar;proof['lockedSlots']={'ownedCells':owned,'totalCells':L['grid']['totalCells'],'lockedCells':L['grid']['totalCells']-owned,'visibleRows':rows,'scrollExtentRows':rows,'firstVisibleRow':0,'columns':14,'scrolling':False,'ordinaryPager':False,'visibleLockedCount':len(commands['lockIndices']),'visibleLockedIndices':commands['lockIndices'],'visibleInvalidPadding':padding,'glyphSource':[87,757,23,29],'proportionalFit':[14/33,21/33],'samePainterAsLivePreview':True,'staticBitmapOptimization':'Lossless exact23x29 source-pixel crop, with recorded production viewport and fit unchanged'}
    proof['fixedGridContract']={'normalVisibleCells':153,'paging':False,'normalPager':False,'normalScroll':False,'viewportChecks':viewport_checks,'storage':storage,'pagers':commands['pagers']};proof['identityPortrait']=commands['identityPortrait'];proof['focusFixture']['visible']=not bool(storage)
    (OUT/(args.output+'.json')).write_text(json.dumps(proof,indent=2)+'\n')
    print(json.dumps({'svg':str(svg_path),'png':str(png_path),'assets':len(asset_hashes),'dimensions':[2560,1440],'interim':False,'sourcesChanged':changed}))
if __name__=='__main__':main()
