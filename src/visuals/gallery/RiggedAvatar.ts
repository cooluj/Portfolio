import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type Surface = (color: number, metal?: number, rough?: number, glow?: number) => T.Material;
type VectorSkin = { source: T.SkinnedMesh; display: T.Mesh; positions: T.BufferAttribute };

/** Hard three-step ramp (deep shadow, half tone, light) read by MeshToonMaterial. */
function toonRamp() {
  const steps = 16, data = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) {
    const x = (i + 0.5) / steps; // dot(N, L) * 0.5 + 0.5
    const v = x < 0.5 ? 0.34 : x < 0.7 ? 0.72 : 1;
    data.set([v * 255, v * 255, v * 255, 255], i * 4);
  }
  const ramp = new T.DataTexture(data, steps, 1, T.RGBAFormat);
  ramp.minFilter = T.NearestFilter; ramp.magFilter = T.NearestFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true;
  return ramp;
}

/**
 * Comic look for the loaded figure: flat painted colour through a stepped ramp,
 * each light capped so a close coloured lamp tints rather than bleaches him, a
 * little self colour so he never goes muddy under blue light, and a sparse
 * hatch in deep shadow.
 */
function toonMaterial(source: T.Material, ramp: T.Texture, eyes: boolean) {
  const old = source as T.MeshStandardMaterial;
  const material = new T.MeshToonMaterial({
    name: `${old.name || 'part'} toon`,
    color: old.map ? 0xffffff : old.color?.clone() ?? new T.Color(0xffffff),
    map: old.map ?? null,
    gradientMap: ramp,
    emissive: 0xffffff,
    emissiveMap: old.map ?? null,
    emissiveIntensity: eyes ? 0.35 : 0,
  });
  if (!old.map) material.emissive.copy(material.color);
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_toon_pars_fragment>', /* glsl */`
varying vec3 vViewPosition;
struct ToonMaterial { vec3 diffuseColor; };
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
  vec3 c = directLight.color;
  c *= min( 1.0, 4.2 / max( max( c.r, c.g ), max( c.b, 1e-4 ) ) );
  reflectedLight.directDiffuse += getGradientIrradiance( geometryNormal, directLight.direction ) * c * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`)
      .replace('#include <opaque_fragment>', /* glsl */`
  // Posterise the summed light into four flat tones, keeping its hue as a tint (cool shadows, blue rims).
  vec3 toonAlbedo = max( diffuseColor.rgb, vec3( 0.004 ) );
  vec3 toonL = ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) / toonAlbedo;
  float toonT = dot( toonL, vec3( 0.3, 0.59, 0.11 ) );
  vec3 toonTint = toonL / max( max( toonL.r, toonL.g ), max( toonL.b, 1e-4 ) );
  float toonW = max( fwidth( toonT ), 1e-4 );
  float toonMid = smoothstep( 0.55 - toonW, 0.55 + toonW, toonT );
  float toonLitBand = smoothstep( 1.15 - toonW, 1.15 + toonW, toonT );
  float toonHigh = smoothstep( 3.0 - toonW, 3.0 + toonW, toonT );
  float toonBand = 0.62 + 0.26 * toonMid + 0.18 * toonLitBand + 0.14 * toonHigh;
  float toonTintK = 0.55 - 0.2 * toonMid - 0.17 * toonLitBand;
  outgoingLight = toonAlbedo * toonBand * mix( vec3( 1.0 ), toonTint, toonTintK ) + totalEmissiveRadiance;
  float toonHatch = step( 0.72, fract( ( gl_FragCoord.x + gl_FragCoord.y ) * 0.22 ) );
  outgoingLight *= 1.0 - 0.3 * toonHatch * ( 1.0 - smoothstep( 0.3, 0.42, toonT ) );
  // Comic rim light: a soft blue edge so he reads against the dark room (his shirt is black).
  float toonRim = pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), 3.0 );
  outgoingLight += vec3( 0.36, 0.58, 1.0 ) * toonRim * 0.5;
  #include <opaque_fragment>`);
  };
  material.toneMapped = false;
  material.fog = false;
  return material;
}

