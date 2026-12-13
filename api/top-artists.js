// Serverless endpoint: GET /api/top-artists
// Drop into /api/top-artists.js on Vercel (works as-is with Next.js pages/api too).
// Needs env vars: SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN

async function getAccessToken() {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } = process.env;
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization:
        "Basic " +
        Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString("base64"),
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: SPOTIFY_REFRESH_TOKEN,
    }),
  });
  if (!res.ok) throw new Error(`Token refresh failed: ${res.status}`);
  return (await res.json()).access_token;
}

export default async function handler(req, res) {
  try {
    const token = await getAccessToken();
    // short_term = roughly the last 4 weeks
    const r = await fetch(
      "https://api.spotify.com/v1/me/top/artists?time_range=short_term&limit=10",
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!r.ok) throw new Error(`Spotify API error: ${r.status}`);
    const { items } = await r.json();

    const artists = items.map((a) => ({
      name: a.name,
      url: a.external_urls.spotify,
      image: a.images?.[0]?.url ?? null,
      genres: a.genres?.slice(0, 2) ?? [],
    }));

    // Cache at the edge for 1 hour, serve stale for a day while refreshing
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json({ artists });
  } catch (err) {
    console.error(err);
    res.status(500).json({ artists: [], error: "Could not load artists" });
  }
}
