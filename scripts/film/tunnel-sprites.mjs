// Sprite sheets for the tunnel's GIF wall loops, so every panel can move without a video decoder.
// Reads every entry of src/visuals/gallery/personalPanels.ts (as text, nothing is imported) and writes
//   public/videos/tunnel/sprites/<id>.webp        one grid of small frames per loop
//   public/videos/tunnel/sprites/manifest.json    { "<id>": { src, cols, rows, frames, fps, w, h } }
// The mp4 loops and posters are only read, never rewritten.
//
//   node scripts/film/tunnel-sprites.mjs                    all loops
//   node scripts/film/tunnel-sprites.mjs --only a,b         some loops (the manifest keeps the other entries)
//   node scripts/film/tunnel-sprites.mjs --w 128 --h 80     another frame size (16:10)
//   node scripts/film/tunnel-sprites.mjs --out <dir>        write somewhere else (for trying settings)
//   node scripts/film/tunnel-sprites.mjs --report <file>    also write the per-loop measurements as JSON
// Needs ffmpeg and ffprobe on the PATH. No npm install.
//
// How a loop is cut:
//   - A clip of at most SHORT_MAX seconds is used whole (GIF loops are authored to wrap). If its last frame
//     repeats its first, the repeat is dropped so the wrap does not hitch.
//   - A longer clip gets the window of WIN_MIN to WIN_MAX seconds whose end matches its start best: frames are
//     compared by SSIM on small gray copies, over a few frames either side of the seam (so motion carries
//     through it, not just the picture), among windows that move at least half as much as the clip does.
//     If that seam still jumps (a slow drift never returns), a few frames are crossfaded across it with the
//     frames just outside the window.
//   - Frames are sampled evenly across the loop at about FPS_TARGET, at most MAX_FRAMES; the manifest fps is
//     frames / loop length, so one pass of the sheet lasts exactly the loop and frame n-1 flows into frame 0.
//   - The seam is then measured with ffmpeg's ssim filter on the sheet frames: wrap (last to first) against the
//     median step between neighbours. If the wrap is clearly worse, a crossfade is tried (a whole clip holds back
//     its last quarter to fade into its start) and kept when it measures smoother. Clips that are montages of
//     hard cuts or pure noise (sparks, particles) measure low on every step, so their wrap is left alone.
// Sheets: cols x rows cells of w x h, each side at most MAX_SIDE px, unused cells black. WebP quality starts at
// Q_START and steps down until the sheet is at most MAX_BYTES (never below Q_MIN).

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const panelsFile = join(root, 'src', 'visuals', 'gallery', 'personalPanels.ts');
const OUT_REL = 'videos/tunnel/sprites';

const SHORT_MAX = 3.3;
const WIN_MIN = 2.0;
const WIN_MAX = 3.0;
const FPS_TARGET = 10;
const MAX_FRAMES = 24;
const MAX_SIDE = 1024;
const Q_START = 80;
const Q_MIN = 35;
const MAX_BYTES = 90 * 1024;
/** Analysis copies: small gray frames for the loop search. */
const AW = 96, AH = 60;

const args = process.argv.slice(2);
const arg = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const W = Number(arg('w', 160));
const H = Number(arg('h', 100));
const outDir = resolve(arg('out', join(root, 'public', OUT_REL)));
const only = arg('only', '') ? new Set(arg('only', '').split(',')) : null;
const reportFile = arg('report', '');
if (Math.abs(W / H - 1.6) > 0.01) throw new Error(`frames must be 16:10, got ${W}x${H}`);

const run = (cmd, a, opts = {}) => execFileSync(cmd, a, { maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], ...opts });

/** Every panel entry with an mp4 src, in file order. */
function readPanels() {
  const text = readFileSync(panelsFile, 'utf8');
  const out = [];
  for (const line of text.split('\n')) {
    const id = line.match(/\bid:\s*'([^']+)'/);
    const src = line.match(/\bsrc:\s*(?:'([^']+)'|null)/);
    if (!id || !src) continue;
    out.push({ id: id[1], src: src[1] ?? null });
  }
  return out;
}

function probe(file) {
  const j = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate,nb_frames:format=duration', '-of', 'json', file]).toString());
  const s = j.streams[0];
  const [a, b] = s.r_frame_rate.split('/').map(Number);
  return { width: s.width, height: s.height, fps: a / (b || 1), duration: Number(j.format.duration) };
}

