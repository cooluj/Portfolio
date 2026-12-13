/**
 * Personal panels between the case-study clusters in the tunnel (Ujjawal's idea; picks made by Muse, Dec 13).
 * Assets: GIFs Ujjawal picked on Pinterest (his call: personal, non-commercial use), converted to muted MP4 loops.
 * Contract: src = muted loop (mp4, 480x300, about 5 s, at most about 600 KB), poster = still WebP used for
 * reduced motion and before playback. afterProject: the case-study cluster this panel follows in the tunnel
 * ('intro' = at the mouth of the tunnel, before the first cluster).
 */
export type PersonalPanel = { id: string; label: string; src: string | null; poster: string | null; credit: string; afterProject: string; mobile: boolean };
/** Ujjawal's Pinterest picks (Dec 13) plus three original loops; a pair in every gap, on opposite walls, beside the case studies. */
export const personalPanels: PersonalPanel[] = [
  { id: 'earth-limb', label: 'Above the Earth', src: 'videos/tunnel/pins/earth-limb.mp4', poster: 'videos/tunnel/pins/earth-limb-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'intro', mobile: true },
  { id: 'space-walk', label: 'Drifting through space', src: 'videos/tunnel/pins/space-walk.mp4', poster: 'videos/tunnel/pins/space-walk-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'intro', mobile: true },
  { id: 'moon-clouds', label: 'Moon over clouds', src: 'videos/tunnel/pins/moon-clouds.mp4', poster: 'videos/tunnel/pins/moon-clouds-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'eventully', mobile: true },
  { id: 'shooting-star', label: 'Shooting star', src: 'videos/tunnel/pins/shooting-star.mp4', poster: 'videos/tunnel/pins/shooting-star-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'eventully', mobile: false },
  { id: 'freeway-light-trails', label: 'Light trails', src: 'videos/tunnel/pins/freeway-light-trails.mp4', poster: 'videos/tunnel/pins/freeway-light-trails-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'superpowr', mobile: false },
  { id: 'night-waterfront', label: 'Lake Union', src: 'videos/tunnel/night-waterfront.mp4', poster: 'videos/tunnel/night-waterfront-poster.webp', credit: 'Photo: Ujjawal', afterProject: 'superpowr', mobile: false },
  { id: 'purple-car-night', label: 'Pixel night drive', src: 'videos/tunnel/pins/purple-car-night.mp4', poster: 'videos/tunnel/pins/purple-car-night-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'painsights', mobile: true },
  { id: 'color-burst', label: 'Color burst', src: 'videos/tunnel/pins/color-burst.mp4', poster: 'videos/tunnel/pins/color-burst-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'painsights', mobile: false },
  { id: 'rural-sunset-drive', label: 'Sunset drive', src: 'videos/tunnel/pins/rural-sunset-drive.mp4', poster: 'videos/tunnel/pins/rural-sunset-drive-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'hands-free-reading', mobile: false },
  { id: 'comet-sky', label: 'Comet sky', src: 'videos/tunnel/comet-sky.mp4', poster: 'videos/tunnel/comet-sky-poster.webp', credit: 'Original generated loop', afterProject: 'hands-free-reading', mobile: false },
  { id: 'orange-haze', label: 'Orange haze', src: 'videos/tunnel/pins/orange-haze.mp4', poster: 'videos/tunnel/pins/orange-haze-poster.webp', credit: 'GIF from Pinterest, picked by Ujjawal', afterProject: 'artisancrafts', mobile: true },
  { id: 'space-tesseract', label: 'Tesseract', src: 'videos/tunnel/space-tesseract.mp4', poster: 'videos/tunnel/space-tesseract-poster.webp', credit: 'Original generated loop', afterProject: 'artisancrafts', mobile: false },
  { id: 'desk-rain', label: 'Rain on the window', src: 'videos/tunnel/desk-rain.mp4', poster: 'videos/tunnel/desk-rain-poster.webp', credit: 'Original generated loop', afterProject: 'eventully', mobile: false },
  { id: 'night-drive', label: 'Night street', src: 'videos/tunnel/night-drive.mp4', poster: 'videos/tunnel/night-drive-poster.webp', credit: 'Original generated loop', afterProject: 'painsights', mobile: false },
  { id: 'wheat-field', label: 'Golden hour', src: 'videos/tunnel/wheat-field.mp4', poster: 'videos/tunnel/wheat-field-poster.webp', credit: 'Original generated loop', afterProject: 'artisancrafts', mobile: false },
];
