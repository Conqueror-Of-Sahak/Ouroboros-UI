const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(require('./web-path.cjs'),'potion-models.js'),'utf8');
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGM4YKDwHwAE1AIQM3SImQAAAABJRU5ErkJggg==';
const fallbackArt=['assets/hud-flask-health-v20.png','assets/hud-flask-stamina-v20.png','assets/hud-flask-magicka-v20.png'];
let passed=0;
function test(name,fn){fn();passed++;console.log('PASS '+name);}
function setup(preview=false){
 let writes=0;const images=[];
 const tracked=value=>new Proxy(value,{set(object,key,value){writes++;object[key]=value;return true;}});
 function element(){
  const attrs=new Map(),queries=new Map(),classes=new Set();
  return tracked({style:tracked({}),dataset:tracked({}),children:[],hidden:false,
   classList:{add(...values){writes++;values.forEach(value=>classes.add(value));},contains:value=>classes.has(value)},
   setAttribute(key,value){writes++;attrs.set(key,String(value));},getAttribute:key=>attrs.get(key)||null,
   removeAttribute(key){writes++;attrs.delete(key);},appendChild(child){writes++;this.children.push(child);return child;},
   querySelector(selector){if(!queries.has(selector))queries.set(selector,element());return queries.get(selector);}});
 }
 const context={document:{createElement:element},OuroborosPotionModelPreview:preview,
  Image:class{constructor(){images.push(this);}set src(value){this.value=value;}finish(width=1,height=1){this.naturalWidth=width;this.naturalHeight=height;if(this.onload)this.onload();}fail(){if(this.onerror)this.onerror();}}};
 context.window=context;vm.createContext(context);vm.runInContext(source,context);
 const wrappers=[element(),element(),element()];wrappers.forEach((e,i)=>context.OuroborosPotionModels.register(i,e));
 return {context,wrappers,images,api:context.OuroborosPotionModels,update:context.ouroborosPotionModelsUpdate,
  writes:()=>writes,resetWrites(){writes=0;},image:i=>wrappers[i].querySelector('.potion-empty'),
  track:i=>wrappers[i].querySelector('.flask-content').children[0],state:()=>context.OuroborosPotionModels.getState()};
}
function packet(generation='1',revision=1){return {generation,revision,slots:[0,1,2].map(typeIndex=>({typeIndex,formId:0,name:'',source:'none',status:'unavailable',width:0,height:0,image:''}))};}
function ready(p,type=0,formId=42,source='representative'){p.slots[type]={typeIndex:type,formId,name:'Installed potion',source,status:'ready',width:1,height:1,image:png};return p;}

