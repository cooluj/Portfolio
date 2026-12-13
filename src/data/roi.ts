/**
 * "Roi" by Videoclub: a song that matters to Ujjawal (relayed by him, Dec 13). Played only through Spotify, never hosted here.
 * The exact track id is not known yet. While it is empty the tunnel links to a Spotify search; once it is set,
 * the Roi panel inserts the Spotify embed, and only after the visitor opens the panel (no third-party request before that).
 */
export const ROI_SPOTIFY_TRACK_ID = '';

export const roi = {
  title: 'Roi',
  artist: 'Videoclub',
  /** His words, kept plain. */
  line: 'A song I keep coming back to.',
  search: 'https://open.spotify.com/search/Roi%20Videoclub',
  embed: (id: string) => `https://open.spotify.com/embed/track/${encodeURIComponent(id)}?utm_source=generator&theme=0`,
  open: (id: string) => `https://open.spotify.com/track/${encodeURIComponent(id)}`,
};
