"""Execute the shipping AS2 map adapter and native aperture/input decisions.

This is a source fixture, not Skyrim or Scaleform runtime validation.
"""
from pathlib import Path
import json,subprocess,tempfile
ROOT=Path(__file__).resolve().parents[1]
cpp=r'''
#include "ui/OuroborosMapContainment79.h"
#include <cassert>
#include <iostream>
#include <iomanip>
int main(){namespace M=FUI::OuroborosMapContainment79;
 M::ButtonGate gate;
 for(unsigned key=0;key<9;++key){
  assert(gate.Filter(key,true,false,true,true));
  assert(gate.Filter(key,false,false,false,true));
  assert(gate.Filter(key,false,true,false,true));
  assert(!gate.Filter(key,false,true,false,true));
  assert(!gate.Filter(key,true,false,false,true));
  assert(!gate.Filter(key,false,false,true,true));
  assert(!gate.Filter(key,false,true,true,true));
  assert(!gate.Filter(key,true,false,true,false));
  assert(!gate.Filter(key,false,true,true,false));
 }
 for(auto v:{FUI::OuroborosLayout::Point{640,480},{1280,720},{1920,1080},{2560,1440},{3440,1440},{3840,2160},{1280,1024}}){
  auto a=M::Aperture(v.x,v.y);assert(a.x>0&&a.y>0&&a.Right()<v.x&&a.Bottom()<v.y);
  assert(M::Contains(a,a.x,a.y));assert(!M::Contains(a,a.Right(),a.Bottom()));
  std::cout<<std::setprecision(12)<<a.x<<' '<<a.y<<' '<<a.w<<' '<<a.h<<'\n';
 }
}
'''
js=r'''
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.argv[2],world=fs.readFileSync(root+'/authoring/theme/OuroborosConceptWorld62.as','utf8'),shared=fs.readFileSync(root+'/authoring/theme/OuroborosSharedMenuLayout79.as','utf8');
const untype=s=>s.replace(/:(?:Array|Number|String|MovieClip|Void|Boolean|Object|TextField|TextFormat)\b/g,'');
function method(s,name){const start=s.indexOf('function '+name+'(');assert(start>=0);let end=s.indexOf('{',start)+1,depth=1;for(;depth;end++){if(s[end]==='{')depth++;if(s[end]==='}')depth--;}return untype(s.slice(start,end));}
const c={Math};vm.createContext(c);vm.runInContext(untype(shared.replace(/class OuroborosSharedMenuLayout79\s*\{/,'').replace(/}\s*$/,'').replace(/static var /g,'var ').replace(/static function /g,'function ')),c);c.OuroborosSharedMenuLayout79={fit:c.fit,Content:c.Content};
class Clip{constructor(){this._x=0;this._y=0;this._xscale=this._yscale=100;this._visible=true;this._alpha=100;this.quads=[];this.clears=0;}getNextHighestDepth(){return 20;}createEmptyMovieClip(){return new Clip();}globalToLocal(){}localToGlobal(){}clear(){this.clears++;this.quads=[];}beginFill(color,alpha){assert.equal(alpha,100);this.points=[];}moveTo(x,y){this.points.push([x,y]);}lineTo(x,y){this.points.push([x,y]);}endFill(){this.quads.push(this.points);}getBounds(){return{xMin:0,yMin:0,xMax:1280,yMax:42};}}
c.OuroborosConceptArt62={passive(){}};c.clip=n=>n instanceof Clip;c.owner={kind:'mapmenu'};
for(const name of ['mapAperture79','mapFill79','map'])vm.runInContext(method(world,name),c);
let records=[];
for(const [w,h]of [[640,480],[1280,720],[1920,1080],[2560,1440],[3440,1440],[3840,2160],[1280,1024]]){
 const sw=720*w/h,left=(1280-sw)/2;c.Stage={visibleRect:{left,top:0,right:left+sw,bottom:720}};
 c.host=new Clip();c.mapMatte79=undefined;const bar=c.host.bottomBar=new Clip();bar._parent=c.host;let click=()=>{},cleared=0;
 bar.onRelease=click;bar.buttonPanel={callback:click};const markers={x:192,y:430},camera={x:10,y:20,zoom:2};
 const api={ClickSelectedMarker:click,SetSelectedMarker:id=>{assert.equal(id,-1);cleared++;},markers,camera};c.mapController=()=>api;
 const a=c.mapAperture79();c.host._xmouse=a.x+a.w/2;c.host._ymouse=a.y+a.h/2;c.map();
 assert(c.host.__OuroborosMapContained79);assert.equal(cleared,0);assert.equal(c.mapMatte79.quads.length,4);
 let coverArea=0;for(const q of c.mapMatte79.quads){const x=q[0][0],y=q[0][1],r=q[2][0],b=q[2][1];coverArea+=(r-x)*(b-y);assert(r<=a.x+1e-6||x>=a.x+a.w-1e-6||b<=a.y+1e-6||y>=a.y+a.h-1e-6);}
 assert(Math.abs(coverArea+a.w*a.h-sw*720)<1e-6,'matte exactly covers the complement');
 assert(bar._x>=a.x-1e-6&&bar._x+1280*bar._xscale/100<=a.x+a.w+1e-6);
 assert(bar._y>=a.y&&bar._y+42*bar._yscale/100<=a.y+a.h+1e-6);assert.equal(bar._xscale,bar._yscale);
 assert.equal(bar.onRelease,click);assert.equal(bar.buttonPanel.callback,click);assert.equal(api.ClickSelectedMarker,click);
 assert.deepEqual(markers,{x:192,y:430});assert.deepEqual(camera,{x:10,y:20,zoom:2});
 c.map();assert.equal(c.mapMatte79.clears,1,'geometry is cached between frames');
 c.host._xmouse=left;c.host._ymouse=0;c.map();assert.equal(cleared,1,'hidden hover cannot retain a travel selection');
 records.push({viewport:[w,h],pixelAperture:[(a.x-left)*h/720,a.y*h/720,a.w*h/720,a.h*h/720],matteRectangles:4,originalCallbacks:true});
}
const active=method(world,'map');assert(!active.includes('attach(')&&!active.includes('referenceMaterial(')&&!active.includes('mapCaption('));
c.mapController=()=>undefined;c.map();assert.equal(c.host.__OuroborosMapContained79,false,'unknown map must not enable input exclusion');
process.stdout.write(JSON.stringify(records));
'''
with tempfile.TemporaryDirectory(prefix='ouroboros-map-') as d:
 p=Path(d);(p/'map.cpp').write_text(cpp);(p/'map.cjs').write_text(js)
 subprocess.run(['g++','-std=c++23','-O2','-Wall','-Wextra','-I'+str(ROOT/'native/GridInventory/src'),str(p/'map.cpp'),'-o',str(p/'map')],check=True)
 native=[list(map(float,line.split()))for line in subprocess.check_output([str(p/'map')],text=True).splitlines()]
 records=json.loads(subprocess.check_output(['node',str(p/'map.cjs'),str(ROOT)],text=True))
