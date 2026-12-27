"""Build precomputed diffuse light and coupled native frame receivers.

Only ambient decorative clips change. Input, title sequencing and fog morph
remain in their existing owners. Masks use the original frame pixels.
"""
from pathlib import Path
import argparse,struct,json,hashlib,base64
import numpy as np
from PIL import Image
from swf import Movie,tag,tags,matrix
import build_movies
from build_movies import Art
from build_theme import movie,named
from build_fix51 import compile_movie
from main_buttons_r14 import set_property,metadata as buttons,WIDTH,HEIGHT
ROOT=Path(__file__).resolve().parents[1]
INK=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
GEN=ROOT/'authoring/generated/light-r39'
ED={'Crimson':('runtime/15-Ouroboros-Menu-Theme',0xF53A4C),'Silver':('installer/options/material-crimson-silver',0xDCE4EB),'Ultra_Silver':('installer/options/material-ultra-silver',0xCDE7F9)}
PREFIX=b'<OuroborosFrameLight39>'

def envelope():
 x=(np.arange(512)+.5)[None,:];y=(np.arange(288)+.5)[:,None]
 a=np.maximum(0,1-np.sqrt((x-120)**2+(y-70)**2)/235)*.66;b=np.maximum(0,1-np.sqrt((x-435)**2+(y-245)**2)/190)*.55
 return 1-(1-.16)*(1-a)*(1-b)

def diffuse(mtasc,std):
 im=Image.open(INK/'caustics-r39/leather-response.png');w,h=im.size;s=max(512/w,288/h);cw,ch=512/s,288/s
 response=np.asarray(im.crop(((w-cw)/2,(h-ch)/2,(w+cw)/2,(h+ch)/2)).resize((512,288),Image.Resampling.BILINEAR))[:,:,3]/255
 dest=ROOT/'authoring/generated/diffuse-r39';dest.mkdir(exist_ok=True)
 for i in range(96):
  a=np.array(Image.open(ROOT/f'authoring/generated/caustics-r39/{i:03d}.png'));a[:,:,3]=np.clip(a[:,:,3]*response*envelope()*2,0,255).astype(np.uint8)
  tmp=dest/f'{i:03d}.tmp';Image.fromarray(a).save(tmp,format='PNG');tmp.replace(dest/f'{i:03d}.png')
 build_movies.ART=dest;a=Art();pics=[a.picture((0,1280,0,720),f'{i:03d}.png') for i in range(96)];cid=a.id();timeline=b''
 for i,pic in enumerate(pics):timeline+=tag(26,bytes([6 if i==0 else 7])+struct.pack('<HH',1,pic)+matrix())+tag(1)
 a.defs.append(tag(39,struct.pack('<HH',cid,96)+timeline+tag(0)));path=GEN/'diffuse.swf';movie(a,1280,720,[named(cid,1,'LayerA'),named(cid,2,'LayerB')]).write(path);compile_movie(mtasc,std,path,'OuroborosCausticsMovie37.as');return Movie.read(path)

def specular(kind,mtasc,std,paper=None):
 path=GEN/(kind+'.png');im=Image.open(path);w,h=im.size;alpha=np.asarray(im)[:,:,3]
 build_movies.ART=GEN;a=Art();placements=[];n=0
 # Small facets follow the receiver field, rather than an independent sparkle.
 step=20 if kind in ('button','level','location','tip') else 32
 for y in range(0,h,step):
  for x in range(0,w,step):
   span=step
   if paper is not None:
    block=step*3;ox=x//block*block;oy=y//block*block
    if paper[oy:min(h,oy+block),ox:min(w,ox+block)].all():
     if (x,y)!=(ox,oy):continue
     span=block
   r,b=min(w,x+span),min(h,y+span)
   if alpha[y:b,x:r].max()<8:continue
   shape=a.picture((0,r-x,0,b-y),kind+'.png',(x,r,y,b));cid=a.id();a.defs.append(a.sprite(cid,[shape]));placements.append(named(cid,n+1,'Tile'+str(n),x,y));n+=1
 target=GEN/(kind+'.swf');movie(a,w,h,placements).write(target);compile_movie(mtasc,std,target,'OuroborosFrameLight39.as');return target,n

