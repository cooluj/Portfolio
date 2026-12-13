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
//   - Frames are sampled evenly across the window at about FPS_TARGET, at most MAX_FRAMES; the manifest fps is
//     frames / window length, so one pass of the sheet lasts exactly the window and frame n-1 flows into frame 0.
//   - The seam is then checked with ffmpeg's ssim filter on the sheet frames: wrap (last to first) next to the
//     median step between neighbours. A wrap close to the steps reads as seamless.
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

const SHORT_MAX = 3.0;
const WIN_MIN = 2.0;
const WIN_MAX = 3.0;
const FPS_TARGET = 10;
const MAX_FRAMES = 24;
const MAX_SIDE = 1024;
const Q_START = 80;
const Q_MIN = 45;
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
const framesFor = seconds => Math.max(2, Math.min(MAX_FRAMES, Math.round(seconds * FPS_TARGET)));

/** Picks the loop: { start, len } in source frames, plus how it was chosen. */
function chooseLoop(gray, fps) {
  let N = gray.length;
  const dist = (i, j) => 1 - ssim(gray[i], gray[j]);
  if (N / fps <= SHORT_MAX + 1e-6) {
    // Whole clip. A repeated first frame at the end would show twice in a row at the wrap: drop it.
    const dup = N > 4 && dist(N - 1, 0) < 0.004 && dist(1, 0) > 0.004;
    if (dup) N -= 1;
    return { start: 0, len: N, how: dup ? 'whole clip (repeated last frame dropped)' : 'whole clip' };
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
  copyFileSync(join(dir, 'f000.png'), join(dir, `f${String(n).padStart(3, '0')}.png`));
  const stats = join(dir, 'ssim.txt');
  run('ffmpeg', ['-v', 'error', '-framerate', '1', '-i', join(dir, 'f%03d.png'), '-framerate', '1', '-start_number', '1', '-i', join(dir, 'f%03d.png'),
    '-filter_complex', `[0:v]trim=end_frame=${n}[a];[1:v]trim=end_frame=${n}[b];[a][b]ssim=stats_file=${stats}`, '-f', 'null', '-']);
  const vals = readFileSync(stats, 'utf8').trim().split('\n').map(l => Number(l.match(/All:([\d.]+)/)?.[1]));
  return { wrap: vals[vals.length - 1], step: median(vals.slice(0, -1)) };
}

function build(panel, scratch) {
  const file = join(root, 'public', panel.src);
  if (!existsSync(file)) throw new Error(`${panel.id}: missing ${panel.src}`);
  const info = probe(file);
  const gray = grayFrames(file);
  const loop = chooseLoop(gray, info.fps);
  const seconds = loop.len / info.fps;
  const n = framesFor(seconds);
  const picks = samples(loop.start, loop.len, n);
  const { cols, rows } = grid(n);

  // The sampled frames at sheet size, then the sheet.
  const dir = join(scratch, panel.id);
  mkdirSync(dir, { recursive: true });
  const select = picks.map(k => `eq(n\\,${k})`).join('+');
  run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', `select='${select}',scale=${W}:${H}:flags=lanczos,format=rgb24`, '-fps_mode', 'passthrough', '-start_number', '0', join(dir, 'f%03d.png')]);
  for (let i = 0; i < n; i++) if (!existsSync(join(dir, `f${String(i).padStart(3, '0')}.png`))) throw new Error(`${panel.id}: frame ${i} (source ${picks[i]}) not extracted`);
  const seam = seamCheck(dir, n);

  const out = join(outDir, `${panel.id}.webp`);
  let q = Q_START, bytes = 0;
  for (;;) {
    run('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', join(dir, 'f%03d.png'), '-frames:v', String(n),
      '-vf', `tile=${cols}x${rows}:color=black,format=yuv420p`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', '-preset', 'picture', out]);
    bytes = statSync(out).size;
    if (bytes <= MAX_BYTES || q <= Q_MIN) break;
    q -= 5;
  }
  const fps = Math.round((n / seconds) * 1000) / 1000;
  return {
    entry: { src: `${OUT_REL}/${panel.id}.webp`, cols, rows, frames: n, fps, w: W, h: H },
    report: { id: panel.id, source: `${info.width}x${info.height} ${info.fps} fps ${info.duration.toFixed(2)} s`, loop: loop.how,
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
