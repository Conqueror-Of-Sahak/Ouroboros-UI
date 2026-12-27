#!/usr/bin/env python3
"""Static fixture checks: production native content flow and preview shell crops.
No browser or Skyrim is launched. Text metrics come from the shipping Roman font.
"""
from pathlib import Path
from hashlib import sha256
import argparse,base64,json,subprocess,tempfile
import xml.etree.ElementTree as ET
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/qa-r79'
NS='http://www.w3.org/2000/svg';XL='http://www.w3.org/1999/xlink'
ET.register_namespace('',NS);ET.register_namespace('xlink',XL)
FONT=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/ConceptRoman-Regular.ttf'
SOURCES=['authoring/render_static_tooltips_r79.py','authoring/gem-tooltip-frames-r79.json','tests/tooltip-native-r79.py','PC-Preview/concept-tooltip-r63.js','PC-Preview/concept-tooltip-r63.css','native/GridInventory/src/ui/OuroborosTooltipContent79.h','native/GridInventory/src/ui/OuroborosTooltipLayout.h','native/GridInventory/src/ui/OuroborosItemTooltip.cpp','native/GridInventory/src/ui/OuroborosGemTooltipFrames79.h','native/GridInventory/src/ui/OuroborosTooltipStyle79.h','native/GridInventory/src/ui/OuroborosLayout.h','native/GridInventory/src/ui/OuroborosInventoryFit79.h','authoring/inventory-fit-r79.json','native/GridInventory/src/ui/OuroborosInventoryLayout79.h']
def run(args):
    result=subprocess.run(args,text=True,capture_output=True)
    if result.returncode:
        print(result.stderr,end='');result.check_returncode()
    return result.stdout

