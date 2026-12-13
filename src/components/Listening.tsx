import { useEffect, useState } from 'react';

type Artist = { name: string; url: string; image: string | null; genres: string[] };

/** Top Spotify artists from the last four weeks, via /api/top-artists. Renders nothing until data arrives or on failure. */
export default function Listening() {
  const [artists, setArtists] = useState<Artist[]>([]);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/top-artists', { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : { artists: [] }))
      .then((d: { artists?: Artist[] }) => setArtists((d.artists ?? []).slice(0, 6)))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  if (!artists.length) return null;

  return (
    <div className="hm-listening" aria-labelledby="listen-h">
      <h3 id="listen-h">On repeat this month</h3>
      <ol>
        {artists.map((a, i) => (
          <li key={a.url}>
            <a href={a.url} target="_blank" rel="noopener noreferrer" aria-label={`${a.name} on Spotify (opens in a new tab)`}>
              <span className="hm-listen-no">{String(i + 1).padStart(2, '0')}</span>
              {a.image ? <img src={a.image} alt="" width={48} height={48} loading="lazy" /> : <span className="hm-listen-ph" />}
              <span className="hm-listen-name">{a.name}</span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
