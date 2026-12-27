// Exercise the shipped Canvas path commands: no renderer-only test substitute.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const web=require('./web-path.cjs'),source=fs.readFileSync(path.join(web,'liquid-view.js'),'utf8');
const core=require(path.join(web,'liquid-core.js'));
function body(name){const start=source.indexOf('function '+name+'('),end=source.indexOf('\nfunction ',start+1);assert(start>=0&&end>start);return source.slice(start,end);}
const surface=new core.Surface(17),scope={Math,core,surface,radians:a=>a*Math.PI/180};vm.createContext(scope);
vm.runInContext(body('point')+body('channel')+body('arcLiquid'),scope);
function recorder(){
 let current,first;const arcs=[];
 return {arcs,beginPath(){current=first=null;},moveTo(x,y){current=first=[x,y];},lineTo(x,y){assert([x,y].every(Number.isFinite));current=[x,y];},
  arc(x,y,r,a,b){const p=[x+r*Math.cos(a),y+r*Math.sin(a)];assert(Math.hypot(current[0]-p[0],current[1]-p[1])<1e-6,'arc would insert an unintended diagonal edge');arcs.push({x,y,r,a,b});current=[x+r*Math.cos(b),y+r*Math.sin(b)];},
  closePath(){assert(Math.hypot(current[0]-first[0],current[1]-first[1])<1e-6,'liquid contour must close at its real endpoint');}};
}
test('both Orb channels join their rounded terminals continuously, at full and partial values',()=>{
 for(const [r,w,start,end] of [[116,14,-133,133],[132,11,-121,121]]){
  let ctx=recorder();scope.channel(ctx,r,w,start,end);assert.equal(ctx.arcs.length,4);
  const cap=ctx.arcs[1],angle=end*Math.PI/180;
  assert(Math.abs(cap.x-(233+r*Math.cos(angle)))<1e-6);assert(Math.abs(cap.y-(150+r*Math.sin(angle)))<1e-6);assert.equal(cap.r,w/2);
  for(const value of [.001,.01,.25,.5,.999,1]){ctx=recorder();scope.arcLiquid(ctx,r,w,start,end,value);assert(ctx.arcs.length>=3);}
  for(let i=0;i<12;i++)surface.step(1/30,{x:.7,y:.3});
  for(const value of [.02,.4,.8])scope.arcLiquid(recorder(),r,w,start,end,value);
 }
});

test('Magicka and Stamina emissive passes are halved while their body stays opaque',()=>{
 const calls=[],ctx={globalAlpha:1,save(){},restore(){this.globalAlpha=1;},translate(){},rotate(){},drawImage(image){calls.push([image,this.globalAlpha]);}};
 Object.assign(scope,{ringBodies:[null,'blueBody','greenBody'],ringGlows:[null,'blueGlow','greenGlow'],flowTime:0});
 vm.runInContext(body('flowingArcTexture'),scope);
 for(const index of [1,2]){calls.length=0;scope.flowingArcTexture(ctx,index,{r:116,w:14});assert.deepEqual(calls,[[scope.ringBodies[index],1],[scope.ringGlows[index],.44],[scope.ringGlows[index],.125]]);}
});

test('straight Magicka and Stamina bars use the same half-strength glow without changing Health',()=>{
 const calls=[],ctx={globalAlpha:1,clearRect(){},drawImage(image){calls.push([image,this.globalAlpha]);}};
 Object.assign(scope,{flowSheets:[{ctx},{ctx},{ctx}],bodyImages:['health','magicka','stamina'],glowImages:[null,'magickaGlow','staminaGlow'],flowTime:0});
 vm.runInContext(body('currentOffset')+body('prepareCurrents'),scope);
 scope.prepareCurrents('bars',[{value:1},{value:1},{value:1}]);
 assert.deepEqual(calls,[['health',1],['magicka',1],['magickaGlow',.44],['magickaGlow',.125],['stamina',1],['staminaGlow',.44],['staminaGlow',.125]]);
});
