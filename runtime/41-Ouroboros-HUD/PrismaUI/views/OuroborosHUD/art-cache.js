(function(){
'use strict';
// Retain the original artwork at four samples per output pixel. Refill and
// wheel animation only reuse these images; they never rebuild the artwork.
const requests=[],cache=new Map(),callbacks=[];
let preparing=false,prepared=false,refreshPending=false,resizeTimer=null;
function register(element,name,width,height,variant,group){requests.push({element:element,name:name,width:width,height:height,variant:variant||'plain',group:group||'compass'});}
function canvas(width,height){const c=document.createElement('canvas');c.width=width;c.height=height;return c;}
function context(c){const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';return x;}
function bitmap(image,width,height,variant){
 let source=image,w=image.naturalWidth,h=image.naturalHeight;
 while(w>width*2&&h>height*2){w=Math.ceil(w/2);h=Math.ceil(h/2);const c=canvas(w,h);context(c).drawImage(source,0,0,w,h);source=c;}
 const out=canvas(width,height),ctx=context(out);ctx.drawImage(source,0,0,width,height);
 if(variant!=='natural'){
  const pixels=ctx.getImageData(0,0,width,height),a=pixels.data;
  const parts=variant.split(':'),angle=(Number(parts[1])||0)*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle);
  // Apply the existing pigment only. The old 3x3 blur softened engraving and
  // expanded transparent edges after the image had already been resampled.
  for(let p=0;p<a.length;p+=4){
   if(a[p+3]===0){a[p]=a[p+1]=a[p+2]=0;continue;}
   let r=a[p],g=a[p+1],b=a[p+2];
   if(parts[0]==='empty'){r=g=b=(.2126*r+.7152*g+.0722*b)*.55;}
   else if(parts[0]==='bottle'){
    const rr=(.213+.787*co-.213*si)*r+(.715-.715*co-.715*si)*g+(.072-.072*co+.928*si)*b;
    const gg=(.213-.213*co+.143*si)*r+(.715+.285*co+.140*si)*g+(.072-.072*co-.283*si)*b;
    const bb=(.213-.213*co-.787*si)*r+(.715-.715*co+.715*si)*g+(.072+.928*co+.072*si)*b;
    r=rr;g=gg;b=bb;
   }
   // Preserve the original 90% pigment brightness and each pixel's alpha.
   a[p]=r*.90;a[p+1]=g*.90;a[p+2]=b*.90;
  }
  ctx.putImageData(pixels,0,0);
 }
 return out.toDataURL('image/png');
}
function outputScale(request){
 const viewport=Math.min(innerWidth/1920,innerHeight/1080);
 const ratio=Math.max(.25,Math.min(4,Number(window.devicePixelRatio)||1));
 // Compass art retains its native marker geometry. The fixed flask row now
 // follows the independent top HUD scale, with the same sampling quality.
 const hud=window.OuroborosHUD,layout=hud&&typeof hud.getLayout==='function'?hud.getLayout():null;
 if(request&&request.group==='flasks'){
  const options=hud&&typeof hud.getOptions==='function'?hud.getOptions():{layout:'bars'};
  const orb=options.layout==='orb',width=layout&&Number.isFinite(layout.hudWidth)?layout.hudWidth:520;
  return Math.max(.125,viewport*ratio*(Math.max(350,Math.min(800,width))/(orb?640:520))*(orb?.28:.27)/.25);
 }
 const wheel=layout&&Number.isFinite(layout.compassWidth)?Math.max(240,Math.min(600,layout.compassWidth))/350:1;
 return Math.max(.125,viewport*ratio*wheel);
}
function size(r){
 const factor=Math.min(outputScale(r)*4,(r.sourceWidth||2048)/r.width,(r.sourceHeight||2048)/r.height,2048/r.width,2048/r.height);
 return {width:Math.max(8,Math.ceil(r.width*factor)),height:Math.max(8,Math.ceil(r.height*factor))};
}
function finishCallbacks(ok){const pending=callbacks.splice(0);pending.forEach(function(done){done(ok);});}
function prepare(done){
 if(typeof done==='function')callbacks.push(done);
 if(preparing){refreshPending=true;return;}
 const needed=requests.filter(function(r){const next=size(r);return !r.cacheKey||next.width>r.cachedWidth||next.height>r.cachedHeight;});
 if(!needed.length){prepared=true;finishCallbacks(true);return;}
 preparing=true;
 const sources=new Map(),keys=[...new Set(needed.map(r=>r.name))];
 let remaining=keys.length,failed=false;
 function finish(){if(--remaining>0)return;
  needed.forEach(function(r){
   const source=sources.get(r.name);if(!source)return;
   r.sourceWidth=source.naturalWidth;r.sourceHeight=source.naturalHeight;
   const next=size(r),w=next.width,h=next.height;
   const key=r.name+':'+w+':'+h+':'+r.variant;
   try{if(!cache.has(key))cache.set(key,bitmap(source,w,h,r.variant));
    const url=cache.get(key);if(r.element.tagName&&r.element.tagName.toLowerCase()==='image'){r.element.setAttribute('href',url);if(r.element.setAttributeNS)r.element.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',url);}else r.element.src=url;
    r.cacheKey=key;r.cachedWidth=w;r.cachedHeight=h;
   }catch(error){console.warn('Ouroboros HUD using original artwork:',r.name);}
  });
  // Keep only the active cached sizes and release decoded full-size sources.
  // A smaller window reuses its existing image instead of recaching it.
  const active=new Set(requests.map(r=>r.cacheKey));
  cache.forEach(function(value,key){if(!active.has(key))cache.delete(key);});
  sources.clear();preparing=false;prepared=true;finishCallbacks(!failed);
  if(refreshPending){refreshPending=false;scheduleRefresh();}
 }
 keys.forEach(function(name){const img=new Image();img.onload=function(){sources.set(name,img);finish();};img.onerror=function(){failed=true;finish();};img.src='assets/'+name;});
}
function scheduleRefresh(){
 if(!prepared&&!preparing)return;
 clearTimeout(resizeTimer);
 resizeTimer=setTimeout(function(){resizeTimer=null;prepare();},200);
}
window.addEventListener('resize',scheduleRefresh);
if(window.visualViewport&&window.visualViewport.addEventListener)window.visualViewport.addEventListener('resize',scheduleRefresh);
// Layout settings change the assembly's style, while potion animations only
// change its descendants. Observe this one node, never the per-frame subtree.
const cluster=document.getElementById('compass-cluster');
if(cluster&&typeof window.MutationObserver==='function')new window.MutationObserver(scheduleRefresh).observe(cluster,{attributes:true,attributeFilter:['style']});
const fixedFlasks=document.getElementById('flasks');
if(fixedFlasks&&typeof window.MutationObserver==='function')new window.MutationObserver(scheduleRefresh).observe(fixedFlasks,{attributes:true,attributeFilter:['style']});
window.OuroborosArt={register:register,prepare:prepare};
}());
