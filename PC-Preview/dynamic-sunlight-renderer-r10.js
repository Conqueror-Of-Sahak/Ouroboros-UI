/* Production 2D lighting renderer; shared by the interactive preview and QA.
   No moving texture, global exposure animation, or unlit-area sparkles. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OuroborosSunlightRendererR10 = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function create(spec) {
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
      ctx.save(); ctx.transform(...row.subarray(0, 6)); ctx.globalCompositeOperation = 'multiply';
      const sun = ctx.createLinearGradient(-spec.gradientWidth / 2, 0, spec.gradientWidth / 2, 0);
      for (const [ratio, strength] of spec.sunStops) {
        const g = Math.round(255 * (r.ambient + (r.sun - r.ambient) * strength));
        sun.addColorStop(ratio / 255, `rgb(${g},${g},${g})`);
      }
      ctx.fillStyle = sun; ctx.fillRect(-1600, -1200, 3200, 2400); ctx.restore();
      for (let i = 0; i < spec.leaves.length; i++) {
        const offset = 6 + i * spec.leafStride, alpha = leafAlpha(material, name, row[offset + 6]);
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
        ctx.save(); ctx.beginPath();
        for (let j = 0; j < 24; j++) {
          const a = j * Math.PI * 2 / 24, xx = x + rx * Math.cos(a), yy = y + ry * Math.sin(a);
          if (j) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
        }
        ctx.closePath(); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha / 255;
        ctx.drawImage(image, ...imageRect); ctx.restore();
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
    return { paint, frame, state, leafAlpha, spec };
  }
  return { create };
});
