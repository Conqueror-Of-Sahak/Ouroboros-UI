/* Local preview smoke test. This does not test the Skyrim DLL or game engine.
   OUROBOROS_BROWSER may select an installed Chromium executable.
   OUROBOROS_QA_FOCUS=frames, tabs or inventory runs the corresponding visual scenarios.
   OUROBOROS_CAPTURE_DIR and OUROBOROS_QA_REPORT optionally retain QA evidence. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const reports = [];
const captureDir = process.env.OUROBOROS_CAPTURE_DIR;
const cases = process.env.OUROBOROS_QA_FOCUS === 'inventory' ? [
  { theme: 'Silver', width: 2560, height: 1440, controls: true },
  { theme: 'Crimson', width: 2560, height: 1440 },
  { theme: 'Silver', width: 1139, height: 663, artChoices: true, referencePages: true }
] : process.env.OUROBOROS_QA_FOCUS === 'tabs' ? [
  { theme: 'Silver', width: 1139, height: 663, initialGridFrame: 'nordic', referencePages: true },
  { theme: 'Crimson', width: 1139, height: 663, initialGridFrame: 'nordic', referencePages: true },
  { theme: 'Silver', width: 2560, height: 1440, initialGridFrame: 'nordic', referencePages: true },
  { theme: 'Crimson', width: 2560, height: 1440, initialGridFrame: 'nordic', referencePages: true }
] : process.env.OUROBOROS_QA_FOCUS === 'frames' ? [
  { theme: 'Silver', width: 1139, height: 663, artChoices: true },
  { theme: 'Silver', width: 1245, height: 710, initialGridFrame: 'nordic' },
  { theme: 'Silver', width: 2560, height: 1440, initialGridFrame: 'nordic' },
  { theme: 'Crimson', width: 2560, height: 1440, initialGridFrame: 'nordic' }
] : [
  { theme: 'Silver', width: 2560, height: 1440, controls: true },
  { theme: 'Crimson', width: 2560, height: 1440, controls: true },
  { theme: 'Silver', width: 1920, height: 1080 },
  { theme: 'Silver', width: 3440, height: 1440 },
  { theme: 'Silver', width: 1245, height: 710, artChoices: true },
  { theme: 'Silver', width: 1245, height: 710, fullscreen: false }
];

async function settle(page) {
  await page.waitForFunction(() =>
    !window.OuroborosMorph62?.state.active &&
    !document.getElementById('screen').hasAttribute('aria-busy') &&
    !document.querySelector('#unifiedNav44 [data-tab-ghost]'),
  undefined, { timeout: 15000 });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function waitForVisibleArtwork(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    await window.OuroborosStatsOverlay?.ready;
    await window.OuroborosBookCovers?.ready;
    const urls = new Set(), elements = [], viewport = document.getElementById('viewport');
    for (const element of [viewport, ...viewport.querySelectorAll('*')]) {
      const r = element.getBoundingClientRect(), style = getComputedStyle(element);
      if (!r.width || !r.height || style.display === 'none' || style.visibility === 'hidden') continue;
      if (element instanceof HTMLImageElement && element.currentSrc) elements.push(element);
      for (const pseudo of [null, '::before', '::after']) {
        const computed = pseudo ? getComputedStyle(element, pseudo) : style;
        for (const value of [computed.backgroundImage, computed.borderImageSource, computed.maskImage]) {
          for (const match of value.matchAll(/url\(["']?(.*?)["']?\)/g)) urls.add(match[1]);
        }
      }
    }
    await Promise.all(elements.map(image => image.decode()));
    await Promise.all([...urls].map(async url => { const image = new Image(); image.src = url; await image.decode(); }));
    return { visibleImages: elements.length, cssImages: urls.size };
  });
}

async function press(page, index) {
  await page.evaluate(i => { testPad.buttons[i] = { pressed: true, value: 1 }; }, index);
  await page.waitForTimeout(85);
  await page.evaluate(i => { testPad.buttons[i] = { pressed: false, value: 0 }; }, index);
  await page.waitForTimeout(50);
  await settle(page);
}

async function geometry(page) {
  return page.evaluate(async () => {
    const rect = e => {
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom };
    };
    const box = selector => rect(document.querySelector(selector));
    const nav = document.getElementById('unifiedNav44');
    const backdropCanvas = nav.querySelector('.book-cover-canvas'), backdrop = getComputedStyle(backdropCanvas);
    const material = element => {
      const style = getComputedStyle(element);
      return { id: element.id || element.className, color: style.backgroundColor, image: style.backgroundImage,
        filter: style.filter, opacity: style.opacity };
    };
    const footer = document.getElementById('referenceControls34'), footerCanvas = footer.querySelector('.book-cover-canvas'), footerBackdrop = getComputedStyle(footerCanvas);
    const texture = await OuroborosBookCovers.load(undefined,'upper'), bookAsset = OuroborosBookCovers.definition(undefined,'upper').asset.asset;
    return {
      viewport: box('#viewport'), canvas: box('#invCanvas'),
      header: box('#unifiedNav44'), frame: box('#forgedHousing'),
      housing: box('#forgedHousing'), roster: box('.party43-tabs'),
      board: box('#board'), innerGrid: box('#boardInner'), stats: box('#characterIdentity'),
      special: box('#sideStorage65'), equipment: box('#equipment'),
      columns: Number(document.getElementById('boardInner').dataset.columns),
      rows: Number(document.getElementById('boardInner').dataset.rows),
      gridFrameNodes: document.querySelectorAll('[data-forged-rim="grid.frame"]').length,
      enclosingPanelRims: [...document.querySelectorAll('.forged-alt-rim')].filter(e =>
        !e.hidden && getComputedStyle(e).display !== 'none' &&
        e.getBoundingClientRect().width / (document.getElementById('invCanvas').getBoundingClientRect().width / 1536) > 700).length,
      navImages: nav.querySelectorAll('img').length,
      navGhosts: nav.querySelectorAll('[data-tab-ghost]').length,
      navOpacity: getComputedStyle(nav).opacity, navFilter: getComputedStyle(nav).filter,
      backdropOpacity: backdrop.opacity, backdropFit: backdropCanvas.dataset.fit,
      backdropImage: bookAsset, backdropFilter: backdrop.filter, backdropBrightness: Number(backdropCanvas.dataset.brightness),
      backdropImageSize: [texture.naturalWidth, texture.naturalHeight],
      backdropMask: backdrop.maskImage, backdropComposite: backdrop.maskComposite,
      navMask: getComputedStyle(nav).maskImage,
      labelOpacity: getComputedStyle(nav.querySelector('.menu-title45')).opacity,
      labelFilter: getComputedStyle(nav.querySelector('.menu-title45')).filter,
      labelMask: getComputedStyle(nav.querySelector('.menu-title45')).maskImage,
      label: box('#unifiedNav44 .menu-title45'),
      inventoryMaterial: {
        board: material(document.getElementById('board')),
        grids: [...document.querySelectorAll('#boardInner,#sideStorage65 .side-cells65')].map(material),
        commonItemFaces: [...new Set([...document.querySelectorAll('#backpack :is(#boardInner,.side-cells65)>.bag-item[data-rarity=Common]')].map(element => getComputedStyle(element).backgroundColor))],
        foregrounds: [...document.querySelectorAll('#invCanvas,#forgedHousing,#characterIdentity,.party43-tabs,#equipment')].map(material),
        footer: { ...material(footer), rect: rect(footer), isolation: getComputedStyle(footer).isolation,
          backdropImage: OuroborosBookCovers.definition(undefined,'footer').asset.asset, backdropSize: footerCanvas.dataset.fit,
          backdropFilter: footerBackdrop.filter, backdropBrightness: Number(footerCanvas.dataset.brightness), backdropOpacity: footerBackdrop.opacity,
          backdropMask: footerBackdrop.maskImage, backdropContent: footerCanvas.tagName,
          backdropZ: footerBackdrop.zIndex }
      },
      names: [...document.querySelectorAll('.party43-tab')].map(e => {
        const name = e.querySelector('.name'), photo = e.querySelector('.photo');
        return { actor: e.dataset.actor, rect: rect(e), photo: rect(photo), name: rect(name),
          text: name.textContent, textWidth: name.scrollWidth, available: name.clientWidth,
          overflow: getComputedStyle(name).textOverflow, photoFit: getComputedStyle(photo).backgroundSize };
      }),
      canvases: [...document.querySelectorAll('#forgedHousing>canvas')].map(e => {
        const r = rect(e);
        return { id: e.id || 'housing', pixels: [e.width, e.height], rect: r,
          aspectError: Math.abs((e.width / e.height) / (r.w / r.h) - 1) };
      })
    };
  });
}

function checkGeometry(g, label) {
  assert.equal(g.gridFrameNodes, 0, label + ': the retired grid frame must not create an overlay');
  assert.equal(g.enclosingPanelRims, 0, label + ': no extra frame may enclose the inventory panel');
  assert.equal(g.navImages, 0, label + ': upper navigation must not contain icon images');
  assert.equal(g.navGhosts, 0, label + ': transitions must clean up their text ghosts');
  assert.match(g.backdropImage, /\/book-covers\/[a-z-]+\.png$/, label + ': upper tabs must load the selected original cover');
  assert(g.backdropImageSize.every(value => value > 0), label + ': backdrop artwork must decode');
  assert.equal(g.backdropFilter, 'none');
  assert.equal(g.backdropBrightness, 1, label + ': apply the generated dark material at its natural exposure');
  assert.equal(g.backdropOpacity, '0.8', label + ': the background center must use 80% opacity');
  assert.equal((g.backdropMask.match(/linear-gradient\(/g) || []).length, 2, label + ': the backdrop needs horizontal and vertical edge fades');
  assert.match(g.backdropMask, /linear-gradient\(to right/);
  assert.match(g.backdropMask, /\), linear-gradient\((?:to bottom, )?rgba\(0, 0, 0, 0\)/);
  assert.equal((g.backdropMask.match(/rgba\(0, 0, 0, 0\)/g) || []).length, 4, label + ': each of the four edges must reach zero alpha');
  assert(g.backdropComposite.split(',').every(value => value.trim() === 'intersect'), label + ': the two edge fades must multiply');
  assert.equal(g.navOpacity, '1');
  assert.equal(g.labelOpacity, '1');
  assert.equal(g.navFilter, 'none'); assert.equal(g.labelFilter, 'none');
  assert.equal(g.navMask, 'none'); assert.equal(g.labelMask, 'none');
  assert.equal(g.backdropFit, 'single-material-sample', label + ': the complete authored upper binding must retain its proportions');
  const material = g.inventoryMaterial;
  assert.equal(material.board.color, 'rgba(0, 0, 0, 0)', label + ': the board must expose the common cover');
  assert.equal(material.board.image, 'none');
  assert.equal(material.grids.length, 3, label + ': main, quest and key grids must all retain their material checks');
  for (const grid of material.grids) {
    assert.equal(grid.color, 'rgba(0, 0, 0, 0)', label + ': grid backing must be transparent');
    assert.equal((grid.image.match(/linear-gradient\(/g) || []).length, 2, label + ': physical grid lines must remain visible');
    assert(!grid.image.includes('url('), label + ': no old black texture may obscure the common cover');
    assert.equal(grid.filter, 'none', label + ': grid contents must not inherit material darkening');
    assert.equal(grid.opacity, '1');
  }
  assert.deepEqual(material.commonItemFaces, ['rgba(0, 0, 0, 0)'], label + ': common item faces must expose the selected cover');
  for (const foreground of material.foregrounds) {
    assert.equal(foreground.filter, 'none', label + ': material exposure must not darken ' + foreground.id);
    assert.equal(foreground.opacity, '1', label + ': foreground opacity must remain intact');
  }
  const footer = material.footer;
  assert.equal(footer.backdropImage, g.backdropImage, label + ': bottom controls must use the same selected cover as the upper tabs');
  assert.equal(footer.backdropSize, 'single-material-sample');
  assert.equal(footer.backdropFilter, 'none');
  assert.equal(footer.backdropBrightness, 1, label + ': bottom material keeps the generated dark pixels');
  assert.equal(footer.backdropOpacity, '1', label + ': the bottom band keeps full material alpha');
  assert.equal(footer.backdropMask, 'none', label + ': the footer must not inherit upper-tab edge masks');
  assert.equal(footer.backdropZ, '-2'); assert.equal(footer.isolation, 'isolate');
  assert.notEqual(footer.backdropContent, 'none', label + ': the footer material must actually create a layer');
  assert.equal(footer.filter, 'none'); assert.equal(footer.opacity, '1');
  assert(footer.rect.w > 0 && footer.rect.h > 0, label + ': bottom controls must remain visible');
  assert(g.label.y - g.header.y < g.header.h / 3, label + ': labels must occupy the former icon band');
  assert(g.header.bottom < g.frame.y, label + ': header must clear the raised top rail');
  assert(g.roster.y >= g.frame.y && g.roster.bottom < g.board.y, label + ': portraits must fit above the board');
  assert(g.frame.x >= g.viewport.x - 1 && g.frame.right <= g.viewport.right + 1);
  assert(g.frame.y >= g.viewport.y && g.frame.bottom <= g.viewport.bottom);
  assert.equal(g.columns, 17); assert.equal(g.rows, 15);
  assert(g.special.right < g.equipment.x, label + ': the existing special tray must still clear equipment');
  const scale = g.canvas.w / 1536;
  assert(Math.abs((g.frame.y - g.canvas.y) / scale + 40) < .1, label + ': only the top rail should rise');
  assert(Math.abs((g.frame.bottom - g.canvas.y) / scale - 825) < .1, label + ': the frame has the approved five-pixel lower gutter expansion');
  assert(Math.abs((g.board.y - g.canvas.y) / scale - 97) < .1, label + ': board vertical placement must remain fixed');
  assert(Math.abs((g.board.x - g.canvas.x) / scale + 7.9333333333) < .1, label + ': board shifts ten pixels into the approved larger gutter');
  assert(Math.abs((g.roster.x - g.canvas.x) / scale - 209) < .1, label + ': the entire party group shifts sixty pixels past the full upper corner ornament');
  assert(Math.abs((g.innerGrid.x - g.canvas.x) / scale + 6.9333333333) < .1, label + ': inner cells match the native grid after the existing one-pixel CSS border');
  assert(Math.abs((g.innerGrid.y - g.canvas.y) / scale - 98) < .1, label + ': inner cells preserve the native grid baseline');
  assert(Math.abs((g.stats.y - g.canvas.y) / scale - 253) < .1, label + ': stats placement must remain fixed');
  for (const n of g.names) {
    assert(Math.abs(n.rect.w / scale - 88.5) < .03, label + ': portrait width must match native geometry');
    assert(Math.abs(n.rect.h / scale - 115.5) < .03, label + ': portrait height must match native geometry');
    assert(n.rect.bottom < g.board.y, label + ': portrait hitbox must not cover the inventory');
    assert(n.photo.bottom < n.name.y + 1, label + ': portrait image must clear its name');
    assert(n.name.bottom <= n.rect.bottom + 1, label + ': name must remain inside its portrait');
    assert(n.textWidth <= n.available + 1, label + ': sample name must fit: ' + n.text);
    assert(n.photo.h / scale >= 80, label + ': photos must be substantially larger');
    assert(['cover','contain'].includes(n.photoFit), label + ': portrait artwork must keep its proportions');
  }
  for (const c of g.canvases) assert(c.aspectError < .002, label + ': frame canvas must not stretch its art');
}

// Compare against the selected fitted material to catch any legacy rail or black
// rectangle painted on top. Independent geometry/brightness tests cover the renderer.
async function sampleHousingFrame() {
  const canvas = document.querySelector('#forgedHousing>canvas');
  const c = canvas.getBoundingClientRect(), book = document.getElementById('invCanvas').getBoundingClientRect();
  const scale = book.width / 1536, context = canvas.getContext('2d');
  const source = await OuroborosBookCovers.load();
  const reference = document.createElement('canvas'); reference.width = canvas.width; reference.height = canvas.height;
  const expected = reference.getContext('2d');
  const coverWidth = 1642.9333333333333, coverHeight = 865, leftReach = 86.9333333333333;
  expected.setTransform(reference.width / coverWidth, 0, 0, reference.height / coverHeight, reference.width / coverWidth * leftReach, 0);
  OuroborosBookCovers.draw(expected, source, {x:-leftReach,y:0,w:coverWidth,h:coverHeight},{surface:'wide'});
  function sample([left, top, width, height]) {
    const x = Math.round((book.x + left * scale - c.x) / c.width * canvas.width);
    const y = Math.round((book.y + top * scale - c.y) / c.height * canvas.height);
    const w = Math.round(width * scale / c.width * canvas.width), h = Math.round(height * scale / c.height * canvas.height);
    const actual = context.getImageData(x, y, w, h).data, wanted = expected.getImageData(x, y, w, h).data;
    let mismatched = 0, transparent = 0, maximumError = 0, totalError = 0;
    const mean = [0, 0, 0];
    for (let i = 0; i < actual.length; i += 4) {
      let error = Math.abs(actual[i + 3] - wanted[i + 3]);
      for (let channel = 0; channel < 3; ++channel) {
        const difference = Math.abs(actual[i + channel] - wanted[i + channel]);
        error = Math.max(error, difference); totalError += difference; mean[channel] += actual[i + channel];
      }
      if (error > 2) ++mismatched;
      if (actual[i + 3] < 254) ++transparent;
      maximumError = Math.max(maximumError, error);
    }
    return { mismatched, transparent, maximumError, meanError: totalError / (w * h * 3),
      meanRGB: mean.map(value => value / (w * h)), pixels: w * h, sample: { x, y, w, h } };
  }
  const edges = Object.fromEntries(Object.entries({
    top: [100, -29, 500, 10], left: [-27, 120, 13, 500],
    right: [1015, 120, 13, 500], bottom: [100, 798, 500, 15]
  }).map(([name, box]) => [name, sample(box)]));
  const surfaces = Object.fromEntries(Object.entries({
    party: [110, -15, 500, 60], grid: [100, 440, 500, 300],
    stats: [807, 270, 200, 400], equipment: [1430, 150, 70, 550],
    archUpperLeft: [1140, 87, 30, 25], archUpperRight: [1374, 87, 32, 25],
    archLeftMargin: [1140, 250, 10, 400], archRightMargin: [1397, 250, 10, 400]
  }).map(([name, box]) => [name, sample(box)]));
  const aperture = [250, 450, 650].map(top => {
    const x = Math.round((book.x + 1272 * scale - c.x) / c.width * canvas.width);
    const y = Math.round((book.y + top * scale - c.y) / c.height * canvas.height);
    return { x, y, alpha: context.getImageData(x, y, 1, 1).data[3] };
  });
  const bitmap = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const digest = await crypto.subtle.digest('SHA-256', bitmap);
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return { edges, surfaces, aperture, hash, pixels: [canvas.width, canvas.height], finalPaintFilter: context.filter, finalPaintAlpha: context.globalAlpha };
}

function checkCleanHousing(raster, label) {
  for (const [edge, sample] of Object.entries(raster.edges)) {
    assert.equal(sample.mismatched, 0, label + ': the former ' + edge + ' inner rail must match the continuous selected cover');
    assert.equal(sample.transparent, 0, label + ': the main leather must remain fully opaque');
  }
  for (const [surface, sample] of Object.entries(raster.surfaces)) {
    assert.equal(sample.mismatched, 0, label + ': ' + surface + ' must contain the selected generated-dark material');
    assert.equal(sample.transparent, 0, label + ': material must not expose the world outside the arch');
  }
  for (const point of raster.aperture) assert.equal(point.alpha, 0, label + ': the arch must retain its clear world aperture');
  assert.equal(raster.finalPaintFilter, 'none', label + ': the arch must not inherit the leather exposure filter');
  assert.equal(raster.finalPaintAlpha, 1);
}

async function preparePage(page, fullscreen = true) {
  await page.waitForFunction(() => window.__previewDelivery?.ready, undefined, { timeout: 45000 });
  if (fullscreen) await page.locator('#fullscreen').click();
  else await page.locator('#viewer').scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
  await waitForVisibleArtwork(page);
  await page.waitForFunction(() => {
    const r = document.getElementById('board').getBoundingClientRect();
    const key = [r.x, r.y, r.width, r.height].map(value => value.toFixed(3)).join();
    window.__partyStableFrames = key === window.__partyLastBox ? (window.__partyStableFrames || 0) + 1 : 0;
    window.__partyLastBox = key;
    return window.__partyStableFrames > 16;
  });
  await page.mouse.move(1, 1);
  await page.bringToFront();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function checkSavedGridFrames(page, report, name) {
  const original = await page.evaluate(() => ({ grid: OuroborosInventoryArt50.get('grid.frame'), head: OuroborosInventoryArt50.get('equip.head'),
    defaultGrid: OuroborosInventoryArt50.rows.find(row => row.key === 'grid.frame').default }));
  const defaultRaster = await page.evaluate(sampleHousingFrame);
  checkCleanHousing(defaultRaster, name + ' default');
  report.savedGridFrames = { defaultRaster, styles: [] };
  await page.evaluate(() => OuroborosInventoryArt50.set('equip.head', 'nordic'));
  for (const style of ['original', 'nordic', original.defaultGrid]) {
    await page.evaluate(value => OuroborosInventoryArt50.set('grid.frame', value), style);
    await page.reload();
    await preparePage(page);
    const actual = await page.evaluate(() => {
      return { selected: OuroborosInventoryArt50.get('grid.frame'), saved: JSON.parse(localStorage.getItem('ouroboros.inventory.art.v2'))['grid.frame'],
        count: document.querySelectorAll('[data-forged-rim="grid.frame"]').length,
        headChoice: OuroborosInventoryArt50.get('equip.head'),
        headArtwork: document.querySelector('#equipment [data-kind="head"]').style.getPropertyValue('--socket-art') };
    });
    assert.equal(actual.selected, style); assert.equal(actual.saved, style);
    assert.equal(actual.count, 0, style + ': a saved choice must not recreate the removed enclosing frame');
    assert.equal(actual.headChoice, 'nordic'); assert(actual.headArtwork.includes('nordic'), 'independent equipment artwork must remain selected');
    actual.raster = await page.evaluate(sampleHousingFrame);
    checkCleanHousing(actual.raster, name + ' saved ' + style);
    assert.equal(actual.raster.hash, defaultRaster.hash, style + ': saved grid-frame choices must produce the identical clean housing bitmap');
    report.savedGridFrames.styles.push(actual);
    checkGeometry(await geometry(page), name + ' saved ' + style);
    if (captureDir) await page.screenshot({ path: path.join(captureDir, name + '-grid-' + style + '.png') });
  }
  await page.evaluate(choices => {
    OuroborosInventoryArt50.set('grid.frame', choices.grid);
    OuroborosInventoryArt50.set('equip.head', choices.head);
  }, original);
  await settle(page);
  report.savedGridFrames.restoredRaster = await page.evaluate(sampleHousingFrame);
  assert.equal(report.savedGridFrames.restoredRaster.hash, defaultRaster.hash, 'restoring artwork choices must leave the housing clean');
}

async function checkReferencePageBackgrounds(page, report) {
  report.referencePages = [];
  for (const [name, index] of [['Magic', 1], ['Journal', 4]]) {
    await page.locator('#unifiedNav44 .unified-tabs44 button').nth(index).click();
    await page.waitForFunction(value => OuroborosUnified44.activeIndex() === value, index);
    await settle(page);
    const actual = await page.evaluate(() => {
      const cover = getComputedStyle(document.getElementById('menuCover49'));
      const nav = document.getElementById('unifiedNav44'), backdropCanvas = nav.querySelector('.book-cover-canvas'), backdrop = getComputedStyle(backdropCanvas);
      const pageCanvas=document.querySelector('#menuCover49>.book-cover-canvas');
      return { pageBackground: cover.backgroundImage, pageOpacity: cover.opacity, pageFilter: cover.filter,
        pageVisibility: cover.visibility, pageCanvasTheme: pageCanvas.dataset.bookCover, pageBrightness: Number(pageCanvas.dataset.brightness), backdropImage: OuroborosBookCovers.definition(undefined,'upper').asset.asset,
        backdropFilter: backdrop.filter, backdropBrightness: Number(backdropCanvas.dataset.brightness), backdropOpacity: backdrop.opacity,
        labelOpacity: getComputedStyle(nav.querySelector('.menu-title45')).opacity };
    });
    assert.equal(actual.pageBackground, 'none', name + ': retired CSS artwork must be absent');
    assert.equal(actual.pageCanvasTheme, 'carved-walnut'); assert.equal(actual.pageBrightness, 1);
    assert.equal(actual.pageOpacity, '1'); assert.equal(actual.pageFilter, 'none'); assert.equal(actual.pageVisibility, 'visible');
    assert.equal(actual.backdropImage, report.geometry.backdropImage);
    assert.equal(actual.backdropFilter, 'none'); assert.equal(actual.backdropBrightness, 1); assert.equal(actual.backdropOpacity, '0.8');
    assert.equal(actual.labelOpacity, '1');
    report.referencePages.push({ name, ...actual });
  }
}

async function checkControls(page, report) {
  // Mouse targets preserve every destination after the icon nodes are removed.
  report.mouseRoutes = [];
  for (let i = 0; i < 7; ++i) {
    await page.locator('#unifiedNav44 .unified-tabs44 button').nth(i).click();
    await page.waitForFunction(index => OuroborosUnified44.activeIndex() === index, i);
    await settle(page);
    assert.equal(await page.locator('#unifiedNav44 img').count(), 0);
    assert.equal(await page.locator('#unifiedNav44 [data-tab-ghost]').count(), 0);
    report.mouseRoutes.push(await page.locator('#unifiedNav44 .menu-title45').innerText());
  }
  await page.locator('#unifiedNav44 .unified-tabs44 button').first().click();
  await settle(page);
  await page.evaluate(() => {
    const control = document.getElementById('promptMode');
    control.value = 'gamepad'; control.dispatchEvent(new Event('change', { bubbles: true }));
  });
  assert.equal(await page.evaluate(() => promptDevice), 'gamepad');

  // These are real mock Gamepad API edges, consumed by the production preview poller.
  const roster = await page.evaluate(() => OuroborosParty43.roster.map(m => ({ ...m })));
  report.partyForward = [];
  for (let i = 1; i <= roster.length; ++i) {
    await press(page, 7);
    const expected = roster[i % roster.length];
    await page.waitForFunction(id => OuroborosParty43.active().id === id, expected.id);
    const actual = await page.evaluate(() => {
      const selected = document.querySelector('.party43-tab[aria-selected=true]');
      return { id: OuroborosParty43.active().id, tab: selected?.dataset.actor,
        name: document.getElementById('characterIdentityName').textContent,
        health: document.getElementById('characterIdentityValue-health').textContent,
        level: document.getElementById('characterIdentityLevel').textContent };
    });
    assert.equal(actual.tab, expected.id);
    if (expected.id !== 'player') {
      assert.equal(actual.name.toLowerCase(), expected.name.toLowerCase());
      assert.equal(actual.health, String(expected.pools[0]));
      assert.equal(actual.level, 'Level ' + expected.level);
    }
    report.partyForward.push(actual);
  }
  await press(page, 6);
  assert.equal(await page.evaluate(() => OuroborosParty43.active().id), roster.at(-1).id, 'LT must wrap backward to the last companion');
  await press(page, 7);
  assert.equal(await page.evaluate(() => OuroborosParty43.active().id), 'player');

  await press(page, 5);
  assert.equal(await page.evaluate(() => OuroborosUnified44.activeIndex()), 1, 'RB must select Magic');
  await press(page, 4);
  assert.equal(await page.evaluate(() => OuroborosUnified44.activeIndex()), 0, 'LB must return to Inventory');
  report.shoulders = 'RB → Magic; LB → Inventory';

  const focus = () => page.evaluate(() => ({ ...OuroborosReference34.state.focus }));
  const setFocus = values => page.evaluate(v => Object.assign(OuroborosReference34.state.focus, v), values);
  report.dpadRoute = [];
  const step = async (button, expected) => {
    await press(page, button);
    const f = await focus(), at = f.equipment || f.board;
    assert.equal(at, expected, 'D-pad route from ' + report.dpadRoute.at(-1));
    report.dpadRoute.push(at);
  };
  await setFocus({ board: 'main', column: 16, row: 1, equipment: null, holding: null });
  await step(15, 'quest');
  await setFocus({ column: 5 }); await step(15, 'head');
  await step(15, 'necklace');
  for (const next of ['ammo', 'shieldL', 'weapon', 'ringR']) await step(13, next);
  await step(14, 'cape');
  for (const next of ['boots', 'gaunt', 'body', 'head']) await step(12, next);
  await setFocus({ board: 'quest', column: 0, row: 0, equipment: 'tray-quest' });
  await step(15, 'tray-keys'); await step(13, 'keys');
  await setFocus({ column: 0 }); await step(14, 'main');

  // A right-stick move while either secondary collection is focused must only rotate the actor.
  report.rotation = [];
  for (const board of ['quest', 'keys']) {
    await page.evaluate(name => {
      OuroborosSpecialTray.select(name);
      Object.assign(OuroborosReference34.state.focus, { board: name, column: 1, row: 1, equipment: null, holding: null });
    }, board);
    const before = await page.evaluate(() => ({ focus: { ...OuroborosReference34.state.focus }, yaw: OuroborosCharacter46.view.yaw,
      scroll: ['board','questViewport65','keysViewport65'].map(id => document.getElementById(id).scrollTop) }));
    await page.evaluate(() => { testPad.axes[2] = .8; testPad.axes[3] = .4; });
    await page.waitForTimeout(220);
    await page.evaluate(() => { testPad.axes[2] = testPad.axes[3] = 0; });
    const after = await page.evaluate(() => ({ focus: { ...OuroborosReference34.state.focus }, yaw: OuroborosCharacter46.view.yaw,
      flatPose: document.getElementById('character45').dataset.flatPose,
      scroll: ['board','questViewport65','keysViewport65'].map(id => document.getElementById(id).scrollTop) }));
    assert.notEqual(after.yaw, before.yaw, 'right stick must rotate the character');
    assert.equal(after.flatPose, 'false', 'live rotation restores the original three-dimensional transform');
    assert.deepEqual(after.focus, before.focus, 'right stick must not move grid focus');
    assert.deepEqual(after.scroll, before.scroll, 'right stick must not scroll either tray');
    report.rotation.push({ board, yawChange: after.yaw - before.yaw });
  }
  await page.evaluate(() => OuroborosCharacter46.reset());
  await page.waitForFunction(() => document.getElementById('character45').dataset.flatPose === 'true');
  const restPose = await page.evaluate(() => {
    const s = getComputedStyle(document.getElementById('character45'), '::before');
    return { transform: s.transform, shadow: s.filter, yaw: OuroborosCharacter46.view.yaw, pitch: OuroborosCharacter46.view.pitch };
  });
  assert.equal(restPose.yaw, 0); assert.equal(restPose.pitch, 0);
  assert(!restPose.transform.startsWith('matrix3d'), 'the resting figure avoids an unnecessary low-resolution 3D compositing pass');
  assert.match(restPose.shadow, /drop-shadow/, 'the approved character shadow is preserved');
  report.restPose = restPose;

  // Long names retain the full accessible label while the visual text stays within its card.
  const longName = await page.evaluate(() => {
    const member = OuroborosParty43.roster.find(m => m.id === 'inigo'), original = member.name;
    member.name = 'Inigo the Very Long Named Companion'; OuroborosParty43.select(member.id);
    const tab = document.querySelector('.party43-tab[data-actor=inigo]'), name = tab.querySelector('.name');
    const result = { overflow: getComputedStyle(name).textOverflow, scroll: name.scrollWidth, width: name.clientWidth, accessible: tab.getAttribute('aria-label') };
    member.name = original; OuroborosParty43.select('player'); return result;
  });
  assert.equal(longName.overflow, 'ellipsis'); assert(longName.scroll > longName.width);
  assert.match(longName.accessible, /Inigo the Very Long Named Companion/);
  report.longName = longName;
  await settle(page);
}

(async () => {
  const browser = await chromium.launch({
    ...(process.env.OUROBOROS_BROWSER ? { executablePath: process.env.OUROBOROS_BROWSER } : {}),
    // The serverless SwiftShader flag bundle can create false rectangular holes
    // in composited layers. Software rasterization provides stable local QA.
    args: ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files', '--disable-dev-shm-usage']
  });
  try {
    for (const scenario of cases) {
      const page = await browser.newPage({ viewport: { width: scenario.width, height: scenario.height }, offline: true, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', e => errors.push(String(e)));
      page.on('requestfailed', r => { if (!r.failure()?.errorText?.includes('ABORTED')) errors.push(r.url() + ': ' + r.failure()?.errorText); });
      await page.addInitScript(() => {
        window.testPad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0,0,0,0], connected: true, index: 0, id: 'QA controller', mapping: 'standard' };
        navigator.getGamepads = () => [testPad];
      });
      if (scenario.initialGridFrame) await page.addInitScript(style => {
        const key = 'ouroboros.inventory.art.v2';
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ 'grid.frame': style }));
      }, scenario.initialGridFrame);
      const name = scenario.theme + '-' + scenario.width + 'x' + scenario.height + (scenario.fullscreen === false ? '-windowed' : '') +
        (scenario.initialGridFrame ? '-grid-' + scenario.initialGridFrame : '');
      await page.goto('file://' + path.join(root, 'PC-Preview', 'Ouroboros_' + scenario.theme + '_Fix62_PC_Preview.html') + '?scene=inventory');
      await preparePage(page, scenario.fullscreen !== false);
      const report = { scenario, geometry: await geometry(page), housingRaster: await page.evaluate(sampleHousingFrame) };
      checkGeometry(report.geometry, name);
      checkCleanHousing(report.housingRaster, name);
      if (scenario.initialGridFrame) {
        report.savedGridChoice = await page.evaluate(() => OuroborosInventoryArt50.get('grid.frame'));
        assert.equal(report.savedGridChoice, scenario.initialGridFrame);
      }
      if (captureDir) {
        fs.mkdirSync(captureDir, { recursive: true });
        await page.screenshot({ path: path.join(captureDir, name + '.png') });
      }
      if (scenario.controls) await checkControls(page, report);
      if (scenario.artChoices) await checkSavedGridFrames(page, report, name);
      if (scenario.referencePages) await checkReferencePageBackgrounds(page, report);
      assert.deepEqual(errors, [], name + ': preview must load without script or resource failures');
      report.errors = errors; report.passed = true; reports.push(report);
      console.log('PASS ' + name + (scenario.controls ? ' layout, navigation and gamepad controls' : scenario.artChoices ? ' layout and persisted frame choices' : scenario.referencePages ? ' shared silver frames and generated dark materials' : ' layout'));
      await page.close();
    }
  } finally {
    await browser.close();
    if (process.env.OUROBOROS_QA_REPORT) fs.writeFileSync(process.env.OUROBOROS_QA_REPORT, JSON.stringify({ scope: 'Offline browser preview; not native Skyrim validation', reports }, null, 2));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
