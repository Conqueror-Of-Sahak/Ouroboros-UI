const test=require('node:test'),assert=require('node:assert/strict');
const core=require(require('./web-path.cjs')+'/navigation-core.js');
test('clock follows game time through midnight and handles missing samples',()=>{
 assert.equal(core.clock(23.999).text,'23:59');assert.equal(core.clock(24).text,'00:00');
 assert.equal(core.clock(-.5).text,'23:30');assert.equal(core.clock(12.5).text,'12:30');
 assert.equal(core.clock(NaN),null);assert.equal(core.clock(undefined),null);
});
test('day and night blend at dawn and dusk without using real-world time',()=>{
 assert.equal(core.clock(2).daylight,0);assert.equal(core.clock(12).daylight,1);
 assert.equal(core.clock(6).daylight,.5);assert.equal(core.clock(19).daylight,.5);
 assert.equal(core.clock(6).label,'DAWN');assert.equal(core.clock(19).label,'DUSK');
 for(let h=0;h<24;h+=.1){const c=core.clock(h);assert.ok(c.daylight>=0&&c.daylight<=1);}
});
test('ring bearings cross north continuously and use a true circular Prisma track',()=>{
 assert.deepEqual(core.position(0,0),{x:700,y:366});
 assert.ok(Math.abs(core.position(90,0).x-1034)<1e-8);
 assert.ok(Math.abs(core.position(180,0).y-1034)<1e-8);
 assert.ok(Math.abs(core.position(270,0).x-366)<1e-8);
 const a=core.position(1,359),b=core.position(2,0);assert.ok(Math.abs(a.x-b.x)<1e-8);
});
test('every marker remains inside the clear annulus at maximum size',()=>{
 for(let bearing=0;bearing<360;bearing++){
  const p=core.position(bearing,0),dx=p.x-700,dy=p.y-700;
  // A maximum 112-art-pixel square clears the 210-art-pixel clock.
  assert.ok(Math.hypot(dx,dy)-56*Math.SQRT2>210);
  assert.ok(p.x>=366&&p.x<=1034&&p.y>=366&&p.y<=1034);
 }
});
