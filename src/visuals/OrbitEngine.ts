import * as THREE from 'three';

export type OrbitControls = { paused: boolean; blueprint: boolean; held: boolean };

/** A procedural scene, with real HTML links projected from the same world coordinates. */
export class OrbitEngine {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  private world = new THREE.Group();
  private globe: THREE.Mesh;
  private stars: THREE.Points;
  private rings: THREE.Mesh[] = [];
  private observer: ResizeObserver;
  private visibility: IntersectionObserver;
  private frame = 0;
  private last = 0;
  private angle = 0.08;
  private target = 0.08;
  private width = 1;
  private height = 1;
  private visible = true;
  private disposed = false;
  private pointer = new THREE.Vector2();
  private motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private nodes: HTMLElement[];
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private point = new THREE.Vector3();
  private frames = 0;
  private elapsed = 0;
  private adaptive = false;

  constructor(private host: HTMLElement, private controls: () => OrbitControls) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
    if (context) {
      try {
        this.renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true, powerPreference: 'low-power' });
        this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.setClearColor(0x000000, 0);
        canvas.setAttribute('aria-hidden', 'true');
        canvas.addEventListener('webglcontextlost', this.onContextLost);
        host.prepend(canvas);
      } catch { this.renderer = null; }
    }
    host.dataset.renderer = this.renderer ? 'webgl' : 'css';
    this.nodes = [...host.querySelectorAll<HTMLElement>('.orbit-project')];
    this.scene.add(this.world);
    this.camera.position.z = 10;

    const geo = this.geometry(new THREE.SphereGeometry(1.3, 48, 32));
    const material = this.material(new THREE.MeshPhysicalMaterial({
      color: 0x17395c, metalness: 0.75, roughness: 0.27, clearcoat: 1,
      emissive: 0x051a32, emissiveIntensity: 0.6, transparent: true, opacity: 0.52,
    }));
    this.globe = new THREE.Mesh(geo, material);
    this.world.add(this.globe);

    const grid = new THREE.LineSegments(
      this.geometry(new THREE.WireframeGeometry(this.geometry(new THREE.SphereGeometry(1.34, 22, 12)))),
      this.material(new THREE.LineBasicMaterial({ color: 0x619bd2, transparent: true, opacity: 0.16 })),
    );
    this.world.add(grid);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        this.geometry(new THREE.TorusGeometry(2.7 + i * 0.19, 0.008, 6, 160)),
        this.material(new THREE.MeshBasicMaterial({ color: i === 1 ? 0xf0a67d : 0x6ba7ed, transparent: true, opacity: i === 1 ? 0.5 : 0.24 })),
      );
      ring.rotation.set(0.6 + i * 0.35, i * 0.25, -0.32 + i * 0.3);
      this.rings.push(ring);
      this.world.add(ring);
    }
    const coreLight = new THREE.PointLight(0x6bafff, 70, 18);
    coreLight.position.set(2, 3, 5);
    this.scene.add(coreLight);
    const warm = new THREE.PointLight(0xffb798, 36, 16);
    warm.position.set(-4, -2, 3);
    this.scene.add(warm, new THREE.AmbientLight(0x8cadde, 1.4));

    const positions = new Float32Array(1050 * 3);
    const colors = new Float32Array(positions.length);
    for (let i = 0; i < 1050; i++) {
      // Deterministic distribution, stable across mounts and responsive sizes.
      const a = i * 2.399963;
      const r = 2.4 + Math.sqrt((i + 1) / 1050) * 8.3;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = Math.sin(a) * r * 0.8;
      positions[i * 3 + 2] = -2 - ((i * 73) % 100) / 16;
      const c = new THREE.Color(i % 7 === 0 ? 0xe8ba91 : 0x82a9d7);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    const starGeometry = this.geometry(new THREE.BufferGeometry());
    starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.stars = new THREE.Points(starGeometry, this.material(new THREE.PointsMaterial({
      size: 0.018, transparent: true, opacity: 0.8, vertexColors: true, sizeAttenuation: true, depthWrite: false,
    })));
    this.scene.add(this.stars);

    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(host);
    this.visibility = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible) this.wake();
    }, { rootMargin: '150px' });
    this.visibility.observe(host);
    host.addEventListener('pointermove', this.move);
    host.addEventListener('pointerleave', this.leave);
    window.addEventListener('scroll', this.wake, { passive: true });
    document.addEventListener('visibilitychange', this.wake);
    this.motion.addEventListener('change', this.wake);
    this.resize();
    host.dataset.scene = 'ready';
  }

  private geometry<T extends THREE.BufferGeometry>(g: T): T { this.geometries.push(g); return g; }
  private material<T extends THREE.Material>(m: T): T { this.materials.push(m); return m; }
  private resize = () => {
    this.width = this.host.clientWidth;
    this.height = this.host.clientHeight;
    this.renderer?.setSize(this.width, this.height);
    this.camera.aspect = this.width / Math.max(1, this.height);
    this.camera.position.z = this.width < 500 ? 11.5 : 10;
    this.camera.updateProjectionMatrix();
    this.wake();
  };
  private move = (e: PointerEvent) => {
    const rect = this.host.getBoundingClientRect();
    this.pointer.set((e.clientX - rect.left) / rect.width - 0.5, (e.clientY - rect.top) / rect.height - 0.5);
    this.wake();
  };
  private leave = () => { this.pointer.set(0, 0); this.wake(); };
  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.renderer = null;
    this.host.dataset.renderer = 'css';
    this.wake();
  };
  turn = (direction: number) => { this.target += direction * Math.PI * 2 / this.nodes.length; this.wake(); };
  wake = () => {
    if (!this.frame && !this.disposed && this.visible && !document.hidden) this.frame = requestAnimationFrame(this.draw);
  };
  private draw = (now: number) => {
    this.frame = 0;
    if (this.disposed || !this.visible || document.hidden) { this.last = 0; return; }
    const dt = this.last ? Math.min(0.07, (now - this.last) / 1000) : 0.016;
    this.last = now;
    const control = this.controls();
    const still = this.motion.matches;
    const moving = !still && !control.paused && !control.held;
    if (moving) this.target += dt * 0.055;
    this.angle += (this.target - this.angle) * (still ? 1 : 1 - Math.exp(-dt * 5));
    const hero = this.host.closest('.orbit-hero')?.getBoundingClientRect();
    const progress = still || !hero ? 0 : THREE.MathUtils.clamp(-hero.top / hero.height, 0, 1);
    this.camera.position.x += ((still ? 0 : this.pointer.x * 0.22) - this.camera.position.x) * 0.04;
    this.camera.position.y += ((still ? 0 : -this.pointer.y * 0.18) - this.camera.position.y) * 0.04;
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld();
    this.world.rotation.y = this.angle * 0.15;
    this.world.rotation.z = 0.12 + progress * 0.25;
    const mat = this.globe.material as THREE.MeshPhysicalMaterial;
    mat.wireframe = control.blueprint;
    mat.opacity = control.blueprint ? 0.26 : 0.52;
    this.host.dataset.blueprint = String(control.blueprint);
    this.host.style.setProperty('--orbit-angle', `${(this.angle * 8).toFixed(2)}deg`);
    this.stars.rotation.z = this.angle * 0.025;
    this.rings.forEach((ring, i) => { ring.rotation.z = -0.32 + i * 0.3 + this.angle * (i % 2 ? -0.12 : 0.08); });

    const spread = (this.width < 500 ? 2.35 : 2.95) + progress * 0.35;
    this.nodes.forEach((node, i) => {
      const a = this.angle + i * Math.PI * 2 / this.nodes.length - Math.PI / 2;
      const z = Math.sin(a * 2) * 0.48;
      this.point.set(Math.cos(a) * spread, Math.sin(a) * 2.5, z).project(this.camera);
      const narrow = this.width < 500;
      const x = narrow ? this.width / 2 + Math.cos(a) * ((this.width - node.offsetWidth) / 2 - 5) : (this.point.x * 0.5 + 0.5) * this.width;
      const y = narrow ? this.height / 2 - Math.sin(a) * ((this.height - node.offsetHeight) / 2 - 12) : (-this.point.y * 0.5 + 0.5) * this.height;
      const scale = 0.91 + (z + 0.5) * 0.09;
      node.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`;
      node.style.zIndex = String(z > 0 ? 5 : 2);
    });
    this.renderer?.render(this.scene, this.camera);
    if (moving && !this.adaptive && dt > 0) {
      this.elapsed += dt;
      this.frames++;
      if (this.elapsed > 3) {
        if (this.frames / this.elapsed < 38) this.renderer?.setPixelRatio(1);
        this.adaptive = true;
      }
    }
    if (moving || Math.abs(this.target - this.angle) > 0.001) this.wake();
    else this.last = 0;
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.visibility.disconnect();
    this.host.removeEventListener('pointermove', this.move);
    this.host.removeEventListener('pointerleave', this.leave);
    window.removeEventListener('scroll', this.wake);
    document.removeEventListener('visibilitychange', this.wake);
    this.motion.removeEventListener('change', this.wake);
    this.renderer?.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    delete this.host.dataset.scene;
    delete this.host.dataset.renderer;
  }
}
