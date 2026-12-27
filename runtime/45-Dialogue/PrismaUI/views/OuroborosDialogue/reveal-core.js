(function(root,factory){var core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.OuroborosReveal=core;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 function units(text){
  if(typeof Intl==='object'&&Intl.Segmenter){return Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),function(x){return x.segment;});}
  var out=[];Array.from(text).forEach(function(c){if(out.length&&(/[\u0300-\u036f\uFE00-\uFE0F]/.test(c)||c==='\u200d'||out[out.length-1].slice(-1)==='\u200d'))out[out.length-1]+=c;else out.push(c);});return out;
 }
 function Timeline(){this.epoch=-1;this.line=-1;this.text='';this.parts=[];this.started=0;this.cps=30;this.shown=0;this.open=false;}
 Timeline.prototype.update=function(packet,now){
  if(!packet||!Number.isSafeInteger(packet.epoch)||!Number.isSafeInteger(packet.line)||packet.epoch<this.epoch||(packet.epoch===this.epoch&&packet.line<this.line))return false;
  var text=typeof packet.text==='string'?packet.text.slice(0,16384):'';
  if(packet.epoch!==this.epoch||packet.line!==this.line||text!==this.text){this.text=text;this.parts=units(text);this.started=now;this.shown=0;}
  this.epoch=packet.epoch;this.line=packet.line;this.cps=Math.max(0,Math.min(80,Number.isFinite(packet.cps)?packet.cps:30));this.open=true;return true;
 };
 Timeline.prototype.value=function(now){if(!this.open)return '';var count=this.cps===0?this.parts.length:Math.min(this.parts.length,Math.max(0,Math.floor((now-this.started)*this.cps/1000)));this.shown=Math.max(this.shown,count);return this.parts.slice(0,this.shown).join('');};
 Timeline.prototype.finish=function(){this.shown=this.parts.length;};
 Timeline.prototype.close=function(){this.open=false;this.text='';this.parts=[];this.shown=0;};
 return {Timeline:Timeline,units:units};
});
