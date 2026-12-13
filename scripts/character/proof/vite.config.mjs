// Proof harness: renders the figure with the gallery's own lights through RiggedAvatar.
// Put a candidate model at scripts/character/proof/public/models/human-guide.glb, then from the repo root:
//   npx vite --config scripts/character/proof/vite.config.mjs
//   node scripts/character/proof/shoot.cjs "out.png|clip=idle&t=0&yaw=-35"
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../..');

export default {
  root: here,
  publicDir: resolve(here, 'public'),
  logLevel: 'warn',
  server: { port: 4321, strictPort: true, fs: { strict: false, allow: [repo] } },
  resolve: { alias: [
    { find: /^three$/, replacement: resolve(repo, 'node_modules/three/build/three.module.js') },
    { find: /^three\/addons\/(.*)$/, replacement: resolve(repo, 'node_modules/three/examples/jsm') + '/$1' },
  ] },
};
