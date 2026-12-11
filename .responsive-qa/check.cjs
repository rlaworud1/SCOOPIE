/* 반응형 화면 검증 */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1209-891-0_26.1209.891.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '..');
const baseline = process.argv.includes('--baseline');
/* 파일 미리보기 응답 */
const server = http.createServer((req, res) => {
    const file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
    fs.readFile(file, (error, data) => { if (error) res.writeHead(404).end(); else { res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream'); res.end(data); } });
});
/* 화면 크기별 배치와 메뉴 및 팝업 동작을 확인한다. */
(async () => {
    await new Promise(resolve => server.listen(4317, '127.0.0.1', resolve));
    const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
    const report = [];
    try {
        for (const name of ['index', 'sub1', 'sub2', 'sub3', 'sub4'].filter(name => !process.env.QA_PAGE || name === process.env.QA_PAGE)) {
            for (const width of baseline ? [1920] : [1920, 768, 540, 390, 360, 320]) {
                const page = await browser.newPage({ viewport: { width, height: width > 768 ? 1080 : 900 }, reducedMotion: 'reduce', isMobile: width <= 768, hasTouch: width <= 768 });
                const errors = [];
                await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:4317/') || route.request().url().startsWith('data:') ? route.continue() : route.abort());
                page.on('pageerror', error => errors.push(error.message));
                await page.goto(`http://127.0.0.1:4317/${name}.html`, { waitUntil: 'load' });
                await page.evaluate(() => document.fonts.ready);
                const layout = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth, boxes: [...document.querySelectorAll('header, main, main > section, footer')].map(e => { const r=e.getBoundingClientRect(); return [e.className, ...['x','y','width','height'].map(k => Math.round(r[k]*100)/100)]; }) }));
                const entry = { name, width, overflow: layout.scroll - layout.width, errors };
                if (width === 1920) {
                    const file = path.join(__dirname, name + '-pc.json');
                    if (baseline) fs.writeFileSync(file, JSON.stringify(layout));
                    else entry.pcUnchanged = fs.readFileSync(file, 'utf8') === JSON.stringify(layout);
                }
                if (!baseline && width <= 768) {
                    const toggle = page.locator('[data-header-menu-toggle]');
                    if (await toggle.count()) { await toggle.click(); entry.menuOpened = await toggle.getAttribute('aria-expanded') === 'true'; await page.keyboard.press('Escape'); entry.menuClosed = await toggle.getAttribute('aria-expanded') === 'false'; }
                    if (name === 'sub2') { await page.locator('.event-card-image').first().click(); entry.posterOpened = await page.locator('dialog').evaluate(e => e.open); await page.locator('.event-poster-close').click(); entry.posterClosed = await page.locator('dialog').evaluate(e => !e.open); }
                }
                if (!baseline && name === 'sub2') {
                    const poster = page.locator('.event-card-image').first();
                    await poster.scrollIntoViewIfNeeded();
                    if (width === 1920) await poster.hover();
                    const before = await poster.evaluate(e => ({ width: e.getBoundingClientRect().width, x: e.getBoundingClientRect().x, transform: getComputedStyle(e.querySelector('img')).transform }));
                    await poster.click();
                    const during = await poster.evaluate(e => ({ width: e.getBoundingClientRect().width, x: e.getBoundingClientRect().x, transform: getComputedStyle(e.querySelector('img')).transform }));
                    entry.backgroundStable = before.width === during.width && before.x === during.x && before.transform === during.transform;
                    if (!entry.backgroundStable) throw new Error(JSON.stringify({ width, before, during }));
                    await page.keyboard.press('Escape');
                    await page.waitForFunction(() => !document.documentElement.classList.contains('has-event-poster'));
                    const after = await poster.boundingBox();
                    entry.backgroundRestored = before.width === after.width && before.x === after.x;
                }
                if (!baseline && width <= 768) {
                    await page.evaluate(async () => {
                        for (const img of document.images) img.loading = 'eager';
                        await Promise.all([...document.images].map(img => img.decode().catch(() => {})));
                    });
                    await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
                    if (name === 'sub2' || name === 'sub4') {
                        await page.emulateMedia({ reducedMotion: 'no-preference' });
                        const target = page.locator(name === 'sub2' ? '.event-card' : '.brand-joy-item').first();
                        await target.scrollIntoViewIfNeeded();
                        entry.motionContentPresent = await target.isVisible();
                        await page.emulateMedia({ reducedMotion: 'reduce' });
                        await page.evaluate(() => window.scrollTo(0, 0));
                    }
                }
                if ([1920,768,390,360].includes(width)) await page.screenshot({ path: path.join(__dirname, `${name}-${width}-${baseline?'before':'after'}.png`), fullPage: width <= 768, animations: 'disabled' });
                report.push(entry);
                console.log(JSON.stringify(entry));
                await page.close();
            }
        }
        fs.writeFileSync(path.join(__dirname, baseline ? 'before.json' : 'after.json'), JSON.stringify(report, null, 2));
    } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; server.close(); });
