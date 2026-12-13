// usage: node shoot.cjs out.png "query" [more "out|query" pairs...]
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  const jobs = process.argv.slice(2);
  for (const job of jobs) {
    const [out, query] = job.split('|');
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
    page.on('pageerror', e => errs.push(String(e)));
    const q = new URLSearchParams(query);
    await page.setViewportSize({ width: +(q.get('w') || 700), height: +(q.get('h') || 1000) });
    await page.goto('http://localhost:4321/?' + query);
    await page.waitForFunction(() => window.ready === true, null, { timeout: 90000 });
    await page.screenshot({ path: out });
    if (errs.length) console.log(out, 'console:', errs.slice(0, 5).join(' | '));
    await page.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