for n,r in zip(native,records):assert max(abs(x-y)for x,y in zip(n,r['pixelAperture']))<.003,(n,r)
preview=(ROOT/'PC-Preview/concept-world-r62.js').read_text()
preview_map=preview[preview.index('function map(){'):preview.index('function update(){',preview.index('function map(){'))]
assert 'live vanilla map' in preview_map and 'map-world-r62' not in preview_map and 'map62-travel' not in preview_map
controller=(ROOT/'native/GridInventory/src/ui/OuroborosMenuController.cpp').read_text()
assert 'mapContainedReady79.load() && Snapshot().map' in controller
assert 'mapButtonGate.Filter(' in controller and 'action == ButtonAction::kPass && !mapExterior' in controller
report={'passed':True,'cases':records,'buttonSequenceAssertions':81,'nativeStageParityPixels':.003,'vanillaMapOwner':True,'terrainCameraMarkerTransformsChanged':False,'conceptMapArtUsed':False,'mapPresentation':'Original native map revealed through the common frame; opaque exterior; original footer fitted inside','validationLimit':'C++/AS2 source fixtures only. Local/world map, search, mouse/gamepad, travel confirmation and live compositor ordering require Skyrim testing.'}
out=ROOT/'docs/qa-r79-seamless/vanilla-map.json';out.write_text(json.dumps(report,indent=2)+'\n')
print('PASS: 7 actual-stage/native aperture pairs, four opaque exterior regions, original footer/callbacks and 81 complete input-pair checks.')
