const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const harness=require('./harness.cjs'),web=require('./web-path.cjs');
function packet(){return {session:1,surface:'gameplay',visibility:{resources:true,compass:true,ammo:true},hour:12,nativeCompass:true,navigationVisible:true,resources:[],flasks:[],wheelKeys:false,charges:[.5,.7],extraPotions:[{id:1,count:2,name:'Resist Frost',hotkey:1,useSequence:0}],input:{device:'gamepad',left:'B',right:'X',favorites:'A',hotkeys:['Y','','','','','','','']}};}
test('HUD shows live remapped controller letters and preserves current controller colours and silver Y',()=>{
 const h=harness(web),p=packet();assert.equal(h.ctx.ouroborosUpdate(p),true);
 const left=h.ids.get('charge-left').querySelector('span'),right=h.ids.get('charge-right').querySelector('span');
 const favorite=h.ids.get('wheel-hint-key');
 for(const [element,label,color] of [[left,'B','rgb(238, 80, 86)'],[right,'X','rgb(86, 164, 244)'],[favorite,'A','rgb(100, 214, 102)']]){
  assert.equal(element.textContent,label);assert.equal(element.style.color,color);assert.equal(element.classList.contains('ouroboros-controller-key'),true);
 }
 assert.equal(h.ids.get('wheel-hint-label').textContent,'Favourites');
 assert.equal(h.ids.get('wheel-label').hidden,true);
 assert.equal(h.ids.get('wheel-caption').hidden,false);
 assert.equal(h.ctx.OuroborosHUD.getState().wheelStep,0);
 p.input.favorites='Y';h.ctx.ouroborosUpdate(p);assert.equal(favorite.textContent,'Y');assert.equal(favorite.style.color,'rgb(201,201,201)');assert.equal(favorite.classList.contains('ouroboros-controller-key'),true);
 p.input={device:'keyboard',favorites:'Q',hotkeys:['5']};h.ctx.ouroborosUpdate(p);
 assert.equal(left.textContent,'L');assert.equal(right.textContent,'R');
 assert.equal(favorite.textContent,'Q');assert.equal(favorite.classList.contains('ouroboros-controller-key'),false);
 assert.equal(favorite.style.color,'rgb(255, 255, 255)');
 assert.equal(h.ids.get('flasks').children.length,3);
});
test('unknown controller bindings never become fake rotate/drink/hotkey prompts',()=>{
 const h=harness(web),p=packet();p.input={device:'gamepad',left:'',right:'',favorites:'',hotkeys:[]};h.ctx.ouroborosUpdate(p);
 assert.equal(h.ids.get('charge-left').querySelector('span').textContent,'L');
 assert.equal(h.ids.get('charge-left').querySelector('span').classList.contains('ouroboros-controller-key'),false);
 for(const potion of h.ids.get('flasks').children){const slot=potion.querySelector('.slot-key');assert.ok(!slot.textContent);assert.equal(slot.classList.contains('ouroboros-controller-key'),false);}
 assert.equal(h.ids.get('wheel-caption').hidden,true);
 assert.doesNotMatch(fs.readFileSync(path.join(web,'index.html'),'utf8'),/Q \/ E|R · Drink/);
});
test('gamepad flask prompt shows D-Down Switch and X Drink cleanly',()=>{
 const h=harness(web),p=packet();p.gamepadFlasks=true;p.input.potionNext='D-Down';p.input.potionUse='X';
 assert.equal(h.ctx.ouroborosUpdate(p),true);
 assert.equal(h.ids.get('wheel-hint-key').textContent,'D-Down');
 assert.equal(h.ids.get('wheel-hint-label').textContent,'Switch');
 assert.equal(h.ids.get('wheel-hint-use').hidden,false);
 assert.equal(h.ids.get('wheel-hint-use-key').textContent,'X');
 assert.equal(h.ids.get('wheel-hint-use-key').style.color,'rgb(86, 164, 244)');
 assert.equal(h.ids.get('wheel-hint-use-label').textContent,'Drink');
});

test('unchanged gamepad prompt packets retain the HUD no-repaint contract',()=>{
 const h=harness(web),p=packet();h.ctx.ouroborosUpdate(p);h.ctx.ouroborosUpdate(p);h.clear();
 for(let i=0;i<300;i++)h.ctx.ouroborosUpdate(p);
 assert.equal(h.mutations(),0);
});
