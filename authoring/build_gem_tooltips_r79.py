#!/usr/bin/env python3
"""Compile the five supplied tooltip PNGs into slim UV geometry. Never repaint pixels."""
from pathlib import Path
from collections import deque
import hashlib,json,shutil
import numpy as np
from PIL import Image
try:
 from scipy import ndimage as _ndimage
except ImportError:
 _ndimage=None

def _label_cc(mask):
 if _ndimage is not None:return _ndimage.label(mask)
 h,w=mask.shape;labels=np.zeros((h,w),dtype=np.int32);cid=0
 for y in range(h):
  for x in range(w):
   if mask[y,x] and labels[y,x]==0:
    cid+=1;q=deque([(y,x)]);labels[y,x]=cid
    while q:
     cy,cx=q.popleft()
     for dy,dx in ((-1,0),(1,0),(0,-1),(0,1)):
      ny,nx=cy+dy,cx+dx
      if 0<=ny<h and 0<=nx<w and mask[ny,nx] and labels[ny,nx]==0:
       labels[ny,nx]=cid;q.append((ny,nx))
 return labels,cid

def _dilate(mask,radius):
 out=mask.copy()
 for _ in range(radius):
  p=np.pad(out,1,mode='constant',constant_values=False)
  out=p[1:-1,1:-1]|p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:]|p[:-2,:-2]|p[:-2,2:]|p[2:,:-2]|p[2:,2:]
 return out

def _erode(mask,radius):
 out=mask.copy()
 for _ in range(radius):
  p=np.pad(out,1,mode='constant',constant_values=False)
  out=p[1:-1,1:-1]&p[:-2,1:-1]&p[2:,1:-1]&p[1:-1,:-2]&p[1:-1,2:]&p[:-2,:-2]&p[:-2,2:]&p[2:,:-2]&p[2:,2:]
 return out

def _fill_holes(mask):
 if _ndimage is not None:return _ndimage.binary_fill_holes(mask)
 h,w=mask.shape;ext=np.zeros((h,w),dtype=bool);q=deque()
 for x in range(w):
  for y in (0,h-1):
   if not mask[y,x] and not ext[y,x]:ext[y,x]=True;q.append((y,x))
 for y in range(h):
  for x in (0,w-1):
   if not mask[y,x] and not ext[y,x]:ext[y,x]=True;q.append((y,x))
 while q:
  cy,cx=q.popleft()
  for dy,dx in ((-1,0),(1,0),(0,-1),(0,1)):
   ny,nx=cy+dy,cx+dx
   if 0<=ny<h and 0<=nx<w and not mask[ny,nx] and not ext[ny,nx]:
    ext[ny,nx]=True;q.append((ny,nx))
 return ~ext

ROOT=Path(__file__).resolve().parents[1]
UPLOAD=(ROOT.parents[1] if len(ROOT.parents)>1 else ROOT.parent)/'upload'
SOURCES={'common':'Tarnished Silver Rarity Tooltip Border(3).png','uncommon':'Worn silver rarity frame with gems(2).png','rare':'Tarnished silver rarity tooltip frame (1)(1).png','exquisite':'exquisite.png','gold':'Tarnished Silver Rarity Tooltip Frame(4).png'}
INSETS={'common':[162,162,162,162],'uncommon':[226,226,226,226],'rare':[274,274,274,232],'exquisite':[196,196,196,196],'gold':[206,206,206,206]}
COLOURS={'common':'#e9e2d3','uncommon':'#c1f6a3','rare':'#bbe6ff','exquisite':'#e5c4ff','gold':'#ffe9a4'}

def bbox(mask,pad=0):
 y,x=np.where(mask);return [int(x.min())-pad,int(y.min())-pad,int(x.max()-x.min()+1)+pad*2,int(y.max()-y.min()+1)+pad*2]
def rects(mask,region=None):
 x0,y0,w,h=region or [0,0,mask.shape[1],mask.shape[0]];out=[];active={}
 for y in range(y0,y0+h):
  row=np.pad(mask[y,x0:x0+w],1);d=np.diff(row.astype(np.int8));starts=np.flatnonzero(d==1)+x0;ends=np.flatnonzero(d==-1)+x0
  current={}
  for a,b in zip(starts,ends):
   key=(int(a),int(b));r=active.pop(key,None)
   if r is None:r=[int(a),y,int(b-a),1]
   else:r[3]+=1
   current[key]=r
  out.extend(active.values());active=current
 out.extend(active.values());return out

