// Makes the small texture copies of real project captures that line the 3D tunnel, and lists them in
// src/visuals/gallery/tunnelTextures.ts. The originals in public/images are only read, never rewritten.
//
// Re-run after changing the list below:   node scripts/gallery-textures.mjs
// Needs ffmpeg and ffprobe on the PATH. No npm install.
//
// Each source is cut to 16:10 and scaled to 640x400 WebP:
//   - wider than 16:10: full height, centered horizontally (or from `x`)
//   - taller than 16:10 (full-page captures): full width, from the top (or from `y`)
//   - `w` zooms in: a w by w/1.6 box starting at (x, y), all in source pixels
// Output: public/images/gallery/tunnel/<project>-<nn>.webp, numbered per project in list order.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'public', 'images');
const outRel = 'images/gallery/tunnel';
const outDir = join(root, 'public', outRel);
const listFile = join(root, 'src', 'visuals', 'gallery', 'tunnelTextures.ts');

const W = 640;
const H = 400;
const QUALITY = 72;

/** Grouped by project in caseStudies order (src/data/work.ts). `mobile` marks the most legible few. */
const SOURCES = [
  // Eventully: running the codebase locally
  { project: 'eventully', file: 'eventully-landing.webp', mobile: true },
  { project: 'eventully', file: 'eventully-step-05-onboarding-tech.webp' },
  { project: 'eventully', file: 'eventully-step-10-matches.webp' },
  { project: 'eventully', file: 'eventully-step-12-club.webp' },
  { project: 'eventully', file: 'eventully-step-15-events.webp' },
  { project: 'eventully', file: 'eventully-step-17-event.webp', mobile: true },
  { project: 'eventully', file: 'eventully-directory.webp', mobile: true },
  { project: 'eventully', file: 'eventully-step-24-dashboard.webp', mobile: true },
  { project: 'eventully', file: 'eventully-step-25-calendar.webp' },
  { project: 'eventully', file: 'eventully-step-28-admin-claims.webp' },
  { project: 'eventully', file: 'eventully-step-37-messages.webp' },

  // Superpowr: shipped landing, the old page, and the concept frames
  { project: 'superpowr', file: 'superpowr-landing-after.webp', x: 200, mobile: true },
  { project: 'superpowr', file: 'superpowr-dark.webp', x: 200, mobile: true },
  { project: 'superpowr', file: 'superpowr-landing-before.webp' },
  { project: 'superpowr', file: 'superpowr-concept-02-home-hero.webp', mobile: true },
  { project: 'superpowr', file: 'superpowr-concept-03-home-audiences.webp' },
  { project: 'superpowr', file: 'superpowr-concept-06-employers.webp' },
  { project: 'superpowr', file: 'superpowr-concept-07-job-seekers.webp', mobile: true },
  { project: 'superpowr', file: 'superpowr-concept-08-how-it-works.webp' },
  { project: 'superpowr', file: 'superpowr-concept-09-waitlist.webp' },
  { project: 'superpowr', file: 'superpowr-concept-10-start-assessment.webp' },

  // PainSights: prototype frames
  { project: 'painsights', file: 'painsights-step-01-queue.webp' },
  { project: 'painsights', file: 'painsights-step-02-add-patient.webp' },
  { project: 'painsights', file: 'painsights-step-03-profile.webp', mobile: true },
  { project: 'painsights', file: 'painsights-scan.webp', y: 20, mobile: true },
  { project: 'painsights', file: 'painsights-step-06-pain-map.webp', mobile: true },
  { project: 'painsights', file: 'painsights-step-07-anatomy-view.webp' },
  { project: 'painsights', file: 'painsights-step-08-report.webp' },
  { project: 'painsights', file: 'painsights-step-09-sensor-map.webp', mobile: true },
  { project: 'painsights', file: 'painsights-step-10-sensor-channels.webp' },
  { project: 'painsights', file: 'painsights-step-12-report-flagged-patient.webp', y: 1450 },

  // Hands-free reading: the only three captures there are
  { project: 'hands-free-reading', file: 'ebook-ceiling-projection.webp', x: 560, y: 250, w: 1040, mobile: true },
  { project: 'hands-free-reading', file: 'ebook-control-setup.webp', mobile: true },
  { project: 'hands-free-reading', file: 'ebook-reading-environment.webp', y: 150 },

  // ArtisanCrafts: sections of the three tall prototype pages
  { project: 'artisancrafts', file: 'artisan-home.webp', mobile: true },
  { project: 'artisancrafts', file: 'artisan-home.webp', y: 600 },
  { project: 'artisancrafts', file: 'artisan-home.webp', y: 1170, mobile: true },
  { project: 'artisancrafts', file: 'artisan-home.webp', y: 1920 },
  { project: 'artisancrafts', file: 'artisan-home.webp', y: 2660 },
  { project: 'artisancrafts', file: 'artisan-product.webp', mobile: true },
  { project: 'artisancrafts', file: 'artisan-product.webp', y: 900 },
  { project: 'artisancrafts', file: 'artisan-checkout.webp', mobile: true },
];

