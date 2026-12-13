import * as T from 'three';
import { caseStudies } from '../../data/work';
import { tunnelTextures } from './tunnelTextures';
import { GifWalls, gifCount, type GifSlot } from './GifWalls';

/** Images already in public/images/gallery, used only if the tunnel texture list is empty. */
const fallback: Record<string, string[]> = {
  eventully: ['eventully-landing.webp', 'eventully-directory.webp', 'clubly-survey.webp'],
  superpowr: ['superpowr-dark.webp', 'superpowr-landing-after.webp', 'superpowr-landing-before.webp'],
  painsights: ['painsights-scan.webp', 'painsights-queue.webp', 'painsights-team.webp'],
  'hands-free-reading': ['ebook-ceiling-projection.webp', 'ebook-control-setup.webp', 'ebook-reading-environment.webp'],
  artisancrafts: ['artisan-cover.webp', 'artisan-product.webp', 'artisan-checkout.webp'],
};

const R = 4.2;              // inner radius of the tunnel
const K = 12;               // panels per ring
const H = 1.24;             // panel height along the axis
const PITCH = 1.36;         // ring spacing (H plus a thin dark gap)
const ARC = (Math.PI * 2) / K - 0.034;
// The mouth flares into a funnel: bigger rings whose screens tilt toward the viewer, like a galaxy disc around the opening.
const BELL = [2.5, 1.95, 1.5, 1.18];
const TILT = [1.05, 0.72, 0.42, 0.18];
const PER_PROJECT = 5;
const CORE_DEEP = new T.Color(0x0b2fd0);

const vertex = /* glsl */`
attribute vec4 atlasRect;
attribute float spin;
attribute float shade;
uniform float uTime;
varying vec2 vUv;
varying vec2 vAtlas;
varying float vShade;
varying float vDepth;
varying float vZ;
void main() {
  vUv = uv;
  vAtlas = atlasRect.xy + vec2(1.0 - uv.x, uv.y) * atlasRect.zw;
  vec4 p = instanceMatrix * vec4(position, 1.0);
  float a = spin * uTime;
  float c = cos(a), s = sin(a);
  p.xy = mat2(c, s, -s, c) * p.xy;
  vZ = p.z;
  vec4 mv = modelViewMatrix * p;
  vDepth = -mv.z;
  vShade = shade;
  gl_Position = projectionMatrix * mv;
}`;

