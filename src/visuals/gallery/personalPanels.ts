/**
 * Personal panels between the case-study clusters in the tunnel (Ujjawal's idea; picks made by Muse, Dec 13).
 * Every asset is an original generated loop or Ujjawal's own photo: no film stills, no copied art.
 * Contract: src = muted loop (mp4, 480x300, about 5 s, at most about 600 KB), poster = still WebP used for
 * reduced motion and before playback. afterProject: the case-study cluster this panel follows in the tunnel
 * ('intro' = at the mouth of the tunnel, before the first cluster).
 */
export type PersonalPanel = { id: string; label: string; src: string | null; poster: string | null; credit: string; afterProject: string; mobile: boolean };
export const personalPanels: PersonalPanel[] = [];
