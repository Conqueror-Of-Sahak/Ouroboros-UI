const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
function chargeLine(flask){return flask.querySelector('.flask-content').children.find(element=>element.className==='model-charge-track').children[0];}
test('production script loading and native packets keep compass and clock scoped to gameplay',()=>{
 const web=require('./web-path.cjs'),ids=new Map();
 const document={};
 function element(){const classes=new Set();return {ownerDocument:document,style:{setProperty(k,v){this[k]=v;}},dataset:{},hidden:false,children:[],queries:new Map(),classList:{add(x){classes.add(x);},remove(...xs){xs.forEach(x=>classes.delete(x));},toggle(x,on){on?classes.add(x):classes.delete(x);},contains(x){return classes.has(x);}},appendChild(e){e.parent=this;this.children.push(e);},get firstChild(){return this.children[0];},remove(){this.parent.children=this.parent.children.filter(e=>e!==this);},querySelector(s){if(!this.queries.has(s))this.queries.set(s,element());return this.queries.get(s);},setAttribute(k,v){this[k]=v;},getAttribute(k){return this[k];}};}
 document.createElement=element;document.createElementNS=(_namespace,tag)=>element(tag);document.getElementById=id=>{if(!ids.has(id))ids.set(id,element());return ids.get(id);};document.querySelectorAll=()=>[element(),element(),element()];
 const ctx={document,console,innerWidth:1920,innerHeight:1080,performance:{now:()=>1000},setTimeout:()=>1,clearTimeout(){},addEventListener(){},Image:class{set src(s){this._src=s;if(s!=='assets/character-face.png'){if(s.startsWith('data:image/png;base64,')){const bytes=Buffer.from(s.slice(22),'base64');this.naturalWidth=bytes.readUInt32BE(16);this.naturalHeight=bytes.readUInt32BE(20);}else{this.naturalWidth=1254;this.naturalHeight=1254;}this.onload();}}get src(){return this._src;}}};ctx.window=ctx;vm.createContext(ctx);
 document.body=Object.assign(element(),{querySelectorAll(){return [];},matches(){return false;}});
 ctx.requestAnimationFrame=()=>1;ctx.cancelAnimationFrame=()=>{};
 ctx.MutationObserver=class {observe(){}};ctx.getComputedStyle=()=>({fontSize:'16px'});
 const html=fs.readFileSync(path.join(web,'index.html'),'utf8');
 for(const [,file] of html.matchAll(/<script src="([^"]+)"/g))vm.runInContext(fs.readFileSync(path.join(web,file),'utf8'),ctx,{filename:file});
 ctx.OuroborosNavigation.prepare();
 const packet={session:1,surface:'gameplay',visibility:{resources:true,compass:true,ammo:true},resources:[],flasks:[{typeIndex:0,count:3,max_slots:3,percent:0,enabled:true}],hour:23.5,heading:90,nativeCompass:true,navigationVisible:true,hasFlasks:true,shoutSeconds:0,shoutFraction:0};
 assert.equal(ctx.ouroborosUpdate(JSON.stringify(packet)),true);assert.equal(ctx.OuroborosNavigation.ready,true);assert.equal(ids.get('clock-time').textContent,'23:30');assert.equal(ids.get('clock-period').textContent,'NIGHT');assert.equal(ids.get('corner').hidden,false);assert.equal(ids.get('compass-cluster').hidden,false);
 const health=ids.get('flasks').children[0],whole=health.querySelector('.potion-empty'),charge=chargeLine(health);
 assert.equal(parseFloat(charge.style.width),100);assert.equal(health.classList.contains('used'),false);
 assert.equal(health.querySelector('.potion-fill').hidden,true);assert.equal(health.querySelector('.potion-neck').hidden,true);
 assert.equal(whole.getAttribute('src'),'assets/hud-flask-health-v20.png','runtime keeps an illustrative type icon until native capture');
 assert.equal(health.dataset.modelSource,'none');assert.equal(health.dataset.displaySource,'fallback');
 assert.ok(health.innerHTML.includes('potion-empty')&&!health.innerHTML.includes('hud-flask-health-v20.png'));
 // A tiny test PNG represents the native transport, not the user's model.
 const captured='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGM4YKDwHwAE1AIQM3SImQAAAABJRU5ErkJggg==';
 const images={generation:'1',revision:1,slots:[0,1,2].map(typeIndex=>({typeIndex,formId:0,name:'',source:'none',status:'unavailable',width:0,height:0,image:''}))};
 images.slots[0]={typeIndex:0,formId:42,name:'Captured test potion',source:'representative',status:'ready',width:1,height:1,image:captured};
 assert.equal(ctx.ouroborosPotionModelsUpdate(JSON.stringify(images)),true);assert.equal(whole.getAttribute('src'),captured);assert.equal(whole.hidden,false);
 packet.flasks[0].count=2;ctx.ouroborosUpdate(packet);
 assert.equal(parseFloat(charge.style.width),66.67);assert.equal(health.classList.contains('used'),true);
 packet.flasks[0].percent=.5;ctx.ouroborosUpdate(packet);assert.equal(parseFloat(charge.style.width),83.33);
 assert.equal(whole.getAttribute('src'),captured);assert.equal(whole.style.height,undefined,'charge changes never clip the installed model');
 assert.equal(ctx.OuroborosHUD.getLayout().compassWidth,320);
 packet.markers=[{bearing:90,alpha:100,frame:4,scale:100},{bearing:180,alpha:70,frame:104,scale:70}];
 packet.markerFrames=[1,2,3,4,100,200];
 packet.extraPotions=[{id:12,count:5,name:'Resist Frost',hotkey:4,useSequence:0},{id:13,count:2,name:'Invisibility',hotkey:6,useSequence:0},{id:0,count:0}];
 ctx.ouroborosUpdate(packet);
 // Native markers and external favourite state remain intact; only the three
 // resource potions are presented in the fixed Health/Magicka/Stamina row.
 let extra=ctx.OuroborosHUD.getState().extraPotions[0];assert.equal(extra.name,'Resist Frost');
 assert.equal(extra.hotkey,4);assert.equal(extra.used,false);
 packet.extraPotions[0].useSequence=1;packet.extraPotions[0].count=4;ctx.ouroborosUpdate(packet);extra=ctx.OuroborosHUD.getState().extraPotions[0];assert.equal(extra.used,true);assert.equal(extra.count,4);
 assert.equal(ids.get('flasks').children.length,3);
 assert.deepEqual(ids.get('flasks').children.map(el=>Number(el.dataset.type)),[0,2,1]);
 assert.deepEqual(ids.get('flasks').children.map(el=>el.querySelector('.slot-name').textContent),['Health','Magicka','Stamina']);
 packet.markers=[];ctx.ouroborosUpdate(packet);assert.equal(ids.has('compass-markers'),false);
 packet.navigationVisible=false;ctx.ouroborosUpdate(packet);assert.equal(ids.get('compass-cluster').hidden,false);assert.equal(ids.get('flasks').hidden,false);assert.equal(ids.get('corner').hidden,false);packet.navigationVisible=true;
 packet.surface='inventory';packet.visibility.compass=false;packet.visibility.ammo=false;
 assert.equal(ctx.ouroborosUpdate(JSON.stringify(packet)),true);assert.equal(ids.get('corner').hidden,false);assert.equal(ids.get('compass-cluster').hidden,true);
 ctx.ouroborosHide();assert.equal(ids.get('corner').hidden,true);assert.equal(ids.get('hud').classList.contains('live'),false);
 assert.equal(ctx.ouroborosUpdate('{broken'),false);
});

