(function(){
'use strict';
const core=OuroborosLiquidCore,surface=new core.Surface(17);
const BAR_NAMES=['health','magicka','stamina'];
const BAR_DARK=['#090405','#04080e','#050a05'];
const BAR_GLOW_OUTER=['rgba(208,40,46,.46)','rgba(42,138,228,.48)','rgba(82,174,64,.42)'];
const BAR_GLOW_MID=['rgba(162,24,30,.20)','rgba(24,96,178,.22)','rgba(54,132,42,.18)'];
const BAR_GLOW_INNER=['rgba(232,64,70,.24)','rgba(72,170,248,.26)','rgba(114,204,84,.22)'];
const BAR_EDGE_GLOW=['rgba(248,136,130,.56)','rgba(138,212,255,.58)','rgba(174,234,140,.52)'];
const VEIN_COLS=['red','blue','green'];
let timer=null,active=false,last=0,received=0,force={x:0,y:0},frames=0,renderer='svg';
let stageCanvas=null,stageCtx=null,canvasScale=1.15,lastRenderMS=0,lastStillKey='',textureReady=false,flowTime=0,loadedTextures=0;
let surfaceRevision=0,renders=0,totalAssets=0;
let leftOrbBezel=null,leftOrbFill=null,rightOrbBezel=null,rightOrbFill=null,potionHousing=null;
const barBezels=[null,null,null],barFills=[null,null,null],veinImages=[null,null,null];
const flowSheets=[];
let lastShout={active:false,level:0},lastCharges=[-1,-1],lastPoisoned=[false,false],lastExtras=true;
let renderTotal=0,renderMax=0,reportAt=0,reportFrames=0;
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;

function buildMipChain(im){
 if(!im||!im.width||!im.height)return null;
 const chain=[{src:im,w:im.width,h:im.height,scale:1}];
 let cur=im,cw=im.width,ch=im.height,s=1;
 // Progressive half-scale mipmap pyramid keeps 4K assets razor-crisp and grain-free from 720p to native 4K!
 while(cw>160&&ch>56){
  const nw=Math.max(1,Math.round(cw*0.5)),nh=Math.max(1,Math.round(ch*0.5));
  const c=document.createElement('canvas');c.width=nw;c.height=nh;
  const g=c.getContext('2d');if(!g)break;
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(cur,0,0,cw,ch,0,0,nw,nh);
  s*=0.5;chain.push({src:c,w:nw,h:nh,scale:s});
  cur=c;cw=nw;ch=nh;
 }
 return chain;
}
function drawMip(ctx,chain,sx,sy,sw,sh,dx,dy,dw,dh){
 if(!chain||!chain.length||sw<=0||sh<=0||dw<=0||dh<=0)return;
 const dstDevW=Math.max(1,dw*canvasScale),dstDevH=Math.max(1,dh*canvasScale);
 let picked=chain[0];
 for(let k=1;k<chain.length;k++){
  const m=chain[k];
  // Stay inside crisp 1.18x..2.35x Nyquist anti-aliasing window for ultra-clear 4K metallic detail
  if(sw*m.scale>=dstDevW*1.18&&sh*m.scale>=dstDevH*1.18)picked=m;
  else break;
 }
 const sc=picked.scale;
 const msx=Math.min(picked.w-0.01,Math.max(0,sx*sc));
 const msy=Math.min(picked.h-0.01,Math.max(0,sy*sc));
 const msw=Math.max(0.5,Math.min(picked.w-msx,sw*sc));
 const msh=Math.max(0.5,Math.min(picked.h-msy,sh*sc));
 ctx.drawImage(picked.src,msx,msy,msw,msh,dx,dy,dw,dh);
}
function drawMipFull(ctx,chain,dx,dy,dw,dh){
 if(!chain||!chain.length)return;
 const base=chain[0];
 drawMip(ctx,chain,0,0,base.w,base.h,dx,dy,dw,dh);
}
function makeCanvas(w,h,scale){
 const canvas=document.createElement('canvas');
 if(typeof canvas.getContext!=='function')return null;
 canvasScale=core.clamp(Number(scale)||1.15,0.85,4.0);
 canvas.width=Math.ceil(w*canvasScale);canvas.height=Math.ceil(h*canvasScale);
 canvas.style.width=w+'px';canvas.style.height=h+'px';
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.setTransform(canvasScale,0,0,canvasScale,0,0);return {canvas:canvas,ctx:ctx,w:w,h:h};
}
function setBackingScale(effScale){
 if(!stageCanvas||!stageCtx)return;
 const M=OuroborosHUDDesign.METRICS;
 // 4K-ready backing scale (1.6x crisp supersample up to 4.0x for native 4K/HiDPI displays!)
 const nextScale=core.clamp((Number(effScale)||0.75)*1.60,0.85,4.0);
 if(Math.abs(nextScale-canvasScale)<0.05)return;
 canvasScale=nextScale;
 stageCanvas.width=Math.ceil(M.stageW*canvasScale);
 stageCanvas.height=Math.ceil(M.stageH*canvasScale);
 stageCtx.imageSmoothingEnabled=true;stageCtx.imageSmoothingQuality='high';
 stageCtx.setTransform(canvasScale,0,0,canvasScale,0,0);
 lastStillKey='';
 if(textureReady)render();
}
function loadImg(name,onDone){
 totalAssets++;
 const im=new Image();
 im.onload=function(){
  if(onDone)onDone(im);
  loadedTextures++;textureReady=loadedTextures>=totalAssets;
  if(textureReady){lastStillKey='';if(!active)render();}
 };
 im.onerror=function(){loadedTextures++;textureReady=loadedTextures>=totalAssets;};
 im.src='assets/'+name;
}
function initialise(){
 const M=OuroborosHUDDesign.METRICS;
 const host=document.getElementById('bars-display');
 if(!host)return;
 const ch=makeCanvas(M.stageW,M.stageH,1.15);
 if(!ch)return;
 stageCanvas=ch.canvas;stageCtx=ch.ctx;stageCanvas.id='bars-fluid-canvas';
 host.appendChild(stageCanvas);
 loadImg('hud-orb-left-bezel-r91.png',function(im){leftOrbBezel=buildMipChain(im);});
 loadImg('hud-orb-left-fill-r91.png',function(im){leftOrbFill=buildMipChain(im);});
 loadImg('hud-orb-right-bezel-r91.png',function(im){rightOrbBezel=buildMipChain(im);});
 loadImg('hud-orb-right-fill-r91.png',function(im){rightOrbFill=buildMipChain(im);});
 loadImg('hud-potion-housing-r91.png',function(im){potionHousing=buildMipChain(im);});
 BAR_NAMES.forEach(function(n,i){
  loadImg('hud-bars-'+n+'-bezel-r91.png',function(im){barBezels[i]=buildMipChain(im);});
  loadImg('hud-bar-fill-'+n+'-r91.png',function(im){barFills[i]=buildMipChain(im);});
  loadImg('hud-vein-'+VEIN_COLS[i]+'-r86.png',function(im){veinImages[i]=im;});
  const c=document.createElement('canvas');c.width=1024;c.height=48;
  flowSheets[i]={canvas:c,ctx:c.getContext('2d')};
 });
 renderer='canvas2d';document.getElementById('hud').classList.add('physical-liquid');
}
function gothicBarAt(ctx,x,y,w,h,ptL,ptR){
 const pL=Math.min(ptL,w*0.22,h*0.65),pR=Math.min(ptR,w*0.22,h*0.65);
 ctx.beginPath();
 ctx.moveTo(x+pL,y);
 ctx.lineTo(x+w-pR,y);
 ctx.lineTo(x+w,y+h*0.5);
 ctx.lineTo(x+w-pR,y+h);
 ctx.lineTo(x+pL,y+h);
 ctx.lineTo(x,y+h*0.5);
 ctx.closePath();
}
function ellipsePath(ctx,cx,cy,rx,ry){
 ctx.beginPath();
 if(typeof ctx.ellipse==='function')ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);
 else{ctx.save();ctx.translate(cx,cy);ctx.scale(1,ry/rx);ctx.arc(0,0,rx,0,Math.PI*2);ctx.restore();}
 ctx.closePath();
}
function currentOffset(speed,period){return (flowTime*speed)%period;}
function drawBarRow(ctx,i,by,bw,state){
 const M=OuroborosHUDDesign.METRICS.bars;
 const bh=M.rowH,iy0=Math.round(bh*M.inY0Frac),iy1=Math.round(bh*M.inY1Frac),ih=iy1-iy0;
 // All 3 bars share the EXACT same X start, seamlessly socketed into the left orb's forged silver manifold!
 const lInset=Math.round(bh*(M.leftTipFrac||0.265));
 const rInset=Math.round(bh*(M.rightTipFrac||0.96));
 const chX=M.x+lInset,chY=by+iy0,chW=Math.max(48,bw-lInset-rInset);
 const v=core.clamp(Number(state.value)||0,0,1),p=core.clamp(Number(state.phantom)||0,v,1);
 const front=chW*v,phantomFront=chW*p;
 // Subtle colored arcane outer glow around the filled span (drawn beneath the bar channel & torc bezel)
 if(v>0.01){
  const glowW=Math.max(10,front);
  ctx.save();
  ctx.shadowColor=BAR_GLOW_OUTER[i];
  ctx.shadowBlur=12;
  ctx.fillStyle=BAR_GLOW_MID[i];
  gothicBarAt(ctx,chX+1,chY+1,Math.min(chW,glowW),ih-2,ih*0.38,ih*0.38);
  ctx.fill();
  ctx.restore();
 }
 ctx.save();gothicBarAt(ctx,chX,chY,chW,ih,ih*0.44,ih*0.44);ctx.clip();
 ctx.fillStyle=BAR_DARK[i];ctx.fillRect(chX,chY,chW,ih);
 if(p>v+.002){ctx.fillStyle='rgba(176,184,196,.24)';ctx.fillRect(chX+front,chY,phantomFront-front,ih);}
 if(v>0){
  const offsets=core.meniscus(surface,17,Math.min(ih*.30,front*.18,(chW-front)*.18),0,0);
  ctx.save();ctx.beginPath();ctx.moveTo(chX,chY);
  for(let k=0;k<17;k++)ctx.lineTo(chX+front+offsets[k],chY+ih*k/16);
  ctx.lineTo(chX,chY+ih);ctx.closePath();ctx.clip();
  const fillChain=barFills[i];
  if(fillChain){
   const baseFill=fillChain[0];
   const srcPerPx=baseFill.h/Math.max(1,ih);
   const drift=Math.floor(currentOffset(7,baseFill.w));
   let dstDrawn=0;
   while(dstDrawn<chW){
    const remDst=chW-dstDrawn;
    const sx=(drift+Math.floor(dstDrawn*srcPerPx))%baseFill.w;
    const availSrc=baseFill.w-sx;
    const takeSrc=Math.min(availSrc,Math.max(1,Math.ceil(remDst*srcPerPx)));
    const takeDst=Math.min(remDst,takeSrc/srcPerPx);
    drawMip(ctx,fillChain,sx,0,takeSrc,baseFill.h,chX+dstDrawn,chY-0.5,takeDst+0.5,ih+1);
    dstDrawn+=takeDst;
   }
  }
  // Subtle matte-friendly inner arcane core glow (soft colored luminescence, zero harsh white glare!)
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const ig=ctx.createLinearGradient(0,chY,0,chY+ih);
  ig.addColorStop(0,'rgba(0,0,0,0)');
  ig.addColorStop(.5,BAR_GLOW_INNER[i]);
  ig.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=ig;
  ctx.fillRect(chX,chY,front+4,ih);
  ctx.restore();
  ctx.restore();
  if(v<.998&&v>.01){
   ctx.save();
   ctx.shadowColor=BAR_GLOW_OUTER[i];
   ctx.shadowBlur=6;
   ctx.beginPath();
   for(let k=0;k<17;k++){const px=chX+front+offsets[k],py=chY+ih*k/16;if(k)ctx.lineTo(px,py);else ctx.moveTo(px,py);}
   ctx.strokeStyle=BAR_EDGE_GLOW[i];ctx.lineWidth=1.2;ctx.stroke();
   ctx.restore();
  }
 }
 if(state.penalty>0){
  const pw=chW*core.clamp(state.penalty,0,1);
  ctx.fillStyle='rgba(26,30,36,.86)';ctx.fillRect(chX+chW-pw,chY,pw,ih);
 }
 if(state.flash>0){ctx.globalAlpha=state.flash*.45;ctx.fillStyle='#cbd2dc';ctx.fillRect(chX,chY,chW,ih);ctx.globalAlpha=1;}
 ctx.restore();
 // Tight forged contact bevel shadow where each 5-rivet collar clamps into the orb's silver socket manifold
 ctx.save();
 const cs=ctx.createLinearGradient(M.x-3,0,M.x+4,0);
 cs.addColorStop(0,'rgba(0,0,0,0)');cs.addColorStop(.55,'rgba(0,0,0,.46)');cs.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=cs;ctx.fillRect(M.x-3,by+3,7,bh-6);
 ctx.restore();
 const bezChain=barBezels[i];
 if(bezChain){
  const baseBez=bezChain[0];
  // TrueHUD 1:1 non-stretching asymmetric 3-slice 4K Gothic-Norse bezel:
  //   Left slice  : Curved 5-rivet forged metallic silver orb-connector collar + pointed Gothic inner lancet start
  //   Middle slice: 1:1 weathered ancient metallic silver rail with blackened battle-damaged notches
  //   Right slice : Full pointed riveted Gothic-Celtic spearhead finial
  const lSrc=M.leftCapSrcW,rSrc=M.rightCapSrcW;
  const lDst=Math.round(lSrc*(bh/M.bezelSrcH)),rDst=Math.round(rSrc*(bh/M.bezelSrcH));
  const midDst=Math.max(16,bw-lDst-rDst);
  const midAvailSrc=Math.max(16,baseBez.w-lSrc-rSrc);
  const srcPerDst=baseBez.h/bh;
  drawMip(ctx,bezChain,0,0,lSrc,baseBez.h,M.x,by,lDst+0.5,bh);
  let midDone=0;
  while(midDone<midDst){
   const remDst=midDst-midDone;
   const takeSrc=Math.min(midAvailSrc,Math.max(1,Math.round(remDst*srcPerDst)));
   const takeDst=Math.min(remDst,takeSrc/srcPerDst);
   drawMip(ctx,bezChain,lSrc,0,takeSrc,baseBez.h,M.x+lDst+midDone,by,takeDst+0.5,bh);
   midDone+=takeDst;
  }
  drawMip(ctx,bezChain,baseBez.w-rSrc,0,rSrc,baseBez.h,M.x+lDst+midDst,by,rDst,bh);
 }
}
function drawLeftShoutOrb(ctx){
 const O=OuroborosHUDDesign.METRICS.leftOrb;
 const cooling=lastShout.active&&lastShout.level>0;
 const level=cooling?core.clamp(1-lastShout.level,0,1):1;
 const pulse=0.90+0.10*Math.sin(flowTime*1.35);
 // Atmospheric deep Nordic-blue arcane outer aura behind the Shout Orb frame
 if(level>0.02){
  const auraR=O.rx*1.46;
  const auraStrength=level*pulse*(cooling?0.55:1.0);
  ctx.save();
  const aura=ctx.createRadialGradient(O.cx,O.cy,O.rx*0.72,O.cx,O.cy,auraR);
  aura.addColorStop(0,'rgba(26,118,214,'+(0.38*auraStrength).toFixed(3)+')');
  aura.addColorStop(.52,'rgba(16,74,158,'+(0.18*auraStrength).toFixed(3)+')');
  aura.addColorStop(1,'rgba(8,36,88,0)');
  ctx.fillStyle=aura;
  ctx.beginPath();ctx.arc(O.cx,O.cy,auraR,0,Math.PI*2);ctx.fill();
  ctx.restore();
 }
 ctx.save();ellipsePath(ctx,O.cx,O.cy,O.rx,O.ry);ctx.clip();
 const empty=ctx.createRadialGradient(O.cx-18,O.cy-22,6,O.cx,O.cy,O.ry+4);
 empty.addColorStop(0,'#081526');empty.addColorStop(.55,'#040a14');empty.addColorStop(1,'#010307');
 ctx.fillStyle=empty;ctx.fillRect(O.cx-O.rx,O.cy-O.ry,O.rx*2,O.ry*2);
 if(level>0){
  ctx.save();
  if(level<.999){
   const shape=core.circleSurface(level,surface,O.ry),syScale=1,sxScale=O.rx/O.ry;
   ctx.beginPath();
   shape.points.forEach(function(p,k){
    const px=O.cx+p.x*sxScale,py=O.cy+p.y*syScale;
    if(k)ctx.lineTo(px,py);else ctx.moveTo(px,py);
   });
   ctx.lineTo(O.cx+O.rx,O.cy+O.ry);ctx.lineTo(O.cx-O.rx,O.cy+O.ry);ctx.closePath();ctx.clip();
  }
  if(leftOrbFill)drawMipFull(ctx,leftOrbFill,O.cx-O.fillSize/2,O.cy-O.fillSize/2,O.fillSize,O.fillSize);
  // Subtle pulsing deep Nordic-blue arcane inner core glow (keeps rich dark Nordic tone while glowing softly!)
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const coreGlow=ctx.createRadialGradient(O.cx-10,O.cy-12,4,O.cx,O.cy,O.ry*0.86);
  const cgA=pulse*(cooling?0.14:0.24);
  coreGlow.addColorStop(0,'rgba(56,158,244,'+cgA.toFixed(3)+')');
  coreGlow.addColorStop(.55,'rgba(22,88,176,'+(cgA*0.48).toFixed(3)+')');
  coreGlow.addColorStop(1,'rgba(8,32,78,0)');
  ctx.fillStyle=coreGlow;ctx.fillRect(O.cx-O.rx,O.cy-O.ry,O.rx*2,O.ry*2);
  ctx.restore();
  if(veinImages[1]){
   ctx.save();ctx.translate(O.cx,O.cy);ctx.rotate(flowTime*.04);
   ctx.globalCompositeOperation='lighter';ctx.globalAlpha=cooling?.045:.075;
   ctx.drawImage(veinImages[1],-O.rx,-24,O.rx*2,48);
   ctx.restore();
  }
  ctx.restore();
  if(level<.999){
   const shape=core.circleSurface(level,surface,O.ry),sxScale=O.rx/O.ry;
   ctx.beginPath();
   shape.points.forEach(function(p,k){const px=O.cx+p.x*sxScale,py=O.cy+p.y;if(k)ctx.lineTo(px,py);else ctx.moveTo(px,py);});
   ctx.strokeStyle='rgba(128,196,246,.62)';ctx.lineWidth=1.5;ctx.stroke();
  }
 }
 const fr=ctx.createRadialGradient(O.cx,O.cy,O.rx*.62,O.cx,O.cy,O.ry);
 fr.addColorStop(0,'rgba(0,0,0,0)');fr.addColorStop(.78,'rgba(0,0,0,.18)');fr.addColorStop(1,'rgba(0,0,0,.58)');
 ctx.fillStyle=fr;ctx.fillRect(O.cx-O.rx,O.cy-O.ry,O.rx*2,O.ry*2);
 // Delicate luminous glacial-blue inner perimeter ring right inside the weathered silver rim
 if(level>0.02){
  ctx.save();
  ctx.shadowColor='rgba(44,148,242,.58)';ctx.shadowBlur=9;
  ellipsePath(ctx,O.cx,O.cy,O.rx-1.5,O.ry-1.5);
  ctx.strokeStyle='rgba(92,184,252,'+(0.26*level*pulse).toFixed(3)+')';
  ctx.lineWidth=1.8;ctx.stroke();
  ctx.restore();
 }
 ctx.restore();
 if(leftOrbBezel)drawMipFull(ctx,leftOrbBezel,O.x,O.y,O.w,O.h);
}
function drawRightEnchantHalf(ctx,R,val,poisoned){
 if(val<=0)return;
 const v=core.clamp(val,0,1),topY=R.cy+R.r-(R.r*2)*v;
 ctx.save();ctx.beginPath();
 if(v<.999){
  const x0=R.cx-R.r-2,w=R.r*2+4;
  for(let k=0;k<=16;k++){
   const px=x0+w*k/16,py=topY+Math.sin(flowTime*2.1+k*.65)*.9+surface.sample(k/16)*.8;
   if(k===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  }
  ctx.lineTo(R.cx+R.r+2,R.cy+R.r+2);ctx.lineTo(R.cx-R.r-2,R.cy+R.r+2);ctx.closePath();
 }else ctx.rect(R.cx-R.r-2,R.cy-R.r-2,R.r*2+4,R.r*2+4);
 ctx.clip();
 if(rightOrbFill)drawMipFull(ctx,rightOrbFill,R.cx-R.fillSize/2,R.cy-R.fillSize/2,R.fillSize,R.fillSize);
 if(poisoned){ctx.fillStyle='rgba(36,165,112,.38)';ctx.fillRect(R.cx-R.r,R.cy-R.r,R.r*2,R.r*2);}
 if(veinImages[1]){
  ctx.save();ctx.translate(R.cx,R.cy);ctx.rotate(-flowTime*.06);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.055;
  ctx.drawImage(veinImages[1],-R.r,-14,R.r*2,28);
  ctx.restore();
 }
 if(v<.999){
  ctx.beginPath();
  const x0=R.cx-R.r-2,w=R.r*2+4;
  for(let k=0;k<=16;k++){const px=x0+w*k/16,py=topY+Math.sin(flowTime*2.1+k*.65)*.9+surface.sample(k/16)*.8;if(k===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}
  ctx.strokeStyle=poisoned?'rgba(116,178,136,.52)':'rgba(156,192,218,.54)';ctx.lineWidth=1.3;ctx.stroke();
 }
 ctx.restore();
}
function drawRightEnchantOrb(ctx){
 const R=OuroborosHUDDesign.METRICS.rightOrb;
 ctx.save();ctx.beginPath();ctx.arc(R.cx,R.cy,R.r,0,Math.PI*2);ctx.clip();
 const empty=ctx.createRadialGradient(R.cx-8,R.cy-8,4,R.cx,R.cy,R.r+2);
 empty.addColorStop(0,'#0e1b2c');empty.addColorStop(.62,'#050a14');empty.addColorStop(1,'#020408');
 ctx.fillStyle=empty;ctx.fillRect(R.cx-R.r,R.cy-R.r,R.r*2,R.r*2);
 if(lastExtras!==false){
  const lActive=Number.isFinite(lastCharges[0])&&lastCharges[0]>=0;
  const rActive=Number.isFinite(lastCharges[1])&&lastCharges[1]>=0;
  if(lActive&&rActive){
   ctx.save();ctx.beginPath();ctx.rect(R.cx-R.r-2,R.cy-R.r-2,R.r+1,R.r*2+4);ctx.clip();
   drawRightEnchantHalf(ctx,R,lastCharges[0],lastPoisoned[0]);ctx.restore();
   ctx.save();ctx.beginPath();ctx.rect(R.cx+1,R.cy-R.r-2,R.r+1,R.r*2+4);ctx.clip();
   drawRightEnchantHalf(ctx,R,lastCharges[1],lastPoisoned[1]);ctx.restore();
   ctx.fillStyle='rgba(8,10,16,.88)';ctx.fillRect(R.cx-.8,R.cy-R.r,1.6,R.r*2);
  }else if(lActive)drawRightEnchantHalf(ctx,R,lastCharges[0],lastPoisoned[0]);
  else if(rActive)drawRightEnchantHalf(ctx,R,lastCharges[1],lastPoisoned[1]);
 }
 const fr=ctx.createRadialGradient(R.cx,R.cy,R.r*.6,R.cx,R.cy,R.r);
 fr.addColorStop(0,'rgba(0,0,0,0)');fr.addColorStop(.78,'rgba(0,0,0,.14)');fr.addColorStop(1,'rgba(0,0,0,.55)');
 ctx.fillStyle=fr;ctx.fillRect(R.cx-R.r,R.cy-R.r,R.r*2,R.r*2);
 ctx.restore();
 if(rightOrbBezel)drawMipFull(ctx,rightOrbBezel,R.x,R.y,R.w,R.h);
}
function drawStage(states){
 if(!stageCtx)return;
 const M=OuroborosHUDDesign.METRICS;
 const inv=OuroborosHUDDesign.getInvestment?OuroborosHUDDesign.getInvestment():{barWidths:[428,428,428]};
 stageCtx.setTransform(1,0,0,1,0,0);stageCtx.clearRect(0,0,stageCanvas.width,stageCanvas.height);
 stageCtx.setTransform(canvasScale,0,0,canvasScale,0,0);
 stageCtx.imageSmoothingEnabled=true;stageCtx.imageSmoothingQuality='high';
 // 1. Left Hero Shout Orb + Swept Gothic-Norse Knotwork Cradle Wings
 drawLeftShoutOrb(stageCtx);
 // 2. All 3 Aligned Gothic-Norse Resource Bars clamped cleanly onto the orb cradle with 5-rivet collars!
 BAR_NAMES.forEach(function(n,i){
  drawBarRow(stageCtx,i,M.bars.startY+i*M.bars.pitchY,inv.barWidths[i]||M.bars.baseW,states[i]||{});
 });
 // 3. Triple-Arch Gothic-Nordic Potion Rack cleanly aligned beneath Stamina and cradled by lower knotwork wing
 if(potionHousing)drawMipFull(stageCtx,potionHousing,M.potions.x,M.potions.y,M.potions.w,M.potions.h);
 // 4. Right Enchantment Orb nestled concentrically inside the potion rack's integrated silver ring
 drawRightEnchantOrb(stageCtx);
}
function render(){
 const states=OuroborosHUDDesign.getLiquidStates();
 const inv=OuroborosHUDDesign.getInvestment?OuroborosHUDDesign.getInvestment():{barWidths:[428,428,428]};
 const flowing=active&&textureReady&&((!lastShout.active)||(lastExtras!==false&&(lastCharges[0]>0||lastCharges[1]>0))||states.some(s=>s&&s.value>0));
 const moving=surface.energy()>=.0000001;
 const key='r92-4k|'+canvasScale.toFixed(2)+'|'+states.map(s=>s?[s.value,s.phantom,s.penalty,s.flash].join(','):'').join('|')+'|w:'+inv.barWidths.join(',')+'|s:'+lastShout.active+','+lastShout.level+'|c:'+lastExtras+','+lastCharges[0]+','+lastCharges[1]+','+lastPoisoned[0]+','+lastPoisoned[1]+(flowing||moving?'|f:'+surfaceRevision:'');
 if(key===lastStillKey)return;
 lastStillKey=key;
 const started=performance.now();
 if(renderer==='canvas2d')drawStage(states);
 lastRenderMS=performance.now()-started;
 renderTotal+=lastRenderMS;renderMax=Math.max(renderMax,lastRenderMS);reportFrames++;
 const now=performance.now();
 if(now-reportAt>=10000){
  if(typeof window.ouroborosRenderPerformance==='function')window.ouroborosRenderPerformance(JSON.stringify({renderer,layout:'bars',frames:reportFrames,averageMS:+(renderTotal/Math.max(1,reportFrames)).toFixed(3),maxMS:+renderMax.toFixed(3)}));
  reportAt=now;reportFrames=0;renderTotal=0;renderMax=0;
 }
 renders++;
}
function tick(){
 timer=null;if(!active)return;
 const now=performance.now(),dt=last?Math.min((now-last)/1000,.067):0;last=now;
 surface.step(dt,now-received<250?force:{x:0,y:0});surfaceRevision++;flowTime+=dt*.72;render();frames++;
 timer=setTimeout(tick,33);
}
function reset(){clearTimeout(timer);timer=null;active=false;last=0;received=0;force={x:0,y:0};lastStillKey='';surface.reset();surfaceRevision++;}
function update(packet,visible){
 if(packet&&typeof packet==='object'){
  lastShout={active:(Number(packet.shoutSeconds)||0)>.05,level:core.clamp(Number(packet.shoutFraction)||0,0,1)};
  lastExtras=packet.extras!==false;
  lastCharges=Array.isArray(packet.charges)?[packet.charges[0],packet.charges[1]]:[-1,-1];
  lastPoisoned=Array.isArray(packet.poisoned)?[!!packet.poisoned[0],!!packet.poisoned[1]]:[false,false];
 }
 const enabled=visible&&!packet.paused&&packet.surface==='gameplay'&&!(reduced&&reduced.matches);
 if(!enabled){if(active)reset();render();return;}
 force=packet.liquidMotion||{x:0,y:0};received=performance.now();
 if(!active){active=true;last=received;render();timer=setTimeout(tick,33);}
 else render();
}
initialise();
window.OuroborosLiquidView={update:update,render:render,reset:reset,setBackingScale:setBackingScale,getState:function(){return {active:active,frames:frames,renders:renders,energy:surface.energy(),phase:(flowTime*.06)%1,renderer:renderer,renderMS:lastRenderMS,textureReady:textureReady,materialMode:'r92-4k-gothic-norse',canvasScale:canvasScale,maxRenderMS:renderMax,wave:Array.prototype.slice.call(surface.h)};}};
})();