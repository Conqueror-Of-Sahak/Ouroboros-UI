/* Check the composed inventory, including the layers behind the PNG. */
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { PNG } = require('pngjs');

function sample(image, x, y) {
  const offset = (Math.floor(y * image.height) * image.width + Math.floor(x * image.width)) * 4;
  return Array.from(image.data.subarray(offset, offset + 3));
}

function colorDifference(a, b) {
  return Math.max(...a.map((channel, index) => Math.abs(channel - b[index])));
}

async function checkEdition(browser, edition) {
  const page = await browser.newPage({ viewport: { width: 1500, height: 980 } });
  try {
    const file = path.resolve(__dirname, '../PC-Preview', 'Ouroboros_' + edition + '_Fix62_PC_Preview.html');
    await page.goto(pathToFileURL(file).href + '?scene=inventory');
    await page.waitForFunction(() => window.OuroborosForged?.state.entries === 36 && !document.getElementById('menuWindow48').hidden);
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (const [id, pseudo] of [['forgedHousing', null], ['character45', '::before'], ['screen', null]]) {
        const bg = getComputedStyle(document.getElementById(id), pseudo).backgroundImage;
        const img = new Image();
        img.src = bg.match(/url\("([^"]+)"\)/)[1];
        await img.decode();
      }
    });

    const arch = page.locator('#characterPanel46');
    const screen = page.locator('#screen');
    const actor = page.locator('#character45');
    const readArch = async () => PNG.sync.read(await arch.screenshot());
    await actor.evaluate(n => n.style.setProperty('visibility', 'hidden', 'important'));
    const backgrounds = [[48, 202, 233], [214, 76, 53]];
    const frames = [];
    for (const color of backgrounds) {
      await screen.evaluate((n, rgb) => n.style.setProperty('background', 'rgb(' + rgb.join(',') + ')', 'important'), color);
      const frame = await readArch();
      for (const [x, y] of [[0.5, 0.15], [0.32, 0.46], [0.68, 0.76]]) {
        assert(colorDifference(sample(frame, x, y), color) <= 3, edition + ' has a backing inside the arch');
      }
      frames.push(frame);
    }
    for (const [x, y] of [[0.50, 0.055], [0.19, 0.45], [0.81, 0.56], [0.50, 0.93], [0.05, 0.40]]) {
      assert(colorDifference(sample(frames[0], x, y), sample(frames[1], x, y)) <= 4, edition + ' frame or surrounding leather leaks');
    }

    await actor.evaluate(n => n.style.removeProperty('visibility'));
    const dressed = await readArch();
    assert(colorDifference(sample(dressed, 0.5, 0.47), backgrounds[1]) > 30, edition + ' actor missing from the opening');
    await screen.evaluate(n => n.style.removeProperty('background'));
    for (const index of [1, 4, 0]) {
      await page.evaluate(i => window.OuroborosUnified44.select(i), index);
      await page.waitForFunction(i => window.OuroborosUnified44.activeIndex() === i, index);
      const cover = await page.locator('#menuCover49').evaluate(n => getComputedStyle(n).visibility);
      assert.equal(cover, index === 0 ? 'hidden' : 'visible', edition + ' cover on tab ' + index);
    }
    console.log(edition + ' arch, actor and shared-window backgrounds passed');
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });
  try {
    for (const edition of ['Ultra_Silver', 'Silver', 'Crimson']) await checkEdition(browser, edition);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
