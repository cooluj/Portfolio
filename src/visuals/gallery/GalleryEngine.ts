import * as T from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
import { CanvasGeometryRenderer } from './CanvasGeometryRenderer';
import { Avatar, type Surface } from './RiggedAvatar';
import { createSculpture, type Sculpture } from './Sculptures';
import { Tunnel } from './Tunnel';
import { PopWindows } from './PopWindows';
import { gifList } from './GifWalls';
import { actAt, type Act } from './acts';
import { caseStudies } from '../../data/work';

export type GalleryControls = { paused: boolean; wireframe: boolean; exploded: boolean };
/** act and actLocal follow ACTS in ./acts (ring, tunnel, gallery); optional only until every caller passes them. */
/** window: the project whose preview window is in front (-1 for none), so the DOM can name it during the tunnel. */
export type GalleryState = { progress: number; active: number; ready: boolean; renderer: 'webgl' | 'vector'; act?: Act; actLocal?: number; window?: number };
/**
 * A room wall screen. The screen in the active stop's column shows that project's capture (the "main middle" one the
 * window rises from); every other screen shows one of Ujjawal's GIF loops (poster first, the nearest few play).
 */
type Panel = {
  group: T.Group; html: CSS3DObject; base: T.Vector3; order: number; angle: number; project: number; col: number;
  opacity: number; pointer: string; gif: boolean; gifSrc: string | null; gifPoster: string | null; gifImg: HTMLImageElement; video: HTMLVideoElement | null; playPending: boolean;
};
const clamp = T.MathUtils.clamp;
const smooth = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b);
const mix = T.MathUtils.lerp;
const images = [
  ['eventully-landing.webp', 'eventully-directory.webp', 'clubly-survey.webp'],
  ['superpowr-dark.webp', 'superpowr-landing-after.webp', 'superpowr-landing-before.webp'],
  ['painsights-scan.webp', 'painsights-queue.webp', 'painsights-team.webp'],
  ['ebook-ceiling-projection.webp', 'ebook-control-setup.webp', 'ebook-reading-environment.webp'],
  ['artisan-cover.webp', 'artisan-product.webp', 'artisan-checkout.webp'],
];
const colors = [0x3f7dff, 0x5b93ff, 0x2f6bff, 0x6fa2ff, 0x4a86ff];
/** The wall column each project's stop faces (the panel its window rises from). */
const stopCol = (i: number) => i + 4;

/** One scene, one camera script, one character clock. CSS3D surfaces are actual image planes in the same world. */
export class GalleryEngine {
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(43, 1, 0.1, 300);
  private renderer: T.WebGLRenderer | CanvasGeometryRenderer;
  private css = new CSS3DRenderer();
  private media = new T.Scene();
  private panels: Panel[] = [];
  private objects: Sculpture[] = [];
  private avatar: Avatar;
  private blueLight: T.PointLight;
  private target = new T.Vector3();
  private gaze = new T.Vector3();
  private cameraGoal = new T.Vector3();
  private avatarGoal = new T.Vector3();
  private goalCam = new T.PerspectiveCamera();
  private spot = new T.Vector3();
  private observer: ResizeObserver;
  private viewport: IntersectionObserver;
  private motion = matchMedia('(prefers-reduced-motion: reduce)');
  private frame = 0;
  private last = 0;
  private time = 0;
  private progress = 0;
  private open = 0;
  private active = -1;
  private visible = true;
  private disposed = false;
  private pointer = new T.Vector2();
  private drag = { x: 0, down: false, offset: 0, target: 0, moved: false };
  private webgl = false;
  private environment: T.WebGLRenderTarget | null = null;
  private lastState = 0;
  private wireframe = false;
  private frames = 0;
  private elapsed = 0;
  private adaptive = false;
  private performanceStart = 0;
  private performanceFrames = 0;
  private lowFps = false;
  /** How many wall GIF loops may decode at once; tuned live by tuneGifBudget (Ujjawal: as many moving as the machine can take). */
  private gifBudget = 12;
  private gifFrames = 0;
  private gifTime = 0;
  private cssVars = new Map<string, string>();
  /** The room (floor, panels, sculptures, lights, guide) and the entrance tunnel, far apart in one world. */
  private room = new T.Group();
  private tunnel: Tunnel | null = null;
  private tunnelOrigin = new T.Vector3(0, 0, 220);
  private flash: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial> | null = null;
  private act: Act = 'ring';
  private wasInRoom = false;
  private opaque = -1;
  private dpr = Math.min(devicePixelRatio, 1.75);
  private fly = { pos: new T.Vector3(), look: new T.Vector3(), roll: 0 };
  private lastInput = 0;
  /** The reel's pop-up: one framed case-study window per project, forward at each stop and at each tunnel stretch. */
  private pops: PopWindows | null = null;
  private pop = { pos: new T.Vector3(), quat: new T.Quaternion(), wallPos: new T.Vector3(), front: new T.Vector3(), right: new T.Vector3(), up: new T.Vector3(), fwd: new T.Vector3(), tilt: new T.Quaternion(), pose: { position: new T.Vector3(), quaternion: new T.Quaternion(), width: 1 }, active: -1, amount: 0, wallDim: 0, wallZ: 0 };
  private ray = new T.Raycaster();
  private dim = document.createElement('div');
  private hover: string | null = null;
  private roomPlay = { key: '', set: new Set<Panel>() };
  private idleTimer = 0;
  private reported = -1;

  constructor(private host: HTMLElement, private controls: () => GalleryControls, private state: (s: GalleryState) => void, private openCase: (slug: string) => void = () => undefined) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' });
    if (context) {
      const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
      renderer.setPixelRatio(this.dpr);
      renderer.setClearColor(0x03060c, 0);
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      renderer.domElement.addEventListener('webglcontextlost', this.contextLost);
      this.renderer = renderer; this.webgl = true;
      this.makeStudio(renderer);
    } else {
      this.renderer = new CanvasGeometryRenderer();
    }
    this.renderer.domElement.classList.add('gallery-geometry');
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    this.css.domElement.className = 'gallery-css-scene';
    host.append(this.css.domElement, this.renderer.domElement);
    host.dataset.renderer = this.webgl ? 'webgl' : 'vector';
    this.scene.fog = new T.FogExp2(0x040814, 0.018);

