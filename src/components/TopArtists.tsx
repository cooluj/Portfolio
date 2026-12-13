import { useEffect, useState, type FocusEvent } from 'react';
import snapshot from '../data/topArtists.snapshot.json';
import { topArtistsPrefs } from '../data/topArtistsPrefs';

/**
 * "Top artists": Ujjawal's top artists from his own Spotify, for every visitor, no sign-in.
 * Asks /api/spotify/top-artists (a Vercel function that holds his credentials server-side) with a 4 s
 * timeout and falls back to the committed snapshot. When both are empty it renders nothing at all.
 * What shows (how many, which photos, hidden artists) is set in src/data/topArtistsPrefs.ts.
 */

type Artist = { name: string; url: string; image: string | null; genres: string[] };
type Payload = { source: 'live' | 'snapshot'; updated: string | null; artists: Artist[] };

const ENDPOINT = '/api/spotify/top-artists';
const TIMEOUT_MS = 4000;
/** Lowercase, accents removed, so "Adele castillon" matches "Adèle Castillon". */
const key = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const HIDE = new Set(topArtistsPrefs.hide.map(key));
const NO_PHOTO = new Set(topArtistsPrefs.noPhoto.map(key));

/** Keeps only well formed entries, so a bad payload can never break the page. */
function clean(raw: unknown): Artist[] {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { artists?: unknown }).artists)) return [];
  return ((raw as { artists: unknown[] }).artists)
    .filter((a): a is Artist => {
      const x = a as Partial<Artist> | null;
      return !!x && typeof x.name === 'string' && x.name.length > 0 && typeof x.url === 'string' && x.url.startsWith('https://open.spotify.com/');
    })
    .filter((a) => !HIDE.has(key(a.name)))
    .map((a) => ({
      name: a.name,
      url: a.url,
      // His controls (src/data/topArtistsPrefs.ts) decide whether Spotify's photo shows.
      image: topArtistsPrefs.photos && !NO_PHOTO.has(key(a.name)) && typeof a.image === 'string' && a.image.startsWith('https://') ? a.image : null,
      genres: Array.isArray(a.genres) ? a.genres.filter((g) => typeof g === 'string') : [],
    }))
    .slice(0, Math.max(1, topArtistsPrefs.max));
}

function fromSnapshot(): Payload | null {
  const artists = clean(snapshot);
  if (!artists.length) return null;
  const updated = (snapshot as { updated?: unknown }).updated;
  return { source: 'snapshot', updated: typeof updated === 'string' ? updated : null, artists };
}

const rtf = typeof Intl !== 'undefined' && 'RelativeTimeFormat' in Intl ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' }) : null;

/** "just now", "3 hours ago", "yesterday", "2 weeks ago". */
function relative(iso: string): string | null {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  const s = Math.round((t - Date.now()) / 1000);
  if (Math.abs(s) < 60 || !rtf) return 'just now';
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [['minute', 60], ['hour', 3600], ['day', 86400], ['week', 604800], ['month', 2629800], ['year', 31557600]];
  let unit: Intl.RelativeTimeFormatUnit = 'minute';
  let size = 60;
  for (const [u, sec] of steps) if (Math.abs(s) >= sec) { unit = u; size = sec; }
  return rtf.format(Math.round(s / size), unit);
}

function monthYear(iso: string): string | null {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : new Date(t).toLocaleDateString('en', { month: 'long', year: 'numeric' });
}

function initial(name: string) {
  return (name.trim()[0] ?? '').toUpperCase();
}

/** On phones the row scrolls sideways: bring a keyboard-focused artist, ring included, fully into view. */
function revealFocused(e: FocusEvent<HTMLOListElement>) {
  const item = (e.target as HTMLElement).closest('.ta-item');
  if (!item || e.currentTarget.scrollWidth <= e.currentTarget.clientWidth) return;
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  item.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
}

export default function TopArtists() {
  const [data, setData] = useState<Payload | null>(fromSnapshot);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    let alive = true;
    (async () => {
      try {
        const res = await fetch(ENDPOINT, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
        // The timeout guards the network wait only. Once the response is here, a long main-thread task
        // (the hero's shader compile on a slow phone) must not abort reading the body.
        window.clearTimeout(timer);
        // In local preview without the function, the SPA fallback answers with HTML: treat that as no data.
        if (!res.ok || !(res.headers.get('content-type') ?? '').includes('application/json')) return;
        const json = (await res.json()) as { source?: unknown; updated?: unknown };
        const artists = clean(json);
        if (!alive || json.source !== 'live' || !artists.length) return;
        setData({ source: 'live', updated: typeof json.updated === 'string' ? json.updated : null, artists });
      } catch {
        // Timeout, offline or bad JSON: keep the snapshot (or nothing).
      } finally {
        window.clearTimeout(timer);
      }
    })();
    return () => {
      alive = false;
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, []);

  if (!data || !data.artists.length) return null;

  const when = data.updated ? (data.source === 'live' ? relative(data.updated) : monthYear(data.updated)) : null;

  return (
    <div className="ta" role="group" aria-labelledby="ta-h">
      <div className="ta-head">
        <h3 id="ta-h">On repeat this month</h3>
        <p className="ta-meta">
          From my Spotify, this month first, then the last six months
          {when && data.updated && (
            <>
              {data.source === 'live' ? ', updated ' : ', as of '}
              <time dateTime={data.updated}>{when}</time>
            </>
          )}
        </p>
      </div>
      <ol className="ta-row" onFocus={revealFocused}>
        {data.artists.map((a) => (
          <li key={a.url} className="ta-item">
            <a className="ta-link" href={a.url} target="_blank" rel="noopener noreferrer">
              <span className="ta-art" aria-hidden="true">
                {a.image ? (
                  <img src={a.image} alt="" width={160} height={160} loading="lazy" decoding="async" />
                ) : (
                  <span className="ta-initial">{initial(a.name)}</span>
                )}
              </span>
              <span className="ta-name">{a.name}</span>
              {a.genres[0] && (
                <>
                  <span className="sr-only">, </span>
                  <span className="ta-genre">{a.genres[0]}</span>
                </>
              )}
              <span className="sr-only"> (on Spotify, opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
