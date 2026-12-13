// Renders a contact sheet of the Figma stills listed in src/data/films.ts.
// Usage: node scripts/film/stills-sheet.mjs <out-dir>
// Writes one PNG (and the HTML it was rendered from) per group: painsights, clubly, superpowr-concept.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = resolve(process.argv[2] || join(root, 'tmp-sheets'));
mkdirSync(out, { recursive: true });

// Parse the manifest without a TS toolchain: each entry is on one line.
const src = readFileSync(join(root, 'src/data/films.ts'), 'utf8');
const groups = {};
let current = null;
for (const line of src.split('\n')) {
  const g = line.match(/^\s+'?([a-z-]+)'?: \[$/);
  if (g) { current = g[1]; groups[current] = []; continue; }
  const e = line.match(/src: '([^']+)', label: '([^']+)', w: (\d+), h: (\d+)/);
  if (e && current) groups[current].push({ src: e[1], label: e[2], w: +e[3], h: +e[4] });
}

const page = (title, items) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@400&display=swap" rel="stylesheet">
<style>
  body { margin: 0; background: #0a0a0a; color: #fafafa; font-family: 'Schibsted Grotesk', sans-serif; padding: 48px; width: 1824px; }
  h1 { font-size: 28px; margin: 0 0 6px; font-weight: 700; }
  p.sub { font: 13px 'IBM Plex Mono', monospace; color: #a1a1a1; margin: 0 0 32px; }
  .grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 28px 20px; align-items: start; }
  figure { margin: 0; }
  .frame { height: 420px; background: #161616; border-radius: 6px; overflow: hidden; display: flex; align-items: flex-start; justify-content: center; }
  .frame img { width: 100%; height: auto; display: block; }
  figcaption { margin-top: 10px; font-size: 15px; }
  figcaption span { display: block; font: 11px 'IBM Plex Mono', monospace; color: #a1a1a1; margin-top: 3px; }
  figcaption b { color: #ff6b35; font-weight: 500; margin-right: 6px; }
</style></head><body>
<h1>${title}</h1><p class="sub">${items.length} stills exported from Figma, tall frames cropped to the top in this sheet</p>
<div class="grid">${items.map((s, i) => `<figure><div class="frame"><img src="file://${join(root, 'public', s.src)}"></div>
<figcaption><b>${String(i + 1).padStart(2, '0')}</b>${s.label}<span>${s.src.replace('images/', '')} · ${s.w}x${s.h}</span></figcaption></figure>`).join('')}</div>
</body></html>`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1920, height: 1000 } });
const p = await ctx.newPage();
for (const [name, items] of Object.entries(groups)) {
  const html = join(out, `stills-${name}.html`);
  writeFileSync(html, page(name, items));
  await p.goto('file://' + html, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  const file = join(out, `stills-${name}.png`);
  await p.screenshot({ path: file, fullPage: true });
  console.log(file);
}
await browser.close();