    const surface: Surface = (color, metal = 0, rough = 0.5, glow = 0) => this.webgl
      ? new T.MeshPhysicalMaterial({ color, metalness: metal, roughness: rough, clearcoat: metal > 0.7 ? 0.8 : 0.15, emissive: glow, emissiveIntensity: glow ? 0.45 : 0 })
      : new T.MeshPhongMaterial({ color: color === 0xb78464 ? 0x665953 : color, shininess: (1 - rough) * 80, specular: 0x7a8497, emissive: glow });
    this.scene.add(new T.AmbientLight(0xc2cad8, this.webgl ? 0.55 : 0.62));
    const key = new T.DirectionalLight(0xeef3ff, this.webgl ? 2.7 : 1.25); key.position.set(-4, 8, 6); this.scene.add(key);
    const rim = new T.DirectionalLight(0x3f7dff, this.webgl ? 3.8 : 0.9); rim.position.set(5, 6, -6); this.scene.add(rim);
    const warm = new T.DirectionalLight(0xa9bddb, this.webgl ? 1.3 : 0.5); warm.position.set(-7, 3, -4); this.scene.add(warm);
    const spot = new T.SpotLight(0xb9d0ff, 160, 30, 0.65, 0.8, 1.7); spot.position.set(0, 9, 2); spot.target.position.set(0, 0, 0);
    spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0002; this.scene.add(spot, spot.target);
    this.blueLight = new T.PointLight(0x2f6bff, this.webgl ? 36 : 1.7, 12, 1.4); this.blueLight.position.set(0, 0.5, 1); this.scene.add(this.blueLight);

