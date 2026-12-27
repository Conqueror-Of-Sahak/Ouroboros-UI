"""Check exact supplied art, divider exclusion and actual native/preview UV parity."""
from pathlib import Path
import hashlib,json,subprocess,tempfile
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT=Path(__file__).resolve().parents[1]
D=json.loads((ROOT/'authoring/gem-tooltip-frames-r79.json').read_text())
fixtures=[[148,120,1],[360,540,1],[168,220,.5],[640,950,1],[112,66,.7]]
sourceChecks=[]
for name,frame in D['tiers'].items():
 for owner in frame['shippingOwners']:
  p=ROOT/owner;assert hashlib.sha256(p.read_bytes()).hexdigest()==frame['sha256']
 image=Image.open(ROOT/frame['shippingOwners'][0]);assert image.mode=='RGBA' and image.size==(1448,1086)
 a=np.asarray(image)[:,:,3];labels,n=ndimage.label(a>32);counts=np.bincount(labels.ravel());counts[0]=0;ids=np.argsort(counts)[-4:][::-1];core=labels==ids[0];div=np.isin(labels,ids[1:]);selected=np.zeros(a.shape,bool)
 for x,y,w,h in frame['cornerPieces']+frame['rails']+[v['source'] for v in frame['accents']]:
  assert x>=0 and y>=0 and x+w<=1448 and y+h<=1086
  selected[y:y+h,x:x+w]=True
 assert not (selected&div).any(),name+' retained a baked divider'
 x,y,w,h=frame['bounds'];l,t,r,b=frame['insets'];cornerMask=np.zeros(a.shape,bool)
 for cx,cy,cw,ch in [[x,y,l,t],[x+w-r,y,r,t],[x,y+h-b,l,b],[x+w-r,y+h-b,r,b]]:cornerMask[cy:cy+ch,cx:cx+cw]=True
 lost=int((core&cornerMask&~selected).sum());assert lost==0,(name,lost)
 assert frame['framePixelsRemoved']==0
 sourceChecks.append({'tier':name,'copies':len(frame['shippingOwners']),'sourceSize':[1448,1086],'sha256':frame['sha256'],'removedCornerCorePixels':lost,'retainedBakedDividerPixels':int((selected&div).sum())})