const even = (n) => Math.max(0, Math.round(n / 2) * 2);

function size(path) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path]);
  const [w, h] = String(out).trim().split(',').map(Number);
  return { w, h };
}

/** The 16:10 box to cut from a source of sw by sh, clamped inside it. */
function box(sw, sh, s) {
  let w;
  let h;
  if (s.w) {
    w = s.w;
    h = s.w / 1.6;
  } else if (sw / sh > 1.6) {
    h = sh;
    w = sh * 1.6;
  } else {
    w = sw;
    h = sw / 1.6;
  }
  w = Math.min(even(w), sw);
  h = Math.min(even(h), sh);
  const x = s.x ?? (sw - w) / 2;
  const y = s.y ?? 0;
  return { w, h, x: even(Math.min(Math.max(0, x), sw - w)), y: even(Math.min(Math.max(0, y), sh - h)) };
}

mkdirSync(outDir, { recursive: true });
for (const f of readdirSync(outDir)) if (f.endsWith('.webp')) rmSync(join(outDir, f));

const counts = {};
const rows = [];
let total = 0;
for (const s of SOURCES) {
  const n = (counts[s.project] = (counts[s.project] ?? 0) + 1);
  const name = `${s.project}-${String(n).padStart(2, '0')}.webp`;
  const input = join(srcDir, s.file);
  const { w: sw, h: sh } = size(input);
  const b = box(sw, sh, s);
  const vf = `crop=${b.w}:${b.h}:${b.x}:${b.y},scale=${W}:${H}:flags=lanczos,setsar=1`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-vf', vf, '-frames:v', '1', '-c:v', 'libwebp', '-quality', String(QUALITY), '-compression_level', '6', join(outDir, name)]);
  const bytes = statSync(join(outDir, name)).size;
  total += bytes;
  console.log(`${name.padEnd(28)} ${String(bytes).padStart(6)} B  <- ${s.file} ${sw}x${sh} crop ${b.w}x${b.h}+${b.x}+${b.y}${s.mobile ? '  mobile' : ''}`);
  rows.push(`  { project: '${s.project}', src: '${outRel}/${name}', w: ${W}, h: ${H}, mobile: ${Boolean(s.mobile)} },`);
}

writeFileSync(
  listFile,
  `/** Small texture copies of real project captures that line the tunnel (filled by scripts/gallery-textures.mjs). */
export type TunnelTexture = { project: string; src: string; w: number; h: number; mobile: boolean };
/** Grouped by project in caseStudies order; src is relative to import.meta.env.BASE_URL. */
export const tunnelTextures: TunnelTexture[] = [
${rows.join('\n')}
];
`,
);

console.log(`\n${rows.length} textures, ${total} bytes total. ${Object.entries(counts).map(([p, c]) => `${p} ${c}`).join(', ')}`);
