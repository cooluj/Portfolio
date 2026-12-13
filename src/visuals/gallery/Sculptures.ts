import * as T from 'three';
import type { Surface } from './RiggedAvatar';

export type Sculpture = { group: T.Group; animate: (time: number, open: number) => void };
const mesh = (g: T.BufferGeometry, m: T.Material, parent: T.Group, x = 0, y = 0, z = 0) => {
  const o = new T.Mesh(g, m); o.position.set(x, y, z); parent.add(o); return o;
};

/** Project-specific objects. Every surface is live geometry, including the book's individual leaves. */
export function createSculpture(index: number, surface: Surface): Sculpture {
  const group = new T.Group();
  const chrome = surface(0xbbb6b1, 0.92, 0.22);
  const animations: ((time: number, open: number) => void)[] = [];
  if (index === 0) {
    const center = mesh(new T.IcosahedronGeometry(0.22, 1), surface(0xb5a2ff, 0.7, 0.2, 0x24203a), group, 0, 0.4);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      const endpoint = new T.Vector3(Math.cos(a) * 0.7, 0.4 + Math.sin(a) * 0.45, Math.sin(a * 2) * 0.3);
      mesh(new T.SphereGeometry(0.075, 12, 8), i % 2 ? chrome : surface(0x8c6dff, 0.35, 0.3, 0x20104a), group, endpoint.x, endpoint.y, endpoint.z);
      const line = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0.4, 0), endpoint]), new T.LineBasicMaterial({ color: 0x8873bd, transparent: true, opacity: 0.6 })); group.add(line);
    }
    animations.push(t => { center.rotation.y = t * 0.35; group.rotation.y = t * 0.1; });
  } else if (index === 1) {
    for (let i = 0; i < 5; i++) {
      const r = mesh(new T.TorusGeometry(0.18 + i * 0.1, 0.035, 8, 48), i % 2 ? chrome : surface(0xe5b64b, 0.8, 0.25), group, 0, 0.1 + i * 0.17);
      r.rotation.x = Math.PI / 2;
      animations.push((t, open) => { r.rotation.y = Math.sin(t * 0.6 + i * 0.6) * 0.4; r.position.y = 0.1 + i * (0.17 + open * 0.07); });
    }
  } else if (index === 2) {
    // PainSights: the team 3D printed a mock EEG headset for the demo. A lattice dome of
    // bands with electrode nodes, and one pulsing ember node where the scan finds pain.
    const band = surface(0xd8d2cb, 0.75, 0.3), node = surface(0x2a2623, 0.4, 0.5);
    const dome = new T.Group(); dome.position.y = 0.5; group.add(dome);
    for (let i = 0; i < 4; i++) {
      const meridian = mesh(new T.TorusGeometry(0.42, 0.018, 8, 64, Math.PI), band, dome);
      meridian.rotation.y = (i / 4) * Math.PI;
    }
    for (const [y, r] of [[0.16, 0.39], [0.3, 0.3]] as const) {
      const ring = mesh(new T.TorusGeometry(r, 0.016, 8, 64), band, dome, 0, y); ring.rotation.x = Math.PI / 2;
    }
    const base = mesh(new T.TorusGeometry(0.42, 0.024, 8, 64), band, dome); base.rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      mesh(new T.SphereGeometry(0.034, 12, 8), node, dome, Math.cos(a) * 0.39, 0.16, Math.sin(a) * 0.39);
    }
    const pain = mesh(new T.SphereGeometry(0.06, 16, 10), surface(0xff6b35, 0.2, 0.25, 0xb83a10), dome, 0.21, 0.3, 0.21);
    animations.push(t => { const pulse = 1 + Math.sin(t * 2.7) * 0.18; pain.scale.setScalar(pulse); dome.rotation.y = t * 0.22; });
  } else if (index === 3) {
    const ink = surface(0x2c2823, 0.1, 0.65), paper = surface(0xe8dac0, 0, 0.8);
    const left = new T.Group(), right = new T.Group(); group.add(left, right); group.position.y = 0.38;
    for (const [side, parent] of [[-1, left], [1, right]] as const) {
      mesh(new T.BoxGeometry(0.67, 0.045, 0.83), surface(0x65503b, 0.1, 0.6), parent, side * 0.34, -0.03);
      for (let i = 0; i < 10; i++) {
        const page = mesh(new T.BoxGeometry(0.63, 0.009, 0.78), paper, parent, side * 0.325, i * 0.012);
        page.rotation.z = side * i * 0.009;
      }
      for (let i = 0; i < 7; i++) mesh(new T.BoxGeometry(0.42 - (i % 3) * 0.04, 0.002, 0.009), ink, parent, side * 0.33, 0.135, -0.24 + i * 0.068);
    }
    animations.push((t, open) => { left.rotation.z = 0.13 + Math.sin(t * 0.4) * 0.025 + open * 0.55; right.rotation.z = -left.rotation.z; group.rotation.y = Math.sin(t * 0.3) * 0.16; });
  } else {
    const profile = [[0, 0], [0.19, 0], [0.22, 0.025], [0.25, 0.08], [0.36, 0.18], [0.48, 0.34], [0.55, 0.48], [0.55, 0.51], [0.52, 0.53], [0.49, 0.47], [0.42, 0.34], [0.31, 0.2], [0.19, 0.13], [0, 0.12]].map(([x,y]) => new T.Vector2(x,y));
    const bowl = mesh(new T.LatheGeometry(profile, 48), surface(0xb6845e, 0.14, 0.38), group, 0, 0.02);
    const rim = mesh(new T.TorusGeometry(0.535, 0.013, 6, 64), surface(0xe1c5a1, 0.3, 0.4), group, 0, 0.51); rim.rotation.x = Math.PI / 2;
    animations.push(t => { bowl.rotation.y = t * 0.15; group.rotation.z = Math.sin(t * 0.4) * 0.025; });
  }
  group.traverse(o => { if (o instanceof T.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { group, animate(time, open) { animations.forEach(f => f(time, open)); } };
}
