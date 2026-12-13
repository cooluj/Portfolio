import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type Surface = (color: number, metal?: number, rough?: number, glow?: number) => T.Material;
type VectorSkin = { source: T.SkinnedMesh; display: T.Mesh; positions: T.BufferAttribute };

/** A finished humanoid mesh with blended skeletal clips. This is a gallery guide, not a claimed scan of the designer. */
export class Avatar {
  readonly root = new T.Group();
  private model: T.Group | null = null;
  private mixer: T.AnimationMixer | null = null;
  private idle: T.AnimationAction | null = null;
  private walk: T.AnimationAction | null = null;
  private head: T.Object3D | undefined;
  private vectorSkins: VectorSkin[] = [];
  private last = 0;
  private blend = 0;
  private disposed = false;
  private v = new T.Vector3();
  private relative = new T.Matrix4();
  private inverse = new T.Matrix4();
  private lookRotation = new T.Quaternion();

  constructor(surface: Surface, private webgl: boolean, ready: () => void) {
    this.root.name = 'Animated gallery guide';
    this.root.visible = false;
    new GLTFLoader().load(`${import.meta.env.BASE_URL}models/human-guide.glb`, gltf => {
      if (this.disposed) {
        gltf.scene.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); } });
        return;
      }
      this.model = gltf.scene;
      const box = new T.Box3().setFromObject(gltf.scene), size = box.getSize(new T.Vector3());
      const scale = 2.48 / size.y;
      gltf.scene.scale.multiplyScalar(scale);
      gltf.scene.position.y -= box.min.y * scale;
      this.root.add(gltf.scene);
      this.mixer = new T.AnimationMixer(gltf.scene);
      const idle = gltf.animations.find(c => c.name.toLowerCase() === 'idle');
      const walk = gltf.animations.find(c => c.name.toLowerCase() === 'walk');
      if (idle) { this.idle = this.mixer.clipAction(idle); this.idle.play(); }
      if (walk) { this.walk = this.mixer.clipAction(walk); this.walk.play(); this.walk.setEffectiveWeight(0); }
      this.head = gltf.scene.getObjectByName('mixamorigHead') ?? gltf.scene.getObjectByName('head') ?? gltf.scene.getObjectByName('Head');
      const skins: T.SkinnedMesh[] = [];
      gltf.scene.traverse(o => {
        if (!(o instanceof T.Mesh)) return;
        // Keep the character's own textured materials (skin, hair, shirt, trousers, shoes).
        // Only an untextured placeholder material gets the gallery surface.
        const old = Array.isArray(o.material) ? o.material : [o.material];
        const textured = old.some(m => (m as T.MeshStandardMaterial).map);
        if (!textured) {
          const joint = old.some(m => /joint/i.test(m.name));
          o.material = surface(joint ? 0x1c1a18 : 0x8a7f76, joint ? 0.68 : 0.82, joint ? 0.48 : 0.29);
          old.forEach(m => m.dispose());
        }
        o.castShadow = true; o.receiveShadow = true;
        if (o instanceof T.SkinnedMesh) { o.frustumCulled = false; skins.push(o); }
      });
      this.mixer.update(0); this.root.updateMatrixWorld(true);
      if (!this.webgl) for (const source of skins) {
        source.visible = false;
        const geometry = source.geometry.clone();
        const positions = new T.Float32BufferAttribute(new Float32Array(source.geometry.attributes.position.count * 3), 3);
        geometry.setAttribute('position', positions); geometry.deleteAttribute('skinIndex'); geometry.deleteAttribute('skinWeight');
        const display = new T.Mesh(geometry, source.material); display.frustumCulled = false; display.matrixAutoUpdate = false;
        this.root.add(display); this.vectorSkins.push({ source, display, positions });
      }
      this.bake(); this.root.visible = true; ready();
    }, undefined, () => {
      // The space and its five projects remain complete if the optional figure cannot load.
      ready();
    });
  }

  private bake() {
    if (!this.vectorSkins.length) return;
    this.root.updateMatrixWorld(true); this.inverse.copy(this.root.matrixWorld).invert();
    for (const item of this.vectorSkins) {
      item.source.skeleton.update();
      this.relative.multiplyMatrices(this.inverse, item.source.matrixWorld); item.display.matrix.copy(this.relative);
      for (let i = 0; i < item.positions.count; i++) {
        item.source.getVertexPosition(i, this.v); item.positions.setXYZ(i, this.v.x, this.v.y, this.v.z);
      }
      item.positions.needsUpdate = true;
      item.display.geometry.computeVertexNormals();
    }
  }

  pose(time: number, stride: number, look: number, still = false) {
    if (!this.mixer || !this.model) return;
    const dt = this.last ? Math.max(0, Math.min(0.08, time - this.last)) : 0.016; this.last = time;
    this.blend = still ? 0 : T.MathUtils.lerp(this.blend, T.MathUtils.clamp(stride, 0, 1), 1 - Math.exp(-dt * 8));
    this.idle?.setEffectiveWeight(1 - this.blend);
    this.walk?.setEffectiveWeight(this.blend);
    this.walk?.setEffectiveTimeScale(0.65 + this.blend * 0.25);
    this.mixer.update(still ? 0 : dt);
    if (this.head) { this.lookRotation.setFromAxisAngle(T.Object3D.DEFAULT_UP, T.MathUtils.clamp(look, -0.22, 0.22)); this.head.quaternion.multiply(this.lookRotation); }
    this.bake();
  }

  dispose() {
    this.disposed = true;
    this.mixer?.stopAllAction();
    if (this.model) this.mixer?.uncacheRoot(this.model);
  }
}