def num(x):
 s=f'{float(x):.8f}'.rstrip('0').rstrip('.');return s+'.f' if '.' not in s else s+'f'
def arr(xs):return '{'+','.join(num(x) for x in xs)+'}'
def main():
 data={'revision':'R79-supplied-gem-tooltips','sourcePixelsUnmodified':True,'physicalSize':[1448,1086],'cornerSize':24,'safePadding':20,'dividerHeight':10,'maximumFramePieces':256,'detailWidth':640,'rarityMap':{'common':'common','uncommon':'uncommon','rare':'rare','exquisite':'exquisite','gold':'gold'},'tiers':{},'frames':{},'rules':['Five unchanged user-supplied PNGs; no repainting, image generation or resizing.','Only frame corners and clean rails render in the shell. All three baked divider components are excluded by source geometry.','One supplied divider is placed beneath the live title. No fact or section rules.','Corners, gems, center crests and straight rail textures retain source proportions.','Exquisite uses its supplied purple gemstone frame.']}
 lines=['#pragma once','#include "ui/OuroborosTooltipLayout.h"','#include "ui/Theme.h"','#include <algorithm>','#include <array>','#include <cmath>','#include <span>','// Generated from five unchanged supplied 1448x1086 PNG files. No raster edits.','namespace FUI::OuroborosGemTooltipFrames79 {','using Rect=OuroborosTooltipLayout::Rect;','struct Accent{Rect source;bool bottom;};','struct Frame{const char* asset;Rect bounds;std::array<float,4> insets;std::array<Rect,4> rails;std::span<const Rect> corners;std::span<const Rect> ground;std::span<const Accent> accents;Rect divider;};']
 frames=[]
 for name,filename in SOURCES.items():
  src=UPLOAD/filename
  if not src.exists():src=ROOT/'authoring/approved-silver-r79/tooltips-gem'/f'{name}.png'
  if not src.exists():src=ROOT/'authoring/approved-silver-r79/tooltips'/f'{name}.png'
  image=Image.open(src);assert image.mode=='RGBA' and image.size==(1448,1086)
  a=np.asarray(image)[:,:,3];labels,n=_label_cc(a>32);counts=np.bincount(labels.ravel());counts[0]=0;ids=np.argsort(counts)[-4:][::-1];frame=labels==ids[0]
  dividers=sorted([bbox(labels==i,3) for i in ids[1:]],key=lambda r:r[1]);dividerMask=np.isin(labels,ids[1:])
  if _ndimage is not None:
   fd=_ndimage.distance_transform_edt(~frame);dd=_ndimage.distance_transform_edt(~dividerMask)
   exclude=(dd<=5)&(dd<fd)
  else:
   exclude=_dilate(dividerMask,5)&(~frame)
  assert not (exclude&frame).any()
  bounds=bbox(frame,3);x,y,w,h=bounds;l,t,r,b=INSETS[name]
  corners=[[x,y,l,t],[x+w-r,y,r,t],[x,y+h-b,l,b],[x+w-r,y+h-b,r,b]]
  patches=[q for c in corners for q in rects(~exclude,c)]
  def band(values,lo,hi):
   hit=np.flatnonzero(values[lo:hi]>32)+lo;return int(hit.min())-3,int(hit.max())+4
  ty0,ty1=band(np.median(a[:,400:600],axis=1),y,y+200);by0,by1=band(np.median(a[:,400:600],axis=1),y+h-130,y+h)
  lx0,lx1=band(np.median(a[350:700,:],axis=0),x,x+100);rx0,rx1=band(np.median(a[350:700,:],axis=0),x+w-100,x+w)
  rails=[[x+l,ty0,w-l-r,ty1-ty0],[x+l,by0,w-l-r,by1-by0],[lx0,350,lx1-lx0,350],[rx0,350,rx1-rx0,350]]
  accents=[]
  if name=='uncommon':
   # The shared horizontal run must not repeat its unique center knot.
   rails[0]=[340,ty0,300,ty1-ty0];rails[1]=[340,by0,300,by1-by0]
   accents=[{'source':[660,88,126,76],'bottom':False},{'source':[660,899,126,79],'bottom':True}]
  # Source-derived outer silhouette; the 3px inward seal lies beneath opaque frame pixels.
  ground=_erode(_fill_holes(frame),3)
  groundRects=rects(ground)
  # Split at 9slice y-cuts so each material rectangle maps affinely.
  split=[]
  for gx,gy,gw,gh in groundRects:
   cuts=sorted(set([gy,gy+gh]+[v for v in [y+t,y+h-b] if gy<v<gy+gh]));split += [[gx,aa,gw,bb-aa] for aa,bb in zip(cuts,cuts[1:])]
  groundRects=split
  asset=f'r79/tooltips-gem/{name}.png';owners=[f'authoring/approved-silver-r79/tooltips-gem/{name}.png',f'PC-Preview/preview-assets/{asset}',f'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/{asset}']
  for owner in owners:
   dst=ROOT/owner;dst.parent.mkdir(parents=True,exist_ok=True)
   if src.resolve()!=dst.resolve():shutil.copyfile(src,dst)
  rec={'id':name,'asset':asset,'physicalSize':[1448,1086],'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'sourceName':filename,'bounds':bounds,'insets':INSETS[name],'cornerPieces':patches,'rails':rails,'accents':accents,'ground':groundRects,'divider':dividers[0],'excludedDividers':dividers,'shippingOwners':owners,'framePixelsRemoved':int((exclude&frame).sum())}
  data['tiers'][name]=rec
  title=name.title();lines.append(f'inline constexpr std::array<Rect,{len(patches)}> {title}Corners{{{{'+','.join(arr(q) for q in patches)+'}};')
  lines.append(f'inline constexpr std::array<Rect,{len(groundRects)}> {title}Ground{{{{'+','.join(arr(q) for q in groundRects)+'}};')
  lines.append(f'inline constexpr std::array<Accent,{len(accents)}> {title}Accents{{{{'+','.join('{'+arr(q['source'])+','+str(q['bottom']).lower()+'}' for q in accents)+'}};')
  frames.append('{'+json.dumps(asset)+','+arr(bounds)+','+arr(INSETS[name])+',{{'+','.join(arr(q) for q in rails)+'}},'+title+'Corners,'+title+'Ground,'+title+'Accents,'+arr(dividers[0])+'}')
 for tier,target in data['rarityMap'].items():data['frames'][tier]={'id':tier,'colour':COLOURS[tier],'asset':data['tiers'][target]['asset'],'frame':target}
 lines+=['inline constexpr std::array<Frame,5> Frames{{'+','.join(frames)+'}};','inline const Frame& For(unsigned tier){constexpr unsigned map[]{0,1,2,3,4};return Frames[map[(std::min)(tier,4u)]];}',CPP,'}']
 (ROOT/'authoring/gem-tooltip-frames-r79.json').write_text(json.dumps(data,indent=2)+'\n')
 (ROOT/'native/GridInventory/src/ui/OuroborosGemTooltipFrames79.h').write_text('\n'.join(lines)+'\n')
 p=ROOT/'PC-Preview/concept-tooltip-r63.js';s=p.read_text();start=s.index('/* tooltip-reference-r63:start */')+len('/* tooltip-reference-r63:start */');end=s.index('/* tooltip-reference-r63:end */',start);s=s[:start]+json.dumps(data,separators=(',',':'))+s[end:];p.write_text(s)
 print(json.dumps({k:{'cornerPieces':len(v['cornerPieces']),'groundRects':len(v['ground']),'sha256':v['sha256']} for k,v in data['tiers'].items()}))

CPP=r'''
inline bool Valid(Rect r,float unit){return r.w>0&&r.h>0&&unit>0&&std::isfinite(r.x+r.y+r.w+r.h+unit);}
inline float Scale(const Frame& f,Rect r,float unit){const auto a=f.insets;const float longest=(std::max)({a[0],a[1],a[2],a[3]});return (std::min)({24.f*unit/longest,r.w*.45f/(a[0]+a[2]),r.h*.8f/(a[1]+a[3])});}
inline float Axis(float value,float origin,float span,float before,float after,float destination,float length,float scale){if(value<origin+before)return destination+(value-origin)*scale;if(value>origin+span-after)return destination+length-(origin+span-value)*scale;return destination+before*scale+(value-origin-before)*(length-(before+after)*scale)/(span-before-after);}
inline ImVec2 Point(const Frame& f,Rect r,float unit,float x,float y){const float s=Scale(f,r,unit);return {Axis(x,f.bounds.x,f.bounds.w,f.insets[0],f.insets[2],r.x,r.w,s),Axis(y,f.bounds.y,f.bounds.h,f.insets[1],f.insets[3],r.y,r.h,s)};}
template<class Emit> inline bool Pieces(const Frame& f,Rect r,float unit,Emit emit){
 if(!Valid(r,unit))return false;const float s=Scale(f,r,unit);unsigned count=0;
 const auto part=[&](Rect source,Rect target){if(source.w>0&&source.h>0&&target.w>0&&target.h>0&&count++<256)emit(source,target);};
 for(const auto source:f.corners){const auto a=Point(f,r,unit,source.x,source.y),b=Point(f,r,unit,source.Right(),source.Bottom());part(source,{a.x,a.y,b.x-a.x,b.y-a.y});}
 for(int edge=0;edge<4;++edge){const auto source=f.rails[edge];const bool horizontal=edge<2;const float first=horizontal?r.x+f.insets[0]*s:r.y+f.insets[1]*s,last=horizontal?r.Right()-f.insets[2]*s:r.Bottom()-f.insets[3]*s;float at=first;
  for(unsigned n=0;at<last-.00001f&&n<64;++n){const float length=(std::min)(horizontal?source.w:source.h,(last-at)/s);Rect crop=source;if(horizontal)crop.w=length;else crop.h=length;const auto origin=Point(f,r,unit,source.x,source.y);part(crop,horizontal?Rect{at,origin.y,length*s,source.h*s}:Rect{origin.x,at,source.w*s,length*s});at+=length*s;}
 }
 for(const auto accent:f.accents){const auto source=accent.source;const auto p=Point(f,r,unit,source.x,source.y);part(source,{r.x+r.w*.5f+(source.x+source.w*.5f-(f.bounds.x+f.bounds.w*.5f))*s-source.w*s*.5f,p.y,source.w*s,source.h*s});}
 return count<=256;
}
template<class Emit> inline void DividerPieces(const Frame& f,Rect r,Emit emit){
 if(r.w<=0||r.h<=0||!std::isfinite(r.x+r.y+r.w+r.h))return;const auto d=f.divider;const float scale=(std::min)(r.h/d.h,r.w/260.f),cap=64.f*scale,center=128.f*scale;const float mid=d.x+d.w*.5f,left=(std::max)(0.f,(r.w-center)*.5f-cap),y=r.y+(r.h-d.h*scale)*.5f;const float h=d.h*scale;
 const Rect sources[]{ {d.x,d.y,64,d.h},{d.x+64,d.y,mid-64-(d.x+64),d.h},{mid-64,d.y,128,d.h},{mid+64,d.y,d.Right()-64-(mid+64),d.h},{d.Right()-64,d.y,64,d.h} };
 const Rect targets[]{ {r.x,y,cap,h},{r.x+cap,y,left,h},{r.x+(r.w-center)*.5f,y,center,h},{r.x+(r.w+center)*.5f,y,left,h},{r.Right()-cap,y,cap,h} };
 for(unsigned i=0;i<5;++i)if(targets[i].w>0)emit(sources[i],targets[i]);
}
inline bool Texture(const Frame& f,ImTextureID& texture){int w=0,h=0;return Theme::RasterAssetInfo(f.asset,texture,w,h)&&w==1448&&h==1086;}
inline void Image(ImDrawList* draw,ImTextureID texture,Rect s,Rect d){draw->AddImage(texture,{d.x,d.y},{d.Right(),d.Bottom()},{s.x/1448.f,s.y/1086.f},{s.Right()/1448.f,s.Bottom()/1086.f});}
inline bool PaintFrame(ImDrawList* draw,Rect r,unsigned tier,float unit){if(!draw||!Valid(r,unit))return false;const auto& f=For(tier);for(auto q:f.ground){const auto a=Point(f,r,unit,q.x,q.y),b=Point(f,r,unit,q.Right(),q.Bottom());draw->AddRectFilled(a,b,IM_COL32(23,23,20,255));}ImTextureID texture{};if(!Texture(f,texture))return false;return Pieces(f,r,unit,[&](Rect s,Rect d){Image(draw,texture,s,d);});}
inline bool PaintDivider(ImDrawList* draw,Rect r,unsigned tier,float){if(!draw)return false;const auto& f=For(tier);ImTextureID texture{};if(!Texture(f,texture))return false;DividerPieces(f,r,[&](Rect s,Rect d){Image(draw,texture,s,d);});return true;}
'''
if __name__=='__main__':main()
