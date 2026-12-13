import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const SPOTIFY_KEYS = ['SPOTIFY_CLIENT_ID', 'SPOTIFY_CLIENT_SECRET', 'SPOTIFY_REFRESH_TOKEN'];

/**
 * `npm run dev` only: answers GET /api/spotify/top-artists with the same handler Vercel runs.
 * The SPOTIFY_* values from .env.local go into this Node process for the handler and nowhere else:
 * nothing is `define`d and none of them is VITE_ prefixed, so the client bundle never sees them.
 */
function spotifyDevApi(mode: string): Plugin {
  return {
    name: 'spotify-dev-api',
    apply: 'serve',
    configureServer(server) {
      const all = loadEnv(mode, server.config.envDir ?? server.config.root, '');
      for (const key of SPOTIFY_KEYS) {
        if (all[key] && !process.env[key]) process.env[key] = all[key];
      }
      server.middlewares.use('/api/spotify/top-artists', async (req, res) => {
        try {
          const mod = await server.ssrLoadModule('/api/spotify/top-artists.ts');
          await mod.default(req, res);
        } catch (err) {
          server.config.logger.error(`[spotify-dev-api] ${err instanceof Error ? err.message : 'failed'}`);
          if (!res.headersSent) {
            res.statusCode = 502;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
          }
          res.end(JSON.stringify({ source: 'error' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: '/',
  plugins: [react(), spotifyDevApi(mode)],
}));
