// ---------------------------------------------------------------------------
// GET /api/spotify/top-artists: Ujjawal's own top artists, for every visitor.
//
// Unlike Headliner (client-side PKCE, each visitor signs in to their own
// Spotify), this page shows one person's listening, so his credentials stay
// on the server. A one-time refresh token (see scripts/spotify/README.md) is
// exchanged for a short-lived access token, which is kept in module memory
// until shortly before it expires and reused across warm invocations.
//
//   SENT UP:    Basic auth (client id:secret) + the refresh token to
//               accounts.spotify.com, then the access token to
//                 GET https://api.spotify.com/v1/me/top/artists
//   COMES DOWN: only public, minimal fields per artist: name, Spotify link,
//               one small image, at most two genres. Never a token, never
//               an upstream error body.
//
// Env (server only, never VITE_ prefixed): SPOTIFY_CLIENT_ID,
// SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN.
// Runs as a Vercel Node function on Vercel, and through the dev middleware in
// vite.config.ts during `npm run dev`. No dependencies: global fetch only.
// ---------------------------------------------------------------------------

const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const TOP_URL = 'https://api.spotify.com/v1/me/top/artists?time_range=short_term&limit=20';
/** Spotify's last-four-weeks list can be short; the last six months fill the rest, recent artists first. */
const FILL_URL = 'https://api.spotify.com/v1/me/top/artists?time_range=medium_term&limit=20';
const WANT = 20;
/** Treat a token as expired a minute early so no request leaves with one that dies in flight. */
const EXPIRY_SKEW_MS = 60_000;
const UPSTREAM_TIMEOUT_MS = 8_000;
const MIN_IMAGE_PX = 160;

const CACHE_OK = 'public, s-maxage=43200, stale-while-revalidate=86400';
const CACHE_ERROR = 'public, max-age=0, s-maxage=60';
const NO_STORE = 'no-store';
/** The one address this answers on. Any query string is redirected here so it cannot split the CDN cache. */
const CANONICAL_PATH = '/api/spotify/top-artists';
const CACHE_REDIRECT = 'public, max-age=3600, s-maxage=86400';

/** The parts of Node's IncomingMessage / ServerResponse this handler uses. */
type Req = { method?: string; url?: string };
type Res = {
  statusCode: number;
  setHeader(name: string, value: string): unknown;
  end(body?: string): unknown;
};

export type TopArtist = { name: string; url: string; image: string | null; genres: string[] };
export type TopArtistsPayload = {
  source: 'live' | 'snapshot' | 'unconfigured' | 'error';
  updated?: string | null;
  artists?: TopArtist[];
};

type SpotifyImage = { url?: unknown; width?: unknown; height?: unknown };
type SpotifyArtist = { name?: unknown; external_urls?: { spotify?: unknown }; images?: unknown; genres?: unknown };

let cachedToken: { value: string; expiresAt: number } | null = null;

function env(name: string): string {
  const proc = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process;
  return (proc?.env?.[name] ?? '').trim();
}

function send(res: Res, status: number, cache: string, body: TopArtistsPayload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}

async function timedFetch(url: string, init: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** A fresh access token, from memory when it is still good. Throws on any failure (the message is never sent). */
async function accessToken(id: string, secret: string, refresh: string): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - EXPIRY_SKEW_MS) return cachedToken.value;
  const res = await timedFetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${id}:${secret}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh }).toString(),
  });
  if (!res.ok) throw new Error(`token ${res.status}`);
  const json = (await res.json()) as { access_token?: unknown; expires_in?: unknown };
  if (typeof json.access_token !== 'string' || !json.access_token) throw new Error('token shape');
  const seconds = typeof json.expires_in === 'number' && json.expires_in > 0 ? json.expires_in : 3600;
  cachedToken = { value: json.access_token, expiresAt: Date.now() + seconds * 1000 };
  return cachedToken.value;
}

