
'use strict';
const DATA=JSON.parse(document.getElementById('embedded').textContent),A=DATA.assets,$=id=>document.getElementById(id);
//165 total cells,88 initially usable and77 padlocked. No scrolling or pages.
const inventoryCapacity=Object.freeze({columns:11,startingRows:15,totalRows:15,visibleRows:15,baseCells:88,totalCells:165,perInvestment:4});
const inventoryBaseCells=inventoryCapacity.baseCells;
const inventoryTotalCells=inventoryCapacity.totalCells;
const assetURLs={};
Object.entries(A).forEach(([name,url])=>assetURLs[name]=new URL(url,document.baseURI).href);
function inventoryMaterial(name){
 return DATA.weatheredInventory?.[name]||'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/'+name;
}
function asset(name){return name.startsWith('r60/')?inventoryMaterial(name):assetURLs[name]||''}
document.documentElement.dataset.weatheredFinish=DATA.weatheredFinish||'silver';
// Fix36 scrollbar assets, shared with the compiled AS2 decorations.
document.documentElement.style.setProperty('--fix36-scroll-thumb','url("'+asset('ouroboros_scroll_thumb_v036.png')+'")');
document.documentElement.style.setProperty('--fix36-scroll-track','url("'+asset('ouroboros_scroll_track_v036.png')+'")');

for(const [property,name] of Object.entries({"--fix26-main-load":"fix26_main_load.svg","--fix26-loading-outer":"fix26_loading_outer.svg","--fix26-loading-level":"fix26_loading_level.svg","--fix26-loading-location":"fix26_loading_location.svg","--fix26-inventory-board":"fix26_inventory_board.svg","--fix26-inventory-stats":"fix26_inventory_stats.svg","--fix26-native-page":"fix26_native_page.svg","--fix26-native-detail":"fix26_native_detail.svg","--fix26-quest-gallery":"fix26_quest_gallery.svg"}))document.documentElement.style.setProperty(property,'url("'+asset(name)+'")');

const sheet=document.createElement('style');sheet.textContent="@font-face{font-family:OuroborosPreview;src:url('"+asset('CAROLING.TTF')+"')}";document.head.append(sheet);
for(const [v,n] of Object.entries({'--frame':'fix33_equipment_logical.svg','--plate':'ouroboros_tab_plate_v024.png','--leather':'ouroboros_folio_leather_v033.png','--equipment':'ouroboros_equipment_rune_brown.png','--gauge':'ouroboros_gauge_fill.png','--prompt':'prompt_plate.svg','--selection':'selection_plate.svg','--rail-h':'ornate_rail_h.svg','--rail-v':'ornate_rail_v.svg','--thumb':'scroll_thumb.svg','--well':'journal_well.svg','--xp-pearl':'ouroboros_pearl_blue_fill.png','--inventory-xp-frame':'fix24_inventory_xp_frame.svg','--hud-xp-frame':'fix23_hud_xp_frame.svg','--loading-xp-frame':'fix23_loading_xp_frame.svg','--grid-lattice':'fix33_grid_lattice.svg','--locked-cell-art':'fix18_locked_cell.svg','--divider-vine':'ouroboros_vine_rail.png','--divider-leaf':'ouroboros_grape_leaf_centre.png','--equipment-ring':'ouroboros_compass_dial_frame.png','--worn-metal':'ouroboros_worn_metal_face.png','--socket-vignette':'ouroboros_socket_vignette.png'}))document.documentElement.style.setProperty(v,'url("'+asset(n)+'")');
// Fix32: material PNGs already contain the final palette.
document.querySelectorAll('[data-asset]').forEach(e=>e.src=asset(e.dataset.asset));
for(const q of DATA.questEmblems){
 const card=document.createElement('div');card.className='quest-card';card.dataset.quest=q.label;
 const img=document.createElement('img');img.src=asset('quest_'+q.label+'.svg');img.alt=q.name+' original quest knotwork';
 const heading=document.createElement('h2');heading.textContent=q.name;card.append(img,heading);$('questGallery').append(card);
}

$('mainArt').innerHTML=DATA.mainSVG.replace(/@([a-z0-9_]+)/g,(_,k)=>asset(k));

// Fix35: accessible native-label stand-ins retain their original click handlers;
// visible lettering comes only from the three production baked image layers.
function engraveButton(b,key){
 if(key==='perk_tree')key='skill_tree';
 if(b.dataset.engraved===key)return;
 b.dataset.engraved=key;b.classList.add('engraved-button');
 b.setAttribute('aria-label',b.textContent.trim());b.textContent='';
 for(const [kind,suffix] of [['normal',''],['pressed','_hover'],['glow','_glow']]){
  const img=document.createElement('img');img.className='engraved-'+kind;
  img.src=asset('ouroboros_label_'+key+suffix+'_v035.png');img.alt='';img.setAttribute('aria-hidden','true');b.append(img);
 }
 const fitPress=()=>b.style.setProperty('--press-shift',Math.min(b.clientWidth/800,b.clientHeight/200)*4+'px');
 new ResizeObserver(fitPress).observe(b);fitPress();
 b.addEventListener('pointerdown',()=>b.classList.add('held'));
 b.addEventListener('pointerup',()=>b.classList.remove('held'));
 b.addEventListener('pointerleave',()=>b.classList.remove('held'));
 b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')b.classList.add('held')});
 b.addEventListener('keyup',()=>b.classList.remove('held'));
 b.addEventListener('blur',()=>b.classList.remove('held'));
 b.addEventListener('click',()=>{
  const glow=b.querySelector('.engraved-glow'),alpha=Number(getComputedStyle(glow).opacity);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)glow.animate([{opacity:Math.min(1,alpha+.28)},{opacity:alpha}],{duration:240});
 });
}
function refreshEngravings(){
 document.querySelectorAll('.main-actions button').forEach(b=>engraveButton(b,b.dataset.main==='new'?'new_game':b.dataset.main));
 for(const id of ['inventoryTabs','pauseTabs'])$(id).querySelectorAll('button').forEach(b=>engraveButton(b,b.textContent.trim().toLowerCase().replaceAll(' ','_')));
}
const questSamples=[
 ['Main','Before the Storm','Talk to the Jarl of Whiterun','Riverwood is in danger. The Jarl needs to hear what happened at Helgen.'],
 ['Main','Bleak Falls Barrow','Retrieve the Dragonstone','Farengar has asked for an ancient stone tablet from Bleak Falls Barrow.'],
 ['MagesGuild','Good Intentions','Speak with Quaranir','Ancano interrupted my conversation with Tolfdir to insist that I speak with someone claiming to be from the Psijic Order, who is waiting in the Arch-Mage’s quarters in the College.'],
 ['ThievesGuild','Loud and Clear','Speak to Brynjolf','Sample journal entry for the Thieves Guild.'],
 ['DarkBrotherhood','Innocence Lost','Speak to Aventus Aretino','Sample journal entry for the Dark Brotherhood.'],
 ['Companion','Take Up Arms','Speak to Kodlak Whitemane','Sample journal entry for the Companions.'],
 ['Favor','A Few Words with You','Speak to the quest giver','Sample favor entry.'],
 ['Daedric','The Black Star','Visit the Shrine of Azura','Sample Daedric journal entry.'],
 ['Misc','The Golden Claw','Find the owner of the Golden Claw','A strange claw may be the key to a forgotten door.'],
 ['Misc','Miscellaneous','Speak to the people of Whiterun','Explore the holds and discover work along the road.'],
 ['CivilWar','Joining the Legion','Speak to General Tullius','Sample Civil War entry; both original faction ornaments are retained.'],
 ['DLC01','Awakening','Investigate Dimhollow Crypt','Sample Dawnguard entry; the two distinct original ornaments are retained.'],
 ['DLC02','Dragonborn','Read the cultists’ orders','Sample Dragonborn journal entry.']
];
function questSample(){return questSamples.find(q=>q[1]===pausePage)||questSamples[0]}