test('whole-model potion slots retain external empty, partial and full charge states',()=>{
 const h=require('./harness.cjs')(require('./web-path.cjs'));
 const packet={session:1,surface:'gameplay',visibility:{resources:true,compass:true,ammo:false},nativeCompass:true,navigationVisible:true,hasFlasks:true,resources:[],flasks:[]};
 [0,2,4].forEach((count,step)=>{
  packet.flasks=[0,1,2].map(typeIndex=>({typeIndex,count,max_slots:4,percent:0,enabled:true}));
  h.ctx.ouroborosUpdate(packet);
  for(const e of h.ids.get('flasks').children){
   const type=Number(e.dataset.type);
   assert.equal(Number.parseFloat(chargeLine(e).style.width),[0,50,100][step]);
   assert.equal(e.querySelector('.potion-fill').style.height,undefined);
   assert.equal(e.querySelector('.potion-empty').getAttribute('src'),['assets/hud-flask-health-v20.png','assets/hud-flask-stamina-v20.png','assets/hud-flask-magicka-v20.png'][type]);
   assert.equal(e.dataset.displaySource,'fallback','a decorative type icon is not presented as an installed model');
   assert.equal(e.querySelector('.charge-count').textContent,String(count));
   assert.equal(h.ctx.OuroborosHUD.getState().flasks[type].fill,count/4);
  }
 });
 assert.equal(h.ctx.OuroborosHUD.getState().selectedFlask,-1,'refilling the charge line does not select a potion');
});

