/**
 * Personal panels between the case-study clusters in the tunnel (Ujjawal's idea; picks made by Muse, Dec 13).
 * Assets: GIFs Ujjawal picked on Pinterest (his call: personal, non-commercial use), converted to muted MP4 loops.
 * Contract: src = muted loop (mp4, 480x300, about 5 s, at most about 600 KB), poster = still WebP used for
 * reduced motion and before playback. afterProject: the case-study cluster this panel follows in the tunnel
 * ('intro' = at the mouth of the tunnel, before the first cluster).
 */
export type PersonalPanel = { id: string; label: string; src: string | null; poster: string | null; credit: string; afterProject: string; mobile: boolean };
/** Ujjawal's own Pinterest picks (Dec 13), converted to small muted loops. Two in one gap sit on opposite walls. */
export const personalPanels: PersonalPanel[] = [
  { id: 'earth-limb', label: 'Above the Earth', src: 'videos/tunnel/pins/earth-limb.mp4', poster: 'videos/tunnel/pins/earth-limb-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'intro', mobile: true },
  { id: 'shooting-star', label: 'Shooting star', src: 'videos/tunnel/pins/shooting-star.mp4', poster: 'videos/tunnel/pins/shooting-star-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'intro', mobile: false },
  { id: 'moon-clouds', label: 'Moon over clouds', src: 'videos/tunnel/pins/moon-clouds.mp4', poster: 'videos/tunnel/pins/moon-clouds-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'eventully', mobile: true },
  { id: 'freeway-light-trails', label: 'Light trails', src: 'videos/tunnel/pins/freeway-light-trails.mp4', poster: 'videos/tunnel/pins/freeway-light-trails-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'superpowr', mobile: false },
  { id: 'purple-car-night', label: 'Night drive', src: 'videos/tunnel/pins/purple-car-night.mp4', poster: 'videos/tunnel/pins/purple-car-night-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'painsights', mobile: true },
  { id: 'rural-sunset-drive', label: 'Sunset drive', src: 'videos/tunnel/pins/rural-sunset-drive.mp4', poster: 'videos/tunnel/pins/rural-sunset-drive-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'hands-free-reading', mobile: false },
  { id: 'orange-haze', label: 'Orange haze', src: 'videos/tunnel/pins/orange-haze.mp4', poster: 'videos/tunnel/pins/orange-haze-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'artisancrafts', mobile: true },
];
