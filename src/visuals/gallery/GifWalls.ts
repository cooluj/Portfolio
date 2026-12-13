import * as T from 'three';
import { personalPanels } from './personalPanels';

/** One wall slot in the tunnel that shows a GIF loop: its instance matrix, ring spin, brightness and tunnel-local z. */
export type GifSlot = { matrix: T.Matrix4; spin: number; shade: number; z: number; gif: number };
type Gif = { src: string | null; mesh: T.InstancedMesh; material: T.ShaderMaterial; poster: T.Texture | null; video: HTMLVideoElement | null; live: T.VideoTexture | null; pending: boolean; zs: number[] };

/** How many of Ujjawal's GIF loops are listed (read at runtime, so new entries are picked up). */
export function gifCount() { return personalPanels.filter(p => p.poster || p.src).length; }

/**
 * Ujjawal's Pinterest GIF loops as tunnel wall screens, mixed into every ring between the case-study screens.
 * One instanced mesh per GIF (every slot showing that GIF shares one texture), the same panel geometry and
 * shader as the project screens so they read as part of the tunnel. Poster first; only the GIFs nearest
 * the camera decode (at most `cap` at once), each with one video element made on first use.
 */
export class GifWalls {
  readonly group = new T.Group();
  private gifs: Gif[] = [];
  private placeholder = new T.DataTexture(new Uint8Array([10, 14, 24, 255]), 1, 1);

  constructor(geometry: T.BufferGeometry, makeMaterial: (map: T.Texture) => T.ShaderMaterial, slots: GifSlot[], base: string, still: boolean) {
    this.group.name = 'GIF walls';
    this.placeholder.needsUpdate = true;
    const list = personalPanels.filter(p => p.poster || p.src);
    const url = (s: string) => (/^https?:/.test(s) ? s : base + s.replace(/^\//, ''));
    const loader = new T.TextureLoader();
    list.forEach((panel, i) => {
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
      const gif: Gif = { src: panel.src && !still ? url(panel.src) : null, mesh, material, poster: null, video: null, live: null, pending: false, zs: mine.map(s => s.z) };
      // A panel stays hidden (the starfield shows through) until it has a real picture: its poster, or the first
      // decoded frame of its loop. Never a black square while a poster is on its way, and never one if it fails.
      mesh.visible = false;
      if (panel.poster) {
        gif.poster = loader.load(url(panel.poster), t => {
          if (!gif.live) material.uniforms.uMap.value = t;
          mesh.visible = true;
        }, undefined, () => { /* poster failed: the panel stays hidden until its loop shows a frame */ });
        gif.poster.colorSpace = T.SRGBColorSpace;
      }
      this.gifs.push(gif);
    });
  }

  /**
   * cameraZ is tunnel-local. Plays the `cap` GIFs with a slot nearest ahead of the camera (within `range`),
   * pauses the rest; cap 0 pauses everything. Returns how many are playing.
   */
  update(cameraZ: number, cap: number, range: number) {
    let chosen: Gif[] = [];
    if (cap > 0) {
      const ranked: { gif: Gif; d: number }[] = [];
      for (const gif of this.gifs) {
        if (!gif.src) continue;
        let best = Infinity;
        for (const z of gif.zs) { const d = cameraZ - z; if (d > -1.5 && d < range) best = Math.min(best, Math.abs(d - 3)); }
        if (best < Infinity) ranked.push({ gif, d: best });
      }
      chosen = ranked.sort((a, b) => a.d - b.d).slice(0, cap).map(r => r.gif);
    }
    let playing = 0;
    for (const gif of this.gifs) {
      if (chosen.includes(gif)) {
        const v = this.videoFor(gif);
        if (v.paused && !gif.pending) { gif.pending = true; v.play().then(() => { gif.pending = false; }).catch(() => { gif.pending = false; }); }
        playing++;
      } else if (gif.video && !gif.video.paused) gif.video.pause();
    }
    return playing;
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
      if (gif.live || !v.videoWidth) return;
      gif.live = new T.VideoTexture(v); gif.live.colorSpace = T.SRGBColorSpace;
      gif.material.uniforms.uMap.value = gif.live;
      gif.mesh.visible = true;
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

  pause() { this.update(0, 0, 0); }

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