    this.makeFloor(surface);
    this.makeStars();
    this.makePanels(surface);
    this.avatar = new Avatar(surface, this.webgl, () => { this.wireframe = !this.controls().wireframe; this.wake(); }); this.avatar.root.position.set(0, 0.02, 4.4); this.scene.add(this.avatar.root);
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * Math.PI / 9;
      const podium = new T.Group(); podium.position.set(Math.sin(a) * 4.7, 0, -Math.cos(a) * 4.7);
      const base = new T.Mesh(new T.CylinderGeometry(0.66, 0.76, 0.22, 32), surface(0x161b25, 0.65, 0.3)); base.position.y = 0.11; base.receiveShadow = true; podium.add(base);
      if (this.webgl) { const halo = new T.Mesh(new T.TorusGeometry(0.68, 0.012, 6, 64), new T.MeshBasicMaterial({ color: colors[i], transparent: true, opacity: 0.7 })); halo.rotation.x = Math.PI / 2; halo.position.y = 0.027; podium.add(halo); }
      else podium.add(this.groundRing(0.68, colors[i], 0.7));
      const sculpture = createSculpture(i, surface); sculpture.group.position.y += 0.23; podium.add(sculpture.group); this.objects.push(sculpture);
      this.scene.add(podium);
      if (this.webgl) { const lamp = new T.PointLight(colors[i], 6, 3, 1.6); lamp.position.set(podium.position.x, 0.8, podium.position.z); this.scene.add(lamp); }
    }
    this.camera.position.set(0, 4.6, 14.5); this.gaze.set(0, 1.8, -1.5);
    this.room.add(...this.scene.children); this.scene.add(this.room);
    if (this.webgl) {
      const r = this.renderer as T.WebGLRenderer;
      this.tunnel = new Tunnel(r.capabilities.maxTextureSize, host.clientWidth < 600, import.meta.env.BASE_URL, this.motion.matches);
      this.tunnel.group.position.copy(this.tunnelOrigin); this.scene.add(this.tunnel.group);
      // A blue-white veil on the lens: the passage through the core into the room.
      // A bloom from the core rather than a flat slab: blue-white at the centre, deep blue at the rim, growing to fill the frame.
      const bloom = document.createElement('canvas'); bloom.width = bloom.height = 256;
      const bg = bloom.getContext('2d')!, rg = bg.createRadialGradient(128, 128, 0, 128, 128, 128);
      for (const [o, c] of [[0, '#f4f8ff'], [0.2, '#d6e4ff'], [0.46, '#6b98ff'], [0.68, 'rgba(47,98,255,0.92)'], [0.86, 'rgba(24,70,224,0.4)'], [1, 'rgba(16,50,200,0)']] as const) rg.addColorStop(o, c);
      bg.fillStyle = rg; bg.fillRect(0, 0, 256, 256);
      const bloomTex = new T.CanvasTexture(bloom); bloomTex.colorSpace = T.SRGBColorSpace;
      this.flash = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: bloomTex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
      this.flash.position.z = -0.5; this.flash.renderOrder = 10; this.flash.visible = false; this.camera.add(this.flash);
      this.pops = new PopWindows(import.meta.env.BASE_URL, this.motion.matches); this.scene.add(this.pops.group);
    }
    this.dim.className = 'gallery-dim'; this.dim.setAttribute('aria-hidden', 'true'); this.css.domElement.after(this.dim);
    this.scene.add(this.camera);
    this.observer = new ResizeObserver(this.resize); this.observer.observe(host);
    this.viewport = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.wake(); else this.pauseMedia(); }, { rootMargin: '100px' }); this.viewport.observe(host);
    host.addEventListener('pointermove', this.pointerMove);
    host.addEventListener('pointerleave', this.pointerLeave);
    host.addEventListener('pointerdown', this.pointerDown);
    host.addEventListener('click', this.onClick, true);
    window.addEventListener('pointerup', this.pointerUp);
    window.addEventListener('scroll', this.wake, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);
    this.motion.addEventListener('change', this.wake);
    this.resize();
    host.dataset.ready = 'true';
    this.state({ progress: 0, active: 0, ready: true, renderer: this.webgl ? 'webgl' : 'vector', act: 'ring', actLocal: 0 });
    if (this.webgl) (this.renderer as T.WebGLRenderer).compileAsync(this.scene, this.camera).catch(() => undefined);
  }

  private makeStudio(renderer: T.WebGLRenderer) {
    const studio = new T.Scene(); studio.background = new T.Color(0x0b0d12);
    const softbox = (w: number, h: number, power: number, p: number[], color: number) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
      m.position.set(p[0], p[1], p[2]); m.lookAt(0, 1, 0); studio.add(m);
    };
    softbox(7, 5, 3, [-5, 9, 5], 0xf0f4ff);
    softbox(1.2, 9, 6, [7, 4, 2], 0x4f86ff);
    softbox(1, 8, 4, [-7, 3, -3], 0xc9d8f0);
    const pmrem = new T.PMREMGenerator(renderer); this.environment = pmrem.fromScene(studio, 0.04);
    this.scene.environment = this.environment.texture;
    pmrem.dispose(); studio.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); } });
  }

  private makeFloor(surface: Surface) {
    const floorMat = surface(0x141a26, 0.72, 0.26) as T.MeshPhysicalMaterial;
    // A translucent stage lets the scene retain its depth against the dark field.
    floorMat.transparent = true; floorMat.opacity = 0.84;
    const floor = new T.Mesh(new T.CylinderGeometry(8.15, 8.15, 0.08, 96), floorMat); floor.position.y = -0.06; floor.receiveShadow = true; this.scene.add(floor);
    for (const [radius, opacity] of [[8.12, 0.8], [7.95, 0.16], [2.8, 0.13], [0.82, 0.25]]) {
      if (this.webgl) { const r = new T.Mesh(new T.TorusGeometry(radius, radius > 7 ? 0.018 : 0.008, 6, 128), new T.MeshBasicMaterial({ color: 0x3f7dff, transparent: true, opacity })); r.rotation.x = Math.PI / 2; r.position.y = 0.012; this.scene.add(r); }
      else this.scene.add(this.groundRing(radius, 0x3f7dff, opacity));
    }
    const lines = new T.Group();
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2;
      const line = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(Math.sin(a) * 2.8, 0.005, Math.cos(a) * 2.8), new T.Vector3(Math.sin(a) * 8, 0.005, Math.cos(a) * 8)]), new T.LineBasicMaterial({ color: 0x5d6a80, transparent: true, opacity: 0.13 })); lines.add(line);
    }
    this.scene.add(lines);
    const shadow = new T.Mesh(new T.CircleGeometry(0.45, 32), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.scale.y = 0.65; shadow.position.set(0, 0.016, 4.4); shadow.name = 'contact-shadow'; this.scene.add(shadow);
  }

  private groundRing(radius: number, color: number, opacity: number) {
    const points = Array.from({ length: 100 }, (_, i) => { const a = i / 100 * Math.PI * 2; return new T.Vector3(Math.sin(a) * radius, 0.023, Math.cos(a) * radius); });
    return new T.LineLoop(new T.BufferGeometry().setFromPoints(points), new T.LineBasicMaterial({ color, transparent: true, opacity }));
  }

  private makeStars() {
    const n = this.webgl ? 1700 : 300, positions = new Float32Array(n * 3), colorsArray = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = i * 2.399963, y = 0.2 + ((i * 83) % 1000) / 1000 * 15, radius = 14 + ((i * 47) % 100) / 6;
      positions.set([Math.cos(a) * radius, y, Math.sin(a) * radius], i * 3);
      const c = new T.Color(i % 9 === 0 ? 0x8fb2ff : 0x9aa3b4); colorsArray.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(positions, 3)); geo.setAttribute('color', new T.BufferAttribute(colorsArray, 3));
    const stars = new T.Points(geo, new T.PointsMaterial({ size: this.webgl ? 0.028 : 0.032, vertexColors: true, transparent: true, opacity: 0.7, sizeAttenuation: true })); this.scene.add(stars);
  }

  private makePanels(surface: Surface) {
    const frame = surface(0x2c323d, 0.86, 0.25);
    const trim = new T.MeshBasicMaterial({ color: 0xa9b8d0, transparent: true, opacity: 0.32 });
    for (let row = 0; row < 2; row++) for (let col = 0; col < 13; col++) {
      const index = (col - 4 + 10) % 5, project = caseStudies[index];
      const angle = (col - 6) * Math.PI / 9 + (row ? 0.025 : 0);
      const group = new T.Group(), radius = row ? 7.7 : 7.5;
      group.position.set(Math.sin(angle) * radius, 1.93 + row * 1.94, -Math.cos(angle) * radius);
      group.rotation.y = -angle;
      const width = 2.54, height = 1.68;
      const bar = (w: number, h: number, x: number, y: number) => { const m = new T.Mesh(new T.BoxGeometry(w, h, 0.095), frame); m.position.set(x, y, 0); group.add(m); };
      bar(width + 0.06, 0.045, 0, height / 2); bar(width + 0.06, 0.045, 0, -height / 2);
      bar(0.045, height, -width / 2, 0); bar(0.045, height, width / 2, 0);
      const edge = new T.Mesh(new T.BoxGeometry(width * 0.52, 0.009, 0.1), trim); edge.position.y = height / 2 + 0.03; group.add(edge);
      this.scene.add(group);

      const anchor = document.createElement('a'); anchor.href = `${import.meta.env.BASE_URL}work/${project.slug}`;
      anchor.className = 'gallery-screen'; anchor.tabIndex = -1; anchor.setAttribute('aria-hidden', 'true'); anchor.dataset.project = project.slug;
      const image = document.createElement('img'); image.className = 'gallery-screen-shot'; image.alt = ''; image.draggable = false;
      // Captures only ever show in the stop columns, so only those are fetched.
      const own = col === stopCol(index);
      if (own) image.src = `${import.meta.env.BASE_URL}images/gallery/${images[index][row ? 1 : 0]}`;
      if (index === 4) image.style.objectPosition = '50% 0%';
      // The GIF layer: poster image (fetched when the screen first shows its GIF) and a lazy muted loop over it.
      const list = gifList(), pick = list.length ? list[(Math.floor(list.length / 2) + row * 13 + col) % list.length] : null;
      const url = (s: string | null) => (!s ? null : /^https?:/.test(s) ? s : `${import.meta.env.BASE_URL}${s.replace(/^\//, '')}`);
      const layer = document.createElement('span'); layer.className = 'gallery-screen-gif';
      const gifImg = document.createElement('img'); gifImg.alt = ''; gifImg.draggable = false; gifImg.decoding = 'async';
      layer.append(gifImg);
      const title = document.createElement('span'); title.className = 'gallery-screen-label'; title.textContent = project.title;
      const detail = document.createElement('span'); detail.className = 'gallery-screen-detail'; detail.textContent = row ? 'Process & prototype' : project.cat;
      anchor.append(image, layer, title, detail);
      const html = new CSS3DObject(anchor); html.position.copy(group.position); html.rotation.copy(group.rotation); html.scale.setScalar(width / 960);
      this.media.add(html);
      this.panels.push({ group, html, base: group.position.clone(), order: col / 12, angle, project: index, col, opacity: -1, pointer: '', gif: false,
        gifSrc: pick && !this.motion.matches ? url(pick.src) : null, gifPoster: url(pick?.poster ?? null), gifImg, video: null, playPending: false });
    }
  }

  private resize = () => {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.fov = w < 600 ? 56 : 43;
    this.camera.updateProjectionMatrix(); this.renderer.setSize(w, h); this.css.setSize(w, h); this.wake();
  };
  private pointerMove = (e: PointerEvent) => {
    const b = this.host.getBoundingClientRect();
    const over = e.pointerType === 'touch' ? null : this.popAt(e.clientX, e.clientY);
    if (over !== this.hover) { this.hover = over; if (over) this.host.dataset.pop = over; else delete this.host.dataset.pop; } const q = (v: number) => Math.round(v * 40) / 40; this.pointer.set(q((e.clientX - b.left) / b.width - 0.5), q((e.clientY - b.top) / b.height - 0.5));
    if (this.drag.down) { const delta = (e.clientX - this.drag.x) / Math.max(400, b.width); this.drag.target = clamp(this.drag.offset - delta * 1.6, -0.65, 0.65); if (Math.abs(delta) > 0.006) this.drag.moved = true; }
    this.wake();
  };
  private pointerLeave = () => { this.pointer.set(0, 0); };
  private pointerDown = (e: PointerEvent) => { if (e.pointerType === 'touch') return; this.drag = { x: e.clientX, down: true, offset: this.drag.target, target: this.drag.target, moved: false }; this.host.dataset.dragging = 'true'; this.wake(); };
  private pointerUp = () => { this.drag.down = false; delete this.host.dataset.dragging; };
  private onClick = (e: MouseEvent) => {
    if (this.drag.moved) { e.preventDefault(); e.stopPropagation(); this.drag.moved = false; return; }
    // The window in front opens its case study (in-app navigation); keyboard users have the card links.
    const slug = this.popAt(e.clientX, e.clientY);
    if (slug) { e.preventDefault(); e.stopPropagation(); this.openCase(slug); return; }
    // Wall screens: a capture opens its case study in the app (no full page load); a GIF screen does nothing.
    const screen = (e.target as Element | null)?.closest?.<HTMLElement>('.gallery-screen');
    if (screen && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
      e.preventDefault();
      if (!screen.classList.contains('is-gif') && screen.dataset.project) this.openCase(screen.dataset.project);
    }
  };
  private popAt(x: number, y: number) {
    if (!this.pops || !this.webgl) return null;
    const b = this.host.getBoundingClientRect();
    this.ray.setFromCamera(new T.Vector2(((x - b.left) / b.width) * 2 - 1, -((y - b.top) / b.height) * 2 + 1), this.camera);
    return this.pops.hit(this.ray);
  }
  private onVisibility = () => { if (document.hidden) this.pauseMedia(); else this.wake(); };
  /** Stop every decoder (hero off screen or tab hidden); the draw loop restarts the right ones when it resumes. */
  private pauseMedia() {
    this.pops?.pauseAll();
    this.tunnel?.pauseMedia(); this.host.dataset.gifs = '0';
    for (const panel of this.panels) if (panel.video && !panel.video.paused) panel.video.pause();
    this.roomPlay.key = '#';
  }
  private contextLost = (e: Event) => { e.preventDefault(); this.switchToVector(); };
  private switchToVector() {
    if (!this.webgl) return;
    (this.renderer as T.WebGLRenderer).dispose(); this.renderer.domElement.remove();
    this.renderer = new CanvasGeometryRenderer(); this.renderer.domElement.classList.add('gallery-geometry'); this.renderer.domElement.setAttribute('aria-hidden', 'true'); this.host.append(this.renderer.domElement);
    this.webgl = false; this.host.dataset.renderer = 'vector';
    if (this.tunnel) this.tunnel.group.visible = false;
    if (this.flash) this.flash.visible = false;
    this.pops?.hide();
    this.room.visible = true; this.resize();
  }
  /** Any outside reason to draw (scroll, pointer, resize, controls) counts as activity; the loop's own continuation does not. */
  wake = () => {
    this.lastInput = performance.now();
    if (this.idleTimer) { clearTimeout(this.idleTimer); this.idleTimer = 0; }
    this.schedule();
  };
  /** Next frame. After 15 s without input the ambient motion runs at about 20 fps from a timer, so rAF sleeps in between. */
  private schedule() {
    if (this.frame || this.idleTimer || this.disposed || !this.visible || document.hidden) return;
    if (performance.now() - this.lastInput > 15000) this.idleTimer = window.setTimeout(() => { this.idleTimer = 0; if (!this.frame && !this.disposed) this.frame = requestAnimationFrame(this.draw); }, 50);
    else this.frame = requestAnimationFrame(this.draw);
  }
  private draw = (now: number) => {
    this.frame = 0;
    if (this.disposed || !this.visible || document.hidden) { this.last = 0; return; }
    // Vector fallback runs at about 30 fps; after 15 s without input the ambient motion eases to about 20 fps.
    // Vector fallback: about 30 fps.
    if (this.last && !this.webgl && now - this.last < 32) { this.schedule(); return; }
    const dt = this.last ? Math.min((now - this.last) / 1000, 0.08) : 0.016; this.last = now;
    const still = this.motion.matches, control = this.controls();
    const animated = !still && !control.paused;
    if (animated) this.time += dt;
    const hero = this.host.closest<HTMLElement>('.gallery-hero')!;
    const raw = clamp(-hero.getBoundingClientRect().top / Math.max(1, hero.offsetHeight - innerHeight), 0, 1);
    const easing = still ? 1 : 1 - Math.exp(-dt * 5.5);
    this.progress = mix(this.progress, raw, easing);
    const p = this.progress, { act, local } = actAt(p);
    // Ring and tunnel need WebGL and motion; otherwise the room holds a composed still.
    const flight = !!this.tunnel && this.webgl && !still;
    const inRoom = !flight || act === 'gallery';
    const g = act === 'gallery' ? local : 0;
    const entered = still ? 0 : smooth(0, 0.1, g), leave = still ? 0 : smooth(0.93, 1, g);
    const chapter = clamp(g * 5, 0, 4.999);
    const index = Math.min(4, Math.floor(chapter));
    const a = mix(0, (clamp(chapter - 0.3, 0, 4) - 2) * Math.PI / 9, entered) + this.drag.target;
    const mobile = this.host.clientWidth < 600;
    const distance = mix(mobile ? 18 : 14.5, mobile ? 8 : 7.2, entered);
    this.cameraGoal.set(-Math.sin(a) * distance, mix(4.6, 3.0, entered) + leave * 6, Math.cos(a) * distance + leave * 2);
    if (!still) { this.cameraGoal.x += this.pointer.x * 0.55; this.cameraGoal.y -= this.pointer.y * 0.25; }
    this.target.set(Math.sin(a) * entered * 2.4, mix(1.8, 1.9, entered), -1.5 - entered * 1.8);
    const baseFov = mobile ? 56 : 43;
    let fov = baseFov;
    if (inRoom) {
      // Arriving from the core: start exactly on the room's opening shot instead of sweeping across the world.
      if (!this.wasInRoom) { this.camera.position.copy(this.cameraGoal); this.gaze.copy(this.target); }
      this.camera.position.lerp(this.cameraGoal, easing);
      this.gaze.lerp(this.target, easing); this.camera.lookAt(this.gaze);
    } else fov = this.flyCamera(act, local, baseFov);
    if (this.camera.fov !== fov) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    this.camera.updateMatrixWorld();
    this.wasInRoom = inRoom;
    this.room.visible = inRoom;
    if (this.tunnel) {
      this.tunnel.group.visible = !inRoom;
      // GIF loops on the walls: none in the room, when paused or with reduced motion.
      // How many wall GIFs decode at once (Ujjawal: far more of them should move). Small 640x400 loops, so a laptop
      // handles many; phones and slow frames get fewer. The rest hold their poster until sprite animation lands.
      // Loops behind the camera or out of range pause and keep their last frame (GifWalls.update).
      const small = this.host.clientWidth < 600;
      const flying = animated && flight && !inRoom && this.visible && !document.hidden;
      if (flying) this.tuneGifBudget(dt, small);
      // Ujjawal's test (Dec 13): on a laptop or desktop every loop in view plays as video, with no cap; loops behind the
      // camera pause. Phones keep the adaptive budget. If his machine struggles, sprite sheets are the fallback.
      const gifCap = !flying ? 0 : small ? (this.lowFps ? Math.min(this.gifBudget, 3) : this.gifBudget) : 999;
      // The walls around a case-study window step back while it is up (amount and z from the last placement).
      this.tunnel.update(this.time, this.camera.position.z - this.tunnelOrigin.z, gifCap, inRoom ? 0 : this.pop.wallDim, this.pop.wallZ);
      const gifs = String(this.tunnel.playing); if (this.host.dataset.gifs !== gifs) this.host.dataset.gifs = gifs;
    }
    const veil = !flight ? 0 : act === 'tunnel' ? smooth(0.915, 0.995, local) : act === 'gallery' ? 1 - smooth(0, 0.03, g) : 0;
    if (this.flash) {
      this.flash.visible = veil > 0.002;
      // The plane sits 0.5 in front of the lens; at full veil its opaque middle covers the whole frame.
      const tanV = Math.tan(T.MathUtils.degToRad(fov / 2)), span = Math.hypot(tanV * this.camera.aspect, tanV) * 0.5 * 2;
      this.flash.scale.setScalar(mix(span * 0.45, span * 2.3, smooth(0, 0.75, veil)));
      this.flash.material.opacity = Math.min(1, veil * 1.6);
    }
    const opaque = inRoom ? 0 : 1;
    if (this.webgl && opaque !== this.opaque) { this.opaque = opaque; (this.renderer as T.WebGLRenderer).setClearColor(0x03060c, opaque); }
    this.scene.environmentRotation.set(this.pointer.y * 0.1, this.pointer.x * 0.3, 0);
    this.open = mix(this.open, control.exploded ? 1 : leave * 0.7, easing);
    for (const panel of this.panels) {
      panel.html.visible = inRoom;
      const stagger = smooth((1 - panel.order) * 0.28, 0.72 + (1 - panel.order) * 0.28, this.open);
      panel.group.position.copy(panel.base).addScaledVector(new T.Vector3(Math.sin(panel.angle) * 2.6, 1.2 + panel.order * 1.5, -Math.cos(panel.angle) * 2.6), stagger);
      panel.group.rotation.z = stagger * (panel.order - 0.5) * 0.14;
      panel.html.position.copy(panel.group.position); panel.html.rotation.copy(panel.group.rotation);
      const facing = new T.Vector3(0, 0, 1).applyQuaternion(panel.group.quaternion).dot(this.camera.position.clone().sub(panel.group.position).normalize());
      const opacity = Math.round(smooth(-0.15, 0.23, facing) * 50) / 50;
      if (opacity !== panel.opacity) { panel.opacity = opacity; panel.html.element.style.opacity = String(opacity); }
      const pointer = facing > 0.35 ? 'auto' : facing < 0.05 ? 'none' : panel.pointer || 'none';
      if (pointer !== panel.pointer) { panel.pointer = pointer; panel.html.element.style.pointerEvents = pointer; }
    }
    this.updatePops(act, chapter, entered, leave, inRoom, flight, animated);
    // Room GIFs: three on a laptop, one on a phone or slow frames, beside the one window film (at most four decoders).
    this.roomWalls(inRoom, index, inRoom && animated && this.visible && !document.hidden ? (mobile || this.lowFps ? 1 : 3) : 0);
    // The guide waits where the tunnel opens into the room, then turns and walks to the active stop.
    // At a stop he stands to the right of the window, on the floor in front of the wall: beside it, never over it, and clear of the card.
    const spot = this.guideSpot(mobile);
    this.avatarGoal.set(mix(0, spot.x, entered), 0.02, mix(4.4, spot.z, entered));
    const gap = this.avatar.root.position.distanceTo(this.avatarGoal);
    if (!control.paused || still) {
      const direction = this.avatarGoal.clone().sub(this.avatar.root.position);
      if (gap > 0.035) this.avatar.root.rotation.y = T.MathUtils.lerp(this.avatar.root.rotation.y, Math.atan2(direction.x, direction.z), easing * 0.5);
      else {
        // At rest he faces the viewer (the camera, wherever it is), turned a little toward the window so he reads
        // three-quarter, and turns the short way round. The face is the strongest part of the character.
        const toCam = Math.atan2(this.camera.position.x - this.avatar.root.position.x, this.camera.position.z - this.avatar.root.position.z);
        const goal = toCam + (mobile ? 0 : -0.32);
        const turn = Math.atan2(Math.sin(goal - this.avatar.root.rotation.y), Math.cos(goal - this.avatar.root.rotation.y));
        this.avatar.root.rotation.y += turn * easing * 0.3;
      }
      this.avatar.root.position.lerp(this.avatarGoal, still ? 1 : Math.min(1, dt * 0.7, dt * 0.8 / Math.max(0.001, gap)));
    }
    this.avatar.pose(this.time, animated ? clamp(gap * 2.3, 0, 1) : 0, this.pointer.x * 0.5, still);
    const shadow = this.scene.getObjectByName('contact-shadow'); if (shadow) { shadow.visible = this.avatar.root.visible; shadow.position.x = this.avatar.root.position.x; shadow.position.z = this.avatar.root.position.z; }
    this.objects.forEach((o, i) => { o.animate(this.time, this.open); const size = i === index && entered > 0.5 ? 1.15 : 0.87; o.group.scale.lerp(new T.Vector3(size, size, size), easing); });
    this.blueLight.intensity = this.webgl ? 36 + Math.sin(this.time * 0.8) * 3 : 1.7;
    if (this.wireframe !== control.wireframe) {
      this.wireframe = control.wireframe;
      this.scene.traverse(o => { if (o instanceof T.Mesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if ('wireframe' in m) m.wireframe = control.wireframe; }); } });
    }
    this.setVar(hero, '--gallery-p', p);
    this.setVar(hero, '--intro-out', smooth(0.02, 0.1, p));
    this.setVar(hero, '--outro-in', smooth(0.955, 0.99, p));
    this.setVar(hero, '--tour-in', smooth(0.38, 0.42, p) * (1 - smooth(0.955, 0.985, p)));
    this.setVar(hero, '--chapter-p', chapter % 1);
    this.setVar(hero, '--act-local', local);
    this.setVar(hero, '--tunnel-p', act === 'ring' ? 0 : act === 'tunnel' ? local : 1);
    this.setVar(hero, '--veil', veil);
    this.setVar(hero, '--pop', inRoom ? this.pop.amount : 0);
    this.css.render(this.media, this.camera);
    this.renderer.render(this.scene, this.camera);
    this.performanceFrames++;
    if (!this.performanceStart) this.performanceStart = now;
    if (now - this.performanceStart > 1500) { this.host.dataset.fps = (this.performanceFrames * 1000 / (now - this.performanceStart)).toFixed(1); this.performanceFrames = 0; this.performanceStart = now; }
    if (this.active !== index || this.act !== act || this.reported !== this.pop.active || now - this.lastState > 250) { this.active = index; this.act = act; this.reported = this.pop.active; this.lastState = now; this.state({ progress: p, active: index, ready: true, renderer: this.webgl ? 'webgl' : 'vector', act, actLocal: local, window: this.pop.active }); }
    // Adaptive quality: step the pixel ratio down 0.25 at a time while slow, then drop shadows, then pause extra film loops.
    if (animated && !this.adaptive) {
      this.frames++; this.elapsed += dt;
      if (this.elapsed > 2.5) {
        const fps = this.frames / this.elapsed; this.frames = 0; this.elapsed = 0;
        if (fps < 45 && this.webgl) {
          const r = this.renderer as T.WebGLRenderer;
          if (this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.25); r.setPixelRatio(this.dpr); }
          else if (r.shadowMap.enabled) r.shadowMap.enabled = false;
          else { this.lowFps = true; this.adaptive = true; }
        } else if (fps < 38) { this.lowFps = true; this.adaptive = true; }
      }
    }
    if (animated || Math.abs(raw - p) > 0.0003 || (!control.paused && gap > 0.03) || Math.abs(this.open - (control.exploded ? 1 : leave * 0.7)) > 0.001 || this.camera.position.distanceTo(this.cameraGoal) > 0.005) this.schedule(); else this.last = 0;
  };

  /**
   * Adaptive GIF budget: starts at 12 loops, adds 6 every ~1.2 s while frames stay smooth and the budget is in use,
   * up to every loop in view; drops quickly when frames slow, before the global quality fallback lowers sharpness.
   */
  private tuneGifBudget(dt: number, small: boolean) {
    const max = small ? 12 : 72, min = small ? 3 : 6;
    this.gifFrames++; this.gifTime += dt;
    if (this.gifTime < 1.2) return;
    const fps = this.gifFrames / this.gifTime; this.gifFrames = 0; this.gifTime = 0;
    const used = this.tunnel ? this.tunnel.playing >= this.gifBudget - 1 : false;
    if (fps >= 56 && used) this.gifBudget = Math.min(max, this.gifBudget + 6);
    else if (fps < 50) this.gifBudget = Math.max(min, this.gifBudget - 8);
  }

  /** Ring and tunnel camera: outside the ring with a slow drift, then down the axis toward the core. Returns the field of view. */
  private flyCamera(act: Act, local: number, baseFov: number) {
    const tunnel = this.tunnel!, { pos, look } = this.fly;
    const tanV = Math.tan(T.MathUtils.degToRad(baseFov / 2)), tanH = tanV * this.camera.aspect;
    const fit = (tunnel.bellRadius * (this.camera.aspect < 1 ? 0.95 : 1.12)) / Math.min(tanV, tanH);
    let fov = baseFov, roll = 0;
    if (act === 'ring') {
      const e = smooth(0, 1, local), t = this.time;
      // Nearly head-on, so the ring reads as concentric screens falling away to the core; on wide screens the ring sits right of the name.
      const side = this.camera.aspect > 1.2 ? fit * 0.2 : 0;
      const lean = this.camera.aspect < 1 ? 0.035 : 0.1;
      pos.set(fit * lean + Math.sin(t * 0.09) * 0.7, fit * lean * 0.7 + Math.sin(t * 0.07 + 1) * 0.35, fit * 0.98);
      pos.lerp(new T.Vector3(0, 0, 3.2), e);
      look.set(mix(-side, 0, e), mix(-fit * 0.02, 0, e), mix(-12, -26, e));
      roll = Math.sin(t * 0.05) * 0.03 * (1 - e);
    } else {
      const end = -tunnel.length + 4.5;
      const z = mix(3.2, end, local);
      pos.set(Math.sin(local * Math.PI * 2.2) * 0.55, -0.3 + Math.cos(local * Math.PI * 1.6) * 0.3 - 0.3 * (1 - local), z);
      look.set(pos.x * 0.25, pos.y * 0.25, z - 14);
      fov = baseFov + 14 * smooth(0, 0.22, local);
      roll = local * 0.42;
    }
    this.fly.roll = roll;
    pos.x += this.pointer.x * 0.35; pos.y -= this.pointer.y * 0.2;
    this.camera.position.copy(pos).add(this.tunnelOrigin);
    this.camera.lookAt(look.add(this.tunnelOrigin));
    if (roll) this.camera.rotateZ(roll);
    return fov;
  }

  /**
   * Places the case-study windows. Gallery: the stop's window rises from its place on the wall to a framed
   * window floating in the middle of the view, behind the guide and clear of the title card, then settles back.
   * Tunnel: each project's window hangs ahead of the camera at its stretch and the camera flies past it.
   * Returns the index of the window in front (or -1).
   */
  private updatePops(act: Act, chapter: number, entered: number, leave: number, inRoom: boolean, flight: boolean, animated: boolean) {
    const pops = this.pops; if (!pops) return -1;
    const { pose, right, up, fwd, wallPos, front, tilt } = this.pop, cam = this.camera;
    const mobile = this.host.clientWidth < 600;
    let best = -1, bestAmount = 0, top = 0, wallDim = 0, wallZ = this.pop.wallZ;
    const tanV = Math.tan(T.MathUtils.degToRad(cam.fov / 2)), tanH = tanV * cam.aspect;
    cam.getWorldDirection(fwd); right.set(1, 0, 0).applyQuaternion(cam.quaternion); up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    const n = pops.count;
    for (let i = 0; i < n; i++) {
      let amount = 0, alpha = 0;
      if (inRoom && this.webgl) {
        const rise = i === 0 ? smooth(0.45, 1, entered) : smooth(i - 0.05, i + 0.22, chapter);
        const fall = i === n - 1 ? 1 - smooth(0.2, 0.85, leave) : 1 - smooth(i + 0.84, i + 1.04, chapter);
        amount = rise * fall;
        if (amount > 0.002) {
          const wall = this.panels.find(p => p.project === i && Math.abs(p.angle - (i - 2) * Math.PI / 9) < 0.01) ?? this.panels[i];
          wallPos.set(0, 0, 1).applyQuaternion(wall.group.quaternion).multiplyScalar(0.12).add(wall.group.position);
          const depth = cam.position.distanceTo(wallPos) * (mobile ? 0.7 : 0.74);
          // Desktop: right of the middle and a little above it, 45% of the width: clear of the card (bottom left),
          // below the HUD and sound row (top right), above the guide. Phone: across the top half, under the
          // pause and sound rows (which stack at the top left there) and above the card.
          const sx = mobile ? 0 : 0.255, sy = mobile ? 0.26 : 0.13, share = mobile ? 0.88 : 0.45;
          front.copy(cam.position).addScaledVector(fwd, depth).addScaledVector(right, sx * depth * tanH).addScaledVector(up, sy * depth * tanV);
          const t = amount * amount * (3 - 2 * amount);
          pose.position.lerpVectors(wallPos, front, t).addScaledVector(up, Math.sin(t * Math.PI) * 0.35);
          tilt.setFromEuler(new T.Euler(0.03, mobile ? -0.06 : -0.13, 0.012));
          pose.quaternion.copy(wall.group.quaternion).slerp(this.pop.quat.copy(cam.quaternion).multiply(tilt), t);
          pose.width = mix(2.54, share * 2 * depth * tanH, t);
          alpha = smooth(0, 0.2, amount);
          top = Math.max(top, amount);
        }
      } else if (flight && this.tunnel && act !== 'gallery') {
        // Tunnel-local z of the window: just inside its project's stretch, so the walls around it are that project.
        const zw = this.tunnel.stretches[i] - 0.6, d = cam.position.z - this.tunnelOrigin.z - zw;
        // (smooth needs a rising range, so the fades are written as 1 - smooth.)
        // It pops up small far ahead and grows to fill about half the view; as the camera comes under it, it lifts a
        // little and fades out, so it never hangs over the HUD as a blurred slab.
        amount = (1 - smooth(7, 9.8, d)) * smooth(1.5, 2.1, d);
        if (amount > 0.002) {
          const pass = 1 - smooth(2.1, 5.2, d);
          pose.position.set(mobile ? 0 : 0.18 * (1 - pass), 0.22 + pass * pass * 0.5, zw).add(this.tunnelOrigin);
          pose.quaternion.setFromEuler(new T.Euler(0.04 + pass * 0.14, mobile ? 0 : -0.1, this.fly.roll + 0.035));
          // Never wider than the view: half of it on a laptop, 86% on a phone (measured where the window is fullest).
          const fit = (mobile ? 0.86 : 0.55) * 2 * Math.max(d, 4.8) * tanH;
          pose.width = Math.min(3.2, fit) * (0.5 + 0.5 * (1 - smooth(6.5, 9.8, d)));
          alpha = smooth(0, 0.35, amount) * smooth(3.4, 4.8, d);
          if (amount * alpha > wallDim) { wallDim = amount * alpha; wallZ = zw; }
        }
      }
      pops.place(i, pose, amount, alpha);
      if (amount * alpha > bestAmount) { bestAmount = amount * alpha; best = i; }
    }
    this.pop.amount = top; this.pop.wallDim = wallDim; this.pop.wallZ = wallZ;
    const active = bestAmount > 0.5 ? best : -1;
    if (active !== this.pop.active) this.host.dataset.window = active < 0 ? '' : caseStudies[active]?.slug ?? '';
    this.pop.active = active;
    pops.play(animated && this.visible && !document.hidden ? active : -1);
    return active;
  }

  /** The floor point under a fixed spot of the frame, seen from where the camera is heading (not where it is). */
  private guideSpot(mobile: boolean) {
    const c = this.goalCam;
    c.fov = mobile ? 56 : 43; c.aspect = this.camera.aspect; c.updateProjectionMatrix();
    c.position.copy(this.cameraGoal); c.lookAt(this.target); c.updateMatrixWorld();
    this.ray.setFromCamera(new T.Vector2(mobile ? 0.52 : 0.8, mobile ? -0.1 : -0.6), c);
    const { origin, direction } = this.ray.ray;
    const t = direction.y < -0.01 ? -origin.y / direction.y : 6;
    this.spot.copy(origin).addScaledVector(direction, t).setY(0);
    const r = Math.hypot(this.spot.x, this.spot.z);
    if (r > 5.4) this.spot.multiplyScalar(5.4 / r);
    return this.spot;
  }

  /**
   * Room walls: the active stop's column shows its project's captures, every other screen one of Ujjawal's GIF loops.
   * Posters load as a screen first shows its GIF and faces the camera; the `cap` GIF screens nearest the camera play,
   * re-ranked only when the stop changes. A screen that stops playing is released back to its poster.
   */
  private roomWalls(inRoom: boolean, index: number, cap: number) {
    const col = stopCol(index);
    for (const panel of this.panels) {
      const gif = !!panel.gifPoster && panel.col !== col;
      if (gif !== panel.gif) { panel.gif = gif; panel.html.element.classList.toggle('is-gif', gif); }
      if (gif && inRoom && panel.opacity > 0 && !panel.gifImg.src && panel.gifPoster) panel.gifImg.src = panel.gifPoster;
    }
    const key = inRoom && cap > 0 ? `${index}:${cap}` : '';
    if (key !== this.roomPlay.key) {
      this.roomPlay.key = key;
      const chosen = new Set<Panel>();
      if (key) {
        const ranked = this.panels.filter(p => p.gif && p.gifSrc).map(p => {
          const facing = new T.Vector3(0, 0, 1).applyQuaternion(p.group.quaternion).dot(this.cameraGoal.clone().sub(p.base).normalize());
          return { p, score: facing / Math.max(1, p.base.distanceTo(this.cameraGoal)), facing };
        }).filter(r => r.facing > 0.5).sort((a, b) => b.score - a.score);
        for (const { p } of ranked.slice(0, cap)) chosen.add(p);
      }
      this.roomPlay.set = chosen;
      for (const panel of this.panels) if (panel.video && !chosen.has(panel)) this.releaseRoomVideo(panel);
    }
    for (const panel of this.roomPlay.set) {
      let v = panel.video;
      if (!v) {
        v = document.createElement('video');
        v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
        // Attributes as well as properties: some browsers only honour muted/playsinline playback from attributes.
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.disableRemotePlayback = true;
        v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
        // The poster stays underneath; the loop fades in once it is really playing, so nothing flashes.
        const live = v; live.addEventListener('playing', () => live.classList.add('is-live'));
        v.src = panel.gifSrc!;
        panel.gifImg.after(v); panel.video = v;
      }
      if (v.paused && !panel.playPending) { panel.playPending = true; v.play().then(() => { panel.playPending = false; }).catch(() => { panel.playPending = false; }); }
    }
  }

  private releaseRoomVideo(panel: Panel) {
    const v = panel.video; if (!v) return;
    v.pause(); v.removeAttribute('src'); v.load(); v.remove();
    panel.video = null; panel.playPending = false;
  }

  private setVar(hero: HTMLElement, name: string, value: number) {
    const text = (Math.round(value * 500) / 500).toFixed(3);
    if (this.cssVars.get(name) !== text) { this.cssVars.set(name, text); hero.style.setProperty(name, text); }
  }

  dispose() {
    this.disposed = true; cancelAnimationFrame(this.frame); clearTimeout(this.idleTimer); this.observer.disconnect(); this.viewport.disconnect();
    this.avatar.dispose();
    this.tunnel?.dispose();
    this.pops?.dispose(); this.dim.remove(); this.flash?.material.map?.dispose();
    for (const panel of this.panels) this.releaseRoomVideo(panel);
    this.host.removeEventListener('pointermove', this.pointerMove); this.host.removeEventListener('pointerleave', this.pointerLeave); this.host.removeEventListener('pointerdown', this.pointerDown); this.host.removeEventListener('click', this.onClick, true);
    window.removeEventListener('pointerup', this.pointerUp); window.removeEventListener('scroll', this.wake); document.removeEventListener('visibilitychange', this.onVisibility); this.motion.removeEventListener('change', this.wake);
    const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>();
    this.scene.traverse(o => { if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) { geometries.add(o.geometry); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => materials.add(m)); } });
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); this.environment?.dispose();
    if (this.webgl) { this.renderer.domElement.removeEventListener('webglcontextlost', this.contextLost); const r = this.renderer as T.WebGLRenderer; r.dispose(); r.forceContextLoss(); }
    this.renderer.domElement.remove(); this.css.domElement.remove(); delete this.host.dataset.ready;
  }
}
