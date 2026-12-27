const test=require('node:test'),assert=require('node:assert/strict');
const harness=require('./harness.cjs'),web=require('./web-path.cjs');

function packet(device='gamepad'){
 return {session:1,surface:'gameplay',visibility:{resources:true,compass:true,ammo:true},hour:12,
  nativeCompass:true,navigationVisible:true,resources:[],flasks:[],charges:[.25,.75],poisoned:[true,false],ammo:38,
  input:device==='gamepad'?{device,left:'LT',right:'RT',favorites:'Y',hotkeys:[]}:{device,favorites:'Q',hotkeys:[]}};
}

const cases=[
 {name:'neither',values:[-1,-1],hands:'none',active:[false,false],fill:[0,0]},
 {name:'left only',values:[.25,-1],hands:'left',active:[true,false],fill:[25,0]},
 {name:'right only',values:[-1,.75],hands:'right',active:[false,true],fill:[0,75]},
 {name:'both independent',values:[.25,.75],hands:'both',active:[true,true],fill:[25,75]},
 {name:'depleted left still exists',values:[0,-1],hands:'left',active:[true,false],fill:[0,0]},
 {name:'one empty and one full',values:[0,1],hands:'both',active:[true,true],fill:[0,100]},
 {name:'invalid values do not create a rail',values:[NaN,Infinity],hands:'none',active:[false,false],fill:[0,0]},
 {name:'finite fractions clamp independently',values:[2,.1],hands:'both',active:[true,true],fill:[100,10]},
 {name:'missing data does not create a rail',values:undefined,hands:'none',active:[false,false],fill:[0,0]},
];

for(const layout of ['bars','orb'])for(const character of ['dragon','paladin','kawa'])for(const device of ['keyboard','gamepad']){
 test(`one enchantment rail preserves hand values for ${layout}/${character}/${device}`,()=>{
  const h=harness(web),p=packet(device);h.ctx.OuroborosHUD.setOptions({layout,character});
  for(const c of cases){
   p.charges=c.values;assert.equal(h.ctx.ouroborosUpdate(p),true,c.name);
   const rail=h.ids.get('charges');
   assert.equal(rail.hidden,c.hands==='none',c.name);
   assert.equal(rail.getAttribute('data-hands'),c.hands,c.name);
   for(const [i,hand] of ['left','right'].entries()){
    const e=h.ids.get('charge-'+hand);
    assert.equal(e.hidden,!c.active[i],c.name+' '+hand);
    assert.equal(Number.parseFloat(e.querySelector('i').style.width),c.fill[i],c.name+' '+hand);
    assert.equal(Number(e.getAttribute('aria-valuenow')),c.fill[i],c.name+' '+hand);
    assert.equal(e.getAttribute('role'),'progressbar');
    assert.equal(e.classList.contains('poisoned'),i===0);
    assert.equal(e.classList.contains('low'),c.active[i]&&c.values[i]<.2);
   }
   // Hidden LT/RT text does not remove or alter the existing live bindings.
   assert.equal(h.ids.get('charge-left').querySelector('span').textContent,device==='gamepad'?'LT':'L');
   assert.equal(h.ids.get('charge-right').querySelector('span').textContent,device==='gamepad'?'RT':'R');
   assert.equal(h.ids.get('ammo-count').textContent,'38');
   assert.equal(h.ids.get('flasks').children.length,3);
   assert.equal(h.ctx.OuroborosHUD.getOptions().layout,layout);
   assert.equal(h.ctx.OuroborosHUD.getOptions().character,character);
  }
 });
}

test('extras switch and hidden gameplay suppress the complete rail without merging charges',()=>{
 const h=harness(web),p=packet();h.ctx.ouroborosUpdate(p);
 p.extras=false;h.ctx.ouroborosUpdate(p);assert.equal(h.ids.get('charges').hidden,true);assert.equal(h.ids.get('ammo').hidden,true);
 p.extras=true;h.ctx.ouroborosUpdate(p);assert.equal(h.ids.get('charges').hidden,false);
 assert.equal(h.ids.get('charge-left').querySelector('i').style.width,'25.00%');
 assert.equal(h.ids.get('charge-right').querySelector('i').style.width,'75.00%');
 p.visibility.resources=false;h.ctx.ouroborosUpdate(p);assert.equal(h.ids.get('corner').hidden,true);
 p.visibility.resources=true;h.ctx.ouroborosUpdate(p);assert.equal(h.ids.get('corner').hidden,false);
 h.ctx.ouroborosHide();assert.equal(h.ids.get('corner').hidden,true);
});

test('unchanged charge packets preserve the HUD no-repaint contract',()=>{
 const h=harness(web),p=packet();h.ctx.ouroborosUpdate(p);h.ctx.ouroborosUpdate(p);h.clear();
 for(let i=0;i<300;i++)h.ctx.ouroborosUpdate(p);
 assert.equal(h.mutations(),0);
});
