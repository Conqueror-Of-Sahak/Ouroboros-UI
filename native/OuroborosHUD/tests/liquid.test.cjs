const test=require('node:test'),assert=require('node:assert/strict'),path=require('path');
const web=require('./web-path.cjs'),core=require(path.join(web,'liquid-core.js'));
test('camera impulse propagates a bounded wave and conserves its mean surface area',()=>{
 const s=new core.Surface(17);let peak=0;
 for(let i=0;i<1200;i++){
  s.step(i%3===0?.016:.033,{x:Math.sin(i*.2),y:Math.cos(i*.17)});
  peak=Math.max(peak,...s.h.map(Math.abs));
  assert(Math.abs(s.h.reduce((a,b)=>a+b,0))<1e-9);
  assert([...s.h,...s.v].every(Number.isFinite));
 }
 assert(peak>.01&&peak<=1.000001);
});
test('motion settles when the camera stops and pathological frames remain finite',()=>{
 const s=new core.Surface(17);for(let i=0;i<20;i++)s.step(1/30,{x:1,y:.5});
 const active=s.energy();assert(active>.01);
 for(let i=0;i<600;i++)s.step(1/30,{x:0,y:0});
 assert(s.energy()<active*.000001);
 for(const dt of [NaN,Infinity,-5,10000])s.step(dt,{x:NaN,y:Infinity});
 assert([...s.h,...s.v].every(Number.isFinite));s.reset();assert.equal(s.energy(),0);
});
test('both orbital resources remain attached to their lower terminals while draining',()=>{
 for(const [start,end] of [[-133,133],[-121,121]]){
  let previous=start;
  for(const value of [1,.75,.5,.25,.01,0]){const r=core.arcRange(start,end,value);assert.equal(r[1],end);assert(r[0]>=previous);previous=r[0];}
  assert.deepEqual(core.arcRange(start,end,0),[end,end]);
 }
});
test('physics consumes camera telemetry, stops when hidden or paused, and adds one timer only',()=>{
 const h=require('./harness.cjs')(web),p={session:42,surface:'gameplay',visibility:{resources:true,compass:true,ammo:false},resources:[{value:.6},{value:.5},{value:.4}],liquidMotion:{x:1,y:.4}};
 assert.equal(h.ctx.ouroborosUpdate(p),true);assert.equal(h.pending(),2);
 for(let i=0;i<8;i++){h.ctx.ouroborosUpdate(p);h.advance(33);}
 assert(h.ctx.OuroborosLiquidView.getState().energy>.001);
 assert(h.ids.get('health-liquid-window').d.includes(' L'));
 assert(!h.ids.get('magicka-mask-path').d.includes('NaN'));
 p.paused=true;h.ctx.ouroborosUpdate(p);assert.equal(h.ctx.OuroborosLiquidView.getState().active,false);
 p.paused=false;h.ctx.ouroborosUpdate(p);h.ctx.ouroborosHide();assert.equal(h.pending(),0);
});

test('orb liquid conserves volume under waves at low, middle and full resource levels',()=>{
 const s=new core.Surface(17);
 for(let frame=0;frame<80;frame++){
  s.step(1/30,{x:Math.sin(frame*.12),y:Math.cos(frame*.09)});
  for(const value of [0,.001,.03,.25,.59,.9,.999,1]){
   const shape=core.circleSurface(value,s,98);
   assert(Math.abs(shape.area/shape.capacity-value)<.000001);
   assert(shape.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
  }
 }
});
test('straight and curved tube menisci have zero weighted displacement',()=>{
 const s=new core.Surface(17);for(let i=0;i<20;i++)s.step(1/30,{x:1,y:.5});
 for(const [radius,width] of [[0,0],[116,14],[132,11]]){
  const offsets=core.meniscus(s,17,2.2,radius,width);let sum=0;
  offsets.forEach((v,i)=>sum+=v*(i===0||i===16?.5:1)*(radius?radius+width*(i/16-.5):1));
  assert(Math.abs(sum)<1e-9);
 }
});
test('a short camera impulse leaves a smooth rolling wave that coasts and reverses',()=>{
 const s=new core.Surface(17);for(let i=0;i<8;i++)s.step(1/60,{x:1,y:0});
 const released=s.h[s.n-1];let peak=released,reversed=false,curvature=0;
 for(let i=0;i<180;i++){
  s.step(1/60,{x:0,y:0});peak=Math.max(peak,s.h[s.n-1]);if(s.h[s.n-1]<-.01)reversed=true;
  for(let j=1;j<s.n-1;j++)curvature=Math.max(curvature,Math.abs(s.h[j]-(s.h[0]+(s.h[s.n-1]-s.h[0])*j/(s.n-1))));
  for(let j=0;j<128;j++){const t=j/128,p=t*(s.n-1),k=Math.floor(p),v=s.sample(t);assert(v>=Math.min(s.h[k],s.h[k+1])-1e-10&&v<=Math.max(s.h[k],s.h[k+1])+1e-10);}
 }
 assert(peak>released*1.1,'momentum must survive the end of a camera impulse');
 assert(reversed,'the surface must roll back rather than simply freeze at a tilt');
 assert(curvature>.025,'a rolling wave must have curvature, not only a straight tilted plane');
});
