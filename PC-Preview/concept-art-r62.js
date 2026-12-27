/* R62 concept artwork compositor. Original concept pixels are sampled only
   for passive chrome. Every dynamic content area is excluded by its owner.
   No canvas export, image filter, tiled frame or nonuniform art scale. */
(()=>{'use strict';
const NS='http://www.w3.org/2000/svg',cache=new Map(),records=new Map(),materials=new Map();
let serial=0;
const referenceSurfaces=new Map();
function fitReferenceSurface(host,options){
 const b=host.getBoundingClientRect(),screen=document.getElementById('screen')?.getBoundingClientRect();
 if(!b.width||!b.height)return;
 const w=host.clientWidth||b.width,unit=b.width/w;
 const sw=(screen?.width||b.width)/unit,sh=(screen?.height||b.height)/unit;
 const fit=Math.max(sw/1672,sh/941),ox=(sw-1672*fit)/2,oy=(sh-941*fit)/2;
 // One full-stage material mapping: adjacent live wells expose adjacent pixels.
 host.style.setProperty('background-image','url("'+materialURL()+'")','important');
 host.style.setProperty('background-size',1672*fit+'px '+941*fit+'px','important');
 host.style.setProperty('background-position',(ox-(b.left-(screen?.left||b.left))/unit)+'px '+(oy-(b.top-(screen?.top||b.top))/unit)+'px','important');
 host.style.setProperty('background-repeat','no-repeat','important');
 host.style.setProperty('background-color','#101111','important');
 host.dataset.concept63ReferenceSurface='full-image-r75';
}
function materialURL(){return window.OuroborosOriginal81.url('menu-leather');}
const surfaceObserver=new ResizeObserver(entries=>{for(const e of entries){const o=referenceSurfaces.get(e.target);if(o)fitReferenceSurface(e.target,o);}});
function referenceSurface(host,options){
 if(!host||!options?.scene||!options?.sample)return;
 if(options.scene!=='01_Main_Menu_Load'&&!host.closest?.('#scene-main')){host.style.setProperty('background','none','important');return;}
 materials.set(host,options);referenceSurfaces.set(host,options);surfaceObserver.observe(host);
 host.dataset.concept62=host.dataset.concept62||'surface';fitReferenceSurface(host,options);
}
const sourceSize=scene=>scene==='silver-main-plaque-r79'?[521,941]:scene==='silver-main-underline-r79'?[2172,724]:[scene==='06_Journal'||scene==='15_Item_Actions'?1671:1672,941];
const base='../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/';
const url=scene=>scene==='black-leather-r62'?window.OuroborosOriginal81.url('menu-leather'):scene==='silver-main-plaque-r79'?'../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r79/main-plaque.png':scene==='silver-main-underline-r79'?'../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r79/divider.png':scene==='silver-main-load-r79'?'../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r79/main-load-chrome.png':base+scene.replace(/\.png$/,'')+'.png';
function load(scene){
 if(["02_Inventory","03_Magic","06_Journal","07_General_Stats","08_System_Load"].includes(scene))return Promise.resolve(null);
 const src=url(scene);if(cache.has(src))return cache.get(src);
 const promise=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('Concept artwork could not load: '+scene));image.src=src;});
 cache.set(src,promise);return promise;
}
function element(name,attributes={}){const e=document.createElementNS(NS,name);for(const[k,v]of Object.entries(attributes))e.setAttribute(k,String(v));return e;}
function shape(value,colour){
 if(typeof value==='string')return element('path',{d:value,fill:colour});
 if(Array.isArray(value)&&value.length===4&&typeof value[0]==='number')return element('rect',{x:value[0],y:value[1],width:value[2],height:value[3],fill:colour});
 if(Array.isArray(value))return element('polygon',{points:value.map(p=>p.join(',')).join(' '),fill:colour});
 if(value?.path)return element('path',{d:value.path,fill:colour});
 if(value&&Number.isFinite(value.x))return element('rect',{x:value.x,y:value.y,width:value.w,height:value.h,fill:colour});
 throw new TypeError('Concept mask must be a source rectangle, polygon, or SVG path.');
}
function art(host,options){
 if(!host)return null;
 const sharedBodies={'03_Magic':[39,94,1595,810],'06_Journal':[87,88,1496,818],'07_General_Stats':[128,107,1417,761],'08_System_Load':[142,108,1387,784],'09_Mod_Configuration':[152,111,1367,761]};
 const retired=sharedBodies[options.scene?.replace(/\.png$/,'')];
 if(retired&&options.rect?.every((v,i)=>v===retired[i])){
  for(const old of host.querySelectorAll(':scope>svg.concept62-art,:scope>.nordic-frame71'))old.remove();return null;
 }
 const replacement=window.OuroborosNordicFrame71?.chrome(host,options);if(replacement)return replacement;
 const scene=options.scene.replace(/\.png$/,'');
 if(['02_Inventory','03_Magic','06_Journal','07_General_Stats','08_System_Load'].includes(scene))return null;
 const size=sourceSize(scene),requested=options.rect||[0,0,...size];
 const oldBodies={'03_Magic':[39,94,1595,810],'04_Perk_Tree':[327,73,963,788],'06_Journal':[87,88,1496,818],'07_General_Stats':[128,107,1417,761],'08_System_Load':[142,108,1387,784],'09_Mod_Configuration':[152,111,1367,761]};
 const wholeBody=oldBodies[scene]?.every((v,i)=>v===requested[i]);
 const mapFooter=scene==='05_World_Map'&&requested.every((v,i)=>v===[0,888,1672,45][i]);
 const r=wholeBody?referenceBodyRects64[scene]:mapFooter?[0,880,1672,49]:requested;
 const nordic=(!options.sample&&!options.key?.includes('world-fixture')&&(scene!=='02_Inventory'||host.id==='conceptInventoryChrome62'))?window.OuroborosNordicFrame71?.matching(scene,requested):null;
  const key=options.key||'chrome',id='concept62-mask-'+(++serial),stamp=JSON.stringify(options);
 let old=host.querySelector(':scope > svg.concept62-art[data-key="'+key+'"]');
 if(old?.dataset.stamp===stamp)return old;
 if(old){records.delete(old);old.remove();}
 const svg=element('svg',{class:'concept62-art',viewBox:r.join(' '),preserveAspectRatio:'xMidYMid meet','aria-hidden':'true'});
 svg.dataset.key=key;svg.dataset.scene=scene;svg.dataset.stamp=stamp;
 Object.assign(svg.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',overflow:'visible'});
 const defs=element('defs'),mask=element('mask',{id,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:r[0],y:r[1],width:r[2],height:r[3],'mask-type':'luminance'});
 const keep=mapFooter?referenceMapFooter64:wholeBody&&referencePerimeters64[scene]?.length?(referenceShellKeeps64[scene]||referencePerimeters64[scene]):(options.keep?.length?options.keep:[r]);
 if(wholeBody||mapFooter){Object.assign(svg.style,{left:((r[0]-requested[0])/requested[2]*100)+'%',top:((r[1]-requested[1])/requested[3]*100)+'%',width:(r[2]/requested[2]*100)+'%',height:(r[3]/requested[3]*100)+'%',right:'auto',bottom:'auto'});svg.dataset.extendedContour64='true';}
 for(const p of keep)mask.append(shape(p,'white'));
 for(const p of [...(options.holes||[]),...(nordic?.holes||[])])mask.append(shape(p,'black'));
 defs.append(mask);svg.append(defs);
 const imageRect=scene==='silver-main-load-r79'?[535,170,935,585]:[0,0,...size];
 let image=element('image',{href:url(scene),x:imageRect[0],y:imageRect[1],width:imageRect[2],height:imageRect[3],mask:'url(#'+id+')',preserveAspectRatio:'xMidYMid meet'});
 if(options.sample){const a=options.sample,fit=Math.max(1,r[2]/a[2],r[3]/a[3]),sx=a[0]+(a[2]-r[2]/fit)/2,sy=a[1]+(a[3]-r[3]/fit)/2;image.setAttribute('x',r[0]-sx*fit);image.setAttribute('y',r[1]-sy*fit);image.setAttribute('width',size[0]*fit);image.setAttribute('height',size[1]*fit);}
 let content=image;
 // R64 retires the rival source rail/top edge before placing the one shared
 // Inventory assembly. A second mask preserves each owner's dynamic holes.
 const retirement=referenceNavigationProfiles63[scene]?.rim;
 const movedTitle=scene==='04_Perk_Tree'&&requested.every((v,i)=>v===[548,89,574,54][i]);
 if(retirement?.retired?.length&&options.retireHeader64!==false&&!options.sample&&!movedTitle&&!key.startsWith('protected-')){
  const rid=id+'-retired-header',rm=element('mask',{id:rid,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:r[0],y:r[1],width:r[2],height:r[3],'mask-type':'luminance'});
  rm.append(shape(r,'white'));for(const p of retirement.retired)rm.append(shape(p,'black'));for(const p of retirement.protected||[])rm.append(shape(p,'white'));defs.append(rm);
  const group=element('g',{mask:'url(#'+rid+')'});group.append(content);content=group;svg.dataset.retiredHeader64='true';
 }
 // Source-world fixtures keep their world outside the panel. Only passive
 // chrome crops are limited to the measured outer silver silhouette.
 const limits=referencePerimeters64[scene];
 if(limits?.length&&!options.sample&&!key.startsWith('protected-')&&!(requested[0]===0&&requested[1]===0&&requested[2]>1600)){const pid=id+'-perimeter',pm=element('mask',{id:pid,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:r[0],y:r[1],width:r[2],height:r[3],'mask-type':'luminance'});for(const p of limits)pm.append(shape(p,'white'));defs.append(pm);const group=element('g',{mask:'url(#'+pid+')'});group.append(content);content=group;svg.dataset.sourcePerimeter64='true';}
 if(options.fadeBottom>0){const fid=id+'-seam',grad=element('linearGradient',{id:fid+'-fade',x1:0,y1:(options.fadeEnd??r[1]+r[3])-options.fadeBottom,x2:0,y2:options.fadeEnd??r[1]+r[3],gradientUnits:'userSpaceOnUse'});grad.append(element('stop',{offset:0,'stop-color':'white'}),element('stop',{offset:1,'stop-color':'black'}));const fm=element('mask',{id:fid,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:r[0],y:r[1],width:r[2],height:r[3],'mask-type':'luminance'});fm.append(element('rect',{x:r[0],y:r[1],width:r[2],height:r[3],fill:'url(#'+fid+'-fade)'}));for(const p of options.fadeOpaque||[])fm.append(shape(p,'white'));defs.append(grad,fm);const group=element('g',{mask:'url(#'+fid+')'});group.append(content);content=group;}
 svg.append(content);
  if(nordic)window.OuroborosNordicFrame71.attach(svg,nordic);
  host.append(svg);host.dataset.concept62=host.dataset.concept62||'art';
 records.set(svg,{scene,rect:r,holes:(options.holes||[]).length,keep:keep.length,sourcePixelsUnmodified:true});
 load(scene).then(()=>{svg.dataset.ready='true';}).catch(e=>{svg.dataset.ready='false';console.error(e);});
 return svg;
}
function box(host,r,scale=1){
 const q=Array.isArray(r)?r:[r.x,r.y,r.w,r.h];
 for(const[k,v]of [['left',q[0]],['top',q[1]],['width',q[2]],['height',q[3]]])host.style.setProperty(k,v*scale+'px','important');
 return host;
}
// Generated data is shared with the native visible-bounds fit and static QA.
const INVENTORY_FIT79=/* INVENTORY_FIT79_BEGIN */{"revision":"R86-expanded-screen","canonicalStage":[1672,941],"nativeReferenceWidth":1536,"visibleBounds":[6,0,1660,941],"gutterFraction":0.002,"mode":"uniform contain visible bounds","formula":"scale=min(width*(1-2*gutter)/bounds.w,height*(1-2*gutter)/bounds.h); offset=(viewport-bounds.size*scale)/2-bounds.xy*scale","previewLogicalStage":[1280,720],"note":"Expanded viewport fit, stationary enlarged top tabs, full screen utilization."}/* INVENTORY_FIT79_END */;
const SHARED_MENU79=/* SHARED_MENU79_BEGIN */{"revision":"R87-witcher-fullscreen","canonicalStage":[1672,941],"outer":[0,0,1672,941],"content":[28,92,1616,826],"navigation":[80,0,1512,90],"fitSpec":"inventory-fit-r79.json","tabGeometry":"Six stationary enlarged top tabs","sourceBounds":{"inventory":[12,54,1648,886],"magic":[76,88,1520,808],"perks":[0,56,1672,876],"map":[0,0,1672,941],"journal":[56,82,1560,806],"stats":[104,96,1464,782],"system":[104,96,1464,798],"mcm":[128,104,1416,778]},"mapping":"Uniformly contain route sourceBounds in content, then apply the fixed inventory visible-bounds fit. Outer frame and top navigation remain stationary across all scenes.","approvedMenuFooter":[102,804,1488,36]}/* SHARED_MENU79_END */;
function fitInventory79(width,height){
 const b=INVENTORY_FIT79.visibleBounds,g=INVENTORY_FIT79.gutterFraction;
 width=Math.max(1,width);height=Math.max(1,height);
 const scale=Math.min(width*(1-2*g)/(INVENTORY_FIT79.scaleBounds||b)[2],height*(1-2*g)/(INVENTORY_FIT79.scaleBounds||b)[3]);
 return{scale,offset:[(width-b[2]*scale)/2-b[0]*scale,(height-b[3]*scale)/2-b[1]*scale],bounds:b.slice(),viewport:[width,height]};
}
// Fit live route content independently of the stationary shell. One scalar
// is applied to artwork, typography and its actual DOM input owners together.
function fitSharedContent79(width,height,route){
 const shell=fitInventory79(width,height),source=SHARED_MENU79.sourceBounds[route];
 if(!source)throw new RangeError('Unknown shared menu route: '+route);
 if(route==='inventory')return{...shell,source:source.slice(),content:source.slice(),localScale:1};
 const c=SHARED_MENU79.content,q=Math.min(c[2]/source[2],c[3]/source[3]);
 const x=c[0]+(c[2]-source[2]*q)/2-source[0]*q,y=c[1]+(c[3]-source[3]*q)/2-source[1]*q;
 return{scale:shell.scale*q,offset:[shell.offset[0]+x*shell.scale,shell.offset[1]+y*shell.scale],source:source.slice(),content:c.slice(),localScale:q,viewport:shell.viewport};
}
function applySharedContent79(host,route,unit=1536/1672,origin=[0,0]){
 const screen=document.getElementById('screen'),owner=host?.offsetParent||host?.parentElement;if(!screen||!owner)return null;
 const sb=screen.getBoundingClientRect(),pb=owner.getBoundingClientRect();if(!(sb.width>0&&pb.width>0))return null;
 const screenUnit=sb.width/(screen.clientWidth||sb.width),parentUnit=pb.width/(owner.clientWidth||pb.width);
 const fit=fitSharedContent79(screen.clientWidth||1280,screen.clientHeight||720,route),ratio=screenUnit/parentUnit;
 host.dataset.sharedMenuRoute79=route;
 host.style.setProperty('position','absolute','important');host.style.setProperty('inset','auto','important');host.style.setProperty('margin','0','important');
 host.style.setProperty('left',((sb.left-pb.left)/parentUnit+(fit.offset[0]+origin[0]*fit.scale)*ratio)+'px','important');
 host.style.setProperty('top',((sb.top-pb.top)/parentUnit+(fit.offset[1]+origin[1]*fit.scale)*ratio)+'px','important');
 host.style.setProperty('transform-origin','0 0','important');host.style.setProperty('transform','scale('+fit.scale*ratio/unit+')','important');
 return fit;
}
function sharedShell79(scene){
 const routes={'02_Inventory':'inventory','03_Magic':'magic','04_Perk_Tree':'perks','05_World_Map':'map','06_Journal':'journal','07_General_Stats':'stats','08_System_Load':'system','09_Mod_Configuration':'mcm'},route=routes[scene];
 const parent=document.getElementById(['journal','stats','system','mcm'].includes(route)?'scene-pause':'scene-inventory');
 for(const old of document.querySelectorAll('.shared-menu-shell79'))old.style.setProperty('display','none','important');
 if(!parent||!route||route==='inventory'||!window.OuroborosNordicFrame71)return;
 let host=parent.querySelector(':scope>.shared-menu-shell79');
 if(!host){host=document.createElement('div');host.className='shared-menu-shell79';host.setAttribute('aria-hidden','true');parent.append(host);}
 host.dataset.sharedMenuRoute79=route;Object.assign(host.style,{position:'absolute',pointerEvents:'none',zIndex:'1',overflow:'visible'});host.style.setProperty('display','block','important');
 const r=SHARED_MENU79.outer;placeScreen(host,r,{inventory:true});
 const crimson=document.documentElement.dataset.weatheredFinish==='crimson';
 const stamp='witcher-fullscreen-v1:'+r.join(':')+':'+materialURL()+':'+(crimson?'crimson':'silver');if(host.dataset.stamp===stamp)return;host.dataset.stamp=stamp;host.replaceChildren();
 const svg=element('svg',{viewBox:r.join(' '),'aria-hidden':'true',preserveAspectRatio:'xMidYMid slice'});Object.assign(svg.style,{position:'absolute',inset:0,width:'100%',height:'100%',overflow:'visible'});
 const defs=element('defs'),vig=element('radialGradient',{id:'sharedWitcherVig89',cx:'50%',cy:'48%',r:'64%'});
 vig.append(element('stop',{offset:'0%','stop-color':crimson?'#16070a':'#0c0f14','stop-opacity':'0.26'}));
 vig.append(element('stop',{offset:'65%','stop-color':crimson?'#0d0507':'#080a0d','stop-opacity':'0.58'}));
 vig.append(element('stop',{offset:'100%','stop-color':'#040406','stop-opacity':'0.92'}));
 defs.append(vig);svg.append(defs);
 svg.append(element('rect',{x:-240,y:-180,width:2152,height:1301,fill:'#090a0d'}));
 svg.append(element('image',{href:materialURL(),x:-240,y:-180,width:2152,height:1301,preserveAspectRatio:'xMidYMid slice',opacity:'0.92'}));
 svg.append(element('rect',{x:-240,y:-180,width:2152,height:1301,fill:'url(#sharedWitcherVig89)'}));
 host.append(svg);
}
function applyInventoryFit79(){
 const screen=document.getElementById('screen'),canvas=document.getElementById('invCanvas');if(!screen||!canvas)return null;
 const fit=fitInventory79(screen.clientWidth||1280,screen.clientHeight||720),F=INVENTORY_FIT79.nativeReferenceWidth/INVENTORY_FIT79.canonicalStage[0];
 canvas.style.setProperty('--inventory-fit-left79',fit.offset[0]+'px');canvas.style.setProperty('--inventory-fit-top79',fit.offset[1]+'px');canvas.style.setProperty('--inventory-fit-scale79',String(fit.scale/F));
 return fit;
}
function placeScreen(host,r,options={}){
 const screen=document.getElementById('screen'),owner=host.offsetParent||host.parentElement;
 if(!screen||!owner)return;
 const s=screen.getBoundingClientRect(),p=owner.getBoundingClientRect();
 const sw=screen.clientWidth||s.width,sh=screen.clientHeight||s.height,screenUnit=s.width/sw,parentUnit=p.width&&owner.clientWidth?p.width/owner.clientWidth:1;
 const fit=options.inventory?fitInventory79(sw,sh):{scale:Math.min(sw/1672,sh/941),offset:[0,0]},ratio=screenUnit/parentUnit;
 box(host,[(s.left-p.left)/parentUnit+(fit.offset[0]+r[0]*fit.scale)*ratio,(s.top-p.top)/parentUnit+(fit.offset[1]+r[1]*fit.scale)*ratio,r[2]*fit.scale*ratio,r[3]*fit.scale*ratio]);
 host.style.setProperty('transform','none','important');host.style.setProperty('margin','0','important');
}

function surface(host,options={}){
 if(options.scene&&options.sample)return referenceSurface(host,options);
 if(!host.closest?.('#scene-main')&&host.closest?.('#scene-pause,#nativePage,#backpack')){host.style.setProperty('background','none','important');return;}
 materials.set(host,options);
 const source=window.OuroborosOriginal81.url('menu-leather');
 host.dataset.concept62=host.dataset.concept62||'surface';
 host.style.setProperty('background-image','url("'+source+'")','important');
 host.style.setProperty('background-repeat','no-repeat','important');
 host.style.setProperty('background-position','center','important');
 host.style.setProperty('background-size',options.size||'cover','important');
 host.style.setProperty('background-color','#0d1011','important');
}
function stripLegacy(host){
 if(!host)return;host.dataset.concept62=host.dataset.concept62||'surface';
 for(const el of host.querySelectorAll(':scope > .modern-metal,:scope > .book-cover-canvas,:scope > .book-material-canvas,:scope > .book-frame-canvas,:scope > .component-book64,:scope > .reference-frame37,:scope > .perimeter46,:scope > .fit52-layer'))el.style.setProperty('display','none','important');
}
/* NAV63_DATA_BEGIN */const referenceNavigationProfiles63={"02_Inventory":{"menuScene":"02_Inventory","sourceScene":"02_Inventory","rect":[379,7,916,92],"sourceRect":[379,7,916,92],"keep":[[[380,9],[405,21],[434,11],[437,7],[440,12],[455,16],[470,30],[471,37],[455,28],[448,30],[443,42],[442,49],[447,57],[455,62],[466,61],[462,71],[454,77],[436,78],[431,69],[422,78],[384,79],[394,67],[400,51],[404,37],[397,28],[388,24]],[[1284,24],[1275,28],[1268,37],[1272,51],[1278,67],[1288,79],[1250,78],[1241,69],[1236,78],[1218,77],[1210,71],[1206,61],[1217,62],[1225,57],[1230,49],[1229,42],[1224,30],[1217,28],[1201,37],[1202,30],[1217,16],[1232,12],[1235,7],[1238,11],[1267,21],[1292,9]],[[486,34],[1186,34],[1195,38],[1205,45],[1214,49],[1222,51],[1226,50],[1226,60],[1210,80],[462,80],[445,60],[444,50],[449,51],[457,50],[468,46],[478,39]],[[802,75],[819,79],[837,97],[852,80],[873,75]]],"slots":[[742,39,191,35],[538,40,166,34],[983,40,153,34],[485,42,41,28],[1141,42,45,28]],"captionHoles":[[[561,39],[676,39],[676,65],[561,65]],[[748,39],[926,39],[926,65],[748,65]],[[1000,39],[1105,39],[1105,65],[1000,65]]],"keyHoles":[[[510,48],[511,48],[511,49],[515,48],[518,51],[517,56],[519,57],[519,60],[517,62],[516,62],[515,62],[515,63],[509,63],[509,62],[508,62],[508,61],[509,61],[509,51],[508,51],[508,50]],[[499,49],[503,49],[503,50],[504,50],[504,51],[503,51],[503,60],[504,60],[505,60],[506,58],[508,59],[508,60],[508,61],[506,63],[499,63],[499,62],[498,62],[498,61],[499,61],[499,51],[498,51]],[[493,62],[497,66],[493,66]],[[1175,46],[1179,46],[1181,48],[1181,53],[1177,50],[1177,49],[1177,48]],[[1154,48],[1157,48],[1157,49],[1158,49],[1159,49],[1161,51],[1161,54],[1159,55],[1159,58],[1161,59],[1161,60],[1161,61],[1163,60],[1163,51],[1162,51],[1162,50],[1166,49],[1166,48],[1170,49],[1172,51],[1172,54],[1171,54],[1171,55],[1171,56],[1173,57],[1172,61],[1169,62],[1169,63],[1163,63],[1163,62],[1159,63],[1156,60],[1155,63],[1151,63],[1151,62],[1150,62],[1150,61],[1151,61],[1151,50],[1154,49]],[[1179,59],[1181,60],[1181,61],[1181,62],[1177,66],[1173,66]]],"captionWells":[[561,39,115,26],[748,39,178,26],[1000,39,105,26]],"keyWells":[[493,46,31,20],[1147,46,34,20]],"captionSample":[535,40,26,26],"captionSamples":[[535,37,26,30],[923,37,15,30],[1103,37,30,30]],"captionFeather":[6,2],"fixedCaptionsRetained":true,"sourceSha256":"eee4a59e8831e22041953858fc603273ede3f011b4a9f33c4a9fbb14cd4fce8b","sourcePixelsUnmodified":true,"frameScale":"uniform","rim":{"sourceScene":"02_Inventory","pieces":[],"body":[44,78,1584,848],"sourceBody":[44,78,1584,848],"ground":[],"groundHoles":[],"groundRect":[0,0,1,1],"groundSource":"black-leather-r62","groundSample":[0,0,1672,941],"groundFadeBottom":10,"groundFadeEnd":92,"groundOpaque":[],"groundMaterialScale":1,"retired":[],"protected":[]},"labels":["INVENTORY","SYSTEM","MAGIC"],"bounds":[379,7,916,92]},"03_Magic":{"menuScene":"03_Magic","sourceScene":"02_Inventory","rect":[379,7,916,92],"sourceRect":[379,7,916,92],"keep":[[[380,9],[405,21],[434,11],[437,7],[440,12],[455,16],[470,30],[471,37],[455,28],[448,30],[443,42],[442,49],[447,57],[455,62],[466,61],[462,71],[454,77],[436,78],[431,69],[422,78],[384,79],[394,67],[400,51],[404,37],[397,28],[388,24]],[[1284,24],[1275,28],[1268,37],[1272,51],[1278,67],[1288,79],[1250,78],[1241,69],[1236,78],[1218,77],[1210,71],[1206,61],[1217,62],[1225,57],[1230,49],[1229,42],[1224,30],[1217,28],[1201,37],[1202,30],[1217,16],[1232,12],[1235,7],[1238,11],[1267,21],[1292,9]],[[486,34],[1186,34],[1195,38],[1205,45],[1214,49],[1222,51],[1226,50],[1226,60],[1210,80],[462,80],[445,60],[444,50],[449,51],[457,50],[468,46],[478,39]],[[802,75],[819,79],[837,97],[852,80],[873,75]]],"slots":[[742,39,191,35],[538,40,166,34],[983,40,153,34],[485,42,41,28],[1141,42,45,28]],"captionHoles":[[[561,39],[676,39],[676,65],[561,65]],[[748,39],[926,39],[926,65],[748,65]],[[1000,39],[1105,39],[1105,65],[1000,65]]],"keyHoles":[[[510,48],[511,48],[511,49],[515,48],[518,51],[517,56],[519,57],[519,60],[517,62],[516,62],[515,62],[515,63],[509,63],[509,62],[508,62],[508,61],[509,61],[509,51],[508,51],[508,50]],[[499,49],[503,49],[503,50],[504,50],[504,51],[503,51],[503,60],[504,60],[505,60],[506,58],[508,59],[508,60],[508,61],[506,63],[499,63],[499,62],[498,62],[498,61],[499,61],[499,51],[498,51]],[[493,62],[497,66],[493,66]],[[1175,46],[1179,46],[1181,48],[1181,53],[1177,50],[1177,49],[1177,48]],[[1154,48],[1157,48],[1157,49],[1158,49],[1159,49],[1161,51],[1161,54],[1159,55],[1159,58],[1161,59],[1161,60],[1161,61],[1163,60],[1163,51],[1162,51],[1162,50],[1166,49],[1166,48],[1170,49],[1172,51],[1172,54],[1171,54],[1171,55],[1171,56],[1173,57],[1172,61],[1169,62],[1169,63],[1163,63],[1163,62],[1159,63],[1156,60],[1155,63],[1151,63],[1151,62],[1150,62],[1150,61],[1151,61],[1151,50],[1154,49]],[[1179,59],[1181,60],[1181,61],[1181,62],[1177,66],[1173,66]]],"captionWells":[[561,39,115,26],[748,39,178,26],[1000,39,105,26]],"keyWells":[[493,46,31,20],[1147,46,34,20]],"captionSample":[535,40,26,26],"captionSamples":[[535,37,26,30],[923,37,15,30],[1103,37,30,30]],"captionFeather":[6,2],"fixedCaptionsRetained":false,"sourceSha256":"eee4a59e8831e22041953858fc603273ede3f011b4a9f33c4a9fbb14cd4fce8b","sourcePixelsUnmodified":true,"frameScale":"uniform","rim":{"sourceScene":"02_Inventory","pieces":[],"body":[39.5,94,1593.0,812],"sourceBody":[39,94,1595,812],"ground":[[[379,78],[1295,78],[1295,108],[379,108]]],"groundHoles":[[[414,156],[436,135],[597,135],[646,122],[700,106],[755,122],[805,135],[965,135],[986,156],[986,776],[965,794],[436,794],[414,776]],[[994,183],[1002,169],[1012,158],[1024,148],[1042,138],[1073,128],[1120,124],[1254,120],[1288,98],[1325,120],[1468,124],[1525,132],[1558,148],[1583,169],[1592,183],[1592,773],[1570,795],[1016,795],[994,773]]],"groundRect":[379,78,916,30],"groundSource":"black-leather-r62","groundSample":[0,0,1672,941],"groundFadeBottom":10,"groundFadeEnd":108,"groundOpaque":[],"groundMaterialScale":1,"retired":[[[303,66],[318,52],[376,52],[381,84],[318,84]],[[1369,66],[1353,52],[1298,52],[1291,84],[1354,84]],[[469,40],[1198,40],[1198,95],[469,95]],[[373,13],[405,13],[440,27],[476,30],[476,58],[448,56],[466,78],[477,88],[473,99],[402,96],[373,81],[387,52]],[[1297,13],[1265,13],[1230,27],[1194,30],[1194,58],[1222,56],[1204,78],[1193,88],[1197,99],[1268,96],[1297,81],[1283,52]],[[714,40],[947,40],[969,65],[947,93],[853,93],[835,107],[818,93],[714,93],[733,66]]],"protected":[]},"labels":["MAGIC","INVENTORY","PERK TREE"],"bounds":[379,7,916,101]},"04_Perk_Tree":{"menuScene":"04_Perk_Tree","sourceScene":"02_Inventory","rect":[379,7,916,92],"sourceRect":[379,7,916,92],"keep":[[[380,9],[405,21],[434,11],[437,7],[440,12],[455,16],[470,30],[471,37],[455,28],[448,30],[443,42],[442,49],[447,57],[455,62],[466,61],[462,71],[454,77],[436,78],[431,69],[422,78],[384,79],[394,67],[400,51],[404,37],[397,28],[388,24]],[[1284,24],[1275,28],[1268,37],[1272,51],[1278,67],[1288,79],[1250,78],[1241,69],[1236,78],[1218,77],[1210,71],[1206,61],[1217,62],[1225,57],[1230,49],[1229,42],[1224,30],[1217,28],[1201,37],[1202,30],[1217,16],[1232,12],[1235,7],[1238,11],[1267,21],[1292,9]],[[486,34],[1186,34],[1195,38],[1205,45],[1214,49],[1222,51],[1226,50],[1226,60],[1210,80],[462,80],[445,60],[444,50],[449,51],[457,50],[468,46],[478,39]],[[802,75],[819,79],[837,97],[852,80],[873,75]]],"slots":[[742,39,191,35],[538,40,166,34],[983,40,153,34],[485,42,41,28],[1141,42,45,28]],"captionHoles":[[[561,39],[676,39],[676,65],[561,65]],[[748,39],[926,39],[926,65],[748,65]],[[1000,39],[1105,39],[1105,65],[1000,65]]],"keyHoles":[[[510,48],[511,48],[511,49],[515,48],[518,51],[517,56],[519,57],[519,60],[517,62],[516,62],[515,62],[515,63],[509,63],[509,62],[508,62],[508,61],[509,61],[509,51],[508,51],[508,50]],[[499,49],[503,49],[503,50],[504,50],[504,51],[503,51],[503,60],[504,60],[505,60],[506,58],[508,59],[508,60],[508,61],[506,63],[499,63],[499,62],[498,62],[498,61],[499,61],[499,51],[498,51]],[[493,62],[497,66],[493,66]],[[1175,46],[1179,46],[1181,48],[1181,53],[1177,50],[1177,49],[1177,48]],[[1154,48],[1157,48],[1157,49],[1158,49],[1159,49],[1161,51],[1161,54],[1159,55],[1159,58],[1161,59],[1161,60],[1161,61],[1163,60],[1163,51],[1162,51],[1162,50],[1166,49],[1166,48],[1170,49],[1172,51],[1172,54],[1171,54],[1171,55],[1171,56],[1173,57],[1172,61],[1169,62],[1169,63],[1163,63],[1163,62],[1159,63],[1156,60],[1155,63],[1151,63],[1151,62],[1150,62],[1150,61],[1151,61],[1151,50],[1154,49]],[[1179,59],[1181,60],[1181,61],[1181,62],[1177,66],[1173,66]]],"captionWells":[[561,39,115,26],[748,39,178,26],[1000,39,105,26]],"keyWells":[[493,46,31,20],[1147,46,34,20]],"captionSample":[535,40,26,26],"captionSamples":[[535,37,26,30],[923,37,15,30],[1103,37,30,30]],"captionFeather":[6,2],"fixedCaptionsRetained":false,"sourceSha256":"eee4a59e8831e22041953858fc603273ede3f011b4a9f33c4a9fbb14cd4fce8b","sourcePixelsUnmodified":true,"frameScale":"uniform","rim":{"sourceScene":"02_Inventory","pieces":[],"body":[315.5,71,989.0,792],"sourceBody":[319,71,981,792],"ground":[],"groundHoles":[],"groundRect":[0,0,1,1],"groundSource":"black-leather-r62","groundSample":[0,0,1672,941],"groundFadeBottom":10,"groundFadeEnd":85,"groundOpaque":[],"groundMaterialScale":1,"retired":[[[465,43],[478,28],[1202,28],[1215,43],[1202,60],[478,60]],[[720,43],[740,24],[933,24],[953,43],[934,61],[850,61],[838,67],[826,61],[738,61]],[[402,29],[422,27],[442,31],[453,41],[437,36],[433,45],[441,54],[454,54],[447,61],[433,62],[418,52]],[[1272,29],[1252,27],[1232,31],[1221,41],[1237,36],[1241,45],[1233,54],[1220,54],[1227,61],[1241,62],[1256,52]]],"protected":[]},"labels":["PERK TREE","MAGIC","MAP"],"bounds":[379,7,916,92]},"05_World_Map":{"menuScene":"05_World_Map","sourceScene":"02_Inventory","rect":[379,7,916,92],"sourceRect":[379,7,916,92],"keep":[[[380,9],[405,21],[434,11],[437,7],[440,12],[455,16],[470,30],[471,37],[455,28],[448,30],[443,42],[442,49],[447,57],[455,62],[466,61],[462,71],[454,77],[436,78],[431,69],[422,78],[384,79],[394,67],[400,51],[404,37],[397,28],[388,24]],[[1284,24],[1275,28],[1268,37],[1272,51],[1278,67],[1288,79],[1250,78],[1241,69],[1236,78],[1218,77],[1210,71],[1206,61],[1217,62],[1225,57],[1230,49],[1229,42],[1224,30],[1217,28],[1201,37],[1202,30],[1217,16],[1232,12],[1235,7],[1238,11],[1267,21],[1292,9]],[[486,34],[1186,34],[1195,38],[1205,45],[1214,49],[1222,51],[1226,50],[1226,60],[1210,80],[462,80],[445,60],[444,50],[449,51],[457,50],[468,46],[478,39]],[[802,75],[819,79],[837,97],[852,80],[873,75]]],"slots":[[742,39,191,35],[538,40,166,34],[983,40,153,34],[485,42,41,28],[1141,42,45,28]],"captionHoles":[[[561,39],[676,39],[676,65],[561,65]],[[748,39],[926,39],[926,65],[748,65]],[[1000,39],[1105,39],[1105,65],[1000,65]]],"keyHoles":[[[510,48],[511,48],[511,49],[515,48],[518,51],[517,56],[519,57],[519,60],[517,62],[516,62],[515,62],[515,63],[509,63],[509,62],[508,62],[508,61],[509,61],[509,51],[508,51],[508,50]],[[499,49],[503,49],[503,50],[504,50],[504,51],[503,51],[503,60],[504,60],[505,60],[506,58],[508,59],[508,60],[508,61],[506,63],[499,63],[499,62],[498,62],[498,61],[499,61],[499,51],[498,51]],[[493,62],[497,66],[493,66]],[[1175,46],[1179,46],[1181,48],[1181,53],[1177,50],[1177,49],[1177,48]],[[1154,48],[1157,48],[1157,49],[1158,49],[1159,49],[1161,51],[1161,54],[1159,55],[1159,58],[1161,59],[1161,60],[1161,61],[1163,60],[1163,51],[1162,51],[1162,50],[1166,49],[1166,48],[1170,49],[1172,51],[1172,54],[1171,54],[1171,55],[1171,56],[1173,57],[1172,61],[1169,62],[1169,63],[1163,63],[1163,62],[1159,63],[1156,60],[1155,63],[1151,63],[1151,62],[1150,62],[1150,61],[1151,61],[1151,50],[1154,49]],[[1179,59],[1181,60],[1181,61],[1181,62],[1177,66],[1173,66]]],"captionWells":[[561,39,115,26],[748,39,178,26],[1000,39,105,26]],"keyWells":[[493,46,31,20],[1147,46,34,20]],"captionSample":[535,40,26,26],"captionSamples":[[535,37,26,30],[923,37,15,30],[1103,37,30,30]],"captionFeather":[6,2],"fixedCaptionsRetained":false,"sourceSha256":"eee4a59e8831e22041953858fc603273ede3f011b4a9f33c4a9fbb14cd4fce8b","sourcePixelsUnmodified":true,"frameScale":"uniform","rim":{"sourceScene":"02_Inventory","pieces":[],"body":[44,78,1584,848],"sourceBody":[44,78,1584,848],"ground":[],"groundHoles":[],"groundRect":[0,0,1,1],"groundSource":"black-leather-r62","groundSample":[0,0,1672,941],"groundFadeBottom":10,"groundFadeEnd":92,"groundOpaque":[],"groundMaterialScale":1,"retired":[[[365,45],[380,31],[421,31],[435,45],[420,62],[380,62]],[[1237,45],[1251,31],[1293,31],[1306,45],[1293,62],[1251,62]],[[481,44],[515,28],[1155,28],[1192,45],[1154,65],[515,65]],[[751,44],[772,27],[897,27],[921,44],[900,65],[851,65],[838,77],[826,65],[774,65]],[[436,28],[458,25],[475,21],[496,29],[487,37],[475,34],[464,39],[467,49],[482,54],[496,50],[489,62],[472,65],[450,55]],[[1236,28],[1214,25],[1197,21],[1176,29],[1185,37],[1197,34],[1208,39],[1205,49],[1190,54],[1176,50],[1183,62],[1200,65],[1222,55]]],"protected":[]},"labels":["MAP","PERK TREE","JOURNAL"],"bounds":[379,7,916,92]},"06_Journal":{"menuScene":"06_Journal","sourceScene":"02_Inventory","rect":[379,7,916,92],"sourceRect":[379,7,916,92],"keep":[[[380,9],[405,21],[434,11],[437,7],[440,12],[455,16],[470,30],[471,37],[455,28],[448,30],[443,42],[442,49],[447,57],[455,62],[466,61],[462,71],[454,77],[436,78],[431,69],[422,78],[384,79],[394,67],[400,51],[404,37],[397,28],[388,24]],[[1284,24],[1275,28],[1268,37],[1272,51],[1278,67],[1288,79],[1250,78],[1241,69],[1236,78],[1218,77],[1210,71],[1206,61],[1217,62],[1225,57],[1230,49],[1229,42],[1224,30],[1217,28],[1201,37],[1202,30],[1217,16],[1232,12],[1235,7],[1238,11],[1267,21],[1292,9]],[[486,34],[1186,34],[1195,38],[1205,45],[1214,49],[1222,51],[1226,50],[1226,60],[1210,80],[462,80],[445,60],[444,50],[449,51],[457,50],[468,46],[478,39]],[[802,75],[819,79],[837,97],[852,80],[873,75]]],"slots":[[742,39,191,35],[538,40,166,34],[983,40,153,34],[485,42,41,28],[1141,42,45,28]],"captionHoles":[[[561,39],[676,39],[676,65],[561,65]],[[748,39],[926,39],[926,65],[748,65]],[[1000,39],[1105,39],[1105,65],[1000,65]]],"keyHoles":[[[510,48],[511,48],[511,49],[515,48],[518,51],[517,56],[519,57],[519,60],[517,62],[516,62],[515,62],[515,63],[509,63],[509,62],[508,62],[508,61],[509,61],[509,51],[508,51],[508,50]],[[499,49],[503,49],[503,50],[504,50],[504,51],[503,51],[503,60],[504,60],[505,60],[506,58],[508,59],[508,60],[508,61],[506,63],[499,63],[499,62],[498,62],[498,61],[499,61],[499,51],[498,51]],[[493,62],[497,66],[493,66]],[[1175,46],[1179,46],[1181,48],[1181,53],[1177,50],[1177,49],[1177,48]],[[1154,48],[1157,48],[1157,49],[1158,49],[1159,49],[1161,51],[1161,54],[1159,55],[1159,58],[1161,59],[1161,60],[1161,61],[1163,60],[1163,51],[1162,51],[1162,50],[1166,49],[1166,48],[1170,49],[1172,51],[1172,54],[1171,54],[1171,55],[1171,56],[1173,57],[1172,61],[1169,62],[1169,63],[1163,63],[1163,62],[1159,63],[1156,60],[1155,63],[1151,63],[1151,62],[1150,62],[1150,61],[1151,61],[1151,50],[1154,49]],[[1179,59],[1181,60],[1181,61],[1181,62],[1177,66],[1173,66]]],"captionWells":[[561,39,115,26],[748,39,178,26],[1000,39,105,26]],"keyWells":[[493,46,31,20],[1147,46,34,20]],"captionSample":[535,40,26,26],"captionSamples":[[535,37,26,30],[923,37,15,30],[1103,37,30,30]],"captionFeather":[6,2],"fixedCaptionsRetained":false,"sourceSha256":"eee4a59e8831e22041953858fc603273ede3f011b4a9f33c4a9fbb14cd4fce8b","sourcePixelsUnmodified":true,"frameScale":"uniform","rim":{"sourceScene":"02_Inventory","pieces":[],"body":[89.5,88,1494.0,824],"sourceBody":[87,88,1500,824],"ground":[[[379,78],[1295,78],[1295,102],[379,102]]],"groundHoles":[[[696,101],[978,101],[978,134],[696,134]]],"groundRect":[379,78,916,24],"groundSource":"black-leather-r62","groundSample":[0,0,1672,941],"groundFadeBottom":10,"groundFadeEnd":102,"groundOpaque":[],"groundMaterialScale":1,"retired":[[[365,57],[389,34],[1284,34],[1308,57],[1285,84],[389,84]],[[694,58],[717,35],[955,35],[979,58],[956,82],[849,82],[836,96],[822,82],[715,82]],[[328,52],[332,37],[349,23],[362,20],[354,35],[363,43],[379,42],[396,30],[390,47],[373,57],[379,74],[396,82],[367,94],[341,94],[353,75]],[[1340,52],[1336,37],[1319,23],[1306,20],[1314,35],[1305,43],[1289,42],[1272,30],[1278,47],[1295,57],[1289,74],[1272,82],[1301,94],[1327,94],[1315,75]]],"protected":[]},"labels":["JOURNAL","MAP","GENERAL STATS"],"bounds":[379,7,916,95]},"07_General_Stats":{"menuScene":"07_General_Stats","sourceScene":"02_Inventory","rect":[379,7,916,92],"sourceRect":[379,7,916,92],"keep":[[[380,9],[405,21],[434,11],[437,7],[440,12],[455,16],[470,30],[471,37],[455,28],[448,30],[443,42],[442,49],[447,57],[455,62],[466,61],[462,71],[454,77],[436,78],[431,69],[422,78],[384,79],[394,67],[400,51],[404,37],[397,28],[388,24]],[[1284,24],[1275,28],[1268,37],[1272,51],[1278,67],[1288,79],[1250,78],[1241,69],[1236,78],[1218,77],[1210,71],[1206,61],[1217,62],[1225,57],[1230,49],[1229,42],[1224,30],[1217,28],[1201,37],[1202,30],[1217,16],[1232,12],[1235,7],[1238,11],[1267,21],[1292,9]],[[486,34],[1186,34],[1195,38],[1205,45],[1214,49],[1222,51],[1226,50],[1226,60],[1210,80],[462,80],[445,60],[444,50],[449,51],[457,50],[468,46],[478,39]],[[802,75],[819,79],[837,97],[852,80],[873,75]]],"slots":[[742,39,191,35],[538,40,166,34],[983,40,153,34],[485,42,41,28],[1141,42,45,28]],"captionHoles":[[[561,39],[676,39],[676,65],[561,65]],[[748,39],[926,39],[926,65],[748,65]],[[1000,39],[1105,39],[1105,65],[1000,65]]],"keyHoles":[[[510,48],[511,48],[511,49],[515,48],[518,51],[517,56],[519,57],[519,60],[517,62],[516,62],[515,62],[515,63],[509,63],[509,62],[508,62],[508,61],[509,61],[509,51],[508,51],[508,50]],[[499,49],[503,49],[503,50],[504,50],[504,51],[503,51],[503,60],[504,60],[505,60],[506,58],[508,59],[508,60],[508,61],[506,63],[499,63],[499,62],[498,62],[498,61],[499,61],[499,51],[498,51]],[[493,62],[497,66],[493,66]],[[1175,46],[1179,46],[1181,48],[1181,53],[1177,50],[1177,49],[1177,48]],[[1154,48],[1157,48],[1157,49],[1158,49],[1159,49],[1161,51],[1161,54],[1159,55],[1159,58],[1161,59],[1161,60],[1161,61],[1163,60],[1163,51],[1162,51],[1162,50],[1166,49],[1166,48],[1170,49],[1172,51],[1172,54],[1171,54],[1171,55],[1171,56],[1173,57],[1172,61],[1169,62],[1169,63],[1163,63],[1163,62],[1159,63],[1156,60],[1155,63],[1151,63],[1151,62],[1150,62],[1150,61],[1151,61],[1151,50],[1154,49]],[[1179,59],[1181,60],[1181,61],[1181,62],[1177,66],[1173,66]]],"captionWells":[[561,39,115,26],[748,39,178,26],[1000,39,105,26]],"keyWells":[[493,46,31,20],[1147,46,34,20]],"captionSample":[535,40,26,26],"captionSamples":[[535,37,26,30],[923,37,15,30],[1103,37,30,30]],"captionFeather":[6,2],"fixedCaptionsRetained":false,"sourceSha256":"eee4a59e8831e22041953858fc603273ede3f011b4a9f33c4a9fbb14cd4fce8b","sourcePixelsUnmodified":true,"frameScale":"uniform","rim":{"sourceScene":"02_Inventory","pieces":[],"body":[126.5,107,1420.0,764],"sourceBody":[126,107,1421,764],"ground":[[[379,78],[1295,78],[1295,121],[379,121]]],"groundHoles":[],"groundRect":[379,78,916,43],"groundSource":"black-leather-r62","groundSample":[0,0,1672,941],"groundFadeBottom":10,"groundFadeEnd":121,"groundOpaque":[],"groundMaterialScale":1,"retired":[[[447,76],[463,59],[1226,59],[1245,76],[1225,96],[465,96]],[[708,59],[969,59],[988,76],[969,95],[861,95],[847,108],[835,95],[708,95],[727,77]],[[394,62],[416,61],[432,58],[443,67],[428,67],[419,76],[426,86],[439,86],[431,94],[415,93],[405,82]],[[1297,62],[1275,61],[1259,58],[1248,67],[1263,67],[1272,76],[1265,86],[1252,86],[1260,94],[1276,93],[1286,82]]],"protected":[]},"labels":["GENERAL STATS","JOURNAL","SYSTEM"],"bounds":[379,7,916,114]},"08_System_Load":{"menuScene":"08_System_Load","sourceScene":"02_Inventory","rect":[379,7,916,92],"sourceRect":[379,7,916,92],"keep":[[[380,9],[405,21],[434,11],[437,7],[440,12],[455,16],[470,30],[471,37],[455,28],[448,30],[443,42],[442,49],[447,57],[455,62],[466,61],[462,71],[454,77],[436,78],[431,69],[422,78],[384,79],[394,67],[400,51],[404,37],[397,28],[388,24]],[[1284,24],[1275,28],[1268,37],[1272,51],[1278,67],[1288,79],[1250,78],[1241,69],[1236,78],[1218,77],[1210,71],[1206,61],[1217,62],[1225,57],[1230,49],[1229,42],[1224,30],[1217,28],[1201,37],[1202,30],[1217,16],[1232,12],[1235,7],[1238,11],[1267,21],[1292,9]],[[486,34],[1186,34],[1195,38],[1205,45],[1214,49],[1222,51],[1226,50],[1226,60],[1210,80],[462,80],[445,60],[444,50],[449,51],[457,50],[468,46],[478,39]],[[802,75],[819,79],[837,97],[852,80],[873,75]]],"slots":[[742,39,191,35],[538,40,166,34],[983,40,153,34],[485,42,41,28],[1141,42,45,28]],"captionHoles":[[[561,39],[676,39],[676,65],[561,65]],[[748,39],[926,39],[926,65],[748,65]],[[1000,39],[1105,39],[1105,65],[1000,65]]],"keyHoles":[[[510,48],[511,48],[511,49],[515,48],[518,51],[517,56],[519,57],[519,60],[517,62],[516,62],[515,62],[515,63],[509,63],[509,62],[508,62],[508,61],[509,61],[509,51],[508,51],[508,50]],[[499,49],[503,49],[503,50],[504,50],[504,51],[503,51],[503,60],[504,60],[505,60],[506,58],[508,59],[508,60],[508,61],[506,63],[499,63],[499,62],[498,62],[498,61],[499,61],[499,51],[498,51]],[[493,62],[497,66],[493,66]],[[1175,46],[1179,46],[1181,48],[1181,53],[1177,50],[1177,49],[1177,48]],[[1154,48],[1157,48],[1157,49],[1158,49],[1159,49],[1161,51],[1161,54],[1159,55],[1159,58],[1161,59],[1161,60],[1161,61],[1163,60],[1163,51],[1162,51],[1162,50],[1166,49],[1166,48],[1170,49],[1172,51],[1172,54],[1171,54],[1171,55],[1171,56],[1173,57],[1172,61],[1169,62],[1169,63],[1163,63],[1163,62],[1159,63],[1156,60],[1155,63],[1151,63],[1151,62],[1150,62],[1150,61],[1151,61],[1151,50],[1154,49]],[[1179,59],[1181,60],[1181,61],[1181,62],[1177,66],[1173,66]]],"captionWells":[[561,39,115,26],[748,39,178,26],[1000,39,105,26]],"keyWells":[[493,46,31,20],[1147,46,34,20]],"captionSample":[535,40,26,26],"captionSamples":[[535,37,26,30],[923,37,15,30],[1103,37,30,30]],"captionFeather":[6,2],"fixedCaptionsRetained":false,"sourceSha256":"eee4a59e8831e22041953858fc603273ede3f011b4a9f33c4a9fbb14cd4fce8b","sourcePixelsUnmodified":true,"frameScale":"uniform","rim":{"sourceScene":"02_Inventory","pieces":[],"body":[143.5,108,1388.0,788],"sourceBody":[141,108,1391,788],"ground":[[[379,78],[1295,78],[1295,122],[379,122]]],"groundHoles":[],"groundRect":[379,78,916,44],"groundSource":"black-leather-r62","groundSample":[0,0,1672,941],"groundFadeBottom":10,"groundFadeEnd":122,"groundOpaque":[],"groundMaterialScale":1,"retired":[[[347,76],[370,55],[1298,55],[1323,76],[1297,98],[369,98]],[[709,76],[732,54],[939,54],[965,76],[941,98],[848,98],[835,109],[823,98],[731,98]],[[283,52],[307,52],[329,47],[351,58],[334,59],[322,70],[328,84],[346,85],[336,98],[317,100],[299,81]],[[1390,52],[1366,52],[1344,47],[1322,58],[1339,59],[1351,70],[1345,84],[1327,85],[1337,98],[1356,100],[1374,81]]],"protected":[]},"labels":["SYSTEM","GENERAL STATS","INVENTORY"],"bounds":[379,7,916,115]},"09_Mod_Configuration":{"menuScene":"09_Mod_Configuration","sourceScene":"02_Inventory","rect":[379,7,916,92],"sourceRect":[379,7,916,92],"keep":[[[380,9],[405,21],[434,11],[437,7],[440,12],[455,16],[470,30],[471,37],[455,28],[448,30],[443,42],[442,49],[447,57],[455,62],[466,61],[462,71],[454,77],[436,78],[431,69],[422,78],[384,79],[394,67],[400,51],[404,37],[397,28],[388,24]],[[1284,24],[1275,28],[1268,37],[1272,51],[1278,67],[1288,79],[1250,78],[1241,69],[1236,78],[1218,77],[1210,71],[1206,61],[1217,62],[1225,57],[1230,49],[1229,42],[1224,30],[1217,28],[1201,37],[1202,30],[1217,16],[1232,12],[1235,7],[1238,11],[1267,21],[1292,9]],[[486,34],[1186,34],[1195,38],[1205,45],[1214,49],[1222,51],[1226,50],[1226,60],[1210,80],[462,80],[445,60],[444,50],[449,51],[457,50],[468,46],[478,39]],[[802,75],[819,79],[837,97],[852,80],[873,75]]],"slots":[[742,39,191,35],[538,40,166,34],[983,40,153,34],[485,42,41,28],[1141,42,45,28]],"captionHoles":[[[561,39],[676,39],[676,65],[561,65]],[[748,39],[926,39],[926,65],[748,65]],[[1000,39],[1105,39],[1105,65],[1000,65]]],"keyHoles":[[[510,48],[511,48],[511,49],[515,48],[518,51],[517,56],[519,57],[519,60],[517,62],[516,62],[515,62],[515,63],[509,63],[509,62],[508,62],[508,61],[509,61],[509,51],[508,51],[508,50]],[[499,49],[503,49],[503,50],[504,50],[504,51],[503,51],[503,60],[504,60],[505,60],[506,58],[508,59],[508,60],[508,61],[506,63],[499,63],[499,62],[498,62],[498,61],[499,61],[499,51],[498,51]],[[493,62],[497,66],[493,66]],[[1175,46],[1179,46],[1181,48],[1181,53],[1177,50],[1177,49],[1177,48]],[[1154,48],[1157,48],[1157,49],[1158,49],[1159,49],[1161,51],[1161,54],[1159,55],[1159,58],[1161,59],[1161,60],[1161,61],[1163,60],[1163,51],[1162,51],[1162,50],[1166,49],[1166,48],[1170,49],[1172,51],[1172,54],[1171,54],[1171,55],[1171,56],[1173,57],[1172,61],[1169,62],[1169,63],[1163,63],[1163,62],[1159,63],[1156,60],[1155,63],[1151,63],[1151,62],[1150,62],[1150,61],[1151,61],[1151,50],[1154,49]],[[1179,59],[1181,60],[1181,61],[1181,62],[1177,66],[1173,66]]],"captionWells":[[561,39,115,26],[748,39,178,26],[1000,39,105,26]],"keyWells":[[493,46,31,20],[1147,46,34,20]],"captionSample":[535,40,26,26],"captionSamples":[[535,37,26,30],[923,37,15,30],[1103,37,30,30]],"captionFeather":[6,2],"fixedCaptionsRetained":false,"sourceSha256":"eee4a59e8831e22041953858fc603273ede3f011b4a9f33c4a9fbb14cd4fce8b","sourcePixelsUnmodified":true,"frameScale":"uniform","rim":{"sourceScene":"02_Inventory","pieces":[],"body":[153.5,111,1367.0,763],"sourceBody":[150,111,1371,763],"ground":[[[379,78],[1295,78],[1295,125],[379,125]]],"groundHoles":[[[509,115],[1167,115],[1167,158],[509,158]]],"groundRect":[379,78,916,47],"groundSource":"black-leather-r62","groundSample":[0,0,1672,941],"groundFadeBottom":10,"groundFadeEnd":125,"groundOpaque":[],"groundMaterialScale":1,"retired":[[[417,69],[436,48],[1240,48],[1260,69],[1240,92],[435,92]],[[727,69],[749,48],[942,48],[968,69],[945,92],[853,92],[841,106],[829,92],[751,92]],[[353,45],[373,44],[391,39],[413,51],[400,51],[387,60],[394,76],[414,79],[401,91],[384,91],[370,77]],[[1320,45],[1300,44],[1282,39],[1260,51],[1273,51],[1286,60],[1279,76],[1259,79],[1272,91],[1289,91],[1303,77]]],"protected":[]},"labels":["SYSTEM","GENERAL STATS","INVENTORY"],"bounds":[379,7,916,118]}};const referencePerimeters64={"03_Magic":[[[43,134],[54,119],[68,111],[229,111],[253,97],[1498,97],[1527,111],[1606,111],[1618,120],[1628,134],[1628,872],[1626,890],[1619,902],[1602,904],[1487,901],[184,901],[67,904],[49,901],[43,889]]],"04_Perk_Tree":[[[16,72],[319,72],[319,861],[16,861]],[[319,71],[1300,71],[1300,863],[319,863]],[[1300,73],[1657,73],[1657,861],[1300,861]],[[17,879],[1655,879],[1655,928],[17,928]]],"06_Journal":[[[93,148],[90,137],[100,124],[112,116],[135,113],[185,113],[204,98],[217,94],[1459,94],[1476,100],[1489,113],[1540,114],[1557,119],[1572,131],[1582,138],[1579,148],[1579,871],[1581,893],[1585,911],[1570,905],[1549,903],[119,903],[103,904],[89,911],[91,896],[93,873]]],"07_General_Stats":[[[146,108],[1529,108],[1542,122],[1542,822],[1545,847],[1495,869],[175,869],[128,848],[130,824],[130,123]]],"08_System_Load":[[[164,109],[1510,109],[1527,125],[1527,841],[1530,873],[1480,894],[194,894],[143,873],[147,839],[147,126]]],"09_Mod_Configuration":[[[172,112],[1501,112],[1516,128],[1516,820],[1519,852],[1466,872],[204,872],[154,852],[157,820],[157,128]]]};const referenceBodyRects64={"03_Magic":[39,94,1595,812],"04_Perk_Tree":[319,71,981,792],"06_Journal":[87,88,1500,824],"07_General_Stats":[126,107,1421,764],"08_System_Load":[141,108,1391,788],"09_Mod_Configuration":[150,111,1371,763]};const referenceShellKeeps64={"04_Perk_Tree":[[[319,110],[323,110],[323,821],[319,821]],[[1293,110],[1300,110],[1300,821],[1293,821]],[[319,810],[323,810],[326,829],[331,839],[341,849],[351,854],[367,856],[367,862],[325,862],[325,835],[319,820]],[[1300,810],[1293,810],[1290,829],[1285,839],[1275,849],[1265,854],[1249,856],[1249,862],[1291,862],[1291,835],[1300,820]],[[367,855],[1249,855],[1249,862],[367,862]]]};const referenceMapFooter64=[[[0,880],[10,881],[20,884],[30,890],[35,892],[1637,892],[1642,887],[1653,883],[1664,881],[1672,880],[1672,924],[1654,924],[1642,926],[1637,928],[35,928],[20,925],[0,925]]];/* NAV63_DATA_END */
function referenceNavigation(options){
 options={...options,...referenceNavigationProfiles63[options.scene]};
 const host=document.getElementById('unifiedNav44');if(!host)return null;
 host.__concept63Navigation=options;
 // All menu routes use the same seven live icon controls and geometry policy.
 // The inventory owner exposes the renderer after its source contract loads.
 const shared=window.OuroborosConceptInventory62;
 if(!shared?.navigation79)return null;
 const result=shared.navigation79(options);
 navigationVisibility63();queueNavigationModal63();return result;
}
 // The existing navigation controller owns `hidden` for gameplay, dialogue and
 // loading routes. Source-art placement uses inline display rules, so explicitly
 // mirror that native state instead of overriding its [hidden] stylesheet rule.
 function navigationVisibility63(){
  const host=document.getElementById('unifiedNav44');
  if(!host?.dataset.concept63ReferenceNav)return;
  const display=host.hidden?'none':'block';
  if(host.style.getPropertyValue('display')!==display||host.style.getPropertyPriority('display')!=='important')host.style.setProperty('display',display,'important');
 }
 const navigationVisibilityHost63=document.getElementById('unifiedNav44');
 if(navigationVisibilityHost63)new MutationObserver(navigationVisibility63).observe(navigationVisibilityHost63,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('ouroboros-route-changed',navigationVisibility63);
 // The shoulder rail lives beside the scaled screen so it stays sharp at every
 // preview size. A screen-owned modal is therefore in an earlier CSS stacking
 // context. Mask only the modal's actual source silhouette out of the rail,
 // and apply the existing veil to the remaining rail. This preserves the full
 // raised crest instead of hiding it behind the navigation pendant.
 let navigationModalPending63=false;
 function queueNavigationModal63(){if(!navigationModalPending63){navigationModalPending63=true;requestAnimationFrame(navigationModal63);}}
 function navigationModal63(){
  navigationModalPending63=false;
  const host=document.getElementById('unifiedNav44'),popup=document.getElementById('popup'),veil=document.getElementById('veil');
  if(!host||!popup)return;
  const active=!popup.hidden&&getComputedStyle(popup).display!=='none';
  const set=(p,v)=>{if(host.style.getPropertyValue(p)!==String(v))host.style.setProperty(p,String(v),'important');};
  if(!active){
   delete host.dataset.reference63Modal;
   for(const p of ['--reference63-veil-opacity','mask-image','-webkit-mask-image','mask-size','-webkit-mask-size','mask-repeat','-webkit-mask-repeat'])host.style.removeProperty(p);
   if(host.__reference63Inert!==undefined){host.inert=host.__reference63Inert;delete host.__reference63Inert;}
   return;
  }
  if(host.__reference63Inert===undefined)host.__reference63Inert=host.inert;
  host.inert=true;host.dataset.reference63Modal='true';
  const vs=veil&&!veil.hidden?getComputedStyle(veil):null,rgba=vs?.backgroundColor.match(/[\d.]+/g);
  const alpha=rgba?.length===4?Number(rgba[3]):vs?1:0;
  set('--reference63-veil-opacity',1-alpha*Number(vs?.opacity||1));
  const nr=host.getBoundingClientRect(),pr=popup.getBoundingClientRect();
  if(!nr.width||!nr.height||pr.right<=nr.left||pr.left>=nr.right||pr.bottom<=nr.top||pr.top>=nr.bottom){set('mask-image','none');set('-webkit-mask-image','none');return;}
  const silhouettes=[];
  for(const svg of popup.querySelectorAll('svg.concept62-art')){
   if(!svg.getClientRects().length||getComputedStyle(svg).display==='none')continue;
   const vb=svg.viewBox.baseVal,sr=svg.getBoundingClientRect();if(!vb.width||!vb.height)continue;
   const k=Math.min(sr.width/vb.width,sr.height/vb.height),x=sr.left-nr.left+(sr.width-vb.width*k)/2-vb.x*k,y=sr.top-nr.top+(sr.height-vb.height*k)/2-vb.y*k;
   const shapes=[...svg.querySelectorAll('mask > *')].filter(n=>n.getAttribute('fill')==='white').map(n=>{const c=n.cloneNode(true);c.setAttribute('fill','black');return c.outerHTML;}).join('');
   if(shapes)silhouettes.push('<g transform="matrix('+[k,0,0,k,x,y].join(' ')+')">'+shapes+'</g>');
  }
  if(!silhouettes.length)silhouettes.push('<rect x="'+(pr.left-nr.left)+'" y="'+(pr.top-nr.top)+'" width="'+pr.width+'" height="'+pr.height+'" fill="black"/>');
  const source='<svg xmlns="http://www.w3.org/2000/svg" width="'+nr.width+'" height="'+nr.height+'"><defs><mask id="modal" maskUnits="userSpaceOnUse" x="0" y="0" width="'+nr.width+'" height="'+nr.height+'"><rect width="100%" height="100%" fill="white"/>'+silhouettes.join('')+'</mask></defs><rect width="100%" height="100%" fill="white" mask="url(#modal)"/></svg>';
  const mask='url("data:image/svg+xml,'+encodeURIComponent(source)+'")';
  set('mask-image',mask);set('-webkit-mask-image',mask);set('mask-size','100% 100%');set('-webkit-mask-size','100% 100%');set('mask-repeat','no-repeat');set('-webkit-mask-repeat','no-repeat');
 }
 const navigationModalObserver63=new MutationObserver(queueNavigationModal63);
 for(const id of ['popup','veil']){const n=document.getElementById(id);if(n)navigationModalObserver63.observe(n,{attributes:true,childList:true,subtree:true});}
 window.addEventListener('resize',queueNavigationModal63);
 queueNavigationModal63();
document.getElementById('promptMode')?.addEventListener('change',()=>{const n=document.getElementById('unifiedNav44');if(n?.__concept63Navigation)referenceNavigation(n.__concept63Navigation);});
window.addEventListener('ouroboros-concept-inventory-ready',()=>{const n=document.getElementById('unifiedNav44');if(n?.__concept63Navigation)referenceNavigation(n.__concept63Navigation);});
document.documentElement.dataset.concept62='true';
window.addEventListener('ouroboros-book-cover-changed',()=>{for(const [node,options] of materials){if(node.isConnected)surface(node,options);else materials.delete(node);}});
window.OuroborosConcept62={version:64,sourceSize,url,load,art,box,fitInventory79,fitSharedContent79,applySharedContent79,sharedShell79,applyInventoryFit79,placeScreen,surface,referenceSurface,referenceNavigation,stripLegacy,
 referenceNavigationProfiles:referenceNavigationProfiles63,referencePerimeters:referencePerimeters64,referenceBodyRects:referenceBodyRects64,
 ready:load('black-leather-r62'),state:()=>({version:64,components:[...records].filter(([node])=>node.isConnected).map(([node,r])=>({...r,ready:node.dataset.ready==='true',visible:!!node.getClientRects().length}))})};
})();

