/* KCD2 Medieval Codex Frame Renderer (Silver & Crimson editions + live Skyrim). */
(()=>{'use strict';
const NS='http://www.w3.org/2000/svg',asset='assets/r77/frame-inner.png';
const isCrimson=()=>window.OuroborosCrimsonMaterial==='crimson';
document.documentElement.dataset.material=isCrimson()?'crimson':'silver';
const el=(tag,a={})=>{const n=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(a))n.setAttribute(k,String(v));return n;};
function portraitMedallion(svg,w,h,c){
 const p=(x,y)=>x.toFixed(1)+','+y.toFixed(1);
 const mx=w*.155,my=h*.135,myB=h*.825,mx2=w-mx,my2=h*.175;
 const outer=[p(mx,2),p(mx2,2),p(w-2,my),p(w-2,myB),p(mx2,h-2),p(mx,h-2),p(2,myB),p(2,my)].join(' ');
 const ix=mx+3.5,iy=my+3.5,iyB=myB-3.5,ix2=w-ix;
 const inner=[p(ix,6.5),p(ix2,6.5),p(w-6.5,iy),p(w-6.5,iyB),p(ix2,h-6.5),p(ix,h-6.5),p(6.5,iyB),p(6.5,iy)].join(' ');
 svg.append(el('polygon',{points:outer,fill:'none',stroke:'var(--kcd2-gold, #d9bc7a)','stroke-width':'2.1','stroke-linejoin':'miter'}));
 svg.append(el('polygon',{points:inner,fill:'none',stroke:'var(--kcd2-gold-dim, rgba(217,188,122,0.52))','stroke-width':'1.0'}));
 // Small heraldic corner pips & top apex gem
 const pip=Math.max(3.5,Math.min(5.5,c*.22));
 for(const[dx,dy]of [[w*.5,3.5],[w*.5,h-3.5],[3.5,h*.48],[w-3.5,h*.48]]){
  svg.append(el('polygon',{points:`${dx},${dy-pip} ${dx+pip},${dy} ${dx},${dy+pip} ${dx-pip},${dy}`,fill:'var(--kcd2-gem, #d9bc7a)',stroke:'#0b0907','stroke-width':'0.9'}));
 }
}
function speechCodex(svg,w,h,c){
 const r=Math.max(8,Math.min(18,c*.68)),pad=2,inPad=6.5;
 svg.append(el('rect',{x:pad,y:pad,width:w-pad*2,height:h-pad*2,rx:1.5,fill:'none',stroke:'var(--kcd2-gold, #d9bc7a)','stroke-width':'1.7'}));
 svg.append(el('rect',{x:inPad,y:inPad,width:w-inPad*2,height:h-inPad*2,rx:1,fill:'none',stroke:'var(--kcd2-gold-dim, rgba(217,188,122,0.48))','stroke-width':'0.9'}));
 // Illuminated Gothic corner L-flourishes with diamond finials
 const corners=[[pad,pad,1,1],[w-pad,pad,-1,1],[pad,h-pad,1,-1],[w-pad,h-pad,-1,-1]];
 for(const[cx,cy,sx,sy]of corners){
  const x1=cx+sx*r,y1=cy+sy*r,m=r*.48;
  svg.append(el('path',{d:`M${cx+sx*1.5} ${y1} V${cy+sy*1.5} H${x1}`,fill:'none',stroke:'var(--kcd2-gold-bright, #edd28f)','stroke-width':'2.2'}));
  svg.append(el('path',{d:`M${cx+sx*m} ${cy+sy*1.5} L${cx+sx*m} ${cy+sy*m} L${cx+sx*1.5} ${cy+sy*m}`,fill:'none',stroke:'var(--kcd2-gold-dim, rgba(217,188,122,0.65))','stroke-width':'1.1'}));
  svg.append(el('circle',{cx:cx+sx*m*.7,cy:cy+sy*m*.7,r:'1.6',fill:'var(--kcd2-gem, #edd28f)'}));
 }
 // Top & bottom medieval centered heraldic diamond clasps
 const d=Math.max(4.5,Math.min(7,c*.28));
 const topG=el('g');
 topG.append(el('polygon',{points:`${w/2},${pad-d*.6} ${w/2+d*1.35},${pad+d*.7} ${w/2},${pad+d*2} ${w/2-d*1.35},${pad+d*.7}`,fill:'#14110d',stroke:'var(--kcd2-gold-bright, #edd28f)','stroke-width':'1.4'}));
 topG.append(el('polygon',{points:`${w/2},${pad+d*.15} ${w/2+d*.6},${pad+d*.7} ${w/2},${pad+d*1.25} ${w/2-d*.6},${pad+d*.7}`,fill:'var(--kcd2-gem, #d9bc7a)'}));
 svg.append(topG);
 const by=h-pad;
 svg.append(el('polygon',{points:`${w/2},${by-d} ${w/2+d*1.1},${by} ${w/2},${by+d*.55} ${w/2-d*1.1},${by}`,fill:'#14110d',stroke:'var(--kcd2-gold, #d9bc7a)','stroke-width':'1.2'}));
}
function local(host,corner=13){
 let svg=host.querySelector(':scope>.nordic-frame71');if(!svg){svg=el('svg',{class:'nordic-frame71','aria-hidden':'true'});Object.assign(svg.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});host.append(svg);}
 const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;const c=Math.min(corner,w*.2,h*.45);svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.replaceChildren();
 if(host.classList.contains('portrait-frame'))portraitMedallion(svg,w,h,c);
 else speechCodex(svg,w,h,c);
}
window.OuroborosNordicFrame71={local,asset};
})();




