// Offline rig and animation regression check. Texture pixels are separately decoded by the build.
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

globalThis.self = globalThis
globalThis.createImageBitmap = async blob => {
  assert.ok(blob.size > 0)
  return { width: 1, height: 1, close() {} }
}
const file = process.argv[2] ?? 'public/models/human-guide.glb'
const model = await new GLTFLoader().parseAsync(Uint8Array.from(await readFile(file)).buffer, '')
const {scene, animations} = model
const meshes = []
scene.traverse(o => { if (o.isSkinnedMesh) meshes.push(o) })
const eyes = scene.getObjectByName('Eyes')
assert.equal(meshes.length, 3)
assert.equal(eyes.morphTargetDictionary.Blink, 0)
const skeleton = eyes.skeleton
assert.equal(skeleton.bones.length, 53)
for (const name of ['hand_l', 'hand_r', 'head', 'index_02_r', 'middle_02_r']) assert.ok(scene.getObjectByName(name)?.isBone)
const mixer = new THREE.AnimationMixer(scene)
const vertex = new THREE.Vector3()
let triangles = 0
for (const mesh of meshes) {
  const geo = mesh.geometry
  assert.ok(mesh.material.map)
  assert.ok(mesh === eyes || geo.getAttribute('color')?.normalized)
  const {position, normal, skinWeight, skinIndex} = geo.attributes
  triangles += geo.index.count / 3
  for (const idx of geo.index.array) assert.ok(idx < position.count)
  for (let i = 0; i < position.count; i++) {
    let sum = 0
    for (let k = 0; k < 4; k++) {
      const w = skinWeight.getComponent(i, k)
      assert.ok(w >= 0 && w <= 1 && skinIndex.getComponent(i, k) < 53)
      sum += w
    }
    assert.ok(Math.abs(sum - 1) < 1e-5)
    assert.ok(Math.abs(vertex.fromBufferAttribute(normal, i).length() - 1) < 1e-4)
  }
}
const bounds = new THREE.Box3().setFromObject(scene)
console.log(THREE.REVISION, triangles, 'triangles, bind size', bounds.getSize(vertex).toArray())
assert.ok(Math.abs(bounds.min.y) < .002 && bounds.max.y > 1.75 && bounds.max.y < 1.9)
const clips = Object.fromEntries(animations.map(c => [c.name, c]))
const actions = {}
function tick(all = false) {
  scene.updateMatrixWorld(true)
  skeleton.update()
  for (const x of skeleton.boneMatrices) assert.ok(Number.isFinite(x))
  for (const mesh of meshes) {
    for (let i = 0; i < mesh.geometry.attributes.position.count; i += all ? 1 : 113) {
      mesh.getVertexPosition(i, vertex)
      assert.ok(Number.isFinite(vertex.lengthSq()) && vertex.lengthSq() < 5)
    }
  }
}
const feet = ['foot_l','foot_r'].map(name => scene.getObjectByName(name))
const wrists = ['hand_l','hand_r'].map(name => scene.getObjectByName(name))
let idleStart
for (const [name, seconds] of Object.entries({idle: 6, walk: 1.1, turn: 50/30})) {
  const clip = clips[name]
  assert.ok(clip.validate() && Math.abs(clip.duration - seconds) < 1e-6)
  const act = actions[name] = mixer.clipAction(clip)
  act.setLoop(THREE.LoopOnce, 1)
  act.clampWhenFinished = true
  act.play()
  mixer.update(0)
  tick(true)
  const start = skeleton.boneMatrices.slice()
  if (name === 'idle') idleStart = start
  if (name === 'turn') {
    assert.ok(start.every((v, i) => Math.abs(v - idleStart[i]) < 1e-5), 'turn must start in idle')
  }
  const planted = feet.map(o => o.getWorldPosition(new THREE.Vector3()))
  let maxFootDrift = 0
  let maxBlink = 0
  const steps = Math.round(seconds * 60)
  for (let i = 0; i < steps; i++) {
    mixer.update(1 / 60)
    tick(i % 30 === 0)
    if (name === 'idle') {
      for (const [j, foot] of feet.entries()) {
        maxFootDrift = Math.max(maxFootDrift, foot.getWorldPosition(vertex).distanceTo(planted[j]))
      }
      for (const wrist of wrists) assert.ok(wrist.getWorldPosition(vertex).y < 1.12, 'keep arms low')
    }
    maxBlink = Math.max(eyes.morphTargetInfluences[0], maxBlink)
  }
  if (name === 'idle') {
    assert.ok(maxBlink > .99)
    console.log('idle maximum ankle drift in metres', maxFootDrift)
    assert.ok(maxFootDrift < .0001)
  }
  if (name !== 'turn') {
    const drift = Math.max(...start.map((v, i) => Math.abs(v - skeleton.boneMatrices[i])))
    console.log(name, 'max loop matrix delta',drift)
    assert.ok(drift < .0001)
  }
  act.stop()
}
for (const act of [actions.idle, actions.walk]) act.setLoop(THREE.LoopRepeat, Infinity).play()
for (let i = 0; i <= 360; i++) {
  const walk = .5 - .5 * Math.cos(2 * Math.PI * i / 180)
  actions.idle.setEffectiveWeight(1 - walk)
  actions.walk.setEffectiveWeight(walk)
  mixer.update(1 / 60)
  tick(i % 45 === 0)
}
console.log('Three.js clips and repeated idle / walk blends passed.')

