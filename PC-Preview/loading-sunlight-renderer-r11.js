/* Production 2D lighting renderer; shared by the interactive preview and QA.
   No moving texture, global exposure animation, or unlit-area sparkles. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OuroborosLoadingSunlightRendererR11 = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function create(spec, canvasFactory) {
    const raw = typeof Buffer !== 'undefined' ? Buffer.from(spec.statesFloat32LE, 'base64') : Uint8Array.from(atob(spec.statesFloat32LE), c => c.charCodeAt(0));
    const bytes = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    const values = new Float32Array(raw.byteLength / 4);
    for (let i = 0; i < values.length; i++) values[i] = bytes.getFloat32(i * 4, true);
    if (values.length !== spec.frameCount * spec.stride) throw Error('Sunlight state table is incomplete');
    function frame(ms) { return ((Math.floor(ms * spec.fps / 1000) % spec.frameCount) + spec.frameCount) % spec.frameCount; }
    function state(ms) { const i = frame(ms) * spec.stride; return values.subarray(i, i + spec.stride); }
    function leafAlpha(material, surface, sun) {
      const r = material[surface], light = r.ambient + (r.sun - r.ambient) * sun;
      return Math.round(255 * .88 * (light - r.ambient) / Math.max(light, 1e-6));
    }
    function fit(image) {
      const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
      const s = Math.min(spec.stage[0] / w, spec.stage[1] / h);
      return [(spec.stage[0] - w * s) / 2, (spec.stage[1] - h * s) / 2, w * s, h * s];
    }
    const canopyCache=new Map();
    function canopyImage(field,index,ambient){
      const key=index+':'+ambient;if(canopyCache.has(key))return canopyCache.get(key);
      const canvas=canvasFactory?canvasFactory(field.width,field.height):(typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(field.width,field.height):document.createElement('canvas'));
      canvas.width=field.width;canvas.height=field.height;const context=canvas.getContext('2d'),pixels=context.createImageData(field.width,field.height);
      const raw=typeof Buffer!=='undefined'?Buffer.from(field.gray8,'base64'):Uint8Array.from(atob(field.gray8),c=>c.charCodeAt(0));
      const minimum=Math.sqrt(ambient);
      for(let i=0;i<raw.length;i++){const g=Math.round(255*(minimum+(1-minimum)*raw[i]/255));pixels.data.set([g,g,g,255],i*4);}
      context.putImageData(pixels,0,0);canopyCache.set(key,canvas);return canvas;
    }
    function surface(ctx, image, row, material, name) {
      const [w, h] = spec.stage, b = spec.frameBand, r = material[name], imageRect = fit(image);
      ctx.save(); ctx.beginPath();
      if (name === 'metal') {
        ctx.rect(0, 0, w, b); ctx.rect(0, h - b, w, b);
        ctx.rect(0, b, b, h - 2 * b); ctx.rect(w - b, b, b, h - 2 * b);
      } else ctx.rect(b, b, w - 2 * b, h - 2 * b);
      ctx.clip(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.drawImage(image, ...imageRect);
      if (r.baseRGB > 1) {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = r.baseRGB - 1;
        ctx.drawImage(image, ...imageRect); ctx.globalAlpha = 1;
      }
      for(let plane=0;plane<spec.canopyFields.length;plane++){
        ctx.save();ctx.transform(...row.subarray(plane*6,plane*6+6));ctx.globalCompositeOperation='multiply';
        ctx.drawImage(canopyImage(spec.canopyFields[plane],plane,r.ambient),-1024,-704,2048,1408);ctx.restore();
      }
      for (let i = 0; i < spec.leaves.length; i++) {
        const offset = spec.leafOffset + i * spec.leafStride, alpha = leafAlpha(material, name, row[offset + 6]);
        if (!alpha) continue;
        ctx.save(); ctx.transform(...row.subarray(offset, offset + 6));
        ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = alpha / 255;
        const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 100);
        for (const [ratio, strength] of spec.shadowStops) shadow.addColorStop(ratio / 255, `rgba(0,0,0,${Math.round(strength * 255) / 255})`);
        ctx.fillStyle = shadow; ctx.fillRect(-100, -100, 200, 200); ctx.restore();
      }
      if (name === 'metal') for (let i = 0; i < spec.glints.length; i++) {
        const alpha = Math.round(row[spec.glintOffset + i] * material.glint);
        if (!alpha) continue;
        const g = spec.glints[i], [x, y] = g.centre, [rx, ry] = g.radii;
        ctx.save(); ctx.translate(x,y); ctx.scale(rx/100,ry/100);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha / 255;
        const shine=ctx.createRadialGradient(0,0,0,0,0,100);
        for(const [ratio,strength] of spec.glintStops)shine.addColorStop(ratio/255,`rgba(242,247,255,${Math.round(strength*255)/255})`);
        ctx.fillStyle=shine;ctx.fillRect(-100,-100,200,200);ctx.restore();
      }
      ctx.restore();
    }
    function paint(ctx, image, edition, ms, width = spec.stage[0], height = spec.stage[1]) {
      const material = spec.materials[edition]; if (!material) throw Error('Unknown sunlight material: ' + edition);
      const row = state(ms);
      ctx.save(); ctx.setTransform(width / spec.stage[0], 0, 0, height / spec.stage[1], 0, 0);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, ...spec.stage);
      surface(ctx, image, row, material, 'leather'); surface(ctx, image, row, material, 'metal');
      ctx.restore(); return frame(ms);
    }
    function indicatorGains(ms){
      const row=state(ms),result={};
      spec.indicatorDepths.forEach((depth,i)=>result[depth]=row[spec.indicatorOffset+i]);return result;
    }
    function fogScatter(ms){const gains=indicatorGains(ms),result={};for(const depth of [7,8])result[depth]=Math.max(0,Math.min(1,(gains[depth]/2-.65)/1.15))*spec.fogScatterStrength;return result;}
    function paintIndicator(ctx,images,ms,width=1280,height=720){
      const config=spec.indicatorArt.config,t=frame(ms)/spec.frameCount,gains=indicatorGains(ms);
      const water=images.water,hand=images.hand;
      ctx.save();ctx.setTransform(width/1280,0,0,height/720,0,0);
      ctx.translate(...spec.indicatorAnchor);ctx.scale(spec.indicatorScale,spec.indicatorScale);
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
      const patches=(list,gain,opacity=1,sx=1,sy=1,tx=0,ty=0)=>{
        ctx.save();ctx.transform(sx,0,0,sy,tx,ty);ctx.filter=`brightness(${gain})`;
        for(const p of list){ctx.globalAlpha=opacity*p.alpha;ctx.drawImage(water,p.x*water.width/200,p.y*water.height/100,p.w*water.width/200,p.h*water.height/100,p.x-72,p.y-28,p.w,p.h);}
        ctx.restore();
      };
      ctx.save();ctx.beginPath();ctx.rect(-80,-220,220,252);ctx.clip();ctx.filter=`brightness(${gains[2]})`;
      ctx.drawImage(hand,-58,-204,172,258);ctx.restore();
      patches(config.water_patches,gains[3]);
      for(let j=0;j<2;j++){
        const p=(t*2+j*.5)%1,s=config.ripple_scale_min+(1-config.ripple_scale_min)*p;
        patches(config.ripple_patches,gains[4+j],config.ripple_opacity*Math.sin(Math.PI*p)**2,s,s,28*(1-s),42*(1-s));
      }
      config.mist_layers.forEach((layer,j)=>{
        const p=(t*2+layer.phase)%1,e=Math.min(1,p/.18),a=layer.opacity*e*e*(3-2*e)*(1-p)**1.6;
        patches(layer.patches,gains[7+j],a,1,1,0,-layer.travel*p);
      });
      for(let j=0;j<config.trail_count;j++){
        const p=(t*2+j/config.trail_count)%1,s=1+.10*p,a=config.trail_opacity*Math.sin(Math.PI*p)*(1-p)**1.1;
        patches(config.trail_patches,gains[10+j],a,s,s,28*(1-s),42*(1-s)+config.trail_travel*p);
      }
      const scatter=fogScatter(ms);ctx.globalCompositeOperation='lighter';
      config.mist_layers.forEach((layer,j)=>{
        const p=(t*2+layer.phase)%1,e=Math.min(1,p/.18),a=layer.opacity*e*e*(3-2*e)*(1-p)**1.6;
        patches(layer.patches,spec.fogScatterBrightness,a*scatter[7+j],1,1,0,-layer.travel*p);
      });
      ctx.restore();return frame(ms);
    }
    return { paint, paintIndicator, indicatorGains, fogScatter, frame, state, leafAlpha, spec };

  }
  return { create };
});
