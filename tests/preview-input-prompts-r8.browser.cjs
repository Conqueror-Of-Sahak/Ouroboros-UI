const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const [previewDir, executablePath, outputDir] = process.argv.slice(2);
if (!previewDir || !executablePath || !outputDir) throw new Error('Usage: node preview-input-prompts-r8.browser.cjs PREVIEW_DIR CHROME OUTPUT_DIR');

(async () => {
  fs.mkdirSync(outputDir, { recursive: true });
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const report = { revision: 'Fix62 R8', nativeGameExecuted: false, checks: [] };
  try {
    for (const skin of ['Silver', 'Crimson']) {
      const page = await browser.newPage({ viewport: { width: 1920, height: 1200 } });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => {
        window.__promptTestPad = { index: 0, mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
        Object.defineProperty(navigator, 'getGamepads', { value: () => [window.__promptTestPad] });
      });
      const url = pathToFileURL(path.resolve(previewDir, 'Ouroboros_' + skin + '_Fix62_PC_Preview.html'));
      url.searchParams.set('scene', 'inventory');
      await page.goto(url.href, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => window.__previewDelivery?.ready);
      await page.evaluate(() => document.fonts.ready);
      const settled = () => page.waitForFunction(() => !window.OuroborosMorph62?.state?.active && !document.getElementById('screen').hasAttribute('aria-busy'));
      await settled();
      const footer = page.locator('#inventoryPromptReviewR7');
      const snapshot = () => footer.evaluate(el => ({
        device: el.dataset.promptDevice,
        keys: [...el.querySelectorAll('.review-symbol-r7')].map(n => n.textContent),
        labels: [...el.querySelectorAll('.review-copy-r7')].map(n => n.textContent),
        faces: [...el.children].map(n => n.dataset.face),
        colours: [...el.querySelectorAll('.review-symbol-r7')].map(n => getComputedStyle(n).color),
        accessible: [...el.children].map(n => n.getAttribute('aria-label')),
        secondaryLabels: el.querySelectorAll('small').length,
        oldLegendVisible: getComputedStyle(document.getElementById('inventoryPrompts')).display !== 'none'
      }));
      for (const device of ['gamepad', 'keyboard', 'gamepad']) {
        await page.selectOption('#promptMode', device);
        await page.waitForFunction(d => document.getElementById('inventoryPromptReviewR7').dataset.promptDevice === d, device);
        assert(await footer.isVisible());
        const value = await snapshot();
        assert.equal(value.device, device);
        assert.equal(value.secondaryLabels, 0);
        assert.equal(value.oldLegendVisible, false);
        assert.deepEqual(value.labels, ['Equip / unequip', 'Drop', 'Favourite', 'Pick up / place', 'Move cursor', 'Exit']);
        if (device === 'gamepad') {
          assert.deepEqual(value.keys, ['X', 'Y', '▣', 'A', 'LS', 'B']);
          assert.deepEqual([value.colours[0], value.colours[1], value.colours[3], value.colours[5]], ['rgb(86, 164, 244)', 'rgb(242, 202, 74)', 'rgb(100, 214, 102)', 'rgb(238, 80, 86)']);
          assert(value.accessible.every(s => !/RMB|LMB|Mouse|Tab|keyboard/.test(s)));
        } else {
          assert.deepEqual(value.keys, ['RMB', 'R', 'F', 'LMB', 'Mouse', 'Tab']);
          assert(value.faces.every(s => s === 'keyboard'));
          assert.equal(new Set(value.colours).size, 1);
          assert(value.accessible.every(s => !/View|Back|Left stick|gamepad/.test(s)));
        }
        // Real keyboard/mouse activity and a connected controller must never
        // override the manual preview selector in either direction.
        await page.locator('.brand').click();
        await page.keyboard.press('Shift');
        await page.mouse.move(30, 30);
        await page.evaluate(async () => {
          window.__promptTestPad.buttons[0] = { pressed: true, value: 1 };
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          window.__promptTestPad.buttons[0] = { pressed: false, value: 0 };
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        assert.equal(await page.inputValue('#promptMode'), device);
        assert.equal((await snapshot()).device, device);
        const geometry = await footer.evaluate(el => {
          const r = el.getBoundingClientRect(), s = document.getElementById('screen').getBoundingClientRect();
          const children = [...el.children].map(n => n.getBoundingClientRect());
          return { inside: r.left >= s.left && r.right <= s.right && r.bottom <= s.bottom + 1, noOverlap: children.every((n, i) => i === 0 || children[i - 1].right <= n.left + 1) };
        });
        assert.deepEqual(geometry, { inside: true, noOverlap: true });
        if (skin === 'Silver') await page.locator('#screen').screenshot({ path: path.join(outputDir, 'silver-inventory-' + device + '.png') });
        report.checks.push({ skin, device, oneDeviceOnly: true, coloursMatchDevice: true, manualModeSurvivesInput: true, geometry });
      }
      await page.evaluate(() => showScene('loading'));
      await settled();
      await page.evaluate(() => showScene('inventory'));
      await settled();
      assert.equal(await page.inputValue('#promptMode'), 'gamepad');
      assert.deepEqual((await snapshot()).keys, ['X', 'Y', '▣', 'A', 'LS', 'B']);
      await page.evaluate(() => { invTab = 'MAGIC'; renderInvTabs(); });
      await settled();
      await page.waitForFunction(() => document.getElementById('inventoryPromptReviewR7').hidden);
      assert.equal(await footer.isVisible(), false);
      await page.evaluate(() => { invTab = 'INVENTORY'; renderInvTabs(); });
      await settled();
      await page.waitForFunction(() => !document.getElementById('inventoryPromptReviewR7').hidden);
      assert(await footer.isVisible());
      assert.equal((await snapshot()).device, 'gamepad');
      await page.evaluate(() => window.OuroborosParty43.select('serana'));
      await page.waitForFunction(() => document.getElementById('inventoryPromptReviewR7').dataset.partyActor === 'serana');
      for (const device of ['gamepad', 'keyboard']) {
        await page.selectOption('#promptMode', device);
        assert.equal((await snapshot()).device, device);
        const follower = await footer.evaluate(el => Object.fromEntries([...el.children].map(n => [n.dataset.action, { unavailable: n.dataset.unavailable === 'true', label: n.querySelector('.review-copy-r7').textContent }])));
        for (const action of ['equip', 'drop', 'favourite']) assert.equal(follower[action].unavailable, true);
        assert.deepEqual(follower.pickup, { unavailable: false, label: 'Select follower' });
      }
      await page.evaluate(() => window.OuroborosParty43.select('player'));
      await page.waitForFunction(() => document.getElementById('inventoryPromptReviewR7').dataset.partyActor === 'player');
      assert.equal((await snapshot()).labels[3], 'Pick up / place');
      assert.deepEqual(errors, []);
      report.checks.push({ skin, selectorSurvivesSceneAndTabChanges: true, inventoryFooterAbsentOnMagic: true, followerReadOnlyPromptsPreserved: true, pageErrors: errors });
      await page.close();
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(outputDir, 'preview-input-prompts-r8.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('PASS: both skins render one manually selected prompt family; colours, device isolation, scene/tab persistence and footer fit verified.');
})().catch(e => { console.error(e); process.exitCode = 1; });