const fragment = /* glsl */`
uniform sampler2D uMap;
uniform vec3 uCore;
uniform float uCoreZ;
uniform vec2 uPanel;
uniform float uFade;
uniform float uNear;
uniform float uDim;
uniform float uDimZ;
varying vec2 vUv;
varying vec2 vAtlas;
varying float vShade;
varying float vDepth;
varying float vZ;
void main() {
  vec2 e = min(vUv, 1.0 - vUv) * uPanel;
  float edge = min(e.x, e.y);
  float w = fwidth(edge);
  // Far rings: the bezel and its glow melt into the screen and the capture softens, so they do not alias into pinstripes.
  float far = smoothstep(uNear + 10.0, uNear + 30.0, vDepth);
  vec3 tex = texture2D(uMap, vAtlas, far * 1.5).rgb;
  float bezel = mix(smoothstep(0.035 - w, 0.07 + w, edge), 1.0, far * 0.85);
  vec3 col = mix(vec3(0.012, 0.016, 0.026), tex * vShade, bezel);
  col += vec3(0.10, 0.16, 0.30) * (1.0 - smoothstep(0.0, 0.035 + w, edge)) * 0.6 * (1.0 - far);
  float near = smoothstep(uCoreZ + 16.0, uCoreZ, vZ);
  // Full brightness near the camera (white captures stay white), dimmer with depth, and depth fogs to blue, not grey.
  col *= mix(1.0, 0.62, smoothstep(uNear + 6.0, uNear + 36.0, vDepth)) * (1.0 + 0.15 * near);
  col += uCore * near * near * 0.35;
  // Far rings settle into deep navy tiles before they shrink to slivers, so depth reads as rings, not pinstripes.
  float deep = smoothstep(uNear + 12.0, uNear + 30.0, vDepth);
  col = mix(col, vec3(0.02, 0.04, 0.1), deep * 0.82);
  // While a case-study window is up, the walls around it step back a little and lean blue, so the window leads.
  float dim = uDim * (1.0 - smoothstep(4.0, 9.0, abs(vZ - uDimZ)));
  float peak = max(max(col.r, col.g), col.b);
  col = mix(col, mix(col * 0.76, vec3(0.165, 0.31, 0.816) * peak, 0.2), dim);
  // The outside of the tube stays close to black (no core glow), so gaps between the flared rings read as space.
  if (gl_FrontFacing) col = vec3(0.0015, 0.002, 0.0035) + vec3(0.01, 0.018, 0.045) * (1.0 - smoothstep(0.0, 0.04, edge));
  float fog = exp(-max(vDepth - uNear, 0.0) * uFade);
  col = mix(uCore * 0.03, col, mix(0.06, 1.0, fog));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

function glowTexture(stops: [number, string][]) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!; const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, col] of stops) r.addColorStop(o, col);
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

/**
 * The entrance: a ring of screens in a starfield that becomes a tunnel.
 * Most wall screens are Ujjawal's GIF loops (GifWalls): every slot of the flared mouth, and three in four slots of
 * each project stretch. The fourth slot of a stretch is one of that project's own captures (instances that read
 * from a single atlas), so each stretch still reads as its project; the project itself pops up in the middle
 * (PopWindows, placed by the engine). One shared panel geometry; everything turns with its ring in the vertex shader.
 * Local axis: the mouth is at z = 0 and the tunnel runs toward -z, ending at a blue core.
 */
export class Tunnel {
  readonly group = new T.Group();
  readonly length: number;
  readonly coreZ: number;
  readonly bellRadius = R * BELL[1];
  private atlas = document.createElement('canvas');
  private context: CanvasRenderingContext2D;
  private texture: T.CanvasTexture;
  private material: T.ShaderMaterial;
  private mesh: T.InstancedMesh;
  private dirty = false;
  private disposed = false;
  private owned: { dispose(): void }[] = [];
  /** Tunnel-local z where each project stretch starts and ends (five stretches, equal length). */
  readonly stretches: number[] = [];
  private gifs: GifWalls;
  private shared: Record<string, T.IUniform>;
  /** How many GIF loops are decoding right now. */
  playing = 0;
  /** Captures load per project as the camera comes near its stretch. */
  private loadCells: ((p: number) => void) | null = null;
  private cellsLoaded = new Set<number>();

  constructor(maxTexture: number, small: boolean, base: string, still = false) {
    this.group.name = 'Project tunnel';
    // Cells, grouped by project in caseStudies order.
    const lists = caseStudies.map(c => {
      const own = tunnelTextures.filter(t => t.project === c.slug).map(t => base + t.src.replace(/^\//, ''));
      return own.length ? own : (fallback[c.slug] ?? []).map(f => `${base}images/gallery/${f}`);
    });
    const cells = lists.flat();
    const cw = small || maxTexture < 4096 ? 320 : 448, ch = Math.round(cw / 1.6);
    const cols = Math.max(1, Math.floor(Math.min(maxTexture, 2048) / cw)), rows = Math.ceil(cells.length / cols);
    this.atlas.width = cols * cw; this.atlas.height = rows * ch;
    this.context = this.atlas.getContext('2d')!;
    const ctx = this.context;
    for (let i = 0; i < cells.length; i++) {
      const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
      const grad = ctx.createLinearGradient(x, y, x, y + ch); grad.addColorStop(0, '#141b2b'); grad.addColorStop(1, '#0a0e17');
      ctx.fillStyle = grad; ctx.fillRect(x, y, cw, ch);
    }
    this.texture = new T.CanvasTexture(this.atlas);
    this.texture.colorSpace = T.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.texture.minFilter = T.LinearMipmapLinearFilter;
    const draw = (src: string, i: number) => {
      const img = new Image(); img.decoding = 'async';
      img.onload = () => {
        if (this.disposed) return;
        const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
        const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip();
        ctx.drawImage(img, x + (cw - w) / 2, y + (ch - h) * 0.12, w, h); ctx.restore();
        this.dirty = true;
      };
      img.src = src;
    };
    const rect = (i: number) => {
      const inset = 2;
      return [((i % cols) * cw + inset) / this.atlas.width, 1 - (Math.floor(i / cols) * ch + ch - inset) / this.atlas.height, (cw - inset * 2) / this.atlas.width, (ch - inset * 2) / this.atlas.height];
    };
    const offsets: number[] = []; let o = 0; for (const l of lists) { offsets.push(o); o += l.length; }
    this.loadCells = (p: number) => { if (this.cellsLoaded.has(p) || !lists[p]) return; this.cellsLoaded.add(p); lists[p].forEach((src, n) => draw(src, offsets[p] + n)); };
    const cellFor = (project: number, n: number) => { const l = lists[project].length || 1; return offsets[project] + (((n % l) + l) % l); };

    // Ring layout: a flared mouth of mixed projects, then five stretches, one per project.
    type Ring = { z: number; s: number; tilt: number; project: number };
    const rings: Ring[] = [];
    let cursor = 0;
    BELL.forEach((s, i) => { const depth = s * (H * Math.cos(TILT[i]) + PITCH - H); rings.push({ z: cursor - depth / 2, s, tilt: TILT[i], project: -1 }); cursor -= depth; });
    for (let p = 0; p < caseStudies.length; p++) {
      this.stretches.push(cursor);
      for (let r = 0; r < PER_PROJECT; r++) { rings.push({ z: cursor - PITCH / 2, s: 1, tilt: 0, project: p }); cursor -= PITCH; }
    }
    this.stretches.push(cursor);
    this.length = -cursor;
    this.coreZ = cursor + 0.6;

    const geometry = new T.CylinderGeometry(R, R, H, 10, 1, true, -ARC / 2, ARC);
    geometry.rotateX(-Math.PI / 2);
    // Uniforms shared by the case-study screens and every GIF mesh (one clock, one fog).
    this.shared = {
      uTime: { value: 0 }, uCoreZ: { value: this.coreZ }, uFade: { value: 0.056 }, uNear: { value: 4 }, uDim: { value: 0 }, uDimZ: { value: 0 },
      uCore: { value: new T.Color(0x3d7bff) }, uPanel: { value: new T.Vector2(R * ARC, H) },
    };
    const makeMaterial = (map: T.Texture) => new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, side: T.DoubleSide, toneMapped: false, uniforms: { ...this.shared, uMap: { value: map } } });
    this.material = makeMaterial(this.texture);

    // Which wall slots are GIFs (Ujjawal: "replace a lot of the side panels, and we can keep the main middle ones"):
    // every slot of the mouth and three in four of each stretch, the fourth turning from ring to ring; with no GIFs
    // listed, every slot is a capture.
    const gifTotal = gifCount();
    const isGif = (ri: number, k: number) => gifTotal > 0 && (rings[ri].project < 0 || (k + ri) % 4 !== 0);
    // GIFs are dealt per segment of two rings, four GIFs to a segment and the next four for the next segment, so the
    // walls in view hold only a few distinct loops (all of which can play) and every listed GIF appears down the tunnel.
    // Within a segment (k + 3 * ring) % 4 never puts the same GIF side by side, along a ring or across to the next.
    const PER = Math.min(4, gifTotal), SEG = 2;
    const gifFor = (ri: number, k: number) => {
      if (gifTotal < 8) return (k + 3 * ri) % Math.max(1, gifTotal);
      return (Math.floor(ri / SEG) * PER + ((k + 3 * ri) % PER)) % gifTotal;
    };
    const m = new T.Matrix4(), turn = new T.Matrix4(), tilt = new T.Matrix4(), scale = new T.Matrix4(), q = new T.Quaternion(), axis = new T.Vector3(0, 0, 1);
    const screens: { matrix: T.Matrix4; cell: number; spin: number; shade: number }[] = [];
    const gifSlots: GifSlot[] = [];
    let mouth = 0;
    const seen = caseStudies.map(() => 0);
    rings.forEach((ring, ri) => {
      const offset = (ri % 2) * (Math.PI / K);
      // Tilt each screen about its own tangent so its near edge lifts outward (a funnel opening toward the viewer).
      tilt.makeTranslation(0, R * ring.s, ring.z).multiply(new T.Matrix4().makeRotationX(-ring.tilt)).multiply(new T.Matrix4().makeTranslation(0, -R * ring.s, 0));
      for (let k = 0; k < K; k++) {
        q.setFromAxisAngle(axis, offset + (k * Math.PI * 2) / K);
        turn.makeRotationFromQuaternion(q);
        m.copy(turn).multiply(tilt).multiply(scale.makeScale(ring.s, ring.s, ring.s));
        const spin = (ri % 2 ? -1 : 1) * (0.035 + (ri % 3) * 0.008);
        const h = Math.sin((ri * K + k) * 12.9898) * 43758.5453;
        const shade = 0.72 + (h - Math.floor(h)) * 0.12;
        if (isGif(ri, k)) { gifSlots.push({ matrix: m.clone(), spin, shade: 1, z: ring.z, gif: gifFor(ri, k) }); continue; }
        // Case-study screens: the mouth deals every project in turn; a stretch walks through its own captures, so no two neighbours match.
        const cell = ring.project < 0 ? cellFor(mouth % lists.length, Math.floor(mouth++ / lists.length)) : cellFor(ring.project, seen[ring.project]++);
        screens.push({ matrix: m.clone(), cell, spin, shade });
      }
    });
    const count = screens.length;
    const atlasRect = new Float32Array(count * 4), spin = new Float32Array(count), shade = new Float32Array(count);
    this.mesh = new T.InstancedMesh(geometry, this.material, count);
    this.mesh.frustumCulled = false;
    screens.forEach((p, n) => { this.mesh.setMatrixAt(n, p.matrix); atlasRect.set(rect(p.cell), n * 4); spin[n] = p.spin; shade[n] = p.shade; });
    geometry.setAttribute('atlasRect', new T.InstancedBufferAttribute(atlasRect, 4));
    geometry.setAttribute('spin', new T.InstancedBufferAttribute(spin, 1));
    geometry.setAttribute('shade', new T.InstancedBufferAttribute(shade, 1));
    this.mesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.mesh);
    this.gifs = new GifWalls(geometry, makeMaterial, gifSlots, base, still);
    this.group.add(this.gifs.group);

    // The core: a deep blue sun at the far end. The body is normally blended (no additive clipping to teal);
    // only a small blue-white highlight and a faint halo add light.
    const bodyTex = glowTexture([[0, '#f4f8ff'], [0.05, '#d6e3ff'], [0.14, '#7da4ff'], [0.3, '#2e62f2'], [0.52, '#1640d4'], [0.76, 'rgba(11,40,160,0.75)'], [1, 'rgba(6,20,90,0)']]);
    const hotTex = glowTexture([[0, 'rgba(225,236,255,0.85)'], [0.2, 'rgba(110,150,255,0.4)'], [0.5, 'rgba(47,91,255,0.12)'], [1, 'rgba(30,60,255,0)']]);
    const haloTex = glowTexture([[0, 'rgba(47,91,255,0.38)'], [0.3, 'rgba(30,70,230,0.13)'], [0.65, 'rgba(14,40,150,0.04)'], [1, 'rgba(10,30,120,0)']]);
    const disc = new T.PlaneGeometry(1, 1);
    const bodyMat = new T.MeshBasicMaterial({ map: bodyTex, transparent: true, depthWrite: false, toneMapped: false, fog: false });
    const hotMat = new T.MeshBasicMaterial({ map: hotTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false });
    const core = new T.Group();
    const body = new T.Mesh(disc, bodyMat); body.scale.setScalar(R * 1.95); core.add(body);
    const hot = new T.Mesh(disc, hotMat); hot.scale.setScalar(R * 0.8); hot.position.z = 0.05; core.add(hot);
    core.position.z = this.coreZ;
    const halo = new T.Mesh(disc, new T.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false }));
    halo.scale.setScalar(R * 4.6); halo.position.z = this.coreZ - 3;
    const back = new T.Mesh(new T.CircleGeometry(R * 0.98, 48), new T.MeshBasicMaterial({ color: CORE_DEEP.clone().multiplyScalar(0.25), toneMapped: false, fog: false }));
    back.position.z = this.coreZ - 2.4;
    this.group.add(back, halo, core);

    // Starfield around the whole entrance.
    const stars = small ? 1400 : 2600, pos = new Float32Array(stars * 3), col = new Float32Array(stars * 3), c = new T.Color();
    for (let i = 0; i < stars; i++) {
      const h1 = Math.sin(i * 78.233) * 43758.5453, h2 = Math.sin(i * 12.9898 + 4.1) * 43758.5453, h3 = Math.sin(i * 39.425 + 1.7) * 43758.5453;
      const u = h1 - Math.floor(h1), w = h2 - Math.floor(h2), d = h3 - Math.floor(h3);
      const theta = u * Math.PI * 2, phi = Math.acos(2 * w - 1), radius = 34 + d * 90;
      pos.set([Math.sin(phi) * Math.cos(theta) * radius, Math.cos(phi) * radius * 0.8, -this.length / 2 + Math.sin(phi) * Math.sin(theta) * radius], i * 3);
      c.set(i % 11 === 0 ? 0x9fc0ff : i % 5 === 0 ? 0xdfe6f5 : 0x8a93a8).multiplyScalar(0.55 + d * 0.6); col.set([c.r, c.g, c.b], i * 3);
    }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3)); sg.setAttribute('color', new T.BufferAttribute(col, 3));
    const starField = new T.Points(sg, new T.PointsMaterial({ size: small ? 0.42 : 0.32, vertexColors: true, transparent: true, opacity: 0.85, fog: false, sizeAttenuation: true, toneMapped: false }));
    this.group.add(starField);
    this.owned.push(geometry, this.material, this.texture, disc, bodyTex, hotTex, haloTex, bodyMat, hotMat, halo.material, back.geometry, back.material as T.Material, sg, starField.material);
  }

  /** Index of the project stretch that tunnel-local z lies in (the flared mouth counts as the first). */
  stretchAt(z: number) {
    for (let i = 1; i < this.stretches.length; i++) if (z > this.stretches[i]) return i - 1;
    return this.stretches.length - 2;
  }

  /**
   * cameraZ is the camera's tunnel-local z. gifCap is how many GIF loops may play near the camera
   * (0 pauses them all: reduced motion, paused, off screen, or in the room). dim (0 to 1) steps the walls back
   * around tunnel-local z dimZ while a case-study window is up there.
   */
  update(time: number, cameraZ = 0, gifCap = 0, dim = 0, dimZ = 0) {
    this.shared.uTime.value = time;
    this.shared.uDim.value = dim; this.shared.uDimZ.value = dimZ;
    // Each project's captures load once the camera is within reach of its stretch.
    for (let p = 0; p < this.stretches.length - 1; p++) if (cameraZ - this.stretches[p] < 40) this.loadCells?.(p);
    // Outside the mouth the whole ring is lit (no fog until the far rings); inside, the falloff starts just ahead.
    this.shared.uNear.value = Math.max(4, cameraZ + 1);
    // Range: every loop ahead within the visible depth of the tunnel (Ujjawal: all of them running).
    this.playing = this.gifs.update(cameraZ, gifCap, Math.max(cameraZ, 0) + 60);
    if (this.dirty) { this.dirty = false; this.texture.needsUpdate = true; }
  }

  /** Pause every loop (hero off screen or tab hidden). */
  pauseMedia() { this.gifs.pause(); this.playing = 0; }

  dispose() {
    this.disposed = true;
    this.mesh.dispose();
    this.gifs.dispose();
    this.owned.forEach(o => o.dispose());
    this.group.removeFromParent();
  }
}
