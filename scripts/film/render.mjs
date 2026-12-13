#!/usr/bin/env node
// Deterministic film renderer.
//
//   node scripts/film/render.mjs --scene scripts/film/eventully/film.html --out public/videos/eventully-film --duration 62 [--poster 24.5]
//
// Options: --fps 30  --w 1440 --h 900  --crf 22 (desktop)  --crf-mobile 23  --max-mb 8  --max-mb-mobile 3
//          --workers 4 (parallel pages; frames are a pure function of t)  --tmp <dir> (frame scratch space)
//          --preview 1,5.5,12 (write PNG stills at those times next to --out and stop; no video)
//          --from / --to (render only part of the timeline, for quick checks)
//          --keep (leave the frame folder in place and print it)  --frames <dir> (skip rendering, encode kept frames)
//
// Writes <out>.mp4 (w x h), <out>-960.mp4 (960 x 600 for a 16:10 film) and <out>-poster.webp.
// If a file is over its size budget the crf is raised one step at a time, never past --crf-max (24, the top
// of the house range 21 to 24). A film that still does not fit fails loudly: shorten it instead.
// --x264 (default 'aq-mode=3:bframes=8:ref=8:me=umh:subme=9:rc-lookahead=60'): bits to flat dark areas, and a
// deeper search on top of preset slow, which keeps busy UI films inside their budget at crf 24 or lower.
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';

const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');

const argv = process.argv.slice(2);
const opt = {};
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) {
    const key = argv[i].slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) opt[key] = true;
    else { opt[key] = next; i++; }
  }
}
if (!opt.scene || !opt.out || (!opt.duration && !opt.preview)) {
  console.error('usage: render.mjs --scene <file.html> --out <dir/name> --duration <s> [--fps 30] [--w 1440] [--h 900] [--poster <t>]');
  process.exit(1);
}
const fps = Number(opt.fps || 30);
const W = Number(opt.w || 1440);
const H = Number(opt.h || 900);
const duration = Number(opt.duration || 0);
const workers = Number(opt.workers || 4);
const crfMax = Number(opt['crf-max'] || 24);
const x264 = opt.x264 === undefined ? 'aq-mode=3:bframes=8:ref=8:me=umh:subme=9:rc-lookahead=60' : opt.x264 === true ? '' : String(opt.x264);
const out = path.resolve(opt.out);
const scene = pathToFileURL(path.resolve(opt.scene)).href;
fs.mkdirSync(path.dirname(out), { recursive: true });

const browser = await chromium.launch({ args: ['--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text'] });
const tmpRoot = opt.tmp ? path.resolve(opt.tmp) : os.tmpdir();
fs.mkdirSync(tmpRoot, { recursive: true });
const tmp = opt.frames ? path.resolve(opt.frames) : fs.mkdtempSync(path.join(tmpRoot, 'film-'));

async function openPage() {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(scene, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    if (window.__ready) await window.__ready;
    await Promise.all([...document.images].map((im) => im.decode().catch(() => {})));
  });
  const ok = await page.evaluate(() => typeof window.__render === 'function');
  if (!ok) throw new Error('scene does not define window.__render(t). Page errors: ' + errors.join(' | '));
  const fontsOk = await page.evaluate(() => document.fonts.check("800 40px 'Schibsted Grotesk'") && document.fonts.check("400 13px 'IBM Plex Mono'"));
  if (!fontsOk) console.warn('warning: web fonts did not load (check network / ignoreHTTPSErrors)');
  return { ctx, page, errors };
}

async function frameAt(page, t, file, type = 'jpeg') {
  await page.evaluate(async (tt) => { await window.__render(tt); }, t);
  await page.screenshot({ path: file, type, ...(type === 'jpeg' ? { quality: 95 } : {}), caret: 'initial' });
}

const mb = (f) => fs.statSync(f).size / 1e6; // decimal MB, the stricter reading of a budget
const probe = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());

try {
  if (opt.preview) {
    const { page, errors } = await openPage();
    for (const t of String(opt.preview).split(',').map(Number)) {
      const f = `${out}-preview-${t.toFixed(2)}.png`;
      await frameAt(page, t, f, 'png');
      console.log('preview', f);
    }
    if (errors.length) console.warn('page errors:', errors.slice(0, 5));
  } else {
    const from = Math.round(Number(opt.from || 0) * fps);
    const to = Math.round(Number(opt.to || duration) * fps);
    const frames = [];
    for (let f = from; f < to; f++) frames.push(f);
    const pages = opt.frames ? [] : await Promise.all(Array.from({ length: Math.min(workers, frames.length) }, openPage));
    const t0 = Date.now();
    let done = 0;
    await Promise.all(pages.map(async ({ page }, wi) => {
      for (let i = wi; i < frames.length; i += pages.length) {
        const f = frames[i];
        await frameAt(page, f / fps, path.join(tmp, `f${String(f - from).padStart(5, '0')}.jpg`));
        done++;
        if (done % 150 === 0) process.stdout.write(`  ${done}/${frames.length} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
      }
    }));
    const errs = pages.flatMap((p) => p.errors);
    if (errs.length) console.warn('page errors:', [...new Set(errs)].slice(0, 5));
    await browser.close();

    const encode = (dest, crf, scale) => {
      execFileSync('ffmpeg', [
        '-y', '-v', 'error', '-framerate', String(fps), '-i', path.join(tmp, 'f%05d.jpg'),
        ...(scale ? ['-vf', `scale=${scale}:flags=lanczos`] : []),
        '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', String(crf),
        ...(x264 ? ['-x264-params', x264] : []),
        '-g', String(fps * 2), '-movflags', '+faststart', '-an', dest,
      ]);
    };
    const fit = (dest, crf, maxMb, scale) => {
      encode(dest, crf, scale);
      while (mb(dest) > maxMb && crf < crfMax) { crf++; encode(dest, crf, scale); }
      if (mb(dest) > maxMb) overBudget.push(`${path.basename(dest)} is ${mb(dest).toFixed(2)} MB at crf ${crf} (budget ${maxMb} MB)`);
      return crf;
    };
    const overBudget = [];
    const mobileW = 960;
    const mobileH = Math.round((H * mobileW) / W / 2) * 2;
    const crfD = fit(`${out}.mp4`, Number(opt.crf || 22), Number(opt['max-mb'] || 8));
    const crfM = fit(`${out}-960.mp4`, Number(opt['crf-mobile'] || 23), Number(opt['max-mb-mobile'] || 3), `${mobileW}:${mobileH}`);

    const posterT = Number(opt.poster ?? 0);
    const pf = Math.min(frames.length - 1, Math.max(0, Math.round(posterT * fps) - from));
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(tmp, `f${String(pf).padStart(5, '0')}.jpg`), '-c:v', 'libwebp', '-quality', '82', `${out}-poster.webp`]);

    for (const [f, crf] of [[`${out}.mp4`, crfD], [`${out}-960.mp4`, crfM], [`${out}-poster.webp`, null]]) {
      const d = f.endsWith('.mp4') ? `${probe(f).toFixed(2)}s, crf ${crf}, ` : '';
      console.log(`${path.relative(process.cwd(), f)}: ${d}${mb(f).toFixed(2)} MB`);
    }
    if (overBudget.length) { console.error('OVER BUDGET: ' + overBudget.join('; ') + '. Shorten the film or calm its motion.'); process.exitCode = 2; }
  }
} finally {
  await browser.close().catch(() => {});
  if (opt.keep || opt.frames) console.log('frames kept in', tmp);
  else fs.rmSync(tmp, { recursive: true, force: true });
}
