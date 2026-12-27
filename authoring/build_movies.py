from pathlib import Path
import struct,zlib,sys,hashlib,json
from PIL import Image
import numpy as np
sys.path.insert(0,str(Path(__file__).parent))
from swf import *
from startmenu_layout import apply_layout, PANEL_HEIGHT, hidden_main_label_action
from loading_layout import apply_loading_layout, location_frame_action, loading_tip_frame_action, loading_art_action
ROOT=Path(__file__).resolve().parents[1];SRC=Path(__file__).resolve().parent/'upstream';ART=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
class Art:
 encoded_cache={}
 metrics=json.loads((ROOT/'authoring/material-source/texture-metrics.json').read_text())
 def __init__(self):self.next=30000;self.defs=[];self.images={};self.physical={}
 def id(self):self.next+=1;return self.next
 def bitmap(self,name,tint=None):
  key=(name,tint) if tint is not None else name
  if key in self.images:return self.images[key]
  path=ART/name
  if not path.is_file():path=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'/name
  if not path.is_file():path=ROOT/'authoring/approved-art-source'/name
  cachekey=(str(path.resolve()),path.stat().st_mtime_ns,tint)
  if cachekey not in self.encoded_cache:
   with Image.open(path) as im:
    w,h=im.size;rgba=np.array(im.convert('RGBA'),dtype=np.uint16)
   if name=='ouroboros_selection_book_v048.png':
    # Only the eight 100px perimeter slices are ever sampled by selectors.
    # Do not embed a duplicate megabyte of unused leather in every control.
    # Source artwork and every sampled border pixel remain unchanged.
    rgba[100:h-100,100:w-100,3]=0
   # Materials are already authored Crimson/Silver. Never tint their steel
   # highlights a second time. Semantic live-meter tints remain explicit.
   if tint is not None:rgba=(rgba*np.array(tint,dtype=np.uint16)+127)//255
   argb=np.empty_like(rgba,dtype=np.uint8);argb[:,:,0]=rgba[:,:,3]
   argb[:,:,1:]=(rgba[:,:,:3]*rgba[:,:,3:4]+127)//255
   self.encoded_cache[cachekey]=(w,h,zlib.compress(argb.tobytes(),9))
  w,h,encoded=self.encoded_cache[cachekey]
  lw,lh=self.metrics.get(name,(w,h));self.physical[name]=(w/lw,h/lh)
  id=self.id();self.defs.append(tag(36,struct.pack('<HBHH',id,5,w,h)+encoded));self.images[key]=(id,lw,lh);return id,lw,lh
 def rect(self,bounds,color):
  i=self.id();self.defs.append(solid(i,[round(x*20) for x in bounds],color));return i
 def picture(self,bounds,name,source=None,tint=None):
  bid,iw,ih=self.bitmap(name,tint);x0,x1,y0,y1=bounds
  sx0,sx1,sy0,sy1=source or (0,iw,0,ih);sx=(x1-x0)/(sx1-sx0)*20;sy=(y1-y0)/(sy1-sy0)*20
  fx,fy=self.physical[name]
  i=self.id();self.defs.append(bitmap_shape(i,[round(x*20) for x in bounds],bid,sx/fx,sy/fy,round(x0*20-sx0*sx),round(y0*20-sy0*sy)));return i
 def picture_cover(self,bounds,name):
  """Fit a source without ever stretching its proportions; crop the excess."""
  _,width,height=self.bitmap(name)
  x0,x1,y0,y1=bounds
  aspect=(x1-x0)/(y1-y0);native=width/height
  if aspect>native:
   crop=width/aspect
   source=(0,width,(height-crop)*.5,(height+crop)*.5)
  else:
   crop=height*aspect
   source=((width-crop)*.5,(width+crop)*.5,0,height)
  return self.picture(bounds,name,source)
 def picture_contain(self,bounds,name):
  _,iw,ih=self.bitmap(name);x0,x1,y0,y1=bounds
  s=min((x1-x0)/iw,(y1-y0)/ih);cx=(x0+x1)*.5;cy=(y0+y1)*.5
  return self.picture((cx-iw*s/2,cx+iw*s/2,cy-ih*s/2,cy+ih*s/2),name)
 def strip(self,bounds,name,tint=None):
  x0,x1,y0,y1=bounds;_,iw,ih=self.bitmap(name,tint);s=(y1-y0)/ih;result=[]
  if not(s>0):return result
  while x0<x1-.001:
   end=min(x1,x0+iw*s)
   result.append(self.picture((x0,end,y0,y1),name,(0,(end-x0)/s,0,ih),tint))
   x0=end
  return result
 def level_fill(self,bounds,loading=False):
  # Real XP keeps its native owner and mask; every menu shares the same gem.
  from hud_gem_material import experience
  return experience(self,bounds)
 def level_frame(self,bounds,cavity):
  # The same actual carving as the journal, repeated at its authored aspect.
  # These rails and leaf terminals remain outside the existing live XP cavity.
  x0,x1,y0,y1=bounds;cx0,cx1,cy0,cy1=cavity
  result=self.legacy_frame(bounds,7)
  _,rw,rh=self.bitmap('ouroboros_vine_rail.png')
  for top,bottom in ((y0,cy0),(cy1,y1)):
   height=bottom-top;step=height*rw/rh;x=cx0
   while x<cx1-.001:
    end=min(cx1,x+step)
    result.append(self.picture((x,end,top,bottom),'ouroboros_vine_rail.png',(0,rw*(end-x)/step,0,rh)))
    x=end
  _,lw,lh=self.bitmap('ouroboros_grape_leaf_centre.png')
  cy=(y0+y1)*.5
  for left,right,turn in ((x0,cx0,-1),(cx1,x1,1)):
   width=right-left;height=width*lw/lh
   leaf=self.picture((0,height,0,width),'ouroboros_grape_leaf_centre.png')
   outer=self.id()
   # +/-90 degree rotation keeps each leaf's native proportions. Its stem
   # seats into the upper/lower rails instead of floating beside the meter.
   transform=matrix(0,0,(left if turn<0 else right)*20,(cy-turn*height*.5)*20,turn,-turn)
   body=tag(26,b'\x06'+struct.pack('<HH',1,leaf)+transform)
   self.defs.append(tag(39,struct.pack('<HH',outer,1)+body+tag(1)+tag(0)))
   result.append(outer)
  return result
 def legacy_frame(self,bounds,px=17):
  # The accepted XP frame keeps its original nine-slice geometry.
  px=min(px*1.65,(bounds[1]-bounds[0])/3,(bounds[3]-bounds[2])/3)
  x0,x1,y0,y1=bounds;_,w,h=self.bitmap('ouroboros_raster_equipment_source.png');cuts=[0,120,w-120,w];ys=[0,120,h-120,h];xsout=[x0,x0+px,x1-px,x1];ysout=[y0,y0+px,y1-px,y1]
  res=[]
  for y in range(3):
   for x in range(3):
    if x==1 and y==1:continue
    scale=px/120;sw=cuts[x+1]-cuts[x];sh=ys[y+1]-ys[y];dy=ysout[y]
    while dy<ysout[y+1]-.001:
     dh=min(sh*scale,ysout[y+1]-dy);dx=xsout[x]
     while dx<xsout[x+1]-.001:
      dw=min(sw*scale,xsout[x+1]-dx)
      res.append(self.picture((dx,dx+dw,dy,dy+dh),'ouroboros_raster_equipment_source.png',(cuts[x],cuts[x]+dw/scale,ys[y],ys[y]+dh/scale)))
      dx+=dw
     dy+=dh
  return res
 def frame(self,bounds,px=19):
  from housing_frame import frame
  return frame(self,bounds,px)
 def carved(self,bounds,opaque=False,book_border=True):
  name='ouroboros_housing_surface_v035.png'
  from approved_background import surface_action
  _,iw,ih=self.bitmap(name);x0,x1,y0,y1=bounds;w=x1-x0;h=y1-y0
  image=self.picture((0,iw,0,ih),name);image_clip=self.id();self.defs.append(self.sprite(image_clip,[image]))
  mask=self.rect(bounds,(255,255,255,255));mask_clip=self.id();self.defs.append(self.sprite(mask_clip,[mask]))
  scale=max(w/iw,h/ih);x=x0+(w-iw*scale)/2;y=y0+(h-ih*scale)/2
  # PlaceObject2 ClipDepth preserves a separate mask. The source image can be
  # refitted when a native parent has different horizontal/vertical scales.
  masked=tag(26,b'\x66'+struct.pack('<HH',1,mask_clip)+matrix()+b'Clip\0'+struct.pack('<H',2))
  placed=tag(26,b'\x26'+struct.pack('<HH',2,image_clip)+matrix(scale,scale,tx=x*20,ty=y*20)+b'Image\0')
  ident=self.id();self.defs.append(tag(39,struct.pack('<HH',ident,1)+masked+placed+
      tag(12,surface_action(x0,y0,w,h,iw,ih,book_border))+tag(1)+tag(0)))
  return [ident]
 def panel(self,bounds,fill=True):
  x0,x1,y0,y1=bounds;result=[]
  if fill:
   from housing_frame import interior
   inside=interior(bounds,min(19,(y1-y0)/5))
   result+=self.carved(inside)
  result+=self.frame(bounds,min(19,(y1-y0)/5))
  return result
 def plaque(self,bounds,ornaments=True):
  # Five slices keep the stepped caps and pointed centre crest proportional.
  # This shares RasterPromptPlate/RasterPlaque's exact native geometry.
  x0,x1,y0,y1=bounds;h=y1-y0;w=x1-x0;s=min(h/200,w/450)
  ph=200*s;y0+=(h-ph)*.5;y1=y0+ph;h=ph;cap=centre=150*s;cx=(x0+x1)*.5
  xs=[x0,x0+cap,cx-centre*.5,cx+centre*.5,x1-cap,x1]
  source=[0,150,325,475,650,800]
  result=self.carved((x0+15*s,x1-15*s,y0+12*s,y1-12*s))
  for i in range(5):
   if xs[i+1]>xs[i]:
    step=h*(source[i+1]-source[i])/200 if i in (1,3) else xs[i+1]-xs[i]
    at=xs[i]
    while at<xs[i+1]-.001:
     length=min(step,xs[i+1]-at)
     result.append(self.picture((at,at+length,y0,y1),'ouroboros_tab_plate_v024.png',(source[i],source[i]+(source[i+1]-source[i])*length/step,0,200)))
     at+=step
  return result
 def rail(self,bounds,vertical=False):
  x0,x1,y0,y1=bounds;w=x1-x0;h=y1-y0
  if vertical:
   # Rotate the same authored carving; no generic vector divider.
   cid=self.id();self.defs.append(self.sprite(cid,self.rail((0,h,0,w),False)))
   out=self.id();body=tag(26,b'\x06'+struct.pack('<HH',1,cid)+matrix(0,0,x1*20,y0*20,1,-1))
   self.defs.append(tag(39,struct.pack('<HH',out,1)+body+tag(1)+tag(0)))
   return [out]
  t=min(h*.50,10);cy=(y0+y1)*.5;result=[]
  _,rw,rh=self.bitmap('ouroboros_vine_rail.png')
  step=t*rw/rh
  x=x0
  while x<x1:
   end=min(x1,x+step)
   result.append(self.picture((x,end,cy-t*.5,cy+t*.5),'ouroboros_vine_rail.png',(0,rw*(end-x)/step,0,rh)))
   x=end
  return result
 def sprite(self,cid,ids,scale=(1,1)):
  return tag(39,struct.pack('<HH',cid,1)+b''.join(place(i,j+1,sx=scale[0],sy=scale[1]) for j,i in enumerate(ids))+tag(1)+tag(0))
 def title(self,text,x,y,size):
  # Native vector outlines from the user's Ouroboros Crimson Engraved v0.2 face.
  from fontTools.ttLib import TTFont
  from fontTools.pens.basePen import BasePen
  font=TTFont(ROOT/'authoring/fonts/OuroborosCrimson-Engraved-v0.2.ttf');glyphs=font.getGlyphSet();cmap=font.getBestCmap();scale=size/font['head'].unitsPerEm
  width=sum(glyphs[cmap[ord(c)]].width*scale+size*.16 for c in text)-size*.16;start=x-width/2
  paths=[]
  class Pen(BasePen):
   def __init__(self,offset):super().__init__(glyphs);self.offset=offset
   def pt(self,p):return (round((self.offset+p[0]*scale)*20),round((y-p[1]*scale)*20))
   def _moveTo(self,p):paths.append(('m',self.pt(p)))
   def _lineTo(self,p):paths.append(('l',self.pt(p)))
   def _qCurveToOne(self,a,b):paths.append(('q',self.pt(a),self.pt(b)))
   def _closePath(self):paths.append(('z',))
  for c in text:
   g=glyphs[cmap[ord(c)]];g.draw(Pen(start));start+=g.width*scale+size*.16
  w=Writer().u(1,4).u(0,4);cur=(0,0);first=(0,0)
  def line(end):
   nonlocal cur
   dx,dy=end[0]-cur[0],end[1]-cur[1]
   if dx==0 and dy==0:return
   n=max(2,nbits(dx,dy));w.u(1,1).u(1,1).u(n-2,4)
   if dx and dy:w.u(1,1).s(dx,n).s(dy,n)
   else:w.u(0,1).u(dx==0,1).s(dy if dx==0 else dx,n)
   cur=end
  for p in paths:
   if p[0]=='m':
    cur=first=p[1];n=nbits(*cur);w.u(0,1).u(5,5).u(n,5).s(cur[0],n).s(cur[1],n).u(1,1)
   elif p[0]=='l':line(p[1])
   elif p[0]=='q':
    c,e=p[1:];v=(c[0]-cur[0],c[1]-cur[1],e[0]-c[0],e[1]-c[1]);n=max(2,nbits(*v));w.u(1,1).u(0,1).u(n-2,4)
    for k in v:w.s(k,n)
    cur=e
   else:line(first)
  w.u(0,6);id=self.id();self.defs.append(tag(32,struct.pack('<H',id)+rect([int((x-width/2)*20)-40,int((x+width/2)*20)+40,int((y-size)*20)-40,int((y+size*.3)*20)])+b'\x01\x00'+bytes((255,255,255,255))+b'\x00'+w.data()));return id

