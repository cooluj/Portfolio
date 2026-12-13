import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type Surface = (color: number, metal?: number, rough?: number, glow?: number) => T.Material;
type VectorSkin = { source: T.SkinnedMesh; display: T.Mesh; positions: T.BufferAttribute };

/**
 * Anime cel look for the figure, with its own light rig inside the shader so he reads in the dark
 * blue room without brightening anything else. A key from the viewer's upper left splits each
 * surface into clean flat tones: blue-violet shadow, lit colour and a highlight band, with a
 * screen tone of fine diagonal lines only in the deepest shadow and a crisp blue rim on the far
 * edge. Band edges are antialiased with fwidth, so shadow shapes stay clean with no speckle.
 * Directions are in view space, so he stays lit as he walks and turns; the room's lights add a
 * small coloured tint.
 */
const FIGURE_LIGHT = /* glsl */`
  vec3 avAlbedo = max( diffuseColor.rgb, vec3( 0.002 ) );
  float avLum = dot( avAlbedo, vec3( 0.3, 0.59, 0.11 ) );
  #ifdef FIGURE_OUTFIT
    // confident colour: a touch more saturation, and the near-black shirt and hair lifted so their tones read
    avAlbedo = clamp( mix( vec3( avLum ), avAlbedo, 1.25 ), 0.0, 1.0 );
    avAlbedo = max( avAlbedo, avAlbedo * 0.6 + vec3( 0.022, 0.022, 0.03 ) );
  #endif
  vec3 avN = normalize( normal );
  vec3 avV = normalize( vViewPosition );
  #ifdef FIGURE_EYES
    float avEyes = 1.0;
  #else
    float avEyes = 0.0;
  #endif
  vec3 avRoom = min( ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) / avAlbedo, vec3( 0.8 ) );
  const vec3 avKeyDir = vec3( -0.62, 0.52, 0.58 );
  float avNL = dot( avN, normalize( avKeyDir ) );
  float avW = clamp( fwidth( avNL ) * 0.9, 0.004, 0.08 );
  float avLit = smoothstep( 0.02 - avW, 0.02 + avW, avNL );
  float avTop = smoothstep( 0.66 - avW, 0.66 + avW, avNL );
  float avDeep = 1.0 - smoothstep( -0.48 - avW, -0.48 + avW, avNL );
  #ifdef FIGURE_SKIN
    vec3 avShade = vec3( 0.6, 0.42, 0.5 );
  #else
    vec3 avShade = vec3( 0.42, 0.4, 0.66 );
  #endif
  vec3 avTone = mix( avShade, vec3( 1.06, 1.02, 0.96 ), avLit ) * ( 1.0 + 0.16 * avTop );
  avTone = mix( avTone, vec3( 1.0 ), avEyes * 0.5 );
  vec3 avColor = avAlbedo * ( avTone + avRoom * 0.14 );
  // screen tone: fine diagonal lines, only in the deepest shadow
  float avHatchP = abs( fract( ( gl_FragCoord.x + gl_FragCoord.y ) / 5.0 ) - 0.5 );
  float avHatch = 1.0 - smoothstep( 0.14, 0.24, avHatchP );
  avColor *= 1.0 - 0.32 * avHatch * avDeep * ( 1.0 - avEyes );
  // hard highlights: a cool shine band on the hair, a small one on skin
  vec3 avH = normalize( normalize( avKeyDir ) + avV );
  float avNH = max( dot( avN, avH ), 0.0 );
  float avSpecK = 0.0;
  vec3 avSpecC = vec3( 1.0, 0.94, 0.86 );
  #if defined( FIGURE_SKIN ) && ! defined( FIGURE_EYES )
    float avSp = pow( avNH, 40.0 );
    avSpecK = 0.06 * smoothstep( 0.5 - fwidth( avSp ), 0.5 + fwidth( avSp ), avSp );
  #endif
  #if defined( FIGURE_OUTFIT ) && defined( USE_MAP )
    float avHair = step( 0.5, vMapUv.x ) * step( vMapUv.x, 0.75 );
    float avSh = pow( avNH, 16.0 );
    avSpecK = avHair * 0.11 * smoothstep( 0.45 - fwidth( avSh ), 0.45 + fwidth( avSh ), avSh );
    avSpecC = vec3( 0.58, 0.68, 1.0 );
  #endif
  avColor += avSpecC * avSpecK;
  // crisp blue rim on the far edge, so the black shirt and hair separate from the room
  float avFres = 1.0 - clamp( dot( avN, avV ), 0.0, 1.0 );
  float avRimSide = dot( avN, normalize( vec3( 0.82, 0.3, -0.48 ) ) );
  float avRimV = avFres * smoothstep( -0.1, 0.4, avRimSide );
  float avRimW = max( fwidth( avRimV ), 0.01 );
  float avRim = smoothstep( 0.58 - avRimW, 0.58 + avRimW, avRimV );
  avColor = mix( avColor, vec3( 0.26, 0.5, 1.0 ) * ( 0.55 + avLum ), avRim * 0.6 * ( 1.0 - avEyes ) );
  avColor = mix( avColor, 0.74 + 0.26 * ( 1.0 - exp( -( avColor - 0.74 ) / 0.26 ) ), step( 0.74, avColor ) );
  outgoingLight = avColor + totalEmissiveRadiance;
`;

/** Cel shading for the loaded figure: his painted colours lit by his own rig (see FIGURE_LIGHT). */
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

/** Ink outline: the back faces pushed out by about two pixels at any distance, sunk a little so it draws the silhouette and the main folds. */
function outlineMaterial(resolution: T.Vector2) {
  const material = new T.MeshBasicMaterial({ name: 'figure outline', color: 0x05040a, side: T.BackSide, fog: false });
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
  vec4 inkView = mvPosition; inkView.z -= 0.016;
  gl_Position = projectionMatrix * inkView;
  vec2 inkDir = ( projectionMatrix * vec4( inkNormal, 0.0 ) ).xy;
  inkDir = normalize( inkDir * inkResolution + 1e-5 );
  float inkPx = clamp( 0.011 * projectionMatrix[ 1 ][ 1 ] * inkResolution.y * 0.5 / gl_Position.w, 1.7, 2.8 );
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

  /** Swap the loaded materials for the figure's own cel-lit ones and, with WebGL, add the ink outline hull. */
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