def fixture_records(work):
    # Reuse the native draw-recorder harness to execute the actual production
    # Prepare function, including common metadata suppression and styled rows.
    import importlib.util
    module_spec=importlib.util.spec_from_file_location('tooltip_native_contract',ROOT/'tests/tooltip-native-r79.py')
    native=importlib.util.module_from_spec(module_spec);module_spec.loader.exec_module(native)
    font=TTFont(FONT);upem=font['head'].unitsPerEm;cmap=font.getBestCmap();hmtx=font['hmtx'].metrics
    advances=[hmtx.get(cmap.get(n,'.notdef'),(upem/2,0))[0]/upem for n in range(128)]
    metrics='constexpr float advances[128]={'+','.join(f'{v:.9f}f' for v in advances)+'};\n'
    stub=native.imgui.replace('struct ImFont{',metrics+'struct ImFont{').replace("width+=(c==' '?0.3f:0.53f)*size;",'width+=advances[c<128?c:63]*size;')
    (work/'imgui.h').write_text(stub)
    cpp='#include "ui/OuroborosLayout.h"\n'+native.fixture+r'''
void box(L::Rect r){std::cout<<'['<<r.x<<','<<r.y<<','<<r.w<<','<<r.h<<']';}
std::vector<L::Row> exampleRows(unsigned tier,unsigned mode){
 const char* labels[]={"Common","Uncommon","Rare","Exquisite","Gold"};
 std::vector<L::Row> out{Row(mode==0?"Iron Key":mode==1?"Ancient Blade of the Northern Watch":"Steel Sword",L::RowRole::Title),Row(labels[tier],L::RowRole::Rarity),Row(mode==0?"Key":"One-handed sword",L::RowRole::Category)};
 if(mode!=0)out.push_back(Row(mode==2?"Damage 74":"Damage 42",L::RowRole::Body,mode==2?"74":"42"));
 out.push_back(Row(mode==0?"Weight 0.1":mode==1?"Weight 14":"Weight 10",L::RowRole::Weight,mode==0?"0.1":mode==1?"14":"10"));
 out.push_back(Row(mode==0?"Value 1":mode==1?"Value 4280":"Value 125",L::RowRole::Value,mode==0?"1":mode==1?"4280":"125"));
 out.push_back(Row("Weight —",L::RowRole::Weight));out.push_back(Row(" ",L::RowRole::Effect));
 if(mode==1){
  out.push_back(Row("Deals 24 points of frost damage and slows the target for three seconds.",L::RowRole::Effect));
  out.push_back(Row("Absorbs 12 points of stamina from the target. Stronger enemies resist part of this effect.",L::RowRole::Effect));
  out.push_back(Row("This intentionally long fixture checks wrapping at a readable size. Every description remains available in the same scrollable reading well.",L::RowRole::Effect));
  out.push_back(Row("Ancient runes are engraved along the blade. Their full explanation continues here so the source check exercises long text instead of shrinking the letters.",L::RowRole::Effect));
  out.push_back(Row("Additional fixture text fills the complete character-bay height. Scroll the reading surface or open Full Details to read the remaining lines.",L::RowRole::Effect));
  out.push_back(Row("The approved gemmed frame retains its corner proportions. Empty metadata and unused model space add no blank sections.",L::RowRole::Effect));
  out.push_back(Row("Final fixture paragraph: all supplied item facts stay in order, even when the available height is smaller than the complete description.",L::RowRole::Effect));
 }
 return out;
}
int main(){const auto l=OuroborosLayout::FitInventory(1920,1080,10);const float scale=OuroborosLayout::kMenuFraction*l.scale;
 const auto area=l.Map(OuroborosLayout::Approved(OuroborosInventoryLayout79::TooltipBounds));const L::Rect bay{area.x,area.y,area.w,area.h};ImFont font;
 std::cout<<std::setprecision(10)<<"{\"scale\":"<<scale<<",\"bay\":";box(bay);std::cout<<",\"cards\":[";bool comma=false;
 for(unsigned tier=0;tier<5;++tier)for(unsigned mode=0;mode<3;++mode){auto rows=exampleRows(tier,mode);T::Document document;document.rows=&rows;document.tier=tier;
  auto c=T::Prepare(document,(std::min)(360.f*scale,bay.w-16.f*scale),bay.h,scale,&font,15*scale,18.75f*scale);const auto p=L::PlaceOverCharacter(bay,c.card.outer,{},scale);
  if(comma)std::cout<<',';comma=true;std::cout<<"{\"tier\":"<<tier<<",\"mode\":"<<mode<<",\"outer\":";box(c.card.outer);std::cout<<",\"placed\":";box(p.primary);std::cout<<",\"body\":";box(c.card.body);
  std::cout<<",\"contentHeight\":"<<c.card.contentHeight<<",\"maxScroll\":"<<c.card.maxScroll<<",\"titleSize\":"<<c.titleSize<<",\"bodySize\":"<<c.bodySize<<",\"padding\":"<<c.card.body.x<<",\"rules\":[";bool ruleComma=false;for(float r:c.body.rules){if(ruleComma)std::cout<<',';ruleComma=true;std::cout<<r;}std::cout<<"],\"runs\":[";bool runComma=false;
  for(const auto&r:c.body.runs){if(runComma)std::cout<<',';runComma=true;std::cout<<"{\"text\":"<<std::quoted(r.text)<<",\"x\":"<<r.x<<",\"y\":"<<r.y<<",\"width\":"<<r.w<<",\"size\":"<<r.fontSize<<",\"colour\":"<<r.colour<<'}';}std::cout<<"],\"dividerDraw\":[";bool imageComma=false;
  for(float rule:c.body.rules){ImDrawList draw;OuroborosTooltipStyle79::PaintDivider(&draw,{c.card.body.x,c.card.body.y+rule,c.card.body.w,OuroborosTooltipStyle79::DividerHeight(scale)},tier,scale);
   for(const auto& image:draw.images){if(imageComma)std::cout<<',';imageComma=true;std::cout<<"{\"asset\":"<<std::quoted(Theme::lastAsset)<<",\"tint\":"<<image.tint<<",\"points\":[";for(unsigned i=0;i<4;++i){if(i)std::cout<<',';std::cout<<'['<<image.points[i].x<<','<<image.points[i].y<<']';}std::cout<<"],\"uv\":[";for(unsigned i=0;i<4;++i){if(i)std::cout<<',';std::cout<<'['<<image.uv[i].x<<','<<image.uv[i].y<<']';}std::cout<<"]}";}
  }std::cout<<"]}";
 }
 std::cout<<"]}";
}'''
    file=work/'tooltip.cpp';file.write_text(cpp);exe=work/'tooltip';run(['g++','-std=c++23','-O1','-Werror=return-type','-I',str(work),'-I',str(ROOT/'native/GridInventory/src'),str(file),'-o',str(exe)])
    result=json.loads(run([str(exe)]));records=work/'records.json';records.write_text(json.dumps(result))
    driver=r'''const fs=require('fs'),vm=require('vm'),path=require('path');const root=process.argv[2],data=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
class E{constructor(tag){this.tag=tag;this.attrs={};this.dataset={};this.children=[];this.parentNode=null;}setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=String(v)}append(...nodes){for(const n of nodes){n.remove();n.parentNode=this;this.children.push(n)}}prepend(n){n.remove();n.parentNode=this;this.children.unshift(n)}remove(){if(this.parentNode){const a=this.parentNode.children;a.splice(a.indexOf(this),1);this.parentNode=null}}querySelector(s){if(s===':scope > .tooltip63-art')return this.children.find(n=>n.attrs.class==='tooltip63-art');return null}}
const document={readyState:'loading',documentElement:{dataset:{}},createElementNS:(_,t)=>new E(t),addEventListener(){}},window={};class Image{set src(v){this.onload()}}
const context={document,window,Image,Map,Promise,console};const source=fs.readFileSync(path.join(root,'PC-Preview/concept-tooltip-r63.js'),'utf8').replace(/\n\}\)\(\);\s*$/,'\nwindow.__static={D,compactShell79};\n})();');vm.runInNewContext(source,context);
const keys=['common','uncommon','rare','exquisite','gold'];for(const card of data.cards){const r=window.__static.D.frames[keys[card.tier]],node=window.__static.compactShell79(new E('div'),r,card.outer[2],card.outer[3],data.scale);card.shell=node;}
function clean(n){return {tag:n.tag,attrs:n.attrs,children:n.children.map(clean)}}for(const card of data.cards)card.shell=clean(card.shell);
process.stdout.write(JSON.stringify(data));'''
    js=work/'shell.cjs';js.write_text(driver)
    return json.loads(run(['node',str(js),str(ROOT),str(records)]))