/** Ink line: the back faces of the skinned mesh pushed out along the normal by a few screen pixels. */
function outlineMaterial(resolution: T.Vector2) {
  const material = new T.MeshBasicMaterial({ name: 'ink outline', color: 0x07060a, side: T.BackSide });
  material.toneMapped = false;
  material.onBeforeCompile = shader => {
    shader.uniforms.inkResolution = { value: resolution };
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform vec2 inkResolution;\nvoid main() {')
      .replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
  #ifdef USE_SKINNING
    vec3 inkNormal = normalize( normalMatrix * objectNormal );
  #else
    vec3 inkNormal = normalize( normalMatrix * normal );
  #endif
  // sink the hull a little behind the surface so only the silhouette and deep folds ink, not every dimple
  vec4 inkView = mvPosition; inkView.z -= 0.022;
  gl_Position = projectionMatrix * inkView;
  vec2 inkDir = ( projectionMatrix * vec4( inkNormal, 0.0 ) ).xy;
  inkDir = normalize( inkDir * inkResolution + 1e-5 );
  float inkPx = clamp( 0.012 * projectionMatrix[ 1 ][ 1 ] * inkResolution.y * 0.5 / gl_Position.w, 1.0, 4.0 );
  gl_Position.xy += inkDir * inkPx * 2.0 / inkResolution * gl_Position.w;`);
  };
  return material;
}

/** A finished humanoid mesh with blended skeletal clips. This is a gallery guide, not a claimed scan of the designer. */
export class Avatar {
  readonly root = new T.Group();
  private model: T.Group | null = null;
  private mixer: T.AnimationMixer | null = null;
  private idle: T.AnimationAction | null = null;
  private walk: T.AnimationAction | null = null;
  private head: T.Object3D | undefined;
  private vectorSkins: VectorSkin[] = [];
  private owned: (T.Material | T.Texture)[] = [];
  private inkSize = new T.Vector2(1, 1);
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
      this.toon(gltf.scene, surface);
      this.mixer.update(0); this.root.updateMatrixWorld(true);
      const skins: T.SkinnedMesh[] = [];
      gltf.scene.traverse(o => { if (o instanceof T.SkinnedMesh && !o.userData.ink) skins.push(o); });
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

  /** Swap the loaded materials for toon ones and, with WebGL, add the ink outline hull. */
  private toon(scene: T.Object3D, surface: Surface) {
    const ramp = toonRamp(); this.owned.push(ramp);
    const ink = this.webgl ? outlineMaterial(this.inkSize) : null;
    if (ink) this.owned.push(ink);
    const meshes: T.Mesh[] = [];
    scene.traverse(o => { if (o instanceof T.Mesh) meshes.push(o); });
    for (const o of meshes) {
      const old = Array.isArray(o.material) ? o.material : [o.material];
      const eyes = /eye/i.test(o.name);
      const textured = old.some(m => (m as T.MeshStandardMaterial).map);
      const next = old.map(m => {
        if (!textured) {
          const joint = /joint/i.test(m.name);
          return surface(joint ? 0x1c1a18 : 0x8a7f76, joint ? 0.68 : 0.82, joint ? 0.48 : 0.29);
        }
        const t = toonMaterial(m, ramp, eyes);
        if (!this.webgl) { t.emissive.setRGB(0, 0, 0); t.emissiveMap = null; t.onBeforeCompile = () => undefined; }
        this.owned.push(t);
        return t;
      });
      old.forEach(m => m.dispose());
      o.material = Array.isArray(o.material) ? next : next[0];
      o.castShadow = true; o.receiveShadow = !eyes;
      if (o instanceof T.SkinnedMesh) o.frustumCulled = false;
      if (ink && o instanceof T.SkinnedMesh && !eyes && o.parent) {
        const hull = new T.SkinnedMesh(o.geometry, ink);
        hull.name = `${o.name} ink`; hull.userData.ink = true;
        hull.position.copy(o.position); hull.quaternion.copy(o.quaternion); hull.scale.copy(o.scale);
        hull.bind(o.skeleton, o.bindMatrix);
        hull.frustumCulled = false; hull.castShadow = false; hull.receiveShadow = false;
        hull.onBeforeRender = renderer => { renderer.getDrawingBufferSize(this.inkSize); };
        o.parent.add(hull);
      }
    }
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
    this.owned.forEach(item => item.dispose());
    this.owned = [];
  }
}
