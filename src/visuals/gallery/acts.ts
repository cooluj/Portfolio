/**
 * The hero's scroll story, shared by the engine (camera) and the DOM layer (title cards).
 * Progress p runs 0 to 1 over the whole hero section.
 * ring: outside a ring of project screens floating in a starfield.
 * tunnel: fly into the ring and through a tunnel of real screens toward the ember core.
 * gallery: arrive in the curved gallery; the five project stops share this range equally.
 */
export const ACTS = {
  ring: [0, 0.12],
  tunnel: [0.12, 0.38],
  gallery: [0.38, 1],
} as const;

export type Act = keyof typeof ACTS;

export function actAt(p: number): { act: Act; local: number } {
  for (const act of ['ring', 'tunnel', 'gallery'] as const) {
    const [a, b] = ACTS[act];
    if (p < b || act === 'gallery') return { act, local: Math.min(1, Math.max(0, (p - a) / (b - a))) };
  }
  return { act: 'gallery', local: 1 };
}