test('fallback type icons retain explicit zero and unavailable state instead of inventing charges',()=>{
 const h=require('./harness.cjs')(require('./web-path.cjs'));
 const packet={session:1,surface:'gameplay',visibility:{resources:true,compass:true,ammo:false},hasFlasks:true,resources:[],flasks:[]};
 for(const [count,enabled] of [[0,true],[2,true],[0,false],[1,true]]){
  packet.flasks=[0,1,2].map(typeIndex=>({typeIndex,count,max_slots:4,percent:0,enabled}));
  h.ctx.ouroborosUpdate(packet);
  for(const flask of h.ids.get('flasks').children){
   assert.equal(flask.dataset.displaySource,'fallback');
   assert.equal(flask.dataset.modelSource,'none');
   assert.equal(flask.classList.contains('no-charges'),count===0);
   assert.equal(flask.classList.contains('unavailable'),!enabled);
   assert.equal(flask.querySelector('.charge-count').textContent,enabled?String(count):'—');
   assert.equal(flask.querySelector('.potion-empty').hidden,false,'the neutral reference silhouette keeps its place');
   assert.equal(h.ctx.OuroborosPotionModels.getState().slots[Number(flask.dataset.type)].loaded,false,'fallback never masquerades as a captured model');
  }
 }
});

test('both layouts use native health totals, bars show magicka & stamina totals too, and hide invalid totals',()=>{
 const h=require('./harness.cjs')(require('./web-path.cjs'));
 const packet={session:1,surface:'gameplay',visibility:{resources:true,compass:false,ammo:false},resources:[{value:.5,current:147.4,max:200},{value:.6,current:60,max:100},{value:.7,current:70,max:100}]};
 for(const layout of ['bars','orb']){
  h.ctx.OuroborosHUD.setOptions({layout,character:'kawa'});h.ctx.ouroborosUpdate(packet);
  assert.equal(h.ids.get('health-value').textContent,'147 / 200');assert.equal(h.ids.get('health-readout').hidden,false);
  assert.equal(h.ids.get('magicka-readout').hidden,layout==='orb');assert.equal(h.ids.get('stamina-readout').hidden,layout==='orb');
  if(layout==='bars'){assert.equal(h.ids.get('magicka-value').textContent,'60 / 100');assert.equal(h.ids.get('stamina-value').textContent,'70 / 100');}
  assert.equal(h.ctx.OuroborosHUD.getState().resources[0].value,.5);
  for(const [current,max,expected] of [[0,200,'0 / 200'],[253.7,200,'254 / 200'],[147.4,200,'147 / 200']]){
   packet.resources[0].current=current;packet.resources[0].max=max;h.ctx.ouroborosUpdate(packet);
   assert.equal(h.ids.get('health-value').textContent,expected);
  }
  for(const [current,max] of [[-1,0],[10,0],[NaN,200],[50,Infinity],[undefined,200]]){
   packet.resources[0].current=current;packet.resources[0].max=max;h.ctx.ouroborosUpdate(packet);
   assert.equal(h.ids.get('health-readout').hidden,true);assert.equal(h.ids.get('health-value').textContent,'');
  }
  packet.resources[0].current=147.4;packet.resources[0].max=200;
 }
});

