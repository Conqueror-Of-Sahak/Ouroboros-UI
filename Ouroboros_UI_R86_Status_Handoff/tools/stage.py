"""Capture the preview stage alone at a given pixel size (emulates the preview's Fullscreen mode)."""
import sys, asyncio, json
from playwright.async_api import async_playwright

FULL = r"""
() => {
  const v = document.getElementById('viewport');
  const m = document.getElementById('viewer');
  for (const n of [document.querySelector('header.topbar'), document.getElementById('screenNav'), document.getElementById('tools'), document.getElementById('fix37Controls'), document.querySelector('.statusline')]) if (n) n.style.setProperty('display','none','important');
  document.documentElement.style.setProperty('overflow','hidden','important');
  document.body.style.setProperty('margin','0','important');
  document.body.style.setProperty('background','#000','important');
  if (m) { m.style.setProperty('border','0','important'); m.style.setProperty('margin','0','important'); m.style.setProperty('padding','0','important'); m.style.setProperty('position','fixed','important'); m.style.setProperty('inset','0','important'); m.style.setProperty('box-shadow','none','important'); m.style.setProperty('border-radius','0','important'); m.style.setProperty('max-width','none','important'); m.style.setProperty('width','100vw','important'); m.style.setProperty('height','100vh','important');}
  v.style.setProperty('position','absolute','important'); v.style.setProperty('left','50%','important'); v.style.setProperty('top','0','important');
  v.style.setProperty('transform','translateX(-50%)','important');
  v.style.setProperty('width','min(100vw, 177.777vh)','important'); v.style.setProperty('height','100vh','important'); v.style.setProperty('max-height','none','important'); v.style.setProperty('aspect-ratio','auto','important');
  window.dispatchEvent(new Event('resize'));
}
"""
async def run(url, out, w, h, wait=4500, pre_js=None, post_js=None, dpr=1):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--allow-file-access-from-files','--disable-web-security','--force-color-profile=srgb','--hide-scrollbars'])
        ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr)
        pg = await ctx.new_page()
        logs = []
        pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text[:300]}'))
        pg.on('pageerror', lambda e: logs.append(f'[pageerror] {str(e)[:400]}'))
        pg.on('requestfailed', lambda r: logs.append(f'[requestfailed] {r.url[-140:]}'))
        await pg.goto(url)
        await pg.wait_for_timeout(wait)
        await pg.evaluate(FULL)
        await pg.wait_for_timeout(1200)
        if pre_js:
            r = await pg.evaluate(pre_js)
            if r is not None: print('pre_js ->', json.dumps(r)[:4000])
            await pg.wait_for_timeout(900)
        await pg.mouse.move(2, 2)
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=out)
        if post_js:
            r = await pg.evaluate(post_js)
            print(json.dumps(r))
        errs = [l for l in logs if l.startswith('[pageerror]') or l.startswith('[error]') or l.startswith('[requestfailed]')]
        print(f'console: {len(logs)} lines, {len(errs)} error-ish')
        for l in sorted(set(errs))[:40]: print('  ', l)
        await b.close()

if __name__ == '__main__':
    a = sys.argv
    url, out, w, h = a[1], a[2], int(a[3]), int(a[4])
    pre = open(a[5]).read() if len(a) > 5 and a[5] != '-' else None
    post = open(a[6]).read() if len(a) > 6 and a[6] != '-' else None
    asyncio.run(run(url, out, w, h, pre_js=pre, post_js=post))
