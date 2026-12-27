#!/usr/bin/env python3
"""Render current R81 source geometry with unchanged production PNG assets.

Runs the shipping JavaScript SVG painters and native FitInventory transform.
This is a static sample-data layout proof, not browser or Skyrim verification.
Live actors, portraits and inventory item models are intentionally absent.
"""
from pathlib import Path
from hashlib import sha256
import json, os, re, subprocess, tempfile
import xml.etree.ElementTree as ET
from PIL import Image
from render_static_tooltips_r79 import Canvas, NS, XL
from render_static_inventory_r79 import inventory_fit

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/qa-r81-render'

class SourceCanvas(Canvas):
    def texture(self, path):
        path = path.resolve()
        if path not in self.textures:
            with Image.open(path) as im:
                size = im.size
            key = 'r81-texture-' + str(len(self.textures))
            node = self.el(self.defs, 'image', id=key, width=size[0], height=size[1], preserveAspectRatio='none')
            # Reference the unchanged PNG directly. The source package retains
            # its exact relative location; no resized or cropped PNG is made.
            node.set(f'{{{XL}}}href', os.path.relpath(path, OUT))
            self.textures[path] = (key, size)
            self.hashes[str(path.relative_to(ROOT))] = sha256(path.read_bytes()).hexdigest()
        return self.textures[path]

    def command(self, parent, node, unwrap=False):
        if node is None:
            return
        if unwrap or node['tag'] in ('div', 'g'):
            for child in node['children']:
                self.command(parent, child)
            return
        if node['tag'] == 'span':
            return
        node = dict(node)
        node['attrs'] = dict(node['attrs'])
        attrs = node['attrs']
        # Equivalent SVG paint opacity for older Inkscape builds.
        for paint in ('fill', 'stroke'):
            value = attrs.get(paint, '')
            if re.fullmatch(r'#[0-9a-fA-F]{4}', value):
                value = '#' + ''.join(c*2 for c in value[1:])
            if re.fullmatch(r'#[0-9a-fA-F]{8}', value):
                attrs[paint] = value[:7]
                attrs[paint+'-opacity'] = str(int(value[7:], 16)/255*float(attrs.get(paint+'-opacity', 1)))
        # A component's image coordinates are already global. Its browser
        # wrapper only positions that viewBox inside a local HTML owner.
        if 'data-approved79' in attrs:
            group = parent
            mask = node.get('style', {}).get('mask-image', '')
            fade = re.search(r'linear-gradient\(#000 (\d+)%,transparent\)', mask)
            if fade:
                x,y,w,h = map(float,attrs['viewBox'].split())
                self.serial += 1
                key = 'r81-fade-'+str(self.serial)
                gradient = self.el(self.defs, 'linearGradient', id=key+'-gradient', x1='0%', x2='0%', y1='0%', y2='100%')
                self.el(gradient,'stop',offset='0%',stop_color='white')
                self.el(gradient,'stop',offset=fade[1]+'%',stop_color='white')
                self.el(gradient,'stop',offset='100%',stop_color='black')
                m = self.el(self.defs,'mask',id=key,maskUnits='userSpaceOnUse',x=x,y=y,width=w,height=h)
                self.el(m,'rect',x=x,y=y,width=w,height=h,fill='url(#'+key+'-gradient)')
                group = self.el(parent,'g',mask='url(#'+key+')')
            for child in node['children']:
                self.command(group,child)
            return
        if node['tag']=='svg' and (attrs.get('width')=='100%' or attrs.get('class')=='concept-grid75' or 'data-stat-rules81' in attrs):
            for child in node['children']:
                self.command(parent,child)
            return
        super().command(parent,node)

    def label(self, parent, value, rect, size=14, align='left', colour='#e4e6e8'):
        x,y,w,h=rect
        advance=sum(self.font['hmtx'].metrics[self.cmap.get(ord(c),'.notdef')][0] for c in value)*size/self.upem
        if align=='center': x+=(w-advance)/2
        elif align=='right': x+=w-advance
        self.text(parent,value,x,y+(h-size)/2,size,colour)
        return {'text':value,'rect':rect,'size':size,'advance':advance,'fitsWidth':advance<=w+.01}

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    owned=['authoring/record_source_layout_r81.cjs','authoring/render_source_layout_r81.py']
    sources=owned+['PC-Preview/original-assets-r81.js','PC-Preview/nordic-frame-r71.js','PC-Preview/concept-inventory-r62.js','authoring/original-assets-r81.json','authoring/approved-inventory-layout-r79.json','authoring/shared-menu-layout-r79.json','native/GridInventory/src/ui/OuroborosLayout.h','native/GridInventory/src/ui/OuroborosInventoryFit79.h']
    before={s:sha256((ROOT/s).read_bytes()).hexdigest() for s in sources}
    result=subprocess.run(['node',str(ROOT/owned[0])],capture_output=True,text=True,check=True)
    data=json.loads(result.stdout)
    (OUT/'source-painter-recording.json').write_text(json.dumps(data,indent=2)+'\n')
    L=data['L']; width,height=1920,1080
    viewport_checks=[]
    with tempfile.TemporaryDirectory(prefix='ouroboros-static81-') as tmp:
        factor,ox,oy=inventory_fit(Path(tmp),width,height)
        for vw,vh in [(1280,720),(1920,1080),(2560,1440),(3440,1440)]:
            scale,dx,dy=inventory_fit(Path(tmp),vw,vh)
            gx,gy,gw,gh=L['grid']['rect']
            mapped=[dx+gx*scale,dy+gy*scale,gw*scale,gh*scale]
            inside=mapped[0]>=0 and mapped[1]>=0 and mapped[0]+mapped[2]<=vw and mapped[1]+mapped[3]<=vh
            square=abs(gw/L['grid']['columns']-gh/L['grid']['visibleRows'])<1e-6
            if not inside or not square:raise RuntimeError('Invalid fixed grid geometry at '+str((vw,vh)))
            viewport_checks.append({'viewport':[vw,vh],'grid':mapped,'squareCells':square,'allCellsInsideViewport':inside,'visibleCells':L['grid']['totalCells'],'scrolling':False})
    reports=[]
    for mode in ['inventory','journal','system','stats']:
        c=SourceCanvas(width,height)
        c.el(c.root,'rect',width=width,height=height,fill='#161a1d')
        stage=c.el(c.root,'g',transform=f'translate({ox} {oy}) scale({factor})')
        fields=[]
        if mode=='inventory':
            c.command(stage,data['underlay'],True)
            c.command(stage,data['shell'],True)
            c.command(stage,data['finish'],True)
            c.command(stage,data['pedestal'])
            gx,gy,gw,gh=L['grid']['rect']
            lines=c.el(stage,'g',transform=f'translate({gx} {gy}) scale({L["grid"]["cell"]/33})')
            c.command(lines,data['grid'],True)
            c.command(stage,data['locks'],True)
            c.command(stage,data['sockets'],True)
            c.command(stage,data['storage'],True)
            for party in data['party']:
                c.command(stage,party)
            c.command(stage,data['identity'],True)
            c.command(stage,data['nav']['node'],True)
            bx,by,_,_=L['stats']['rect']
            for field in data['fields'].values():
                r=field.get('recordedRect');style=field.get('style',{})
                if not r or not field.get('text') or style.get('display')=='none': continue
                size=float(style.get('font-size','0px')[:-2])/field['recordedScale']
                fields.append(c.label(stage,field['text'],[r[0]+bx,r[1]+by,r[2],r[3]],size,style.get('text-align','left'),style.get('color','#e4e6e8')))
            # The XP interior is left empty: the animated game material is not
            # evaluated by this SVG-only recorder.
            nav=data['nav']['layout']
            for text,r in [('LB',nav['previous']),('RB',nav['next'])]:
                c.el(stage,'rect',x=r[0],y=r[1],width=r[2],height=r[3],rx=r[2]*.15,fill='none',stroke='#9f9d95',stroke_width=1)
                c.label(stage,text,r,16,'center')
            omitted='Live actors, portraits, item models, XP animation and context-dependent footer content are omitted.'
        else:
            c.command(stage,data['shared'][mode]['ground'],True)
            c.command(stage,data['shell'],True)
            c.command(stage,data['shared'][mode]['node'],True)
            shared=json.loads((ROOT/'authoring/shared-menu-layout-r79.json').read_text())
            x,y,w,h=shared['content']
            c.el(stage,'rect',x=x,y=y,width=w,height=h,fill='none',stroke='#73818a',stroke_width=1,stroke_dasharray='5 5',stroke_opacity='.6')
            c.label(stage,mode.upper()+' — SHARED SHELL GEOMETRY',[x,y+180,w,42],23,'center','#bac5cc')
            c.label(stage,'Current outer frame, fixed leather and selected navigation tab',[x,y+235,w,30],17,'center','#9caab3')
            c.label(stage,'Route content and browser CSS are not rendered in this proof.',[x,y+280,w,30],16,'center','#9caab3')
            omitted='This image verifies the shared shell only. Route contents and CSS layout are not emulated.'
        c.label(c.root,'STATIC SOURCE LAYOUT · SAMPLE DATA · NOT BROWSER / SKYRIM',[20,7,1880,22],12,'right','#b5c2cb')
        target=OUT/('static-'+mode+'-r81')
        ET.ElementTree(c.root).write(target.with_suffix('.svg'),encoding='utf-8',xml_declaration=True)
        render=subprocess.run(['inkscape',str(target.with_suffix('.svg')),'--export-type=png','--export-filename='+str(target.with_suffix('.png')),'--export-width='+str(width),'--export-height='+str(height)],capture_output=True,text=True,check=True)
        report={'route':mode,'label':'Static source layout; sample data; not browser or Skyrim','browserRendered':False,'skyrimTested':False,'dimensions':[width,height],'nativeFit':{'factor':factor,'offset':[ox,oy]},'limitations':omitted,'productionPainters':['OuroborosOriginal81.svg','OuroborosOriginal81.fitted','OuroborosNordicFrame71.outer','OuroborosLayout::FitInventory']+(['surface','finish80','approvedChrome79','identity','lockedCell79','gridLines75','navigationLayout79'] if mode=='inventory' else ['OuroborosNordicFrame71.ground','navigationLayout79']),'sourceSha256':before,'assetSha256':c.hashes,'sourcePixelsUnchanged':True,'labelFit':fields,'pngSha256':sha256(target.with_suffix('.png').read_bytes()).hexdigest()}
        target.with_suffix('.json').write_text(json.dumps(report,indent=2)+'\n')
        reports.append({'route':mode,'png':str(target.with_suffix('.png').relative_to(ROOT)),'labelsTooWide':[f for f in fields if not f['fitsWidth']]})
        print(str(target.with_suffix('.png')),flush=True)
    changed=[s for s,h in before.items() if sha256((ROOT/s).read_bytes()).hexdigest()!=h]
    summary={'sourceFilesChangedDuringRender':changed,'results':reports,'grid':{'columns':L['grid']['columns'],'visibleRows':L['grid']['visibleRows'],'cells':L['grid']['totalCells'],'scrolling':False},'viewportGeometryChecks':viewport_checks,'browserRendered':False,'skyrimTested':False}
    (OUT/'render-report.json').write_text(json.dumps(summary,indent=2)+'\n')
    if changed:raise RuntimeError('Shipping source changed during render: '+str(changed))
    print(json.dumps(summary,indent=2))

if __name__=='__main__':main()
