(function(root){
'use strict';
const geometry={size:1400,height:1400,cx:700,cy:700,rx:334,ry:334,clockRadius:210};
function wrap(n,period){return Number.isFinite(n)?((n%period)+period)%period:0;}
function position(bearing,heading,rx,ry){const a=wrap(bearing-heading,360)*Math.PI/180;return {x:geometry.cx+(rx||geometry.rx)*Math.sin(a),y:geometry.cy-(ry||geometry.ry)*Math.cos(a)};}
function clock(hour){
 if(!Number.isFinite(hour))return null;
 const h=wrap(hour,24),minutes=Math.floor(h*60+1e-6)%1440;
 const h24=Math.floor(minutes/60),min=minutes%60;
 const h12=(h24%12)||12,meridiem=h24>=12?'PM':'AM';
 const daylight=h<5||h>=20?0:h<7?(h-5)/2:h<=18?1:(20-h)/2;
 const label=h<5||h>=20?'NIGHT':h<7?'DAWN':h<=18?'DAY':'DUSK';
 return {hour:h,daylight:daylight,label:label,meridiem:meridiem,text:String(h12)+':'+String(min).padStart(2,'0')+' '+meridiem};
}
const api={geometry:geometry,wrap:wrap,position:position,clock:clock};
root.OuroborosNavigationCore=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
}(typeof window==='undefined'?globalThis:window));