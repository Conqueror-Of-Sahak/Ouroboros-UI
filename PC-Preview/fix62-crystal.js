/* Actual HUD materials, continuous glass depth and fitted book-cover borders. */
(()=>{'use strict';
const style=document.createElement('style');style.id='fix62-crystal';style.textContent=`
#scene-loading .loading-outer,#scene-loading .loading-tip-frame{visibility:hidden!important}
#scene-loading .level-banner,#scene-loading .location-banner{background:none!important;border:0!important;border-image:none!important;box-shadow:none!important}
#scene-loading .level-banner{left:50.5px!important;top:53.9px!important;padding:8px 25.25px!important}
#scene-loading .level-banner .xp-track{margin-top:4.5px!important}
#scene-loading .location-banner{left:940px!important;top:55px!important}
#scene-loading .level-banner:before{bottom:31px!important}
#scene-loading .level-banner:after,#scene-loading .location-banner:after,#scene-loading .load-caption:after{display:none!important}
#scene-loading .xp-track{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;overflow:visible!important}
#scene-loading .xp-track:before,#scene-loading .xp-track:after,#scene-loading .xp-track>.fit52-layer{display:none!important}
#scene-loading .xp-cavity{background:#050b12!important;border:0!important;box-shadow:none!important;overflow:hidden!important;border-radius:2px}
#scene-loading #loadingProgress{height:100%!important;top:0!important;left:0!important;background:none!important;box-shadow:none!important;overflow:hidden!important;border-radius:0!important;animation:none!important}
#scene-loading #loadingProgress:before,#scene-loading #loadingProgress:after{display:none!important}
.stats42 .bar42{border:0!important;background:color-mix(in srgb,var(--color) 6.5%,#010101)!important}
.stats42 .bar42>i{inset:0 auto 0 0!important;background:none!important;border-radius:2px!important;box-shadow:none!important;overflow:hidden!important}
.stats42 .bar42>i:before,.stats42 .bar42>i:after{display:none!important}
.crystal62{position:absolute;left:0;top:0;display:block;pointer-events:none;max-width:none!important}
.book62-loading{position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden}
.book62-loading>svg{width:100%;height:100%;display:block;filter:none}
#scene-loading>.book62-loading{inset:8px}
#scene-loading .level-banner>.book62-loading{top:-10px;bottom:28px}
#scene-loading .level-banner>label{position:relative;z-index:3}
#inventoryTabs>button,.magic61-category,#scene-main .main-actions button{isolation:isolate;contain:layout style;flex:none!important}
#inventoryTabs>button>img,.magic61-category>img{backface-visibility:hidden}
`;
document.head.append(style);
let materialSerial=0;
function facets(w,h,colour,experience=false,referenceExperience=false){
 const rgb=colour.match(/[\d.]+/g)?.slice(0,3).map(Number)||[173,34,45];
 const channel=experience?'experience':rgb[2]>rgb[0]&&rgb[2]>rgb[1]?'magicka':rgb[1]>rgb[0]?'stamina':'health';
 const path=name=>new URL(DATA.assets[name]||DATA.hud.assets[name],document.baseURI).href;
 const id='hud-glass62-'+(++materialSerial),reflection=channel==='magicka'?'#aaeaff':channel==='stamina'?'#b8ff97':'#e47b72';
 const image=(name,opacity=1,tint=false)=>`<image href="${path(name)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" opacity="${opacity}" ${tint?`filter="url(#${id}-tint)"`:''}/>`;
 let art=experience?image('hud-energy-liquid-v20.png',1,true):image('hud-liquid-body-'+channel+'-v042.png');
 if(!experience&&channel!=='health')art+=image('hud-liquid-glow-'+channel+'-v042.png',.44);
 const stops=experience?[[0,'#040d18',190/255],[31/255,'#e1f4ff',110/255],[56/255,'#f5fbff',145/255],[89/255,'#ebf6ff',0],[184/255,'#020710',0],[1,'#020710',170/255]]:[[0,'#00040d',140/255],[.18,reflection,channel==='health'?41/255:36/255],[.35,'white',0],[.72,'#00040d',0],[1,'#00040d',148/255]];
 const colourTint=referenceExperience?[65,177,249]:[177,212,234];
 const tint=experience?`<filter id="${id}-tint" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${colourTint[0]/255} 0 0 0 0 0 ${colourTint[1]/255} 0 0 0 0 0 ${colourTint[2]/255} 0 0 0 0 0 1 0"/></filter>`:'';
 return `<svg class="crystal62" data-material="${channel}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs>${tint}<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([offset,color,opacity])=>`<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</linearGradient></defs>${art}<rect width="${w}" height="${h}" fill="url(#${id})"/></svg>`;
}
const BOOK_PROFILES={screen:{box:[0,1111,0,1416],cut:100,cap:100/3},panel:{box:[48,1063,48,1368],cut:52,cap:52/3},compact:{box:[76,1035,76,1340],cut:24,cap:8}};
function borderParts(w,h,profile='compact'){
 const p=BOOK_PROFILES[profile]||BOOK_PROFILES.compact,[u0,u1,v0,v1]=p.box,C=p.cut,d=Math.min(p.cap,w*.22,h*.22),s=d/C,out=[];
 if(!(w>0&&h>0))return out;
 const add=(x,y,pw,ph,u,v,uw,vh)=>out.push({dst:[x,x+pw,y,y+ph],src:[u,u+uw,v,v+vh]});
 for(const r of [0,1])for(const b of [0,1])add(r?w-d:0,b?h-d:0,d,d,r?u1-C:u0,b?v1-C:v0,C,C);
 for(const b of [0,1])for(let x=d;x<w-d-.001;){const n=Math.min((u1-u0-2*C)*s,w-d-x);add(x,b?h-d:0,n,d,u0+C,b?v1-C:v0,n/s,C);x+=n}
 for(const r of [0,1])for(let y=d;y<h-d-.001;){const n=Math.min((v1-v0-2*C)*s,h-d-y);add(r?w-d:0,y,d,n,r?u1-C:u0,v0+C,C,n/s);y+=n}
 return out;
}
function border(w,h,profile='compact'){
 return OuroborosFitted52.housing(w,h,profile==='panel'?29.45:16);
}
const rendered=new WeakMap();
function refresh(){
 for(const fill of document.querySelectorAll('.stats42 .bar42>i,#loadingProgress')){
  const parent=fill.parentElement,loading=fill.id==='loadingProgress',experience=loading||fill.id==='inventoryProgress',w=parent.clientWidth,h=parent.clientHeight;
  if(!w||!h)continue;const key=w+':'+h+':'+experience;if(rendered.get(fill)===key)continue;
  rendered.set(fill,key);const colour=experience?(fill.id==='inventoryProgress'?'rgb(65,177,249)':'rgb(177,212,234)'):getComputedStyle(parent).getPropertyValue('--color');if(experience)parent.style.setProperty('--color',colour);
  const colourProbe=document.createElement('i');colourProbe.style.color=colour;parent.append(colourProbe);const rgb=getComputedStyle(colourProbe).color;colourProbe.remove();
  fill.innerHTML=facets(w,h,rgb,experience,fill.id==='inventoryProgress');
 }
 for(const node of document.querySelectorAll('#scene-loading .level-banner,#scene-loading .location-banner,#scene-loading .load-caption')){
  let layer=node.querySelector(':scope>.book62-loading');if(!layer){layer=document.createElement('span');layer.className='book62-loading';layer.setAttribute('aria-hidden','true');node.append(layer)}
  const w=layer.clientWidth,h=layer.clientHeight,key=w+':'+h;if(!w||!h||rendered.get(layer)===key)continue;
  rendered.set(layer,key);layer.innerHTML=border(w,h,node.matches('.load-caption')?'panel':'compact');
 }
}
let scheduled=false;function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;refresh()})}
new MutationObserver(schedule).observe(document.getElementById('screen'),{subtree:true,childList:true});
new ResizeObserver(schedule).observe(document.getElementById('screen'));
const oldScene=showScene;showScene=function(name){oldScene(name);schedule()};
window.OuroborosCrystal62={refresh,facets,border,borderParts,profiles:BOOK_PROFILES};schedule();
})();
