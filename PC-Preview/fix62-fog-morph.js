/* Stationary paper-to-fog dissolve. Only detached vapor moves; text never warps. */
(()=>{'use strict';
const screen=document.getElementById('screen'),canvas=document.getElementById('invCanvas');
// Black Fog uses the shipped INI phase, rounded from 360 ms at 93% playback speed.
const duration=387,entryDuration=duration/1.08,reduced=matchMedia('(prefers-reduced-motion: reduce)'),NS='http://www.w3.org/2000/svg';
// Menu paint follows the committed action. Black fog has a longer reveal than a plain fade.
const menuFogDuration=Math.round(duration*1.75);
const menuFadeDuration=180;
function useMenuFogTiming(scope) {
 const tab=window.OuroborosUnified44?.activeIndex();
 return scope==='modal'||current==='messages'||current==='pause'||(current==='inventory'&&tab!==2&&tab!==3);
}
const svg=document.createElementNS(NS,'svg');svg.style.cssText='position:absolute;width:0;height:0;pointer-events:none';svg.setAttribute('aria-hidden','true');document.body.append(svg);
const el=(tag,attrs,parent)=>{const n=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n};
const defs=el('defs',{},svg);
function make(id,incoming){
 const f=el('filter',{id,x:'-10%',y:'-15%',width:'120%',height:'130%','color-interpolation-filters':'sRGB'},defs);

 el('feTurbulence',{type:'fractalNoise',baseFrequency:'.011 .019',numOctaves:3,seed:29,result:'noise'},f);
 el('feColorMatrix',{in:'noise',type:'matrix',values:'0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1 0 0 0 0',result:'field'},f);
 const ct=el('feComponentTransfer',{in:'field',result:'cut'},f),alpha=el('feFuncA',{type:'linear',slope:32,intercept:1},ct);
 el('feComposite',{in:'SourceGraphic',in2:'cut',operator:'in',result:'remaining'},f);
 el('feMorphology',{in:'cut',operator:'erode',radius:1.25,result:'inner'},f);
 el('feComposite',{in:'cut',in2:'inner',operator:'out',result:'rim'},f);
 el('feComposite',{in:'rim',in2:'SourceGraphic',operator:'in',result:'attached-rim'},f);
 const rim=el('feFlood',{'flood-color':'#bdc2ca','flood-opacity':.85,result:'edge-colour'},f);
 el('feComposite',{in:'edge-colour',in2:'attached-rim',operator:'in',result:'edge'},f);
 // A bounded strip of removed menu pixels feeds the rising plume.
 el('feMorphology',{in:'cut',operator:'dilate',radius:12,result:'outer'},f);
 el('feComposite',{in:'outer',in2:'cut',operator:'out',result:'released'},f);
 el('feComposite',{in:'SourceGraphic',in2:'released',operator:'in',result:'vapor-source'},f);
 el('feGaussianBlur',{in:'vapor-source',stdDeviation:'4 10',result:'vapor-soft'},f);
 const offset=el('feOffset',{in:'vapor-soft',dx:0,dy:0,result:'rising'},f);
 const tint=el('feFlood',{'flood-color':'#080b12','flood-opacity':.9,result:'fog-colour'},f);
 el('feComposite',{in:'fog-colour',in2:'rising',operator:'in',result:'fog'},f);

 const merge=el('feMerge',{},f);for(const result of ['remaining','fog','edge'])el('feMergeNode',{in:result},merge);
 return{id,alpha,offset,tint,rim};
}

const incoming=make('menu-morph62-in',true),outgoing=make('menu-morph62-out',false);
const clamp=v=>Math.max(0,Math.min(1,v)),hudEase=t=>t*t*(3-2*t),ease=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*t*(t*(t*6-15)+10)};
const state={active:false,phase:'idle',transitions:0,dispatches:0,last:'',progress:1,duration,entryDuration,source:'Journal fog on changing character and pause content',scope:'all',fog:'off',outgoingCoverage:0,incomingCoverage:0,events:[]};

let ghostLayer=null,ghostCount=0;
let raf=0,targets=[],started=0,pending=null,forwarding=false,queuedScene=null,plan=null,popupOrigin=null,actionToken=0;
const supported=name=>['inventory','main','pause','loading','messages','hud','dialogue'].includes(name);
const selectors={
 main:'.main-actions>button,#mainCaption60,#mainLoad,.game-version',
 inventory:'#referenceControls34,#backpack>:not(#playerViewHint),#nativePage>*,#inventoryPrompts,#inventoryPromptReviewR7',
 pause:'.pause-head,.pause-content,.pause-foot',loading:'.level-banner,.location-banner,.load-caption,.lake48,#scene-loading>.book62-loading,#scene-loading>.loading-outer',
 messages:'.sample-message',hud:'#hudRuntime,#hudNativeCompass,#questTracker42,#hudLevelProgress,#questNotice46',dialogue:'#scene-dialogue>.frame,#dialogueExit'
};
const scoped={
 'unified-content':'#referenceControls34,#backpack>:not(#playerViewHint),#nativePage>*,#inventoryPrompts,#inventoryPromptReviewR7,.pause-content',
 'main-panel':'#mainLoad',modal:'#popup',
 'inventory-content':'#referenceControls34,#backpack>:not(#playerViewHint),#nativePage>*,#inventoryPrompts,#inventoryPromptReviewR7',
 'magic-content':'#nativePage>.magic42-panel>:not(.magic42-surface):not(.magic42-frame):not(.review-inner-arch-r7)',
 'journal-content':'#pauseSide>button,#pauseRight>:not([data-shared-window-art])','journal-detail':'#pauseRight>:not([data-shared-window-art])'
};
const excluded='.nordic-frame71,.concept-load-frame69,.concept-main-plaque62,.concept-live-wells63,.dialogue-choice-material70,.water-caustics37,.water-caustics70,.concept-inventory62-layer,svg.concept62-art,[data-approved79],[data-exact-outer79],[data-stationary-frame79],.shared-menu-shell79,.book79-chrome,.concept62-shaped-ground,.magic42-frame,.magic42-surface,.review-inner-arch-r7,[data-shared-window-art],[data-morph-ghost],#inventoryShell34,#unifiedNav44,#mainArt,.main50-mist,.world,#nativeGameView,.r52-vapor,.load-object,.inventory-ambient-mist,.inventory-morph-vapor36';
// Frame, book paper, navigation and chrome stay fixed. Only live content dissolves.
const visible=n=>{
 if(!n||n.hidden||n.closest('[hidden]'))return false;
 const style=getComputedStyle(n);
 return style.display!=='none'&&style.visibility!=='hidden'&&style.visibility!=='collapse'&&style.opacity!=='0';
};
function contentLeaves(node,out){
 if(!visible(node)||node.matches(excluded))return;
 // A changing control owns its label, plate, focus and selection paint.
 if(!node.querySelector(excluded)&&node.matches('button,.selectable,.tile,.bag-item,.equip-slot,.quest-heading,.quest-card,[role="option"]')){out.push(node);return;}
 if(node.querySelector(excluded)){
  // Bare button/caption text gets its own paint layer; no cloned controls.
  for(const child of [...node.childNodes])if(child.nodeType===Node.TEXT_NODE&&child.textContent.trim()){
   const label=document.createElement('fog-text-r26');label.style.display='inline-block';
   child.replaceWith(label);label.append(child);
  }
  for(const child of node.children)contentLeaves(child,out);
 }else out.push(node);
}
// An unchanged Magic housing is shared across spell categories. Effects
// changes the housing geometry and removes the preview, so it owns those too.
function inventoryComponents(){
 if(state.scope==='magic-content'&&plan?.keepFrames!==false)
  return [...document.querySelectorAll('#nativePage .magic28-content')].filter(visible);
 const scene=document.getElementById('scene-inventory');
 const query=state.scope==='magic-content'?'#nativePage>.magic42-panel,#nativePage>.magic42-live-preview':scoped[state.scope]||selectors.inventory;
 const leaves=[];for(const n of scene.querySelectorAll(query))contentLeaves(n,leaves);
 return leaves;
}
function outermost(nodes){
 const selected=new Set(nodes);
 return [...selected].filter(node=>{
  for(let p=node.parentElement;p;p=p.parentElement)if(selected.has(p))return false;
  return true;
 });
}
function components(){
 // R42 Loading is a nonblocking, content-then-frame presentation. Its backdrop,
 // model and indicator never enter the global panel transition. Modals retain
 // their existing independent owner.
 if(current==='loading'&&state.scope==='all'&&window.OuroborosLoadingReveal42)return [];
 if(current==='inventory'&&state.scope!=='modal'){
  const groups=inventoryComponents();
  return outermost(groups.filter(n=>visible(n)&&n.getClientRects().length));
 }
 const scene=document.getElementById('scene-'+current),scope=state.scope;
 let nodes=scope==='modal'?[document.getElementById('popup')]:scene?[...scene.querySelectorAll(scoped[scope]||selectors[current]||':not(*)')]:[];
 if(scope==='all')nodes.push(document.getElementById('popup'));
 const leaves=[];for(const n of nodes)contentLeaves(n,leaves);
 return outermost(leaves);
}
// Journal's SVG mask is shared by entry, exit, tab and school transitions.
function installMask36(n,f,phase){
 n.style.filter='url(#'+f.id+')';n.dataset.morphRenderer='journal';n.dataset.morphComponent=phase==='exiting'?'out':'in';
}

function paint(f,coverage,phase){
 f.alpha.setAttribute('intercept',1-32*(-.08+1.16*coverage));f.offset.setAttribute('dy',-22*phase);
 // Use the dark vapor tint for the optional fog pass.
 f.tint.setAttribute('flood-color','#080b12');f.tint.setAttribute('flood-opacity',.85);
 f.rim.setAttribute('flood-color','#bdc2ca');
}
function clearMasks(){ghostLayer?.remove();ghostLayer=null;ghostCount=0;for(const n of targets){n.removeAttribute('data-morph-renderer');n.style.removeProperty('filter');n.style.removeProperty('opacity');n.removeAttribute('data-morph-component');n.removeAttribute('data-transition-content')}targets=[];}
function note(event){state.events.push({event,time:performance.now(),scene:current,scope:state.scope});if(state.events.length>80)state.events.shift();}
function restoreFocus(){
 const target=typeof plan?.focus==='function'?plan.focus():plan?.focus;
 if(visible(target)&&target.isConnected)target.focus({preventScroll:true});
}
function finish(){releaseJournalCapture();clearMasks();state.active=false;state.phase='idle';screen.removeAttribute('aria-busy');restoreFocus();note('entry-finished');plan=null;}
function stop(){
 // Older scene decorators call stop() while forwarding showScene. They must
 // not cancel the transition that is currently creating their destination.
 if(forwarding)return;
 actionToken++;cancelAnimationFrame(raf);raf=0;pending=null;queuedScene=null;releaseJournalCapture();clearMasks();state.active=false;state.phase='idle';screen.removeAttribute('aria-busy');plan=null;
}
function finishImmediately(){
 actionToken++;cancelAnimationFrame(raf);raf=0;clearMasks();
 const fn=pending;pending=null;forwarding=true;
 try{if(fn){state.dispatches++;fn();}if(queuedScene){const next=queuedScene;queuedScene=null;oldScene(next);}}
 finally{forwarding=false;finish();}
}
function refresh(){window.OuroborosTabWater62?.decorate();}
function queueDispatch(){
 // Keyboard activation can keep the button's click-in-progress flag set
 // through the microtask checkpoint. Dispatch in the next task, after that
 // flag clears; otherwise the forwarded .click() is silently suppressed.
 // The action and its incoming masks still run together before painting.
 const token=actionToken;state.phase='empty';
 setTimeout(()=>{if(token===actionToken&&state.active&&pending)dispatch();},0);
}
// Compare visible controls at their actual positions. A title, school button
// or other unchanged leaf stays live even when its parent has been rebuilt.
function detailLeaves(groups){
 const found=[];
 function visit(node){
  if(!visible(node)||node.matches(excluded)||!node.getClientRects().length)return;
  if(node.matches('button,input,select,textarea,img,canvas,svg,[role="option"]')||
     !node.children.length||[...node.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())){
   found.push(node);return;
  }
  for(const child of node.children)visit(child);
 }
 for(const group of groups)visit(group);
 return [...new Set(found)];
}
const paintProperties=['color','background','backgroundImage','backgroundPosition','backgroundSize','border',
 'borderRadius','boxShadow','font','fontFamily','fontSize','fontStyle','fontWeight','letterSpacing','lineHeight','opacity','textShadow','textAlign',
 'textDecoration','whiteSpace','padding','outline','filter','objectFit','objectPosition','overflow',
 'display','visibility','alignItems','justifyContent','gap','flexDirection','gridTemplateColumns','gridTemplateRows',
 'borderImageSource','borderImageSlice','borderImageWidth','borderImageRepeat'];
function canvasContent(cv){
 // Local preview artwork can be tainted when opened directly from disk.
 // The bitmap can still be drawn into its outgoing copy in that case.
 try{
  const ctx=cv.getContext('2d');if(!ctx||!cv.width||!cv.height)return '';
  const data=ctx.getImageData(0,0,cv.width,cv.height).data;
  let hash=2166136261;
  for(const word of new Uint32Array(data.buffer,data.byteOffset,data.byteLength/4))hash=Math.imul(hash^word,16777619);
  return hash>>>0;
 }catch{return [cv.width,cv.height,cv.className].join('/');}
}
function appearance(node){
 const r=node.getBoundingClientRect(),style=getComputedStyle(node);
 const place=[node.tagName,...[r.left,r.top,r.width,r.height].map(x=>Math.round(x*4))].join('/');
 const attrs=['aria-selected','aria-checked','src','value'].map(k=>node.getAttribute(k)||'');
 const images=[...node.querySelectorAll('img')].map(im=>im.currentSrc||im.src);
 const bitmaps=node.tagName==='CANVAS'?[node]:[...node.querySelectorAll('canvas')];
 const look=JSON.stringify([node.textContent,node.value,node.checked,...attrs,...images,
  ...bitmaps.map(cv=>plan?.journalPanels?[cv.width,cv.height,cv.className]:canvasContent(cv)),...paintProperties.map(k=>style[k])]);
 return [place,look];
}
function freezeLeaf(node){
 const copy=node.cloneNode(true),r=node.getBoundingClientRect();
 // Source trees can be replaced in place. Copy painted properties while the
 // original ancestry still exists. Outgoing art and controls are inert.
 // A ShadowRoot is not cloned by cloneNode. Preserve the reference stats
 // sheet and live text in browsers using Journal's DOM snapshot fallback.
 if(node.shadowRoot){
  const shadow=copy.attachShadow({mode:'open'});
  for(const child of node.shadowRoot.childNodes)shadow.append(child.cloneNode(true));
 }
 const originals=[node,...node.querySelectorAll('*')],copies=[copy,...copy.querySelectorAll('*')];
 originals.forEach((source,i)=>{
  const target=copies[i],style=getComputedStyle(source);
  for(const key of paintProperties)if(style[key])target.style[key]=style[key];
  if(i>0)for(const key of ['position','left','top','right','bottom','width','height','boxSizing','margin','transform','transformOrigin','gridColumn','gridRow','alignSelf','justifySelf','zIndex']){
   if(style[key])target.style[key]=style[key];
  }
  if(source.tagName==='CANVAS'&&source.width&&source.height)target.getContext('2d')?.drawImage(source,0,0);
  if(source.tagName==='INPUT'){target.value=source.value;target.checked=source.checked;}
  target.removeAttribute('id');target.removeAttribute('name');target.removeAttribute('tabindex');
  for(const attr of [...target.attributes])if(attr.name.startsWith('on'))target.removeAttribute(attr.name);
 });
 // The source can sit inside a scaled statistics panel. Keep local type
 // metrics and reapply that scale when the frozen leaf is attached to the root.
 return {copy,localWidth:node.offsetWidth||r.width,localHeight:node.offsetHeight||r.height,
  rect:{left:r.left,top:r.top,width:r.width,height:r.height}};
}
function snapshotDetails(savePaint=false){
 const map=new Map(),sources=[];
 for(const node of detailLeaves(components())){
  const [place,look]=appearance(node);
  if(!map.has(place))map.set(place,new Set());
  map.get(place).add(look);
  if(savePaint)sources.push({place,look,...freezeLeaf(node)});
 }
 map.sources=sources;
 return map;
}
function addGhosts(sources,currentPaint){
 const changed=sources.filter(({place,look})=>!currentPaint.get(place)?.has(look));
 if(!changed.length)return;
 const host=document.getElementById('menuWindow48');
 if(!host)return;
 const box=host.getBoundingClientRect();
 if(!box.width||!box.height)return;
 const sx=host.clientWidth/box.width,sy=host.clientHeight/box.height;
 ghostLayer=document.createElement('div');ghostLayer.setAttribute('aria-hidden','true');ghostLayer.inert=true;
 ghostLayer.setAttribute('data-morph-ghost','');ghostLayer.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:28';
 host.append(ghostLayer);
 for(const {copy,rect,localWidth,localHeight} of changed){
  const layer=document.createElement('div');layer.style.cssText='position:absolute;pointer-events:none';
  Object.assign(layer.style,{left:(rect.left-box.left)*sx+'px',top:(rect.top-box.top)*sy+'px',width:rect.width*sx+'px',height:rect.height*sy+'px',filter:'url(#'+outgoing.id+')'});
  const w=localWidth||rect.width*sx,h=localHeight||rect.height*sy;
  Object.assign(copy.style,{position:'absolute',inset:'0 auto auto 0',width:w+'px',height:h+'px',boxSizing:'border-box',margin:'0',
   transformOrigin:'0 0',transform:'scale('+rect.width*sx/w+','+rect.height*sy/h+')',pointerEvents:'none'});
  layer.append(copy);ghostLayer.append(layer);
 }
 ghostCount=changed.length;paint(outgoing,0,0);
}
// Browser-owned snapshots preserve canvas pixels and shadow DOM without reading
// or duplicating the inventory's thousands of item-decorator elements.
let journalCapture=null;
const transitionCSS=document.createElement('style');
transitionCSS.textContent=`
 [data-tab-ink]{filter:url(#menu-tab-ink)!important}
 html.journal-pass55{view-transition-name:none!important}
 html.journal-pass55::view-transition,html.journal-pass55::view-transition-group(*),html.journal-pass55::view-transition-image-pair(*){pointer-events:none;animation:none!important}
 html.journal-pass55::view-transition-old(*),html.journal-pass55::view-transition-new(*){pointer-events:none;mix-blend-mode:normal;animation:hold-journal-paint55 1s linear infinite!important}
 html.journal-pass55::view-transition-old(*){filter:url(#menu-morph62-out)}
 html.journal-pass55::view-transition-new(*){filter:url(#menu-morph62-in)}
 @keyframes hold-journal-paint55{from,to{opacity:1}}
`;document.head.append(transitionCSS);
function journalGroups(){
 const groups=components().filter(n=>!n.matches('#character45,#playerViewHint,#nativeGameView,[data-shared-window-art]'));
 // Changing a school does not replace its navigation or the housing. Match
 // individual spell rows and report fields only on this small, bounded route.
 if(plan.scope==='magic-content'&&plan.keepFrames){
  return detailLeaves(groups.filter(n=>!n.closest('.magic42-schools,.magic42-tabs,.magic61-tabs')));
 }
 return groups;
}
function markSnapshots(run,side){
 const records=new Map();
 for(const n of journalGroups()){
  if(n.matches(excluded)||n.closest('[data-shared-window-art]'))continue;
  const r=n.getBoundingClientRect();
  if(!r.width||!r.height)continue;
  const key=[n.tagName,Math.round(r.left*2),Math.round(r.top*2),Math.round(r.width*2),Math.round(r.height*2)].join('/');
  // Only cross-compare the leaf-sized school/category controls, never the
  // giant grid or the user's moving world/portrait.
  const matches=plan.scope==='magic-content'&&plan.keepFrames;
  const look=matches?JSON.stringify([n.textContent,n.className?.baseVal??n.className,n.value,n.checked,n.getAttribute('aria-selected'),n.getAttribute('src'),n.style.cssText.replace(/view-transition-name:[^;]+;?/g,'')]):null;
  const prior=side==='in'&&look!==null?run.before.get(key)?.find(x=>x.look===look):null;
  const id='oui55-'+side+'-'+records.size+'-'+run.named.length;
  if(prior)run.stable.textContent+='html.journal-pass55::view-transition-old('+prior.id+'){visibility:hidden} html.journal-pass55::view-transition-new('+id+'){filter:none}';
  if(!records.has(key))records.set(key,[]);
  records.get(key).push({id,look});
  run.named.push({node:n,old:n.style.viewTransitionName});n.style.viewTransitionName=id;
 }
 return records;
}
function unmark(run){
 for(const {node,old} of run.named)node.style.viewTransitionName=old;
 run.named.length=0;
}
function releaseJournalCapture(){
 const run=journalCapture;if(!run)return;
 journalCapture=null;
 unmark(run);run.stable.remove();document.documentElement.classList.remove('journal-pass55');
 if(run.transition)run.transition.skipTransition();
}
function beginJournalCapture(){
 const run={named:[],stable:document.createElement('style'),transition:null,before:null};
 journalCapture=run;document.head.append(run.stable);document.documentElement.classList.add('journal-pass55');
 plan.nativeCapture=true;plan.compare=false;state.phase='empty';run.before=markSnapshots(run,'out');
 const change=()=>{if(journalCapture!==run)return;unmark(run);const fn=pending;pending=null;
  state.phase='dispatching';note('dispatch');state.dispatches++;forwarding=true;
  try{fn?.();}finally{forwarding=false;}
  markSnapshots(run,'in');
 };
 const start=()=>{
  if(journalCapture!==run)return;
  state.phase='entering';state.progress=0;state.phaseDuration=useMenuFogTiming(state.scope)?menuFogDuration:duration;state.hudTiming=true;
  state.incomingCoverage=1;state.outgoingCoverage=0;
  paint(outgoing,0,0);paint(incoming,1,0);started=performance.now();note('entering');raf=requestAnimationFrame(tick);
 };
 const fallback=()=>{
  if(journalCapture!==run)return;
  releaseJournalCapture();plan.nativeCapture=false;
  if(pending){plan.compare=true;queueDispatch();}else phase('entering');
 };
 try{
  run.transition=document.startViewTransition(change);
  run.transition.ready.then(start,fallback);
  run.transition.updateCallbackDone.catch(()=>{if(journalCapture===run)stop();});
  run.transition.finished.catch(()=>{});
 }catch{fallback();}
}
function phase(name){
 clearMasks();refresh();
 // On entry the production HUD clock also owns the simulated native layers.
 targets=current==='hud'&&state.scope==='all'&&name==='entering'?[]:components();
 if(plan?.before && name==='entering'){
  const currentPaint=new Map();
  targets=detailLeaves(targets).filter(node=>{
   const [place,look]=appearance(node);
   if(!currentPaint.has(place))currentPaint.set(place,new Set());
   currentPaint.get(place).add(look);
   return !plan.before.get(place)?.has(look);
  });
  addGhosts(plan.before.sources,currentPaint);
  delete plan.before;
 }
 state.phase=name;state.progress=0;const hudTiming=['inventory','pause','hud'].includes(current);const fullTime=useMenuFogTiming(state.scope)?menuFogDuration:duration;
 state.phaseDuration=!hudTiming&&name==='entering'?fullTime/1.08:fullTime;
 state.hudTiming=hudTiming;started=performance.now();note(name);
 const f=name==='exiting'?outgoing:incoming;
 for(const n of targets)installMask36(n,f,name);
 paint(f,name==='exiting'?0:1,0);
 if(!targets.length&&!ghostCount){if(name==='exiting')queueDispatch();else finish();return;}
 if(reduced.matches){if(name==='exiting'){paint(f,1,1);note('exit-finished');queueDispatch();}else finish();return;}
 raf=requestAnimationFrame(tick);
}
function dispatch(){
 const fn=pending;pending=null;state.phase='dispatching';note('dispatch');state.dispatches++;
 if(plan?.compare&&!reduced.matches)plan.before=snapshotDetails(true);
 forwarding=true;
 try{fn?.();}finally{forwarding=false;}
 if(queuedScene){
  const next=queuedScene;queuedScene=null;clearMasks();state.active=false;
  action(()=>oldScene(next),'scene',{scope:'all'});return;
 }
 // Mask the newly created panel in the same task. Standing navigation and
 // ambient mist are excluded from interior transitions in both phases.
 if(plan?.enter!==false)phase('entering');else finish();
}
function tick(now){
 raf=0;
 const phaseDuration=state.phaseDuration;
 const t=reduced.matches?1:clamp((now-started)/phaseDuration),e=state.hudTiming?hudEase(t):ease(0,1,t);
 state.progress=t;
 if(state.phase==='exiting'){
  state.outgoingCoverage=e;paint(outgoing,e,t);
  if(t>=1){state.phase='empty';note('exit-finished');raf=requestAnimationFrame(dispatch);return;}
 }else if(state.phase==='entering'){
  state.incomingCoverage=1-e;paint(incoming,1-e,t);
  if(ghostCount||plan?.nativeCapture){state.outgoingCoverage=e;paint(outgoing,e,t);}
  if(t>=1){finish();return;}
 }else return;
 raf=requestAnimationFrame(tick);
}
// Tabs commit immediately. Compare the two visible content sets and fade only newly painted pieces.
const tabInk=make('menu-tab-ink',true),tabAnimations=new Set();
let tabFrame=0,swapId=0,inkNodes=[];
function clearTabPaint(){
 ++swapId;cancelAnimationFrame(tabFrame);tabFrame=0;
 for(const a of tabAnimations)a.cancel();tabAnimations.clear();
 for(const n of inkNodes)n.removeAttribute('data-tab-ink');inkNodes=[];
}
function contentPaint(scope){
 const paint=new Map(),scene=document.getElementById('scene-'+current);
 if(!scene)return paint;
 let query;
 if(current==='pause'){
  const detail='#pauseRight>:is(button,label,ul,ol,h2,p,table,.quest-heading,.quest-card),#pauseRight .quest-objective';
  query=scope==='journal-detail'?detail:'.folio59,#pauseSide button,'+detail;
 }
 else if(scope==='magic-content')query='#nativePage .magic28-content button,#nativePage .magic28-content img,#nativePage .magic28-content strong,#nativePage .magic28-content p,#nativePage .magic28-content li,.magic61-category';
 else query='#board,#equipment,#sideStorage65,#forgedCard,#forgedFilters,#nativePage>.magic61-categories,#nativePage>.magic42-panel,#nativePage>.magic42-live-preview,#pauseSide button,#pauseRight button';
 const candidates=[];for(const n of scene.querySelectorAll(query)){if(!n.closest('[hidden],[data-shared-window-art],#unifiedNav44'))contentLeaves(n,candidates);}
 for(const n of outermost(candidates)){
  const r=n.getBoundingClientRect();if(!r.width||!r.height||!visible(n))continue;
  const selected=n.getAttribute('aria-selected')||'';
  const pos=[r.x,r.y,r.width,r.height].map(x=>Math.round(x*2)).join('/');
  const icon=n.getAttribute('src')||n.querySelector('img:not(.selection-outline)')?.getAttribute('src')||'';
  const key=[pos,n.tagName,n.id,n.className,n.dataset.folio,n.textContent,icon,selected].join('|');
  paint.set(key,n);
 }
 return paint;
}
function animateSwitch92(nodes,dx=0,dy=6,durationMs=240,scaleFrom=1){
 if(reduced.matches)return;
 const unique=[...new Set(nodes)].filter(n=>n&&n.isConnected&&visible(n));
 for(const n of unique){
  const from={opacity:0,translate:`${dx}px ${dy}px`};
  const to={opacity:1,translate:'0px 0px'};
  if(scaleFrom!==1){from.scale=String(scaleFrom);to.scale='1';}
  const a=n.animate([from,to],{duration:durationMs,easing:'cubic-bezier(0.22, 1, 0.36, 1)'});
  tabAnimations.add(a);
  a.onfinish=a.oncancel=()=>tabAnimations.delete(a);
 }
}
function routePanels92(kind,scope,nextRoute){
 if(kind==='category'){
  return [...document.querySelectorAll('#nativePage .magic42-rows,#nativePage .magic42-info,#nativePage .magic42-live-preview')];
 }
 if(kind==='journal-page'){
  return [document.getElementById('pauseRight')];
 }
 if(nextRoute===0){
  return [...document.querySelectorAll('#backpack>#board,#backpack>#sideStorage65,#backpack>#equipment,#backpack>#characterIdentity,#backpack>.side-stats,#backpack>#referenceControls34,#backpack>#conceptInventoryChrome62,#backpack>#conceptInventoryFooterFinials86')];
 }
 if(nextRoute===1){
  return [...document.querySelectorAll('#nativePage>.magic61-categories,#nativePage>.magic42-panel,#nativePage>.magic42-live-preview,#nativePage>#magicChrome86,#backpack>#referenceControls34')];
 }
 if(nextRoute===2||nextRoute===3){
  return [document.getElementById('nativePage')];
 }
 if(nextRoute===4||nextRoute===5){
  return [document.querySelector('#scene-pause .pause-shell')];
 }
 return [];
}
function swapLocal(fn,kind,options){
 clearTabPaint();
 const token=swapId,scope=options.scope||(kind==='category'?'magic-content':'inventory-content');
 const route=window.OuroborosUnified44?.activeIndex(),instant=options.instant||reduced.matches;
 const before=instant?null:contentPaint(scope);
 forwarding=true;
 try{fn();}finally{forwarding=false;}
 if(instant)return true;
 // Folios and the equipment layout settle in their MutationObservers before the first paint.
 tabFrame=requestAnimationFrame(()=>{
  if(token!==swapId)return;
  const next=window.OuroborosUnified44?.activeIndex();
  const dir=options.dir||(next>=0&&route>=0&&next!==route?Math.sign(next-route):1);
  const panels=routePanels92(kind,scope,next).filter(n=>n&&visible(n));
  const painted=contentPaint(scope),changed=[...painted].filter(([key])=>!before.has(key)).map(([,node])=>node);
  if(!panels.length&&!changed.length)return;
  state.last=kind;state.scope=scope;state.transitions++;
  const fog=state.fog==='black';
  if(panels.length){
   const dx=kind==='category'?0:kind==='journal-page'?10:dir*14;
   const dy=kind==='category'?7:kind==='journal-page'?3:4;
   const ms=kind==='category'?220:kind==='journal-page'?230:260;
   animateSwitch92(panels,dx,dy,ms);
  }else{
   const ms=fog?menuFogDuration:220;
   animateSwitch92(changed,dir*10,3,ms);
  }
  if(fog&&changed.length){
   const ms=menuFogDuration;
   inkNodes=changed;for(const n of changed)n.setAttribute('data-tab-ink','');
   const start=performance.now();
   function tickInk(now){
    if(token!==swapId)return;
    const t=clamp((now-start)/ms);paint(tabInk,1-hudEase(t),t);
    if(t<1)tabFrame=requestAnimationFrame(tickInk);else{for(const n of inkNodes)n.removeAttribute('data-tab-ink');inkNodes=[];}
   }
   tickInk(start);
  }
 });
 return true;
}
function action(fn,kind='action',options={}){
 if(forwarding){fn();return true;}
 const local=['unified-tab','tab','category','journal-page'].includes(kind);
 if(local&&(options.instant||!state.active||['unified-tab','tab','category','journal-page','replay'].includes(state.last))){
  if(state.active)stop();
  return swapLocal(fn,kind,options);
 }
 const interior=['inventory','pause'].includes(current);
 if(state.fog==='off'||reduced.matches||(document.documentElement.dataset.interiorMotion==='off' && (options.interior || (interior&&!options.cinematic)))){
  clearTabPaint();
  forwarding=true;
  try{fn();}finally{forwarding=false;}
  if(!reduced.matches&&!options.instant){
   requestAnimationFrame(()=>{
    if(kind==='scene'){
     const sceneNode=document.getElementById('scene-'+current);
     if(sceneNode)animateSwitch92([sceneNode],0,7,270);
    }else if(kind==='modal-open'||options.scope==='modal'){
     const pop=document.getElementById('popup');
     if(pop&&!pop.hidden)animateSwitch92([pop],0,6,220,0.97);
    }else if(options.scope==='main-panel'){
     const load=document.getElementById('mainLoad');
     if(load&&!load.hidden)animateSwitch92([load],14,0,240);
    }
   });
  }
  const target=typeof options.focus==='function'?options.focus():options.focus;
  if(visible(target)&&target.isConnected)target.focus({preventScroll:true});
  return true;
 }
 if(state.active&&state.last==='replay'&&['unified-tab','tab','category'].includes(kind))stop();
 if(state.active&&plan?.journalPanels&&['unified-tab','tab','category'].includes(kind))stop();
 if(state.active){
  if(kind==='tab'||kind==='category'||kind==='unified-tab'){
   // Navigation is replaceable; purchases, confirmations and terminal actions are not.
   if(!['tab','category','unified-tab'].includes(state.last))return true;
   if(state.phase==='exiting'||state.phase==='empty'){
    pending=fn;state.last=kind;
    const nextScope=options.scope||(kind==='tab'?'inventory-content':'magic-content');
    if(plan.compare){
     state.scope=plan.scope=nextScope;plan.keepFrames=options.keepFrames!==false;
     return true;
    }
    const geometryChanges=options.keepFrames===false&&plan.keepFrames!==false;
    if(state.scope!==nextScope||geometryChanges){
     delete plan.before;state.scope=plan.scope=nextScope;plan.keepFrames=plan.keepFrames!==false&&options.keepFrames!==false;
     const f=outgoing,progress=state.progress;clearMasks();targets=components();
     for(const n of targets)installMask36(n,f,'exiting');
     paint(f,state.outgoingCoverage??0,progress);
    }
    return true;
   }
   cancelAnimationFrame(raf);raf=0;finish();
  }else return true;
 }
 const scope=({tab:'inventory-content',category:'magic-content','journal-page':'journal-content'})[kind]||'all';
 actionToken++;plan={scope,exit:true,enter:true,...options};state.scope=plan.scope;
 // Local routes switch once, with outgoing and incoming paint determined
 // from their actual positions. Shared controls never get an outgoing mask.
 plan.compare=['unified-content','inventory-content','journal-content','journal-detail','magic-content','main-panel','modal'].includes(plan.scope);
 if(plan.compare)plan.exit=false;
 state.active=true;state.last=kind;state.transitions++;pending=fn;screen.setAttribute('aria-busy','true');
 if(plan.journalPanels&&!reduced.matches&&typeof document.startViewTransition==='function')beginJournalCapture();
 else if(plan.exit===false)queueDispatch();else phase('exiting');return true;
}
function highlightTab(tab){
 const index=['INVENTORY','MAGIC','PERK TREE','MAP'].indexOf(tab);
 [...document.querySelectorAll('#inventoryTabs>button')].forEach((b,i)=>{b.classList.toggle('active',i===index);b.setAttribute('aria-selected',String(i===index));});
 window.OuroborosTabWater62?.decorate();
}
const oldTabs=renderInvTabs;let previousTab=invTab;
renderInvTabs=function(){
 if(forwarding){oldTabs();previousTab=invTab;refresh();return;}
 const requested=invTab;
 if(requested!==previousTab){const order=['INVENTORY','MAGIC','PERK TREE','MAP'],dir=Math.sign(order.indexOf(requested)-order.indexOf(previousTab))||1;invTab=previousTab;highlightTab(requested);action(()=>{invTab=requested;oldTabs();previousTab=invTab;refresh()},'tab',{journalPanels:true,dir,instant:false});}
 else if(state.active&&(state.last==='tab'||state.last==='category')){highlightTab(requested);action(()=>{invTab=requested;oldTabs();previousTab=requested;refresh()},'tab',{journalPanels:true});}
 else {oldTabs();refresh();}
};
const oldPause=renderPause;let previousPause=[pauseTab,pausePage];
renderPause=function(){
 if(forwarding){oldPause();previousPause=[pauseTab,pausePage];refresh();return;}
 const next=[pauseTab,pausePage],changed=next[0]!==previousPause[0]||next[1]!==previousPause[1];
 if(changed&&current==='pause'){
  const scope=next[0]===previousPause[0]?'journal-detail':'journal-content';
  [...document.querySelectorAll('#pauseTabs>button')].forEach((b,i)=>{const selected=['JOURNAL','GENERAL STATS','SYSTEM'][i]===next[0];b.classList.toggle('active',selected);b.setAttribute('aria-selected',String(selected));});
  if(scope==='journal-detail')for(const b of document.querySelectorAll('#pauseSide>button')){const selected=b.textContent.trim()===next[1];b.classList.toggle('active',selected);b.setAttribute('aria-selected',String(selected));}
  [pauseTab,pausePage]=previousPause;action(()=>{[pauseTab,pausePage]=next;oldPause();previousPause=next;refresh()},'journal-page',{scope});
 }else{oldPause();previousPause=next;refresh();}
};
const oldScene=showScene;
showScene=function(name){
 const shared=['inventory','pause'].includes(current)&&['inventory','pause'].includes(name);
 if(forwarding){
  if(state.active&&name!==current&&state.scope!=='all'&&!(shared&&state.scope==='unified-content')){queuedScene=name;return;}
  return oldScene(name);
 }
 if(name!==current&&['inventory','pause'].includes(current)&&!shared&&document.documentElement.dataset.interiorMotion==='off'){clearTabPaint();oldScene(name);return;}
 if(name!==current)action(()=>oldScene(name),shared?'unified-tab':'scene',shared?{scope:'unified-content',journalPanels:current==='inventory'||name==='inventory'}:{interior:['inventory','pause'].includes(name),cinematic:['main','loading','intro'].includes(name)});
};
const oldPopup=popup;
popup=function(title,text,onYes){
 const open=()=>{popupOrigin=document.activeElement;oldPopup(title,text,onYes);document.getElementById('popupNo')?.focus({preventScroll:true});};
 if(forwarding)return open();
 return action(open,'modal-open',{scope:'modal',exit:visible(document.getElementById('popup'))});
};
function buttonPlan(button){
 if(button.matches('[data-main="load"]'))return{scope:'main-panel',exit:visible(document.getElementById('mainLoad')),enter:!visible(document.getElementById('mainLoad')),focus:()=>visible(document.getElementById('mainLoad'))?document.querySelector('#mainSaves button'):button};
 if(button.id==='loadBack')return{scope:'main-panel',enter:false,focus:()=>document.querySelector('[data-main="load"]')};
 if(button.matches('[data-main="new"],[data-main="quit"]'))return{scope:'modal',exit:false};
 const modal=button.closest('#popup');
 if(modal)return{scope:'modal',focus:modal.classList.contains('actions34')?null:()=>modal.hidden?popupOrigin:null};
 if(button.matches('#magic62-forget,#magic62-archive'))return{scope:'modal',exit:false};
 // Render/category wrappers already know precisely which content is changing.
 // Browsing rows, sorting, favourites and settings do not dissolve a menu.
 return null;
}
document.addEventListener('click',e=>{
 if(forwarding)return;
 const button=e.target.closest('#screen button');if(!button||button.disabled)return;
 if(state.active&&!button.matches('#unifiedNav44 button,#inventoryTabs>button,#tabLeft,#tabRight,.magic61-category,.magic61-trigger')){e.preventDefault();e.stopImmediatePropagation();return;}
 const next=buttonPlan(button);if(!next)return;
 // When fog is off (smooth fade mode) or interior motion is off, never cancel and
 // recursively re-invoke button.click() — Chromium's click-in-progress flag would
 // silently discard programmatic .click() calls from Escape/Enter key handlers.
 if(state.fog==='off'||reduced.matches||(document.documentElement.dataset.interiorMotion==='off'&&['inventory','pause'].includes(current))){
  queueMicrotask(()=>{
   if(!reduced.matches&&!next.instant){
    requestAnimationFrame(()=>{
     if(next.scope==='modal'){
      const pop=document.getElementById('popup');
      if(pop&&!pop.hidden)animateSwitch92([pop],0,6,220,0.97);
     }else if(next.scope==='main-panel'){
      const load=document.getElementById('mainLoad');
      if(load&&!load.hidden)animateSwitch92([load],14,0,240);
     }
    });
   }
   if(next.focus){const target=typeof next.focus==='function'?next.focus():next.focus;if(visible(target)&&target.isConnected)target.focus({preventScroll:true});}
  });
  return;
 }
 e.preventDefault();e.stopImmediatePropagation();action(()=>button.click(),'button',next);
},true);
document.addEventListener('keydown',e=>{
 if(forwarding||e.target.matches?.('input,select,textarea'))return;
 if(state.active&&e.key==='Escape')finishImmediately();
 if(state.active&&!['ArrowLeft','ArrowRight','Tab'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();return;}
 if(e.key!=='Escape')return;
 const pop=document.getElementById('popup'),load=document.getElementById('mainLoad');
 if(visible(pop)){
  e.preventDefault();e.stopImmediatePropagation();
  const noBtn=document.getElementById('popupNo');
  if(noBtn){noBtn.click();}
  else{pop.hidden=true;const veil=document.getElementById('veil');if(veil)veil.hidden=true;}
 }
 else if(current==='main'&&visible(load)){e.preventDefault();e.stopImmediatePropagation();document.getElementById('loadBack')?.click();}
},true);
function replay(){if(state.fog!=='black'||reduced.matches)return;if(current==='loading'&&window.OuroborosLoadingReveal42){OuroborosLoadingReveal42.replay();return;}action(()=>{},'replay')}
const oldTools=drawTools;drawTools=function(){oldTools();if(!supported(current))return;const buttons=[...document.querySelectorAll('#tools button')];if(current==='main')for(const button of buttons){if(button.textContent==='Show saves')button.onclick=()=>{if(!visible(document.getElementById('mainLoad')))document.querySelector('[data-main="load"]').click();};if(button.textContent==='Close saves')button.onclick=()=>{if(visible(document.getElementById('mainLoad')))document.getElementById('loadBack').click();};}let b=buttons.find(n=>n.textContent.includes('Replay fog')||n.textContent.includes('Replay menu fog'));if(!b){b=document.createElement('button');document.getElementById('tools').append(b)}b.textContent='Replay menu fog morph';b.onclick=replay;b.dataset.fogReplay='true';};
const picker=document.createElement('label');picker.className='main-text-picker60';picker.textContent='Tab motion ';
const choice=document.createElement('select');choice.id='fogStyle62';choice.setAttribute('aria-label','Tab transition');
choice.add(new Option('Smooth fade','off'));picker.append(choice); // R77: no mist controls.
function setFog(value){
 if(state.active)finishImmediately();clearTabPaint();state.fog='off';choice.value=state.fog;
 document.documentElement.dataset.menuFog=state.fog;
 window.dispatchEvent(new Event('ouroboros-fog-setting'));
 try{localStorage.setItem('ouroboros-tab-motion',state.fog);}catch{}
}
let saved='off';try{saved=localStorage.getItem('ouroboros-tab-motion')||'off';}catch{}
setFog(saved);choice.onchange=()=>setFog(choice.value);
window.addEventListener('resize',finishImmediately);document.addEventListener('visibilitychange',()=>{if(document.hidden)finishImmediately()});
window.OuroborosMorph62={rendererInfo:()=>({inventory:'journal-svg',snapshots:!!journalCapture,active:targets.length}),timing:{exit:duration,entry:entryDuration,journal:menuFogDuration,hud:Math.round(duration*3.5),journalCurve:hudEase,curve:t=>ease(0,1,clamp(t))},local(id,force=false){const f=make(id,true);return{paint(node,progress){if(state.fog!=='black'||reduced.matches||node.closest('[data-morph-component]'))return;node.style.filter=`url(#${id})`;paint(f,1-clamp(progress),clamp(progress));},clear(node){if(node.style.filter.includes(id))node.style.removeProperty("filter");}};},state,run:replay,stop,action,isForwarding:()=>forwarding,setFog,seek(fraction){cancelAnimationFrame(raf);const now=performance.now();started=now-clamp(fraction)*state.phaseDuration;tick(now);cancelAnimationFrame(raf);raf=0;},finishExit(){if(state.phase==='exiting'){cancelAnimationFrame(raf);started=performance.now()-state.phaseDuration;tick(performance.now());}},finishEntry(){if(state.phase==='entering'){cancelAnimationFrame(raf);started=performance.now()-state.phaseDuration;tick(performance.now());}}};drawTools();
})();
