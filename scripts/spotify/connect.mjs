#!/usr/bin/env node
// ---------------------------------------------------------------------------
// npm run spotify:connect: the one-time owner setup for the "Top artists" row.
//
// Run it on your own machine (it needs a browser and your Spotify login):
//   1. reads SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET from .env.local
//   2. serves http://127.0.0.1:8888/callback and prints the authorize URL
//      (scope user-top-read only, a random state checked on return)
//   3. exchanges the code, writes SPOTIFY_REFRESH_TOKEN into .env.local
//      (only that line changes; file mode 600)
//   4. fetches your top artists once and writes the public snapshot to
//      src/data/topArtists.snapshot.json (names, links, one image, genres)
//   5. prints the names of the three Vercel variables to add
// Secrets are never printed. No dependencies: Node 18+ (global fetch).
// ---------------------------------------------------------------------------

import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENV_FILE = join(ROOT, '.env.local');
const SNAPSHOT = join(ROOT, 'src', 'data', 'topArtists.snapshot.json');

const HOST = '127.0.0.1';
const PORT = 8888;
const REDIRECT_URI = `http://${HOST}:${PORT}/callback`;
const SCOPE = 'user-top-read';
const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const TOP_URL = 'https://api.spotify.com/v1/me/top/artists?time_range=short_term&limit=20';
/** The last-four-weeks list can be short; the last six months fill it up to 20, recent artists first. */
const FILL_URL = 'https://api.spotify.com/v1/me/top/artists?time_range=medium_term&limit=20';
const GIVE_UP_MS = 5 * 60 * 1000;
const MIN_IMAGE_PX = 160;

// --- .env.local --------------------------------------------------------------

function readEnvFile() {
  if (!existsSync(ENV_FILE)) return {};
  const out = {};
  for (const line of readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[m[1]] = v;
  }
  return out;
}

/** Creates or updates just one KEY=value line in .env.local and keeps the file private (600). */
function writeEnvLine(key, value) {
  const lines = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8').split(/\r?\n/) : [];
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  const re = new RegExp(`^\\s*(?:export\\s+)?${key}\\s*=`);
  const i = lines.findIndex((l) => re.test(l));
  if (i >= 0) lines[i] = `${key}=${value}`;
  else lines.push(`${key}=${value}`);
  // Make an existing file private before the token goes in: the mode option only applies on creation.
  if (existsSync(ENV_FILE)) chmodSync(ENV_FILE, 0o600);
  writeFileSync(ENV_FILE, `${lines.join('\n')}\n`, { mode: 0o600 });
  chmodSync(ENV_FILE, 0o600);
}

// --- Spotify -------------------------------------------------------------------

function pickImage(images) {
  if (!Array.isArray(images)) return null;
  const usable = images
    .filter((i) => typeof i?.url === 'string' && i.url.startsWith('https://'))
    .map((i) => ({ url: i.url, w: typeof i.width === 'number' ? i.width : 0 }));
  if (!usable.length) return null;
  const bigEnough = usable.filter((i) => i.w >= MIN_IMAGE_PX).sort((a, b) => a.w - b.w);
  return bigEnough.length ? bigEnough[0].url : usable.sort((a, b) => b.w - a.w)[0].url;
}

/** Same public shape as api/spotify/top-artists.ts: name, link, one image, at most two genres. */
function toPublicArtists(items) {
  if (!Array.isArray(items)) return [];
  return items
    .map((a) => ({
      name: typeof a?.name === 'string' ? a.name.trim() : '',
      url: typeof a?.external_urls?.spotify === 'string' ? a.external_urls.spotify : '',
      image: pickImage(a?.images),
      genres: Array.isArray(a?.genres) ? a.genres.filter((g) => typeof g === 'string' && g).slice(0, 2) : [],
    }))
    .filter((a) => a.name && a.url.startsWith('https://open.spotify.com/'));
}