def patch(kind,output_root=None):
 m=Movie.read(SRC/(kind+'.swf'));a=Art();replacements={};removed=set();notes=[]
 def repl(id,ids,scale=(1,1)):replacements[id]=a.sprite(id,ids,scale)
 if kind=='startmenu':
  for id,bounds in [(505,(0,1152,0,PANEL_HEIGHT)),(657,(-216.2,216.1,-77.5,77.3)),(667,(-200.5,200.5,-112,112.05)),(562,(0,432.3,0,106.8))]:
   # 667 sits ABOVE the game-supplied screenshot. Its centre must be empty.
   repl(id,a.panel(bounds,fill=id!=667))
  # The legacy 128-square symbol is stretched by its parent to 1280x720.
  # Fix55: the replacement wallpaper contains one raised emblem and no title.
  # The original 16:9 proportions and two mist timelines remain.
  # Preserve the original separate navigation hit clips and actions.
  from mainmenu_art60 import background
  bg,_=background(a)
  repl(800,bg,(.1,128/720))
  def push_backdrop(text):
   raw=b'\0'+text.encode()+b'\0';return b'\x96'+struct.pack('<H',len(raw))+raw
  mark=push_backdrop('this')+b'\x1c'+push_backdrop('__OuroborosBackdrop')+b'\x96\x02\0\x05\x01\x4f\0'
  c,d=next(tags(replacements[800]));replacements[800]=tag(c,d[:-4]+tag(12,mark)+d[-4:])
  # Four parent placements have different X/Y scales; draw in their final proportions.
  # Use a neutral 256 x 56 plate wrapped into the symbol's original 128-square bounds.
  # Preserve the real four native button controls (Sprite 621) while
  # replacing the formerly shared plate with four individually engraved
  # approved-frame assets. The original CONTINUE art is not repainted.
  repl(801,a.carved((20,236,4,51.6))+[a.picture_contain((0,256,0,55.6),'ouroboros_main_button_continue_pc.png')],(.5,128/55.6))
  for cid,name in zip((29001,29002,29003),('new_game','load','quit')):
   repl(cid,a.carved((20,236,4,51.6))+[a.picture_contain((0,256,0,55.6),f'ouroboros_main_button_{name}_pc.png')],(.5,128/55.6))
  # Match the native plate row (688:depths 2-5), no input field repositioning.
  from fix34_buttons import patch_buttons
  m.tags=patch_buttons(m.tags)

  # The Ouroboros background supplies one title and emblem. Keep legacy symbol ids
  # and timelines available to the existing code, with no duplicate artwork.
  for id in (554,633,634,669,687):repl(id,[])
  removed={802,806,807,808,809,810}
 else:
  loading_panel_ids=a.panel((-122,122,-32,32))
  repl(165,loading_panel_ids)
  # The location banner was vector art, not one of the removed bitmaps.
  repl(162,a.panel((-340,-60,55,100)))
  sprite=list(tags(replacements[162]))[0][1]
  children=list(tags(sprite[4:]))
  children.insert(next(i for i,(code,_) in enumerate(children) if code==1),(12,location_frame_action()))
  replacements[162]=tag(39,sprite[:4]+b''.join(tag(code,data) for code,data in children))
  # The dim backing and live masked fill must be visibly different. Restore
  # the original approximately 12px cavity, keeping all 140 progress frames and
  # mask geometry. Only the two art placements are recentered in the cavity.
  repl(166,[a.rect((.2,279.95,0,12),(14,4,7,255)),
            a.rect((.2,279.95,0,.7),(138,61,77,220)),
            a.rect((.2,279.95,11.3,12),(81,29,42,240))])
  repl(172,a.level_fill((0,177,0,12),loading=True))
  repl(168,[])
  repl(1001,a.frame((20,1260,18,702),19))
  repl(1217,a.panel((0,400,0,143)))
  # This decoration is a sibling of the live LoadingTextFader. Follow that
  # fader's visibility/alpha instead of leaving an empty box when no tip exists.
  sprite=list(tags(replacements[1217]))[0][1]
  children=list(tags(sprite[4:]))
  children.insert(next(i for i,(code,_) in enumerate(children) if code==1),(12,loading_tip_frame_action()))
  replacements[1217]=tag(39,sprite[:4]+b''.join(tag(code,data) for code,data in children))
  repl(1219,a.panel((0,165,0,30)))
  repl(1221,a.panel((0,144,0,29)))
  # Fix23: append journal carving to the static Level panel. Existing art
  # IDs, live Fill sprite, mask geometry and all 140 progress frames stay exact.
  repl(165,loading_panel_ids+a.level_frame((-96.75,96.25,4.5,24.5),(-88.75,88.25,8.5,20.5)))
  # Empty segmented artwork stays transparent; all ribbon-bearing original bitmaps are removed.
  removed={1300,1000,1216,1218,1220}
 new=[];inserted=False
 for c,d in m.tags:
  cid=struct.unpack_from('<H',d)[0] if c in [2,22,32,39,83,20,36] else None
  if cid in removed and c==36:continue
  if cid in replacements:
   if not inserted:
    new.extend(list(tags(b''.join(a.defs))));inserted=True
    # New distinct engraved sprite definitions have no upstream character ID.
    # Append them alongside generated bitmap/shape definitions before their
    # placements are first encountered. The existing 801 is still defined once.
    if kind=='startmenu':
     for fresh in (29001,29002,29003):new.extend(list(tags(replacements[fresh])))
   new.extend(list(tags(replacements[cid])));notes.append(cid)
  else:new.append((c,d))
 original_actions=[hashlib.sha256(d).hexdigest() for _,c,d in walk(m.tags) if c in [12,59]]
 layout_updates={}
 if kind=='startmenu':new,layout_updates=apply_layout(new)
 else:
  new,layout_updates=apply_loading_layout(new)
  from loading_lake import install
  lake=Art();lake.next=a.next
  new=install(new,lake)
 m.tags=new
 target=(output_root or ROOT)/'runtime'/('20-Main-Menu' if kind=='startmenu' else '30-Loading-Menu')/'Interface'/(kind+'.swf');m.write(target)
 rebuilt=Movie.read(target);actions=[hashlib.sha256(d).hexdigest() for parent,c,d in walk(rebuilt.tags) if c in [12,59] and b"_root.__OuroborosFitSurface" not in d and b"__OuroborosBackdrop" not in d and not (kind=='loadingmenu' and c==12 and loading_art_action(parent,d)) and not (kind=='startmenu' and parent==621 and c==12 and d==hidden_main_label_action())]
 assert original_actions==actions,'ActionScript must stay intact'
 return {'file':target.name,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'replaced_symbols':notes,'removed_ribbon_bitmaps':sorted(removed),'original_actionscript_unchanged':True,'added_background_frame_drivers':2 if kind=='loadingmenu' else 0,'layout_matrix_updates':layout_updates}
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