let current='main',pauseTab='JOURNAL',pausePage='Before the Storm',invTab='INVENTORY',investments=0,selectedSave=0,toastTimer,dialogueLine=0,resources=[.86,.61,.78];
let promptDevice='keyboard';
function updatePrompts(){
 if(window.updateOuroborosTabPrompts)window.updateOuroborosTabPrompts();
 document.querySelectorAll('.key[data-gamepad]').forEach(e=>{
  const pad=promptDevice==='gamepad';e.textContent=pad?e.dataset.gamepad:e.dataset.keyboard;
  if(pad)e.dataset.padFace=e.dataset.gamepad;else delete e.dataset.padFace;
  e.style.color=pad?'':'#ffffff';
  e.setAttribute('aria-label',(pad?'Controller ':'Key ')+e.textContent);
 });
}
function setPromptDevice(device){
 if(promptDevice===device)return;
 promptDevice=device;$('promptMode').value=device;updatePrompts();sendHUD();
}
$('promptMode').onchange=()=>setPromptDevice($('promptMode').value);
const screens=[['main','Main menu'],['inventory','Inventory'],['dialogue','Dialogue'],['hud','HUD'],['pause','Pause / journal'],['questart','Quest emblems'],['loading','Loading'],['messages','Messages']];
const hints={questart:'11 original quest ornament pairs · Select a pair to open its journal sample.',main:'Click Continue, New Game, Load or Quit.',inventory:`${inventoryCapacity.columns} × ${inventoryCapacity.totalRows} board · ${inventoryBaseCells} starting slots · ${inventoryTotalCells-inventoryBaseCells} locked · D-pad navigates; right stick rotates.`,dialogue:'Select a reply · Scroll the choices while the frame stays anchored.',hud:'Bottom-left Silver Resources HUD · Adjust resources/maxes/shout/enchantment, press D-Down (ArrowDown) to switch potions or X to drink.',pause:'Switch Journal / General Stats / System · Try Load and MCM.',loading:'Transparent containers · Change the location and level progress.',messages:'Click the framed Enter / Tab controls.'};
// Fix31: describe the actual renderer used by each retained scene.
const previewFidelity={
 main:'Native menu simulation · Sample saves and controls',
 inventory:'Native inventory simulation · Sample items and controls',
 dialogue:'Production subtitle panel · Simulated choices · Sample dialogue',
 hud:'Production HUD · Sample values · Same pending-model fallback as the game',
 pause:'Native journal / MCM simulation · Sample quests and settings',
 questart:'Exported quest artwork · Gallery view',
 loading:'Native loading-layout simulation · Sample model and location',
 messages:'Native message simulation · Sample message and controls'
};
function updateFidelityNote(){const note=$('runtimeFidelity');if(note)note.textContent=previewFidelity[current]||'';}
function showScene(name){
 if(current==='hud'&&name!=='hud')$('hudRuntime').contentWindow?.ouroborosHide?.();
 if(name==='hud'&&current!=='hud'){
  const fog=document.documentElement.dataset.menuFog==='black';
  hudPacket.hudReveal={generation:++hudEntry,start:0,duration:fog?(window.OuroborosMorph62?.timing.hud??900):900,fog};
 }
 current=name;screens.forEach(([key])=>{$('scene-'+key).hidden=key!==name;document.querySelector('[data-screen="'+key+'"]').setAttribute('aria-pressed',key===name)});$('screenHint').textContent=hints[name];updateFidelityNote();$('popup').hidden=$('veil').hidden=true;drawTools();if(name==='dialogue')startDialogue();if(name==='hud')sendHUD();fit();}
