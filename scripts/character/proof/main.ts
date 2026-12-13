import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Avatar, type Surface } from '../../../src/visuals/gallery/RiggedAvatar.ts';

const q = new URLSearchParams(location.search);
const W = +(q.get('w') ?? 700), H = +(q.get('h') ?? 1000);
const mode = q.get('mode') ?? 'studio';
const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.setClearColor(new T.Color('#' + (q.get('bg') ?? '060a14')), 1);
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
document.body.append(renderer.domElement);
const scene = new T.Scene();
scene.fog = new T.FogExp2(0x040814, 0.018);
const surface: Surface = (color, metal = 0, rough = 0.5, glow = 0) => new T.MeshPhysicalMaterial({ color, metalness: metal, roughness: rough, emissive: glow });
// the gallery's lights, copied verbatim
scene.add(new T.AmbientLight(0xc2cad8, 0.55));
const key = new T.DirectionalLight(0xeef3ff, 2.7); key.position.set(-4, 8, 6); scene.add(key);
const rim = new T.DirectionalLight(0x3f7dff, 3.8); rim.position.set(5, 6, -6); scene.add(rim);
const warm = new T.DirectionalLight(0xa9bddb, 1.3); warm.position.set(-7, 3, -4); scene.add(warm);
const spot = new T.SpotLight(0xb9d0ff, 160, 30, 0.65, 0.8, 1.7); spot.position.set(0, 9, 2); spot.target.position.set(0, 0, 0);
spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0002; scene.add(spot, spot.target);
const blue = new T.PointLight(0x2f6bff, 36, 12, 1.4); blue.position.set(0, 0.5, 1); scene.add(blue);
const floor = new T.Mesh(new T.CylinderGeometry(8.15, 8.15, 0.08, 96), new T.MeshPhysicalMaterial({ color: 0x141a26, metalness: 0.72, roughness: 0.26, transparent: true, opacity: 0.84 }));
floor.position.y = -0.06; floor.receiveShadow = true; if (q.get('floor') !== '0') scene.add(floor);
const camera = new T.PerspectiveCamera(mode === 'site' ? 43 : 22, W / H, 0.1, 300);
const avatar = new Avatar(surface, true, () => {});
const pos = (q.get('pos') ?? '0.7,0.02,0.6').split(',').map(Number);
avatar.root.position.set(pos[0], pos[1], pos[2]);
avatar.root.rotation.y = (+(q.get('yaw') ?? 0)) * Math.PI / 180;
scene.add(avatar.root);
(window as any).ready = false;
new GLTFLoader().load('/models/human-guide.glb', g => {
  const wait = () => {
    const a = avatar as any;
    if (!a.mixer) { setTimeout(wait, 50); return; }
    const clipName = q.get('clip') ?? 'idle';
    const t = +(q.get('t') ?? 0);
    a.mixer.stopAllAction();
    const clip = g.animations.find(c => c.name === clipName);
    if (clip && clipName !== 'bind') { const act = a.mixer.clipAction(clip); act.play(); a.mixer.setTime(t); }
    if (q.get('ink') === '0') avatar.root.traverse(o => { if (o.userData.ink) o.visible = false; });
    avatar.root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(avatar.root);
    const c = box.getCenter(new T.Vector3());
    if (mode === 'site') { camera.position.set(0, 4.6, 14.5); camera.lookAt(0, 1.8, -1.5); }
    else if (mode === 'face') {
      const hd = a.head as T.Object3D; const hp = hd.getWorldPosition(new T.Vector3()); hp.y += +(q.get('fy') ?? 0.12);
      camera.fov = +(q.get('fov') ?? 14); camera.updateProjectionMatrix();
      camera.position.set(hp.x, hp.y + 0.05, hp.z + 3.2); camera.lookAt(hp);
    } else {
      const dist = +(q.get('dist') ?? 8.6);
      const yo = +(q.get('yoff') ?? 0.25), ty = +(q.get('ty') ?? 0);
      camera.position.set(pos[0], c.y + yo + ty, pos[2] + dist); camera.lookAt(pos[0], c.y + ty, pos[2]);
    }
    renderer.render(scene, camera);
    (window as any).ready = true;
  };
  wait();
});
