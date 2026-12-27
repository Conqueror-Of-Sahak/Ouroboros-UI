#!/usr/bin/env python3
"""Compile nine-slice/ground geometry; copy the approved RGBA file unchanged."""
from pathlib import Path
import hashlib,json,re,shutil
import numpy as np
from PIL import Image
from scipy.ndimage import label,binary_erosion
from build_reference_tooltips_r63 import mesh,f

ROOT=Path(__file__).resolve().parents[1]
EXPECTED='f6465be015b5e241743a51170b3303ea4d4953a834f816f23e2705c47ca8b37b'
MASTER=ROOT/'authoring/approved-silver-r79/approved-outer-frame.png'
UPLOAD=ROOT.parents[1]/'upload/Ouroboros_Silver_Frame_4K(5).png'
X=[30,192,1856,2017];Y=[79,242,906,1069]

def reduce_collinear(points):
    out=[]
    for p in points:
        while len(out)>1:
            a,b=out[-2:]
            if (b[0]-a[0])*(p[1]-b[1])!=(b[1]-a[1])*(p[0]-b[0]):break
            out.pop()
        out.append(p)
    return out

def clip(poly,axis,edge,lower):
    if not poly:return []
    out=[];a=poly[-1];inside=lambda p:p[axis]>=edge if lower else p[axis]<=edge
    ai=inside(a)
    for b in poly:
        bi=inside(b)
        if ai!=bi:
            t=(edge-a[axis])/(b[axis]-a[axis]);out.append([a[i]+t*(b[i]-a[i]) for i in (0,1)])
        if bi:out.append(b)
        a=b;ai=bi
    return out

def mapping(rect):
    x,y,w,h=rect;s=min(32/163,w*.2/163,h*.45/163)
    return [x,x+162*s,x+w-161*s,x+w],[y,y+163*s,y+h-163*s,y+h]

def axis(value,source,target):
    i=0 if value<source[1] else 1 if value<source[2] else 2
    return target[i]+(value-source[i])*(target[i+1]-target[i])/(source[i+1]-source[i])

