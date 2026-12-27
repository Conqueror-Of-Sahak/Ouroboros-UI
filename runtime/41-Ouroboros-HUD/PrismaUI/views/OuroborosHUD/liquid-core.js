(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=v=>Number.isFinite(v)?v:0;
// A small free-surface height field. Neighbor springs propagate waves;
// gravity restores the level, neighbor viscosity suppresses fine jitter,
// and drag dissipates momentum. Zero-mean
// displacement conserves liquid area. Fixed substeps bound CPU and stability.
class Surface {
 constructor(count){this.n=count||17;this.h=new Float64Array(this.n);this.v=new Float64Array(this.n);this.a=new Float64Array(this.n);this.carry=0;}
 reset(){this.h.fill(0);this.v.fill(0);this.carry=0;}
 step(dt,force){
  dt=clamp(finite(dt),0,.067);this.carry+=dt;
  const fx=clamp(finite(force&&force.x),-1,1),fy=clamp(finite(force&&force.y),-1,1),tick=1/120;
  let steps=0;
  while(this.carry>=tick&&steps++<8){
   this.carry-=tick;
   for(let i=0;i<this.n;i++){
    const x=i/(this.n-1)*2-1,l=Math.max(0,i-1),r=Math.min(this.n-1,i+1);
    // Softer restoring force gives the fluid a slower, heavier return.
    // An edge-biased impulse launches a crest into the body, not just a tilt.
    this.a[i]=120*(this.h[l]+this.h[r]-2*this.h[i])-12*this.h[i]-2.9*this.v[i]
     +8*(this.v[l]+this.v[r]-2*this.v[i])
     +fx*(x*20+x*Math.pow(Math.abs(x),4)*26)+fy*(x*x-1/3)*23;
   }
   let mean=0;
   for(let i=0;i<this.n;i++){this.v[i]+=this.a[i]*tick;this.h[i]+=this.v[i]*tick;mean+=this.h[i];}
   mean/=this.n;let peak=1;
   for(let i=0;i<this.n;i++){this.h[i]-=mean;peak=Math.max(peak,Math.abs(this.h[i]));}
   if(peak>1)for(let i=0;i<this.n;i++){this.h[i]/=peak;this.v[i]/=peak;}
  }
  return this.h;
 }
 sample(t){
  const p=clamp(t,0,1)*(this.n-1),i=Math.floor(p),u=p-i;
  const a=this.h[Math.max(0,i-1)],b=this.h[i],c=this.h[Math.min(i+1,this.n-1)],d=this.h[Math.min(i+2,this.n-1)];
  // Bounded cubic interpolation removes faceted wave edges without adding energy.
  const y=b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
  return clamp(y,Math.min(b,c),Math.max(b,c));
 }
 energy(){let e=0;for(let i=0;i<this.n;i++)e+=this.h[i]*this.h[i]+this.v[i]*this.v[i];return e;}
}
function arcRange(start,end,value){value=clamp(finite(value),0,1);return [end-(end-start)*value,end];}
// Solve the fill height against the circular cross-section, rather than
// treating an orb as a rectangle. The volume is conserved when the surface
// tilts or waves; the renderer still clips it to the actual glass cavity.
function circleSurface(value,surface,radius){
 value=clamp(finite(value),0,1);radius=Math.max(1,finite(radius));
 const count=65,dx=2*radius/(count-1),points=[],amplitude=radius*.145;
 let capacity=0;
 for(let i=0;i<count;i++){
  const x=-radius+i*dx,wall=Math.sqrt(Math.max(0,radius*radius-x*x)),weight=i===0||i===count-1?.5:1;
  const wave=surface?amplitude*surface.sample(i/(count-1)):0;
  points.push({x:x,wall:wall,wave:wave,weight:weight});capacity+=2*wall*weight*dx;
 }
 const target=capacity*value;let low=-radius-amplitude,high=radius+amplitude;
 for(let j=0;j<24;j++){
  const base=(low+high)*.5;let area=0;
  points.forEach(p=>area+=clamp(p.wall-base-p.wave,0,2*p.wall)*p.weight*dx);
  if(area>target)low=base;else high=base;
 }
 const level=(low+high)*.5;let area=0;
 points.forEach(p=>{p.y=level+p.wave;area+=clamp(p.wall-p.y,0,2*p.wall)*p.weight*dx;});
 return {points:points,level:level,area:area,capacity:capacity,value:value};
}
// Meniscus offsets across a tube have zero weighted mean. A curved tube's
// radial area is weighted by radius; this retains its resource volume.
function meniscus(surface,count,amplitude,radius,width){
 const result=[];let mean=0,total=0;
 for(let i=0;i<count;i++){
  const t=i/(count-1),weight=(i===0||i===count-1?.5:1)*(radius?radius+width*(t-.5):1);
  const displacement=surface?surface.sample(t)*amplitude:0;
  result.push(displacement);mean+=displacement*weight;total+=weight;
 }
 mean/=total;return result.map(v=>v-mean);
}
const api={Surface:Surface,arcRange:arcRange,clamp:clamp,circleSurface:circleSurface,meniscus:meniscus};
if(typeof module==='object'&&module.exports)module.exports=api;
root.OuroborosLiquidCore=api;
})(typeof window==='object'?window:globalThis);
