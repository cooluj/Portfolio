import * as T from 'three';
import { caseStudies } from '../../data/work';

/**
 * Film loop per project: public/videos/<slug>-loop-960.mp4 with <slug>-loop-poster.webp, unless listed here.
 * Superpowr's window plays its own cut of the loop without the grey "before" stage and the dimmed stretch
 * (superpowr-pop-960.mp4: 0 to 2.95 s, 4.55 to 7.2 s and 9.45 to 10 s of superpowr-loop-960.mp4).
 * stills: a project shown as an image instead of a film (none at the moment).
 */
const films: Record<string, string> = { superpowr: 'videos/superpowr-pop-960.mp4' };
const stills: Record<string, string> = {};
const ASPECT = 1.6;
/** The part of each film frame that holds the product (left, top, right, bottom as shares): the films sit on a dark stage. */
const content: Record<string, [number, number, number, number]> = {
  eventully: [0.07, 0.047, 0.93, 0.952],
  superpowr: [0.049, 0.1, 0.951, 0.9],
  painsights: [0.069, 0.034, 0.931, 0.966],
  artisancrafts: [0.042, 0.02, 0.958, 0.98],
};
/** Per-film grade: shadows lifted toward navy (dark grey photos read as part of the blue scene) and a contrast lift. */
const grades: Record<string, [number, number]> = {
  'hands-free-reading': [1, 1.05],
  painsights: [0.35, 1.18],
};
/** Cover-fit a content rect of a source with aspect a into the window, anchored to the top. Returns uv offset and size. */
function crop(a: number, [x0, y0, x1, y1]: [number, number, number, number], out: T.Vector4) {
  let w = x1 - x0, h = y1 - y0;
  if ((w * a) / h > ASPECT) { const nw = (h * ASPECT) / a; x0 += (w - nw) / 2; w = nw; } else h = (w * a) / ASPECT;
  return out.set(x0, 1 - (y0 + h), w, h);
}
const FRAME = new T.Color(0x8cbcff);

const vertex = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const fragment = /* glsl */`
uniform sampler2D uMap;
uniform float uReady;
uniform float uAlpha;
uniform vec4 uCrop;
uniform vec2 uSize;
uniform vec3 uFrame;
uniform vec2 uGrade;
varying vec2 vUv;
void main() {
  vec2 e = min(vUv, 1.0 - vUv) * uSize;
  float edge = min(e.x, e.y);
  float w = fwidth(edge) * 0.75;
  vec3 tex = texture2D(uMap, uCrop.xy + vUv * uCrop.zw).rgb;
  tex = pow(tex, vec3(uGrade.y));
  float luma = dot(tex, vec3(0.299, 0.587, 0.114));
  vec3 navy = vec3(0.3, 0.52, 1.0) * luma * 1.15 + vec3(0.008, 0.02, 0.06);
  tex = mix(tex, navy, uGrade.x * (1.0 - smoothstep(0.3, 0.85, luma)));
  vec3 col = mix(vec3(0.025, 0.035, 0.06), tex, uReady);
  // A thin bright frame, a dark hairline inside it, then the live preview.
  float gap = 1.0 - smoothstep(0.019 - w, 0.019 + w, edge);
  float frame = 1.0 - smoothstep(0.011 - w, 0.011 + w, edge);
  col = mix(col, vec3(0.01, 0.014, 0.03), gap);
  col = mix(col, uFrame, frame);
  gl_FragColor = vec4(col, uAlpha);
  #include <colorspace_fragment>
}`;

/** A soft rectangle (shadow or glow) whose inner rect matches the window; pad is the margin as a share of the plane. */
function softRect(color: string, blur: number, stroke: boolean) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 224;
  const g = c.getContext('2d')!;
  const x = 60, y = 52, w = c.width - 120, h = c.height - 104;
  g.shadowColor = color; g.shadowBlur = blur; g.shadowOffsetX = 2000;
  if (stroke) { g.lineWidth = 6; g.strokeStyle = color; g.strokeRect(x - 2000, y, w, h); g.strokeRect(x - 2000, y, w, h); }
  else { g.fillStyle = color; g.fillRect(x - 2000, y, w, h); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return { texture: t, scale: new T.Vector2(c.width / w, c.height / h) };
}

export type PopPose = { position: T.Vector3; quaternion: T.Quaternion; width: number };
type Item = {
  slug: string; root: T.Group; material: T.ShaderMaterial; shadow: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>; glow: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
  poster: T.Texture | null; film: string | null; video: HTMLVideoElement | null; live: T.VideoTexture | null; pending: boolean; amount: number;
};

/**
 * The case-study preview windows (the reel's pop-up): one framed window per project that floats forward
 * in the middle of the view, playing that project's film loop. One decoder per window, created on first use;
 * only the window in front plays, the rest hold their poster.
 */
export class PopWindows {
  readonly group = new T.Group();
  private items: Item[] = [];
  private plane = new T.PlaneGeometry(ASPECT, 1);
  private owned: { dispose(): void }[] = [];
  private playing = -1;