/** The smallest image at least 160 px wide; otherwise the largest there is. */
function pickImage(images: unknown): string | null {
  if (!Array.isArray(images)) return null;
  const usable = (images as SpotifyImage[])
    .filter((i) => typeof i?.url === 'string' && (i.url as string).startsWith('https://'))
    .map((i) => ({ url: i.url as string, w: typeof i.width === 'number' ? i.width : 0 }));
  if (!usable.length) return null;
  const bigEnough = usable.filter((i) => i.w >= MIN_IMAGE_PX).sort((a, b) => a.w - b.w);
  if (bigEnough.length) return bigEnough[0].url;
  return usable.sort((a, b) => b.w - a.w)[0].url;
}

export function toPublicArtists(items: unknown): TopArtist[] {
  if (!Array.isArray(items)) return [];
  const out: TopArtist[] = [];
  for (const a of items as SpotifyArtist[]) {
    const name = typeof a?.name === 'string' ? a.name.trim() : '';
    const url = typeof a?.external_urls?.spotify === 'string' ? a.external_urls.spotify : '';
    if (!name || !url.startsWith('https://open.spotify.com/')) continue;
    const genres = Array.isArray(a.genres) ? a.genres.filter((g): g is string => typeof g === 'string' && g.length > 0).slice(0, 2) : [];
    out.push({ name, url, image: pickImage(a.images), genres });
  }
  return out;
}

export default async function handler(req: Req, res: Res): Promise<void> {
  if ((req.method ?? 'GET').toUpperCase() !== 'GET') {
    res.setHeader('Allow', 'GET');
    send(res, 405, NO_STORE, { source: 'error' });
    return;
  }

  // The CDN keys its cache on the full URL, so `?x=<random>` would miss the 12-hour cache every time
  // and reach Spotify. The handler takes no parameters: send every variant to the one cached address.
  if ((req.url ?? '').includes('?')) {
    res.statusCode = 308;
    res.setHeader('Location', CANONICAL_PATH);
    res.setHeader('Cache-Control', CACHE_REDIRECT);
    res.end();
    return;
  }

  const id = env('SPOTIFY_CLIENT_ID');
  const secret = env('SPOTIFY_CLIENT_SECRET');
  const refresh = env('SPOTIFY_REFRESH_TOKEN');
  if (!id || !secret || !refresh) {
    // 200, not 503: a site without the Spotify variables yet should not log a failed request on every visit.
    send(res, 200, NO_STORE, { source: 'unconfigured' });
    return;
  }

  try {
    let token = await accessToken(id, secret, refresh);
    let top = await timedFetch(TOP_URL, { headers: { Authorization: `Bearer ${token}` } });
    if (top.status === 401) {
      // Revoked or expired early: forget it and try once with a new one.
      cachedToken = null;
      token = await accessToken(id, secret, refresh);
      top = await timedFetch(TOP_URL, { headers: { Authorization: `Bearer ${token}` } });
    }
    if (!top.ok) throw new Error(`top ${top.status}`);
    const json = (await top.json()) as { items?: unknown };
    const artists = toPublicArtists(json.items);
    if (artists.length < WANT) {
      // Ujjawal wants more than the four-week list sometimes holds: add six-month favorites he has not already got.
      try {
        const fill = await timedFetch(FILL_URL, { headers: { Authorization: `Bearer ${token}` } });
        if (fill.ok) {
          const seen = new Set(artists.map((a) => a.url));
          for (const a of toPublicArtists(((await fill.json()) as { items?: unknown }).items)) {
            if (artists.length >= WANT) break;
            if (!seen.has(a.url)) { seen.add(a.url); artists.push(a); }
          }
        }
      } catch { /* the four-week list alone is still a good answer */ }
    }
    send(res, 200, CACHE_OK, { source: 'live', updated: new Date().toISOString(), artists });
  } catch {
    send(res, 502, CACHE_ERROR, { source: 'error' });
  }
}
