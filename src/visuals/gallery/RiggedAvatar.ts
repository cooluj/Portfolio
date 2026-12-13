import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type Surface = (color: number, metal?: number, rough?: number, glow?: number) => T.Material;
type VectorSkin = { source: T.SkinnedMesh; display: T.Mesh; positions: T.BufferAttribute };

/**
 * The figure carries its own light rig inside the shader, so it reads in the dark blue room without
 * brightening anything else: a soft warm key from the viewer's upper left, a cool fill from the right,
 * a sky and floor ambient, a crisp blue rim on the far edge and a gentle specular on hair and skin.
 * Directions are in view space, so he stays lit as he walks and turns. The room's own lights add a
 * small coloured tint on top. Diffuse light goes through five soft tone steps (stylised, not flat).
 */
const FIGURE_LIGHT = /* glsl */`
  vec3 avAlbedo = max( diffuseColor.rgb, vec3( 0.002 ) );
  #if defined( FIGURE_SKIN ) && ! defined( FIGURE_EYES )
    avAlbedo = mix( avAlbedo, vec3( dot( avAlbedo, vec3( 0.3, 0.59, 0.11 ) ) ), 0.14 ) * 0.94;
  #endif
  vec3 avN = normalize( normal );
  vec3 avV = normalize( vViewPosition );
  #ifdef FIGURE_EYES
    float avEyes = 1.0;
  #else
    float avEyes = 0.0;
  #endif
  // the room's lights, as a capped tint so a close coloured lamp colours him without bleaching him
  vec3 avRoom = ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) / avAlbedo;
  avRoom = min( avRoom, vec3( 0.9 ) );
  // five tone key: deep shadow, shadow, half tone, light, top light, with soft steps between
  const vec3 avKeyDir = vec3( -0.68, 0.5, 0.54 );
  float avNL = dot( avN, normalize( avKeyDir ) );
  float avTone = 0.16
    + 0.2 * smoothstep( -0.5, -0.3, avNL )
    + 0.22 * smoothstep( -0.04, 0.14, avNL )
    + 0.24 * smoothstep( 0.36, 0.52, avNL )
    + 0.18 * smoothstep( 0.72, 0.86, avNL );
  float avFill = smoothstep( -0.2, 0.6, dot( avN, normalize( vec3( 0.75, 0.05, 0.66 ) ) ) );
  float avSky = avN.y * 0.5 + 0.5;
  vec3 avLight = vec3( 1.02, 0.97, 0.9 ) * avTone
    + vec3( 0.13, 0.17, 0.26 ) * avFill
    + mix( vec3( 0.05, 0.06, 0.1 ), vec3( 0.13, 0.15, 0.2 ), avSky )
    + avRoom * 0.2;
  vec3 avColor = avAlbedo * avLight;
  // gentle specular from the key: a soft sheen on skin, a brighter cool band on the hair
  vec3 avH = normalize( normalize( avKeyDir ) + avV );
  float avNH = max( dot( avN, avH ), 0.0 );
  float avSpecK = 0.0;
  vec3 avSpecC = vec3( 1.0, 0.94, 0.86 );
  #ifdef FIGURE_SKIN
    avSpecK = 0.045 * smoothstep( 0.3, 0.85, pow( avNH, 20.0 ) ) * ( 1.0 - avEyes );
  #endif
  #if defined( FIGURE_OUTFIT ) && defined( USE_MAP )
    float avHair = step( 0.5, vMapUv.x ) * step( vMapUv.x, 0.75 );
    avSpecK = avHair * 0.07 * smoothstep( 0.4, 0.7, pow( avNH, 18.0 ) );
    avSpecC = vec3( 0.62, 0.72, 1.0 );
  #endif
  avColor += avSpecC * avSpecK;
  // blue rim: a crisp edge on his far side and a fainter one all round, so the black shirt and hair separate from the room
  float avFres = 1.0 - clamp( dot( avN, avV ), 0.0, 1.0 );
  float avRimSide = smoothstep( -0.15, 0.45, dot( avN, normalize( vec3( 0.82, 0.32, -0.46 ) ) ) );
  float avRim = smoothstep( 0.52, 0.7, avFres ) * avRimSide * 0.42 + smoothstep( 0.6, 1.0, avFres ) * 0.12;
  avColor += vec3( 0.3, 0.52, 1.0 ) * avRim * ( 1.0 - avEyes ) * mix( vec3( 1.0 ), avAlbedo * 2.0 + 0.5, 0.25 );
  // soft shoulder instead of a hard clip, so the cream trousers and white sneakers keep their folds
  avColor = mix( avColor, 0.7 + 0.3 * ( 1.0 - exp( -( avColor - 0.7 ) / 0.3 ) ), step( 0.7, avColor ) );
  outgoingLight = avColor + totalEmissiveRadiance;
`;

/** Stylised shading for the loaded figure: his painted colours lit by his own rig (see FIGURE_LIGHT). */
function toonMaterial(source: T.Material, kind: 'skin' | 'outfit' | 'eyes') {
  const old = source as T.MeshStandardMaterial;
  const material = new T.MeshToonMaterial({
    name: `${old.name || 'part'} toon`,
    color: old.map ? 0xffffff : old.color?.clone() ?? new T.Color(0xffffff),
    map: old.map ?? null,
    emissive: 0xffffff,
    emissiveMap: old.map ?? null,
    emissiveIntensity: kind === 'eyes' ? 0.22 : 0,
  });
  if (!old.map) material.emissive.copy(material.color);
  material.defines = { [kind === 'eyes' ? 'FIGURE_EYES' : kind === 'skin' ? 'FIGURE_SKIN' : 'FIGURE_OUTFIT']: '' };
  if (kind === 'eyes') material.defines.FIGURE_SKIN = '';
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_toon_pars_fragment>', /* glsl */`
varying vec3 vViewPosition;
struct ToonMaterial { vec3 diffuseColor; };
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
  vec3 c = directLight.color * saturate( dot( geometryNormal, directLight.direction ) * 0.6 + 0.4 );
  reflectedLight.directDiffuse += c * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`)
      .replace('#include <opaque_fragment>', `${FIGURE_LIGHT}\n  #include <opaque_fragment>`);
  };
  material.toneMapped = false;
  material.fog = false;
  return material;
}

/** Outline: the back faces pushed out about a pixel and sunk behind the surface, so it only draws at the silhouette. */
function outlineMaterial(resolution: T.Vector2) {
  const material = new T.MeshBasicMaterial({ name: 'figure outline', color: 0x070a14, side: T.BackSide, fog: false });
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
  vec4 inkView = mvPosition; inkView.z -= 0.05;
  gl_Position = projectionMatrix * inkView;
  vec2 inkDir = ( projectionMatrix * vec4( inkNormal, 0.0 ) ).xy;
  inkDir = normalize( inkDir * inkResolution + 1e-5 );
  float inkPx = clamp( 0.006 * projectionMatrix[ 1 ][ 1 ] * inkResolution.y * 0.5 / gl_Position.w, 0.7, 1.8 );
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

  /** Swap the loaded materials for the figure's own lit ones and, with WebGL, add the thin outline hull. */
  private toon(scene: T.Object3D, surface: Surface) {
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
        const t = toonMaterial(m, eyes ? 'eyes' : /outfit/i.test(m.name) ? 'outfit' : 'skin');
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
