"""Execute shipping native/browser fits; static geometry proof, not a game capture."""
from pathlib import Path
import json,re,subprocess,tempfile,html
ROOT=Path(__file__).resolve().parents[1]
S=json.loads((ROOT/'authoring/shared-menu-layout-r79.json').read_text())
F=json.loads((ROOT/'authoring/inventory-fit-r79.json').read_text())
L=json.loads((ROOT/'authoring/approved-inventory-layout-r79.json').read_text())
V=[[640,480],[1280,720],[1920,1080],[2560,1440],[3440,1440],[3840,2160],[1280,1024]]
routes=list(S['sourceBounds'])
controls={
 'magic':{'schools':[81,146,322,645],'spell list':[414,106,572,688],'preview/info':[994,98,598,697],'footer':[102,839,1488,50]},
 'perks':{'carousel':[215,98,1242,98],'native graph':[136,214,1400,523],'native footer':[280,780,1115,105],'preview footer':[17,879,1638,49]},
 'map':{'preview map':[0,0,1672,941],'controls':[0,880,1672,49]},
 'journal':{'quest book':[255,140,1160,700],'quest sidebar':[291,266,495,510],'objectives':[874,488,483,284],'footer':[696,852,298,38]},
 'stats':{'sidebar':[166,199,288,606],'values':[538,163,934,556],'footer':[651,821,392,37]},
 'system':{'sidebar':[172,217,305,421],'save list':[542,207,903,507],'footer':[638,839,410,37]},
 'mcm':{'mod list':[177,230,282,570],'options':[548,202,857,447],'footer':[666,822,353,39]}}
cpp=r'''
#include "ui/OuroborosSharedMenuLayout79.h"
#include <iostream>
#include <iomanip>
using namespace FUI;int main(){for(auto v:{OuroborosLayout::Point{640,480},{1280,720},{1920,1080},{2560,1440},{3440,1440},{3840,2160},{1280,1024}})for(unsigned i=0;i<8;++i){
 const auto l=OuroborosSharedMenuLayout79::Fit(v.x,v.y,14,static_cast<OuroborosSharedMenuLayout79::Route>(i));
 std::cout<<std::setprecision(12)<<l.scale*OuroborosLayout::kConceptToReference<<' '<<l.offset.x<<' '<<l.offset.y;
 for(auto r:{l.outerFrame,l.navBackdrop})std::cout<<' '<<r.x<<' '<<r.y<<' '<<r.w<<' '<<r.h;
 for(auto r:l.tabs)std::cout<<' '<<r.x<<' '<<r.y<<' '<<r.w<<' '<<r.h;
 std::cout<<'\n';}}
'''
source=(ROOT/'PC-Preview/concept-art-r62.js').read_text()
def func(name):
 a=source.index('function '+name+'(');depth=0;b=source.index('){',a)+1
 for end in range(b,len(source)):
  depth+=(source[end]=='{')-(source[end]=='}')
  if not depth:return source[a:end+1]
js='const assert=require("node:assert/strict");const INVENTORY_FIT79='+json.dumps(F)+';const SHARED_MENU79='+json.dumps(S)+';\n'+'\n'.join(func(n)for n in ['box','fitInventory79','fitSharedContent79','applySharedContent79','placeScreen'])+r'''
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(const screenScale of [.5,1,1.7])for(const parentScale of [.6,1,1.4])for(const [route,unit,origin]of [['magic',1536/1672,[0,0]],['magic',1536/1672,[102,831]],['journal',1280/1672,[87,88]],['system',720/941,[0,0]]]){
 const screen={clientWidth:1280,clientHeight:720,getBoundingClientRect:()=>({left:100,top:40,width:1280*screenScale,height:720*screenScale})};
 const parent={clientWidth:1536,getBoundingClientRect:()=>({left:130,top:60,width:1536*parentScale})};
 const host={offsetParent:parent,dataset:{},style:{setProperty(k,v){this[k]=v;}}};global.document={getElementById:()=>screen};
 const fit=applySharedContent79(host,route,unit,origin),scale=Number(host.style.transform.match(/scale\((.*)\)/)[1]);
 close((parseFloat(host.style.left)*parentScale+130-100)/screenScale,fit.offset[0]+origin[0]*fit.scale);
 close((parseFloat(host.style.top)*parentScale+60-40)/screenScale,fit.offset[1]+origin[1]*fit.scale);
 close(scale*unit*parentScale/screenScale,fit.scale);
 placeScreen(host,SHARED_MENU79.outer,{inventory:true});const shell=fitInventory79(1280,720);
 close((parseFloat(host.style.left)*parentScale+130-100)/screenScale,shell.offset[0]+SHARED_MENU79.outer[0]*shell.scale);
 close(parseFloat(host.style.width)*parentScale/screenScale,SHARED_MENU79.outer[2]*shell.scale);
}
'''+'\nconsole.log(JSON.stringify('+json.dumps(V)+'.flatMap(v=>'+json.dumps(routes)+'.map(r=>fitSharedContent79(...v,r)))));'
with tempfile.TemporaryDirectory(prefix='ouroboros-shared-menu-')as tmp:
 p=Path(tmp);(p/'test.cpp').write_text(cpp);(p/'test.cjs').write_text(js)
 subprocess.run(['g++','-std=c++23','-O2','-I'+str(ROOT/'native/GridInventory/src'),str(p/'test.cpp'),'-o',str(p/'test')],check=True)
 native=[list(map(float,l.split()))for l in subprocess.check_output([str(p/'test')],text=True).splitlines()]
 preview=json.loads(subprocess.check_output(['node',str(p/'test.cjs')],text=True))
