(function(root){
'use strict';
function clamp(v,a,b){return Math.min(b,Math.max(a,v));}
function unit(v,fallback){return Number.isFinite(v)?clamp(v,0,1):fallback;}
function resource(previous,input,dt,reset){
 if(!input||!Number.isFinite(input.value))return previous||null;
 const value=unit(input.value,0),penalty=unit(input.penalty,0),flash=unit(input.flash,0);
 const native=input.native===true&&Number.isFinite(input.phantom);
 if(native)return {value:value,phantom:clamp(input.phantom,value,1),penalty:penalty,flash:flash,native:true,hold:0};
 let phantom=value,hold=0,rate=0;
 if(previous&&!reset&&!previous.native){
  phantom=Math.max(value,previous.phantom);hold=previous.hold||0;rate=previous.rate||0;
  if(value<previous.value-.0001){phantom=Math.max(phantom,previous.value);hold=.5;rate=(phantom-value)/.25;}
  else if(value>previous.value+.0001){phantom=value;hold=0;}
  else {const elapsed=clamp(Number.isFinite(dt)?dt:0,0,.1);const decay=Math.max(0,elapsed-hold);hold=Math.max(0,hold-elapsed);phantom=Math.max(value,phantom-decay*rate);}
 }
 return {value:value,phantom:phantom,penalty:penalty,flash:flash,native:false,hold:hold,rate:rate};
}
function shout(previous,input,reset){
 if(!input||!Number.isFinite(input.shoutSeconds)||!Number.isFinite(input.shoutFraction))return previous||{active:false,level:0,readyPulse:false};
 const active=input.shoutSeconds>.05;
 return {active:active,level:active?unit(input.shoutFraction,0):0,readyPulse:!!(!reset&&previous&&previous.active&&!active)};
}
function visibility(packet){
 const surface=packet&&packet.surface, v=packet&&packet.visibility;
 if(!v||(surface!=='inventory'&&surface!=='gameplay'))return {resources:false,compass:false,ammo:false};
 return {resources:v.resources===true,compass:surface==='gameplay'&&v.compass===true,ammo:surface==='gameplay'&&v.ammo===true};
}
function liquidWindow(fill){
 const level=unit(fill,0),bottom=1418,top=835;
 return {y:bottom-(bottom-top)*level,height:(bottom-top)*level,surface:level>0&&level<1};
}
function potionReveal(fill){
 const level=unit(fill,0);return level>0?(1536-liquidWindow(level).y)/1536*100:0;
}
// Clockwise remaining-time sector, starting at noon. Full and empty cases
// avoid degenerate SVG arcs; cooldown never changes the height of a rectangle.
function shoutSector(level){
 const f=unit(level,0),r=63,c=66;
 if(f<=0)return '';
 if(f>=.99999)return 'M66 3 A63 63 0 1 1 66 129 A63 63 0 1 1 66 3 Z';
 const a=(1-f)*Math.PI*2,x=c+r*Math.sin(a),y=c-r*Math.cos(a);
 return 'M66 66 L'+x.toFixed(3)+' '+y.toFixed(3)+' A63 63 0 '+(f>.5?1:0)+' 1 66 3 Z';
}
function barScaleForMax(max){
 if(!Number.isFinite(max)||max<=0)return .78;
 const m=clamp(max,60,1000);
 if(m<=200)return .78+(m-100)*.0022;
 if(m<=500)return 1+(m-200)*.0017;
 return Math.min(2.05,1.51+(m-500)*.00108);
}
function arcSpanForMax(max){
 if(!Number.isFinite(max)||max<=0)return .6;
 return clamp(.6+(clamp(max,50,500)-100)*.0016,.48,1);
}
function orbScaleForMax(max){
 if(!Number.isFinite(max)||max<=0)return .94;
 return clamp(.92+(clamp(max,60,500)-100)*.0005,.88,1.1);
}
const api={shoutSector:shoutSector,potionReveal:potionReveal,resource:resource,shout:shout,clamp:clamp,visibility:visibility,liquidWindow:liquidWindow,barScaleForMax:barScaleForMax,arcSpanForMax:arcSpanForMax,orbScaleForMax:orbScaleForMax};root.OuroborosCore=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
}(typeof window==='undefined'?globalThis:window));