def action(mtasc,std,kind,w,h,x=0,y=0):
 nw,nh=Image.open(GEN/(kind+'.png')).size;name='AttachLight39_'+kind
 code=f'''class {name} {{ static function main(mc:MovieClip):Void {{
var layer:MovieClip=mc.createEmptyMovieClip("__WaterMetal39",901);
layer._x={x};layer._y={y};layer._xscale={w/nw*100};layer._yscale={h/nh*100};
layer.enabled=false;layer.tabEnabled=false;layer.hitTestDisable=true;
layer.loadMovie("Ouroboros/light_{kind}_r39.swf");
}} }}\n'''
 source=ROOT/'authoring/theme'/(name+'.as');source.write_text(code);out=GEN/(name+'.swf');compile_movie(mtasc,std,out,source.name,True);return b''.join(tag(c,d) for c,d in Movie.read(out).tags if c in (12,59))

def attach(path,replacements):
 m=Movie.read(path);originals={}
 # Rerunning the builder replaces only this revision's added loader actions.
 for c,d in m.tags:
  if c==77 and d.startswith(PREFIX):originals=json.loads(d[len(PREFIX):].rstrip(b'\0'))
 m.tags=[(c,base64.b64decode(originals[str(int.from_bytes(d[:2],'little'))]) if c==39 and str(int.from_bytes(d[:2],'little')) in originals else d) for c,d in m.tags if not(c==77 and d.startswith(PREFIX))]
 saved={};result=[]
 for c,d in m.tags:
  cid=int.from_bytes(d[:2],'little') if c==39 else -1
  if cid in replacements:
   saved[str(cid)]=base64.b64encode(d).decode();content=list(tags(d[4:]));idx=next(i for i,(k,v) in enumerate(content) if k==1)
   d=d[:4]+b''.join(tag(k,v) for k,v in content[:idx])+replacements[cid]+b''.join(tag(k,v) for k,v in content[idx:])
  result.append((c,d))
 assert len(saved)==len(replacements),(path,saved.keys(),replacements.keys())
 m.tags=[(77,PREFIX+json.dumps(saved).encode()+b'\0')]+result;m.write(path)

def build(mtasc,std):
 GEN.mkdir(parents=True,exist_ok=True);base=diffuse(mtasc,std);
 def push(s):
  raw=b'\0'+s.encode()+b'\0';return b'\x96'+struct.pack('<H',len(raw))+raw
 fields=[]
 for i in range(96):
  data=Image.open(ROOT/f'authoring/generated/caustics-r39/{i:03d}.png').getchannel('A').resize((64,36),Image.Resampling.BOX).tobytes().hex()
  fields.append((12,push('this')+b'\x1c'+push('__LightFrame'+str(i))+push(data)+b'\x4f\0'))
 base.tags=fields+base.tags
 receivers={k:specular(k,mtasc,std) for k in ['main','intro','loading','level','location','tip','button']}
 loads={165:action(mtasc,std,'level',244,46,-122,-42),162:action(mtasc,std,'location',280,45,-340,55),1217:action(mtasc,std,'tip',443,190,-26,-36)}
 button=action(mtasc,std,'button',WIDTH,HEIGHT)
 report={}
 for edition,(where,colour) in ED.items():
  dest=ROOT/where/'Interface/Ouroboros'
  m=Movie(base.version,base.header,[(12,set_property('__OuroborosCausticColour37',colour)+b'\0')]+base.tags);m.write(dest/'water_caustics_r37.swf')
  for kind,(path,n) in receivers.items():(dest/f'light_{kind}_r39.swf').write_bytes(path.read_bytes())
  loading=ROOT/('runtime/30-Loading-Menu/Interface/loadingmenu.swf' if edition=='Crimson' else where+'/Interface/loadingmenu.swf');attach(loading,loads)
  main=ROOT/('runtime/20-Main-Menu/Interface/startmenu.swf' if edition=='Crimson' else where+'/Interface/startmenu.swf');meta=buttons(Movie.read(main));attach(main,{b['light_surfaces'][1]:button for b in meta['buttons']})
  report[edition]={'light_movie_bytes':(dest/'water_caustics_r37.swf').stat().st_size,'receivers':{k:n for k,(p,n) in receivers.items()},'shared_irradiance_clock':True,'text_and_input_changed':False,'skyrim_executed':False}
 (ROOT/'docs/qa-r39/native-build.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report),flush=True)
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