/** Every source frame as an AW x AH gray buffer. */
function grayFrames(file) {
  const buf = run('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${AW}:${AH}:flags=area,format=gray`, '-fps_mode', 'passthrough', '-f', 'rawvideo', '-']);
  const size = AW * AH, frames = [];
  for (let o = 0; o + size <= buf.length; o += size) frames.push(buf.subarray(o, o + size));
  return frames;
}

/** Mean SSIM over 8x8 windows (stride 4) of two gray frames. */
function ssim(a, b) {
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2;
  let total = 0, count = 0;
  for (let y = 0; y + 8 <= AH; y += 4) for (let x = 0; x + 8 <= AW; x += 4) {
    let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const p = (y + j) * AW + x + i, va = a[p], vb = b[p];
      sa += va; sb += vb; saa += va * va; sbb += vb * vb; sab += va * vb;
    }
    const n = 64, ma = sa / n, mb = sb / n;
    const va = saa / n - ma * ma, vb = sbb / n - mb * mb, cov = sab / n - ma * mb;
    total += ((2 * ma * mb + C1) * (2 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
    count++;
  }
  return total / count;
}

const median = xs => { const s = [...xs].sort((p, q) => p - q); return s.length ? s[s.length >> 1] : 0; };

/** Source frame indices for n evenly spaced samples of [start, start + len) source frames. */
const samples = (start, len, n) => Array.from({ length: n }, (_, i) => start + Math.round((i * len) / n));
/** A seam jumps when it differs more than a typical step between neighbouring sprite frames. */
const jumps = (seamD, stepD) => seamD > stepD * 1.15 + 0.01;
const framesFor = seconds => Math.max(2, Math.min(MAX_FRAMES, Math.round(seconds * FPS_TARGET)));

/** Picks the loop: { start, len } in source frames, plus how it was chosen. */
function chooseLoop(gray, fps) {
  let N = gray.length;
  const dist = (i, j) => 1 - ssim(gray[i], gray[j]);
  if (N / fps <= SHORT_MAX + 1e-6) {
    // Whole clip. A repeated first frame at the end would show twice in a row at the wrap: drop it.
    const dup = N > 4 && dist(N - 1, 0) < 0.004 && dist(1, 0) > 0.004;
    if (dup) N -= 1;
    return { start: 0, len: N, whole: true, how: dup ? 'whole clip (repeated last frame dropped)' : 'whole clip' };
  }
  const minLen = Math.round(WIN_MIN * fps), maxLen = Math.min(Math.round(WIN_MAX * fps), N - 3);
  // How much the clip moves per sprite step, to keep the search away from windows that stand still.
  const stepOf = len => Math.max(1, Math.round(len / framesFor(len / fps)));
  const clipStep = median(Array.from({ length: Math.floor((N - 3) / 3) }, (_, k) => dist(k * 3, k * 3 + 3)));
  const cache = new Map();
  const d = (i, j) => { const key = i * 4096 + j; let v = cache.get(key); if (v === undefined) { v = dist(i, j); cache.set(key, v); } return v; };
  let best = null;
  for (let len = minLen; len <= maxLen; len++) {
    const st = stepOf(len);
    for (let s = 2; s + len + 2 < N; s++) {
      // Seam: frame s+len (the one after the window) should equal frame s; the same for the frames around it,
      // so the motion across the seam matches as well as the picture.
      let seam = 0;
      for (let j = -2; j <= 2; j++) seam += d(s + j, s + len + j) * (j === 0 ? 2 : 1);
      seam /= 6;
      let move = 0, m = 0;
      for (let k = s; k + st < s + len; k += st) { move += d(k, k + st); m++; }
      move /= Math.max(1, m);
      if (move < clipStep * 0.5) continue;
      // A small nudge toward longer windows: more of the clip, at the same seam quality.
      const score = seam - 0.002 * (len - minLen) / Math.max(1, maxLen - minLen);
      if (!best || score < best.score) best = { start: s, len, score, seam };
    }
  }
  if (!best) return { start: 0, len: maxLen, how: 'no moving window found, first window' };
  return { start: best.start, len: best.len, how: `best ${(best.len / fps).toFixed(2)} s window at ${(best.start / fps).toFixed(2)} s` };
}

/** Grid for n cells: fewest empty cells, then closest to square, each side within MAX_SIDE. */
function grid(n) {
  let best = null;
  const maxCols = Math.floor(MAX_SIDE / W), maxRows = Math.floor(MAX_SIDE / H);
  for (let cols = 1; cols <= maxCols; cols++) {
    const rows = Math.ceil(n / cols);
    if (rows > maxRows) continue;
    const waste = cols * rows - n, shape = Math.abs(cols * W - rows * H);
    if (!best || waste < best.waste || (waste === best.waste && shape < best.shape)) best = { cols, rows, waste, shape };
  }
  if (!best) throw new Error(`${n} frames of ${W}x${H} do not fit in ${MAX_SIDE} px`);
  return best;
}

/** ffmpeg ssim between consecutive sheet frames, wrap included: { wrap, step } (SSIM, 1 = identical). */
function seamCheck(dir, n) {
  const wrapCopy = join(dir, `f${String(n).padStart(3, '0')}.ppm`);
  copyFileSync(join(dir, 'f000.ppm'), wrapCopy);
  const stats = join(dir, 'ssim.txt');
  run('ffmpeg', ['-v', 'error', '-framerate', '1', '-i', join(dir, 'f%03d.ppm'), '-framerate', '1', '-start_number', '1', '-i', join(dir, 'f%03d.ppm'),
    '-filter_complex', `[0:v]trim=end_frame=${n}[a];[1:v]trim=end_frame=${n}[b];[a][b]ssim=stats_file=${stats}`, '-f', 'null', '-']);
  rmSync(wrapCopy);
  const vals = readFileSync(stats, 'utf8').trim().split('\n').map(l => Number(l.match(/All:([\d.]+)/)?.[1]));
  return { wrap: vals[vals.length - 1], step: median(vals.slice(0, -1)) };
}

/** Source frames (indices) at sheet size as rgb24 buffers, keyed by index. */
function rgbFrames(file, indices) {
  const sorted = [...new Set(indices)].sort((a, b) => a - b);
  const select = sorted.map(k => `eq(n\\,${k})`).join('+');
  const buf = run('ffmpeg', ['-v', 'error', '-i', file, '-vf', `select='${select}',scale=${W}:${H}:flags=lanczos,format=rgb24`, '-fps_mode', 'passthrough', '-f', 'rawvideo', '-']);
  const size = W * H * 3;
  if (buf.length !== sorted.length * size) throw new Error(`${file}: expected ${sorted.length} frames, got ${buf.length / size}`);
  return new Map(sorted.map((k, i) => [k, buf.subarray(i * size, (i + 1) * size)]));
}

const mix = (a, b, wb) => { const o = Buffer.alloc(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.round(a[i] * (1 - wb) + b[i] * wb); return o; };

/**
 * Samples one loop plan into sheet frames (PPM files in dir) and measures its seam. With fade unset, a window cut
 * from a longer clip gets a crossfade only if its seam jumps on the gray copies; fade = true forces one.
 */
function renderPlan(file, gray, loop, dir, forceFade) {
  const N = gray.length;
  const n = framesFor(loop.len / loop.fps);
  const picks = samples(loop.start, loop.len, n);
  // The crossfade: the first K frames fade in from the frames that follow the window (or the last K fade toward
  // the frames before it), so the last frame flows into the first.
  let fade = null;
  if (loop.len < N) {
    const seamD = 1 - ssim(gray[loop.start], gray[loop.start + loop.len]);
    const stepD = median(picks.slice(1).map((k, i) => 1 - ssim(gray[picks[i]], gray[k])));
    if (forceFade || jumps(seamD, stepD)) {
      const K0 = Math.max(3, Math.min(6, Math.round(n / 4)));
      let headK = K0; while (headK > 0 && picks[headK - 1] + loop.len >= N) headK--;
      let tailK = K0; while (tailK > 0 && picks[n - tailK] - loop.len < 0) tailK--;
      if (Math.max(headK, tailK) >= 2) fade = headK >= tailK ? { side: 'head', k: headK } : { side: 'tail', k: tailK };
    }
  }
  const extra = !fade ? [] : fade.side === 'head' ? picks.slice(0, fade.k).map(p => p + loop.len) : picks.slice(n - fade.k).map(p => p - loop.len);
  const rgb = rgbFrames(file, [...picks, ...extra]);
  const frames = picks.map(p => rgb.get(p));
  if (fade?.side === 'head') for (let i = 0; i < fade.k; i++) frames[i] = mix(frames[i], rgb.get(picks[i] + loop.len), 1 - (i + 1) / (fade.k + 1));
  if (fade?.side === 'tail') for (let j = 0; j < fade.k; j++) { const i = n - fade.k + j; frames[i] = mix(frames[i], rgb.get(picks[i] - loop.len), (j + 1) / (fade.k + 1)); }
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  frames.forEach((f, i) => writeFileSync(join(dir, `f${String(i).padStart(3, '0')}.ppm`), Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), f])));
  return { loop, n, fade, dir, seam: seamCheck(dir, n) };
}

