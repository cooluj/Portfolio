/**
 * Ujjawal's controls for the "On repeat this month" row (Spotify top artists).
 * Spotify chooses the artists and their photos and can change them any time, so this file decides what shows.
 * Names are matched without regard to case or accents.
 */
export const topArtistsPrefs = {
  /** How many artists to show at most (Spotify is asked for 20, so up to 20 after hidden ones are removed). */
  max: 12,
  /** Show Spotify's artist photos. false shows every artist as a lettered circle instead. */
  photos: true,
  /** Artists shown with a lettered circle instead of their Spotify photo (photo not portfolio-safe). */
  noPhoto: [] as string[],
  /** Artists never shown, whatever he has been playing. */
  hide: ['Logic', 'Adèle Castillon'] as string[],
};
