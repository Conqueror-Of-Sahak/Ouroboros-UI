const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const [previewDir, executablePath, outputDir] = process.argv.slice(2);
if (!previewDir || !executablePath || !outputDir) throw new Error('Usage: node preview-loading-brightness-r9.browser.cjs PREVIEW_DIR CHROME OUTPUT_DIR');

(async () => {
  fs.mkdirSync(outputDir, { recursive: true });
  const ultraName = 'loading-main-ultra-silver-sunlight-r9.png';
  const ultraSha256 = crypto.createHash('sha256').update(fs.readFileSync(path.join(previewDir, 'review-art', ultraName))).digest('hex');
  assert.equal(ultraSha256, 'c5398e4136970f122e2d46ea033bd6347c86d4e34fa487cdd7ee07e8d74136cb');
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const report = { revision: 'Fix62 R7 Loading Brightness and Sunlight Hotfix', nativeGameExecuted: false, ultraAuthoredAsset: { file: ultraName, sha256: ultraSha256 }, checks: [] };
  const page = await browser.newPage({ viewport: { width: 1920, height: 1200 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const settled = async () => {
    await page.waitForFunction(() => window.__previewDelivery?.ready && !window.OuroborosMorph62?.state?.active && !document.getElementById('screen').hasAttribute('aria-busy'));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => {
      const image = document.querySelector('#scene-loading>.review-background-r7');
      return image?.complete && image.naturalWidth > 0;
    });
  };
  const snapshot = () => page.evaluate(async () => {
    const main = document.getElementById('scene-main');
    const source = main.classList.contains('review-has-background-r7') ? main.querySelector(':scope>.review-background-r7') : document.getElementById('mainArt');
    const loading = document.querySelector('#scene-loading>.review-background-r7');
    const mainURL = source.localName === 'img' ? source.src : source.querySelector('image').getAttribute('href');
    const loaded = new Image();
    await new Promise((resolve, reject) => { loaded.onload = resolve; loaded.onerror = () => reject(Error('Main background failed to load')); loaded.src = mainURL; });
    const chain = element => {
      const filters = [];
      for (let node = element; node; node = node.parentElement) filters.push(getComputedStyle(node).filter);
      return filters;
    };
    const model = document.querySelector('#scene-loading .load-object'), modelStyle = getComputedStyle(model);
    const backgroundStyle = getComputedStyle(loading);
    const caption = document.querySelector('#scene-loading .load-caption'), captionStyle = getComputedStyle(caption);
    return {
      edition: document.documentElement.dataset.reviewEdition,
      main: { filter: getComputedStyle(source).filter, filters: chain(source), url: mainURL, loaded: loaded.naturalWidth > 0, width: loaded.naturalWidth, height: loaded.naturalHeight },
      loading: { filter: backgroundStyle.filter, url: loading.src, loaded: loading.complete && loading.naturalWidth > 0, width: loading.naturalWidth, height: loading.naturalHeight, opacity: backgroundStyle.opacity, fit: backgroundStyle.objectFit, transform: backgroundStyle.transform, blend: backgroundStyle.mixBlendMode, zIndex: backgroundStyle.zIndex },
      model: { filters: chain(model), opacity: modelStyle.opacity, left: modelStyle.left, top: modelStyle.top, width: modelStyle.width, height: modelStyle.height, zIndex: modelStyle.zIndex },
      caption: { filters: chain(caption), left: captionStyle.left, top: captionStyle.top, width: captionStyle.width, height: captionStyle.height },
      levelFilters: chain(document.querySelector('#scene-loading .level-banner')),
      locationFilters: chain(document.querySelector('#scene-loading .location-banner'))
    };
  });
  const assertPresentation = value => {
    const expected = value.edition === 'ultraSilver' ? 'none' : 'brightness(0.62)';
    assert.equal(value.main.filter, expected);
    assert.equal(value.loading.filter, value.main.filter);
    assert.equal(value.main.loaded, true);
    assert.equal(value.loading.loaded, true);
    assert.deepEqual([value.loading.width, value.loading.height], [1672, 941]);
    assert.equal(value.loading.opacity, '1');
    assert.equal(value.loading.fit, 'contain');
    assert.equal(value.loading.transform, 'none');
    assert.equal(value.loading.blend, 'normal');
    assert(value.model.filters.every(filter => filter === 'none'), 'Model or its ancestor gained a filter');
    assert(value.caption.filters.every(filter => filter === 'none'), 'Caption or its ancestor gained a filter');
    assert(value.levelFilters.every(filter => filter === 'none'));
    assert(value.locationFilters.every(filter => filter === 'none'));
    assert.equal(value.model.opacity, '1');
    assert.deepEqual([value.model.left, value.model.top, value.model.width, value.model.height], ['575px', '257.5px', '130px', '175px']);
    assert.deepEqual([value.caption.left, value.caption.top, value.caption.width, value.caption.height], ['820px', '276px', '400px', '143px']);
    assert(Number(value.model.zIndex) > Number(value.loading.zIndex));
    if (value.edition === 'ultraSilver') {
      assert.equal(value.loading.url, value.main.url);
      assert.equal(path.basename(new URL(value.loading.url).pathname), ultraName);
      assert(value.main.filters.every(filter => filter === 'none'));
    }
  };
  try {
    const url = pathToFileURL(path.resolve(previewDir, 'Ouroboros_Silver_Fix62_PC_Preview.html'));
    url.searchParams.set('scene', 'loading');
    await page.goto(url.href, { waitUntil: 'networkidle' });
    await settled();
    // Use the real selector for in-page Ultra entry and navigation back to
    // Silver/Crimson, so ordering and stale main-layer state are covered.
    for (const edition of ['silver', 'ultraSilver', 'silver', 'crimson', 'ultraSilver']) {
      if (await page.inputValue('#reviewEditionR7') !== edition) {
        await page.selectOption('#reviewEditionR7', edition);
        await page.waitForFunction(value => document.documentElement.dataset.reviewEdition === value && window.__previewDelivery?.ready, edition);
        await settled();
      }
      const loading = await snapshot();
      assertPresentation(loading);
      await page.locator('#screen').screenshot({ path: path.join(outputDir, edition + '-loading.png') });
      await page.evaluate(() => showScene('main'));
      await settled();
      const main = await snapshot();
      assertPresentation(main);
      assert.equal(main.loading.filter, loading.loading.filter);
      await page.locator('#screen').screenshot({ path: path.join(outputDir, edition + '-main.png') });
      await page.evaluate(() => showScene('inventory'));
      await settled();
      await page.selectOption('#promptMode', 'gamepad');
      await page.keyboard.press('Shift');
      await page.mouse.move(30, 30);
      assert.equal(await page.inputValue('#promptMode'), 'gamepad');
      assert.deepEqual(await page.locator('#inventoryPromptReviewR7 .review-symbol-r7').allTextContents(), ['X', 'Y', '▣', 'A', 'LS', 'B']);
      assert.equal(await page.locator('#inventoryPromptReviewR7 small').count(), 0);
      await page.selectOption('#promptMode', 'keyboard');
      assert.deepEqual(await page.locator('#inventoryPromptReviewR7 .review-symbol-r7').allTextContents(), ['RMB', 'R', 'F', 'LMB', 'Mouse', 'Tab']);
      await page.evaluate(() => showScene('loading'));
      await settled();
      assertPresentation(await snapshot());
      report.checks.push({ edition, mainFilter: main.main.filter, loadingFilter: loading.loading.filter, backgroundsLoaded: true, backgroundOnly: true, modelAndCaptionGeometryRetained: true, sceneSwitching: true, manualPromptSelectionRetained: true });
    }
    // Direct edition application must clear an old Ultra main override too.
    await page.evaluate(() => window.OuroborosReviewR7.applyEdition('silver'));
    await settled();
    assertPresentation(await snapshot());
    // Verify the loading setting is actually taken from the main layer, rather
    // than a second hard-coded copy which could drift again in a later update.
    await page.evaluate(() => {
      const style = document.createElement('style');
      style.id = 'brightness-source-check';
      style.textContent = '#mainArt{filter:brightness(.55)!important}';
      document.head.append(style);
      window.OuroborosReviewR7.setBackground(document.querySelector('#scene-loading>.review-background-r7').src);
    });
    const inherited = await snapshot();
    assert.equal(inherited.main.filter, 'brightness(0.55)');
    assert.equal(inherited.loading.filter, inherited.main.filter);
    assert(inherited.model.filters.every(filter => filter === 'none'));
    assert(inherited.caption.filters.every(filter => filter === 'none'));
    await page.evaluate(() => {
      document.getElementById('brightness-source-check').remove();
      window.OuroborosReviewR7.setBackground(document.querySelector('#scene-loading>.review-background-r7').src);
    });
    await settled();
    assertPresentation(await snapshot());
    // Ultra's new sunlight lighting is authored into its original generated
    // image. Changes to the standard presentation must not darken it again.
    await page.evaluate(() => window.OuroborosReviewR7.applyEdition('ultraSilver'));
    await settled();
    assertPresentation(await snapshot());
    await page.evaluate(() => {
      const style = document.createElement('style');
      style.id = 'ultra-brightness-source-check';
      style.textContent = '#mainArt{filter:brightness(.55)!important}';
      document.head.append(style);
      window.OuroborosReviewR7.applyEdition('ultraSilver');
    });
    const ultraInherited = await snapshot();
    assert.equal(ultraInherited.main.filter, 'none');
    assert.equal(ultraInherited.loading.filter, ultraInherited.main.filter);
    assert(ultraInherited.model.filters.every(filter => filter === 'none'));
    assert(ultraInherited.caption.filters.every(filter => filter === 'none'));
    await page.evaluate(() => {
      document.getElementById('ultra-brightness-source-check').remove();
      window.OuroborosReviewR7.applyEdition('ultraSilver');
    });
    await settled();
    assertPresentation(await snapshot());
    report.mainLayerIsSourceOfPresentation = true;
    report.directUltraToSilverRestoresMainLayer = true;
    report.ultraAuthoredLightingPreserved = true;
    assert.deepEqual(errors, []);
    report.pageErrors = errors;
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(outputDir, 'preview-loading-brightness-r9.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('PASS: standard loading inherits the dark main presentation; Ultra main/loading share the untouched authored sunlight image at identity. Asset hash, model/text geometry and filtering, edition/scene switches and manual prompt selection pass, no page errors.');
})().catch(error => { console.error(error); process.exitCode = 1; });
