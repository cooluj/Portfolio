#!/usr/bin/env node
// Contact sheet: one frame per second of an mp4, tiled, each stamped with its second.
//   node scripts/film/sheet.mjs <film.mp4> <sheet.png> [--cols 6] [--width 400]
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const [input, output, ...rest] = process.argv.slice(2);
if (!input || !output) {
  console.error('usage: sheet.mjs <film.mp4> <sheet.png> [--cols 6] [--width 400]');
  process.exit(1);
}
const opt = {};
for (let i = 0; i < rest.length; i += 2) opt[rest[i].replace(/^--/, '')] = rest[i + 1];
const cols = Number(opt.cols || 6);
const width = Number(opt.width || 400);
const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', input]).toString().trim());
const rate = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', input]).toString().trim().split('/').map(Number);
const fps = Math.round(rate[0] / (rate[1] || 1));
const n = Math.max(1, Math.floor(dur));
const rows = Math.ceil(n / cols);
const font = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf';
const stamp = fs.existsSync(font)
  ? `,drawtext=fontfile=${font}:text='%{eif\\:n\\:d}s':x=8:y=8:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=4`
  : '';
fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
// Sample at the middle of each second (t = 0.5, 1.5, ...) so fades are caught mid-way, not on cuts.
execFileSync('ffmpeg', [
  '-y', '-v', 'error', '-i', input,
  '-vf', `select='not(mod(n-${Math.floor(fps / 2)}\\,${fps}))',setpts=N/TB,scale=${width}:-2${stamp},tile=${cols}x${rows}:padding=4:color=0x222222`,
  '-fps_mode', 'vfr',
  '-frames:v', '1', '-update', '1', output,
]);
console.log(`${output}: ${n} frames, ${cols}x${rows}`);
