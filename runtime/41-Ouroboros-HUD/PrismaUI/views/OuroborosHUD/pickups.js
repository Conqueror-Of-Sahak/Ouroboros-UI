(function(){
'use strict';
const dom=OuroborosDOM,host=document.getElementById('pickup-log'),rows=new Map();
const paths={
 gold:'M8 9c0-3 16-3 16 0s-16 3-16 0zm0 0v8c0 3 16 3 16 0V9M8 13c0 3 16 3 16 0M16 21c3 2 11 2 13 0v5c-2 3-13 3-15 0v-5',
 book:'M5 7l12-3 10 5v20l-10-5-12 3zm12-3v20M5 7l10 5 12-3M15 12v12M8 12l4 2M8 17l4 2',
 potion:'M12 3h8v5l-1 1v7c11 11 6 15-3 15S2 27 13 16V9l-1-1zM10 23h12',
 weapon:'M8 28l17-20 3-4-5 2L6 24m1-6l8 7M4 28l3 3',
 armor:'M10 5l6 4 6-4 7 9-6 4-2-5v16H11V13l-2 5-6-4z',
 ingredient:'M6 29L24 5C7 5 3 13 12 21M25 6c7 11 3 18-9 15M10 13l7 3',
 item:'M16 3l12 7v15l-12 6-12-6V10zm-12 7l12 7 12-7M16 17v14'
};
function update(entries,visible){
 dom.set(host,'hidden',!visible);
 const live=new Set();
 (Array.isArray(entries)?entries:[]).slice(-4).forEach(function(p){
  if(!p||!Number.isSafeInteger(p.serial)||!Number.isInteger(p.count)||p.count<=0||typeof p.name!=='string')return;
  live.add(p.serial);let row=rows.get(p.serial);
  if(!row){
   const e=document.createElement('div');e.className='pickup-row';
   // All markup is ours. Inventory names are written only through textContent.
   e.innerHTML='<span class="pickup-label"></span><svg viewBox="0 0 32 34" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>';
   host.appendChild(e);row={el:e,label:e.querySelector('.pickup-label'),icon:e.querySelector('path')};rows.set(p.serial,row);
  }
  dom.set(row.label,'textContent',p.name+(p.count>1?' ('+p.count+')':''));
  dom.attr(row.icon,'d',paths[p.kind]||paths.item);
  dom.attr(row.el,'aria-label',p.name+', '+p.count+' picked up');
 });
 rows.forEach(function(row,key){if(!live.has(key)){row.el.remove();rows.delete(key);}});
}
window.OuroborosPickups={update:update,hide:function(){dom.set(host,'hidden',true);}};
}());