/* The system routes share the real shoulder-navigation controls. Their
   smaller source-specific rails are positioned independently of menu bodies. */
(()=>{'use strict';
const C=window.OuroborosConcept62,D=document,$=id=>D.getElementById(id);
if(!C)return;let pending=false;
const set=(n,p,v)=>{if(n&&n.style.getPropertyValue(p)!==String(v))n.style.setProperty(p,String(v),'important');};
const configs={
 stats:{scene:'07_General_Stats',r:[0,0,1672,90],bar:[0,0,1672,90],slots:[[733,62,232,31],[500,62,211,31],[982,62,210,31],[463,64,34,23],[1194,64,37,23]],keep:[]},
 system:{scene:'08_System_Load',r:[0,0,1672,90],bar:[0,0,1672,90],slots:[[735,59,214,34],[423,59,288,34],[968,59,290,34],[372,63,38,25],[1263,63,37,25]],keep:[]},
 mcm:{scene:'09_Mod_Configuration',r:[0,0,1672,90],bar:[0,0,1672,90],slots:[[743,53,211,33],[488,53,240,33],[971,53,226,33],[432,59,37,25],[1208,59,34,25]],keep:[]}
};
function refresh(){
 pending=false;const scene=$('scene-pause'),n=$('unifiedNav44');
 const mode=D.documentElement.dataset.concept62SystemRoute;
 if(!n)return;
 if(!scene||scene.hidden||!configs[mode]||typeof current==='undefined'||current!=='pause'){
  if(n.dataset.concept62==='system-nav'){
   n.querySelectorAll(':scope>.concept62-system-nav-ground,:scope>svg.concept62-art').forEach(el=>set(el,'display','none'));
   delete n.dataset.concept62;
  }
  if(typeof current!=='undefined'&&['loading','messages','dialogue','main'].includes(current))set(n,'display','none');
  return;
 }
 const a=configs[mode],r=a.r;n.dataset.concept62='system-nav';C.stripLegacy(n);C.placeScreen(n,r);
 if(C.referenceNavigation){C.referenceNavigation({scene:a.scene,rect:[r[0],r[1],r[2],mode==='system'?63:r[3]],keep:a.keep,slots:a.slots});return;}
 for(const p of ['background','border','border-image','box-shadow'])set(n,p,'none');
 set(n,'padding','0');set(n,'overflow','visible');set(n,'display','block');
 for(const el of n.querySelectorAll(':scope>.concept62-nav-backings'))set(el,'display','none');
 // Legacy shoulder controls center themselves with translateX(-50%).
 // The measured source slots already include their exact left edge.
 for(const el of n.querySelectorAll('.menu-title45,.shoulder44,.shoulder-caption,.shoulder-caption>span,kbd')){set(el,'transform','none');set(el,'translate','none');set(el,'margin','0');}
 const scale=n.getBoundingClientRect().width/r[2],inner=b=>[b[0]-r[0],b[1]-r[1],b[2],b[3]];
 let ground=n.querySelector(':scope>.concept62-system-nav-ground');
 if(!ground){ground=D.createElement('span');ground.className='concept62-system-nav-ground';ground.setAttribute('aria-hidden','true');n.prepend(ground);}
 set(ground,'position','absolute');C.box(ground,inner(a.bar),scale);C.surface(ground);set(ground,'z-index','0');set(ground,'pointer-events','none');
 for(const el of n.querySelectorAll(':scope>svg.concept62-art'))set(el,'display','none');
 const holes=a.slots.map(b=>[b[0],b[1],b[2],b[3]]),art=C.art(n,{scene:a.scene,rect:r,keep:a.keep,holes,key:'system-nav'});set(art,'display','block');set(art,'z-index','1');
 const text=(el,size)=>{set(el,'font-family','var(--concept62-type)');set(el,'font-size',size*scale+'px');set(el,'font-weight','400');set(el,'letter-spacing','1px');set(el,'line-height','1');set(el,'color','#e6e1d5');set(el,'text-transform','uppercase');};
 const title=n.querySelector('.menu-title45');set(title,'position','absolute');C.box(title,inner(a.slots[0]),scale);text(title,26);set(title,'display','grid');set(title,'place-items','center');set(title,'z-index','3');
 ['prev','next'].forEach((side,i)=>{const b=n.querySelector('.shoulder44.'+side),slot=a.slots[i+1],key=a.slots[i+3];if(!b)return;set(b,'position','absolute');C.box(b,inner(slot),scale);for(const p of ['padding','margin','min-width'])set(b,p,'0');set(b,'background','none');set(b,'border','0');set(b,'box-shadow','none');set(b,'z-index','3');set(b,'overflow','visible');const cap=b.querySelector('.shoulder-caption'),span=cap?.querySelector('span');set(cap,'position','absolute');C.box(cap,[0,0,slot[2],slot[3]],scale);text(cap,25);text(span,25);set(span,'transform','none');set(cap,'display','grid');set(cap,'place-items','center');const k=b.querySelector('kbd');if(k){set(k,'position','absolute');C.box(k,[key[0]-slot[0],key[1]-slot[1],key[2],key[3]],scale);text(k,20);set(k,'font-family','Arial,sans-serif');set(k,'border','0');set(k,'background','none');set(k,'padding','0');set(k,'display','grid');set(k,'place-items','center');}});
 const tabs=n.querySelector('.unified-tabs44');set(tabs,'opacity','0');set(tabs,'pointer-events','none');
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(refresh);}}
new MutationObserver(schedule).observe(D.documentElement,{attributes:true,attributeFilter:['data-concept62-system-route','data-concept62-system-active']});
if($('scene-pause'))new MutationObserver(schedule).observe($('scene-pause'),{attributes:true,attributeFilter:['hidden','style','class']});
window.addEventListener('resize',schedule);window.addEventListener('ouroboros-route-changed',schedule);
window.OuroborosConceptSystemNavigation62={refresh:schedule};C.ready.then(schedule);
})();
