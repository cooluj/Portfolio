import * as T from 'three';
import { personalPanels } from './personalPanels';

/** One wall slot in the tunnel that shows a GIF loop: its instance matrix, ring spin, brightness and tunnel-local z. */
export type GifSlot = { matrix: T.Matrix4; spin: number; shade: number; z: number; gif: number };
type Gif = {
  src: string | null; posterUrl: string | null; mesh: T.InstancedMesh; material: T.ShaderMaterial; poster: T.Texture | null;
  video: HTMLVideoElement | null; live: T.VideoTexture | null; pending: boolean; zs: number[]; used: number;
};

/** The GIF loops that can be shown (read at runtime, so new entries in personalPanels are picked up). */
export const gifList = () => personalPanels.filter(p => p.poster || p.src);
/** How many of Ujjawal's GIF loops are listed. */
export function gifCount() { return gifList().length; }

/** Posters load once the camera is this close (tunnel units) to a slot ahead; farther slots are navy tiles in the fog. */
const POSTER_RANGE = 30;
/** At most this many paused loop videos keep their source and buffer; the least recently played are released. */
const KEEP = 6;

/**
 * Ujjawal's Pinterest GIF loops as tunnel wall screens, mixed into every ring.
 * One instanced mesh per GIF (every slot showing that GIF shares one texture), the same panel geometry and
 * shader as the project screens so they read as part of the tunnel. Each GIF starts as a navy tile, its poster
 * loads as the camera comes within range, and only the GIFs nearest the camera decode (at most `cap` at once),
 * each with one video element made on first use and released again when it has not played for a while.
 */
export class GifWalls {
  readonly group = new T.Group();
  private gifs: Gif[] = [];
  private loader = new T.TextureLoader();
  private placeholder = new T.DataTexture(new Uint8Array([16, 30, 66, 255]), 1, 1);

  constructor(geometry: T.BufferGeometry, makeMaterial: (map: T.Texture) => T.ShaderMaterial, slots: GifSlot[], base: string, still: boolean) {
    this.group.name = 'GIF walls';
    this.placeholder.needsUpdate = true;
    this.placeholder.colorSpace = T.SRGBColorSpace;
    const url = (s: string) => (/^https?:/.test(s) ? s : base + s.replace(/^\//, ''));
    gifList().forEach((panel, i) => {
      const mine = slots.filter(s => s.gif === i);
      if (!mine.length) return;
      const g = geometry.clone();
      const rect = new Float32Array(mine.length * 4), spin = new Float32Array(mine.length), shade = new Float32Array(mine.length);
      const material = makeMaterial(this.placeholder);
      const mesh = new T.InstancedMesh(g, material, mine.length);
      mesh.frustumCulled = false; mesh.name = `gif-${panel.id}`;
      mine.forEach((s, k) => { mesh.setMatrixAt(k, s.matrix); rect.set([0, 0, 1, 1], k * 4); spin[k] = s.spin; shade[k] = s.shade; });
      g.setAttribute('atlasRect', new T.InstancedBufferAttribute(rect, 4));
      g.setAttribute('spin', new T.InstancedBufferAttribute(spin, 1));
      g.setAttribute('shade', new T.InstancedBufferAttribute(shade, 1));
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
      this.gifs.push({ src: panel.src && !still ? url(panel.src) : null, posterUrl: panel.poster ? url(panel.poster) : null, mesh, material, poster: null, video: null, live: null, pending: false, zs: mine.map(s => s.z), used: 0 });
    });
  }

  /**
   * cameraZ is tunnel-local. Loads the posters of slots within range ahead, plays the `cap` GIFs with a slot
   * nearest ahead of the camera (within `range`) and pauses the rest; cap 0 pauses everything. Returns how many are playing.
   */
  update(cameraZ: number, cap: number, range: number) {
    const now = performance.now();
    let chosen: Gif[] = [];
    const ranked: { gif: Gif; d: number }[] = [];
    for (const gif of this.gifs) {
      let best = Infinity, ahead = Infinity;
      for (const z of gif.zs) {
        const d = cameraZ - z;
        if (d > -1.5) ahead = Math.min(ahead, d);
        if (d > -1.5 && d < range) best = Math.min(best, Math.abs(d - 3));
      }
      if (!gif.poster && gif.posterUrl && ahead < POSTER_RANGE) this.loadPoster(gif);
      if (cap > 0 && gif.src && best < Infinity) ranked.push({ gif, d: best });
    }
    if (cap > 0) chosen = ranked.sort((a, b) => a.d - b.d).slice(0, cap).map(r => r.gif);
    let playing = 0;
    for (const gif of this.gifs) {
      if (chosen.includes(gif)) {
        const v = this.videoFor(gif);
        gif.used = now;
        if (v.paused && !gif.pending) { gif.pending = true; v.play().then(() => { gif.pending = false; }).catch(() => { gif.pending = false; }); }
        playing++;
      } else if (gif.video && !gif.video.paused) gif.video.pause();
    }
    // Phones cap live media players: keep only the most recently played few, release the others to their poster.
    // A paused loop keeps its last frame for a while (it may come back into range); past KEEP spare players, or
    // after 8 s unused, it goes back to its poster.
    const held = this.gifs.filter(g => g.video && !chosen.includes(g)).sort((a, b) => b.used - a.used);
    held.forEach((gif, i) => { if (i >= KEEP || now - gif.used > 8000) this.release(gif); });
    return playing;
  }

  private loadPoster(gif: Gif) {
    gif.poster = this.loader.load(gif.posterUrl!, t => {
      if (!gif.live && gif.material.uniforms) gif.material.uniforms.uMap.value = t;
    }, undefined, () => { /* poster failed: the slot stays a navy tile until its loop shows a frame */ });
    gif.poster.colorSpace = T.SRGBColorSpace;
  }

  private release(gif: Gif) {
    const v = gif.video; if (!v) return;
    v.pause(); v.removeAttribute('src'); v.load();
    gif.video = null; gif.pending = false;
    if (gif.live) { gif.live.dispose(); gif.live = null; }
    gif.material.uniforms.uMap.value = gif.poster ?? this.placeholder;
  }

  private videoFor(gif: Gif) {
    if (gif.video) return gif.video;
    const v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.disableRemotePlayback = true;
    v.src = gif.src!;
    // The poster stays until the loop has a decoded frame on screen (not just 'playing', which can come before
    // the first frame and show black); after a pause the last frame stays (still a GIF frame).
    const swap = () => {
      if (gif.video !== v || gif.live || !v.videoWidth) return;
      gif.live = new T.VideoTexture(v); gif.live.colorSpace = T.SRGBColorSpace;
      gif.material.uniforms.uMap.value = gif.live;
    };
    const rvfc = (v as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number }).requestVideoFrameCallback;
    v.addEventListener('playing', () => {
      if (gif.live) return;
      if (rvfc) rvfc.call(v, swap);
      else { const tick = () => { if (v.currentTime > 0) { v.removeEventListener('timeupdate', tick); swap(); } }; v.addEventListener('timeupdate', tick); }
    });
    gif.video = v;
    return v;
  }

  pause() { for (const gif of this.gifs) if (gif.video && !gif.video.paused) gif.video.pause(); }

  dispose() {
    for (const gif of this.gifs) {
      if (gif.video) { gif.video.pause(); gif.video.removeAttribute('src'); gif.video.load(); }
      gif.live?.dispose(); gif.poster?.dispose(); gif.material.dispose(); gif.mesh.geometry.dispose(); gif.mesh.dispose();
    }
    this.placeholder.dispose();
    this.gifs = [];
    this.group.removeFromParent();
  }
}
