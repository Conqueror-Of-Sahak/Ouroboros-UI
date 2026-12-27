/* Spatial light scattering through the original two main-menu fog layers.
   The black-backed receiver is added over ambient fog; dark areas add zero.
   All scratch canvases and canopy bitmaps are allocated once. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.OuroborosMainSunlightRendererR13=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function create(spec,config,light,canvasFactory){
  const make=(w,h)=>{const c=canvasFactory?canvasFactory(w,h):typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c;};
  const receiver=make(1280,720),rx=receiver.getContext('2d');
  const fields=spec.canopyFields.map(field=>{const c=make(field.width,field.height),x=c.getContext('2d'),im=x.createImageData(field.width,field.height);
   const raw=typeof Buffer!=='undefined'?Buffer.from(field.gray8,'base64'):Uint8Array.from(atob(field.gray8),c=>c.charCodeAt(0));
   for(let i=0;i<raw.length;i++)im.data.set([raw[i],raw[i],raw[i],255],i*4);x.putImageData(im,0,0);return c;});
  function fogState(layer,ms){const f=((Math.floor(ms*spec.fps/1000)%(layer.seconds*spec.fps))+layer.seconds*spec.fps)%(layer.seconds*spec.fps);
   const phase=2*Math.PI*(f/(layer.seconds*spec.fps)+layer.phase);
   return {x:Math.round(layer.direction*layer.travel*Math.sin(phase)*20)/20,y:Math.round(layer.lift*Math.sin(2*phase)*20)/20,alpha:Math.round((layer.opacity+layer.pulse*Math.sin(phase+Math.PI/3))*256)/256};}
  function mist(ctx,image,ms,gain=1){
   for(const layer of config.fogLayers){const s=fogState(layer,ms),w=layer.width,h=w*(image.naturalHeight||image.height)/(image.naturalWidth||image.width),left=(1280-w)/2;
    ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=s.alpha;ctx.filter=`brightness(${gain})`;
    ctx.translate(left+s.x+(layer.mirror?w:0),layer.top+s.y);if(layer.mirror)ctx.scale(-1,1);ctx.drawImage(image,0,0,w,h);ctx.restore();}
  }
  function project(ctx,ms){const row=light.state(ms);
   for(let i=0;i<fields.length;i++){ctx.save();ctx.transform(...row.subarray(i*6,i*6+6));ctx.globalCompositeOperation='multiply';ctx.drawImage(fields[i],-1024,-704,2048,1408);ctx.restore();}
   for(let i=0;i<spec.leaves.length;i++){const offset=spec.leafOffset+i*spec.leafStride;ctx.save();ctx.transform(...row.subarray(offset,offset+6));ctx.globalCompositeOperation='multiply';ctx.globalAlpha=config.leafOpacity;
    const g=ctx.createRadialGradient(0,0,0,0,0,100);for(const [ratio,strength]of spec.shadowStops)g.addColorStop(ratio/255,`rgba(0,0,0,${Math.round(strength*255)/255})`);ctx.fillStyle=g;ctx.fillRect(-100,-100,200,200);ctx.restore();}
  }
  function paintFog(ctx,image,ms,width=1280,height=720,options={}){
   ctx.save();ctx.setTransform(width/1280,0,0,height/720,0,0);
   if(options.ambient!==false)mist(ctx,image,ms);
   if(options.scatter!==false){rx.setTransform(1,0,0,1,0,0);rx.globalAlpha=1;rx.globalCompositeOperation='source-over';rx.filter='none';rx.fillStyle='#000';rx.fillRect(0,0,1280,720);mist(rx,image,ms,config.scatterRGB);project(rx,ms);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='lighter';ctx.drawImage(receiver,0,0);}
   ctx.restore();return light.frame(ms);
  }
  function paint(ctx,background,fog,edition,ms,width=1280,height=720,options={}){light.paint(ctx,background,edition,ms,width,height);paintFog(ctx,fog,ms,width,height,options);return light.frame(ms);}
  return {paint,paintFog,fogState,config};
 }
 return {create};
});
