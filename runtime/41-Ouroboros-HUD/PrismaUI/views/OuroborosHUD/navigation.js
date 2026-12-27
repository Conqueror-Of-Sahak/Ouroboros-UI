(function(){
'use strict';
const core=OuroborosNavigationCore,dom=OuroborosDOM;
const time=document.getElementById('clock-time'),period=document.getElementById('clock-period'),cluster=document.getElementById('compass-cluster');
const skyDay=document.getElementById('clock-sky-day'),skyTwilight=document.getElementById('clock-sky-twilight');
// The native horizontal compass, including Infinity UI/CNO patches, is owned
// by Skyrim. Prisma retains only the clock's time/daylight calculation and smooth sky crossfade.
const api={ready:false,failed:false,prepare:function(){OuroborosArt.prepare(function(ok){api.ready=ok;api.failed=!ok;});},update:function(d){
 const c=core.clock(d.hour);if(!c)return;
 dom.set(time,'textContent',c.text);
 if(period)dom.set(period,'textContent',c.label);
 if(cluster)dom.attr(cluster,'data-phase',c.label.toLowerCase());
 if(skyDay)dom.style(skyDay,'opacity',String(Math.max(0,Math.min(1,c.daylight)).toFixed(3)));
 if(skyTwilight){
  const twi=Math.max(0,Math.min(1,4*c.daylight*(1-c.daylight)));
  dom.style(skyTwilight,'opacity',String(twi.toFixed(3)));
 }
}};
window.OuroborosNavigation=api;
}());