(function(root){
'use strict';
function step(old,input,other,fresh){
 if(!input||!Number.isInteger(input.id)||input.id<0||!Number.isFinite(input.count))return null;
 const id=input.id,count=Math.max(0,Math.floor(input.count));
 const sequence=Number.isSafeInteger(input.useSequence)?input.useSequence:0;
 const selected=id!==0;
 const shared=selected&&input.sharedCooldown===true&&other&&other.enabled===true;
 const capacity=Math.max(count,Number.isInteger(input.capacity)?input.capacity:0,old&&old.id===id?old.capacity||0:0);
 let fill=selected&&capacity>0?count/capacity:0;
 const sharedState=shared?OuroborosFlasks.normalise(other):null;
 return {id:id,count:count,capacity:capacity,name:typeof input.name==='string'?input.name:'',hotkey:Number.isInteger(input.hotkey)&&input.hotkey>0&&input.hotkey<=8?input.hotkey:0,
  selected:selected,shared:!!shared,fill:fill,ready:count>0&&(!sharedState||sharedState.count>0),sequence:sequence,
  used:!!(!fresh&&old&&old.id===id&&id&&sequence>old.sequence)};
}
const api={step:step};root.OuroborosExtraPotions=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
