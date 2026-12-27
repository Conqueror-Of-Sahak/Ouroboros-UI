from pathlib import Path
from bs4 import BeautifulSoup
import re,base64,shutil,json,hashlib
root=Path(__file__).resolve().parents[1]
s=(root/'PC-Preview/fixtures/r65-reference-standalone.html').read_text(encoding='utf-8')
source=root/'PC-Preview/preview-assets/r66/perks'
css='''
/* R66 recovered browser fixture: no game prompt footer, no fake game records. */
.footer,.preview-controls,#group-label{display:none!important}
#r66-vitals{position:absolute;left:362px;right:362px;bottom:18px;display:flex;gap:19px;z-index:10;pointer-events:none}
.r66-vital{width:260px;position:relative;height:58px;text-shadow:0 1px 3px #000}
.r66-vital label{display:flex;justify-content:space-between;font:13px Georgia,serif;letter-spacing:.14em;color:#dedede;padding:1px 4px 6px}
.r66-vital .body{position:relative;border:1px solid #9b9fa2;box-shadow:inset 0 2px 6px #02060a,0 2px 5px #000;height:18px;clip-path:polygon(4% 0,96% 0,100% 50%,96% 100%,4% 100%,0 50%);background:#10141a}
.r66-vital .fill{height:100%;opacity:.86;box-shadow:0 0 8px #fff4 inset}
#r66-flyout{position:absolute;z-index:23;pointer-events:none;display:none;color:#e6e5e3;
  width:333px;min-height:205px;box-sizing:border-box;border:0;
  padding:23px 26px 32px 26px;
  background-color:#131618;background-image:var(--r66-frame);
  background-size:100% 100%;background-repeat:no-repeat;
  text-shadow:0 2px 4px #000a;filter:drop-shadow(0 5px 8px #000b)}
#r66-flyout .content{padding:0 3px 3px 3px;max-width:100%;overflow:hidden}
#r66-flyout .name{font:21px Georgia,serif;text-align:center;white-space:normal;line-height:1.13;margin:0 0 7px;color:#eee9df}
#r66-flyout .tier{font:italic 15px Georgia,serif;text-align:center;letter-spacing:.08em;color:#cbccd0;margin:0 0 6px}
#r66-flyout .sep{height:1px;margin:8px 0;background:linear-gradient(90deg,transparent,#afb4b6,transparent)}
#r66-flyout .desc{font:14px/1.36 Georgia,serif;color:#d1d2d4;overflow-wrap:break-word}
#r66-flyout .small{font:12px Georgia,serif;color:#b7bec7;margin-top:9px;font-style:italic}
#trees .node.r66-selected circle:first-child{stroke:#d8e8ec;stroke-width:1.9px;filter:url(#starGlow)}
'''
frames={}
for tier in ('common','uncommon','rare','exquisite'):
 p=source/f'rarity-{tier}-r66.png'
 data=p.read_bytes()
 frames[tier]='data:image/png;base64,'+base64.b64encode(data).decode()
