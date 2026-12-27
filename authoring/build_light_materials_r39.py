"""Derive light-response masks from unchanged leather and metal artwork.

Masks contain no text, invented frame art, or new background exposure.
Bright relief receives a stronger specular response than dark recesses.
"""
from pathlib import Path
import json
import numpy as np
from PIL import Image
from build_reference_r37 import frame
from main_buttons_r14 import pieces,WIDTH,HEIGHT
ROOT=Path(__file__).resolve().parents[1]
INK=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
DEST=INK/'caustics-r39';GEN=ROOT/'authoring/generated/light-r39'

def save(im,path):
 path.parent.mkdir(parents=True,exist_ok=True);tmp=path.with_suffix('.tmp');im.save(tmp,format='PNG',optimize=True);tmp.replace(path)

def relief(im):
 a=np.asarray(im.convert('RGBA')).astype(float);lum=a[:,:,:3]@np.array([.2126,.7152,.0722])
 response=np.clip((lum-22)/150,0,1)**1.35*a[:,:,3]/255
 rgba=np.full(a.shape,255,np.uint8);rgba[:,:,3]=np.rint(response*255).astype(np.uint8)
 return Image.fromarray(rgba)

def framed(kind,w,h,scale):
 out=Image.new('RGBA',(w,h))
 class Capture:
  def picture(self,box,name,src):
   x,r,y,b=box;l,rr,t,bb=src
   im=relief(Image.open(INK/name)).crop((round(l),round(min(t,bb)),round(rr),round(max(t,bb))))
   if bb<t:im=im.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
   size=(max(1,round(r)-round(x)),max(1,round(b)-round(y)))
   im=im.resize(size,Image.Resampling.LANCZOS);out.alpha_composite(im,(round(x),round(y)));return 1
 frame(Capture(),kind,w,h,scale);return out

def build():
 # Fine grain controls the diffuse response; never brighten the source image.
 im=Image.open(INK/'ouroboros_housing_surface_v035.png').convert('RGB').crop((100,100,1011,1316))
 a=np.asarray(im).astype(float);l=a@np.array([.2126,.7152,.0722]);v=np.clip(.28+.72*(l/85)**.70,.28,1)
 out=np.full((*v.shape,4),255,np.uint8);out[:,:,3]=(v*255).astype(np.uint8);save(Image.fromarray(out),DEST/'leather-response.png')
 # References stay intact. These masks sample only their border carvings.
 save(relief(Image.open(INK/'reference_loading_r37.png')),DEST/'loading-relief.png')
 for kind,name in [('main','ouroboros_hooked_backdrop_r25.png'),('intro','ouroboros_title_reference_r35.png')]:
  im=relief(Image.open(INK/name));a=np.array(im);a[80:-80,80:-80,3]=0
  # Border width follows the supplied frame; no title/brand pixels are retained.
  save(Image.fromarray(a),DEST/(kind+'-relief.png'))
  save(Image.fromarray(a).resize((1280,720),Image.Resampling.LANCZOS),GEN/(kind+'.png'))
 for name,kind,w,h,scale in [('loading','loading',1280,720,.72),('level','banner',244,46,.65),('location','banner',280,45,.65),('tip','tip',443,190,.75)]:save(framed(kind,w,h,scale),GEN/(name+'.png'))
 out=Image.new('RGBA',(800,200))
 for p in pieces():
  u,v,sw,sh=p['src'];x,y,w,h=p['dst'];im=relief(Image.open(INK/p['asset'])).crop((round(u),round(v),round(u+sw),round(v+sh)))
  xx,yy,rr,bb=round(x/WIDTH*800),round(y/HEIGHT*200),round((x+w)/WIDTH*800),round((y+h)/HEIGHT*200)
  out.alpha_composite(im.resize((max(1,rr-xx),max(1,bb-yy)),Image.Resampling.LANCZOS),(xx,yy))
 save(out,DEST/'button-relief.png');save(out.resize((572,143),Image.Resampling.LANCZOS),GEN/'button.png')
 print('R39 light-response masks generated from original artwork')
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
