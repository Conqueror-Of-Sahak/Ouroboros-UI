/* Original texture crops, with the same geometry as the installed renderers. */
(()=>{'use strict';
function part(name,iw,ih,sx,sy,sw,sh,x,y,w,h){
 if(!(w>0&&h>0&&sw>0&&sh>0))return '';
 return `<svg data-fit52="piece" x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${sx} ${sy} ${sw} ${sh}" overflow="hidden"><image href="${asset(name)}" width="${iw}" height="${ih}" preserveAspectRatio="none"/></svg>`;
}
const svg=(w,h,body,cls='')=>`<svg class="${cls}" data-fit52="frame" xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" style="pointer-events:none">${body}</svg>`;
const hookedParts25={TL:[42,44,48,48],TR:[1016,44,48,48],BL:[42,1332,48,48],BR:[1016,1332,48,48],T:[90,44,926,40],B:[90,1340,926,40],L:[42,92,40,1240],R:[1024,92,40,1240]};
function hooked25(w,h,cap=29.45){
 if(!(w>0&&h>0&&cap>0))return '';
 const s=Math.min(cap*.4/40,w/120,h/120),d=48*s,t=40*s;let out='';
 const draw=(key,x,y,sw,sh,dw,dh)=>{const [u,v]=hookedParts25[key];out+=`<g data-hooked-r25="${key}">${part('ouroboros_hooked_frame_r25.png',1105,1424,u,v,sw,sh,x,y,dw,dh)}</g>`;};
 for(const bottom of [false,true])for(let x=d;x<w-d-.001;x+=926*s){const n=Math.min(926*s,w-d-x);draw(bottom?'B':'T',x,bottom?h-t:0,n/s,40,n,t);}
 for(const right of [false,true])for(let y=d;y<h-d-.001;y+=1240*s){const n=Math.min(1240*s,h-d-y);draw(right?'R':'L',right?w-t:0,y,40,n/s,t,n);}
 for(const right of [false,true])for(const bottom of [false,true])draw((bottom?'B':'T')+(right?'R':'L'),right?w-d:0,bottom?h-d:0,48,48,d,d);
 return out;
}
function questSides27(w,h,cap=16){
 const s=Math.min(cap*.4/40,w/120,h/120),t=40*s,d=48*s;let out='';
 const draw=(key,x,y,sw,sh,dw,dh)=>{const coords={TL:[42,44],TR:[1024,44],BL:[42,1332],BR:[1024,1332],L:[42,92],R:[1024,92]},[u,v]=coords[key];out+=`<g data-quest-side="${key}">${part('ouroboros_hooked_frame_r25.png',1105,1424,u,v,sw,sh,x,y,dw,dh)}</g>`;};
 for(const right of [false,true]){const side=right?'R':'L',x=right?w-t:0;draw('T'+side,x,0,40,48,t,d);draw('B'+side,x,h-d,40,48,t,d);for(let y=d;y<h-d-.001;y+=1240*s){const n=Math.min(1240*s,h-d-y);draw(side,x,y,40,n/s,t,n);}}
 return svg(w,h,out,'quest-sides-r27');
}
function infill(){return '';}
function footerReturns(){return '';}
function housing(w,h,cap=29.45){return svg(w,h,hooked25(w,h,cap),'housing-r22 hooked-frame-r25');}
function bookBorder(w,h,cap=16){return svg(w,h,hooked25(w,h,cap),'ornate-border22 hooked-frame-r25');}
function control27(w,h){
 const width=Math.min(w,h*3.6),left=(w-width)/2,s=h/520;let out='';
 out+=part('ouroboros_control_ends_r27.png',2048,688,48,80,192,520,left,0,192*s,h);
 out+=part('ouroboros_control_ends_r27.png',2048,688,1810,80,192,520,left+width-192*s,0,192*s,h);
 for(const bottom of [false,true])for(let x=left+182*s;x<left+width-182*s-.001;x+=926*s*1.4){const n=Math.min(926*s*1.4,left+width-182*s-x);out+=part('ouroboros_hooked_frame_r25.png',1105,1424,90,bottom?1340:44,n/(s*1.4),40,x,bottom?h-64*s:16*s,n,56*s);}
 return svg(w,h,out,'control-frame-r27');
}
function plaque(w,h){return control27(w,h);}
function arch(w,h){
 const s=Math.min(w/422,h/279),fw=422*s,x=(w-fw)/2;let out=`<rect x="${x+35*s}" y="${120*s}" width="${fw-70*s}" height="${h-139.5*s}" fill="#050709" fill-opacity=".5"/>`;
 const p=(sx,sy,sw,sh,dx,dy,dw,dh)=>part('ouroboros_housing_arch.png',422,635,sx,sy,sw,sh,dx,dy,dw,dh);
 out+=p(0,0,422,240,x,0,fw,240*s)+p(0,596,422,39,x,h-39*s,fw,39*s);
 for(let side=0;side<2;side++)for(let y=240*s;y<h-39*s-.001;y+=356*s){const n=Math.min(356*s,h-39*s-y);out+=p(side?352:0,240,70,n/s,x+(side?352*s:0),y,70*s,n);}
 return svg(w,h,out,'arch42');
}
function rail(w,h){
 const t=Math.min(h*.5,10),s=t/52;let out='';
 for(let x=0;x<w-.001;x+=814*s){const n=Math.min(814*s,w-x);out+=part('ouroboros_vine_rail.png',814,52,0,0,n/s,52,x,(h-t)/2,n,t);}
 return svg(w,h,out);
}
function level(w,h){
 const d=Math.min(7*1.65,w/3,h/3),s=d/120,u=[0,120,1927,2047],v=[0,120,362,482],xx=[0,d,w-d,w],yy=[0,d,h-d,h];let out='';
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  if(row===1&&col===1)continue;
  for(let y=yy[row];y<yy[row+1]-.001;y+=(v[row+1]-v[row])*s)for(let x=xx[col];x<xx[col+1]-.001;x+=(u[col+1]-u[col])*s){
   const dw=Math.min((u[col+1]-u[col])*s,xx[col+1]-x),dh=Math.min((v[row+1]-v[row])*s,yy[row+1]-y);
   out+=part('ouroboros_raster_equipment_source.png',2047,482,u[col],v[row],dw/s,dh/s,x,y,dw,dh);
  }
 }
 const r=Math.min(h*.2,w*.11),start=r*2,end=w-start,rs=r/52;
 for(const y of [0,h-r])for(let x=start;x<end-.001;x+=814*rs){const n=Math.min(814*rs,end-x);out+=part('ouroboros_vine_rail.png',814,52,0,0,n/rs,52,x,y,n,r);}
 const leafW=start,leafH=leafW*745/400;
 for(const right of [false,true])out+=`<g transform="translate(${right?w:0} ${h/2+(right?-1:1)*leafH/2}) rotate(${right?90:-90})">${part('ouroboros_grape_leaf_centre.png',745,400,0,0,745,400,0,0,leafH,leafW)}</g>`;
 return svg(w,h,out);
}
window.OuroborosFitted52={part,svg,hooked25,questSides27,infill,housing,plaque,arch,rail,level,footerReturns,bookBorder,control27};
})();