  constructor(private base: string, still: boolean) {
    this.group.name = 'Case study windows';
    const shadowTex = softRect('rgba(0,0,0,0.92)', 34, false), glowTex = softRect('rgba(90,150,255,1)', 18, true);
    this.owned.push(this.plane, shadowTex.texture, glowTex.texture);
    const loader = new T.TextureLoader();
    caseStudies.forEach(c => {
      const material = new T.ShaderMaterial({
        vertexShader: vertex, fragmentShader: fragment, transparent: true, toneMapped: false,
        uniforms: { uMap: { value: null }, uReady: { value: 0 }, uAlpha: { value: 1 }, uCrop: { value: new T.Vector4(0, 0, 1, 1) }, uSize: { value: new T.Vector2(ASPECT, 1) }, uFrame: { value: FRAME }, uGrade: { value: new T.Vector2(...(grades[c.slug] ?? [0, 1])) } },
      });
      const root = new T.Group(); root.visible = false;
      const window = new T.Mesh(this.plane, material); window.renderOrder = 3; window.name = `pop-${c.slug}`; window.userData.slug = c.slug;
      const shadow = new T.Mesh(this.plane, new T.MeshBasicMaterial({ map: shadowTex.texture, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
      shadow.scale.set(shadowTex.scale.x, shadowTex.scale.y, 1); shadow.position.set(0.09, -0.12, -0.12); shadow.renderOrder = 2;
      const glow = new T.Mesh(this.plane, new T.MeshBasicMaterial({ map: glowTex.texture, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: T.AdditiveBlending }));
      glow.scale.set(glowTex.scale.x, glowTex.scale.y, 1); glow.position.z = -0.01; glow.renderOrder = 2;
      root.add(shadow, glow, window);
      this.group.add(root);
      const image = stills[c.slug];
      const poster = image ?? `videos/${c.slug}-loop-poster.webp`;
      const item: Item = { slug: c.slug, root, material, shadow, glow, poster: null, film: image || still ? null : films[c.slug] ?? `videos/${c.slug}-loop-960.mp4`, video: null, live: null, pending: false, amount: 0 };
      item.poster = loader.load(this.base + poster, t => {
        const img = t.image as { width: number; height: number };
        // Cover fit, anchored to the top (the head of the page is what reads at a glance).
        crop(img.width / Math.max(1, img.height), content[c.slug] ?? [0, 0, 1, 1], material.uniforms.uCrop.value);
        if (!item.live) { material.uniforms.uMap.value = t; material.uniforms.uReady.value = 1; }
      });
      item.poster.colorSpace = T.SRGBColorSpace;
      this.items.push(item);
      this.owned.push(material, shadow.material, glow.material);
    });
  }

  get count() { return this.items.length; }

  /** Place window i; amount 0 hides it, 1 is fully forward. pose.width is the window's world width. */
  place(i: number, pose: PopPose, amount: number, alpha = 1) {
    const item = this.items[i]; if (!item) return;
    item.amount = amount;
    item.root.visible = amount > 0.002 && alpha > 0.002;
    if (!item.root.visible) return;
    item.root.position.copy(pose.position); item.root.quaternion.copy(pose.quaternion); item.root.scale.setScalar(pose.width / ASPECT);
    item.material.uniforms.uAlpha.value = alpha;
    item.material.depthWrite = alpha > 0.98;
    item.shadow.material.opacity = 0.75 * alpha * T.MathUtils.smoothstep(amount, 0.1, 0.8);
    item.glow.material.opacity = 0.55 * alpha * T.MathUtils.smoothstep(amount, 0.2, 0.9);
  }

  hide() { for (const item of this.items) { item.root.visible = false; item.amount = 0; } }

  /** Play only window i (or none with -1). The video element and its texture are made on first use. */
  play(i: number) {
    this.playing = i;
    this.items.forEach((item, k) => {
      if (k === i && item.film) {
        if (!item.video) {
          const v = document.createElement('video');
          v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
          v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.disableRemotePlayback = true;
          v.src = this.base + item.film;
          // The poster stays until a decoded frame is ready ('playing' can come before the first frame).
          const swap = () => {
            if (item.live || !v.videoWidth) return;
            item.live = new T.VideoTexture(v); item.live.colorSpace = T.SRGBColorSpace;
            item.material.uniforms.uMap.value = item.live; item.material.uniforms.uReady.value = 1;
          };
          const rvfc = (v as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number }).requestVideoFrameCallback;
          v.addEventListener('playing', () => { if (!item.live) { if (rvfc) rvfc.call(v, swap); else swap(); } });
          item.video = v;
        }
        const v = item.video;
        if (v.paused && !item.pending) { item.pending = true; v.play().then(() => { item.pending = false; }).catch(() => { item.pending = false; }); }
      } else if (item.video && !item.video.paused) item.video.pause();
    });
  }

  pauseAll() { if (this.playing !== -1 || this.items.some(i => i.video && !i.video.paused)) this.play(-1); }

  /** The slug of the frontmost visible window under the ray, if any. */
  hit(ray: T.Raycaster) {
    const meshes = this.items.filter(i => i.root.visible && i.amount > 0.5).map(i => i.root.children[2]);
    const [first] = ray.intersectObjects(meshes, false);
    return first ? (first.object.userData.slug as string) : null;
  }

  dispose() {
    for (const item of this.items) {
      if (item.video) { item.video.pause(); item.video.removeAttribute('src'); item.video.load(); }
      item.live?.dispose(); item.poster?.dispose();
    }
    this.owned.forEach(o => o.dispose());
    this.items = [];
    this.group.removeFromParent();
  }
}
