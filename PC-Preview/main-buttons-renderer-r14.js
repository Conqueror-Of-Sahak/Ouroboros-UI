/* Actual button compositor: existing wallpaper relief + unchanged engraving.
   Coordinates and light/glint states are shared with the compiled SWFs. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.OuroborosMainButtonsRendererR14=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function create(spec,config,light,canvasFactory){
  const cache=new Map(),decode=s=>typeof Buffer!=='undefined'?Buffer.from(s,'base64'):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const glints=config.buttons.map(b=>decode(b.glintAlphaU8));
  function canopy(index,ambient){const key=index+':'+ambient;if(cache.has(key))return cache.get(key);
   const field=spec.canopyFields[index],c=canvasFactory?canvasFactory(field.width,field.height):typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(field.width,field.height):document.createElement('canvas');c.width=field.width;c.height=field.height;
   const x=c.getContext('2d'),im=x.createImageData(c.width,c.height),raw=decode(field.gray8),minimum=Math.sqrt(ambient);
   for(let i=0;i<raw.length;i++){const g=Math.round(255*(minimum+(1-minimum)*raw[i]/255));im.data.set([g,g,g,255],i*4);}x.putImageData(im,0,0);cache.set(key,c);return c;}
  function wallpaper(ctx,image,src,dst){const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height,s=Math.min(1280/iw,720/ih),left=(1280-iw*s)/2,top=(720-ih*s)/2;
   ctx.drawImage(image,(src[0]-left)/s,(src[1]-top)/s,src[2]/s,src[3]/s,...dst);}
  function lettering(ctx,image,b,dy=0){const [u,v,w,h]=config.labelCrop;ctx.drawImage(image,u,v,w,h,(.5+(u/800-.5)*.86)*b.width,(.5+(v/200-.5)*.86)*b.height+dy,w/800*b.width*.86,h/200*b.height*.86);}
  function surface(ctx,background,label,edition,index,ms,name,options){
   const b=config.buttons[index],w=b.width,h=b.height,band=config.band,row=light.state(ms),material=spec.materials[edition];
   const response={...material[name],ambient:name==='metal'?config.metalAmbient:config.interiorAmbient},adjusted={...material,[name]:response};
   ctx.save();ctx.beginPath();if(name==='metal'){for(const p of config.pieces)ctx.rect(...p.dst);}else ctx.rect(w*.075,band,w*.85,h-2*band);ctx.clip();
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
   if(name==='metal'){ctx.globalAlpha=1;for(const p of config.pieces)ctx.drawImage(options.frames[p.asset],...p.src,...p.dst);ctx.globalAlpha=1;}
   else{wallpaper(ctx,background,[b.x+band,b.y+band,w-2*band,h-2*band],[band,band,w-2*band,h-2*band]);lettering(ctx,label,b);}
   for(let i=0;i<spec.canopyFields.length;i++){const o=i*6;ctx.save();ctx.transform(...row.subarray(o,o+4),Math.round((row[o+4]-b.x)*20)/20,Math.round((row[o+5]-b.y)*20)/20);ctx.globalCompositeOperation='multiply';ctx.drawImage(canopy(i,response.ambient),-1024,-704,2048,1408);ctx.restore();}
   for(const i of b.leafIndices){const o=spec.leafOffset+i*spec.leafStride,a=light.leafAlpha(adjusted,name,row[o+6]);if(!a)continue;
    ctx.save();ctx.transform(...row.subarray(o,o+4),Math.round((row[o+4]-b.x)*20)/20,Math.round((row[o+5]-b.y)*20)/20);ctx.globalCompositeOperation='multiply';ctx.globalAlpha=a/255;
    const g=ctx.createRadialGradient(0,0,0,0,0,100);for(const [r,v]of spec.shadowStops)g.addColorStop(r/255,`rgba(0,0,0,${Math.round(v*255)/255})`);ctx.fillStyle=g;ctx.fillRect(-100,-100,200,200);ctx.restore();}
   if(name==='metal'&&options.glints!==false)for(let i=0;i<b.glints.length;i++){const a=Math.round(glints[index][light.frame(ms)*b.glints.length+i]*material.glint);if(!a)continue;
    const g=b.glints[i];ctx.save();ctx.translate(...g.centre);ctx.scale(Math.round(g.radii[0]/100*65536)/65536,Math.round(g.radii[1]/100*65536)/65536);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a/255;
    const grad=ctx.createRadialGradient(0,0,0,0,0,100);for(const [r,v]of spec.glintStops)grad.addColorStop(r/255,`rgba(242,247,255,${Math.round(v*255)/255})`);ctx.fillStyle=grad;ctx.fillRect(-100,-100,200,200);ctx.restore();}
   ctx.restore();
  }
  function paintButton(ctx,background,label,edition,index,ms,width=800,height=200,options={}){
   const b=config.buttons[index];ctx.save();ctx.setTransform(width/b.width,0,0,height/b.height,0,0);ctx.clearRect(0,0,b.width,b.height);
   surface(ctx,background,label,edition,index,ms,'leather',options);surface(ctx,background,label,edition,index,ms,'metal',options);
   if(options.pressed){ctx.fillStyle='rgba(0,0,0,0.094117647)';ctx.fillRect(config.band,config.band,b.width-2*config.band,b.height-2*config.band);}
   if(options.glow){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=Math.min(1,options.glow);lettering(ctx,label,b,0);}

   ctx.restore();return light.frame(ms);
  }
  return {paintButton,config};
 }
 return {create};
});
