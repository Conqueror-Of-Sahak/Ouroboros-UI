"""Compare shipping native and browser uniform fit, including attached tab placement."""
from pathlib import Path
import json,subprocess,tempfile,re,math
ROOT=Path(__file__).resolve().parents[1]
contract=json.loads((ROOT/'authoring/inventory-fit-r79.json').read_text())
layout=json.loads((ROOT/'authoring/approved-inventory-layout-r79.json').read_text())
assert contract['visibleBounds']==layout['rects']['allUI']
viewports=[[640,480],[1280,720],[1920,1080],[2560,1440],[3440,1440],[3840,2160],[1280,1024]]
cpp=r'''
#include "ui/OuroborosLayout.h"
#include <cassert>
#include <iomanip>
#include <iostream>
using namespace FUI;int main(){
 for(auto screen:{OuroborosLayout::Point{640,480},{1280,720},{1920,1080},{2560,1440},{3440,1440},{3840,2160},{1280,1024}}){
  const auto l=OuroborosLayout::FitInventory(screen.x,screen.y,OuroborosInventoryLayout79::Columns);
  const auto& b=OuroborosInventoryFit79::VisibleBounds;
  const auto visible=l.Map(OuroborosLayout::Concept({b[0],b[1],b[2],b[3]}));
  const auto inside=[&](auto r){assert(r.x>=screen.x*.01f-.002f&&r.y>=screen.y*.01f-.002f&&r.Right()<=screen.x*.99f+.002f&&r.Bottom()<=screen.y*.99f+.002f);};
  inside(visible);inside(l.outerFrame);inside(l.grid);inside(l.character);inside(l.characterArch);inside(l.stats);
  for(auto tab:l.tabs)inside(tab);for(auto key:l.navNeighbours)inside(key);
  for(auto socket:OuroborosInventoryLayout79::Sockets)inside(l.Map(OuroborosLayout::Approved(socket)));
  inside(l.Map(OuroborosLayout::Approved(OuroborosInventoryLayout79::TooltipBounds)));
  inside(l.Map(OuroborosLayout::Approved(OuroborosInventoryLayout79::MainPager)));
  inside(l.Map(OuroborosLayout::Approved(OuroborosInventoryLayout79::StoragePager)));
  assert(std::abs(l.grid.w/OuroborosInventoryLayout79::Columns-l.grid.h/OuroborosInventoryLayout79::VisibleRows)<.002f);
  const auto corner=l.Map({0,0,1,1});assert(std::abs(corner.w-corner.h)<.0001f);
  std::cout<<std::setprecision(10)<<l.scale*OuroborosLayout::kConceptToReference<<' '<<l.offset.x<<' '<<l.offset.y<<' '<<l.navBackdrop.x<<' '<<l.navBackdrop.y<<' '<<l.navBackdrop.w<<' '<<l.navBackdrop.h<<'\n';
 }
}
'''
source=(ROOT/'PC-Preview/concept-art-r62.js').read_text()
def func(name):
 start=source.index('function '+name+'(');m=re.search(r'\n\s*(?:async )?function ',source[start+1:]);return source[start:start+1+m.start() if m else len(source)].split('// Generated data is shared')[0]
js='const assert=require("node:assert/strict");\nconst INVENTORY_FIT79='+json.dumps(contract)+';\n'+ '\n'.join(func(n) for n in ['box','fitInventory79','applyInventoryFit79','placeScreen'])+'''
const viewports=VIEWPORTS,nav=NAV,output=[];
const style=()=>({setProperty(k,v){this[k]=String(v);}});
for(const [width,height]of viewports){
 const fit=fitInventory79(width,height),screen={clientWidth:width,clientHeight:height,getBoundingClientRect:()=>({left:100,top:30,width,height})},canvas={style:style()},owner={getBoundingClientRect:()=>({left:0,top:0})};
 global.document={getElementById:id=>id==='screen'?screen:id==='invCanvas'?canvas:null};
 applyInventoryFit79();
 assert.equal(parseFloat(canvas.style['--inventory-fit-left79']),fit.offset[0]);assert.equal(parseFloat(canvas.style['--inventory-fit-top79']),fit.offset[1]);
 assert(Math.abs(+canvas.style['--inventory-fit-scale79']*(1536/1672)-fit.scale)<1e-10);
 const host={offsetParent:owner,style:style()};placeScreen(host,nav,{inventory:true});
 const xywh=['left','top','width','height'].map(k=>parseFloat(host.style[k]));xywh[0]-=100;xywh[1]-=30;
 output.push([fit.scale,...fit.offset,...xywh]);
 const other={offsetParent:owner,style:style()};placeScreen(other,nav);
 const old=Math.min(width/1672,height/941);assert.equal(parseFloat(other.style.width),nav[2]*old);assert.equal(parseFloat(other.style.left),100+nav[0]*old);
}
console.log(JSON.stringify(output));
'''.replace('VIEWPORTS',json.dumps(viewports)).replace('NAV',json.dumps(layout['nav']['rect']))
with tempfile.TemporaryDirectory(prefix='ouroboros-visible-fit-') as tmp:
 d=Path(tmp);(d/'fit.cpp').write_text(cpp);(d/'fit.cjs').write_text(js)
 subprocess.run(['g++','-std=c++23','-O2','-I'+str(ROOT/'native/GridInventory/src'),str(d/'fit.cpp'),'-o',str(d/'fit')],check=True)
 native=[list(map(float,line.split())) for line in subprocess.check_output([str(d/'fit')],text=True).splitlines()]
 preview=json.loads(subprocess.check_output(['node',str(d/'fit.cjs')],text=True))
 for viewport,a,b in zip(viewports,native,preview):
  for actual,expected in zip(a,b):assert abs(actual-expected)<.002,(viewport,actual,expected)
# Ensure the published copies do not quietly diverge from the source contract.
embedded=json.loads(source.split('/* INVENTORY_FIT79_BEGIN */')[1].split('/* INVENTORY_FIT79_END */')[0]);assert embedded==contract
css=(ROOT/'PC-Preview/concept-inventory-r62.css').read_text()
for k in ['left','top','scale']:assert 'var(--inventory-fit-'+k+'79,' in css
assert 'scaleX(' not in css
inventory=(ROOT/'PC-Preview/concept-inventory-r62.js').read_text()
assert 'A.applyInventoryFit79();' in inventory
assert "A.placeScreen(host,layout.rect,{inventory:true})" in inventory
output={'passed':True,'viewports':viewports,'nativeAndPreviewFits':preview,'uniformScale':True,'gutterFraction':.01,'coverageAt1920':layout['rects']['outerFrame'][2]*preview[2][0]/1920,'scope':'Compiled native fit matches executed shipping preview fit, CSS variables, inventory nav placement, legacy independent surface placement, square cells, model/tooltip/slot bounds and 1% viewport gutters. No browser/game render.'}
p=ROOT/'docs/qa-r79-menu-fixes/inventory-visible-fit.json';p.parent.mkdir(exist_ok=True,parents=True);p.write_text(json.dumps(output,indent=2)+'\n')
print('7 viewport fits passed: native/preview parity, 1% gutters, square cells, all inventory hit/art bounds, attached tabs and legacy independent surface placement;16:9 outer width~96%.')
