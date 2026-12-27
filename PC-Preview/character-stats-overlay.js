/* Full character statistics are always visible. All art keeps its aspect ratio. */
(()=>{'use strict';
 let stage,bag,resolveReady,identity,lastIdentity;
 const ready=new Promise(resolve=>resolveReady=resolve);
 // Retain the old interface for menu/input integrations without a hidden modal.
 const api=window.OuroborosStatsOverlay={ready,get active(){return false;},open:()=>false,close:()=>false,toggle:()=>false,paintIdentity};
 function paintIdentity(data){
  lastIdentity=data;if(!identity)return;
  const write=(id,value)=>{document.getElementById(id).textContent=String(value??'');};
  identity.setAttribute('aria-label',(data.name||'Character')+' details');
  write('characterIdentityName',data.name?.toLowerCase().replace(/(^|\s)\S/g,v=>v.toUpperCase()));
  write('characterIdentityRace',data.race);write('characterIdentityLevel','Level '+data.level);
  const portrait=document.getElementById('characterIdentityPortrait');
  if(data.portrait){if(portrait.getAttribute('src')!==data.portrait)portrait.src=data.portrait;portrait.alt=(data.name||'Selected character')+' portrait';}
  else portrait.removeAttribute('src');
  portrait.hidden=!data.portrait;document.getElementById('characterIdentityPending').hidden=!!data.portrait;
  for(const key of ['health','magicka','stamina']){
   const value=Number.isFinite(data[key])?String(Math.round(data[key])):'—';
   const max=Number.isFinite(data.maximum?.[key])?String(Math.round(data.maximum[key])):null;
   const display=max&&value!=='—'?value+' / '+max:value;
   write('characterIdentityValue-'+key,display);
   const row=document.getElementById('characterIdentityPool-'+key),label=key[0].toUpperCase()+key.slice(1);
   row.setAttribute('aria-label',label+' '+display);
   row.title=max?value+' / '+max:'';
  }
  for(const key of ['armor','damage','carry','fire','frost','shock','poison','regen_health','regen_magicka','regen_stamina','gold'])write('characterIdentityStat-'+key,key==='carry'?String(data[key]??'—').replace(/\s*\/\s*/g,' / '):data[key]??'—');
  const current=data.experience?.current,required=data.experience?.required,valid=Number.isFinite(current)&&Number.isFinite(required)&&required>0;
  const track=document.getElementById('characterIdentityXP'),caption=document.getElementById('characterIdentityXPText');
  track.hidden=caption.hidden=!valid;
  if(valid){
   const filled=Math.max(0,Math.min(required,current));
   track.setAttribute('aria-valuenow',String(filled));track.setAttribute('aria-valuemax',String(required));
   document.getElementById('characterIdentityXPFill').style.width=(filled/required*100)+'%';
   caption.textContent='XP '+Math.round(current)+' / '+Math.round(required);
  }else{
   track.removeAttribute('aria-valuenow');track.removeAttribute('aria-valuemax');
   document.getElementById('characterIdentityXPFill').style.width='0';caption.textContent='';
  }
 }
 function init(){
  stage=document.getElementById('invCanvas');bag=document.getElementById('backpack');
  const housing=document.getElementById('forgedHousing'),card=document.getElementById('forgedCard'),party=bag?.querySelector('.side-stats');
  if(!housing||!card||!party){resolveReady();return;}
  // An identity 3D transform combined with the figure's drop shadow makes
  // Chromium rasterize the resting art at an intermediate, reduced scale.
  // Keep its ordinary 2D pan at rest; the original rotation remains in charge
  // as soon as either viewing angle changes. The source and shadow are intact.
  const figure=document.getElementById('character45');
  if(figure){
   const syncFlatPose=()=>{
    const angle=key=>parseFloat(figure.style.getPropertyValue(key))||0;
    const flat=String(angle('--yaw46')===0&&angle('--pitch46')===0);
    if(figure.dataset.flatPose!==flat)figure.dataset.flatPose=flat;
   };
   new MutationObserver(syncFlatPose).observe(figure,{attributes:true,attributeFilter:['style']});
   syncFlatPose();
  }
  // The full sheet fits beneath the tray; the character and equipment stay visible.
  identity=document.createElement('section');identity.id='characterIdentity';bag.append(identity);
  const add=(tag,id,parent=identity)=>{const n=document.createElement(tag);n.id=id;parent.append(n);return n;};
  const portraitFrame=add('div','characterIdentityPortraitFrame');
  const portrait=add('img','characterIdentityPortrait',portraitFrame);portrait.draggable=false;portrait.hidden=true;
  add('span','characterIdentityPending',portraitFrame).textContent='Portrait pending';
  const pools=add('div','characterIdentityPools');
  for(const key of ['health','magicka','stamina']){
   const row=add('div','characterIdentityPool-'+key,pools);row.setAttribute('data-resource',key);
   const icon=add('img','characterIdentityIcon-'+key,row);icon.alt='';icon.draggable=false;
   icon.src='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r60/sigil-'+key+'.png';
   add('span','characterIdentityLabel-'+key,row).textContent=key[0].toUpperCase()+key.slice(1);
   add('b','characterIdentityValue-'+key,row).textContent='—';
  }
  add('h2','characterIdentityName');add('p','characterIdentityRace');add('p','characterIdentityLevel');
  const xp=add('div','characterIdentityXP');xp.setAttribute('role','progressbar');xp.setAttribute('aria-label','Level experience');xp.setAttribute('aria-valuemin','0');
  add('i','characterIdentityXPFill',xp);add('p','characterIdentityXPText');
  const groups=[
   ['Equipment',[['armor','Armor','r60/stat-armor.png'],['damage','Damage','r60/stat-damage.png'],['carry','Carry Slots','r60/stat-carry.png']]],
   ['Resists',['fire','frost','shock','poison'].map(key=>[key,key[0].toUpperCase()+key.slice(1),'r50/original-'+key+'.png'])],
   ['Regen',['health','magicka','stamina'].map(key=>['regen_'+key,key[0].toUpperCase()+key.slice(1)+' regen.','r50/original-regen_'+key+'.png'])],
   ['Gold',[['gold','Gold','r60/coins.png']]]];
  for(const [group,entries] of groups){const host=add('div','characterIdentity'+group);host.className='identity-stat-group';
   for(const [key,label,path] of entries){const row=add('div','characterIdentityRow-'+key,host);row.setAttribute('data-stat',key);row.title=key.startsWith('regen_')?label.replace('regen.','regeneration'):label;
    const icon=add('img','characterIdentityStatIcon-'+key,row);icon.alt='';icon.src='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/'+path;
    add('span','characterIdentityStatLabel-'+key,row).textContent=label;add('b','characterIdentityStat-'+key,row).textContent='—';
   }
  }
  if(lastIdentity)paintIdentity(lastIdentity);window.OuroborosStats52?.sync();
  card.hidden=true;
  const filters=document.getElementById('forgedFilters');if(filters){filters.hidden=true;filters.inert=true;}
  const shellLeft=-76.9333333333333,shellTop=-40,shellWidth=1642.9333333333333,shellHeight=865,leftReach=10-shellLeft;
  const canvas=document.createElement('canvas');canvas.width=2465;canvas.height=1298;canvas.setAttribute('aria-hidden','true');housing.append(canvas);
  let generation=0;
  async function paint(){
   const current=++generation,books=window.OuroborosBookCovers;
   const cover=await books.load();if(current!==generation)return;
   const c=canvas.getContext('2d');c.setTransform(canvas.width/shellWidth,0,0,canvas.height/shellHeight,canvas.width/shellWidth*leftReach,0);c.clearRect(-leftReach,0,shellWidth,shellHeight);
   books.drawMaterial(c,cover,{x:-leftReach,y:0,w:shellWidth,h:shellHeight},{surface:'wide'});
   canvas.dataset.bookCover=books.get();canvas.dataset.brightness='1';canvas.dataset.fit='single-material-sample';canvas.dataset.surfaceRole='wide';
   const modern=window.OuroborosModernARPG;
   if(modern){
    const a=modern.manifest.arch,t=modern.archTransform();
    c.save();c.beginPath();
    a.openingLeft.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](t.x-10+x*t.scale,t.y-shellTop+y*t.scale));
    [...a.openingRight].reverse().forEach(([x,y])=>c.lineTo(t.x-10+x*t.scale,t.y-shellTop+y*t.scale));
    c.closePath();c.clip();c.clearRect(-leftReach,0,shellWidth,shellHeight);c.restore();
    canvas.dataset.aperture='live-world';canvas.dataset.apertureTransform=JSON.stringify(t);
   }
  }
  api.repaint=paint;
  window.OuroborosBookCovers.subscribe(paint);
  new MutationObserver(()=>paint().catch(e=>window.__previewFailure?.(e.message))).observe(document.documentElement,{attributes:true,attributeFilter:['data-weathered-finish']});
  // The paperdoll is a CSS background, so waiting for document.images does not
  // establish capture readiness. Decode that exact source before publishing it.
  async function characterReady(){
   if(!figure)return;
   const url=/url\(["']?(.*?)["']?\)/.exec(getComputedStyle(figure,'::before').backgroundImage)?.[1];
   if(!url)return;
   const art=new Image();art.src=url;await art.decode();
  }
  Promise.all([paint(),characterReady()]).then(resolveReady).catch(e=>{window.__previewFailure?.('Cannot load character panel: '+e.message);resolveReady();});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