/* R62 concept 10: live speaker and portrait owners; R73 shared silver frame.
   One material plane and one frame replace the retired cap/rail/jewel overlays.
   The source reference art and dialogue content are never modified. */
(()=>{'use strict';
 const data=window.OuroborosSpeechBookData,speech=document.querySelector('.speech'),portrait=document.querySelector('.portrait-frame');
 if(!data||!speech||!portrait)return;
 let selected=data.default,geometry=null,ready=Promise.resolve();
 const paper=document.createElement('div');paper.className='speech-book-cover';paper.setAttribute('aria-hidden','true');speech.prepend(paper);
 function normalise(value){const id=typeof value==='string'?value.trim().toLowerCase():'';return Object.hasOwn(data.materials,id)?id:data.default;}
 function fit(){
  const unit=Math.min(innerWidth/1672,innerHeight/941);
  // Hidden preview iframes can have a zero-size viewport. Wait until visible.
  if(!Number.isFinite(unit)||unit<=0||speech.clientWidth<=0||speech.clientHeight<=0)return;
  window.OuroborosNordicFrame71.local(speech,30*unit);window.OuroborosNordicFrame71.local(portrait,28*unit);
  const r=paper.getBoundingClientRect(),scale=Math.max(innerWidth/1672,innerHeight/941);
  paper.style.backgroundSize=(1672*scale)+'px '+(941*scale)+'px';
  paper.style.backgroundPosition=((innerWidth-1672*scale)/2-r.left)+'px '+((innerHeight-941*scale)/2-r.top)+'px';
  paper.style.backgroundRepeat='no-repeat';
  geometry={version:79,revision:79,theme:selected,gain:1,sourcePixelsUnmodified:true,frameAtlas:window.OuroborosNordicFrame71.asset,content:[0,0,speech.clientWidth,speech.clientHeight],portrait:{target:[0,0,portrait.clientWidth,portrait.clientHeight],corner:28*unit},frame:{target:[0,0,speech.clientWidth,speech.clientHeight],corner:30*unit,weatheredSilver:true},pointerEvents:'none'};
 }
 function setTheme(value){
  selected=data.default;const material=data.materials[selected].asset;
  paper.style.backgroundImage='url("'+material.replace(/"/g,'%22')+'")';paper.dataset.bookCover=selected;paper.dataset.artReady='false';
  const image=new Image();
  ready=new Promise((resolve,reject)=>{image.onload=()=>{paper.dataset.artReady='true';fit();resolve(geometry);};image.onerror=()=>reject(new Error('Cannot load dialogue material'));image.src=material;}).catch(error=>{console.warn(error.message);fit();return null;});return ready;
 }
 const observer=new ResizeObserver(fit);observer.observe(speech);observer.observe(portrait);window.addEventListener('resize',fit,{passive:true});
 window.addEventListener('ouroboros-silver73-ready',fit,{passive:true});
 const api={setTheme,getTheme:()=>selected,fit,geometry:()=>geometry};Object.defineProperty(api,'ready',{get:()=>ready});window.OuroborosSpeechBook=api;setTheme(window.__OuroborosSpeechBookTheme||selected);
})();
