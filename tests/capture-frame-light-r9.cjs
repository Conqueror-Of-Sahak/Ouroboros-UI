/* Record the real HTML preview's rendered frames, without editing its artwork. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const [previewDir, executablePath, outputFile, qaDir] = process.argv.slice(2);
if (!previewDir || !executablePath || !outputFile || !qaDir) throw Error('Usage: node capture-frame-light-r9.cjs PREVIEW_DIR CHROME OUTPUT_MP4 QA_DIR');

(async () => {
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.mkdirSync(qaDir, { recursive: true });
  const fps = 30, seconds = 8, frameCount = fps * seconds;
  const encoder = spawn('/usr/bin/ffmpeg', ['-y', '-hide_banner', '-loglevel', 'warning', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outputFile], { stdio: ['pipe', 'ignore', 'pipe'] });
  let encoderErrors = '';
  encoder.stderr.on('data', data => { encoderErrors += data.toString(); });
  const encoderDone = new Promise((resolve, reject) => {
    encoder.on('error', reject);
    encoder.on('close', code => code === 0 ? resolve() : reject(Error('Video encoder failed: ' + encoderErrors)));
  });
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const report = { format: 'Actual HTML preview screen recording', nativeGameExecuted: false, width: 1280, height: 720, fps, secondsPerEdition: seconds, editions: [] };
  try {
    for (const edition of ['silver', 'crimson', 'ultraSilver']) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const url = pathToFileURL(path.resolve(previewDir, 'Ouroboros_' + (edition === 'crimson' ? 'Crimson' : 'Silver') + '_Fix62_PC_Preview.html'));
      url.searchParams.set('edition', edition); url.searchParams.set('scene', 'loading');
      await page.goto(url.href, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => window.OuroborosFrameLightR9?.ready && window.__previewDelivery?.ready && !window.OuroborosMorph62?.state?.active && !document.getElementById('screen').hasAttribute('aria-busy'));
      await page.evaluate(() => document.fonts.ready);
      await page.click('#fullscreen');
      await page.waitForFunction(() => !!document.fullscreenElement && document.getElementById('screen').getBoundingClientRect().width === 1280);
      const bounds = await page.locator('#screen').boundingBox();
      assert(bounds && Math.abs(bounds.x) < 1 && Math.abs(bounds.y) < 1 && bounds.width === 1280 && bounds.height === 720);
      await page.evaluate(() => { window.OuroborosFrameLightR9.pause(); window.OuroborosFrameLightR9.seek(0); });
      await page.locator('#screen').screenshot({ path: path.join(qaDir, edition + '-recording-start.png') });
      const session = await page.context().newCDPSession(page), frames = [];
      let initialTimestamp = null, previous = null, received = 0, resolveFirst;
      const firstFrame = new Promise(resolve => { resolveFirst = resolve; });
      session.on('Page.screencastFrame', event => {
        const buffer = Buffer.from(event.data, 'base64'), timestamp = event.metadata.timestamp;
        if (initialTimestamp === null) { initialTimestamp = timestamp; resolveFirst(); }
        const index = Math.min(frameCount - 1, Math.max(0, Math.floor((timestamp - initialTimestamp) * fps)));
        while (frames.length < index) frames.push(previous || buffer);
        if (frames.length === index) frames.push(buffer); else frames[index] = buffer;
        previous = buffer; received++;
        session.send('Page.screencastFrameAck', { sessionId: event.sessionId }).catch(() => {});
      });
      await session.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });
      await Promise.race([firstFrame, new Promise((_, reject) => setTimeout(() => reject(Error('No browser recording frame received')), 10000))]);
      await page.evaluate(() => window.OuroborosFrameLightR9.play());
      await page.waitForTimeout(seconds * 1000);
      await page.evaluate(() => window.OuroborosFrameLightR9.pause());
      await session.send('Page.stopScreencast');
      await session.detach();
      while (frames.length < frameCount) frames.push(previous);
      assert.equal(frames.length, frameCount); assert(received >= seconds * 5);
      await page.locator('#screen').screenshot({ path: path.join(qaDir, edition + '-recording-end.png') });
      const animation = await page.evaluate(() => window.OuroborosFrameLightR9.state());
      assert(animation.elapsedMs > (seconds - 1) * 1000 && animation.elapsedMs < (seconds + 1) * 1000);
      assert.deepEqual(errors, []);
      for (const frame of frames) if (!encoder.stdin.write(frame)) await once(encoder.stdin, 'drain');
      report.editions.push({ edition, receivedBrowserFrames: received, encodedFrames: frames.length, endAnimationMs: animation.elapsedMs, pageErrors: errors });
      await page.close();
    }
  } finally { await browser.close(); encoder.stdin.end(); }
  await encoderDone;
  report.output = outputFile;
  fs.writeFileSync(path.join(qaDir, 'recording-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('Recorded actual HTML loading preview: Silver 0–8s, Crimson 8–16s, Ultra Silver 16–24s; 1280×720 at30fps.');
})().catch(error => { console.error(error); process.exitCode = 1; });
