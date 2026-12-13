#!/usr/bin/env node
// Contact sheet of the six tunnel loops: one row per loop, four frames each (t = 0.6, 1.85, 3.1, 4.35 s).
//   node scripts/film/tunnel-loops/sheet.mjs <sheet.png>
import { execFileSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const LOOPS = ['space-tesseract', 'comet-sky', 'night-drive', 'desk-rain', 'wheat-field', 'night-waterfront'];
const out = process.argv[2];
if (!out) { console.error('usage: sheet.mjs <sheet.png>'); process.exit(1); }
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../public/videos/tunnel');
const inputs = LOOPS.flatMap((id) => ['-i', path.join(dir, `${id}.mp4`)]);
const rows = LOOPS.map((_, i) => `[${i}:v]select='eq(n\\,18)+eq(n\\,55)+eq(n\\,93)+eq(n\\,130)',setpts=N/TB,tile=4x1:padding=4:color=0x222222[r${i}]`);
const filter = `${rows.join(';')};${LOOPS.map((_, i) => `[r${i}]`).join('')}vstack=inputs=${LOOPS.length}`;
execFileSync('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', filter, '-fps_mode', 'vfr', '-frames:v', '1', out]);
console.log(out);
