#!/usr/bin/env python3
"""Static proof of actual R82 menu functions and shipped sample data.

Executes the current JavaScript owners through a storage-only DOM, then maps
explicit boxes and the narrow block/flex rules they use into SVG. This is not a
browser or Skyrim screenshot. Production PNGs and TTFs are referenced intact.
"""
from pathlib import Path
from hashlib import sha256
from copy import deepcopy
import json,re,subprocess,tempfile,sys,xml.etree.ElementTree as ET
from fontTools.ttLib import TTFont
from render_source_layout_r82 import SourceCanvas,ROOT,OUT,inventory_fit

class SourceDOM:
 def __init__(self,c,unit):self.c=c;self.unit=unit;self.texts=[];self.geometry=[];self.unsupported=set()
 def length(self,value,basis,variables,default=0):
  if not value or value in ('auto','none','normal','initial','inherit'):return default
  value=str(value).strip()
  if value.startswith('var('):return self.length(variables.get(value[4:-1],''),basis,variables,default)
  if value.startswith('calc('):
   expr=value[5:-1]
   expr=re.sub(r'var\((--[\w-]+)\)',lambda m:str(variables.get(m[1],self.unit)),expr).replace('px','')
   if re.fullmatch(r'[\d.eE+*/()\s-]+',expr):
    try:return float(eval(expr,{'__builtins__':{}},{}))
    except Exception:return default
  if value.endswith('%'):
   try:return float(value[:-1])*basis/100
   except ValueError:return default
  try:return float(re.match(r'^[+-]?[\d.]+',value)[0])
  except Exception:return default
 def ink(self,value,default='#e6e1d5'):
  if not value or value.startswith('var('):value=default
  if value=='transparent':return 'none',0
  if re.fullmatch(r'#[\da-fA-F]{4}',value):value='#'+''.join(c*2 for c in value[1:])
  if re.fullmatch(r'#[\da-fA-F]{8}',value):return value[:7],int(value[7:],16)/255
  return value,1
 def width(self,text,size):return self.c.advance(text,size)
 def state(self,n,old):
  state=dict(old);s=n['style'];variables={**old['variables'],**{k:v for k,v in s.items() if k.startswith('--')}};state['variables']=variables
  fontValue=re.sub(r'calc\((?:[^()]|var\([^)]*\))*\)',lambda m:str(self.length(m[0],old['size'],variables))+'px',s.get('font',''))
  font=re.search(r'([\d.]+px)(?:/([\d.]+(?:px)?))?',fontValue)
  state['size']=self.length(s.get('font-size') or (font[1] if font else ''),old['size'],variables,old['size'])
  line=s.get('line-height') or (font[2] if font else None);state['line']=float(line)*state['size'] if line and re.fullmatch(r'[\d.]+',line) else self.length(line,0,variables,old['line'] if state['size']==old['size'] else state['size']*1.2)
  state['color']=s.get('color',old['color']);state['align']=s.get('text-align',old['align']);state['white']=s.get('white-space',old['white']);return state
 def intrinsic(self,n,old):
  st=self.state(n,old);s=n['style'];v=st['variables']
  if n['tag']=='#text':return self.width(n['text'],st['size']),st['line']
  w=self.length(s.get('width'),0,v,None);h=self.length(s.get('height'),0,v,None)
  children=[x for x in n['children'] if x['style'].get('display')!='none' and 'hidden' not in x['attrs'] and x['style'].get('position')!='absolute']
  own=self.width(n['text'],st['size'])
  sizes=[self.intrinsic(x,st) for x in children]
  if w is None:w=own+(sum(x[0] for x in sizes) if s.get('display') in ('flex','inline-flex') else max([0]+[x[0] for x in sizes]))
  if h is None:h=max([st['line'] if own else 0]+[x[1] for x in sizes])
  if 'key' in n['attrs'].get('class','').split():w=max(w,22*self.unit);h=max(h,22*self.unit)
  w=max(w,self.length(s.get('min-width'),0,v,0));h=max(h,self.length(s.get('min-height'),0,v,0))
  return w,h
 def box(self,n,parent,old,flow=0,flex=None):
  st=self.state(n,old);s=dict(n['style']);v=st['variables'];px,py,pw,ph=parent
  if s.get('inset') and s['inset']!='auto':
   parts=s['inset'].split();parts=parts*4 if len(parts)==1 else parts*2 if len(parts)==2 else parts
   for key,value in zip(('top','right','bottom','left'),parts):s.setdefault(key,value)
  absolute=s.get('position')=='absolute';iw,ih=self.intrinsic(n,old)
  x=self.length(s.get('left'),pw,v,0);y=self.length(s.get('top'),ph,v,0 if absolute else flow)
  margin=(s.get('margin','0').split() or ['0'])[0];y+=self.length(s.get('margin-top',margin),ph,v,0)
  shrink=absolute and 'right' in s and 'left' not in s
  defaultW=iw if shrink or s.get('display')=='inline-flex' or flex else pw
  w=self.length(s.get('width') or n['attrs'].get('width'),pw,v,defaultW)
  h=self.length(s.get('height') or n['attrs'].get('height'),ph,v,ih or ph)
  if flex:x,y,w,h=flex
  if 'right' in s and s['right']!='auto':
   right=self.length(s['right'],pw,v,0)
   if 'left' not in s:x=pw-right-w
   elif 'width' not in s:w=pw-right-x
  if 'bottom' in s and s['bottom']!='auto' and 'top' not in s:y=ph-self.length(s['bottom'],ph,v,0)-h
  elif 'bottom' in s and s['bottom']!='auto' and 'top' in s and 'height' not in s:h=ph-y-self.length(s['bottom'],ph,v,0)
  if 'translateY(-50%)' in s.get('transform',''):y-=h/2
  if 'translateX(-50%)' in s.get('transform',''):x-=w/2
  return [px+x,py+y,w,h],st
 def background(self,g,r,s):
  x,y,w,h=r;b=s.get('background-color',s.get('background','none'))
  if b and b not in ('none','transparent'):
   if b.startswith('linear-gradient('):
    colors=re.findall(r'#[\da-fA-F]{3,8}|transparent',b)
    if colors:
     key='dom-gradient82-'+str(self.c.serial);self.c.serial+=1;grad=self.c.el(self.c.defs,'linearGradient',id=key,x1='0%',x2='100%',y1='0%',y2='0%')
     for i,color in enumerate(colors):col,alpha=self.ink(color);self.c.el(grad,'stop',offset=str(i/max(1,len(colors)-1)),stop_color='#000000' if col=='none' else col,stop_opacity=alpha)
     self.c.el(g,'rect',x=x,y=y,width=w,height=h,fill='url(#'+key+')')
   elif b.startswith('#'):
    col,alpha=self.ink(b);self.c.el(g,'rect',x=x,y=y,width=w,height=h,fill=col,fill_opacity=alpha)
  border=s.get('border-bottom','')
  if 'solid' in border:
   bw=self.length(border,0,{},1);col=re.findall(r'#[\da-fA-F]{3,8}',border)
   if col:
    color,alpha=self.ink(col[0]);self.c.el(g,'line',x1=x,y1=y+h-bw/2,x2=x+w,y2=y+h-bw/2,stroke=color,stroke_width=bw,stroke_opacity=alpha)
  border=s.get('border','')
  if 'solid' in border:
   bw=self.length(border,0,{},1);match=re.search(r'#[\da-fA-F]{3,8}|currentColor',border)
   if match:
    color,alpha=self.ink(s.get('color') if match[0]=='currentColor' else match[0]);radius=min(w,h)/2 if s.get('border-radius')=='50%' else self.length(s.get('border-radius'),w,{},0)
    self.c.el(g,'rect',x=x,y=y,width=w,height=h,rx=radius,fill='none',stroke=color,stroke_width=bw,stroke_opacity=alpha)
  url=re.search(r'url\([\"\']?([^\"\')]+)',s.get('background-image',''))
  if url:
   asset=(ROOT/'PC-Preview'/url[1]).resolve()
   if asset.is_file():
    size=s.get('background-size','100% 100%').split();bw=self.length(size[0],w,{},w);bh=self.length(size[1] if len(size)>1 else size[0],h,{},h)
    pos=s.get('background-position','0% 0%').split();px=self.length(pos[0],w-bw,{},0);py=self.length(pos[1] if len(pos)>1 else '0%',h-bh,{},0)
    clip=self.c.clip([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);group=self.c.el(g,'g',clip_path='url(#'+clip+')')
    self.c.image(group,asset,x+px,y+py,bw,bh)
 def draw_text(self,g,n,r,st):
  if not n['text']:return
  text=n['text'];s=n['style'];x,y,w,h=r;v=st['variables'];pad=s.get('padding','0').split();pad=[self.length(p,0,v) for p in pad]
  top=pad[0] if pad else 0;left=pad[-1] if len(pad)>1 else top;right=pad[1] if len(pad)>1 else top
  x+=left;y+=top;w=max(0,w-left-right);size=st['size'];line=st['line'];colour,alpha=self.ink(st['color'])
  if s.get('display') in ('flex','inline-flex') and s.get('align-items')=='center':y+=max(0,(h-top*2-line)/2)
  if colour=='none':return
  if s.get('text-transform')=='uppercase':text=text.upper()
  lines=[]
  for para in text.split('\n'):
   if st['white'] in ('nowrap','pre'):lines.append(para);continue
   words=para.split();one=''
   for word in words:
    trial=(one+' '+word).strip()
    if one and self.width(trial,size)>w:lines.append(one);one=word
    else:one=trial
   lines.append(one)
  for i,value in enumerate(lines):
   width=self.width(value,size);align='center' if s.get('display') in ('flex','inline-flex') and s.get('justify-content')=='center' else st['align'];tx=x+(w-width if align=='right' else (w-width)/2 if align=='center' else 0)
   self.c.text(g,value,tx,y+i*line+(line-size)/2,size,colour)
   self.texts.append({'text':value,'box':[x,y+i*line,w,line],'size':size,'advance':width,'fits':width<=w+.1,'sourceId':n['attrs'].get('id'),'sourceClass':n['attrs'].get('class')})
 def draw(self,g,n,parent,old,flow=0,flex=None):
  s=n['style'];attrs=n['attrs']
  if 'hidden' in attrs or s.get('display')=='none' or s.get('visibility')=='hidden' or s.get('opacity')=='0':return 0
  r,st=self.box(n,parent,old,flow,flex);x,y,w,h=r
  classes=attrs.get('class','').split()
  if 'stats82-row' in classes and 'solid' in s.get('border-bottom',''):
   border=self.length(s['border-bottom'],0,st['variables'],1)
   self.geometry.append({'kind':'stats-row-bottom-rule','bounds':[x/self.unit,(y+h-border)/self.unit,w/self.unit,border/self.unit],'strokeIncluded':True,'sourceClass':attrs.get('class')})
  if 'save-list' in classes:
   self.geometry.append({'kind':'system-save-list-viewport','bounds':[v/self.unit for v in r],'sourceClass':attrs.get('class')})
  if 'solid' in s.get('border-bottom','') and any('system82-save-body' in child['attrs'].get('class','').split() for child in n['children']):
   border=self.length(s['border-bottom'],0,st['variables'],1)
   self.geometry.append({'kind':'system-save-row-bottom-rule','bounds':[x/self.unit,(y+h-border)/self.unit,w/self.unit,border/self.unit],'strokeIncluded':True,'sourceClass':attrs.get('class')})
  if 'key' in classes and 'solid' in s.get('border',''):
   border=self.length(s['border'],0,st['variables'],1)
   self.geometry.append({'kind':'controller-key-outer-stroke','bounds':[(x-border/2)/self.unit,(y-border/2)/self.unit,(w+border)/self.unit,(h+border)/self.unit],'strokeIncluded':True,'key':attrs.get('data-gamepad') or n.get('text',''),'sourceClass':attrs.get('class')})
  if n['tag'] in ('style','script','canvas'):return 0
  group=g
  if s.get('opacity') and s['opacity']!='1':group=self.c.el(group,'g',opacity=s['opacity'])
  self.background(group,r,s)
  if n['tag']=='svg':
   if 'data-unpainted-source82' in attrs:return h
   vb=attrs.get('viewBox','').split();transform=f'translate({x} {y})'
   if len(vb)==4:
    vx,vy,vw,vh=map(float,vb);scale=min(w/vw,h/vh) if vw and vh else 1;transform+=f' translate({(w-vw*scale)/2} {(h-vh*scale)/2}) scale({scale}) translate({-vx} {-vy})'
   group=self.c.el(group,'g',transform=transform,color=st['color'] if not st['color'].startswith('var(') else '#e6e1d5')
   for child in n['children']:self.c.command(group,child)
   return h
  if n['tag']=='img':
   src=attrs.get('src','');p=(ROOT/'PC-Preview'/src).resolve()
   if src and p.is_file():self.c.image(group,p,x,y,w,h,'xMidYMid meet')
   return h
  if n['tag']=='input':
   self.c.el(group,'rect',x=x,y=y,width=w,height=h,fill='#14191a',stroke='#a7aaa4',stroke_width=1)
   return h
  if w>0 and h>0 and any(s.get(k) in ('hidden','auto','scroll') for k in ('overflow','overflow-y','overflow-x')):
   clip=self.c.clip([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);group=self.c.el(group,'g',clip_path='url(#'+clip+')')
  self.draw_text(group,n,r,st)
  children=[a for a in n['children'] if a['style'].get('display')!='none' and 'hidden' not in a['attrs']]
  placements=[];cursor=0
  if s.get('display')=='grid' and s.get('place-content')=='center':
   normal=[a for a in children if a['style'].get('position')!='absolute'];gap=self.length(s.get('gap'),w,st['variables'],0);sizes=[self.intrinsic(a,st) for a in normal];total=sum(a[1] for a in sizes)+gap*max(0,len(normal)-1);cursor=(h-total)/2
   for child,(cw,ch) in zip(normal,sizes):placements.append((child,0,((w-cw)/2,cursor,cw,ch)));cursor+=ch+gap
   placements.extend((a,0,None) for a in children if a['style'].get('position')=='absolute')
  elif s.get('display') in ('flex','inline-flex'):
   normal=[a for a in children if a['style'].get('position')!='absolute'];gap=self.length(s.get('gap'),w,st['variables'],0);sizes=[self.intrinsic(a,st) for a in normal]
   for i,a in enumerate(normal):
    if a['tag']=='svg':sizes[i]=(self.length(a['style'].get('width') or a['attrs'].get('width'),w,st['variables'],sizes[i][0]),self.length(a['style'].get('height') or a['attrs'].get('height'),h,st['variables'],sizes[i][1]))
   margins=[self.length(a['style'].get('margin-right'),w,st['variables'],0) for a in normal];total=sum(a[0] for a in sizes)+sum(margins)+gap*max(0,len(normal)-1)
   if s.get('justify-content')=='space-between' and len(normal)>1:gap=max(gap,(w-sum(a[0] for a in sizes))/(len(normal)-1));total=w
   cursor=(w-total)/2 if s.get('justify-content')=='center' else 0
   for child,(cw,ch),margin in zip(normal,sizes,margins):
    placements.append((child,0,(cursor,(h-ch)/2 if s.get('align-items')=='center' else 0,cw,ch)));cursor+=cw+gap+margin
   placements.extend((a,0,None) for a in children if a['style'].get('position')=='absolute')
  else:
   for child in children:
    placements.append((child,cursor,None))
    if child['style'].get('position')!='absolute':
     cr,_=self.box(child,r,st,cursor);cursor=cr[1]-y+cr[3]
  for child,pos,fl in sorted(placements,key=lambda a:float(a[0]['style'].get('z-index','0')) if re.fullmatch(r'-?[\d.]+',a[0]['style'].get('z-index','0')) else 0):self.draw(group,child,r,st,pos,fl)
  return h

def footer_clearance82(geometry,mode,factor=1):
 keys=[a for a in geometry if a['kind']=='controller-key-outer-stroke'];ruleKind='stats-row-bottom-rule' if mode=='stats' else 'system-save-row-bottom-rule';rules=[a for a in geometry if a['kind']==ruleKind]
 if mode=='system':
  viewports=[a['bounds'] for a in geometry if a['kind']=='system-save-list-viewport'];visible=[]
  for rule in rules:
   rx,ry,rw,rh=rule['bounds']
   for vx,vy,vw,vh in viewports:
    x=max(rx,vx);y=max(ry,vy);right=min(rx+rw,vx+vw);bottom=min(ry+rh,vy+vh)
    if right>x and bottom>y:visible.append({**rule,'bounds':[x,y,right-x,bottom-y]})
  rules=visible
 checks=[]
 for key in keys:
  kx,ky,kw,kh=key['bounds'];overlappingX=[a for a in rules if a['bounds'][0]<kx+kw and a['bounds'][0]+a['bounds'][2]>kx]
  if overlappingX:
   last=max(overlappingX,key=lambda a:a['bounds'][1]+a['bounds'][3]);ruleBottom=last['bounds'][1]+last['bounds'][3];gap=ky-ruleBottom
   checks.append({'key':key['key'],'controllerCircleIncludingStroke':key['bounds'],'lastRuleIncludingStroke':last['bounds'],'lastRuleBottom':ruleBottom,'controllerCircleTop':ky,'clearanceCanonical':gap,'clearanceExportPixels':gap*factor,'passes':gap>0})
 return {'method':'Resolved painted visible row-rule and controller key geometry, including strokes and save-list clipping; not a text-box-only check. All bounds in the canonical 1672×941 stage.','visibleRuleCount':len(rules),'checks':checks,'passes':bool(checks) and all(x['passes'] for x in checks)}

def main():
 OUT.mkdir(parents=True,exist_ok=True)
 common=json.loads(subprocess.check_output(['node',str(ROOT/'authoring/record_source_layout_r82.cjs')],text=True));width,height=2048,1152
 with tempfile.TemporaryDirectory(prefix='source-menus82-') as tmp:factor,ox,oy=inventory_fit(Path(tmp),width,height)
 for mode in (sys.argv[1:] or ['magic','journal','system','stats']):
  data=json.loads(subprocess.check_output(['node',str(ROOT/'authoring/record_menu_contents_r82.cjs'),mode],text=True));(OUT/('source-'+mode+'-recording.json')).write_text(json.dumps(data,indent=2)+'\n')
  c=SourceCanvas(width,height)
  if mode in ('system','stats'):
   font=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/ConceptSystemRoman-Regular.ttf';c.font=TTFont(font);c.fontset=c.font.getGlyphSet();c.cmap=c.font.getBestCmap();c.upem=c.font['head'].unitsPerEm
  c.el(c.root,'rect',width=width,height=height,fill='#14181b');stage=c.el(c.root,'g',transform=f'translate({ox} {oy}) scale({factor})')
  c.image(stage,ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/hall-world-r75.png',0,0,1672,941,'xMidYMid meet')
  c.command(stage,common['shared'][mode]['ground'],True);c.command(stage,common['shell'],True)
  unit=data['unit'];content=c.el(stage,'g',transform=f'scale({1/unit})');renderer=SourceDOM(c,unit)
  renderer.draw(content,data['dom'],[0,0,1672*unit,941*unit],{'size':20*unit,'line':24*unit,'color':'#e6e1d5','align':'left','white':'normal','variables':{'--journal82-unit':str(unit)+'px','--cs62':str(unit)}})
  c.command(stage,common['shared'][mode]['node'],True)
  nav=common['shared'][mode]['layout']
  for text,r in [('LB',nav['previous']),('RB',nav['next'])]:c.el(stage,'rect',x=r[0],y=r[1],width=r[2],height=r[3],rx=6,fill='none',stroke='#9f9d95',stroke_width=1);c.label(stage,text,r,16,'center')
  c.label(c.root,'STATIC SOURCE LAYOUT · SHIPPED SAMPLE DATA · NOT BROWSER / SKYRIM',[20,4,width-40,22],12,'right','#b5c2cb')
  target=OUT/('static-'+mode+'-r82');ET.ElementTree(c.root).write(target.with_suffix('.svg'),encoding='utf-8',xml_declaration=True)
  subprocess.run(['inkscape',str(target.with_suffix('.svg')),'--export-type=png','--export-filename='+str(target.with_suffix('.png'))],check=True,capture_output=True)
  sourceFiles=set(data['sources']+common['sources']+['authoring/source_dom_r82.cjs','authoring/record_menu_contents_r82.cjs','authoring/record_source_layout_r82.cjs','authoring/render_menu_contents_r82.py','authoring/render_source_layout_r82.py','authoring/approved-inventory-layout-r79.json','authoring/original-assets-r81.json'])
  report={'mode':mode,'dimensions':[width,height],'browserRendered':False,'skyrimTested':False,'sourceFunctions':{'magic':['fix61-magic.js','selectCategory','draw','magic','approvedMagic80'],'journal':['renderPause','journal'],'system':['renderPause','installPause','installSystem'],'stats':['renderPause','installPause','installStats']}[mode],'limitations':'Static source geometry with block/flex translation; no browser event/CSS engine, no native game. Original asset pixels intact. Interactive states, CSS pseudo-element effects, animation and live models are not executed. Legacy paint calls occur only in hidden owners or the separately drawn whole world fixture. Shipping TTF with DejaVu Sans fallback only for absent symbols.','sources':{p:sha256((ROOT/p).read_bytes()).hexdigest() for p in sorted(sourceFiles)},'assets':c.hashes,'textRecords':renderer.texts,'legacyPaintCalls':data['omittedLegacyPaintCalls']}
  report['paintGeometry']=renderer.geometry
  if mode in ('stats','system'):report[mode+'FooterClearance']=footer_clearance82(renderer.geometry,mode,factor)
  target.with_suffix('.json').write_text(json.dumps(report,indent=2)+'\n');print(str(target.with_suffix('.png')),flush=True)
  if mode in ('stats','system') and not report[mode+'FooterClearance']['passes']:raise RuntimeError(mode+' final visible row rule overlaps the full controller key: '+json.dumps(report[mode+'FooterClearance']))
if __name__=='__main__':main()
