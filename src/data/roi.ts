/**
 * "Roi" by Videoclub: a song that matters to Ujjawal (relayed by him, Dec 13).
 * The sound of the tunnel hero is his own instrumental of it, slowed and reverbed, hosted here at his request
 * (public/audio/roi-instrumental-loop.m4a, played quietly as a loop by src/visuals/gallery/tunnelAudio.ts).
 * Spotify is only a link: the exact track id is not known yet, so while it is empty the panel links to a Spotify search.
 * Once it is set, the panel inserts the Spotify embed, and only after the visitor opens the panel (no Spotify request before that).
 */
export const ROI_SPOTIFY_TRACK_ID = '';

export const roi = {
  title: 'Roi',
  artist: 'Videoclub',
  /** His words, kept plain. */
  line: 'A song I keep coming back to.',
  /** What plays on the page. */
  note: 'Playing here as an instrumental, slowed and reverbed.',
  search: 'https://open.spotify.com/search/Roi%20Videoclub',
  embed: (id: string) => `https://open.spotify.com/embed/track/${encodeURIComponent(id)}?utm_source=generator&theme=0`,
  open: (id: string) => `https://open.spotify.com/track/${encodeURIComponent(id)}`,
};
