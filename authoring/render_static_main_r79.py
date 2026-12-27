#!/usr/bin/env python3
"""Render labelled Main/Load source-layout checks without a browser or Skyrim.

The actual shipping SVG compositor, Main plaque/title block and six-row Load
frame function execute in a small DOM recorder. Inkscape paints those SVG masks
and unmodified assets. Live text/save/world content is explicitly a fixture;
this does not test game callbacks, native SWF rendering or interactive behavior.
"""
from pathlib import Path
from hashlib import sha256
import base64
import json
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET

from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/qa-r79'
NS='http://www.w3.org/2000/svg'
XL='http://www.w3.org/1999/xlink'
ET.register_namespace('',NS)
ET.register_namespace('xlink',XL)


def run(args):
    return subprocess.run(args,check=True,text=True,capture_output=True).stdout


def record(work):
    driver=r'''
const fs=require('fs'),vm=require('vm'),path=require('path'),root=process.argv[2],ids=new Map();
class E{
 constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.dataset={};this._id='';
  this.style={setProperty(k,v){this[k]=String(v)},getPropertyValue(k){return this[k]||''}};}
 set id(v){this._id=v;ids.set(v,this)}get id(){return this._id}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=v}
 append(...ns){for(const n of ns){n.parent=this;this.children.push(n)}}
 prepend(n){n.parent=this;this.children.unshift(n)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this)}
 querySelector(s){
  if(s==='.portal-label49')return this.children.find(n=>n.className==='portal-label49')||null;
  if(s==='.load-content>div:first-child')return ids.get('loadOwner');
  if(s==='.keyline')return ids.get('loadFooter');
  const key=s.match(/svg\.concept62-art\[data-key="([^"]+)"\]/)?.[1];
  return key?this.children.find(n=>n.tag==='svg'&&n.dataset.key===key)||null:null;
 }
 querySelectorAll(s){
  if(s==='.main-actions button[data-main]')return buttons;
  if(s===':scope>.concept62-art,:scope>.concept-live-wells63')return this.children.filter(n=>n.tag==='svg'||n.className==='concept-live-wells63');
  return [];
 }
 closest(s){for(let n=this;n;n=n.parent)if(s.includes('#'+n.id)&&n.id)return n;return null}
 toJSON(){return {tag:this.tag,attrs:this.attrs,style:Object.fromEntries(Object.entries(this.style).filter(([k,v])=>typeof v!=='function')),dataset:this.dataset,id:this.id,className:this.className||'',text:this.textContent||'',children:this.children}}
}
const document={documentElement:{dataset:{}},createElement:t=>new E(t),createElementNS:(_,t)=>new E(t),getElementById:id=>ids.get(id)||null,querySelector:()=>null,querySelectorAll:()=>[]};
const window={addEventListener(){}};
class Observer{observe(){}}
class Img{set src(v){this._src=v;this.onload?.()}}
const context={document,window,ResizeObserver:Observer,MutationObserver:Observer,Image:Img,requestAnimationFrame(){},console,Map,Set};
vm.createContext(context);
const artSource=fs.readFileSync(path.join(root,'PC-Preview/concept-art-r62.js'),'utf8');
vm.runInContext(artSource.slice(0,artSource.indexOf('/* The system routes')),context);
function make(tag,id,parent){const n=new E(tag);if(id)n.id=id;if(parent)parent.append(n);return n}
const scene=make('div','scene-main'),world=make('div','mainArt',scene),actions=make('div','mainActions',scene);
const buttons=['continue','new','load','settings','quit'].map((id,i)=>{const n=make('button','main-'+id,actions);n.dataset.main=id;const label=make('span','',n);label.className='portal-label49';label.textContent=['CONTINUE','NEW GAME','LOAD','SETTINGS','QUIT'][i];return n});
make('p','mainCaption60',scene);
const panel=make('div','mainLoad',scene);panel.hidden=false;make('div','mainSaves',panel);make('div','loadOwner',panel);make('div','loadFooter',panel);
const source=fs.readFileSync(path.join(root,'PC-Preview/concept-system-r62.js'),'utf8');
function declaration(name){const match=source.match(new RegExp('const '+name+'=([^\\n]+);'));if(!match)throw Error('Missing declaration '+name);return 'const '+name+'='+match[1]+';\n'}
const prefix=source.slice(source.indexOf('function installMain(){'),source.indexOf(" const panel=$('mainLoad');if(panel){"))+'}\n';
const resize=source.slice(source.indexOf('function resizeMainLoad69('),source.indexOf('function controllerGlyphs('));
const helpers=source.split('\n').slice(8,16).join('\n');
vm.runInContext('const C=window.OuroborosConcept62;\n'+helpers+'\n'+source.split('\n')[48]+'\n'+
 ['titleArtwork75','plaqueOuter','plaqueInner','loadOuter','loadMetal79'].map(declaration).join('')+prefix+resize+
 'installMain();resizeMainLoad69(document.getElementById("mainLoad"),null,true);'+
 'window.__review={plaqueOuter,plaqueInner,loadOuter,loadMetal79,titleArtwork75,scale:S};',context);
const d=window.__review;
d.plaque=ids.get('conceptMainPlaque62');d.buttons=buttons;d.panel=panel;
d.sourceSizes=Object.fromEntries(['silver-main-plaque-r79','silver-main-underline-r79','silver-main-load-r79'].map(k=>[k,window.OuroborosConcept62.sourceSize(k)]));
process.stdout.write(JSON.stringify(d));
'''
    script=work/'main-record.cjs';script.write_text(driver)
    return json.loads(run(['node',str(script),str(ROOT)]))


