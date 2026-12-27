"""Capture a set of stage screenshots plus a geometry dump for one tree."""
import sys, asyncio, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.async_api import async_playwright
import stage as S

GEOM = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'geom.js')).read()

async def one(p, url, out, w, h, geom_out=None, wait=4500):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--allow-file-access-from-files','--disable-web-security','--force-color-profile=srgb','--hide-scrollbars'])
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
    pg = await ctx.new_page()
    logs = []
    pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text[:300]}'))
    pg.on('pageerror', lambda e: logs.append(f'[pageerror] {str(e)[:400]}'))
    pg.on('requestfailed', lambda r: logs.append('[requestfailed] ' + r.url.split('/Ouroboros_UI_R85/')[-1][-140:]))
    await pg.goto(url)
    await pg.wait_for_timeout(wait)
    await pg.evaluate(S.FULL)
    await pg.wait_for_timeout(1500)
    await pg.mouse.move(2, 2)
    await pg.wait_for_timeout(400)
    await pg.screenshot(path=out)
    if geom_out:
        g = await pg.evaluate(GEOM)
        json.dump(g, open(geom_out, 'w'))
    errs = sorted(set(l for l in logs if l.startswith(('[pageerror]', '[requestfailed]'))))
    fails = await pg.evaluate("() => (window.__ouroborosDecodeFailures||[]).map(f=>f.detail)")
    await b.close()
    return {'out': out, 'size': [w, h], 'errors': errs, 'decodeFailures': fails, 'consoleLines': len(logs)}

async def main(root, outdir, tag):
    os.makedirs(outdir, exist_ok=True)
    base = 'file://' + os.path.abspath(root) + '/PC-Preview/'
    jobs = [
        ('Ouroboros_Silver_Fix62_PC_Preview.html?scene=inventory', 'silver_inventory', [(1280,720),(1920,1080),(2560,1440),(3440,1440)]),
        ('Ouroboros_Crimson_Fix62_PC_Preview.html?scene=inventory', 'crimson_inventory', [(1920,1080)]),
    ]
    report = []
    async with async_playwright() as p:
        for page, name, sizes in jobs:
            for (w, h) in sizes:
                out = os.path.join(outdir, f'{tag}_{name}_{w}x{h}.png')
                geom = os.path.join(outdir, f'{tag}_{name}_{w}x{h}.geom.json')
                r = await one(p, base + page, out, w, h, geom)
                report.append(r)
                print(name, w, h, 'errors:', len(r['errors']), 'decodeFailures:', len(r['decodeFailures']))
    json.dump(report, open(os.path.join(outdir, f'{tag}_capture_report.json'), 'w'), indent=1)

asyncio.run(main(sys.argv[1], sys.argv[2], sys.argv[3]))
