/* Focused Full Details / Compare Equipped is owned by the existing Item Actions
   modal. Ordinary inventory triggers and right-stick character rotation retain
   their original meanings. Hover cards remain read-only. */
(()=>{'use strict';
const popup=document.getElementById('popup'),veil=document.getElementById('veil');let state=null;
const make=(tag,cls,text,parent)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;parent?.append(n);return n;};
function card(record,label){
 const n=make('section','inspect-card');n.dataset.rarity=record.rarity;n.style.setProperty('--inspect-metal',record.metal);n.setAttribute('aria-label',label+' — '+record.name);
 make('div','inspect-card-kind',label,n);
 const header=make('header','inspect-header',null,n);make('h2','inspect-name',record.name,header);make('p','inspect-rarity',record.label+' '+record.baseName,header);make('p','inspect-category',record.category,header);
 n.dataset.baseName=record.baseName;const well=make('div','inspect-model',null,header);
 const body=make('div','inspect-body',null,n);body.tabIndex=0;body.setAttribute('aria-label',label+' item details');
 const facts=make('div','inspect-facts',null,body);
 for(const [key,val] of record.facts){const row=make('div','inspect-fact',null,facts);make('span','',key,row);make('b','',val,row);}
 const qualifiers=make('div','inspect-qualifiers',null,body);
 for(const value of [record.school?'Spell tome · '+record.school:null,record.tempering?'Tempering: '+record.tempering:null,record.status])if(value)make('p','',value,qualifiers);
 if(record.effects.length){const effects=make('section','inspect-effects',null,body);make('h3','','Enchantments',effects);const list=make('ul','',null,effects);for(const value of record.effects)make('li','',value,list);}
 if(record.description)make('p','inspect-description',record.description,body);
 // R67: internal loot score is not a Skyrim enchantment stat and is not shown.
 window.OuroborosItemModels?.show(well,{owner:record.owner,itemId:record.id,instanceId:record.instanceId,formId:record.formId,name:record.name,rotationRate:record.rarity==='exquisite'?13:8});
 return {node:n,body,well,record};
}
function close(){
 if(!state)return;const previous=state;state=null;
 previous.cards.forEach(c=>window.OuroborosItemModels?.clear(c.well));popup.replaceChildren(...previous.nodes);popup.classList.remove('actions34','item-details61');popup.hidden=veil.hidden=true;
 if(previous.origin?.isConnected)previous.origin.focus({preventScroll:true});
}
function focusCard(index){if(!state)return;state.focus=Math.max(0,Math.min(state.cards.length-1,index));state.cards.forEach((card,i)=>{card.node.dataset.focused=String(i===state.focus);});state.cards[state.focus].body.focus({preventScroll:true});}
function open(node,compare=false){
 const morph=window.OuroborosMorph62;if(morph&&!morph.isForwarding())return morph.action(()=>open(node,compare),'modal-open',{scope:'modal',exit:false});
 if(state)close();if(!node?.isConnected)return false;
 const inspect=window.OuroborosInventoryInspect,selected=inspect?.model(node);if(!selected)return false;
 const records=[{record:selected,label:'Selected item'}];let comparisonMessage='';
 if(compare){
  const kind=window.OuroborosReference34?.equipmentSlot(selected.baseName),equipped=kind&&document.querySelector('#equipment .slot42[data-kind="'+kind+'"]'),other=equipped&&inspect.model(equipped);
  if(other&&!(other.owner===selected.owner&&other.id===selected.id))records.push({record:other,label:'Equipped'});
  else comparisonMessage=other?'This item is already equipped.':'Nothing equipped in this slot.';
 }
 inspect.close();state={nodes:[...popup.childNodes],origin:node,cards:[],focus:0};popup.replaceChildren();popup.classList.add('actions34','item-details61');popup.hidden=veil.hidden=false;
 make('h2','details61-title',compare?'Compare Equipped':'Full Details',popup);
 const row=make('div','details61-cards',null,popup);row.dataset.count=String(records.length);
 for(const entry of records){const created=card(entry.record,entry.label);row.append(created.node);state.cards.push(created);window.OuroborosModernARPG?.attach(created.node,'panel',{corner:frameCorner(entry.record.rarity),rail:3.1});}
 if(comparisonMessage)make('p','details61-note',comparisonMessage,popup);
 const footer=make('div','details61-footer',null,popup),pad=document.getElementById('promptMode')?.value==='gamepad';
 make('span','details61-hint',pad?'D-pad ↑ ↓  Scroll  ·  ← →  Change card':'↑ ↓ / Page Up / Page Down  Scroll  ·  ← →  Change card',footer);
 const back=make('button','',pad?'B  Back':'Esc  Back',footer);back.id='popupNo';back.onclick=close;
 focusCard(0);window.OuroborosModernARPG?.refresh();return true;
}
function frameCorner(rarity){return window.OuroborosModernARPG?.manifest.frames[rarity]?.cornerReferenceExtent||38;}
function scroll(delta){if(!state)return false;const body=state.cards[state.focus].body;body.scrollTop=Math.max(0,Math.min(body.scrollTop+delta,body.scrollHeight-body.clientHeight));return true;}
function handlePad(now,edge,dx,dy){if(!state)return false;if(edge(1)||edge(8)){close();return true;}if(dx)focusCard(state.focus+dx);if(dy)scroll(dy*38);return true;}
window.addEventListener('keydown',e=>{
 if(!state)return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}
 const key=e.key;if(['ArrowUp','ArrowDown','PageUp','PageDown','ArrowLeft','ArrowRight','Home','End','Tab'].includes(key)){
  e.preventDefault();e.stopImmediatePropagation();
  if(key==='ArrowLeft'||key==='ArrowRight')focusCard(state.focus+(key==='ArrowLeft'?-1:1));
  else if(key==='Tab'){if(document.activeElement===document.getElementById('popupNo'))focusCard(state.focus);else document.getElementById('popupNo').focus();}
  else if(key==='Home')state.cards[state.focus].body.scrollTop=0;
  else if(key==='End')state.cards[state.focus].body.scrollTop=state.cards[state.focus].body.scrollHeight;
  else scroll((key==='ArrowUp'||key==='PageUp'?-1:1)*(key.startsWith('Page')?state.cards[state.focus].body.clientHeight*.85:38));
 }
},true);
window.addEventListener('ouroboros-route-changed',close);
window.OuroborosInventoryDetails={open,close,active:()=>!!state,handlePad,state:()=>state?{visible:true,focus:state.focus,cards:state.cards.map(c=>({name:c.record.name,owner:c.record.owner,id:c.record.id,scrollTop:c.body.scrollTop,scrollHeight:c.body.scrollHeight,clientHeight:c.body.clientHeight,modelState:c.well.dataset.modelState}))}:{visible:false}};
})();