def main():
    if not MASTER.exists():
        assert UPLOAD.exists();MASTER.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(UPLOAD,MASTER)
    assert hashlib.sha256(MASTER.read_bytes()).hexdigest()==EXPECTED
    with Image.open(MASTER) as im:
        assert im.size==(2048,1152) and im.mode=='RGBA';alpha=np.asarray(im)[:,:,3]
    connected,n=label(alpha>32);counts=np.bincount(connected.ravel());counts[0]=0;core=connected==counts.argmax()
    filled=np.zeros_like(core)
    for y in np.flatnonzero(core.any(axis=1)):
        xs=np.flatnonzero(core[y]);filled[y,xs[0]:xs[-1]+1]=True
    seal=binary_erosion(filled,structure=np.ones((7,7),dtype=bool))
    rows=[]
    for y in np.flatnonzero(seal.any(axis=1)):
        xs=np.flatnonzero(seal[y]);rows.append([int(y),int(xs[0]),int(xs[-1])])
    contour=reduce_collinear([[l,y] for y,l,r in rows]+[[r,y] for y,l,r in rows[::-1]])
    quads=[]
    for row in range(3):
        for col in range(3):
            p=contour
            for dim,edge,lower in [(0,X[col],True),(0,X[col+1],False),(1,Y[row],True),(1,Y[row+1],False)]:p=clip(p,dim,edge,lower)
            if len(p)>2:quads+=mesh([p])
    layout=json.loads((ROOT/'authoring/approved-inventory-layout-r79.json').read_text())
    inventory=json.loads((ROOT/'authoring/concept-inventory-r62.json').read_text())
    target=layout['rects']['outerFrame'];tx,ty=mapping(target)
    inventory_contour=[[round(axis(x,X,tx),6),round(axis(y,Y,ty),6)] for x,y in contour]
    opening=inventory['worldOpening'];inventory_quads=mesh([inventory_contour],[opening])
    slices={
        'T':[192,79,1664,163],'B':[192,906,1664,163],
        'L':[30,242,162,664],'R':[1856,242,161,664],
        'TL':[30,79,162,163],'TR':[1856,79,161,163],
        'BL':[30,906,162,163],'BR':[1856,906,161,163]}
    boundary=seal&~binary_erosion(seal,structure=np.ones((3,3),dtype=bool))
    data={'asset':'r79/approved-outer-frame.png','sourceSize':[2048,1152],'sha256':EXPECTED,
          'sourcePixelsUnmodified':True,'bounds':[30,79,1987,990],
          'sourcePartitionX':X,'sourcePartitionY':Y,'corner':32,'cornerSource':163,
          'slices':slices,'sealContour':contour,'sealQuads':quads,
          'sealInsetSourcePixels':3,'sealMethod':'Largest alpha>32 connected frame, row-filled outer silhouette, square3px erosion. No raster edits.',
          'sealValidation':{'outsideFilledOuterContour':int((seal&~filled).sum()),'boundaryAlphaMinimum':int(alpha[boundary].min()),'boundaryPixels':int(boundary.sum())},
          'inventoryGround':{'target':target,'keep':[inventory_contour],'holes':[opening],'quads':inventory_quads}}
    data.update(runtimeFile=data['asset'],physicalSize=data['sourceSize'],sourceRectangles=list(slices.values()),groundContour=contour,sourceCuts={'x':X,'y':Y})
    data['railRepeats']={'periodSourcePixels':154,'periodsPerBlock':4,'T':[865,79,616,163],'B':[945,906,616,163],'L':slices['L'],'R':slices['R'],'preserveSourceEndTransitions':True,'cropLastRepeat':False,'horizontalFit':'Nearest whole154pxperiod count; distribute residual over repeats only; never endmidloop.','verticalFit':'Uniform scale; crop final straight vertical strip.','maximumPieces':256}
    (ROOT/'authoring/outer-frame-r79.json').write_text(json.dumps(data,indent=2)+'\n')
    shared_path=ROOT/'authoring/shared-frame-r79.json';shared=json.loads(shared_path.read_text());outer=shared['styles']['Outer']
    outer.update(runtimeFile=data['asset'],physicalSize=data['sourceSize'],logicalSourceSize=data['sourceSize'],sha256=EXPECTED,sourceRectangles=list(slices.values()),cornerUnits=32)
    shared_path.write_text(json.dumps(shared,indent=2)+'\n')
    lines=['#pragma once','#include "ui/OuroborosLayout.h"','#include "ui/Theme.h"','#include <array>','#include <algorithm>','#include <cmath>',
           '// Geometry generated from the exact approved2048x1152RGBA. No raster edits.',
           'namespace FUI::OuroborosOuterFrame79 {','using Rect=OuroborosLayout::Rect;',
           'struct Quad {float tl,tr,bl,br,top,bottom;};',
           'inline constexpr const char* Asset="r79/approved-outer-frame.png";',
           'inline constexpr float SourceWidth=2048.f,SourceHeight=1152.f,Corner=32.f;',
           'inline constexpr Rect Bounds{30.f,79.f,1987.f,990.f};',
           'inline constexpr std::array<float,4> PartitionX{30.f,192.f,1856.f,2017.f},PartitionY{79.f,242.f,906.f,1069.f};']
    lines.append('inline constexpr std::array<Rect,8> SourceSlices{{'+','.join('{'+','.join(f(v) for v in s)+'}' for s in slices.values())+'}};')
    for name,qs in [('GroundQuads',quads),('InventoryGround',inventory_quads)]:
        lines.append('inline constexpr std::array<Quad,'+str(len(qs))+'> '+name+'{{')
        lines.extend('    {'+','.join(f(v) for v in q)+'},' for q in qs);lines.append('}};')
    lines.append('''inline bool Valid(Rect r,float unit){return r.w>0&&r.h>0&&unit>0&&std::isfinite(r.x+r.y+r.w+r.h+unit);}
inline float CornerScale(Rect r,float unit){return (std::min)({32.f*unit/163.f,r.w*.2f/163.f,r.h*.45f/163.f});}
inline std::array<float,4> DestinationX(Rect r,float unit){float s=CornerScale(r,unit);return {r.x,r.x+162*s,r.Right()-161*s,r.Right()};}
inline std::array<float,4> DestinationY(Rect r,float unit){float s=CornerScale(r,unit);return {r.y,r.y+163*s,r.Bottom()-163*s,r.Bottom()};}
inline float MapAxis(float v,const std::array<float,4>& src,const std::array<float,4>& dst){int i=v<src[1]?0:v<src[2]?1:2;return dst[i]+(v-src[i])*(dst[i+1]-dst[i])/(src[i+1]-src[i]);}
inline ImVec2 Point(Rect r,float unit,float x,float y){return {MapAxis(x,PartitionX,DestinationX(r,unit)),MapAxis(y,PartitionY,DestinationY(r,unit))};}
template<class Emit> inline bool Pieces(Rect r,float unit,Emit emit){
 if(!Valid(r,unit))return false;const float scale=CornerScale(r,unit);
 const auto dx=DestinationX(r,unit),dy=DestinationY(r,unit);
 const float horizontal=dx[2]-dx[1],vertical=dy[2]-dy[1];
 if(2*std::ceil(horizontal/(616*scale))+2*std::ceil(vertical/(664*scale))+12>256)return false;
 for(int i=0;i<2;++i){
  const auto source=SourceSlices[i];const float repeatX=i==0?865.f:945.f;
  const float leading=repeatX-source.x,trailing=source.Right()-(repeatX+616.f);
  float x=dx[1],end=dx[2];const float y=i==0?dy[0]:dy[2];
  if(horizontal>(leading+trailing)*scale){
   emit(Rect{source.x,source.y,leading,source.h},Rect{x,y,leading*scale,source.h*scale});x+=leading*scale;
   emit(Rect{repeatX+616,source.y,trailing,source.h},Rect{end-trailing*scale,y,trailing*scale,source.h*scale});end-=trailing*scale;
  }
  const int periods=(std::max)(1,static_cast<int>(std::floor((end-x)/(154.f*scale)+.5f)));const float pitch=(end-x)/periods;
  for(int first=0;first<periods;first+=4){const int n=(std::min)(4,periods-first);emit(Rect{repeatX,source.y,154.f*n,source.h},Rect{x+first*pitch,y,pitch*n,source.h*scale});}
 }
 for(int i=2;i<4;++i){const auto source=SourceSlices[i];float y=dy[1];const float x=i==2?dx[0]:dx[2];
  for(int count=0;y<dy[2]-.0001f&&count<128;++count){const float height=(std::min)(source.h,(dy[2]-y)/scale);emit(Rect{source.x,source.y,source.w,height},Rect{x,y,source.w*scale,height*scale});y+=height*scale;}
 }
 for(std::size_t i=4;i<SourceSlices.size();++i){const auto source=SourceSlices[i];const auto a=Point(r,unit,source.x,source.y),b=Point(r,unit,source.Right(),source.Bottom());emit(source,Rect{a.x,a.y,b.x-a.x,b.y-a.y});}
 return true;
}
inline bool Paint(ImDrawList* draw,Rect r,float unit=1.f){
 if(!draw||!Valid(r,unit))return false;ImTextureID texture{};int w=0,h=0;
 if(!Theme::RasterAssetInfo(Asset,texture,w,h)||w!=2048||h!=1152)return false;
 return Pieces(r,unit,[&](Rect s,Rect d){draw->AddImage(texture,{d.x,d.y},{d.Right(),d.Bottom()},{s.x/SourceWidth,s.y/SourceHeight},{s.Right()/SourceWidth,s.Bottom()/SourceHeight});});
}
template<class UV> inline void Ground(ImDrawList* draw,Rect r,float unit,ImTextureID texture,UV uv){
 if(!draw||!Valid(r,unit))return;
 for(const auto& q:GroundQuads){const auto a=Point(r,unit,q.tl,q.top),b=Point(r,unit,q.tr,q.top),c=Point(r,unit,q.br,q.bottom),d=Point(r,unit,q.bl,q.bottom);draw->AddImageQuad(texture,a,b,c,d,uv(a),uv(b),uv(c),uv(d));}
}
}''')
    (ROOT/'native/GridInventory/src/ui/OuroborosOuterFrame79.h').write_text('\n'.join(lines)+'\n')
    js=ROOT/'PC-Preview/nordic-frame-r71.js';text=js.read_text();payload='const EXACT_OUTER79=/* EXACT_OUTER79_BEGIN */'+json.dumps(data,separators=(',',':'))+'/* EXACT_OUTER79_END */;'
    if '/* EXACT_OUTER79_BEGIN */' in text:text=re.sub(r'const EXACT_OUTER79=/\* EXACT_OUTER79_BEGIN \*/.*?/\* EXACT_OUTER79_END \*/;',lambda _:payload,text,count=1)
    else:text=text.replace("const NS='http://www.w3.org/2000/svg'",payload+"\nconst NS='http://www.w3.org/2000/svg'",1)
    js.write_text(text)
    copies=['runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r79/approved-outer-frame.png',
            'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r79/approved-outer-frame.png',
            'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/r79/approved-outer-frame.png',
            'PC-Preview/preview-assets/r79/approved-outer-frame.png']
    for name in copies:
        dest=ROOT/name;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(MASTER,dest)
        assert hashlib.sha256(dest.read_bytes()).hexdigest()==EXPECTED
    print(json.dumps({'asset':data['asset'],'sha256':EXPECTED,'contourPoints':len(contour),'groundQuads':len(quads),'inventoryGroundQuads':len(inventory_quads),'sealValidation':data['sealValidation']}))

if __name__=='__main__':main()