/** How much worse the wrap is than a typical step (ffmpeg SSIM; 0 or less reads as seamless). */
const gap = plan => plan.seam.step - plan.seam.wrap;

function build(panel, scratch) {
  const file = join(root, 'public', panel.src);
  if (!existsSync(file)) throw new Error(`${panel.id}: missing ${panel.src}`);
  const info = probe(file);
  const gray = grayFrames(file);
  const N = gray.length;
  const first = { ...chooseLoop(gray, info.fps), fps: info.fps };
  let plan = renderPlan(file, gray, first, join(scratch, `${panel.id}-a`), false);
  // Measured on the sheet frames: if the wrap still jumps, try a crossfade (a whole clip holds back its last
  // quarter to fade into its start) and keep it when it is clearly smoother.
  if (gap(plan) > 0.04 && !plan.fade) {
    const F = Math.max(3, Math.round(N / 4));
    const second = first.whole
      ? { start: 0, len: first.len - F, fps: info.fps, how: `whole clip, its last ${F} source frames crossfaded into its start` }
      : first;
    if (second.len >= 6) {
      const alt = renderPlan(file, gray, second, join(scratch, `${panel.id}-b`), true);
      if (alt.fade && gap(alt) < gap(plan) - 0.02) plan = alt;
    }
  }
  const { loop, n, fade, dir, seam } = plan;
  const seconds = loop.len / info.fps;
  const { cols, rows } = grid(n);

  const out = join(outDir, `${panel.id}.webp`);
  let q = Q_START, bytes = 0;
  for (;;) {
    run('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', join(dir, 'f%03d.ppm'),
      '-vf', `trim=end_frame=${n},tile=${cols}x${rows}:color=black,format=yuv420p`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', '-preset', 'picture', out]);
    bytes = statSync(out).size;
    if (bytes <= MAX_BYTES || q <= Q_MIN) break;
    q -= 5;
  }
  const fps = Math.round((n / seconds) * 1000) / 1000;
  const how = loop.how + (fade ? `, ${fade.k}-frame crossfade at the ${fade.side}` : '');
  return {
    entry: { src: `${OUT_REL}/${panel.id}.webp`, cols, rows, frames: n, fps, w: W, h: H },
    report: { id: panel.id, source: `${info.width}x${info.height} ${info.fps} fps ${info.duration.toFixed(2)} s`, loop: how,
      startS: +(loop.start / info.fps).toFixed(3), seconds: +seconds.toFixed(3), sheet: `${cols * W}x${rows * H}`, quality: q, bytes,
      wrapSsim: +seam.wrap.toFixed(4), stepSsim: +seam.step.toFixed(4) },
  };
}

const panels = readPanels().filter(p => !only || only.has(p.id));
const skipped = panels.filter(p => !p.src);
mkdirSync(outDir, { recursive: true });
const manifestFile = join(outDir, 'manifest.json');
const manifest = only && existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : {};
const scratch = mkdtempSync(join(tmpdir(), 'tunnel-sprites-'));
const reports = [];
try {
  for (const panel of panels.filter(p => p.src)) {
    const { entry, report } = build(panel, scratch);
    manifest[panel.id] = entry;
    reports.push(report);
    console.log(`${panel.id.padEnd(22)} ${String(entry.frames).padStart(2)} f @ ${entry.fps.toFixed(2)} fps  ${report.sheet.padEnd(8)} q${report.quality}  ${(report.bytes / 1024).toFixed(1).padStart(5)} KB  wrap ${report.wrapSsim.toFixed(3)} / step ${report.stepSsim.toFixed(3)}  ${report.loop}`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
// Keep the manifest in personalPanels order.
const order = readPanels().map(p => p.id);
const sorted = Object.fromEntries(Object.keys(manifest).sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(k => [k, manifest[k]]));
writeFileSync(manifestFile, JSON.stringify(sorted, null, 2) + '\n');
if (reportFile) writeFileSync(reportFile, JSON.stringify(reports, null, 2) + '\n');

// Totals for everything in the manifest: download, and GPU memory as RGBA8 with a full mip chain (4/3).
const all = Object.values(sorted);
const download = Object.keys(sorted).reduce((t, id) => t + statSync(join(outDir, `${id}.webp`)).size, 0);
const gpu = all.reduce((t, e) => t + e.cols * e.w * e.rows * e.h * 4 * (4 / 3), 0);
console.log(`\n${all.length} sheets, ${(download / 1024 / 1024).toFixed(2)} MB to download (mean ${(download / all.length / 1024).toFixed(1)} KB), ` +
  `${(gpu / 1024 / 1024).toFixed(1)} MB GPU if all are uploaded as RGBA with mipmaps (${(gpu / all.length / 1024 / 1024).toFixed(2)} MB each)`);
if (skipped.length) console.log(`skipped (no src): ${skipped.map(p => p.id).join(', ')}`);
