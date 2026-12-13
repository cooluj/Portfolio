import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type Surface = (color: number, metal?: number, rough?: number, glow?: number) => T.Material;
type VectorSkin = { source: T.SkinnedMesh; display: T.Mesh; positions: T.BufferAttribute };

/**
 * Anime cel look for the figure, with its own light rig inside the shader so he reads in the dark
 * blue room without brightening anything else. A key from the viewer's upper left splits each
 * surface into flat tones: a deep, saturated shadow (violet on the clothes, warm red-brown on the
 * skin) that covers a good share of every form, the lit colour and a small highlight band. A baked
 * occlusion mask (the vertex colour, used only as a mask) adds hard shadow shapes under the collar,
 * the shirt hem, the arms and between the legs. The core shadows carry a light line tone drawn on
 * the body itself, so it never swims as he moves, and it fades to an even tone where its lines would
 * be finer than a few pixels. The hair keeps two flat tones (near black lit, a cool dark blue shadow)
 * and one painted highlight stripe per lock, bright on the lit side and a dim blue in shadow. A
 * crisp blue rim on the far edge separates the black shirt from the room; on the hair it is only a
 * thin, dim sliver, and the woven trim keeps its colours at the edge. Band edges are antialiased
 * with fwidth. Directions are in view space, so he stays lit as he walks and turns; the room's
 * lights add a small coloured tint.
 */
