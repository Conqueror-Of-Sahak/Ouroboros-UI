/* R44 preview. Both renderers keep their existing content and action owners. */
(() => {
'use strict';
const screen=document.getElementById('screen');
if (!screen || window.OuroborosUnified44) return;
const labels=['Inventory','Magic','Perk Tree','Map','Quests','System'];
const keys=['INVENTORY','MAGIC','PERK TREE','MAP','JOURNAL','SYSTEM'];
const inventoryCount=4;
const artDir='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/';
const crimson=/Crimson/i.test(location.pathname);
const materialArtDir=crimson?'../installer/options/material-crimson/SKSE/Plugins/GridInventory_ink/':artDir;
const world=i=>i===2||i===3;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const headerEffects=new Map();
function settleHeader(){
 for(const [node,animation] of headerEffects){animation.cancel();if(node.hasAttribute('data-tab-ghost'))node.remove();}
 headerEffects.clear();
}
function fade(node,from,to){
 headerEffects.get(node)?.cancel();
 const animation=node.animate([{opacity:from},{opacity:to}],{duration:180,easing:'cubic-bezier(.33,0,.2,1)'});
 headerEffects.set(node,animation);
 animation.onfinish=()=>{if(headerEffects.get(node)!==animation)return;headerEffects.delete(node);if(node.hasAttribute('data-tab-ghost'))node.remove();};
}
function replacePaint(node,property,value,animate){
 if(node.getAttribute(property==='src'?'src':'data-caption')===value)return;
 headerEffects.get(node)?.cancel();headerEffects.delete(node);
 for(const ghost of node.parentElement.querySelectorAll('[data-tab-ghost]'))ghost.remove();
 if(property==='src')node.src=value;else{node.textContent=value;node.setAttribute('data-caption',value);}
 if(animate)fade(node,0,1);
}

const id=name=>document.getElementById(name);
const nav=document.createElement('nav');
nav.id='unifiedNav44';
nav.setAttribute('aria-label','Character and pause menus');
const bar=document.createElement('div');
bar.className='unified-tabs44'; bar.setAttribute('role','tablist'); nav.append(bar);
const title=document.createElement('span');title.className='menu-title45';nav.append(title);
const buttons=[];
let lastIndex=-1;
function activeIndex() {
    return current==='inventory'?keys.indexOf(invTab):current==='pause'?keys.indexOf(pauseTab==='GENERAL STATS'?'SYSTEM':pauseTab):-1;
}
function select(index) {
    const src=activeIndex();
    if (src<0 || index<0 || index>=keys.length || !id('popup').hidden || window.OuroborosReference34?.state.focus.holding!=null) return;
    const morph=window.OuroborosMorph62;
    if(index===src&&pauseTab==='GENERAL STATS'&&index===5){pauseTab='SYSTEM';pausePage='Save';renderPause();sync();return;}
    if(index===src){
        if(morph?.state?.active && morph.state.last==='unified-tab' &&
           (morph.state.phase==='exiting'||morph.state.phase==='empty'))morph.stop();
        return;
    }
    const dest=keys[index], scene=index<inventoryCount?'inventory':'pause';
    function commit() {
        if (scene==='inventory') { invTab=dest; renderInvTabs(); }
        else {
            if(pauseTab!==dest) pausePage=['Before the Storm','Save'][index-inventoryCount];
            pauseTab=dest; renderPause();
        }
        if(current!==scene) showScene(scene);
        sync();
    }
    if (morph) morph.action(commit,'unified-tab',{scope:current==='pause'&&scene==='pause'?'journal-content':'unified-content',journalPanels:src<=1||index<=1,dir:Math.sign(index-src)||1,instant:window.__previewDelivery?.ready===false});
    else commit();
}
function step(delta) {
    const i=activeIndex();
    if(i>=0)select((i+Math.sign(delta)+keys.length)%keys.length);
}
labels.forEach((label,i)=>{
    const b=document.createElement('button'); b.type='button';b.setAttribute('aria-label',label);b.title=label;
    b.setAttribute('role','tab'); b.onclick=()=>select(i); bar.append(b); buttons.push(b);
});
const shoulders=[-1,1].map((d)=>{
    const b=document.createElement('button'); b.type='button'; b.className='shoulder44';
    const key=document.createElement('kbd'),name=document.createElement('span'),caption=document.createElement('div');
    caption.className='shoulder-caption';
    b.className+=' '+(d<0?'prev':'next');caption.append(name);b.append(caption,key);
    b.onclick=()=>step(d);nav.append(b);return {b,key,name,d};
});
function sync() {
    const i=activeIndex(); nav.hidden=i<0;
    if(i!==lastIndex){
        const animate=window.__previewDelivery?.ready!==false&&i>=0&&lastIndex>=0&&!world(i)&&!world(lastIndex)&&!reducedMotion.matches;
        if(!animate)settleHeader();
        buttons.forEach((b,j)=>{b.setAttribute('aria-selected',String(i===j));b.tabIndex=i===j?0:-1;});
        if(i>=0){
            replacePaint(title,'text',keys[i],animate);
            for(const {b,name,d} of shoulders){
                const j=(i+d+labels.length)%labels.length;
                replacePaint(name,'text',labels[j],animate);
                b.setAttribute('aria-label',(d<0?'Previous menu, ':'Next menu, ')+labels[j]);
            }
        }
        lastIndex=i;window.dispatchEvent(new Event('ouroboros-route-changed'));
    }
    const pad=typeof promptDevice!=='undefined' && promptDevice==='gamepad';
    const names=['LB','RB'];
    if(i>=0)shoulders.forEach(({b,key,name,d},j)=>{
        key.hidden=nav.dataset.sharedIcons79?false:!pad;
        const label=pad?names[j]:nav.dataset.sharedIcons79?(j?'›':'‹'):names[j];
        if(key.textContent!==label)key.textContent=label;
    });
}
window.OuroborosUnified44={select,step,sync,labels:labels.slice(),activeIndex};
nav.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    const focused=buttons.indexOf(document.activeElement),index=focused>=0?focused:activeIndex();
    const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length;
    e.preventDefault();e.stopPropagation();
    const shoulder=document.activeElement?.closest('.shoulder44');
    // Shared icon tabs keep focus on the actual new tab. Legacy headers
    // retain their visible shoulder owner while they are being initialized.
    const focusOwner=nav.dataset.concept64SourceScene&&!nav.dataset.sharedIcons79?
        (shoulder||shoulders[(e.key==='ArrowLeft'||e.key==='Home')?0:1].b):buttons[next];
    select(next);focusOwner.focus({preventScroll:true});
});
window.addEventListener('keydown',e=>{
    if(activeIndex()<0 || !id('popup').hidden || e.target?.closest('input,textarea,select,[contenteditable="true"]')) return;
    if(e.code==='Numpad5'||e.code==='Numpad8'){
        e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)step(e.code==='Numpad5'?-1:1);
    }
},true);
screen.append(nav);
const watcher=new MutationObserver(sync);
for(const scene of ['scene-inventory','scene-pause'])watcher.observe(id(scene),{attributes:true,attributeFilter:['hidden','data-pause-tab']});
for(const tabs of ['inventoryTabs','pauseTabs'])watcher.observe(id(tabs),{subtree:true,attributes:true,attributeFilter:['aria-selected']});
watcher.observe(id('tools'),{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
sync();
const atlas=new Image();
const regions={"arch":[0,0,1344,1088],"player":[8,1102,128,129],"health":[173,1102,109,109],"magicka":[338,1102,109,109],"stamina":[503,1102,109,109],"armor":[668,1102,120,101],"damage":[833,1102,102,101],"carry":[998,1102,110,106],"fire":[1163,1102,100,100],"frost":[8,1270,100,100],"shock":[173,1270,99,99],"poison":[338,1270,100,100],"regen_health":[503,1270,61,61],"regen_magicka":[668,1270,61,61],"regen_stamina":[833,1270,61,61],"gold":[998,1270,84,58],"corner":[1460,8,370,370],"rail":[8,1460,850,32],"post":[1460,406,51,1416]};
const source=materialArtDir+'ouroboros_wire_atlas_r44.png';
const metalFilter=crimson?'url(#wireCrimson44)':'none';
const defs=document.createElementNS('http://www.w3.org/2000/svg','svg');
defs.setAttribute('width','0');defs.setAttribute('height','0');defs.setAttribute('aria-hidden','true');
defs.innerHTML='<defs><filter id="wireCrimson44" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.78 0 0 0 0  0 0.16 0 0 0  0 0 0.18 0 0  0 0 0 1 0"/></filter></defs>';
screen.append(defs);
function paint(canvas,width,height,name,draw,metal=false) {
    if(!atlas.naturalWidth||!(width>0&&height>0)) return false;
    const d=window.OuroborosReferenceArt37?.density(canvas,width,height)||window.devicePixelRatio||1;
    const key=[width,height,d,name].join('/');
    if(canvas.dataset.wireKey===key)return true;
    const cw=Math.max(1,Math.round(width*d)),ch=Math.max(1,Math.round(height*d));
    canvas.width=cw; canvas.height=ch;
    canvas.style.filter=metal?metalFilter:'none';
    const ctx=canvas.getContext('2d');if(!ctx)return false;
    ctx.setTransform(cw/width,0,0,ch/height,0,0);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    draw(ctx);canvas.dataset.wireKey=key;return true;
}
function frame(c,w,h,weight) {
    return paint(c,w,h,'frame'+weight,ctx=>{
        const edge=Math.max(.8,weight*1.65),side=Math.min(edge*5.5,w*.15,h*.26);
        const [rx,ry,rw,rh]=regions.rail,[px,py,pw,ph]=regions.post;
        for(let i=0;i<2;i++){
            for(let x=side;x<w-side-.01;){const n=Math.min(rw*edge/rh,w-side-x);
                ctx.drawImage(atlas,rx,ry,n*rh/edge,rh,x,i?h-edge:0,n,edge);x+=n;}
            for(let y=side;y<h-side-.01;){const n=Math.min(ph*edge/pw,h-side-y);
                ctx.drawImage(atlas,px,py,pw,n*pw/edge,i?w-edge:0,y,edge,n);y+=n;}
            for(let j=0;j<2;j++){
                ctx.save();ctx.translate(i?w:0,j?h:0);ctx.scale(i?-1:1,j?-1:1);
                ctx.drawImage(atlas,...regions.corner,0,0,side,side);ctx.restore();
            }
        }
    });
}
function arch(c,w,h) {
    const [x,y,W,H]=regions.arch,s=w/W,cap=600*s,foot=112*s;
    if(h<cap+foot)return false;
    return paint(c,w,h,'arch',ctx=>{
        ctx.drawImage(atlas,x,y,W,600,0,0,w,cap);
        ctx.drawImage(atlas,x,y+H-112,W,112,0,h-foot,w,foot);
        for(let at=cap;at<h-foot-.01;){
            const n=Math.min(260*s,h-foot-at);
            ctx.drawImage(atlas,x,y+630,108,n/s,0,at,108*s,n);
            ctx.drawImage(atlas,x+W-108,y+630,108,n/s,w-108*s,at,108*s,n);at+=n;
        }
    },true);
}
function glyph(host,name) {
    if(!host||!regions[name]||!atlas.naturalWidth)return;
    let c=host.querySelector(':scope>.wire-glyph44');
    if(!c){c=document.createElement('canvas');c.className='wire-glyph44';c.setAttribute('aria-hidden','true');host.prepend(c);}
    const w=c.clientWidth,h=c.clientHeight,r=regions[name],s=Math.min(w/r[2],h/r[3]);
    paint(c,w,h,name,ctx=>ctx.drawImage(atlas,...r,(w-r[2]*s)/2,(h-r[3]*s)/2,r[2]*s,r[3]*s));
}
function decorate(stats) {
    if(!atlas.naturalWidth)return;
    const primary=['health','magicka','stamina','armor','damage','carry'];
    const elements=['fire','frost','shock','poison'];
    for (const [i,card] of [...stats.querySelectorAll('.stat-card34')].entries()) glyph(card,primary[i]);
    for (const [i,row] of [...stats.querySelectorAll('.resist34')].entries()) glyph(row,elements[i]);
    for (const row of stats.querySelectorAll('.regen34')) glyph(row,'regen_'+row.dataset.resource);
    glyph(stats.querySelector('.stats-misc43'),'gold');
    const carry=stats.querySelector('[data-index43="5"].stat-card34');
    if (carry&&!carry.querySelector('.carry-access44')) {
        const b=document.createElement('button');b.type='button';b.className='carry-access44';
        b.title='Equipment, accessories and loadouts';b.setAttribute('aria-label',b.title);
        b.onclick=()=>window.OuroborosReference34?.openActions(true);carry.prepend(b);
    }
    for(const host of [stats]){
        if(!host)continue;
        let c=host.querySelector(':scope>.wire-rim44');
        if(!c){c=document.createElement('canvas');c.className='wire-rim44';c.setAttribute('aria-hidden','true');host.prepend(c);}
        frame(c,host.clientWidth,host.clientHeight,.8);
    }
    const capacity=id('carrySlots42');
    if(capacity)capacity.toggleAttribute('data-follower44',/used/i.test(capacity.textContent));
    sync();
}
window.OuroborosWire44={frame,arch,decorate};
atlas.onload=()=>{window.OuroborosConcept43?.refresh();window.OuroborosMenuWindow48?.paint();};
atlas.src=source;
const css=document.createElement('style');
css.textContent=`
#unifiedNav44[hidden]{display:none}
#unifiedNav44{position:absolute;left:30.9895833%;width:38.0208333%;top:2.314815%;height:6.944444%;z-index:36;font-family:OuroborosReferenceSerif,Georgia,serif;color:#d5cbbb;pointer-events:none}
#unifiedNav44 .menu-title45{position:absolute;left:34.59%;width:30.82%;height:26.67%;display:grid;place-items:center;font:15px/1 OuroborosReferenceSerif,Georgia,serif;letter-spacing:1.15px;color:#ebe5d1}
#unifiedNav44 .active-emblem47{position:absolute;left:50%;top:26.67%;width:7.2%;height:48.33%;transform:translateX(-50%);object-fit:contain;pointer-events:none}
#unifiedNav44 .unified-tabs44{position:absolute;left:50%;transform:translateX(-50%);width:28.77%;top:75%;height:26.67%;display:grid;grid-template-columns:repeat(7,1fr)}
#unifiedNav44 button{pointer-events:auto;border:0;background:transparent;padding:0;color:inherit;position:relative;cursor:pointer;font-family:inherit;box-shadow:none}
#unifiedNav44 .unified-tabs44 button:before{content:"";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:3.35px;height:3.35px;border-radius:50%;background:#6d706a}
#unifiedNav44 .unified-tabs44 button:is(:hover,:focus-visible):before{background:#b7b29e}
#unifiedNav44 .unified-tabs44 button[aria-selected=true]:before{width:4.5px;height:4.5px;background:#ebe0c0}
#unifiedNav44 :focus-visible{outline:1px solid #cfc4a1;outline-offset:-1px}
#unifiedNav44 .shoulder44{position:absolute;top:0;width:33.22%;height:45%;display:flex;gap:4px;align-items:center;text-transform:uppercase;font-size:11.6px;letter-spacing:.5px}
#unifiedNav44 .shoulder44.prev{left:0}#unifiedNav44 .shoulder44.next{right:0}
#unifiedNav44 .shoulder44 span{flex:1;text-align:center}#unifiedNav44 kbd{font:10px Georgia,serif;border:1px solid #aba38e;border-radius:3px;padding:1px 4px;white-space:nowrap}

#screen #scene-inventory #inventoryTabs,#screen #scene-inventory #tabLeft,#screen #scene-inventory #tabRight,#screen #conceptNavFrame43,#screen #scene-pause #pauseTabs{visibility:hidden!important;pointer-events:none!important}
#screen #scene-pause .pause-head>div:last-child:not(#pauseTabs){position:absolute;right:8px;bottom:-10px;font-size:12px}
#screen #scene-inventory #capacity,#screen #scene-inventory .stats42>[data-stat-anchor42="90:457"],#screen #scene-inventory #equipment .more42{display:none!important}
#screen #scene-inventory #invCanvas #gridCap35{font-size:0!important;color:transparent!important}
#screen #scene-inventory #invCanvas #board .locked-cell:before{color:#b1484b!important;opacity:.8!important;font-weight:400}
#screen #scene-inventory .stats42 :is(.stat-card34,.resist34,.regen34,.stats-misc43)>img{visibility:hidden!important}
#screen .wire-glyph44,#screen .wire-rim44{position:absolute;pointer-events:none}
#screen .wire-rim44{inset:0;width:100%;height:100%;z-index:1}
#screen .stat-card34>.wire-glyph44{left:31px;top:13px;width:36px;height:36px}
#screen .stat-card34[data-row43="1"]>.wire-glyph44{top:16px}
#screen .stat-card34[data-index43="0"]{--wire-stat:#f25b5b}#screen .stat-card34[data-index43="1"]{--wire-stat:#63daf4}#screen .stat-card34[data-index43="2"]{--wire-stat:#a6da6b}
#screen #scene-inventory #invCanvas .stat-card34>.t{color:var(--wire-stat,#ece8df)!important}
#screen #scene-inventory #invCanvas .stat-card34:has(#carrySlots42)>.t:not(:has(#carrySlots42)):not(#carrySlots42){visibility:hidden}
#screen #scene-inventory #invCanvas #carrySlots42{font-size:13px!important}
#screen #scene-inventory #invCanvas #carrySlots42:not([data-follower44])::after{content:" slots";font-size:.9em}
#screen #scene-inventory #invCanvas .stats42>[data-stat-anchor42="12:284"]{display:none!important}
#screen #scene-inventory #invCanvas .resist34{border:1px solid #777b796b;box-sizing:border-box}
#screen #scene-inventory #invCanvas .resist34[data-index43="0"],#screen #scene-inventory #invCanvas .resist34[data-index43="1"]{top:351px!important}
#screen #scene-inventory #invCanvas .resist34[data-index43="2"],#screen #scene-inventory #invCanvas .resist34[data-index43="3"]{top:387px!important}
#screen .resist34:nth-of-type(n){--wire-element:#b9db81}
#screen .resist34[data-index43="0"]{--wire-element:#fb6f5d}#screen .resist34[data-index43="1"]{--wire-element:#a0e8f8}#screen .resist34[data-index43="2"]{--wire-element:#6f99ff}
#screen #scene-inventory #invCanvas .resist34>:is(small,strong){color:var(--wire-element)!important}
#screen .resist34>.wire-glyph44{left:4px;top:1px;width:27px;height:27px}
#screen .regen34>.wire-glyph44{left:4px;top:-1px;width:18px;height:18px}
#screen #scene-inventory #invCanvas .regen34>.t:first-of-type{left:34px!important}
#screen #scene-inventory #invCanvas .regen34>.t:last-of-type{color:#eee8df!important}
#screen #scene-inventory #invCanvas .regen34[data-resource="health"]{top:434px!important}
#screen #scene-inventory #invCanvas .regen34[data-resource="magicka"]{top:458px!important}
#screen #scene-inventory #invCanvas .regen34[data-resource="stamina"]{top:482px!important}
#screen #scene-inventory #invCanvas .stats-misc43:after{display:none!important}
#screen .stats-misc43>.wire-glyph44{left:8px;top:0;width:25px;height:24px}
#screen #scene-inventory #invCanvas .stats42>[data-stat-anchor42="42:460"]{left:43px!important;top:520px!important}
#screen #scene-inventory #invCanvas .stats42>[data-stat-anchor42="252:460"]{top:520px!important}
#screen #scene-inventory #invCanvas .party43-tab[data-actor="player"] .photo{background:transparent url("${artDir}ouroboros_player_ouroboros_r47.png") center / contain no-repeat!important}
#screen .carry-access44{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;background:transparent!important;border:0!important;z-index:5;cursor:pointer}
#screen #scene-inventory #invCanvas .magic42-info .spell34-facts{top:622px!important}
#screen #scene-inventory #invCanvas .magic42-info:has(.spell34-facts) .magic42-prose{top:480px!important;max-height:107px!important}
#screen #scene-inventory #invCanvas .magic42-info:has(.spell34-facts) .magic42-prose-pages{top:589px!important;bottom:auto!important}
#screen #scene-inventory #invCanvas .magic42-info:has(.magic34-words) .magic42-prose{top:510px!important;max-height:78px!important}
#screen #scene-inventory #invCanvas .magic34-words{top:478px!important}
`;
document.head.append(css);
})();
