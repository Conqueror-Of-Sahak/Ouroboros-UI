/* Offline journal/CNO sample data. Skyrim and CNO own the installed model. */
(()=>{
'use strict';
const tracked=new Set(questSamples.slice(0,2).map(q=>q[1]));
let visible=true;
// R93: Hand-forged blackened-iron 4-loop Norse knot + oxidized Viking twisted torc materials (shared with the HUD potion rack).
const R93='../runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets/';
const R93U=n=>new URL(R93+n+'?v=131',document.baseURI).href;
const KNOT=R93U('hud-norse-knot-r93.png'),KNOT_SM=R93U('hud-norse-knot-sm-r93.png'),TORC_H=R93U('hud-torc-rail-h-r93.png'),TORC_V=R93U('hud-torc-rail-v-r93.png');
const css=document.createElement('style');css.textContent=`
#questTracker42{--qt-accent:#d9d2bf;position:absolute;left:20px;top:42px;width:336px;max-height:420px;padding:2px 0 6px;box-sizing:border-box;overflow:visible;transform:scale(.76);transform-origin:0 0;pointer-events:none;color:#f2f4f6;text-shadow:0 1px 3px rgba(0,0,0,.96),0 0 8px rgba(0,0,0,.78);background:transparent;border:0;box-shadow:none}
#questTracker42::before{content:'';position:absolute;left:11px;top:30px;bottom:2px;width:7px;background:url("${TORC_V}") center top/7px auto repeat-y;-webkit-mask:linear-gradient(180deg,#000 0,#000 80%,transparent);mask:linear-gradient(180deg,#000 0,#000 80%,transparent);filter:drop-shadow(0 0 2px rgba(0,0,0,.95)) drop-shadow(1px 2px 2px rgba(0,0,0,.8));pointer-events:none}
#questTracker42::after{display:none;content:none}
.cno42{position:relative;width:100%;padding:0 0 0 38px;margin:0 0 15px;background:none;border:0;box-sizing:border-box}
.cno42::before{content:'';position:absolute;left:24px;right:-14px;top:-6px;bottom:-6px;z-index:-1;background:radial-gradient(ellipse 85% 75% at 26% 50%,rgba(6,8,11,.52),rgba(6,8,11,.22) 60%,transparent 100%);pointer-events:none}
.cno42:last-child{margin-bottom:0;padding-bottom:0;border-bottom:0}
#screen #questTracker42,#screen #questTracker42 *{font-family:OuroborosIronbound,OuroborosConceptSystemRoman,Georgia,serif!important}
.cno42-heading{position:relative;min-height:28px;height:auto}
.cno42-title{position:relative;display:block;margin-left:0;top:0;width:auto;min-height:24px;height:auto;padding-bottom:7px;text-align:left;white-space:normal;font-size:23px!important;line-height:1.15;letter-spacing:.4px;font-weight:400;color:#f3f5f7;overflow-wrap:anywhere}
.cno42-title::after{content:'';position:absolute;left:0;right:18px;bottom:0;height:5px;background:url("${TORC_H}") left center/auto 5px repeat-x;-webkit-mask:linear-gradient(90deg,#000 0,#000 55%,transparent);mask:linear-gradient(90deg,#000 0,#000 55%,transparent);filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.95))}
.cno42-emblem-mark{position:absolute;left:-41px;top:-3px;width:34px;height:34px;pointer-events:none;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.95)) drop-shadow(0 0 1px #000)}
.cno42-emblem-mark.secondary{left:-38px;top:0;width:28px;height:28px;opacity:.88}
.cno42-emblem{display:none}
.cno42-objective{position:relative;margin:6px 0 0;padding-left:22px;max-width:none;font-size:19.5px;line-height:1.22;font-weight:400;color:var(--qt-accent);overflow-wrap:anywhere}
.cno42-objective::before{content:'';position:absolute;left:0;top:3px;width:15px;height:15px;background:url("${KNOT_SM}") center/contain no-repeat;filter:drop-shadow(0 1px 2px #000)}
#pauseSide .quest-row42{padding-left:10px;padding-right:34px;position:relative}
.tracked-knot42{position:absolute;right:5px;top:50%;transform:translateY(-50%);width:23px;height:23px;pointer-events:none}
.objective-knot42{display:inline-block;width:24px;height:24px;vertical-align:middle;margin-right:8px}
`;document.head.append(css);
const hud=document.createElement('div');hud.id='questTracker42';hud.setAttribute('aria-label','Sample tracked quests');document.getElementById('scene-hud').append(hud);
function fitAnchor(){hud.style.top='42px';}
const oldSendHUD=sendHUD;sendHUD=function(){oldSendHUD();fitAnchor();};fitAnchor();
function knot(cls){const i=document.createElement('img');i.className=cls;i.alt='';i.setAttribute('aria-label','Tracked');i.src=KNOT_SM;i.style.cssText='object-fit:contain;filter:drop-shadow(0 1px 2px #000)';return i;}
function fitTitle(title){
 // Wrapping retains a fixed readable size; the following objectives flow below.
 title.style.fontSize='23px';
}

document.fonts.ready.then(()=>hud.querySelectorAll('.cno42-title').forEach(fitTitle));
// Keep one DOM node per tracked quest so unrelated rows and in-flight exits keep their state.
const cards=new Map(),motions=new WeakMap(),objectives=new Map();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function animate(node,frames,ms,done){
 const previous=motions.get(node);
 if(previous)previous.cancel();
 motions.delete(node);
 if(reduced.matches||current!=='hud'||typeof node.animate!=='function'){done?.();return;}
 const motion=node.animate(frames,{duration:ms,easing:'ease-in-out',fill:'both'});
 motions.set(node,motion);
 motion.onfinish=()=>{
  if(motions.get(node)!==motion)return;
  motions.delete(node);motion.cancel();done?.();
 };
}
function showCard(card){
 const opacity=Number(getComputedStyle(card).opacity);
 const start=card.dataset.leaving==='true'?opacity:0;
 delete card.dataset.leaving;
 animate(card,[{opacity:start,transform:`translateX(${(start-1)*9}px)`},{opacity:1,transform:'none'}],320);
}
function hideCard(name,card){
 if(card.dataset.leaving==='true')return;
 card.dataset.leaving='true';
 const style=getComputedStyle(card);
 animate(card,[{opacity:style.opacity,transform:style.transform},{opacity:0,transform:'translateX(-7px)'}],240,()=>{
  if(cards.get(name)===card){cards.delete(name);card.remove();}
  if(!visible&&!cards.size)hud.hidden=true;
 });
}
function questDiamondMark(primary){
 // R93: forged blackened-iron 4-loop Norse knot replaces the flat diamond marker.
 const s=document.createElement('img');
 s.className='cno42-emblem-mark'+(primary?'':' secondary');s.alt='';s.setAttribute('aria-hidden','true');
 s.src=primary?KNOT:KNOT_SM;
 return s;
}
function createCard(q){
 const card=document.createElement('section');card.className='cno42';card.dataset.quest=q[1];
 const head=document.createElement('div');head.className='cno42-heading';
 const title=document.createElement('span');title.className='cno42-title';title.textContent=q[1];
 const emblem=document.createElement('img');emblem.className='cno42-emblem';emblem.alt='';emblem.src=asset('cno_quest_'+q[0]+'.svg');
 const objective=document.createElement('p');objective.className='cno42-objective';objective.textContent=objectives.get(q[1])??q[2];
 head.append(questDiamondMark(cards.size===0),title,emblem);card.append(head,objective);
 const next=questSamples.slice(questSamples.indexOf(q)+1).map(item=>cards.get(item[1])).find(Boolean);
 hud.insertBefore(card,next||null);cards.set(q[1],card);requestAnimationFrame(()=>fitTitle(title));
 return card;
}
function refreshMarks(){
 const rows=Array.from(hud.querySelectorAll('.cno42'));
 rows.forEach((row,idx)=>{
  const head=row.querySelector('.cno42-heading');if(!head)return;
  const old=head.querySelector('.cno42-emblem-mark');
  const next=questDiamondMark(idx===0);
  if(old)old.replaceWith(next);else head.prepend(next);
 });
}
function renderHUD(){
 if(visible)hud.hidden=false;
 for(const [name,card] of cards)if(!visible||!tracked.has(name))hideCard(name,card);
 if(!visible){if(!cards.size)hud.hidden=true;return;}
 for(const q of questSamples){
  if(!tracked.has(q[1]))continue;
  let card=cards.get(q[1]);
  if(!card){card=createCard(q);showCard(card);}
  else if(card.dataset.leaving==='true')showCard(card);
 }
 refreshMarks();
}
document.addEventListener('ouroboros-quest-status',({detail})=>{
 if(!detail)return;
 const {status,questName,objective}=detail;
 if(!questSamples.some(q=>q[1]===questName))return;
 const row=cards.get(questName);
 if(status==='Started')tracked.add(questName);
 else if(status==='Completed'||status==='Failed')tracked.delete(questName);
 else if(status!=='Updated')return;
 if(objective!=null&&(status==='Started'||status==='Updated'))objectives.set(questName,objective);
 renderHUD();if(current==='pause')renderPause();
 if((status==='Updated'||status==='Started')&&tracked.has(questName)&&row&&cards.get(questName)===row){
  const copy=row.querySelector('.cno42-objective');copy.textContent=objectives.get(questName)??copy.textContent;
  animate(copy,[{opacity:1,transform:'none'},{opacity:.58,transform:'translateX(3px)',offset:.32},{opacity:1,transform:'none'}],280);
 }
});
function journal(){
 if(pauseTab!=='JOURNAL')return;
 for(const b of document.querySelectorAll('#pauseSide .selectable')){
  b.querySelectorAll('.tracked-knot42').forEach(i=>i.remove());
  const name=b.textContent;b.classList.add('quest-row42');b.dataset.tracked=String(tracked.has(name));
  b.setAttribute('aria-label',name+(tracked.has(name)?' — tracked':' — not tracked'));
  if(tracked.has(name))b.prepend(knot('tracked-knot42'));
 }
 const heading=document.querySelector('#pauseRight h3');
 if(heading){heading.textContent=heading.textContent.replace(/^[◆◇\s]+/,'');if(tracked.has(pausePage))heading.prepend(knot('objective-knot42'));}
 const state=document.getElementById('questTrackingState42');if(state)state.textContent=tracked.has(pausePage)?'Selected quest: tracked':'Selected quest: not tracked';
}
const oldPause=renderPause;renderPause=function(){oldPause();journal();};
const oldScene=showScene;showScene=function(name){
 const entering=current!=='hud'&&name==='hud';
 oldScene(name);
 if(name==='hud'){
  renderHUD();
  for(const card of cards.values()){
   fitTitle(card.querySelector('.cno42-title'));

  }
 }
};
const oldTools=drawTools;drawTools=function(){oldTools();
 if(current==='pause'){
  toolsButton('Toggle selected quest tracking',()=>{if(pauseTab!=='JOURNAL')return;tracked.has(pausePage)?tracked.delete(pausePage):tracked.add(pausePage);renderPause();renderHUD();});
  const state=document.createElement('span');state.id='questTrackingState42';state.className='hint';document.getElementById('tools').append(state);journal();
 }
 if(current==='hud')toolsButton('Show / hide sample quest list',()=>{visible=!visible;renderHUD();});
};
renderHUD();renderPause();drawTools();
previewFidelity.hud='Production HUD · Compiled CNO ornament art · Sample quests and visibility; live CNO requires Skyrim';
previewFidelity.pause='Native journal simulation · Compiled tracking knot · Sample active flags; in-game check pending';updateFidelityNote();
window.OuroborosQuestPreview42={tracked,renderHUD,fitTitles(){hud.querySelectorAll('.cno42-title').forEach(fitTitle);},setVisible(v){visible=!!v;renderHUD();}};
})();