const FIGURE_LIGHT = /* glsl */`
  vec3 avAlbedo = max( diffuseColor.rgb, vec3( 0.002 ) );
  float avLum = dot( avAlbedo, vec3( 0.3, 0.59, 0.11 ) );
  #ifdef FIGURE_OUTFIT
    // a touch more saturation, and only the faintest lift so black stays black
    avAlbedo = clamp( mix( vec3( avLum ), avAlbedo, 1.1 ), 0.0, 1.0 );
    avAlbedo = max( avAlbedo, avAlbedo * 0.9 + vec3( 0.006, 0.006, 0.009 ) );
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
  #ifdef FIGURE_SKIN
    const float avEdge = 0.1;
    vec3 avShade = vec3( 0.62, 0.36, 0.38 );
  #else
    const float avEdge = 0.34;
    vec3 avShade = vec3( 0.34, 0.32, 0.62 );
  #endif
  float avLit = smoothstep( avEdge - avW, avEdge + avW, avNL );
  #ifdef FIGURE_AO
    // baked occlusion as a hard mask: the collar's underside, the hem band, inner legs, armpits
    float avAo = smoothstep( 0.5, 0.6, vAvAo );
    avLit *= avAo;
  #endif
  float avTop = smoothstep( 0.7 - avW, 0.7 + avW, avNL ) * avLit;
  #ifdef FIGURE_SKIN
    // the face and skin keep two clean tones (a third band only made ragged patches on the brow)
    avTop = 0.0;
  #endif
  float avHairM = 0.0;
  float avTrimM = 0.0;
  float avHiK = 0.0;
  #if defined( FIGURE_OUTFIT ) && defined( USE_MAP )
    avHairM = step( 0.5, vMapUv.x ) * step( vMapUv.x, 0.75 );
    avTrimM = step( 0.755, vMapUv.x );
    // the painted highlight stripe, one per lock
    avHiK = avHairM * smoothstep( 0.03, 0.08, avLum );
    avTop *= 1.0 - avHairM;
  #endif
  vec3 avTone = mix( avShade, vec3( 1.06, 1.02, 0.96 ), avLit ) * ( 1.0 + 0.12 * avTop );
  avTone = mix( avTone, vec3( 1.0 ), avEyes * 0.5 );
  vec3 avColor = avAlbedo * ( avTone + avRoom * 0.12 );
  #if defined( FIGURE_OUTFIT ) && defined( USE_MAP )
    // hair: two flat tones, a near-black lit side and a cool dark blue shadow (the shell under the
    // locks always takes the shadow, through its mask), the painted ink edges darker still, and the
    // highlight stripe, a cool blue-grey on the lit side that drops to a dim blue in shadow so it
    // never breaks into pieces
    float avHairLit = smoothstep( 0.12 - avW, 0.12 + avW, avNL );
    #ifdef FIGURE_AO
      avHairLit *= avAo;
    #endif
    vec3 avHairCol = mix( vec3( 0.0042, 0.0058, 0.02 ), vec3( 0.0145, 0.015, 0.022 ), avHairLit );
    avHairCol *= mix( 0.15, 1.0, smoothstep( 0.004, 0.0062, avLum ) );
    avHairCol = mix( avHairCol, mix( vec3( 0.014, 0.019, 0.05 ), vec3( 0.085, 0.1, 0.2 ), avHairLit ), avHiK );
    avColor = mix( avColor, avHairCol, avHairM );
  #endif
  #if defined( FIGURE_OUTFIT ) && defined( FIGURE_HATCH )
    // a light line tone in the core shadows only (turned well away from the key, or under the
    // collar, the hem and between the legs), drawn on the body so it never swims, and faded to an
    // even tone where its lines would be finer than a few pixels
    float avHc = dot( vAvObj, vec3( 0.7071, 0.7071, 0.0 ) ) / 0.02;
    float avHw = fwidth( avHc );
    float avHp = abs( fract( avHc ) - 0.5 );
    float avHatch = 1.0 - smoothstep( 0.2 - avHw, 0.2 + avHw, avHp );
    avHatch = mix( avHatch, 0.4, smoothstep( 0.18, 0.4, avHw ) );
    float avCore = 1.0 - smoothstep( -0.3, -0.1, avNL );
    #ifdef FIGURE_AO
      avCore = max( avCore, 1.0 - avAo );
    #endif
    avColor *= 1.0 - 0.15 * avHatch * avCore * ( 1.0 - avLit ) * ( 1.0 - avHairM );
  #endif
  // crisp blue rim on the far edge, so the black shirt and hair separate from the room
  float avFres = 1.0 - clamp( dot( avN, avV ), 0.0, 1.0 );
  float avRimSide = dot( avN, normalize( vec3( 0.82, 0.3, -0.48 ) ) );
  float avRimV = avFres * smoothstep( -0.1, 0.4, avRimSide );
  float avRimW = max( fwidth( avRimV ), 0.01 );
  #ifdef FIGURE_SKIN
    float avRim = 0.3 * smoothstep( 0.72 - avRimW, 0.72 + avRimW, avRimV );
  #else
    // on the hair only a thin, dim sliver of rim stays at the very edge, so it reads as inked
    // black hair rather than a glossy band
    float avRimT = mix( 0.56, 0.86, avHairM );
    float avRim = mix( 0.6, 0.2, avHairM ) * smoothstep( avRimT - avRimW, avRimT + avRimW, avRimV );
  #endif
  // the woven trim keeps its colours at the silhouette edge (it runs down the outer seam)
  avRim *= 1.0 - 0.75 * avTrimM;
  #ifdef FIGURE_SKIN
    // on skin the rim is a warm lit edge, never a cool stripe down the cheek
    vec3 avRimCol = avAlbedo * vec3( 1.42, 1.26, 1.14 ) + vec3( 0.02, 0.02, 0.03 );
  #else
    vec3 avRimCol = vec3( 0.26, 0.5, 1.0 ) * ( 0.55 + avLum );
  #endif
  avColor = mix( avColor, avRimCol, avRim * ( 1.0 - avEyes ) );
  avColor = mix( avColor, 0.64 + 0.36 * ( 1.0 - exp( -( avColor - 0.64 ) / 0.36 ) ), step( 0.64, avColor ) );
  outgoingLight = avColor + totalEmissiveRadiance;
`;