assert len(frames)==4
html='''<div id="r66-vitals" aria-label="Example resource meters — browser fixture">
<div class="r66-vital"><label><span>HEALTH</span><span>125 / 125</span></label><div class="body"><div class="fill" style="width:100%;background:linear-gradient(90deg,#731620,#e84149)"></div></div></div>
<div class="r66-vital"><label><span>MAGICKA</span><span>180 / 200</span></label><div class="body"><div class="fill" style="width:90%;background:linear-gradient(90deg,#103968,#58a7e9)"></div></div></div>
<div class="r66-vital"><label><span>STAMINA</span><span>145 / 170</span></label><div class="body"><div class="fill" style="width:85.3%;background:linear-gradient(90deg,#205039,#53b58c)"></div></div></div>
</div>
<div id="r66-flyout" role="status" aria-live="polite"><div class="content"><div class="name"></div><div class="tier"></div><div class="sep"></div><div class="desc"></div><div class="small"></div></div></div>'''
js=r'''
/* R66 reconstruction. Offline visual study; this mock doesn't represent native Skyrim perk data. */
(()=>{
const asset={FRAMES};
const fly=document.getElementById('r66-flyout'),stage=document.getElementById('stage'),tree=document.getElementById('trees');
let selected=0;
const tier=(req,terminal)=>terminal||req>=90?'exquisite':req>=60?'rare':req>=40?'uncommon':'common';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
function place(x,y,r,w,h){
  let bounds={x:42,y:132,w:1452,h:576},rail={x:260,y:0,w:1040,h:112},hud={x:360,y:774,w:830,h:90},node={x:x-r-8,y:y-r-8,w:2*r+16,h:2*r+16};
  let off=r+12;
  let src=[{x:x+off,y:y-h*.36},{x:x-off-w,y:y-h*.36},{x:x-w*.5,y:y-off-h},{x:x-w*.5,y:y+off}];
  let best=null;
  for(let i=0;i<src.length;i++){
   let p={x:clamp(src[i].x,bounds.x,bounds.x+bounds.w-w),y:clamp(src[i].y,bounds.y,bounds.y+bounds.h-h),w,h};
   let score=Math.hypot(p.x-src[i].x,p.y-src[i].y)*9+overlap(p,node)*16+overlap(p,rail)*80+overlap(p,hud)*80+i*.01;
   if(!best||score<best.score)best={...p,score};
  }
  return best;
}
function refresh(){
 const list=Array.from(tree.querySelectorAll('.node'));
 if(!list.length){fly.style.display='none';return;}
 selected=clamp(selected,0,list.length-1);
 list.forEach((n,i)=>n.classList.toggle('r66-selected',i===selected));
 const n=list[selected],sid=document.documentElement.dataset.skill||'destruction';
 const data=window.previewData.states[sid],terminal=!data.edges.some(e=>e[0]===selected);
 // R65 screenshots don't contain authoritative perk names or level gates.
 // Distinct sample requirements ONLY exercise the tier logic in this offline fixture.
 const demoRequirements=[0,20,30,40,50,60,70,80,90,100];
 const req=demoRequirements[Math.min(9,Math.round(selected/Math.max(1,list.length-1)*9))];
 const rarity=tier(req,terminal);
 fly.style.setProperty('--r66-frame',`url("${asset[rarity]}")`);
 fly.querySelector('.name').textContent='Constellation star '+(selected+1);
 fly.querySelector('.tier').textContent=rarity[0].toUpperCase()+rarity.slice(1)+' · '+data.name;
 fly.querySelector('.desc').textContent=terminal?'Final branch in the sample constellation.':'A perk node in the source-measured formation. The native UI reads the installed AVIF skill tree and next-rank requirements.';
 fly.querySelector('.small').textContent='Browser preview · example requirement '+req+' · not a Skyrim record';
 fly.style.display='block';
 const box=stage.getBoundingClientRect(),r=n.getBoundingClientRect(),scale=box.width/1536;
 const x=(r.left+r.width*.5-box.left)/scale,y=(r.top+r.height*.5-box.top)/scale;
 const pos=place(x,y,17,fly.offsetWidth,fly.offsetHeight);
 fly.style.left=pos.x+'px';fly.style.top=pos.y+'px';
 window.r66QA={count:list.length,chosen:selected,tier:rarity,placement:pos,
  railsOverlapped:overlap(pos,{x:260,y:0,w:1040,h:112})>0,
  hudOverlapped:overlap(pos,{x:360,y:774,w:830,h:90})>0};
}
window.r66SelectNode=(n)=>{selected=n;requestAnimationFrame(refresh);};
tree.addEventListener('click',event=>{const node=event.target.closest?.('.node');if(node){selected=Number(node.dataset.node);requestAnimationFrame(refresh);}});
const original=window.setState;
window.setState=(name,animate=false)=>{selected=0;original(name,animate);requestAnimationFrame(refresh);};
window.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const count=tree.querySelectorAll('.node').length;selected=(selected+(e.key==='ArrowDown'?1:-1)+count)%Math.max(1,count);requestAnimationFrame(refresh);}});
window.addEventListener('resize',()=>requestAnimationFrame(refresh));
window.setState(document.documentElement.dataset.skill||'destruction',false);
window.r66PreviewInfo={kind:'offline reconstruction',source:'R65 visual study',version:'R66-R',gameData:false};
})();
'''.replace('{FRAMES}',json.dumps(frames))
s=s.replace('</style>','\n'+css+'\n</style>',1)
s=s.replace('</main>',html+'\n</main>',1)
s=s.replace('</html>','<script>'+js+'</script>\n</html>',1)
s=s.replace('Ouroboros · vanilla constellation formation study','Ouroboros R66-R · reconstructed perk-tree preview')
p=root/'PC-Preview/Ouroboros_R66_Recreated_Perk_Preview.html'
p.write_text(s,encoding='utf-8')

print('written',p,len(s),'frames',len(frames))