for(const [key,label] of screens){const b=document.createElement('button');b.textContent=label;b.dataset.screen=key;b.setAttribute('aria-pressed',key==='main');b.onclick=()=>showScene(key);$('screenNav').append(b)}
function fit(){const box=$('viewport'),w=box.clientWidth,h=box.clientHeight,s=Math.min(w/1280,h/720);$('screen').style.transform='translate('+((w-1280*s)/2)+'px,'+((h-720*s)/2)+'px) scale('+s+')'}
new ResizeObserver(fit).observe($('viewport'));window.addEventListener('resize',fit);
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('viewer').requestFullscreen()}catch(e){notify('Fullscreen is unavailable here. Open the HTML file in a browser.')}};
document.addEventListener('fullscreenchange',()=>{$('viewport').style.width=document.fullscreenElement?'min(100vw, 177.777vh)':'';$('viewport').style.maxHeight=document.fullscreenElement?'100vh':'';$('fullscreen').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';fit()});
$('helpButton').onclick=()=>{$('help').hidden=!$('help').hidden;$('helpButton').setAttribute('aria-expanded',!$('help').hidden)};
if($('previewSettingsToggle'))$('previewSettingsToggle').onclick=()=>{const d=$('previewControlsDock');d.hidden=!d.hidden;$('previewSettingsToggle').setAttribute('aria-expanded',String(!d.hidden));};
function notify(text){clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,2300)}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b}
function toolsButton(label,fn){$('tools').append(button(label,fn))}
function range(label,value,min,max,change){const l=document.createElement('label');const n=document.createElement('span');n.textContent=label;const r=document.createElement('input');r.type='range';r.min=min;r.max=max;r.value=value;r.setAttribute('aria-label',label);const o=document.createElement('output');o.textContent=value;r.oninput=()=>{o.textContent=r.value;change(Number(r.value))};l.append(n,r,o);$('tools').append(l)}
function drawTools(){$('tools').replaceChildren();if(current==='main'){toolsButton('Show saves',()=>{$('mainLoad').hidden=false});toolsButton('Close saves',()=>{$('mainLoad').hidden=true})}if(current==='inventory'){const goldSelect=document.createElement('select');goldSelect.setAttribute('aria-label','Preview gold amount');
 for(const amount of [0,199,200,799,800,1500,2864,3000,6000,10000,10800]){const option=document.createElement('option');option.value=amount;option.textContent=amount.toLocaleString('en')+' septims';option.selected=amount===previewGold;goldSelect.append(option);}
 const bulkSelect=document.createElement('select');bulkSelect.setAttribute('aria-label','Material and venison stack quantity');
 const sampleOption=document.createElement('option');sampleOption.value='sample';sampleOption.textContent='Material / venison stacks: sample';bulkSelect.append(sampleOption);
 for(const count of [1,10,11,25]){const option=document.createElement('option');option.value=count;option.textContent='Material / venison stacks: '+count;bulkSelect.append(option);}
 bulkSelect.onchange=()=>{for(const it of itemData)if(['misc_ingot','misc_ore','food_venison'].includes(it[5]))it[8]=bulkSelect.value==='sample'?(previewStackCounts[itemData.indexOf(it)]||1):Number(bulkSelect.value);renderGrid();window.OuroborosForged?.render();};$('tools').append(bulkSelect);
 goldSelect.onchange=()=>{if(!window.OuroborosCoinPouches.setTotal(Number(goldSelect.value)))goldSelect.value=previewGold;};$('tools').append(goldSelect);
 range('Stamina level-ups',investments,0,Math.floor((inventoryTotalCells-inventoryBaseCells)/inventoryCapacity.perInvestment),v=>{investments=v;renderGrid()});toolsButton('Reset',()=>{investments=0;renderGrid();drawTools()});const s=document.createElement('span');s.className='hint';s.textContent='+10 permanent stamina = 4 unlocked cells';$('tools').append(s)}if(current==='dialogue'){toolsButton('Toggle captured portrait',()=>{previewPortrait=!previewPortrait;previewPortraitToken++;startDialogue();});toolsButton('Replay line',startDialogue);toolsButton('Show full line',()=>dialogueWindow()?.RelicDialogue?.finish());toolsButton('Next choices',()=>{$('choiceList').scrollTop+=105});toolsButton('Previous choices',()=>{$('choiceList').scrollTop-=105})}if(current==='hud'){
 ['Health','Magicka','Stamina'].forEach((n,i)=>range(n,Math.round(resources[i]*100),0,100,v=>{resources[i]=v/100;sendHUD()}));
 ['HP','MP','SP'].forEach((s,i)=>range('Max '+s,previewResourceMaximums[i],100,800,v=>{previewResourceMaximums[i]=v;sendHUD()}));
 range('Shout',Math.round((hudPacket.shoutFraction||0)*100),0,100,v=>{hudPacket.shoutFraction=v/100;hudPacket.shoutSeconds=v>0?Math.max(1,v*0.2):0;sendHUD()});
 range('Enchant',Math.round(Math.max(0,hudPacket.charges?.[0]??.73)*100),0,100,v=>{hudPacket.charges=[v/100,hudPacket.charges?.[1]??.48];sendHUD()});
 toolsButton('D-Down: Switch',()=>cyclePotion());toolsButton('X: Drink',()=>useSelectedPotion());
 toolsButton('Drink Health',()=>drink(0));toolsButton('Drink Magicka',()=>drink(2));toolsButton('Drink Stamina',()=>drink(1));
 toolsButton('Level-up notice',()=>{$('levelUpNote').hidden=!$('levelUpNote').hidden});
 const sampleNote=document.createElement('span');sampleNote.id='hudStaticPotionNote';sampleNote.textContent='Live fallback flasks; installed potion captures are unavailable offline.';sampleNote.style.fontSize='12px';sampleNote.style.opacity='.82';$('tools').append(sampleNote);
}if(current==='pause'){toolsButton('Open saves',()=>{pauseTab='SYSTEM';pausePage='Load';renderPause()});toolsButton('Open MCM',()=>{pauseTab='SYSTEM';pausePage='Mod Configuration';renderPause()})}if(current==='loading'){const l=document.createElement('label');l.textContent='Location ';const s=document.createElement('select');['Dragonsreach','Whiterun','The Throat of the World','Blackreach'].forEach(n=>s.add(new Option(n,n)));s.onchange=()=>$('locationLabel').textContent=s.value;l.append(s);$('tools').append(l);range('Level progress',62,0,100,v=>$('loadingProgress').style.width=v+'%')}if(current==='messages'){toolsButton('Confirmation',()=>{$('messageText').textContent='The selected content is now active. Return to the main menu?'});toolsButton('Save message',()=>{$('messageText').textContent='Overwrite this save? The previous save will be replaced.'})}}
function popup(title,text,onYes){$('popupTitle').textContent=title;$('popupText').textContent=text;$('popup').hidden=$('veil').hidden=false;$('popupYes').onclick=()=>{$('popup').hidden=$('veil').hidden=true;onYes()};$('popupNo').onclick=()=>{$('popup').hidden=$('veil').hidden=true};$('popupNo').focus()}
document.querySelectorAll('[data-main]').forEach(b=>b.onclick=()=>{const n=b.dataset.main;if(n==='continue')showScene('hud');if(n==='load')$('mainLoad').hidden=!$('mainLoad').hidden;if(n==='new')popup('Start a new game?','',()=>showScene('hud'));if(n==='quit')popup('Quit to desktop?','Preview only — this does not close Skyrim.',()=>notify('Quit selected. Preview remains open.'))});
const saves=['Whiterun','Dragonsreach','Riverwood','Helgen Keep','Bleak Falls Barrow','The Bannered Mare','Whiterun Stables','Riften','Solitude','The Pale','Falkreath','Winterhold','Markarth','The Reach','Ivarstead','High Hrothgar'];
function populateSaves(root,detail){root.replaceChildren();saves.forEach((n,i)=>{const b=button((i+1)+'  '+n,()=>{root.querySelectorAll('button').forEach(e=>e.classList.remove('active'));b.classList.add('active');selectedSave=i;if(detail){$('savePlace').textContent=n;$('shotName').textContent=n}});b.className='selectable'+(i===selectedSave?' active':'');root.append(b)})}
populateSaves($('mainSaves'),true);$('loadBack').onclick=()=>$('mainLoad').hidden=true;$('loadSelected').onclick=()=>{showScene('loading');$('locationLabel').textContent=saves[selectedSave]};$('characters').onclick=()=>notify('Dovahkiin — sample character selected.');
// Production markup, styles and display code run in isolated iframes. Only
// asset URLs and the absent engine heartbeat are adapted for this offline file.
function inlineRuntime(kind){
 const r=DATA[kind],map={};
 Object.keys(A).forEach(n=>map[n]=asset(n));
 Object.entries(r.assets||{}).forEach(([n,url])=>map[n]=new URL(url,document.baseURI).href);
 map['character-face.png']=asset('avatar.png');
 // The build PC extracts the licensed game fonts; this offline file uses a
 // browser substitute. It cannot certify native text-field measurements.
 map['SKYRIM_UI.TTF']='';map['SKYRIM_UI_BOLD.TTF']='';
 const findAsset=n=>map[n]||map['assets/'+n];
 let page=r.html;
 page=page.replace(/<link[^>]*href="([^"]+)"[^>]*>/g,(_,n)=>'<style>'+r.css[n].replace(/url\(['"]?assets\/([^'"\)]+)['"]?\)/g,(_,name)=>findAsset(name)?'url("'+findAsset(name)+'")':'local("Arial")')+'</style>');
 page=page.replace(/((?:src|href|xlink:href)=")assets\/([^"]+)(")/g,(_,before,n,after)=>before+(findAsset(n)||'')+after);
 page=page.replace(/<script src="([^"]+)"><\/script>/g,(_,n)=>{
  let code=r.js[n];
  code=code.replace(/"assets\/hud-vein-'\+colour\+'-r86\.png"/g, "\"'+window.PreviewAsset('hud-vein-'+colour+'-r86.png')+'\"");
  code=code.split("const sampleSource=previewPotions?' src=\"assets/'+potionAssets[i]+'\"':'';").join("const sampleSource=previewPotions?' src=\"'+window.PreviewAsset(potionAssets[i])+'\"':'';");
  code=code.replace(/assets\/([A-Za-z0-9_./-]+\.(?:png|webp|jpe?g|svg|ttf))/gi,(full,name)=>findAsset(name)||map[full]||'');
  code=code.replace(/'assets\/'\+name/g,'window.PreviewAsset(name)');
  code=code.replace(/'assets\/'\+potionAssets\[i\]/g,'window.PreviewAsset(potionAssets[i])');
  return '<script>'+code+'<\/script>';
 });
 // No OuroborosPotionModelPreview override: pending/unavailable model captures
 // must show exactly the same fallback behavior as the installed web view.
 const pre='<script>window.PreviewAsset=n=>parent.__previewRuntimeAsset('+JSON.stringify(kind)+',n);<\/script>';
 return page.replace('<head>','<head><script src="'+new URL('coordinate-sources-2k.js',document.baseURI).href+'"><\/script><meta name="color-scheme" content="dark"><style>:root{color-scheme:dark}html,body{background:transparent!important}</style>').replace('<body>','<body>'+pre);
}
window.__previewRuntimeAsset=(kind,n)=>{
 if(n==='character-face.png')return asset('avatar.png');
 const url=DATA[kind].assets&&(DATA[kind].assets[n]||DATA[kind].assets['assets/'+n]);
 return url?new URL(url,document.baseURI).href:asset(n);
};
window.__previewAsset=n=>asset(n==='character-face.png'?'avatar.png':n);
// Fix33: use the authored text size and populated-frame visibility.
function updateLoadingTipPreview(){
 const field=$('loadingTipText');if(!field)return;
 const populated=field.textContent.replace(/\s/g,'').length>0;
 field.parentElement.hidden=!populated;
 if(!populated)return;
 field.style.fontSize=Number(field.dataset.nativeFontSize)+'px';
}
if($('loadingTipText')){
 new MutationObserver(updateLoadingTipPreview).observe($('loadingTipText'),{childList:true,subtree:true,characterData:true});
 updateLoadingTipPreview();document.fonts.ready.then(updateLoadingTipPreview);
}
$('hudRuntime').srcdoc=inlineRuntime('hud');$('dialogueRuntime').srcdoc=inlineRuntime('dialogue');
// Offline samples only. These selectors mirror the installer's two independent choices.
const previewHUDDesign={layout:'bars',character:'dragon'};
const previewResourceMaximums=[340,140,220];
const hudPotionOrder=[0,2,1];
const hudPacket={session:1,surface:'gameplay',visibility:{resources:true,compass:true,ammo:true},layout:{hudX:46,hudY:42,hudBottom:44,hudWidth:312,compassLeft:20,compassBottom:18},resources:[],flasks:[{typeIndex:0,count:3,max_slots:3,percent:0,enabled:true},{typeIndex:1,count:3,max_slots:3,percent:0,enabled:true},{typeIndex:2,count:3,max_slots:3,percent:0,enabled:true}],hour:20.7,heading:90,nativeCompass:true,navigationVisible:true,hasFlasks:true,gamepadFlasks:true,selectedFlask:0,shoutSeconds:0,shoutFraction:0,ammo:38,charges:[.73,.48],pickups:[]};
// Offline examples only. The game runtime gets these names from ControlMap.
const previewHUDInput={
 keyboard:{device:'keyboard',left:'RMB',right:'LMB',favorites:'Q',shout:'Z',menu:'Tab',hotkeys:['1','2','3','4','5','6','7','8']},
 gamepad:{device:'gamepad',left:'LT',right:'RT',favorites:'D-Up',shout:'RB',menu:'B',potionNext:'D-Down',potionUse:'X',hotkeys:['D-Left','D-Right','','','','','','']}
};
let hudEntry=0;
function paintHUDExterior(progress,mask,frame){
 if(current!=='hud')return;
 const eased=progress*progress*(3-2*progress);
 const parts=document.querySelectorAll('#hudNativeCompass,#questTracker42,#hudLevelProgress');
 $('hudRuntime').contentWindow.OuroborosHUDReveal.applyFog(parts,mask,frame);
 for(const node of parts){
  if(!mask&&progress<1)node.style.opacity=String(eased);else node.style.removeProperty('opacity');
 }
}
function sendHUD(){
 if(current!=='hud')return;
 const runtime=$('hudRuntime').contentWindow;
 if(!runtime?.OuroborosHUDReveal)return;
 runtime.OuroborosHUDReveal.onFrame=paintHUDExterior;
 runtime.ouroborosHUDRevealReady=message=>{
  const [generation,start]=message.split(',').map(Number);
  if(hudPacket.hudReveal?.generation===generation)hudPacket.hudReveal.start=start;
 };
 runtime.OuroborosHUD?.setOptions?.(previewHUDDesign);
 hudPacket.input=previewHUDInput[promptDevice];
 hudPacket.resources=resources.map((value,i)=>({value,current:value*previewResourceMaximums[i],max:previewResourceMaximums[i]}));
 runtime?.ouroborosUpdate?.(hudPacket);
}
function cyclePotion(){
 const i=hudPotionOrder.indexOf(hudPacket.selectedFlask);
 hudPacket.selectedFlask=hudPotionOrder[(i+1)%hudPotionOrder.length];
 sendHUD();
}
function useSelectedPotion(){
 const t=hudPotionOrder.includes(hudPacket.selectedFlask)?hudPacket.selectedFlask:0;
 drink(t);
}
function drink(typeIndex){
 hudPacket.selectedFlask=typeIndex;
 const flask=hudPacket.flasks.find(f=>f.typeIndex===typeIndex);
 if(!flask)return;
 if(flask.count>0){
  flask.count--;
  const resourceIndex=[0,2,1][typeIndex];
  resources[resourceIndex]=Math.min(1,resources[resourceIndex]+.2);
 }else notify('No charges left in the sample flask.');
 sendHUD();drawTools();
}
$('hudRuntime').onload=()=>{sendHUD();setTimeout(sendHUD,300);setTimeout(sendHUD,1500)};
const lines=['The roads are quiet tonight. Keep an eye on the pass — not everyone who walks it is a traveller.','Whiterun is a good place to begin. Find shelter, mend your armour, and learn who can be trusted.','There are old ruins beyond the river. The stone remembers more than the people who live beside it.','A flask may save a life. Best to fill it before setting out, rather than wish for it on the road.'];
function dialogueWindow(){return $('dialogueRuntime').contentWindow}
let previewPortrait=true,previewPortraitToken=1;
function startDialogue(text){const w=dialogueWindow();if(!w?.RelicDialogue)return;dialogueLine++;w.RelicDialogue.update({epoch:1,line:dialogueLine,text:typeof text==='string'?text:lines[0],speaker:'Traveller',cps:30,portraitEnabled:true,portraitToken:previewPortraitToken,portrait:previewPortrait?DATA.portraitFixture:'',width:58,bottom:7})}
$('dialogueRuntime').onload=()=>startDialogue();
setInterval(()=>{if(current==='hud'){$('hudRuntime').contentWindow?.ouroborosHeartbeat?.();if($('hudRuntime').contentWindow?.OuroborosNavigation?.ready)sendHUD()}if(current==='dialogue')dialogueWindow()?.ouroborosDialogueHeartbeat?.()},300);
const choices=['What news from the road?','Tell me about Whiterun.','Any work to be found nearby?','What supplies should I bring?','Where does this road lead?','Have there been any dragon sightings?','Can you tell me about the holds?','I should be going.'];
const choiceList=$('choiceList');
function highlightReply(button){
 const previous=choiceList.querySelector('.active');
 if(previous===button)return;
 if(previous){previous.classList.remove('active');previous.removeAttribute('aria-current');previous.tabIndex=-1;}
 button.classList.add('active');button.setAttribute('aria-current','true');button.tabIndex=0;
}
function moveReply(delta){
 const buttons=[...choiceList.children],i=buttons.indexOf(choiceList.querySelector('.active'));
 const next=buttons[Math.max(0,Math.min(i+delta,buttons.length-1))];
 if(next){next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',inline:'nearest'});}
}
choices.forEach((n,i)=>{
 const b=button(n,()=>{highlightReply(b);if(i===7){showScene('hud');return}startDialogue(lines[i%lines.length]);});
 b.className='dialogue-reply';b.tabIndex=-1;choiceList.append(b);
 if(i===0)highlightReply(b);
 b.addEventListener('focus',()=>highlightReply(b));
 b.addEventListener('pointermove',()=>highlightReply(b));
});
choiceList.tabIndex=-1;
document.addEventListener('keydown',e=>{
 if(!$('popup').hidden||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
 if(current==='hud'){
  const tag=(e.target&&e.target.tagName)||'';
  if(tag!=='INPUT'&&tag!=='SELECT'&&tag!=='TEXTAREA'){
   if(e.key==='ArrowDown'){e.preventDefault();cyclePotion();return;}
   if(e.key==='x'||e.key==='X'){e.preventDefault();useSelectedPotion();return;}
  }
 }
 if(current!=='dialogue')return;
 const inList=choiceList.contains(e.target);
 if(!inList&&e.target!==document.body&&e.target!==$('screen')&&e.target!==$('scene-dialogue'))return;
 const movement={ArrowDown:1,ArrowUp:-1,Home:-choices.length,End:choices.length}[e.key];
 if(movement!==undefined){e.preventDefault();moveReply(movement);return;}
 if(!e.target.closest('button')&&(e.key==='Enter'||e.key===' ')){
  e.preventDefault();choiceList.querySelector('.active')?.click();
 }
});
$('dialogueExit').onclick=()=>showScene('hud');
// Fixtures retain their worn-socket envelopes separately from their carried bulk.
// Same per-pouch thresholds as OuroborosCoinPouch.h. Amount never changes Gold001.
const coinPouchBands=[[0,1,1],[200,1,2],[800,2,2],[1500,2,3],[3000,3,3],[6000,3,4],[10000,4,4]];
function coinPouchSize(amount){let band=coinPouchBands[0];for(const next of coinPouchBands){if(amount<next[0])break;band=next;}return band.slice(1);}
function coinPouchAmounts(total){const result=[];const number=Number(total);let left=Number.isFinite(number)?Math.max(0,Math.floor(number)):0;while(left>0){const n=Math.min(10000,left);result.push(n);left-=n;}return result;}
let previewGold=2864;
// R85: spare cuirasses are catalog examples for companion loadouts, not part of
// the player's starting bag. Keep their IDs and bulk so the 77 usable cells show
// carried goods above an empty middle; live inventory never uses this fixture.
const itemData=[
 ['Steel Plate Armor','r60/cuirass.png',3,3,38,'armor_body_heavy'],
 ['Iron Armor','r60/iron-cuirass.png',3,3,30,'armor_body_heavy','absent'],
 ['Leather Armor','r60/leather-cuirass.png',2,3,6,'armor_body_light','absent'],
 ['Trousers','r60/trousers.png',2,3,1,'armor_cloth'],
 ['Iron Sword','r60/sword.png',1,3,9,'weap_sword'],
 ['Steel Greatsword','r60/longsword.png',1,4,17,'weap_greatsword'],
 ['Iron Boots','r60/boots.png',2,2,6,'armor_feet'],
 ['Iron Gauntlets','r60/gloves.png',1,2,5,'armor_hands'],
 ['Iron Helmet','r60/helm.png',2,2,5,'armor_head'],
 ['Iron Shield','r60/wood-shield.png',2,3,12,'armor_shield'],
 ['Minor Healing','r60/potion-health.png',1,1,.5,'potion'],
 ['Minor Magicka','r60/potion-magicka.png',1,1,.5,'potion'],
 ['Minor Stamina','r60/potion-stamina.png',1,1,.5,'potion'],
 ['Silver Ring','r60/sapphire-ring.png',1,1,.25,'armor_ring'],
 ['Amulet','r60/amulet.png',1,1,1,'armor_amulet'],
 ['Fur Pauldron','r60/pauldron.png',2,2,3,'armor_pauldron'],
 ['Red Cape','r60/cloak.png',2,2,2,'armor_cape'],
 ['Spell Tome','r60/spell-tome.png',1,1,1,'book_spell'],
 ['Coin Pouch','r60/coin-pouch-view.svg',2,3,0,'currency_pouch','main',2864],
 ['Wolf Pelt','r60/wolf-pelt.png',1,1,1,'misc_hide'],
 ['Venison','r60/venison.png',1,1,1,'food_venison'],
 ['Lesser Soul Gem','r60/soul-gem.png',1,1,1,'soulgem'],
 ['Drinking Horn','r60/ivory-horn.png',1,1,1,'misc_horn'],
 ['Dwemer Key','r60/key.png',1,1,1,'key','keys'],
 ['Lantern','r60/lantern.png',1,2,1,'misc_lantern'],
 ['Field Journal','r60/field-book.png',1,1,1,'book','quest'],
 ['Mortar and Pestle','r60/mortar.png',1,1,1,'misc_tool'],
 ['Iron Arrows','r60/arrows.png',1,1,1,'ammo_arrow'],
 ['Bear Pelt','r60/fur.png',1,1,1,'misc_hide'],
 ['Silver Ingot','r60/ingot.png',1,1,1,'misc_ingot'],
 ['Banded Iron Shield','r60/buckler.png',1,1,1,'armor_shield'],
 ['Banded Horn','r60/banded-horn.png',1,1,1,'misc_horn'],
 ['Mountain Flowers','r60/flowers.png',1,1,1,'ingredient'],
 ['Silver Ore','r60/ore.png',1,1,1,'misc_ore'],
 ['Sabre Cat Tooth','r60/fang.png',1,1,1,'misc_animalpart'],
 ['Ruby Ring','r60/ruby-ring.png',1,1,1,'armor_ring']];
// Keep these thresholds in sync with native/GridInventory/src/ui/OuroborosBulkBands.h.
const itemBulkBands={
 ammo_arrow:[[0,1,4]],
 ammo_bolt:[[0,1,3]],
 armor_accessory:[[0,1,2],[2,2,2],[8,2,3],[18,3,3],[35,3,4]],
 armor_amulet:[[0,1,1],[3,1,2],[10,2,2],[35,2,3]],
 armor_body_heavy:[[0,3,3],[16,4,4],[35,5,5],[56,5,6],[80,6,6]],
 armor_body_light:[[0,2,3],[5,3,3],[12,3,4],[24,4,4],[38,4,5],[60,5,5]],
 armor_cape:[[0,1,1],[3,1,2],[8,2,2],[15,2,3],[30,3,3]],
 armor_circlet:[[0,1,2],[3,2,2],[10,2,3],[22,3,3]],
 armor_cloth:[[0,1,2],[2,2,2],[7,2,3],[15,3,3],[30,3,4]],
 armor_feet:[[0,1,2],[3,2,2],[10,2,3],[23,3,3]],
 armor_gloves:[[0,1,2],[5,2,2],[12,2,3],[28,3,3]],
 armor_hands:[[0,1,2],[5,2,2],[12,2,3],[28,3,3]],
 armor_head:[[0,1,2],[3,2,2],[10,2,3],[22,3,3]],
 armor_hood:[[0,1,2],[3,2,2],[10,2,3],[22,3,3]],
 armor_pauldron:[[0,1,2],[2,2,2],[8,2,3],[18,3,3],[35,3,4]],
 armor_ring:[[0,1,1],[3,1,2],[10,2,2],[35,2,3]],
 armor_shield:[[0,2,2],[7,2,3],[15,3,3],[25,3,4],[42,4,4]],
 armor_shoes:[[0,1,2],[3,2,2],[10,2,3],[23,3,3]],
 book:[[0,1,2],[4,2,2],[10,2,3],[25,3,3]],
 book_note:[[0,1,1],[2,1,2],[8,2,2],[20,2,3]],
 book_skill:[[0,1,2],[4,2,2],[10,2,3],[25,3,3]],
 book_spell:[[0,1,2],[4,2,2],[10,2,3],[25,3,3]],
 food:[[0,1,1],[2,1,2],[5,2,2],[12,2,3],[22,3,3],[45,3,4]],
 food_drink:[[0,1,1],[1.5,1,2],[4,2,2],[12,2,3],[30,3,3]],
 food_raw:[[0,1,1],[2,1,2],[5,2,2],[12,2,3],[22,3,3],[45,3,4]],
 food_venison:[[0,2,1]],
 ingredient:[[0,1,1],[3,1,2],[10,2,2],[35,2,3]],
 key:[[0,1,1],[3,1,2],[10,2,2],[35,2,3]],
 misc:[[0,1,1],[3,1,2],[7,2,2],[15,2,3],[30,3,3],[55,4,4],[90,5,5]],
 misc_animalpart:[[0,1,1],[2,1,2],[5,2,2],[12,2,3],[22,3,3],[45,3,4]],
 misc_clutter:[[0,1,1],[3,1,2],[7,2,2],[15,2,3],[30,3,3],[55,4,4],[90,5,5]],
 misc_gem:[[0,1,1],[3,1,2],[10,2,2],[35,2,3]],
 misc_hide:[[0,2,2],[5,2,3],[12,3,3],[25,3,4]],
 misc_horn:[[0,1,2]],
 misc_ingot:[[0,2,1]],
 misc_lantern:[[0,1,2],[12,2,2],[24,2,3],[45,3,3],[80,3,4]],
 misc_ore:[[0,2,1]],
 misc_tool:[[0,1,2],[3,2,2],[10,2,3],[24,3,3],[40,3,4]],
 poison:[[0,1,1],[1.5,1,2],[4,2,2],[12,2,3],[30,3,3]],
 potion:[[0,1,1],[1.5,1,2],[4,2,2],[12,2,3],[30,3,3]],
 scroll:[[0,2,1],[3,3,1],[10,3,2],[30,4,2]],
 soulgem:[[0,1,1],[2,1,2],[8,2,2],[20,2,3],[50,3,3]],
 weap_battleaxe:[[0,2,4],[16,2,5],[30,3,5],[54,3,6],[80,4,6]],
 weap_bow:[[0,2,4],[14,2,5],[30,3,5],[55,3,6]],
 weap_crossbow:[[0,2,3],[12,3,3],[22,3,4],[40,4,4]],
 weap_dagger:[[0,1,2],[5,1,3],[12,2,3],[28,2,4]],
 weap_greatsword:[[0,2,4],[12,2,5],[45,3,5],[70,3,6]],
 weap_mace:[[0,1,3],[10,2,3],[18,2,4],[32,3,4],[55,3,5]],
 weap_other:[[0,1,2],[5,1,3],[12,2,3],[24,2,4],[45,3,5]],
 weap_staff:[[0,1,3],[10,1,4],[16,2,4],[30,2,5],[55,3,5]],
 weap_sword:[[0,1,3],[10,1,4],[16,2,4],[30,2,5],[55,3,5]],
 weap_waraxe:[[0,1,3],[10,2,3],[18,2,4],[32,3,4],[55,3,5]],
 weap_warhammer:[[0,2,4],[16,2,5],[30,3,5],[54,3,6],[80,4,6]]
};
const previewStackCounts={12:5,21:3,22:2,27:12,29:4,33:6};
for(const [index,count] of Object.entries(previewStackCounts))itemData[Number(index)][8]=count;
let sorted=false,selectedItem=0;
function itemSize(it){
 if(it[5]==='currency_pouch')return coinPouchSize(it[7]||0);
 if(['misc_ingot','misc_ore','food_venison'].includes(it[5]))return [2,Number(it[8]||1)>10?2:1];
 const bands=itemBulkBands[it[5]] || itemBulkBands.misc;
 const weight=Number.isFinite(it[4]) ? it[4] : 0;
 let size=bands[0];
 for(const band of bands){
  if(weight<band[0])break;
  size=band;
 }
 return size.slice(1);
}
function gridItemImage(it){
 const image=document.createElement('img');
 image.className='grid-item-model';image.alt='';image.draggable=false;
 // Grid-only views stand long weapons upright and lay the ingot down in its two cells.
 const path=it[1].replace(/^r60\/(sword|longsword|arrows|ingot)\.png$/, 'r60/grid/$1.png');
 image.src=asset(path);
 return image;
}
function itemInfo(it,w,h){$('itemInfo').replaceChildren();const strong=document.createElement('strong');strong.textContent=it[0];const span=document.createElement('span');span.textContent=w+' × '+h+' · '+(w*h)+' slots';$('itemInfo').append(strong,span)}
function previewStamina(){return 100+investments*10;}
function unlockedBackpackSlots(){
 const temporary=Math.min(50,Math.floor((window.ouroborosCarry42Points||0)/10));
 return Math.min(inventoryTotalCells,inventoryBaseCells+investments*inventoryCapacity.perInvestment+temporary);
}
const sideStorage=document.createElement('section');
sideStorage.id='sideStorage65';sideStorage.setAttribute('aria-label','Special inventory');
const sideSorted={quest:false,keys:false};
const boardSorted=board=>board==='main'?sorted:sideSorted[board];
const playerBoards={main:$('boardInner')},specialPanels={},specialTabs={};
let specialCollection='quest',specialOpen79=true;
sideStorage.hidden=false;sideStorage.inert=false;
const specialTablist=document.createElement('div');specialTablist.id='specialTabs65';specialTablist.setAttribute('aria-label','Quest items and keys');sideStorage.append(specialTablist);
function selectSpecialCollection(name){
 if(name!=='quest'&&name!=='keys')return;
 const changed=name!==specialCollection;
 specialCollection=name;
 for(const key of ['quest','keys']){
  specialPanels[key].hidden=false;specialTabs[key].setAttribute('aria-selected',String(key===name));
 }
 if(changed)window.dispatchEvent?.(new Event('ouroboros-special-storage-changed'));
}
function setSpecialOpen79(open){
 specialOpen79=true;sideStorage.hidden=false;sideStorage.inert=false;
 window.dispatchEvent(new Event('ouroboros-special-storage-changed'));
}
for(const [storage,label] of [['quest','Quest Items'],['keys','Keys']]){
 const section=document.createElement('section'),heading=document.createElement('button'),surface=document.createElement('div');
 heading.textContent=label;heading.id=storage+'Heading65';heading.type='button';heading.tabIndex=-1;
 section.id=storage+'Panel65';
 heading.onclick=()=>{if(window.OuroborosStatsOverlay?.active)return;selectSpecialCollection(storage);const f=window.OuroborosReference34?.state.focus;if(f){f.board=storage;f.equipment=null;}window.OuroborosReference34?.refresh();};
 surface.id=storage+'Board65';surface.className='side-cells65';surface.dataset.storage=storage;
 const viewport=document.createElement('div');viewport.id=storage+'Viewport65';viewport.className='side-viewport65';viewport.setAttribute('aria-label',label+' grid');viewport.append(surface);
 section.append(viewport);specialTablist.append(heading);sideStorage.append(section);playerBoards[storage]=surface;specialPanels[storage]=section;specialTabs[storage]=heading;
}
selectSpecialCollection('quest');
window.OuroborosSpecialTray={get selected(){return specialCollection;},get open(){return true;},select:selectSpecialCollection,
 show(name=specialCollection){selectSpecialCollection(name);setSpecialOpen79(true);},close(){},toggle(){}};
$('backpack').append(sideStorage);
function packPreviewItems(items,cols,rows,capacity){
 const used=new Array(capacity).fill(false),positions=new Map();
 for(const {i,w,h} of items){
  let placed=false;
  for(let y=0;y+h<=rows && !placed;y++)for(let x=0;x+w<=cols;x++){
   if((y+h-1)*cols+x+w>capacity)break;
   let free=true;
   for(let dy=0;dy<h && free;dy++)for(let dx=0;dx<w;dx++){
    if(used[(y+dy)*cols+x+dx]){free=false;break;}
   }
   if(!free)continue;
   for(let dy=0;dy<h;dy++)used.fill(true,(y+dy)*cols+x,(y+dy)*cols+x+w);
   positions.set(i,[x,y]);placed=true;break;
  }
  if(!placed)return null;
 }
 return positions;
}
function packPreviewSurface79(items,columns,rows,capacity=columns*rows){
 const normalColumns=columns,normalRows=rows,used=new Set(),result=[],unplaced=[];
 for(const item of items){if(!Number.isInteger(item.w)||!Number.isInteger(item.h)||item.w<1||item.h<1)throw new Error('Invalid item footprint');}
 const locked=(x,y)=>capacity<normalColumns*normalRows&&y<normalRows&&(x>=normalColumns||y*normalColumns+x>=capacity);
 for(const item of items){
  const {w,h}=item;let placed=false;
  for(let y=0;y+h<=rows&&!placed;y++)for(let x=0;x+w<=columns;x++){
   let free=true;for(let dy=0;dy<h&&free;dy++)for(let dx=0;dx<w;dx++)if(locked(x+dx,y+dy)||used.has((y+dy)*columns+x+dx)){free=false;break;}
   if(!free)continue;
   for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)used.add((y+dy)*columns+x+dx);
   result.push({...item,x,y});placed=true;break;
  }
  if(!placed)unplaced.push(item);
 }
 return {columns:normalColumns,rows:normalRows,capacity,items:result,unplaced};
}
function usePreviewSurface79(surface,inside){
 Object.assign(inside.dataset,{columns:String(surface.columns),rows:String(surface.rows),capacity:String(surface.capacity),unplacedCount:String(surface.unplaced.length)});
 for(const obsolete of ['page','pages','oversized'])delete inside.dataset[obsolete];
 inside.replaceChildren();inside.style.width=surface.columns*33+'px';inside.style.height=surface.rows*33+'px';return surface;
}
window.OuroborosGridSurface79={pack:packPreviewSurface79};
function renderGrid(){
 const owned=unlockedBackpackSlots(),board=$('board');
 sideStorage.hidden=false;sideStorage.inert=false;board.style.overflow='hidden';board.scrollTop=board.scrollLeft=0;
 const worn=new Set(Object.values(window.OuroborosReference34?.state.equipped?.get('player')||{}));
 const order=itemData.map((_,i)=>i).filter(i=>!worn.has(i)&&!window.OuroborosReference34?.state.dropped?.has(i)&&itemData[i][6]!=='absent');
 for(const [storage,inside] of Object.entries(playerBoards)){
  const main=storage==='main',cols=main?inventoryCapacity.columns:6;
  const rows=main?inventoryCapacity.totalRows:2,capacity=main?owned:cols*rows;
  const items=order.filter(i=>(itemData[i][6]||'main')===storage).map(i=>{
   const [w,h]=itemSize(itemData[i]);return {i,w,h};
  });
  const byArea=(a,b)=>b.w*b.h-a.w*a.h;
  // Give long items an uninterrupted lane before small goods fill its last cell.
  items.sort(boardSorted(storage) ? byArea : (a,b)=>Number(b.h>=4)-Number(a.h>=4));
  const packCap=main?inventoryCapacity.totalCells:capacity;
  const surface=usePreviewSurface79(packPreviewSurface79(items,cols,rows,packCap),inside);
  inside.dataset.capacity=String(capacity);
  // Keep focus on a visible carried item after the selected item is removed,
  // equipped or absent from this fixture; never select an invisible catalog row.
  if(main&&(!order.includes(selectedItem)||((itemData[selectedItem]?.[6]||'main')==='main'&&!surface.items.some(item=>item.i===selectedItem))))selectedItem=surface.items[0]?.i??-1;
  inside.dataset.usedSlots=String(items.reduce((n,e)=>n+e.w*e.h,0));
  if(main)for(let c=owned;c<inventoryTotalCells;c++){const l=document.createElement('div');l.className='locked-cell';l.title='Slot '+(c+1)+' is locked (usable — causes over-encumbrance)';l.style.cssText='left:'+(c%cols*33)+'px;top:'+Math.floor(c/cols)*33+'px;width:33px;height:33px';inside.append(l)}
  surface.items.forEach(({i,w,h,x,y})=>{
   const it=itemData[i],name=it[0]+(it[5]==='currency_pouch'?' · '+it[7].toLocaleString('en')+' septims':'');
 const b=button('',()=>{selectedItem=i;$('backpack').querySelectorAll('.bag-item.active').forEach(e=>e.classList.remove('active'));b.classList.add('active');itemInfo(it,w,h)});
 b.className='bag-item'+(i===selectedItem?' active':'');b.title=name+' · '+w+' × '+h+' · '+(w*h)+' slots';b.setAttribute('aria-label',b.title);
 b.dataset.storage=storage;b.dataset.itemIndex=i;b.dataset.col=x;b.dataset.row=y;b.dataset.w=w;b.dataset.h=h;
 b.style.cssText='left:'+x*33+'px;top:'+y*33+'px;width:'+w*33+'px;height:'+h*33+'px;--selection-corner:'+Math.min(22,w*33/3,h*33/3)+'px';
 const selection=document.createElement('img');selection.className='selection-outline';selection.src=asset('fix35_selection_'+w+'x'+h+'.svg');selection.alt='';b.append(selection);
 b.append(gridItemImage(it));inside.append(b);
 if(i===selectedItem)itemInfo(it,w,h);
 });
 }
 $('invLevel').textContent='Level '+(investments+1);$('invStamina').textContent=previewStamina()+' / '+previewStamina();
 $('capacity').textContent=owned+' / '+inventoryTotalCells+' cells unlocked · '+(inventoryTotalCells-owned)+' sealed';
}
$('sortButton').onclick=()=>{
 const storage=window.OuroborosReference34?.state.focus.board||'main';
 if(storage==='main')sorted=!sorted;else sideSorted[storage]=!sideSorted[storage];
 renderGrid();$('sortButton').textContent=boardSorted(storage)?'Restore':'Sort';
};
// Fix16: same nine sample equipment cells/order, native visual scale factors only.
const equipmentPreviewFootprints=[
 ['amulet',55.39,69.68],['head',80.4,85.76],['ring',37.52,37.52],
 ['weapon',64.32,143.48],['body',85.76,149.59],['shield',78.61,140.43],
 ['gaunt',73.25,52.76],['boots',80.4,71.94],['ring',37.52,37.52]];
['ouroboros_empty_amulet.png','ouroboros_empty_head.png','ouroboros_empty_ring.png','ouroboros_empty_weapon.png','ouroboros_empty_body.png','ouroboros_empty_shield.png','ouroboros_empty_gaunt.png','ouroboros_empty_boots.png','ouroboros_empty_ring.png'].forEach((n,i)=>{
 const d=document.createElement('div');d.className='equip-slot';
 const [kind,w,h]=equipmentPreviewFootprints[i];d.dataset.kind=kind;
 const visual=document.createElement('span');visual.className='equip-visual';
 visual.style.setProperty('--equipment-housing','url("'+asset('fix35_equipment_'+kind+'.svg')+'")');
 visual.style.cssText+='--equip-width:'+w+'px;--equip-height:'+h+'px;--equip-corner:'+Math.min(16.75,w*.23,h*.23)+'px';
 const im=document.createElement('img');im.src=asset(n);im.alt='Equipment slot';visual.append(im);d.append(visual);$('equipment').append(d)
});
function renderInvTabs(){
 // Keep each tab and its painted water alive when the page changes.
 ['INVENTORY','MAGIC','PERK TREE','MAP'].forEach((n,i)=>{let b=$('inventoryTabs').children[i];if(!b){b=button(n,()=>{invTab=n;renderInvTabs()});b.className='plate';$('inventoryTabs').append(b)}b.classList.toggle('active',invTab===n);b.setAttribute('aria-selected',String(invTab===n));});
 $('backpack').hidden=invTab!=='INVENTORY';$('nativePage').hidden=invTab!=='MAGIC';
}
window.OuroborosCoinPouches={get total(){return previewGold;},size:coinPouchSize,amounts:coinPouchAmounts,setTotal(value){
 if(window.OuroborosReference34?.state.focus.holding!==null&&window.OuroborosReference34?.state.focus.holding!==undefined)return false;
 const n=Number(value);if(!Number.isFinite(n)||n<0||n>80000)return false;
 const amounts=coinPouchAmounts(n);
 const saved=itemData.map(it=>it.slice()),previous=previewGold;
 previewGold=amounts.reduce((a,b)=>a+b,0);
 const purses=itemData.filter(it=>it[5]==='currency_pouch');
 for(let i=0;i<Math.max(purses.length,amounts.length);i++){
  let it=purses[i];if(!it){it=['Coin Pouch','r60/coin-pouch-view.svg',1,1,0,'currency_pouch','main',0];itemData.push(it);}
  it[7]=amounts[i]||0;it[6]=amounts[i]?'main':'absent';
 }
 try{renderGrid();}catch(error){itemData.splice(0,itemData.length,...saved);previewGold=previous;renderGrid();notify('There is not enough unlocked space for that much gold.');return false;}
 window.OuroborosParty43?.refresh?.();window.OuroborosStats52?.sync();return true;
}};
renderGrid();renderInvTabs();
// Desktop sample output. Skyrim owns these rows, including mod-added categories.
const pauseStatSamples46={
 General:[['Locations discovered','83'],['Dungeons cleared','21'],['Days passed','37'],['Gold found','12,481']],
 Quest:[['Quests completed','18'],['Miscellaneous objectives completed','32'],['Main quests completed','4']],
 Combat:[['People killed','43'],['Animals killed','19'],['Critical strikes','12'],['Sneak attacks','8']],
 Magic:[['Spells learned','27'],['Spells cast','146'],['Shouts learned','3'],['Words of power learned','7']],
 Crafting:[['Potions mixed','24'],['Weapons improved','9'],['Armour improved','6'],['Items enchanted','5']],
 Crime:[['Items stolen','11'],['Locks picked','28'],['Times jailed','1'],['Largest bounty','150']]
};
function renderPause(){$('scene-pause').dataset.page46=pauseTab;['JOURNAL','GENERAL STATS','SYSTEM'].forEach((n,i)=>{let b=$('pauseTabs').children[i];if(!b){b=button(n==='JOURNAL'?'QUESTS':n,()=>{pauseTab=n;pausePage=n==='SYSTEM'?'Save':n==='JOURNAL'?'Before the Storm':'General';renderPause()});b.className='plate';$('pauseTabs').append(b)}b.classList.toggle('active',pauseTab===n);b.setAttribute('aria-selected',String(pauseTab===n));});const pages=(pauseTab==='SYSTEM'||pauseTab==='GENERAL STATS')?['Quicksave','Save','Load','Settings','Controls','General Stats','Mod Configuration','Quit']:pauseTab==='JOURNAL'?questSamples.map(q=>q[1]):['General','Quest','Combat','Magic','Crafting','Crime','Back to System'];if($('pauseSide').dataset.pages!==JSON.stringify(pages)){$('pauseSide').replaceChildren();$('pauseSide').dataset.pages=JSON.stringify(pages);}pages.forEach((n,i)=>{let b=$('pauseSide').children[i];if(!b){b=button(n,()=>{if(n==='General Stats'){pauseTab='GENERAL STATS';pausePage='General';}else if(n==='Back to System'){pauseTab='SYSTEM';pausePage='Save';}else {if(pauseTab==='GENERAL STATS')pauseTab='SYSTEM';pausePage=n;}renderPause();window.OuroborosUnified44?.sync();});b.className='selectable';$('pauseSide').append(b)}b.classList.toggle('active',(pauseTab==='GENERAL STATS'?n==='General Stats':pausePage===n));b.setAttribute('aria-selected',String(pauseTab==='GENERAL STATS'?n==='General Stats':pausePage===n));});const p=$('pauseRight');p.replaceChildren();const title=document.createElement('h2');title.textContent=pausePage;if(pauseTab==='JOURNAL'){
 const heading=document.createElement('div');heading.className='quest-heading';
 const img=document.createElement('img');img.src=asset('quest_'+questSample()[0]+'.svg');img.alt='';heading.append(img,title);p.append(heading);
 requestAnimationFrame(()=>{let size=22;while(title.scrollWidth>title.clientWidth&&size>12){title.style.fontSize=(--size)+'px'}});
}else p.append(title);if(pauseTab==='JOURNAL'){const details=questSample().slice(2);const h=document.createElement('h3');h.textContent='◆  '+details[0];h.style.fontWeight='400';const t=document.createElement('p');t.textContent=details[1];p.append(h,t)}else if(pausePage==='Load'||pausePage==='Save'){const list=document.createElement('div');list.className='save-list scroll';populateSaves(list,false);p.append(list)}else if(pausePage==='Settings'||pausePage==='Mod Configuration'){(pausePage==='Mod Configuration'?['True Flasks NG enabled','Show flask widget','Show charge count','Show refill notifications']:['Dialogue subtitles','General subtitles','HUD enabled','Show quest markers']).forEach(n=>{const l=document.createElement('label');l.textContent=n;const c=document.createElement('input');c.type='checkbox';c.checked=true;l.append(c);p.append(l)});const l=document.createElement('label');l.textContent=pausePage==='Mod Configuration'?'Widget scale':'Master volume';const r=document.createElement('input');r.type='range';r.value=65;r.setAttribute('aria-label',l.textContent);l.append(r);p.append(l);}else if(pausePage==='Controls'){[['Activate','E','A'],['Jump','Space','Y'],['Journal','J','Start'],['Pause','Esc','Start']].forEach(([n,k,g])=>{const l=document.createElement('label');l.textContent=n;const cap=document.createElement('span');cap.className='key';cap.dataset.keyboard=k;cap.dataset.gamepad=g;cap.textContent=promptDevice==='gamepad'?g:k;if(promptDevice==='gamepad')cap.dataset.padFace=g;l.append(cap);p.append(l)})}else if(pausePage==='Quit'){const x=button('Return to main menu',()=>showScene('main'));x.className='pause-action';p.append(x)}else if(pausePage==='Quicksave'){const x=button('Quicksave',()=>notify('Sample quicksave completed.'));x.className='pause-action';p.append(x)}else{(pauseStatSamples46[pausePage]||[]).forEach(([n,v])=>{const l=document.createElement('label');l.textContent=n;const t=document.createElement('span');t.textContent=v;l.append(t);p.append(l)})}}
function inPauseSubpage(){return current==='pause'&&((pauseTab==='SYSTEM'&&pausePage==='Mod Configuration')||pauseTab==='GENERAL STATS');}
function exitPauseScene(){if(inPauseSubpage()){pauseTab='SYSTEM';pausePage='Save';renderPause();window.OuroborosUnified44?.sync();return;}showScene('hud');}
window.ouroborosPauseExit=exitPauseScene;
renderPause();$('pauseExit').onclick=exitPauseScene;$('pauseSelect').onclick=()=>{if(pausePage==='Load'){showScene('loading');$('locationLabel').textContent=saves[selectedSave]}else if(pausePage==='Save'||pausePage==='Quicksave')notify('Sample save completed.');else notify(pausePage+' selected.')};$('messageYes').onclick=()=>showScene('main');$('messageNo').onclick=()=>showScene('hud');
document.addEventListener('keydown',e=>{const el=e.target instanceof Element?e.target:null;if(el&&(el.matches('select,textarea')||(el.tagName==='INPUT'&&!['checkbox','radio','range','button','submit','reset'].includes((el.type||'text').toLowerCase()))))return;if(e.key==='Escape'){e.preventDefault();if(!$('popup').hidden){$('popup').hidden=$('veil').hidden=true;return}if(current==='main')$('mainLoad').hidden=true;else if(inPauseSubpage())exitPauseScene();else showScene('pause');return;}if(!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.code==='KeyB'&&current==='pause'&&$('popup').hidden){e.preventDefault();exitPauseScene();}});

// Offline sample only: the existing 62% meter is 9300 of 15000 XP.
// The existing fill/slider remains the source of progress; labels add no game state.
function installXPValues(){
 const sampleXP={current:9300,required:15000};
 document.querySelectorAll('.xp-track').forEach(track=>{
  const fill=track.querySelector('.xp-cavity>i'),label=document.createElement('output');
  if(!fill.style.width)fill.style.width=(100*sampleXP.current/sampleXP.required)+'%';
  track.dataset.xpCurrent=String(sampleXP.current);
  track.dataset.xpRequired=String(sampleXP.required);
  label.className='xp-value';label.setAttribute('aria-hidden','true');track.append(label);
  track.setAttribute('role','progressbar');track.setAttribute('aria-label','Level progress');
  track.setAttribute('aria-valuemin','0');
  const readProgress=()=>{
   const width=fill.style.width||getComputedStyle(fill).width;
   const percent=width.trim().endsWith('%')?parseFloat(width):100*fill.offsetWidth/fill.parentElement.offsetWidth;
   return Number.isFinite(percent)?Math.max(0,Math.min(100,percent)):NaN;
  };
  const readXP=value=>value!==undefined&&value.trim()!==''?Number(value):NaN;
  const fitLabel=()=>{
   label.style.fontSize='';
   const box=track.getBoundingClientRect(),cavity=fill.parentElement.getBoundingClientRect();
   const available=cavity.width-4*(track.offsetWidth?box.width/track.offsetWidth:1);
   let size=parseFloat(getComputedStyle(label).fontSize);
   for(let attempt=0;available>0&&attempt<8;attempt++){
    const actual=label.getBoundingClientRect().width;
    if(actual<=available)break;
    size*=(available-.1)/actual;label.style.fontSize=size+'px';
   }
  };
  const update=()=>{
   const progress=readProgress();
   if(!Number.isFinite(progress))return;
   const rawCurrent=readXP(track.dataset.xpCurrent),required=readXP(track.dataset.xpRequired);
   const hasTotals=Number.isFinite(rawCurrent)&&rawCurrent>=0&&Number.isFinite(required)&&required>0;
   const current=hasTotals?Math.floor(rawCurrent+.5):Math.floor(progress+.5);
   const maximum=hasTotals?Math.floor(required+.5):100;
   const value=hasTotals?current+'/'+maximum:current+'%';
   if(label.textContent!==value)label.textContent=value;
   track.setAttribute('aria-valuemax',String(maximum));
   track.setAttribute('aria-valuenow',String(Math.min(current,maximum)));
   track.setAttribute('aria-valuetext',hasTotals?current+' of '+maximum+' XP':value);
   fitLabel();
  };
  new MutationObserver(()=>{
   const current=readXP(track.dataset.xpCurrent),required=readXP(track.dataset.xpRequired),progress=readProgress();
   if(Number.isFinite(current)&&current>=0&&Number.isFinite(required)&&required>0&&Number.isFinite(progress))
    track.dataset.xpCurrent=String(required*progress/100);
   update();
  }).observe(fill,{attributes:true,attributeFilter:['style']});
  new MutationObserver(update).observe(track,{attributes:true,attributeFilter:['data-xp-current','data-xp-required']});
  new ResizeObserver(fitLabel).observe(track);
  document.fonts.ready.then(fitLabel);
  update();
 });
}
showScene('inventory');updatePrompts();fit();installXPValues();

refreshEngravings();
for(const id of ['inventoryTabs','pauseTabs'])new MutationObserver(()=>{
 $(id).querySelectorAll('button:not([data-engraved])').forEach(b=>engraveButton(b,b.textContent.trim().toLowerCase().replaceAll(' ','_')));
}).observe($(id),{childList:true});
document.querySelectorAll('.quest-card').forEach(card=>{
 card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label','Open '+card.querySelector('h2').textContent+' journal sample');
 const open=()=>{pauseTab='JOURNAL';pausePage=(questSamples.find(q=>q[0]===card.dataset.quest)||questSamples[0])[1];renderPause();showScene('pause')};
 card.onclick=open;card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}};
});
if($('materialMode')){$('materialMode').value='silver';}
const requested=location.hash.slice(1);if(screens.some(([key])=>key===requested))showScene(requested);
window.__previewReady();
