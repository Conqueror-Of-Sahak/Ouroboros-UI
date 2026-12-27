#!/usr/bin/env python3
"""Render current source geometry with unchanged production PNG assets.

Runs the shipping JavaScript SVG painters and native FitInventory transform.
This is a static sample-data layout proof, not browser or Skyrim verification.
Offline actor, portraits, packed item models and context prompts use the actual shipped fixtures.
"""
from pathlib import Path
from hashlib import sha256
import json, os, re, subprocess, tempfile
import xml.etree.ElementTree as ET
from PIL import Image
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from render_static_tooltips_r79 import Canvas, NS, XL
from render_static_inventory_r79 import inventory_fit

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/qa-r85-render'

class SourceCanvas(Canvas):
    def image(self,parent,path,x,y,w,h,aspect='none'):
        # Match the declared SVG/CSS alignment as well as contain scaling.
        # The actor uses center-bottom; portraits generally use center-center.
        key,(iw,ih)=self.texture(path)
        if aspect!='none':
            scale=(max if 'slice' in aspect else min)(w/iw,h/ih)
            fx=0 if 'xMin' in aspect else 1 if 'xMax' in aspect else .5
            fy=0 if 'YMin' in aspect else 1 if 'YMax' in aspect else .5
            x+=(w-iw*scale)*fx;y+=(h-ih*scale)*fy;w=iw*scale;h=ih*scale
        node=self.el(parent,'use',transform=f'translate({x} {y}) scale({w/iw} {h/ih})')
        node.set(f'{{{XL}}}href','#'+key)

    def font_for(self,char):
        if ord(char) in self.cmap:return self.font,self.fontset,self.cmap,self.upem,'shipping'
        if not hasattr(self,'fallback_font'):
            self.fallback_font=TTFont('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
            self.fallback_set=self.fallback_font.getGlyphSet();self.fallback_map=self.fallback_font.getBestCmap()
        return self.fallback_font,self.fallback_set,self.fallback_map,self.fallback_font['head'].unitsPerEm,'symbol-fallback'

    def advance(self,value,size):
        total=0
        for char in value:
            font,_,cmap,upem,_=self.font_for(char);total+=font['hmtx'].metrics[cmap.get(ord(char),'.notdef')][0]*size/upem
        return total

    def text(self,parent,value,x,y,size,colour='#e9e2d3'):
        # Production font outlines; symbols absent from that font use the same
        # standard fallback class a browser needs, explicitly recorded here.
        group=self.el(parent,'g',fill=colour,aria_label=value);cursor=x
        for char in value:
            font,fontset,cmap,upem,family=self.font_for(char);name=cmap.get(ord(char),'.notdef');cache=family+':'+name
            if cache not in self.glyphs:
                pen=SVGPathPen(fontset);fontset[name].draw(pen);key='source82-glyph-'+str(len(self.glyphs));self.el(self.defs,'path',id=key,d=pen.getCommands());self.glyphs[cache]=key
            glyph=self.el(group,'use',transform=f'translate({cursor} {y+size*.93}) scale({size/upem} {-size/upem})');glyph.set(f'{{{XL}}}href','#'+self.glyphs[cache]);cursor+=font['hmtx'].metrics[name][0]*size/upem
        return group

    def texture(self, path):
        path = path.resolve()
        if path not in self.textures:
            if path.suffix.lower()=='.svg':
                svg=ET.parse(path).getroot()
                size=tuple(float(svg.get(k)) for k in ('width','height'))
            else:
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
        if node['tag']=='#text':return
        if node['tag']=='text':
            attrs=node['attrs'];value=node.get('text','')+''.join(c.get('text','') for c in node['children'] if c['tag']=='#text')
            if value:
                x=float(attrs.get('x',0));y=float(attrs.get('y',0));size=float(attrs.get('font-size',14));anchor=attrs.get('text-anchor','start');x-=self.advance(value,size)*(0.5 if anchor=='middle' else 1 if anchor=='end' else 0)
                self.text(parent,value,x,y-size*.93,size,attrs.get('fill','#e4e6e8'))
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
        if node['tag']=='svg' and attrs.get('class')=='concept-grid75':
            # The production painter emits one identical, intact image per
            # cell. A single SVG pattern renders the same positions without
            # Inkscape allocating a decoded 2K bitmap for every clone.
            tiles=node['children']
            if not tiles or any(tile['tag']!='image' for tile in tiles):
                raise RuntimeError('Grid painter is no longer a uniform image grid')
            first=tiles[0]['attrs'];cw,ch=map(float,(first['width'],first['height']))
            x,y,w,h=map(float,attrs['viewBox'].split())
            cols,rows=round(w/cw),round(h/ch)
            if len(tiles)!=cols*rows:raise RuntimeError('Incomplete grid tile coverage')
            for i,tile in enumerate(tiles):
                a=tile['attrs']
                expected=(x+(i%cols)*cw,y+(i//cols)*ch,cw,ch)
                if tuple(float(a[k]) for k in ('x','y','width','height'))!=expected or a['href']!=first['href'] or a.get('preserveAspectRatio')!='xMidYMid meet':
                    raise RuntimeError('Nonuniform grid tile cannot use the shared render pattern')
            self.serial+=1;key='source-grid85-'+str(self.serial)
            pattern=self.el(self.defs,'pattern',id=key,x=x,y=y,width=cw,height=ch,patternUnits='userSpaceOnUse')
            self.image(pattern,ROOT/'PC-Preview'/first['href'],0,0,cw,ch,'xMidYMid meet')
            self.el(parent,'rect',x=x,y=y,width=w,height=h,fill='url(#'+key+')')
            return
        if node['tag']=='svg' and 'data-original-asset81' in attrs:
            x,y,w,h=node['recordedRect']
            group=self.el(parent,'g',transform=f'translate({x} {y})')
            for child in node['children']:self.command(group,child)
            return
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
        advance=self.advance(value,size)
        if align=='center': x+=(w-advance)/2
        elif align=='right': x+=w-advance
        self.text(parent,value,x,y+(h-size)/2,size,colour)
        return {'text':value,'rect':rect,'size':size,'advance':advance,'fitsWidth':advance<=w+.01}

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    owned=['authoring/record_source_layout_r82.cjs','authoring/render_source_layout_r82.py']
    sources=owned+['PC-Preview/original-assets-r81.js','PC-Preview/nordic-frame-r71.js','PC-Preview/concept-inventory-r62.js','authoring/original-assets-r81.json','authoring/approved-inventory-layout-r79.json','authoring/shared-menu-layout-r79.json','native/GridInventory/src/ui/OuroborosLayout.h','native/GridInventory/src/ui/OuroborosInventoryFit79.h']
    before={s:sha256((ROOT/s).read_bytes()).hexdigest() for s in sources}
    result=subprocess.run(['node',str(ROOT/owned[0])],capture_output=True,text=True,check=True)
    data=json.loads(result.stdout)
    (OUT/'source-painter-recording.json').write_text(json.dumps(data,indent=2)+'\n')
    L=data['L']; width,height=2048,1152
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
    for mode in ['inventory']:
        c=SourceCanvas(width,height)
        c.el(c.root,'rect',width=width,height=height,fill='#161a1d')
        stage=c.el(c.root,'g',transform=f'translate({ox} {oy}) scale({factor})')
        fields=[]
        if mode=='inventory':
            fixture=data['fixture']
            c.image(stage,ROOT/'PC-Preview'/fixture['world']['asset'],*fixture['world']['rect'],'xMidYMid meet')
            c.command(stage,data['underlay'],True)
            # The pedestal's complete original is behind the transparent actor.
            c.command(stage,data['pedestal'])
            c.image(stage,ROOT/'PC-Preview'/fixture['actor']['asset'],*fixture['actor']['rect'],'xMidYMax meet')
            c.command(stage,data['shell'],True)
            c.command(stage,data['finish'],True)
            gx,gy,gw,gh=L['grid']['rect']
            lines=c.el(stage,'g',transform=f'translate({gx} {gy}) scale({L["grid"]["cell"]/33})')
            c.command(lines,data['grid'],True)
            c.command(stage,data['locks'],True)
            for item in fixture['surface']['items']:
                x=gx+item['x']*L['grid']['cell'];y=gy+item['y']*L['grid']['cell']
                w=item['w']*L['grid']['cell'];h=item['h']*L['grid']['cell']
                # The shipping image rule uses contain inside a two-pixel
                # physical-cell inset. No source PNG is cropped or rewritten.
                inset=2*L['grid']['cell']/33
                c.image(stage,ROOT/'PC-Preview'/item['asset'],x+inset,y+inset,w-2*inset,h-2*inset,'xMidYMid meet')
                rim=c.el(stage,'g',transform=f'translate({x} {y})')
                c.command(rim,item['frame'],True)
                if item['stack']:
                    c.label(stage,str(item['stack']),[x+2,y+h-15,w-4,14],11,'right','#fff1d8')
            c.command(stage,data['sockets'],True)
            for socket,key in zip(L['sockets'],['head','necklace','body','ammo','gaunt','shieldL','boots','weapon','cape','ringR']):
                item=fixture['itemData'][fixture['equipment'][key]]
                x,y,w,h=socket
                c.image(stage,ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'/item[1],x+w*.12,y+h*.12,w*.76,h*.76,'xMidYMid meet')
            c.command(stage,data['storage'],True)
            for i,key in enumerate(['player','inigo','lucien','auri','serana']):
                cell=L['party']['cells'][i];r=cell['selectedPhotoRect'] if i==0 else cell['photoRect']
                x,y,w,h=r
                clip=c.el(c.defs,'clipPath',id='party-photo82-'+str(i),clipPathUnits='userSpaceOnUse')
                c.el(clip,'path',d=f'M{x} {y+h}V{y+w/2}A{w/2} {w/2} 0 0 1 {x+w} {y+w/2}V{y+h}Z')
                photo=c.el(stage,'g',clip_path='url(#party-photo82-'+str(i)+')')
                c.el(photo,'rect',x=x,y=y,width=w,height=h,fill='#080b0c')
                source=ROOT/'PC-Preview'/fixture['portraits'][key]
                c.image(photo,source,*r,'xMidYMid meet' if key=='player' else 'xMidYMid slice')
            for party in data['party']:
                c.command(stage,party)
            p=data['identityGeometry'];x,y,w,h=p['rect']
            clip=c.clip([[x+px*w,y+py*h] for px,py in p['polygon']]);photo=c.el(stage,'g',clip_path='url(#'+clip+')')
            c.image(photo,ROOT/'PC-Preview'/fixture['portraits']['player'],x,y,w,h,'xMidYMid slice')
            c.command(stage,data['identity'],True)
            c.command(stage,data['nav']['node'],True)
            bx,by,_,_=L['stats']['rect']
            for field in data['fields'].values():
                r=field.get('recordedRect');style=field.get('style',{})
                if not r or not field.get('text') or style.get('display')=='none': continue
                size=float(style.get('font-size','0px')[:-2])/field['recordedScale']
                fields.append(c.label(stage,field['text'],[r[0]+bx,r[1]+by,r[2],r[3]],size,style.get('text-align','left'),style.get('color','#e4e6e8')))
            x,y,w,h=fixture['xp']['rect'];fill=w*fixture['xp']['value']/fixture['xp']['maximum']
            gradient=c.el(c.defs,'linearGradient',id='xp-fill82',x1='0%',y1='0%',x2='0%',y2='100%')
            for offset,colour in [('0%','#d4f4fb'),('30%','#64b2d1'),('74%','#1e7195'),('100%','#47a4c5')]:c.el(gradient,'stop',offset=offset,stop_color=colour)
            c.el(stage,'rect',x=x,y=y,width=w,height=h,rx=2,fill='#080f12')
            c.el(stage,'rect',x=x,y=y,width=fill,height=h,rx=2,fill='url(#xp-fill82)')
            nav=data['nav']['layout']
            for text,r in [('LB',nav['previous']),('RB',nav['next'])]:
                c.el(stage,'rect',x=r[0],y=r[1],width=r[2],height=r[3],rx=r[2]*.15,fill='none',stroke='#9f9d95',stroke_width=1)
                c.label(stage,text,r,16,'center')
            # Use the five current production footer labels and glyph markup.
            x,y,w,h=L['footer']['rect'];scale=1536/1672;size=13/scale;keySize=27/scale;gap=8/scale;insideGap=5/scale
            def advance(text):return sum(c.font['hmtx'].metrics[c.cmap.get(ord(k),'.notdef')][0] for k in text)*size/c.upem
            widths=[keySize+insideGap+advance(row['label']) for row in fixture['footer']]
            cursor=x+(w-sum(widths)-gap*(len(widths)-1))/2
            for row,rowWidth in zip(fixture['footer'],widths):
                g=ET.fromstring(row['svg']);g.set('x',str(cursor));g.set('y',str(y+(h-keySize)/2));g.set('width',str(keySize));g.set('height',str(keySize));g.set('color',{'X':'#78b8e3','A':'#9ccc6b','Y':'#dfbd70'}.get(row['key'],'#d8d6ce'));stage.append(g)
                c.label(stage,row['label'],[cursor+keySize+insideGap,y,rowWidth-keySize-insideGap,h],size,'left');cursor+=rowWidth+gap
            omitted='Static execution of shipping geometry, SVG painters, current item packing and offline content fixtures. Browser CSS/event behavior and actual Skyrim actor/world rendering are not executed. Packed, free and locked counts come from the actual fixture and are retained in the report. Header/party portrait fit matches current production CSS; source files remain intact.'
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
        c.label(c.root,'STATIC SOURCE LAYOUT · SHIPPED SAMPLE DATA · NOT BROWSER / SKYRIM',[20,4,width-40,22],12,'right','#b5c2cb')
        target=OUT/('static-'+mode+'-r85')
        ET.ElementTree(c.root).write(target.with_suffix('.svg'),encoding='utf-8',xml_declaration=True)
        render=subprocess.run(['inkscape',str(target.with_suffix('.svg')),'--export-type=png','--export-filename='+str(target.with_suffix('.png')),'--export-width='+str(width),'--export-height='+str(height)],capture_output=True,text=True,check=True)
        report={'route':mode,'label':'Static source layout; sample data; not browser or Skyrim','browserRendered':False,'skyrimTested':False,'dimensions':[width,height],'nativeFit':{'factor':factor,'offset':[ox,oy]},'limitations':omitted,'productionPainters':['OuroborosOriginal81.svg','OuroborosOriginal81.fitted','OuroborosNordicFrame71.outer','OuroborosLayout::FitInventory']+(['surface','finish80','approvedChrome79','identity','lockedCell79','gridLines75','navigationLayout79'] if mode=='inventory' else ['OuroborosNordicFrame71.ground','navigationLayout79']),'sourceSha256':before,'assetSha256':c.hashes,'sourcePixelsUnchanged':True,'labelFit':fields,'pngSha256':sha256(target.with_suffix('.png').read_bytes()).hexdigest()}
        target.with_suffix('.json').write_text(json.dumps(report,indent=2)+'\n')
        reports.append({'route':mode,'png':str(target.with_suffix('.png').relative_to(ROOT)),'labelsTooWide':[f for f in fields if not f['fitsWidth']]})
        print(str(target.with_suffix('.png')),flush=True)
    changed=[s for s,h in before.items() if sha256((ROOT/s).read_bytes()).hexdigest()!=h]
    summary={'sourceFilesChangedDuringRender':changed,'results':reports,'grid':{'columns':L['grid']['columns'],'visibleRows':L['grid']['visibleRows'],'cells':L['grid']['totalCells'],'scrolling':False},'packing':data['fixture']['geometryChecks'],'viewportGeometryChecks':viewport_checks,'browserRendered':False,'skyrimTested':False}
    (OUT/'inventory-render-report.json').write_text(json.dumps(summary,indent=2)+'\n')
    if changed:raise RuntimeError('Shipping source changed during render: '+str(changed))
    print(json.dumps(summary,indent=2))

if __name__=='__main__':main()