class Render:
    def __init__(self):
        self.svg=ET.Element(f'{{{NS}}}svg',{'width':'1920','height':'1080','viewBox':'0 0 1672 941'})
        self.defs=self.el(self.svg,'defs');self.textures={};self.hashes={};self.serial=0

    def el(self,parent,tag,**attrs):
        return ET.SubElement(parent,f'{{{NS}}}{tag}',{k.replace('_','-'):str(v) for k,v in attrs.items()})

    def texture(self,path):
        path=path.resolve()
        if path not in self.textures:
            raw=path.read_bytes()
            with Image.open(path) as im:size=im.size
            tid='texture-'+str(len(self.textures));node=self.el(self.defs,'image',id=tid,width=size[0],height=size[1],preserveAspectRatio='none')
            node.set(f'{{{XL}}}href','data:image/png;base64,'+base64.b64encode(raw).decode())
            self.textures[path]=(tid,size);self.hashes[str(path.relative_to(ROOT))]=sha256(raw).hexdigest()
        return self.textures[path]

    def use(self,parent,path,x,y,w,h,**attrs):
        tid,size=self.texture(path)
        node=self.el(parent,'use',transform=f'translate({x} {y}) scale({w/size[0]} {h/size[1]})',**attrs)
        node.set(f'{{{XL}}}href','#'+tid);return node

    def clip(self,points):
        self.serial+=1;cid='viewport-'+str(self.serial);node=self.el(self.defs,'clipPath',id=cid,clipPathUnits='userSpaceOnUse')
        self.el(node,'polygon',points=' '.join(f'{x},{y}' for x,y in points));return cid

    def crop(self,parent,path,source,dest):
        x,y,w,h=dest;sx,sy,sw,sh=source
        node=self.el(parent,'svg',x=x,y=y,width=w,height=h,viewBox=' '.join(map(str,source)),preserveAspectRatio='xMidYMid meet')
        group=self.el(node,'g',clip_path='url(#'+self.clip([[sx,sy],[sx+sw,sy],[sx+sw,sy+sh],[sx,sy+sh]])+')')
        size=self.texture(path)[1];self.use(group,path,0,0,*size)

    def command(self,parent,node,dest=None):
        attrs=node['attrs'].copy();tag=node['tag']
        if tag=='image':
            path=(ROOT/'PC-Preview'/attrs.pop('href')).resolve()
            # The production image mask lives in source user space. Keep it
            # outside the transform that maps a cached physical bitmap onto
            # that image rectangle; applying it on the transformed <use>
            # would incorrectly scale/translate the mask a second time.
            x,y,w,h=[float(attrs.pop(k,0)) for k in ['x','y','width','height']]
            keep={k:v for k,v in attrs.items() if k!='preserveAspectRatio'}
            target=self.el(parent,'g',**keep) if keep else parent
            self.use(target,path,x,y,w,h)
            return
        if tag=='svg' and dest:
            attrs.update(dict(zip(['x','y','width','height'],dest)))
        result=self.el(parent,tag,**attrs);group=result
        if tag=='svg' and 'viewBox' in attrs:
            x,y,w,h=map(float,attrs['viewBox'].split())
            group=self.el(result,'g',clip_path='url(#'+self.clip([[x,y],[x+w,y],[x+w,y+h],[x,y+h]])+')')
        for child in node['children']:self.command(group,child)

    def text(self,parent,value,rect,size,align='left',color='#eee5d6',spacing=0):
        x,y,w,h=rect;xx=x if align=='left' else x+w/2 if align=='center' else x+w
        # Match the fixed live field/row text wells. Long fixture copy must
        # not paint outside a production overflow-hidden text rectangle.
        field=self.el(parent,'g',clip_path='url(#'+self.clip([[x,y],[x+w,y],[x+w,y+h],[x,y+h]])+')')
        n=self.el(field,'text',x=xx,y=y+(h-size)/2+size*.8,font_family='DejaVu Serif',font_size=size,
                  text_anchor={'left':'start','center':'middle','right':'end'}[align],fill=color,letter_spacing=spacing)
        n.text=value


