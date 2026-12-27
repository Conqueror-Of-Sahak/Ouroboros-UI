/* R13: main and loading share canopy lighting; main fog receives the same spatial light. */
(() => { 'use strict';
  if (window.OuroborosSunlightR13) return;
  const load = (file, globalName) => new Promise((resolve, reject) => {
    if (window[globalName]) return resolve();
    const node = document.createElement('script'); node.src = new URL(file, document.baseURI).href;
    node.onload = resolve; node.onerror = () => reject(Error('Missing ' + file)); document.head.append(node);
  });
  Promise.all([load('loading-sunlight-spec-r11.js','OuroborosLoadingSunlightSpecR11'),load('loading-sunlight-renderer-r11.js','OuroborosLoadingSunlightRendererR11'),load('main-sunlight-config-r13.js','OuroborosMainSunlightConfigR13'),load('main-sunlight-renderer-r13.js','OuroborosMainSunlightRendererR13')]).then(install).catch(fail);
  function fail(error) { console.error(error); window.__previewFailure?.('Sunlight update is incomplete. Extract all update files together.'); }
  function install() {
    const spec=window.OuroborosLoadingSunlightSpecR11, renderer=window.OuroborosLoadingSunlightRendererR11.create(spec), mainRenderer=window.OuroborosMainSunlightRendererR13.create(spec,window.OuroborosMainSunlightConfigR13,renderer);
    const records = [], images = new Map();
    let fogImage=null;
    const style=document.createElement('style');style.textContent='#scene-main.main-fog-r13-ready .main50-mist{visibility:hidden!important}';document.head.append(style);
    let elapsedMs = 0, lastTime = null, request = 0, paused = false, lastFrame = -1, lastEdition = '';
    function sourceFor(name) {
      const section = document.getElementById('scene-' + name);
      return name === 'main' && !section.classList.contains('review-has-background-r7') ? document.getElementById('mainArt') : section.querySelector(':scope>.review-background-r7');
    }
    function imageFor(url) {
      if (!images.has(url)) {
        const img = new Image(); images.set(url, img); img.onload = () => sync(); img.onerror = () => fail(Error('Sunlight material failed to load')); img.src = url;
      }
      return images.get(url);
    }
    for (const name of ['main', 'loading']) {
      const section = document.getElementById('scene-' + name), canvas = document.createElement('canvas');
      canvas.className = 'dynamic-sunlight-r13'; canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:absolute;inset:0;width:1280px;height:720px;pointer-events:none;z-index:0;filter:none!important;opacity:1;';
      const record = { name, section, canvas, context: canvas.getContext('2d', { alpha: false }), image: null, url: '' };
      records.push(record); new MutationObserver(sync).observe(section, { attributes: true, attributeFilter: ['hidden'] });
    }
    function visible(record) { return !record.section.hidden && getComputedStyle(record.section).display !== 'none'; }
    function anyVisible() { return !document.hidden && records.some(visible); }
    function stop() { if (request) cancelAnimationFrame(request); request = 0; lastTime = null; }
    function render(force = false) {
      const edition = document.documentElement.dataset.reviewEdition || 'silver', frame=Math.floor(elapsedMs*spec.fps/1000);
      if (!force && frame === lastFrame && edition === lastEdition) return;
      lastFrame = frame; lastEdition = edition;
      for (const record of records) if ((force || visible(record)) && record.image?.complete && record.image.naturalWidth) {
        renderer.paint(record.context, record.image, edition, elapsedMs, record.canvas.width, record.canvas.height);
        if(record.name==='main'&&fogImage?.complete&&fogImage.naturalWidth){mainRenderer.paintFog(record.context,fogImage,elapsedMs,record.canvas.width,record.canvas.height);record.section.classList.add('main-fog-r13-ready');window.OuroborosMain50?.setExternalLighting(true);}
        if(record.name==='loading')window.OuroborosLoading48?.driveLighting(elapsedMs,renderer.indicatorGains(elapsedMs),renderer.fogScatter(elapsedMs));
        record.canvas.dataset.frame = String(frame); record.canvas.dataset.edition = edition;
      }
    }
    function tick(now) {
      request = 0; if (paused || !anyVisible()) { lastTime = null; return; }
      if (lastTime !== null) elapsedMs = (elapsedMs + Math.min(now - lastTime, 100)) % (4092000);
      lastTime = now; render(); request = requestAnimationFrame(tick);
    }
    function sync() {
      for (const record of records) {
        const source = sourceFor(record.name);
        const url = source?.localName === 'img' ? source.currentSrc || source.src : source?.querySelector('image')?.getAttribute('href');
        if (!url) { record.canvas.hidden = true; continue; }
        if (record.url !== url) { record.url = url; record.image = imageFor(url); }
        record.canvas.hidden = !(record.image.complete && record.image.naturalWidth);
        if (source.nextElementSibling !== record.canvas) source.after(record.canvas);
        const bounds = document.getElementById('screen').getBoundingClientRect();
        const width = Math.max(1280, Math.min(3840, Math.round(bounds.width * (window.devicePixelRatio || 1))));
        const height = Math.round(width * 9 / 16);
        if (record.canvas.width !== width || record.canvas.height !== height) { record.canvas.width = width; record.canvas.height = height; }
      }
      render(true); if (paused || !anyVisible()) stop(); else if (!request) { lastTime = null; request = requestAnimationFrame(tick); }
    }
    new ResizeObserver(sync).observe(document.getElementById('screen'));
    document.addEventListener('visibilitychange', sync);
    window.OuroborosSunlightR13 = window.OuroborosSunlightR11 = window.OuroborosSunlightR10 = {
      ready: true, spec, sync,
      pause() { paused = true; stop(); }, play() { paused = false; sync(); },
      seek(ms) { const value = Number(ms); if (!Number.isFinite(value)) return; elapsedMs = ((value % 4092000) + 4092000) % 4092000; lastTime = null; render(true); },
      get running() { return !!request; }, get frameIndex() { return renderer.frame(elapsedMs); }, get elapsedMs() { return elapsedMs; },
      state() { return { frameIndex: renderer.frame(elapsedMs), elapsedMs, running: !!request, paused, edition: lastEdition, records: records.map(r => ({ scene: r.name, url: r.url, width: r.canvas.width, height: r.canvas.height })) }; }
    };
    fogImage=imageFor(asset(window.OuroborosMainSunlightConfigR13.fogAsset));
    sync();
  }
})();