class Canvas:
    def __init__(self,w,h):
        self.root=ET.Element(f'{{{NS}}}svg',{'width':str(w),'height':str(h),'viewBox':f'0 0 {w} {h}'})
        self.defs=self.el(self.root,'defs');self.textures={};self.hashes={};self.serial=0;self.glyphs={}
        self.font=TTFont(FONT);self.fontset=self.font.getGlyphSet();self.cmap=self.font.getBestCmap();self.upem=self.font['head'].unitsPerEm
    def el(self,parent,tag,**attrs):return ET.SubElement(parent,f'{{{NS}}}{tag}',{k.replace('_','-'):str(v) for k,v in attrs.items()})
    def clip(self,points):
        self.serial+=1;name='static-clip-'+str(self.serial);c=self.el(self.defs,'clipPath',id=name,clipPathUnits='userSpaceOnUse');self.el(c,'polygon',points=' '.join(f'{x},{y}' for x,y in points));return name
    def texture(self,path):
        path=path.resolve()
        if path not in self.textures:
            with Image.open(path) as im:size=im.size
            raw=path.read_bytes();key='static-texture-'+str(len(self.textures));n=self.el(self.defs,'image',id=key,width=size[0],height=size[1],preserveAspectRatio='none');n.set(f'{{{XL}}}href','data:image/png;base64,'+base64.b64encode(raw).decode());self.textures[path]=(key,size);self.hashes[str(path.relative_to(ROOT))]=sha256(raw).hexdigest()
        return self.textures[path]
    def image(self,parent,path,x,y,w,h,aspect='none'):
        key,(iw,ih)=self.texture(path)
        if aspect!='none':
            scale=(max if 'slice' in aspect else min)(w/iw,h/ih);x+=(w-iw*scale)/2;y+=(h-ih*scale)/2;w=iw*scale;h=ih*scale
        n=self.el(parent,'use',transform=f'translate({x} {y}) scale({w/iw} {h/ih})');n.set(f'{{{XL}}}href','#'+key)
    def command(self,parent,node,unwrap=False):
        if unwrap:
            for child in node['children']:self.command(parent,child)
            return
        attrs=node['attrs'].copy();tag=node['tag']
        if tag=='image':
            asset=(ROOT/'PC-Preview'/attrs.pop('href')).resolve();g=self.el(parent,'g',**{k:v for k,v in attrs.items() if k in ['clip-path','mask','opacity']});self.image(g,asset,*[float(attrs.get(k,0)) for k in ['x','y','width','height']],attrs.get('preserveAspectRatio','none'));return
        n=self.el(parent,tag,**attrs);container=n
        if tag=='svg' and 'viewBox' in attrs:
            x,y,w,h=map(float,attrs['viewBox'].split());container=self.el(n,'g',clip_path='url(#'+self.clip([[x,y],[x+w,y],[x+w,y+h],[x,y+h]])+')')
        for child in node['children']:self.command(container,child)
    def text(self,parent,value,x,y,size,colour='#e9e2d3'):
        # Outline the exact shipping TTF: no font substitution in exported SVGs.
        group=self.el(parent,'g',fill=colour,aria_label=value);cursor=x
        for char in value:
            name=self.cmap.get(ord(char),'.notdef')
            if name not in self.glyphs:
                pen=SVGPathPen(self.fontset);self.fontset[name].draw(pen);key='static-glyph-'+str(len(self.glyphs));self.el(self.defs,'path',id=key,d=pen.getCommands());self.glyphs[name]=key
            glyph=self.el(group,'use',transform=f'translate({cursor} {y+size*.93}) scale({size/self.upem} {-size/self.upem})');glyph.set(f'{{{XL}}}href','#'+self.glyphs[name]);cursor+=self.font['hmtx'].metrics[name][0]*size/self.upem
        return group
    def card(self,parent,card,x,y,scroll=0):
        group=self.el(parent,'g',transform=f'translate({x} {y})');self.command(group,card['shell'],True)
        bx,by,bw,bh=card['body'];clip=self.clip([[bx,by],[bx+bw,by],[bx+bw,by+bh],[bx,by+bh]]);content=self.el(group,'g',clip_path='url(#'+clip+')')
        for piece in card['dividerDraw']:
            # These crops come from the shipping C++ PaintDivider call. No
            # substitute line or hand-authored ornament is used in the proof.
            assert piece['tint']==0xffffffff
            asset=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'/piece['asset']
            _,(iw,ih)=self.texture(asset);a,b,c,d=piece['points'];u,v,w,z=piece['uv']
            assert abs(a[1]-b[1])<.01 and abs(a[0]-d[0])<.01 and abs(c[0]-b[0])<.01 and abs(c[1]-d[1])<.01
            sx,sy,sw,sh=u[0]*iw,u[1]*ih,(w[0]-u[0])*iw,(w[1]-u[1])*ih
            crop=self.el(content,'svg',x=a[0],y=a[1]-scroll,width=c[0]-a[0],height=c[1]-a[1],viewBox=f'{sx} {sy} {sw} {sh}',preserveAspectRatio='none',overflow='hidden',data_native_divider79='true')
            sample=self.el(crop,'g',clip_path='url(#'+self.clip([[sx,sy],[sx+sw,sy],[sx+sw,sy+sh],[sx,sy+sh]])+')')
            self.image(sample,asset,0,0,iw,ih)
        for r in card['runs']:
            c=r['colour'];colour=f'#{c&255:02x}{(c>>8)&255:02x}{(c>>16)&255:02x}';self.text(content,r['text'],bx+r['x'],by+r['y']-scroll,r['size'],colour)
        if card['maxScroll']>.5:
            unit=.975;thumb=min(bh,max(12*unit,bh*bh/(bh+card['maxScroll'])));top=by+(bh-thumb)*scroll/card['maxScroll'];colours=['#d6d8d2','#c1f6a3','#bbe6ff','#e5c4ff','#ffe9a4']
            self.el(group,'rect',x=bx+bw+3*unit,y=top,width=max(1,2*unit),height=thumb,fill=colours[card['tier']],fill_opacity=210/255)
        return group
    def save(self,path):
        ET.ElementTree(self.root).write(path.with_suffix('.svg'),encoding='utf-8',xml_declaration=True);run(['inkscape',str(path.with_suffix('.svg')),'--export-type=png','--export-filename='+str(path.with_suffix('.png'))])

