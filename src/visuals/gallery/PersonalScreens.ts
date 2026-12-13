import * as T from 'three';
import { caseStudies } from '../../data/work';
import { personalPanels, type PersonalPanel } from './personalPanels';

const vertex = /* glsl */`
varying vec2 vUv;
varying float vDepth;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const fragment = /* glsl */`
uniform sampler2D uMap;
uniform vec2 uPanel;
uniform float uFade;
uniform float uReady;
varying vec2 vUv;
varying float vDepth;
void main() {
  vec3 tex = texture2D(uMap, vec2(1.0 - vUv.x, vUv.y)).rgb;
  vec2 e = min(vUv, 1.0 - vUv) * uPanel;
  float edge = min(e.x, e.y);
  vec3 col = mix(vec3(0.012, 0.016, 0.026), tex * 0.8, smoothstep(0.03, 0.06, edge) * uReady);
  col += vec3(0.10, 0.16, 0.30) * (1.0 - smoothstep(0.0, 0.03, edge)) * 0.6;
  if (gl_FrontFacing) col = vec3(0.004, 0.005, 0.009);
  col *= mix(0.08, 1.0, exp(-vDepth * uFade));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

type Item = { panel: PersonalPanel; z: number; material: T.ShaderMaterial; poster: T.Texture | null; video: HTMLVideoElement | null; live: T.VideoTexture | null; pending: boolean };

/**
 * Ujjawal's personal panels: one at the tunnel mouth and one after each case-study cluster.
 * Smaller and dimmer than the project screens, fixed to the wall (they do not turn with the rings),
 * poster first, and at most two loops playing, only while the camera is flying past in the tunnel act.
 */
export class PersonalScreens {
  readonly group = new T.Group();
  private items: Item[] = [];
  private geometry: T.CylinderGeometry | null = null;

  constructor(opts: { radius: number; arc: number; height: number; stretches: number[]; pitch: number; small: boolean; still: boolean; base: string }) {
    const list = personalPanels.filter(p => (opts.small ? p.mobile : true) && (p.poster || p.src));
    if (!list.length) return;
    const r = opts.radius - 0.3, arc = (opts.arc * 0.7 * opts.radius) / r, h = opts.height * 0.7;
    this.geometry = new T.CylinderGeometry(r, r, h, 8, 1, true, -arc / 2, arc);
    this.geometry.rotateX(-Math.PI / 2);
    const url = (s: string) => (/^https?:/.test(s) ? s : opts.base + s.replace(/^\//, ''));
    const loader = new T.TextureLoader();
    list.forEach((panel, i) => {
      const cluster = panel.afterProject === 'intro' ? -1 : caseStudies.findIndex(c => c.slug === panel.afterProject);
      if (panel.afterProject !== 'intro' && cluster < 0) return;
      const last = opts.stretches.length - 1;
      const z = cluster < 0 ? opts.stretches[0] - opts.pitch * 0.5 : cluster + 1 >= last ? opts.stretches[last] + opts.pitch * 1.5 : opts.stretches[cluster + 1];
      const material = new T.ShaderMaterial({
        vertexShader: vertex, fragmentShader: fragment, side: T.DoubleSide, toneMapped: false,
        uniforms: { uMap: { value: null }, uPanel: { value: new T.Vector2(r * arc, h) }, uFade: { value: 0.048 }, uReady: { value: 0 } },
      });
      const item: Item = { panel, z, material, poster: null, video: null, live: null, pending: false };
      if (panel.poster) item.poster = loader.load(url(panel.poster), t => { if (!item.live) { material.uniforms.uMap.value = t; material.uniforms.uReady.value = 1; } });
      if (item.poster) item.poster.colorSpace = T.SRGBColorSpace;
      if (panel.src && !opts.still) {
        const v = document.createElement('video');
        v.src = url(panel.src); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none'; v.crossOrigin = 'anonymous';
        v.addEventListener('playing', () => {
          if (item.live) return;
          item.live = new T.VideoTexture(v); item.live.colorSpace = T.SRGBColorSpace;
          material.uniforms.uMap.value = item.live; material.uniforms.uReady.value = 1;
        }, { once: true });
        item.video = v;
      }
      const mesh = new T.Mesh(this.geometry!, material);
      // Alternate sides, a little above the horizon, so each one passes beside the camera rather than ahead of it.
      mesh.rotation.z = (i % 2 ? 1 : -1) * 1.32; mesh.position.z = z;
      this.group.add(mesh);
      this.items.push(item);
    });
  }

  /** cameraZ is tunnel-local; active only during the tunnel act with motion allowed. */
  update(cameraZ: number, active: boolean) {
    const near = active ? this.items.filter(i => i.video && cameraZ - i.z > -2 && cameraZ - i.z < 16).sort((a, b) => Math.abs(cameraZ - a.z) - Math.abs(cameraZ - b.z)).slice(0, 2) : [];
    for (const item of this.items) {
      const v = item.video; if (!v) continue;
      if (near.includes(item)) {
        if (v.paused && !item.pending) { item.pending = true; v.preload = 'auto'; v.play().then(() => { item.pending = false; }).catch(() => { item.pending = false; }); }
      } else if (!v.paused) v.pause();
    }
  }

  dispose() {
    for (const item of this.items) {
      if (item.video) { item.video.pause(); item.video.removeAttribute('src'); item.video.load(); }
      item.live?.dispose(); item.poster?.dispose(); item.material.dispose();
    }
    this.geometry?.dispose();
    this.items = [];
  }
}