test('Runtime shows truthful type icons while exact model captures are pending',()=>{
 const h=setup();assert.equal(h.state().preview,false);assert.equal(h.images.length,0);
 for(let i=0;i<3;i++){assert.equal(h.image(i).getAttribute('src'),fallbackArt[i]);assert.equal(h.image(i).hidden,false);assert.equal(h.wrappers[i].querySelector('.potion-fill').hidden,true);assert.equal(h.wrappers[i].querySelector('.potion-neck').hidden,true);assert.equal(h.wrappers[i].dataset.modelStatus,'waiting');assert.equal(h.wrappers[i].dataset.modelSource,'none');assert.equal(h.wrappers[i].dataset.displaySource,'fallback');assert.equal(h.state().slots[i].loaded,false);assert.match(h.image(i).alt,/icon until an installed model image is available/);}
});
test('External charge line alone follows bounded live fill and availability',()=>{
 const h=setup();h.api.render(0,.625,true,false);assert.equal(h.track(0).children[0].style.width,'62.50%');assert.equal(h.track(0).getAttribute('aria-valuenow'),'63');
 h.api.render(0,2,true,false);assert.equal(h.track(0).children[0].style.width,'100.00%');h.api.render(0,NaN,true,false);assert.equal(h.track(0).children[0].style.width,'0.00%');
 h.api.render(0,.8,false,false);assert.equal(h.track(0).hidden,true);assert.equal(h.image(0).getAttribute('src'),fallbackArt[0]);
});
test('Unchanged render packets add no DOM writes or work queue',()=>{
 const h=setup();h.api.render(1,.4,true,false);h.resetWrites();for(let i=0;i<200;i++)h.api.render(1,.4,true,false);assert.equal(h.writes(),0);assert.equal(h.images.length,0);
});
test('A bounded fresh PNG is loaded before it replaces the fallback icon',()=>{
 const h=setup();assert.equal(h.update(ready(packet())),true);assert.equal(h.image(0).getAttribute('src'),fallbackArt[0]);assert.equal(h.image(0).hidden,false);assert.equal(h.images.length,1);h.images[0].finish();
 assert.equal(h.image(0).getAttribute('src'),png);assert.equal(h.image(0).hidden,false);assert.equal(h.image(0).style.filter,'none');assert.equal(h.image(0).style.objectFit,'contain');assert.match(h.wrappers[0].title,/representative owned potion/);assert.equal(h.wrappers[0].dataset.displaySource,'representative');assert.doesNotMatch(h.image(0).alt,/icon until/);
});
test('Charge movement and ordinary HUD reset retain natural whole-model imagery',()=>{
 const h=setup();h.update(ready(packet()));h.images[0].finish();h.api.render(0,.2,true,false);assert.equal(h.image(0).getAttribute('src'),png);assert.equal(h.image(0).style.height,undefined);
 h.api.reset();assert.equal(h.image(0).getAttribute('src'),png);assert.equal(h.image(0).hidden,false);assert.equal(h.track(0).hidden,true);h.api.render(0,1,true,true);assert.equal(h.track(0).children[0].style.transition,'none');
});
test('Old generations and duplicate revisions cannot replace a newer capture',()=>{
 const h=setup();h.update(ready(packet('12',7)));h.images[0].finish();assert.equal(h.update(packet('11',99)),false);assert.equal(h.update(packet('12',7)),false);assert.equal(h.update(packet('12',6)),false);assert.equal(h.image(0).getAttribute('src'),png);
});
test('A late image callback cannot overwrite a replaced slot or new session',()=>{
 const h=setup();h.update(ready(packet()));const callback=h.images[0].onload;h.update(packet('2',0));h.images[0].naturalWidth=1;h.images[0].naturalHeight=1;callback();assert.equal(h.image(0).getAttribute('src'),fallbackArt[0]);assert.equal(h.state().generation,'2');
 h.update(ready(packet('2',1),0,44,'consumed'));h.images[1].finish();assert.equal(h.state().slots[0].formId,44);assert.match(h.wrappers[0].title,/observed used potion/);
});
test('Malformed or duplicated slot snapshots fail atomically',()=>{
 const h=setup();h.update(ready(packet()));h.images[0].finish();const p=packet('2',1);p.slots[1].typeIndex=0;assert.equal(h.update(p),false);assert.equal(h.image(0).getAttribute('src'),png);assert.equal(h.update('{broken'),false);assert.equal(h.state().generation,'1');
});
test('PNG signature and IHDR dimensions are checked before image allocation',()=>{
 const h=setup();const bad=ready(packet());bad.slots[0].width=512;assert.equal(h.update(bad),false);assert.equal(h.images.length,0);
 const enormous=ready(packet());const bytes=Buffer.from(png.slice(22),'base64');bytes.writeUInt32BE(2147483647,16);enormous.slots[0].image='data:image/png;base64,'+bytes.toString('base64');assert.equal(h.update(enormous),false);assert.equal(h.images.length,0);
});
test('Remote URLs, static asset claims, oversized images, and invalid metadata are rejected',()=>{
 const h=setup();for(const image of ['https://example.test/icon.png','assets/hud-flask-health-v20.png','data:image/png;base64,'+'A'.repeat(1500000)]){const p=ready(packet());p.slots[0].image=image;assert.equal(h.update(p),false);}
 const p=ready(packet());p.slots[0].formId=-1;assert.equal(h.update(p),false);assert.equal(h.images.length,0);
});
test('Decode failures and mismatching dimensions retain a labeled fallback icon',()=>{
 const h=setup();h.update(ready(packet()));h.images[0].fail();assert.equal(h.state().slots[0].status,'unavailable');assert.equal(h.image(0).getAttribute('src'),fallbackArt[0]);assert.equal(h.wrappers[0].dataset.displaySource,'fallback');
 h.update(ready(packet('1',2)));h.images[1].finish(2,1);assert.equal(h.state().slots[0].status,'unavailable');assert.equal(h.image(0).getAttribute('src'),fallbackArt[0]);assert.match(h.image(0).alt,/installed model image unavailable/);
});
test('Offline sample mode is explicit, initialized before load, and never accepted as native provenance',()=>{
 const h=setup(true);assert.equal(h.state().slots[0].source,'sample');assert.match(h.wrappers[0].title,/Offline preview sample/);assert.equal(h.image(0).hidden,false);
 const p=ready(packet());p.slots[0].source='sample';assert.equal(h.update(p),false);const live=setup();live.context.OuroborosPotionModelPreview=true;assert.equal(live.state().preview,false);
});
test('Source names are plain accessible text and never alter the three type captions',()=>{
 const h=setup();const p=ready(packet());p.slots[0].name='<img onerror=bad> Skyrim potion';h.update(p);h.images[0].finish();assert.match(h.image(0).alt,/<img onerror=bad>/);assert.equal(h.wrappers[0].querySelector('.slot-name').textContent,undefined);assert.equal(h.wrappers[0].innerHTML,undefined);
});
test('Large opaque generation identifiers compare exactly without Number rounding',()=>{
 const h=setup();assert.equal(h.update(packet('18446744073709551614',0)),true);assert.equal(h.update(packet('18446744073709551613',99)),false);assert.equal(h.update(packet('18446744073709551615',0)),true);assert.equal(h.state().generation,'18446744073709551615');
});
console.log(`${passed} installed-potion display safety checks passed`);
