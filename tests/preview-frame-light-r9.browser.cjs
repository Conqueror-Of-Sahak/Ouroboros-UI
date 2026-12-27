const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL, fileURLToPath } = require('node:url');
const { chromium } = require('playwright');
const [previewDir, executablePath, outputDir] = process.argv.slice(2);
if (!previewDir || !executablePath || !outputDir) throw Error('Usage: node preview-frame-light-r9.browser.cjs PREVIEW_DIR CHROME OUTPUT_DIR');

(async () => {
  fs.mkdirSync(outputDir, { recursive: true });
  const spec = JSON.parse(fs.readFileSync(path.resolve(previewDir, '../authoring/frame_light_animation_r9.json')));
  const table = Buffer.from(spec.alphaU8Base64, 'base64');
  assert.equal(crypto.createHash('sha256').update(table).digest('hex'), spec.alphaSha256);
  assert.equal(table.length, spec.frameCount * spec.stride);
  const report = { revision: 'Fix62 R9 animated frame lighting', nativeGameExecuted: false, durationSeconds: spec.durationSeconds, fps: spec.fps, alphaSha256: spec.alphaSha256, checks: [] };
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1200 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const settled = async () => {
    await page.waitForFunction(() => window.__previewDelivery?.ready && window.OuroborosFrameLightR9?.ready && !window.OuroborosMorph62?.state?.active && !document.getElementById('screen').hasAttribute('aria-busy'));
    await page.waitForFunction(() => {
      const image = document.querySelector('#scene-loading>.review-background-r7');
      return image?.complete && image.naturalWidth > 0;
    });
    await page.evaluate(() => document.fonts.ready);
  };
  const snapshot = () => page.evaluate(() => {
    const layer = selector => {
      const node = document.querySelector(selector), style = getComputedStyle(node);
      return { filter: style.filter, opacity: style.opacity, left: style.left, top: style.top, width: style.width, height: style.height, zIndex: style.zIndex };
    };
    const foregroundFilters = selector => {
      const values = [];
      for (let node = document.querySelector(selector); node; node = node.parentElement) values.push(getComputedStyle(node).filter);
      return values;
    };
    return {
      edition: document.documentElement.dataset.reviewEdition,
      state: window.OuroborosFrameLightR9.state(),
      overlays: [...document.querySelectorAll('.frame-light-r9')].map(svg => ({
        scene: svg.dataset.scene, frame: Number(svg.dataset.frame), filter: getComputedStyle(svg).filter,
        blend: getComputedStyle(svg).mixBlendMode, opacity: getComputedStyle(svg).opacity,
        pointerEvents: getComputedStyle(svg).pointerEvents, zIndex: getComputedStyle(svg).zIndex,
        source: svg.querySelector('pattern image').getAttribute('href'),
        sourceFit: svg.querySelector('pattern image').getAttribute('preserveAspectRatio'),
        alphas: [...svg.querySelectorAll('.frame-light-r9-patch,.frame-light-r9-glint')].map(node => Number(node.getAttribute('opacity')) * 256),
        patches: [...svg.querySelectorAll('.frame-light-r9-patch')].map(node => ['x', 'y', 'width', 'height'].map(name => Number(node.getAttribute(name)))),
        glints: [...svg.querySelectorAll('.frame-light-r9-glint')].map(node => node.getAttribute('points').split(' ').map(pair => pair.split(',').map(Number)))
      })),
      model: layer('#scene-loading .load-object'),
      caption: layer('#scene-loading .load-caption'),
      modelFilters: foregroundFilters('#scene-loading .load-object'),
      captionFilters: foregroundFilters('#scene-loading .load-caption')
    };
  });
  const assertState = value => {
    assert.equal(value.overlays.length, 2);
    assert.deepEqual(value.overlays.map(overlay => overlay.scene).sort(), ['loading', 'main']);
    const expectedFilter = value.edition === 'ultraSilver' ? 'none' : 'brightness(0.62)';
    for (const overlay of value.overlays) {
      assert.equal(overlay.filter, expectedFilter);
      assert.equal(overlay.blend, 'plus-lighter');
      assert.equal(overlay.opacity, '1');
      assert.equal(overlay.pointerEvents, 'none');
      assert.equal(overlay.sourceFit, 'xMidYMid meet');
      assert.deepEqual(overlay.patches, spec.patches.map(patch => patch.rect));
      assert.deepEqual(overlay.glints, spec.glints.map(glint => glint.vertices));
      assert.deepEqual(overlay.alphas, [...table.subarray(overlay.frame * spec.stride, (overlay.frame + 1) * spec.stride)]);
      assert.equal(overlay.frame, value.state.frameIndex);
      assert(Number(overlay.zIndex) < Number(value.model.zIndex));
    }
    assert.deepEqual(value.overlays[0].alphas, value.overlays[1].alphas);
    assert(value.modelFilters.every(filter => filter === 'none'));
    assert(value.captionFilters.every(filter => filter === 'none'));
    assert.equal(value.model.opacity, '1');
    assert.deepEqual([value.model.left, value.model.top, value.model.width, value.model.height], ['575px', '257.5px', '130px', '175px']);
    assert.deepEqual([value.caption.left, value.caption.top, value.caption.width, value.caption.height], ['820px', '276px', '400px', '143px']);
    if (value.edition === 'ultraSilver') assert(value.overlays.every(overlay => overlay.source.endsWith('loading-main-ultra-silver-sunlight-r9.png')));
  };
  async function rasterCheck(value) {
    const overlay = value.overlays.find(item => item.scene === 'loading');
    const uri = 'data:image/png;base64,' + fs.readFileSync(fileURLToPath(overlay.source)).toString('base64');
    return page.evaluate(async uri => {
      const svg = document.querySelector('#scene-loading .frame-light-r9').cloneNode(true);
      svg.setAttribute('width', '1280'); svg.setAttribute('height', '720');
      svg.querySelector('pattern image').setAttribute('href', uri);
      const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob), image = new Image();
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = url; });
      const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720;
      const context = canvas.getContext('2d'); context.drawImage(image, 0, 0); URL.revokeObjectURL(url);
      const data = context.getImageData(0, 0, 1280, 720).data;
      let interiorPixels = 0, litPerimeterPixels = 0;
      for (let y = 0; y < 720; y++) for (let x = 0; x < 1280; x++) {
        if (!data[(y * 1280 + x) * 4 + 3]) continue;
        if (x >= 40 && x < 1240 && y >= 40 && y < 680) interiorPixels++;
        else litPerimeterPixels++;
      }
      return { interiorPixels, litPerimeterPixels };
    }, uri);
  }
  try {
    const url = pathToFileURL(path.resolve(previewDir, 'Ouroboros_Silver_Fix62_PC_Preview.html'));
    url.searchParams.set('scene', 'loading');
    await page.goto(url.href, { waitUntil: 'networkidle' }); await settled();
    for (const edition of ['silver', 'crimson', 'ultraSilver', 'silver']) {
      if (await page.inputValue('#reviewEditionR7') !== edition) {
        await page.selectOption('#reviewEditionR7', edition);
        await page.waitForFunction(expected => document.documentElement.dataset.reviewEdition === expected && window.OuroborosFrameLightR9?.ready, edition);
        await settled();
      }
      await page.evaluate(() => window.OuroborosFrameLightR9.pause());
      const phaseStates = [];
      for (const frame of [0, 210, 420, 630, 840]) {
        await page.evaluate(frame => window.OuroborosFrameLightR9.seek(frame * 1000 / 30), frame);
        const value = await snapshot(); assertState(value); phaseStates.push(value.overlays[0].alphas);
        if (frame === 210) {
          const raster = await rasterCheck(value);
          assert.equal(raster.interiorPixels, 0);
          assert(raster.litPerimeterPixels > 0);
          await page.locator('#screen').screenshot({ path: path.join(outputDir, edition + '-frame-light.png') });
          report.checks.push({ edition, raster, baseFilter: value.overlays[0].filter });
        }
      }
      assert.notDeepEqual(phaseStates[0], phaseStates[1]);
      assert.notDeepEqual(phaseStates[1], phaseStates[2]);
      assert.notDeepEqual(phaseStates[2], phaseStates[3]);
      assert.deepEqual(phaseStates[0], phaseStates[4]);
      // Seek the brightest canonical glint phase and verify its short texture
      // pulse has the same alpha as the native table.
      let glintFrame = 0, maximumGlint = 0;
      for (let frame = 0; frame < spec.frameCount; frame++) for (let i = spec.patches.length; i < spec.stride; i++) {
        const alpha = table[frame * spec.stride + i];
        if (alpha > maximumGlint) { maximumGlint = alpha; glintFrame = frame; }
      }
      assert(maximumGlint > 0);
      await page.evaluate(frame => window.OuroborosFrameLightR9.seek(frame * 1000 / 30), glintFrame);
      assertState(await snapshot());
      await page.evaluate(() => { window.OuroborosFrameLightR9.seek(0); window.OuroborosFrameLightR9.play(); });
      const before = await page.evaluate(() => window.OuroborosFrameLightR9.frameIndex);
      await page.waitForFunction(before => window.OuroborosFrameLightR9.frameIndex !== before, before);
      await page.evaluate(() => window.OuroborosFrameLightR9.pause());
      const paused = await page.evaluate(() => window.OuroborosFrameLightR9.frameIndex);
      await page.waitForTimeout(150);
      assert.equal(await page.evaluate(() => window.OuroborosFrameLightR9.frameIndex), paused);
      await page.evaluate(() => { window.OuroborosFrameLightR9.play(); showScene('main'); }); await settled(); assertState(await snapshot());
      await page.evaluate(() => showScene('inventory')); await settled();
      assert.equal(await page.evaluate(() => window.OuroborosFrameLightR9.running), false);
      const offscreen = await page.evaluate(() => window.OuroborosFrameLightR9.elapsedMs);
      await page.waitForTimeout(150);
      assert.equal(await page.evaluate(() => window.OuroborosFrameLightR9.elapsedMs), offscreen);
      await page.selectOption('#promptMode', 'gamepad'); await page.keyboard.press('Shift');
      assert.equal(await page.inputValue('#promptMode'), 'gamepad');
      assert.deepEqual(await page.locator('#inventoryPromptReviewR7 .review-symbol-r7').allTextContents(), ['X', 'Y', '▣', 'A', 'LS', 'B']);
      await page.evaluate(() => showScene('loading')); await settled();
      assert.equal(await page.evaluate(() => window.OuroborosFrameLightR9.running), true);
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
      assert.equal(await page.evaluate(() => window.OuroborosFrameLightR9.running), false);
      const hidden = await page.evaluate(() => window.OuroborosFrameLightR9.elapsedMs);
      await page.waitForTimeout(150);
      assert.equal(await page.evaluate(() => window.OuroborosFrameLightR9.elapsedMs), hidden);
      await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
      assert.equal(await page.evaluate(() => window.OuroborosFrameLightR9.running), true);
      assertState(await snapshot());
      report.checks.push({ edition, exactNativeTable: true, distinctPhases: true, seamlessWrap: true, glintPeakU8: maximumGlint, noDuplicateOverlays: true, foregroundGeometryRetained: true, manualPromptsRetained: true, pauseAndHiddenLifecycle: true });
    }
    assert.deepEqual(errors, []); report.pageErrors = errors;
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(outputDir, 'preview-frame-light-r9.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('PASS: all three editions share exact native light/glint alpha states; distinct phases and seamless wrap, empty centre, original-texture hue, unchanged foreground/controls, switching without duplicates, paused/offscreen/hidden lifecycle, no page errors.');
})().catch(error => { console.error(error); process.exitCode = 1; });
