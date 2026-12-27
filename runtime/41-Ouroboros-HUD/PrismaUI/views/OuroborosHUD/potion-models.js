(function(){
'use strict';
// A live capture is optional artwork, not a prerequisite for a visible flask.
// Show the accepted type icon while the inventory render is pending/unavailable;
// its provenance stays separate from an actual installed-model capture.
const preview=window.OuroborosPotionModelPreview===true;
const names=['Health','Stamina','Magicka'];
const fallbackArt=['assets/hud-flask-health-v20.png','assets/hud-flask-stamina-v20.png','assets/hud-flask-magicka-v20.png'];
const maxPNGBytes=512*512*4+65536,maxImageLength=Math.ceil(maxPNGBytes/3)*4+22;
const wrappers=[null,null,null],slots=[empty(),empty(),empty()];
let generation='0',revision=-1;
function empty(){return {formId:0,name:'',source:preview?'sample':'none',status:preview?'sample':'waiting',width:0,height:0,image:'',loaded:preview,serial:0,loader:null};}
function validType(i){return Number.isInteger(i)&&i>=0&&i<3;}
function token(value){
 if(typeof value==='number'){if(!Number.isSafeInteger(value)||value<0)return null;value=String(value);}
 if(typeof value!=='string'||!/^\d{1,20}$/.test(value))return null;
 return value.replace(/^0+(?=\d)/,'');
}
function compare(a,b){return a.length===b.length?(a===b?0:(a>b?1:-1)):(a.length>b.length?1:-1);}
function pngDimensions(url,width,height){
 if(typeof url!=='string'||url.length>maxImageLength||!url.startsWith('data:image/png;base64,'))return false;
 const b64=url.slice(22);
 if(b64.length<44||b64.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(b64))return false;
 // Read only the bounded PNG signature/IHDR before asking the image decoder to
 // allocate. A claimed 512px metadata box cannot hide an enormous source PNG.
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',bytes=[];
 for(let i=0;i<44;i+=4){
  const n=(alphabet.indexOf(b64[i])<<18)|(alphabet.indexOf(b64[i+1])<<12)|(alphabet.indexOf(b64[i+2])<<6)|alphabet.indexOf(b64[i+3]);
  bytes.push((n>>>16)&255,(n>>>8)&255,n&255);
 }
 const signature=[137,80,78,71,13,10,26,10];
 if(signature.some(function(v,i){return bytes[i]!==v;})||bytes[8]||bytes[9]||bytes[10]||bytes[11]!==13||
    bytes[12]!==73||bytes[13]!==72||bytes[14]!==68||bytes[15]!==82)return false;
 const u32=i=>bytes[i]*16777216+bytes[i+1]*65536+bytes[i+2]*256+bytes[i+3];
 return u32(16)===width&&u32(20)===height;
}
function validate(value){
 if(!value||typeof value!=='object'||!validType(value.typeIndex)||!Number.isInteger(value.formId)||value.formId<0||value.formId>4294967295)return null;
 if(!['none','representative','consumed'].includes(value.source)||!['waiting','ready','unavailable'].includes(value.status))return null;
 if((value.source==='none')!==(value.formId===0)||typeof value.name!=='string'||value.name.length>400)return null;
 const ready=value.status==='ready';
 if(ready&&(!value.formId||!Number.isInteger(value.width)||!Number.isInteger(value.height)||value.width<1||value.height<1||value.width>512||value.height>512||!pngDimensions(value.image,value.width,value.height)))return null;
 if(!ready&&value.image!==''&&value.image!==undefined)return null;
 return {typeIndex:value.typeIndex,formId:value.formId,name:value.name,source:value.source,status:value.status,
  width:ready?value.width:0,height:ready?value.height:0,image:ready?value.image:''};
}
function description(slot){
 if(slot.source==='sample')return 'Offline preview sample artwork; the game uses fresh images of installed potion models.';
 const name=slot.name||'Potion';
 if(slot.status==='ready'&&slot.loaded)return slot.source==='consumed'?
  name+' — observed used potion, rendered from its installed game model.':
  name+' — representative owned potion, rendered from its installed game model; True Flasks does not expose a selected potion form.';
 if(slot.status==='unavailable')return slot.formId?name+' — installed model image unavailable.':'No matching owned potion model is available.';
 return slot.formId?name+' — model image pending; opening the inventory normally allows a fresh render.':'Potion model image pending.';
}
function paint(i){
 const element=wrappers[i];if(!element)return;
 const slot=slots[i],shown=slot.loaded&&(slot.status==='ready'||slot.source==='sample');
 const fallback=!shown;
 const label=description(slot)+(fallback?' Showing the Ouroboros Silver '+names[i].toLowerCase()+' icon until an installed model image is available.':'');
 element.wrapper.dataset.modelStatus=shown?(slot.source==='sample'?'sample':'ready'):(slot.status==='unavailable'?'unavailable':'waiting');
 element.wrapper.dataset.modelSource=slot.source;
 element.wrapper.dataset.displaySource=fallback?'fallback':slot.source;
 element.wrapper.title=label;
 element.image.alt=label;
 element.image.hidden=false;element.status.hidden=true;
 element.status.setAttribute('aria-label',description(slot));element.status.title=description(slot);
 if(slot.image&&shown){if(element.image.getAttribute('src')!==slot.image)element.image.setAttribute('src',slot.image);}
 else if(fallback&&element.image.getAttribute('src')!==fallbackArt[i])element.image.setAttribute('src',fallbackArt[i]);
}
function replace(i,value){
 const old=slots[i],same=old.image===value.image&&old.formId===value.formId&&old.width===value.width&&old.height===value.height;
 const serial=old.serial+1;
 if(old.loader){old.loader.onload=null;old.loader.onerror=null;}
 slots[i]=Object.assign(value,{serial:serial,loaded:same&&old.loaded&&value.status==='ready',loader:null});
 paint(i);
 if(value.status!=='ready'||slots[i].loaded)return;
 const ownerGeneration=generation,image=new Image();slots[i].loader=image;
 image.onload=function(){
  const slot=slots[i];if(generation!==ownerGeneration||slot.serial!==serial)return;
  slot.loader=null;
  if(image.naturalWidth!==slot.width||image.naturalHeight!==slot.height){slot.status='unavailable';slot.image='';slot.width=slot.height=0;}
  else slot.loaded=true;
  paint(i);
 };
 image.onerror=function(){const slot=slots[i];if(generation!==ownerGeneration||slot.serial!==serial)return;slot.loader=null;slot.status='unavailable';slot.image='';slot.width=slot.height=0;paint(i);};
 image.src=value.image;
}
function update(input){
 if(typeof input==='string'){if(input.length>5*1024*1024)return false;try{input=JSON.parse(input);}catch(_){return false;}}
 if(!input||typeof input!=='object'||!Array.isArray(input.slots)||input.slots.length!==3||!Number.isSafeInteger(input.revision)||input.revision<0)return false;
 const gen=token(input.generation);if(gen===null||compare(gen,generation)<0||(gen===generation&&input.revision<=revision))return false;
 const values=input.slots.map(validate),seen=new Set();
 for(const value of values){if(!value||seen.has(value.typeIndex))return false;seen.add(value.typeIndex);}
 generation=gen;revision=input.revision;
 values.forEach(function(value){replace(value.typeIndex,value);});return true;
}
function register(i,wrapper){
 if(!validType(i)||!wrapper)return false;
 if(wrappers[i]&&wrappers[i].wrapper===wrapper)return true;
 const bottle=wrapper.querySelector('.bottle'),image=wrapper.querySelector('.potion-empty'),content=wrapper.querySelector('.flask-content');
 if(!bottle||!image||!content)return false;
 wrapper.classList.add('model-image-mode');
 ['.potion-fill','.potion-neck'].forEach(function(selector){const layer=wrapper.querySelector(selector);if(layer)layer.hidden=true;});
 image.style.filter='none';image.style.objectFit='contain';
 const track=document.createElement('div'),fill=document.createElement('div'),status=document.createElement('span');
 track.className='model-charge-track';fill.className='model-charge-fill';status.className='model-status';
 track.appendChild(fill);content.appendChild(track);bottle.appendChild(status);
 track.setAttribute('role','progressbar');track.setAttribute('aria-label',names[i]+' flask recharge');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');
 status.textContent='—';status.setAttribute('role','img');
 wrappers[i]={wrapper:wrapper,image:image,status:status,track:track,fill:fill,lastFill:null,lastAvailable:null};
 paint(i);render(i,0,false,true);return true;
}
function render(i,normalizedFill,available,fresh){
 if(!validType(i)||!wrappers[i])return false;
 const element=wrappers[i],active=available===true;
 const fill=active&&Number.isFinite(normalizedFill)?Math.max(0,Math.min(1,normalizedFill)):0;
 if(element.lastAvailable!==active){element.track.hidden=!active;element.lastAvailable=active;}
 if(element.lastFill!==fill||fresh){
  element.fill.style.transition=fresh?'none':'width 80ms linear';element.fill.style.width=(fill*100).toFixed(2)+'%';
  element.track.setAttribute('aria-valuenow',String(Math.round(fill*100)));element.lastFill=fill;
 }
 return true;
}
function reset(){wrappers.forEach(function(element,i){if(element){element.lastFill=null;render(i,0,false,true);}});}
window.ouroborosPotionModelsUpdate=update;
window.OuroborosPotionModels={register:register,render:render,reset:reset,getState:function(){return {generation:generation,revision:revision,preview:preview,slots:slots.map(function(slot){return {formId:slot.formId,name:slot.name,source:slot.source,status:slot.status,width:slot.width,height:slot.height,loaded:slot.loaded};})};}};
})();
