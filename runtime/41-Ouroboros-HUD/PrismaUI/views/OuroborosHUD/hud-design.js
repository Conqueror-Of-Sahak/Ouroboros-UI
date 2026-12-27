(function(){
'use strict';
// R92: 4K Gothic-Norse Ancient Weathered Metallic Silver HUD geometry (aligned left riveted bar collars + swept orb wings).
const dom=OuroborosDOM,core=OuroborosCore,hud=document.getElementById('hud'),corner=document.getElementById('corner');
const names=['health','magicka','stamina'];
const readouts=names.map(function(n){return {name:n,box:document.getElementById(n+'-readout'),value:document.getElementById(n+'-value'),text:''};});
const METRICS={
 stageW:1160,stageH:248,
 leftOrb:{x:0,y:0,w:300.84,h:248,cx:126.3,cy:125.0,rx:89.7,ry:87.6,fillSize:184},
 bars:{x:234,baseW:436,rowH:34,pitchY:36,startY:20,leftCapSrcW:216,rightCapSrcW:468,bezelSrcW:3840,bezelSrcH:360,inY0Frac:0.22,inY1Frac:0.78,leftTipFrac:0.265,rightTipFrac:0.96,readoutLeft:254},
 potions:{x:240,y:126,w:310.63,h:122,bottleLocalX:[45.7,108.3,164.1],archPitch:62.59},
 rightOrb:{x:449.90,y:138.40,w:103.45,h:95.51,cx:501.5,cy:186.3,r:33.2,fillSize:71}
};
let options={layout:'bars',character:'dragon'},statMaxes=[200,100,100],onScaleChange=null;

function normalise(value){
 value=value&&typeof value==='object'?value:{};
 return {layout:'bars',character:['dragon','paladin','kawa'].indexOf(value.character)>=0?value.character:'dragon'};
}
function fitReadout(entry){
 if(!entry||!entry.box||!entry.value||entry.box.hidden)return;
 const base=17.5;
 dom.style(entry.value,'fontSize',base+'px');
 if(typeof entry.value.getBoundingClientRect!=='function')return;
 const room=entry.box.getBoundingClientRect().width-12,width=entry.value.getBoundingClientRect().width;
 if(room>0&&width>room)dom.style(entry.value,'fontSize',Math.max(10,Math.floor(base*room/width))+'px');
}
function fitHealth(){readouts.forEach(fitReadout);}
function barWidths(){
 return statMaxes.map(function(m){return Math.round(METRICS.bars.baseW*core.barScaleForMax(m));});
}
function getInvestment(){
 const bws=barWidths();
 return {
  maxes:statMaxes.slice(),
  barWidths:bws,
  channelWidths:bws.map(function(w){return Math.max(96,w-Math.round(METRICS.bars.rowH*1.25));}),
  orbScale:1,
  arcSpans:[1,1]
 };
}
function syncReadoutBoxes(){
 const inv=getInvestment(),M=METRICS.bars;
 const rInset=Math.round(M.rowH*(M.rightTipFrac||0.96))+8;
 readouts.forEach(function(r,i){
  if(!r.box)return;
  const chRight=M.x+inv.barWidths[i]-rInset;
  const left=M.readoutLeft;
  const width=Math.max(88,chRight-left);
  dom.style(r.box,'left',left+'px');
  dom.style(r.box,'width',width+'px');
 });
}
function getArtInset(){return {x:4,y:2};}
function applyOptions(value){
 options=normalise(value);window.OuroborosHUDOptions=Object.assign({},options);
 dom.attr(hud,'data-layout',options.layout);dom.attr(hud,'data-character',options.character);
 dom.attr(corner,'data-layout',options.layout);
 syncReadoutBoxes();fitHealth();return Object.assign({},options);
}
let liquidStates=[];
function resources(states,inputs){
 liquidStates=states;
 const prevMax=statMaxes.slice();
 let maxChanged=false;
 [0,1,2].forEach(function(i){
  const input=Array.isArray(inputs)?inputs[i]:null;
  if(input&&Number.isFinite(input.max)&&input.max>0){
   if(Math.abs(statMaxes[i]-input.max)>0.5){statMaxes[i]=input.max;maxChanged=true;}
  }
 });
 if(maxChanged){
  syncReadoutBoxes();
  if(typeof onScaleChange==='function')onScaleChange(getInvestment(),prevMax);
 }
 const labels=['Health','Magicka','Stamina'];
 readouts.forEach(function(r,i){
  if(!r.box||!r.value)return;
  const input=Array.isArray(inputs)?inputs[i]:null;
  const valid=!!input&&Number.isFinite(input.current)&&input.current>=0&&Number.isFinite(input.max)&&input.max>0;
  dom.set(r.box,'hidden',!valid);
  const text=valid?String(Math.round(Math.max(0,input.current)))+' / '+String(Math.round(input.max)):'';
  if(text!==r.text){r.text=text;dom.set(r.value,'textContent',text);dom.attr(r.box,'aria-label',valid?labels[i]+' '+text:'');fitReadout(r);}
 });
}
function liquidFrame(){}
function reset(){liquidStates=[];statMaxes=[200,100,100];readouts.forEach(function(r){r.text='';if(r.value)dom.set(r.value,'textContent','');if(r.box)dom.set(r.box,'hidden',true);});}
function potionReveal(value,typeIndex){
 const aperture=[[.33,.88],[.35,.84],[.37,.90]][typeIndex]||[.33,.88];
 const fill=Math.max(0,Math.min(1,Number(value)||0));
 return fill===0?0:(1-aperture[1]+(aperture[1]-aperture[0])*fill)*100;
}
applyOptions(window.OuroborosHUDOptions);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitHealth);
window.addEventListener('resize',fitHealth);
window.OuroborosHUDDesign={METRICS:METRICS,getArtInset:getArtInset,applyOptions:applyOptions,getOptions:function(){return Object.assign({},options);},getLiquidStates:function(){return liquidStates;},getInvestment:getInvestment,setOnScaleChange:function(fn){onScaleChange=fn;},resources:resources,reset:reset,fitHealth:fitHealth,potionReveal:potionReveal,liquidFrame:liquidFrame};
}());