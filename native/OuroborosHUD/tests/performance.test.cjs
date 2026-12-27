const test=require('node:test'),assert=require('node:assert/strict');
const harness=require('./harness.cjs'),web=require('./web-path.cjs');
function packet(){return {session:1,surface:'gameplay',visibility:{resources:true,compass:true,ammo:true},hour:12.25,nativeCompass:true,navigationVisible:true,hasFlasks:true,resources:[{value:1,phantom:1,native:true},{value:1,phantom:1,native:true},{value:1,phantom:1,native:true}],flasks:[{typeIndex:0,count:3,max_slots:3,percent:0,enabled:true}],extraPotions:[{id:77,count:4,name:'Resist Frost',hotkey:5,useSequence:0}],shoutSeconds:0,shoutFraction:0};}
test('stationary HUD packets do not invalidate DOM styles, labels, or attributes',()=>{
 const h=harness(web),p=packet();h.ctx.ouroborosUpdate(p);h.ctx.ouroborosUpdate(p);h.clear();
 for(let i=0;i<300;i++)h.ctx.ouroborosUpdate(p);
 assert.equal(h.mutations(),0);assert.equal(h.pending(),2);
});
test('native camera/marker movement does not cause Prisma compass painting',()=>{
 const h=harness(web),p=packet();h.ctx.ouroborosUpdate(p);h.ctx.ouroborosUpdate(p);h.clear();
 for(let heading=0;heading<360;heading++){p.heading=heading;p.markers=[{bearing:heading,frame:1234,alpha:100}];h.ctx.ouroborosUpdate(p);}
 assert.equal(h.mutations(),0);assert.equal(h.ids.has('compass-markers'),false);
});
test('fallback drain finishes even when the native bridge omits duplicate packets',()=>{
 const h=harness(web),p=packet();p.resources=[{value:1}];h.ctx.ouroborosUpdate(p);
 p.resources=[{value:.25}];h.ctx.ouroborosUpdate(p);assert.equal(h.ctx.OuroborosHUD.getState().resources[0].phantom,1);
 for(let i=0;i<30;i++){h.ctx.ouroborosHeartbeat();h.advance();}
 assert.equal(h.ctx.OuroborosHUD.getState().resources[0].phantom,.25);assert.equal(h.pending(),2);
 p.resources=[{value:.1}];h.ctx.ouroborosUpdate(p);h.ctx.ouroborosHide();assert.equal(h.pending(),0);
});
test('clock and fixed potions stay independent of compass linkage while remaining gameplay gated',()=>{
 const h=harness(web),p=packet();p.nativeCompass=false;h.ctx.ouroborosUpdate(p);
 assert.equal(h.ids.get('compass-cluster').hidden,false);assert.equal(h.ids.get('flasks').hidden,false);assert.equal(h.ids.get('corner').hidden,false);
 p.surface='inventory';p.visibility.compass=false;p.visibility.ammo=false;h.ctx.ouroborosUpdate(p);
 assert.equal(h.ids.get('compass-cluster').hidden,true);assert.equal(h.ids.get('flasks').hidden,true);assert.equal(h.ids.get('corner').hidden,false);
});
test('a delayed pre-menu renderer packet cannot show the HUD after a newer hide',()=>{
 const h=harness(web),p=packet();p.epoch=10;
 assert.equal(h.ctx.ouroborosUpdate(p),true);
 assert.equal(h.ctx.OuroborosHUD.getState().visibility.resources,true);
 h.ctx.ouroborosHide(JSON.stringify({epoch:11}));h.clear();
 assert.equal(h.ctx.ouroborosUpdate(p),false);
 assert.equal(h.ctx.OuroborosHUD.getState().visibility.resources,false);
 assert.equal(h.mutations(),0);
 assert.equal(h.ctx.ouroborosHeartbeat(),true);
 assert.equal(h.ctx.OuroborosHUD.getState().visibility.resources,false);
 p.epoch=12;assert.equal(h.ctx.ouroborosUpdate(p),true);
 assert.equal(h.ctx.OuroborosHUD.getState().visibility.resources,true);
 h.clear();assert.equal(h.ctx.ouroborosHide(JSON.stringify({epoch:11})),false);
 assert.equal(h.ctx.OuroborosHUD.getState().visibility.resources,true);
 assert.equal(h.mutations(),0);
});