async function exchangeCode(id, secret, code) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT_URI }).toString(),
  });
  if (!res.ok) {
    // Spotify's own reason (error and error_description) never contains a secret, so it is safe to show.
    let reason = '';
    try {
      const body = await res.json();
      const code = typeof body?.error === 'string' ? body.error.replace(/[^\w .-]/g, '').slice(0, 60) : '';
      const desc = typeof body?.error_description === 'string' ? body.error_description.replace(/[^\w .,'-]/g, '').slice(0, 120) : '';
      reason = [code, desc].filter(Boolean).join(': ');
    } catch { /* not JSON */ }
    const hint = /invalid_client/i.test(reason)
      ? 'The client secret in .env.local does not match this app. If you reset it on the dashboard, use the new one: redo the "Paste client secret" step.'
      : /redirect/i.test(reason)
        ? `Add ${REDIRECT_URI} exactly under Redirect URIs in this app's settings, click Save, then run this again.`
        : /invalid_grant/i.test(reason)
          ? 'The approval code expired or was already used. Run this command again and click Agree once.'
          : `Check that the client id and secret in .env.local belong to the same app and that ${REDIRECT_URI} is listed under Redirect URIs.`;
    throw new Error(`Spotify refused the code exchange (HTTP ${res.status}${reason ? `, ${reason}` : ''}). ${hint}`);
  }
  const json = await res.json();
  if (!json.refresh_token || !json.access_token) throw new Error('Spotify answered without a refresh token. Run the command again.');
  return json;
}

// --- main ----------------------------------------------------------------------

const say = (s = '') => console.log(s);

const env = readEnvFile();
const CLIENT_ID = (process.env.SPOTIFY_CLIENT_ID || env.SPOTIFY_CLIENT_ID || '').trim();
const CLIENT_SECRET = (process.env.SPOTIFY_CLIENT_SECRET || env.SPOTIFY_CLIENT_SECRET || '').trim();

if (!CLIENT_ID || !CLIENT_SECRET) {
  say('SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET are missing from .env.local.');
  say();
  say('Set them up once:');
  say('  1. Open https://developer.spotify.com/dashboard and log in with your Spotify account.');
  say('  2. Create an app (the same kind you made for Headliner), or open the Headliner app.');
  say('     Name and description can be anything. Tick Web API.');
  say(`  3. In the app's settings, add this Redirect URI exactly and save: ${REDIRECT_URI}`);
  say('  4. Copy the Client ID, then click "View client secret" and copy that too.');
  say(`  5. Create ${ENV_FILE} with these two lines (your values, no quotes):`);
  say('       SPOTIFY_CLIENT_ID=...');
  say('       SPOTIFY_CLIENT_SECRET=...');
  say('  6. Run npm run spotify:connect again.');
  say();
  say('.env.local is ignored by git, so the secret never gets committed.');
  process.exit(1);
}

const state = randomBytes(16).toString('hex');
const authorize = `${AUTHORIZE_URL}?${new URLSearchParams({
  client_id: CLIENT_ID,
  response_type: 'code',
  redirect_uri: REDIRECT_URI,
  scope: SCOPE,
  state,
  show_dialog: 'true',
}).toString()}`;

const page = (title, body) =>
  `<!doctype html><meta charset="utf-8"><title>${title}</title>` +
  `<body style="font:16px/1.5 system-ui,sans-serif;background:#0a0a0a;color:#fafafa;padding:3rem;max-width:40rem">` +
  `<h1 style="font-size:1.5rem">${title}</h1><p>${body}</p></body>`;

let finished = false;
const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${HOST}:${PORT}`);
  if (url.pathname !== '/callback') {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
    return;
  }
  if (finished) {
    res.writeHead(410, { 'Content-Type': 'text/html; charset=utf-8' }).end(page('Already done', 'You can close this tab.'));
    return;
  }
  // Check the state before anything else. A request without the right state (another tab, a stale
  // link, a page poking at localhost) gets a 400 and the run keeps waiting for the real redirect.
  if (url.searchParams.get('state') !== state) {
    res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' }).end(page('Not connected', 'This link did not come from the current run. Use the URL printed in the terminal.'));
    return;
  }
  finished = true;

  const fail = (msg) => {
    res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' }).end(page('Not connected', 'Go back to the terminal for details.'));
    console.error(`\n${msg}`);
    shutdown(1);
  };

  const denied = url.searchParams.get('error');
  if (denied) return fail(`Spotify did not authorize the app (${denied.replace(/[^a-z_]/gi, '')}). Run the command again and click Agree.`);
  const code = url.searchParams.get('code');
  if (!code) return fail('Spotify sent no code. Run the command again.');

  try {
    const tokens = await exchangeCode(CLIENT_ID, CLIENT_SECRET, code);
    writeEnvLine('SPOTIFY_REFRESH_TOKEN', tokens.refresh_token);
    say('\nSaved SPOTIFY_REFRESH_TOKEN to .env.local (mode 600).');

    let count = 0;
    try {
      const top = await fetch(TOP_URL, { headers: { Authorization: `Bearer ${tokens.access_token}` } });
      if (!top.ok) throw new Error(`HTTP ${top.status}`);
      const artists = toPublicArtists((await top.json()).items);
      if (artists.length < 20) {
        const fill = await fetch(FILL_URL, { headers: { Authorization: `Bearer ${tokens.access_token}` } });
        if (fill.ok) {
          const seen = new Set(artists.map((a) => a.url));
          for (const a of toPublicArtists((await fill.json()).items)) {
            if (artists.length >= 20) break;
            if (!seen.has(a.url)) { seen.add(a.url); artists.push(a); }
          }
        }
      }
      count = artists.length;
      writeFileSync(SNAPSHOT, `${JSON.stringify({ source: 'snapshot', updated: new Date().toISOString(), artists }, null, 2)}\n`);
      say(`Wrote ${count} artist${count === 1 ? '' : 's'} to src/data/topArtists.snapshot.json.`);
      if (!count) say('Spotify returned no top artists yet. Listen for a while and run this again to refresh the snapshot.');
    } catch (err) {
      say(`Could not fetch top artists for the snapshot (${err instanceof Error ? err.message : 'unknown error'}). The token is saved; run this again later to refresh the snapshot.`);
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page('Connected', 'Your portfolio can read your top artists now. You can close this tab and go back to the terminal.'));

    say();
    say('Last step, in the Vercel dashboard: your project, Settings, Environment Variables.');
    say('Add these three, for Production (and Preview if you want it there too), copying each value from .env.local:');
    say('  SPOTIFY_CLIENT_ID');
    say('  SPOTIFY_CLIENT_SECRET');
    say('  SPOTIFY_REFRESH_TOKEN');
    say('Then redeploy so the function picks them up, and commit src/data/topArtists.snapshot.json as the fallback.');
    shutdown(0);
  } catch (err) {
    fail(err instanceof Error ? err.message : 'The code exchange failed. Run the command again.');
  }
});

let timer;
function shutdown(code) {
  clearTimeout(timer);
  server.close(() => process.exit(code));
  // Let a browser keep-alive connection not hold the process open.
  server.closeAllConnections?.();
}

server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} is busy. Close whatever uses it and run this again.` : `Could not start the callback server: ${err.message}`);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  say('Open this URL in your browser, log in to Spotify and click Agree:');
  say();
  say(`  ${authorize}`);
  say();
  say(`Waiting for Spotify on ${REDIRECT_URI} (gives up after 5 minutes).`);
  if (process.platform === 'darwin' && !process.env.SPOTIFY_NO_OPEN) {
    try {
      spawn('open', [authorize], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
    } catch {
      // Opening the browser is a convenience; the printed URL is enough.
    }
  }
  timer = setTimeout(() => {
    console.error('\nNo callback from Spotify within 5 minutes. Run npm run spotify:connect again.');
    shutdown(1);
  }, GIVE_UP_MS);
});