def main():
    global OUT
    parser=argparse.ArgumentParser();parser.add_argument('--output-dir',type=Path,default=OUT);args=parser.parse_args();OUT=args.output_dir.resolve()
    OUT.mkdir(parents=True,exist_ok=True);hashes={p:sha256((ROOT/p).read_bytes()).hexdigest() for p in SOURCES}
    with tempfile.TemporaryDirectory(prefix='tooltip-static79-') as t:data=fixture_records(Path(t))
    short_height=max(c['outer'][3] for c in data['cards'] if c['mode']==0)
    long_height=max(c['outer'][3] for c in data['cards'] if c['mode']==1)
    long_top=118+short_height+65;sheet_height=int(long_top+long_height+120)
    canvas=Canvas(1920,sheet_height);canvas.el(canvas.root,'rect',width=1920,height=sheet_height,fill='#111419')
    canvas.text(canvas.root,'STATIC SOURCE CHECK - SHORT AND LONG ITEM CONTENT',35,16,23,'#b9c6d0')
    canvas.text(canvas.root,'Approved gemmed frame; one divider immediately under the title. Live layout fixture, not a browser or Skyrim capture.',35,49,15,'#91a0ac')
    names=['COMMON','UNCOMMON','RARE','EXQUISITE','GOLD'];stats=[]
    for i,name in enumerate(names):
        center=190+i*384;canvas.text(canvas.root,name,center-55,88,17)
        for mode,top in [(0,118),(1,long_top)]:
            card=next(c for c in data['cards'] if c['tier']==i and c['mode']==mode);canvas.card(canvas.root,card,center-card['outer'][2]/2,top)
            label=f"{card['outer'][2]:.0f} x {card['outer'][3]:.0f}px"+(' - scroll' if card['maxScroll']>.5 else '')
            canvas.text(canvas.root,label,center-77,top+card['outer'][3]+11,13,'#91a0ac');stats.append({k:v for k,v in card.items() if k not in ['runs','shell']})
    canvas.text(canvas.root,'Same readable type: short content shrinks; long content wraps and scrolls. Empty fields are omitted. Full Details model is covered by tests.',35,sheet_height-45,15,'#91a0ac')
    target=OUT/'static-tooltip-content';canvas.save(target)
    end=Canvas(1920,820);end.el(end.root,'rect',width=1920,height=820,fill='#111419')
    end.text(end.root,'STATIC SOURCE CHECK - END OF LONG ITEM SCROLL',35,16,23,'#b9c6d0')
    end.text(end.root,'Same source content and card sizes. Last lines remain above the outer frame at maximum scroll.',35,49,15,'#91a0ac')
    for i,name in enumerate(names):
        center=190+i*384;end.text(end.root,name,center-55,88,17);card=next(c for c in data['cards'] if c['tier']==i and c['mode']==1)
        end.card(end.root,card,center-card['outer'][2]/2,118,card['maxScroll'])
    end.text(end.root,'Fixture content only. No browser or Skyrim capture.',35,767,15,'#91a0ac');end_target=OUT/'static-tooltip-scroll-end';end.save(end_target)
    changed=[p for p,h in hashes.items() if sha256((ROOT/p).read_bytes()).hexdigest()!=h]
    proof={'label':'Static source check of short and long tooltip content','browserRendered':False,'skyrimTested':False,'actualSourceFunctions':['OuroborosItemTooltip::Prepare','OuroborosTooltipContent79::Fit','OuroborosTooltipLayout::PlaceOverCharacter','compactShell79','framePieces79','OuroborosTooltipStyle79::PaintDivider'],'font':'Shipping ConceptRoman-Regular.ttf glyph outlines and advances','fontSha256':sha256(FONT.read_bytes()).hexdigest(),'sourceSha256':hashes,'assetSha256':canvas.hashes,'sourcesChangedDuringRender':changed,'cards':stats,'pngSha256':sha256(target.with_suffix('.png').read_bytes()).hexdigest(),'svgSha256':sha256(target.with_suffix('.svg').read_bytes()).hexdigest(),'scrollEndPngSha256':sha256(end_target.with_suffix('.png').read_bytes()).hexdigest(),'scrollEndSvgSha256':sha256(end_target.with_suffix('.svg').read_bytes()).hexdigest()}
    target.with_suffix('.json').write_text(json.dumps(proof,indent=2)+'\n')
    print(json.dumps({'png':str(target.with_suffix('.png')),'svg':str(target.with_suffix('.svg')),'cards':len(stats),'sourcesChanged':changed}))
if __name__=='__main__':main()