test('orb fill, texture clips and halos follow actual resource values while phantom and survival stay separate',()=>{
 const h=require('./harness.cjs')(require('./web-path.cjs'));
 h.ctx.OuroborosHUD.setOptions({layout:'orb'});
 const packet={session:1,surface:'gameplay',visibility:{resources:true,compass:false,ammo:false},resources:[]};
 const span=h.ctx.OuroborosCore.arcSpanForMax(200);
 for(const value of [0,.375,1]){
  packet.resources=[0,1,2].map(()=>({value,current:value*200,max:200,native:true,phantom:1,penalty:.2,flash:.3}));
  h.ctx.ouroborosUpdate(packet);
  const surface=h.ids.get('health-liquid-window').d||'';
  assert.equal(surface==='',value===0);
  if(value>0){
   const points=[...surface.matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].slice(0,-2).map(m=>({x:Number(m[1])-325.6,y:Number(m[2])-273.5}));
   let volume=0,capacity=0;
   points.forEach((p,i)=>{const wall=Math.sqrt(Math.max(0,154*154-p.x*p.x)),weight=i===0||i===points.length-1?.5:1;
    capacity+=2*wall*weight;volume+=Math.max(0,Math.min(2*wall,wall-p.y))*weight;});
   assert(Math.abs(volume/capacity-value)<.0001,'orb fill preserves circular volume, not rectangular height');
  }
  assert.equal(Number(h.ids.get('health-phantom').height),308);
  assert.equal(Number(h.ids.get('health-penalty').height),61.6);
  for(const [name,radius,width,start,end] of [['magicka',196.2,18,-85,78],['stamina',222.8,19,-85,56]]){
   const fill=h.ids.get(name+'-fill').d,clip=h.ids.get(name+'-mask-path').d;
   assert.equal(fill,clip,'texture and colour share the same geometry');
   assert.equal(fill==='',value===0,'zero must have no coloured path');
   if(value>0){
    const match=fill.match(/^M([\d.-]+) ([\d.-]+) A([\d.-]+) ([\d.-]+) 0 ([01]) 1 ([\d.-]+) ([\d.-]+)/);
    assert.ok(match,'explicit filled band replaces renderer-dependent stroke dashes');
    const r=radius+width/2,angle=end*Math.PI/180;
    assert.equal(Number(match[3]),r);assert.equal(Number(match[4]),r);
    assert.ok(Math.abs(Number(match[6])-(325.6+r*Math.cos(angle)))<.01);
    assert.ok(Math.abs(Number(match[7])-(273.5+r*Math.sin(angle)))<.01);
    assert.equal(Number(match[5]),(end-start)*span*value>180?1:0);
   }
   assert.equal(h.ids.get(name+'-halo').opacity,value>0?'1':'0');
   assert.ok(h.ids.get(name+'-penalty').d.includes(' 0 0 1 '),'20% penalty stays in the now-empty upper terminal');
   assert.equal(Number(h.ids.get(name+'-flash').opacity),.3);
  }
 }
 const before=JSON.stringify(h.ctx.OuroborosHUD.getState());
 h.ctx.OuroborosHUD.setOptions({layout:'bars',character:'paladin'});
 assert.equal(JSON.stringify(h.ctx.OuroborosHUD.getState()),before);
 assert.equal(h.ids.get('hud').dataset!==undefined,true);
 h.ctx.OuroborosHUD.setOptions({layout:'orb',character:'dragon'});
 assert.equal(JSON.stringify(h.ctx.OuroborosHUD.getState()),before);
});
