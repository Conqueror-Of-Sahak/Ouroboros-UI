/* Usage: node tests/preview-first-paint-r60.browser.cjs PC-Preview CHROME */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');

function hold() {
    let release;
    const done = new Promise(resolve => { release = resolve; });
    return {done, release};
}

async function check(browser, preview, material) {
    const parser = hold(), housing = hold(), project = path.dirname(preview);
    const filename = 'Ouroboros_' + material + '_Fix62_PC_Preview.html';
    const html = fs.readFileSync(path.join(preview, filename), 'utf8');
    const boundary = html.indexOf('<script data-preview-source="forged-r60.js"');
    assert(boundary > 0);
    // Stream precisely the legacy portion, then hold the real housing response independently.
    const server = http.createServer(async (req, res) => {
        const name = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
        if (name === '/PC-Preview/' + filename) {
            res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
            res.write(html.slice(0, boundary));
            await parser.done;
            return res.end(html.slice(boundary));
        }
        const file = path.resolve(project, '.' + name);
        if (!file.startsWith(project + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
            return res.writeHead(404).end();
        }
        if (name.endsWith('/r60/housing.png')) await housing.done;
        const mime = {'.js':'application/javascript','.svg':'image/svg+xml','.css':'text/css','.png':'image/png'};
        res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
        fs.createReadStream(file).pipe(res);
    });
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const page = await browser.newPage();
    try {
        const url = 'http://127.0.0.1:' + server.address().port + '/PC-Preview/' + filename + '?scene=inventory';
        await page.goto(url, {waitUntil:'commit'});
        await page.waitForFunction(() => window.OuroborosUnified44 && !window.OuroborosForged);
        const gate = () => page.evaluate(() => ({
            status: !document.getElementById('previewStartup').hidden,
            opacity: getComputedStyle(document.getElementById('viewport')).opacity,
            ready: window.__previewDelivery.ready
        }));
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        const hidden = {status:true, opacity:'0', ready:false};
        assert.deepEqual(await gate(), hidden);
        parser.release();
        await page.waitForFunction(() => window.OuroborosForged?.state.owner === 'player');
        assert.deepEqual(await gate(), hidden);
        housing.release();
        await page.waitForFunction(() => window.__previewDelivery.ready);
        assert.deepEqual(await gate(), {status:false, opacity:'1', ready:true});
        assert.equal(await page.evaluate(() => OuroborosUnified44.activeIndex()), 0);
        // Deferred decorators and artwork callbacks continue to run after the first reveal.
        const problems = await page.evaluate(() => new Promise(resolve => {
            const start = performance.now(), issues = new Set();
            function observe(time) {
                const retired = /\bR(?!60\b)\d+/i;
                if (retired.test(document.title) || retired.test(document.querySelector('.brand').innerText)) issues.add('version');
                if (!OuroborosForged.state.owner || OuroborosUnified44.activeIndex() !== 0) issues.add('route');
                if (!document.querySelector('#forgedHousing').checkVisibility() ||
                    document.querySelector('.side-stats>.stats42')?.checkVisibility()) issues.add('inventory layers');
                if (OuroborosMorph62.state.active || document.querySelector('[data-tab-ghost]')) issues.add('animation');
                if (time - start < 5100) requestAnimationFrame(observe);
                else resolve([...issues]);
            }
            requestAnimationFrame(observe);
        }));
        assert.deepEqual(problems, []);
    } finally {
        parser.release();
        housing.release();
        await page.close();
        server.closeAllConnections();
        server.close();
    }
}

(async () => {
    const browser = await chromium.launch({
        executablePath:path.resolve(process.argv[3]), args:['--no-sandbox','--disable-dev-shm-usage']
    });
    try {
        for (const material of ['Silver','Crimson']) {
            await check(browser, path.resolve(process.argv[2]), material);
        }
        console.log('Both previews waited for the R60 layout and the selected housing artwork.');
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