/** Cel shading for the loaded figure: his painted colours lit by his own rig (see FIGURE_LIGHT). */
function toonMaterial(source: T.Material, kind: 'skin' | 'outfit' | 'eyes', ao: boolean) {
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
  if (ao) material.defines.FIGURE_AO = '';
  if (kind === 'outfit') material.defines.FIGURE_HATCH = '';
  material.onBeforeCompile = shader => {
    // the occlusion rides in the vertex colour, read as a mask only (never multiplied into the colour),
    // and the model space position drives the line tone
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'attribute vec4 color;\nvarying float vAvAo;\nvarying vec3 vAvObj;\nvoid main() {')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
  vAvObj = transformed;
  #ifdef FIGURE_AO
    vAvAo = color.r;
  #else
    vAvAo = 1.0;
  #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying float vAvAo;\nvarying vec3 vAvObj;\nvoid main() {')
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

/**
 * Ink outline: the back faces pushed out in screen space and sunk a little, so it draws the
 * silhouette and the main overlaps. It is 2.4 to 4 pixels wide, thickening as he comes close,
 * and heavier where the surface turns away downward (under the jaw, the arms, the trouser hems).
 * A deep blue-black, so it still reads against the dark room with the blue rim just inside it.
 */
function outlineMaterial(resolution: T.Vector2) {
  const material = new T.MeshBasicMaterial({ name: 'figure outline', color: 0x0b0c1c, side: T.BackSide, fog: false });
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
  float inkPx = clamp( 0.016 * projectionMatrix[ 1 ][ 1 ] * inkResolution.y * 0.5 / gl_Position.w, 2.4, 4.0 );
  inkPx *= 1.0 + 0.35 * clamp( -inkNormal.y, 0.0, 1.0 );
  gl_Position.xy += inkDir * inkPx * 2.0 / inkResolution * gl_Position.w;`);
  };
  return material;
}

/**
 * Normals for the ink hull, averaged over every vertex at the same position, so hard shading
 * splits (uv seams, custom normals) never open gaps in the outline. The hull shares every other
 * attribute with the mesh it outlines.
 */
function hullGeometry(source: T.BufferGeometry) {
  const geometry = new T.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute);
  geometry.setIndex(source.index);
  const position = source.attributes.position, normal = source.attributes.normal;
  if (!normal) return geometry;
  const sums = new Map<string, number[]>(), keys: string[] = [];
  for (let i = 0; i < position.count; i++) {
    const key = `${Math.round(position.getX(i) * 1e5)},${Math.round(position.getY(i) * 1e5)},${Math.round(position.getZ(i) * 1e5)}`;
    keys.push(key);
    const sum = sums.get(key) ?? [0, 0, 0];
    sum[0] += normal.getX(i); sum[1] += normal.getY(i); sum[2] += normal.getZ(i);
    sums.set(key, sum);
  }
  const welded = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = sums.get(keys[i])!, length = Math.hypot(x, y, z) || 1;
    welded[i * 3] = x / length; welded[i * 3 + 1] = y / length; welded[i * 3 + 2] = z / length;
  }
  geometry.setAttribute('normal', new T.BufferAttribute(welded, 3));
  return geometry;
}

/** The walk clip's stride (two steps, metres of model) and its length in seconds (see scripts/character/build/anim.py). */
const WALK_STRIDE = 0.74;
const WALK_SECONDS = 1.1;

/** A finished humanoid mesh with blended skeletal clips. This is a gallery guide, not a claimed scan of the designer. */
export class Avatar {
  readonly root = new T.Group();
  private model: T.Group | null = null;
  private mixer: T.AnimationMixer | null = null;
  private idle: T.AnimationAction | null = null;
  private walk: T.AnimationAction | null = null;
  private head: T.Object3D | undefined;
  private vectorSkins: VectorSkin[] = [];
  private owned: (T.Material | T.Texture | T.BufferGeometry)[] = [];
  private inkSize = new T.Vector2(1, 1);
  private last = 0;
  private blend = 0;
  private disposed = false;
  private v = new T.Vector3();
  private relative = new T.Matrix4();
  private inverse = new T.Matrix4();
  private lookRotation = new T.Quaternion();
  private lastPos = new T.Vector3();
  private lastYaw = 0;
  private tracked = false;
  private speed = 0;
  private spin = 0;
  private lookDir = new T.Vector3();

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
      const ao = !eyes && !!o.geometry.getAttribute('color');
      const next = old.map(m => {
        if (!textured) {
          const joint = /joint/i.test(m.name);
          return surface(joint ? 0x1c1a18 : 0x8a7f76, joint ? 0.68 : 0.82, joint ? 0.48 : 0.29);
        }
        const t = toonMaterial(m, eyes ? 'eyes' : /outfit/i.test(m.name) ? 'outfit' : 'skin', ao);
        if (!this.webgl) { t.emissive.setRGB(0, 0, 0); t.emissiveMap = null; t.onBeforeCompile = () => undefined; }
        this.owned.push(t);
        return t;
      });
      old.forEach(m => m.dispose());
      o.material = Array.isArray(o.material) ? next : next[0];
      o.castShadow = true; o.receiveShadow = !eyes;
      if (o instanceof T.SkinnedMesh) o.frustumCulled = false;
      if (ink && o instanceof T.SkinnedMesh && !eyes && o.parent) {
        const shell = hullGeometry(o.geometry);
        this.owned.push(shell);
        const hull = new T.SkinnedMesh(shell, ink);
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

  /**
   * Blend idle and walk from how fast the root really travels, not from the distance left to go:
   * the walk plays exactly fast enough for the feet to keep pace with the floor, fades in above a
   * slow drift and hands back to the idle in about a quarter second, so no half-walk lingers.
   * When the root spins in place, the walk's steps carry it round instead of the feet pivoting.
   * `stride` is kept for the engine's call; the measured speed takes its place.
   */
  pose(time: number, stride: number, look: number, still = false) {
    if (!this.mixer || !this.model) return;
    const dt = this.last ? Math.max(0, Math.min(0.08, time - this.last)) : 0.016; this.last = time;
    this.root.getWorldPosition(this.v);
    this.root.getWorldDirection(this.lookDir);
    const yaw = Math.atan2(this.lookDir.x, this.lookDir.z);
    if (this.tracked && dt > 0) {
      const scale = this.model.scale.x || 1;
      const metres = Math.hypot(this.v.x - this.lastPos.x, this.v.z - this.lastPos.z) / scale / dt;
      let turn = yaw - this.lastYaw;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const k = 1 - Math.exp(-dt / 0.12);
      this.speed += (Math.min(metres, 3) - this.speed) * k;
      this.spin += (Math.min(Math.abs(turn) / dt, 8) - this.spin) * k;
    }
    this.lastPos.copy(this.v); this.lastYaw = yaw; this.tracked = true;
    const moving = T.MathUtils.smoothstep(this.speed, 0.04, 0.2);
    const stepping = T.MathUtils.smoothstep(this.spin, 0.5, 1.2) * 0.7;
    void stride;
    const target = still ? 0 : Math.max(moving, stepping);
    // quick to settle (a quarter second), a little softer to set off
    const rate = target < this.blend ? 1 / 0.08 : 1 / 0.12;
    this.blend = still ? 0 : this.blend + (target - this.blend) * (1 - Math.exp(-dt * rate));
    this.idle?.setEffectiveWeight(1 - this.blend);
    this.walk?.setEffectiveWeight(this.blend);
    // the clip covers WALK_STRIDE metres every WALK_SECONDS at time scale 1
    const pace = moving > stepping ? this.speed / (WALK_STRIDE / WALK_SECONDS) : 0.8;
    this.walk?.setEffectiveTimeScale(T.MathUtils.clamp(pace, 0.5, 1.6));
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