def style_box(node,scale):
    return [float(node['style'][key].replace('px',''))/scale for key in ['left','top','width','height']]


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    files=['authoring/render_static_main_r79.py','PC-Preview/concept-art-r62.js','PC-Preview/concept-system-r62.js',
           'PC-Preview/concept-system-r62.css','authoring/theme/OuroborosMainLayout61.as','authoring/theme/OuroborosMainMenu.as',
           'authoring/theme/OuroborosConceptArt62.as','authoring/theme/OuroborosTitleArtwork75.as']
    hashes={name:sha256((ROOT/name).read_bytes()).hexdigest() for name in files}
    with tempfile.TemporaryDirectory(prefix='main-source-r79-') as tmp:data=record(Path(tmp))
    native=(ROOT/'authoring/theme/OuroborosMainLayout61.as').read_text()
    assert ('var title:TextField=textIn(panel.ListHeading_mc,0);if(OuroborosTheme.text(title))title._alpha=100;' in native), 'Final native SavePanel must keep its live title visible'
    for function,key in [('loadChrome79','loadMetal79'),('loadOuter79','loadOuter')]:
        actual=json.loads(re.search(r'function '+function+r'\(\):Array \{return (.*?);\}',native).group(1))
        assert actual==data[key],function+' native/preview polygon mismatch'
    source=(ROOT/'PC-Preview/concept-system-r62.js').read_text()
    assert "const r=[535,90,935,785]" in source and "set(list,'height',603*S+'px')" in source
    assert "box(heading,[884,221,252,37],r);text(heading,26,37);heading.dataset.concept63SourceCaption='false'" in source
    theme=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'
    material=theme/'concepts-v2/black-leather-r62.png';world=theme/'concepts-v2/main-world-r62.png'
    atlas=theme/'concepts-v2/01_Main_Menu_Load.png';scale=data['scale']
    byid=lambda node,key:next(n for n in node['children'] if n['id']==key)
    records={}
    for load in [False,True]:
        r=Render();stage=r.svg;r.use(stage,world,0,0,1672,941)
        plaque=r.el(stage,'g',clip_path='url(#'+r.clip(data['plaqueOuter'])+')')
        for child in data['plaque']['children']:
            if child['tag']=='svg':r.command(plaque,child,[0,0,521,941])
            elif child['id'].startswith('conceptMainTitle75-'):
                target=style_box(child,scale)
                for art in child['children']:r.command(plaque,art,target)
        for i,b in enumerate(data['buttons']):
            box=style_box(b,scale);label=next(n for n in b['children'] if n['tag']=='span')
            r.text(stage,label['text'],box,24,'center','#f4efe3' if i==2 else '#dfd4c2',1.4)
            if i==2:
                art=next(n for n in b['children'] if n['tag']=='svg')
                r.command(stage,art,[box[0]-7,box[1]+20,231,31])
        if not load:
            r.text(stage,'Fixture companion caption',[38,696,255,105],16,'center')
        else:
            panel=data['panel'];panel_box=style_box(panel,scale)
            # Exact parent CSS polygon from resizeMainLoad69, including its
            # 200-unit extension. The ground is one cover-mapped source image.
            pairs=re.findall(r'(-?[0-9.eE+]+)%\s+(-?[0-9.eE+]+)%',panel['style']['clip-path'])
            outline=[[float(x)/100*935,float(y)/100*785] for x,y in pairs]
            group=r.el(stage,'g',transform=f'translate({panel_box[0]} {panel_box[1]})')
            group=r.el(group,'g',clip_path='url(#'+r.clip(outline)+')')
            frame=byid(panel,'conceptLoadFrame69');ground=byid(frame,'conceptLoadGround69')
            gx,gy,gw,gh=style_box(ground,scale)
            iw,ih=r.texture(material)[1];fit=max(gw/iw,gh/ih)
            r.use(group,material,gx+(gw-iw*fit)/2,gy+(gh-ih*fit)/2,iw*fit,ih*fit)
            for child in frame['children']:
                if child['id']=='conceptLoadGround69':continue
                target=style_box(child,scale)
                for art in child['children']:r.command(group,art,target)
            # Live field geometry from installMain(), translated with the
            # panel from authored y=170 to final y=90. All strings are fixtures.
            r.text(group,'LOAD GAME',[349,51,252,37],26,'center')
            for i in range(6):
                y=121+i*100
                thumb=[35,y+13,145,83]
                r.crop(group,atlas,[570,305,144,74],thumb)
                left=199;top=y+(7 if i==3 else 10)
                r.text(group,f'Fixture save {i+1}',[left,top,277,31],21.5 if i==1 else 24)
                r.text(group,'Sample character · Level —',[left,top+31,277,25],20)
                r.text(group,'00:00:00',[left,top+56,277,25],20)
            # The production viewport is 603px high and the source row pitch
            # is 100px; six full rows remain inside the Load card.
            r.el(group,'rect',x=503,y=122,width=4,height=603,fill='#8c9296')
            r.el(group,'rect',x=499,y=144,width=10,height=106,fill='#b9bdbb')
            r.crop(group,atlas,[1092,303,333,150],[556.88,133.151,333,150.0075])
            r.text(group,'Sample character',[704,313,200,30],22)
            for i,value in enumerate(['Nord','Level —','Sample location','00:00:00']):
                r.text(group,value,[704,344+i*30,200,30],22)
            r.text(group,'Enter   Load',[235,737,170,35],20)
            r.text(group,'Tab   Back',[552,737,179,35],20,'right')
        # Annotation stays outside the authored plaque/Load geometry.
        label=r.el(stage,'g');r.el(label,'rect',x=990,y=9,width=666,height=49,fill='#0c1013',fill_opacity='.9')
        r.text(label,'STATIC SOURCE LAYOUT CHECK',[1002,12,640,20],14,'right','#c0c9d0')
        r.text(label,'R79 assets · fixture world and live-text samples',[1002,33,640,16],11,'right','#a2aeb8')
        name='static-main-load-layout' if load else 'static-main-menu-layout'
        svg_path=OUT/(name+'.svg');png_path=OUT/(name+'.png')
        ET.ElementTree(r.svg).write(svg_path,encoding='utf-8',xml_declaration=True)
        run(['inkscape',str(svg_path),'--export-type=png','--export-filename='+str(png_path),'--export-width=1920','--export-height=1080'])
        with Image.open(png_path) as im:assert im.size==(1920,1080)
        records[name]={'pngSha256':sha256(png_path.read_bytes()).hexdigest(),'svgSha256':sha256(svg_path.read_bytes()).hexdigest(),'assets':r.hashes}
    assert all(sha256((ROOT/name).read_bytes()).hexdigest()==digest for name,digest in hashes.items()),'Source changed during static export; rerun to freeze provenance'
    report={'revision':'R79','kind':'static source layout check','renderer':'Inkscape; production SVG compositor and frame geometry',
            'browserLaunched':False,'gameLaunched':False,'dimensions':[1920,1080],'fixtureContent':True,
            'productionFunctionsExecuted':['OuroborosConcept62.art','installMain plaque/title/button block','resizeMainLoad69'],
            'nativePreviewPolygonsEqual':True,'liveLoadTitleVerified':True,'nativeLiveLoadTitleVerified':True,'saveRowCount':6,'saveRowPitch':100,'saveViewportHeight':603,
            'loadParent':[535,90,935,785],'sourceSha256':hashes,'renders':records,
            'limitations':['Static raster does not validate SWF/game rendering, interaction, animation or callbacks.',
                           'Live strings and save/world pictures are clearly labelled fixtures.',
                           'Text uses the installed DejaVu Serif face; SVG shaping can differ from game text.',
                           'Selection and scrollbar are fixture states; their callbacks were not executed.']}
    (OUT/'static-main-layout.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({'rendered':list(records),'sourceFiles':len(hashes),'nativePreviewPolygonsEqual':True}))


if __name__=='__main__':main()