assert D['rarityMap']['exquisite']=='rare'
js=(ROOT/'PC-Preview/concept-tooltip-r63.js').read_text();helpers=js[js.index('const referenceUnit79='):js.index('function prepare(')]
assert "'fill-rule':'nonzero'" in helpers and 'const groundPath=spec.ground.map' in helpers
assert "ground.append(element('rect'" not in helpers, 'fractional SVG backing rects expose antialias seams'
node="const vm=require('node:vm');const c={D:"+json.dumps(D)+"};vm.createContext(c);vm.runInContext("+json.dumps(helpers)+",c);const f="+json.dumps(fixtures)+";let out=[];for(let tier=0;tier<5;tier++){const name=['common','uncommon','rare','exquisite','gold'][tier],spec=c.D.tiers[c.D.rarityMap[name]];for(const [w,h,u]of f){const layout=c.framePieces79(spec,w,h,u);out.push({tier,w,h,u,pieces:layout.pieces.map(p=>[...p.source,...p.target]),divider:c.dividerPieces79(spec,w-32,10*u).map(p=>[...p.source,...p.target])});}}process.stdout.write(JSON.stringify(out));"
preview=json.loads(subprocess.check_output(['node','-e',node],text=True))
with tempfile.TemporaryDirectory(prefix='ouroboros-gem-art-') as tmp:
 tmp=Path(tmp);(tmp/'ui').mkdir();fixture=(ROOT/'tests/fixtures/sculpted-imgui/imgui.h').read_text().replace(' void AddLine(', ' void AddRectFilled(ImVec2,ImVec2,ImU32,float=0,int=0){}\n void AddLine(')
 (tmp/'imgui.h').write_text(fixture);(tmp/'ui/Theme.h').write_text('#pragma once\n#include "imgui.h"\nnamespace FUI::Theme {inline bool RasterAssetInfo(const char*,ImTextureID&,int&,int&){return false;}}\n')
 cpp='''#include "ui/OuroborosGemTooltipFrames79.h"
#include <iostream>
#include <iomanip>
int main(){namespace G=FUI::OuroborosGemTooltipFrames79;std::cout<<std::setprecision(9)<<"[";bool first=true;float fixtures[][3]={FIXTURES};for(unsigned tier=0;tier<5;++tier)for(auto& q:fixtures){if(!first)std::cout<<",";first=false;std::cout<<"{\\"tier\\":"<<tier<<",\\"w\\":"<<q[0]<<",\\"h\\":"<<q[1]<<",\\"u\\":"<<q[2]<<",\\"pieces\\":[";bool part=true;const auto emit=[&](G::Rect s,G::Rect d){if(!part)std::cout<<",";part=false;std::cout<<"["<<s.x<<","<<s.y<<","<<s.w<<","<<s.h<<","<<d.x<<","<<d.y<<","<<d.w<<","<<d.h<<"]";};G::Pieces(G::For(tier),{0,0,q[0],q[1]},q[2],emit);std::cout<<"],\\"divider\\":[";part=true;G::DividerPieces(G::For(tier),{0,0,q[0]-32,10*q[2]},emit);std::cout<<"]}";}std::cout<<"]";}
'''.replace('FIXTURES',','.join('{'+','.join(str(v)+'f' if '.' in str(v) else str(v)+'.f' for v in f)+'}' for f in fixtures))
 (tmp/'test.cpp').write_text(cpp);subprocess.run(['g++','-std=c++23','-O2','-Wall','-Werror=return-type','-I'+str(tmp),'-I'+str(ROOT/'native/GridInventory/src'),str(tmp/'test.cpp'),'-o',str(tmp/'test')],check=True,capture_output=True)
 native=json.loads(subprocess.check_output([str(tmp/'test')],text=True))
maxError=0;maxDestinationError=0;pieces=0;maxPieces=0;maxRatioError=0
for p,n in zip(preview,native):
 assert len(p['pieces'])==len(n['pieces']) and len(p['divider'])==len(n['divider'])==5
 assert len(p['pieces'])<=256
 maxPieces=max(maxPieces,len(p['pieces']))
 for kind in ['pieces','divider']:
  for x,y in zip(p[kind],n[kind]):
   assert len(x)==len(y)==8 and np.isfinite(x).all() and np.isfinite(y).all()
   err=float(np.max(np.abs(np.asarray(x)-y)));maxError=max(maxError,err);maxDestinationError=max(maxDestinationError,float(np.max(np.abs(np.asarray(x[4:])-y[4:]))));assert err<.01 and float(np.max(np.abs(np.asarray(x[4:])-y[4:])))<.001,(p['tier'],kind,err,x,y)
   sx,sy,sw,sh,dx,dy,dw,dh=x;assert sw>0 and sh>0 and sx>=0 and sy>=0 and sx+sw<=1448+.001 and sy+sh<=1086+.001
   assert dx>=-.001 and dy>=-.001 and dx+dw<=p['w']+.001 and dy+dh<=p['h']+.001
   if kind=='pieces':
    aspect=abs((dw/sw)/(dh/sh)-1);maxRatioError=max(maxRatioError,aspect);assert aspect<.00001,(p['tier'],aspect,x)
   pieces+=1
report={'status':'pass','sourceChecks':sourceChecks,'fixtures':len(native),'nativePreviewUVPiecesCompared':pieces,'maximumFramePieces':maxPieces,'maximumSourceCoordinateDifferencePixels':maxError,'maximumDestinationCoordinateDifferencePixels':maxDestinationError,'maximumFrameAspectRatioError':maxRatioError,'singleTitleDividerPieces':5,'singleUnionBackingFill':True,'newArtworkGenerated':False,'originalPNGsUnmodified':True,'limitations':'Geometry/byte identity tests; not an in-game GPU capture.'}
out=ROOT/'docs/qa-r79-gem-tooltip/art-geometry.json';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
