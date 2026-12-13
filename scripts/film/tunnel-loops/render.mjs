#!/usr/bin/env node
// Renders the six personal-panel loops for the 3D tunnel: 480x300, 5 s, 30 fps, seamless.
//
//   node scripts/film/tunnel-loops/render.mjs                 # all six
//   node scripts/film/tunnel-loops/render.mjs desk-rain       # one or more ids
//   node scripts/film/tunnel-loops/render.mjs comet-sky --preview 0,2.5 --dir /tmp/prev   # PNG stills only
//   node scripts/film/tunnel-loops/render.mjs --seam          # PSNR of t=0 against t=5 (should be identical)
//
// Scenes are drawn at 960x600 (2x) and downscaled with lanczos, which antialiases thin lines.
// Writes public/videos/tunnel/<id>.mp4 (H.264, yuv420p, faststart, muted) and <id>-poster.webp (mid-loop, q75).
// The crf starts at 20 and rises one step at a time until the file is at most 600 KB.
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');

export const LOOPS = ['space-tesseract', 'comet-sky', 'night-drive', 'desk-rain', 'wheat-field', 'night-waterfront'];
const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../../../public/videos/tunnel');
const argv = process.argv.slice(2);
const opt = {};
const ids = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) {
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) opt[argv[i].slice(2)] = true;
    else { opt[argv[i].slice(2)] = next; i++; }
  } else ids.push(argv[i]);
}
const list = ids.length ? ids : LOOPS;
const W = 960, H = 600, FPS = 30, DUR = 5, N = FPS * DUR, BUDGET = 600 * 1000;
const workers = Number(opt.workers || 4);
fs.mkdirSync(outDir, { recursive: true });

// Every scene is canvas 2D, so no GPU flags: software canvas raster is far faster here than SwiftShader GL.
// A future WebGL scene needs --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist.
const browser = await chromium.launch({
  args: ['--force-color-profile=srgb', ...(opt.webgl ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-gpu'])],
});

async function openPage(id) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(pathToFileURL(path.join(here, `${id}.html`)).href, { waitUntil: 'load' });
  await page.evaluate(async () => { if (window.__ready) await window.__ready; });
  if (!(await page.evaluate(() => typeof window.__render === 'function'))) throw new Error(`${id}: no window.__render. ${errors.join(' | ')}`);
  return { page, errors };
}
async function shot(page, t, file, type = 'jpeg') {
  await page.evaluate(async (tt) => { await window.__render(tt); }, t);
  await page.screenshot({ path: file, type, ...(type === 'jpeg' ? { quality: 95 } : {}) });
}
const kb = (f) => fs.statSync(f).size / 1000;

try {
  for (const id of list) {
    if (opt.preview || opt.seam) {
      const dir = path.resolve(opt.dir || path.join(os.tmpdir(), 'tunnel-preview'));
      fs.mkdirSync(dir, { recursive: true });
      const { page, errors } = await openPage(id);
      const times = opt.seam ? [0, DUR] : String(opt.preview).split(',').map(Number);
      const files = [];
      for (const t of times) {
        const f = path.join(dir, `${id}-${t.toFixed(2)}.png`);
        await shot(page, t, f, 'png');
        files.push(f);
        console.log('preview', f);
      }
      if (opt.seam) {
        const r = execFileSync('ffmpeg', ['-v', 'info', '-i', files[0], '-i', files[1], '-lavfi', 'psnr', '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
        console.log(id, 'seam', r);
      }
      if (errors.length) console.warn(id, 'page errors:', errors.slice(0, 5));
      continue;
    }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `tunnel-${id}-`));
    const pages = await Promise.all(Array.from({ length: workers }, () => openPage(id)));
    const t0 = Date.now();
    await Promise.all(pages.map(async ({ page }, wi) => {
      for (let f = wi; f < N; f += workers) await shot(page, f / FPS, path.join(tmp, `f${String(f).padStart(5, '0')}.jpg`));
    }));
    const errs = pages.flatMap((p) => p.errors);
    if (errs.length) console.warn(id, 'page errors:', [...new Set(errs)].slice(0, 5));
    await Promise.all(pages.map((p) => p.page.context().close()));
    const dest = path.join(outDir, `${id}.mp4`);
    const encode = (crf) => execFileSync('ffmpeg', [
      '-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'f%05d.jpg'),
      '-vf', 'scale=480:300:flags=lanczos', '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
      '-preset', 'veryslow', '-crf', String(crf), '-x264-params', 'aq-mode=3:bframes=8:ref=8:me=umh:subme=9:rc-lookahead=60',
      '-g', String(N), '-movflags', '+faststart', '-an', dest,
    ]);
    let crf = Number(opt.crf || 20);
    encode(crf);
    while (kb(dest) > BUDGET / 1000 && crf < 32) encode(++crf);
    const poster = path.join(outDir, `${id}-poster.webp`);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(tmp, `f${String(N / 2).padStart(5, '0')}.jpg`), '-vf', 'scale=480:300:flags=lanczos', '-c:v', 'libwebp', '-quality', '75', poster]);
    console.log(`${id}: ${kb(dest).toFixed(0)} KB at crf ${crf}, poster ${kb(poster).toFixed(0)} KB, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    if (kb(dest) > BUDGET / 1000) { console.error(`${id} is over the 600 KB budget`); process.exitCode = 2; }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
} finally {
  await browser.close().catch(() => {});
}