def mapped(r,f):return[f['offset'][0]+r[0]*f['scale'],f['offset'][1]+r[1]*f['scale'],r[2]*f['scale'],r[3]*f['scale']]
def inside(a,b,gap=0):return a[0]>=b[0]+gap-.002 and a[1]>=b[1]+gap-.002 and a[0]+a[2]<=b[0]+b[2]-gap+.002 and a[1]+a[3]<=b[1]+b[3]-gap+.002
records=[]
for vi,v in enumerate(V):
 base=native[vi*8][3:]
 for ri,route in enumerate(routes):
  n=native[vi*8+ri];f=preview[vi*8+ri];shell=preview[vi*8]
  for a,b in zip(n[:3],[f['scale'],*f['offset']]):assert abs(a-b)<.003,(v,route,a,b)
  assert n[3:]==base,(v,route,'frame/nav/tab geometry moved')
  body=mapped(S['sourceBounds'][route],f);outer=mapped(S['outer'],shell);content=mapped(S['content'],shell)
  assert inside(body,outer)
  if route!='inventory':assert inside(body,content)
  for name,r in controls.get(route,{}).items():assert inside(mapped(r,f),content),(v,route,name,mapped(r,f),content)
  records.append({'viewport':v,'route':route,'fit':f,'outer':outer,'body':body,'controls':{k:mapped(r,f)for k,r in controls.get(route,{}).items()}})
# Real wiring only for route owners; independent item/inspect modals retain old fit.
u=(ROOT/'native/GridInventory/src/ui/UIRoot.cpp').read_text()
assert u.count('OuroborosConceptWorld62::Fit(')==2
assert 'OuroborosSharedMenuLayout79::Route::Perks:OuroborosSharedMenuLayout79::Route::Magic' in u
assert 'if(tree){background->AddRectFilled({0,0},display' not in u
for file,call in [('PC-Preview/concept-world-r62.js',"applySharedContent79($('nativePage')"),('PC-Preview/concept-world-r62.js',"applySharedContent79(q('#scene-pause .pause-shell'),'journal'"),('PC-Preview/concept-system-r62.js','applySharedContent79(shell,mode,S)')]:assert call in (ROOT/file).read_text()
assert 'OuroborosMenuController::InTabHandoff()' in (ROOT/'native/GridInventory/src/ui/OuroborosMenuTabs.cpp').read_text()
assert L['storage']['access'][0]+L['storage']['access'][2]<L['grid']['rect'][0]
# A compact static contact sheet from actual native/preview mapping output.
svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1344" height="1784" viewBox="0 0 1344 1784">','<rect width="1344" height="1784" fill="#111719"/>','<style>text{font-family:Arial,sans-serif;fill:#e3e2dd} .note{font-size:15px}.title{font-size:22px}</style>','<text x="24" y="32" class="title">Shared shell — actual mapping geometry, static proof</text>','<text x="24" y="57" class="note">Same frame and all seven tab rectangles on every route. Blue = fitted body; green = live control bounds.</text>']
for ri,route in enumerate(routes):
 rec=records[16+ri];f=rec['fit'];shell=preview[16];x=24+(ri%2)*660;y=90+(ri//2)*414;scale=640/1920
 svg.append(f'<g transform="translate({x},{y})"><text x="0" y="20" class="title">{html.escape(route.upper())}</text><g transform="translate(0,34) scale({scale})">')
 svg.append('<rect width="1920" height="1080" fill="#1b2429"/>')
 def box(r,stroke,fill='none',width=3):return f'<rect x="{r[0]:.3f}" y="{r[1]:.3f}" width="{r[2]:.3f}" height="{r[3]:.3f}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>'
 svg.append(box(rec['outer'],'#d3d0c4'))
 svg.append(box(rec['body'],'#629cbb','#29445233'))
 for tab in L['nav']['tabs']:svg.append(box(mapped(tab['rect'],shell),'#d3d0c4'))
 tab=L['nav']['tabs'][min(ri,5)]['rect'];r=mapped(tab,shell);svg.append(f'<line x1="{r[0]+r[2]*.25}" x2="{r[0]+r[2]*.75}" y1="{r[1]+r[3]-3*shell["scale"]}" y2="{r[1]+r[3]-3*shell["scale"]}" stroke="#e4dcac" stroke-width="5"/>')
 for r in rec['controls'].values():svg.append(box(r,'#98c88c',width=2))
 svg.append('</g>')
 if route=='map':svg.append('<text x="0" y="410" class="note">Offline placeholder. Live native map uses the shared aperture.</text>')
 svg.append('</g>')
svg.append('<text x="24" y="1770" class="note">56 native/browser fits checked across seven viewports. No game, GPU or browser render claimed.</text></svg>')
d=ROOT/'docs/qa-r79-menu-fixes';d.mkdir(exist_ok=True,parents=True);(d/'shared-menu-geometry.svg').write_text('\n'.join(svg))
report={'passed':True,'cases':len(records),'viewports':V,'routes':routes,'stationaryTabs':True,'uniformContentFit':True,'records':records,'domTransformCases':36,'nativeMapException':'Native terrain/markers/picking keep engine coordinates. The AS2 aperture and input-pair gate are checked separately in docs/qa-r79-seamless/vanilla-map.json.','runtimeValidated':False}
(d/'shared-menu-layout.json').write_text(json.dumps(report,indent=2)+'\n')
print('56 shared native/preview route fits passed across7viewports; frame/tabs stationary, fitted controls clear rails, book has D-pad clearance. Static SVG emitted; native map containment verified separately.')
