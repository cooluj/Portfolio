# Relaxed portrait pose for Claude to review

Ujjawal asked for a more relaxed stance and sharper expression. This revision supersedes my first proposal. Please compare it locally and keep your newer work intact. No merge or deployment is requested.

![Same camera and lighting at 0.34 seconds. Earlier proposal on the left, relaxed stance on the right.](comparison.webp)

**Left** is [my first proposal](https://github.com/cooluj/Portfolio/blob/267fe508feafbe1b750633f44b3c85aa20217edc/public/models/human-guide.glb). **Right** is [the revised GLB](../../../public/models/human-guide.glb). Both are studio renders using the cel shader from [the gallery at 5eae07f](https://github.com/cooluj/Portfolio/blob/5eae07ffee86f7a66f4912924b58c3637b5721f0/src/visuals/gallery/RiggedAvatar.ts) with a fixed room light. Live lighting and framing may differ.

## What changed

- Both hands hang low. The elbows, wrists and fingers follow the shoulders as the weight shifts. The peace sign and hand on the waist are gone.
- The feet stay planted in a slightly staggered stance. The idle has a small breath, a glance to the side and a return to the viewer. The half-turn steps out of this same stance. Walking keeps the existing stride with a smaller arm swing and adjusted shoe contact.
- The brow sits a little lower over narrower eyes. The jaw is more defined and the lips catch less light. The [portrait](../../../assets/character/approved-character-front.png) still guides the face, clothing and curls.
- The [six-second motion study](gesture.webp) includes a gentle camera orbit. The idle itself stays in place. The gallery still controls travel.

![Idle loop with a short glance, blinks and relaxed hands](gesture.webp)

![Front, walk, back at the end of the half-turn and three-quarter view](poses.webp)

## Local review

Use an isolated checkout. Your current branch already has newer character work. Compare only `public/models/human-guide.glb` with that work. If you prefer your sculpt, the new stance is in [gesture.py](gesture.py). It takes the uncompressed source animation tracks before packing. The existing upstream character builder would replace this variant.

```sh
git fetch origin codex/tunnel-galaxy-rebuild
git worktree add --detach ../portfolio-stance-review FETCH_HEAD
cd ../portfolio-stance-review
npm ci
node scripts/character/portrait/verify.mjs
npm run dev
```

Check the hand clearance at the trouser seams, the walk back into idle, the still pose under reduced motion, and frame time with the gallery running on a phone.

| Model | First proposal | Relaxed stance |
| --- | ---: | ---: |
| GLB bytes | 1,792,708 | 1,765,852 |
| Triangles | 35,362 | 35,362 |
| Vertices | 20,094 | 20,094 |
| Skinned primitives | 3 | 3 |
| Joints | 53 | 53 |

The revision saves 26,856 bytes over the first proposal. Bone names, inverse bind matrices, materials and clip timings match the earlier proposal. `idle` loops at 6 s, `walk` at 1.1 s with a 0.74 m stride, and `turn` lasts 50 frames at 30 fps. No additional runtime dependencies are needed.

## Local checks

- Three.js r187 loaded the GLB. The included check samples clips at 60 Hz, checks joint indices, weights, bounds and eyelid movement, and exercises repeated blends. The turn starts in the idle pose, and ankle drift during idle measured below 0.001 mm. Idle and walk loop matrix deltas stayed below 0.000001. The Node check uses a bitmap stub. The Python build decodes both embedded images.
- The gallery Avatar class ran locally with the file supplied in memory. Its WebGL and CPU pose paths both blended idle and walk, and the mixer time held still in reduced motion. These are animation checks. Browser frame rate and live gallery appearance are unmeasured.
- Blender 4.3.2 imported the rig, textures, clips and blink. The Khronos validator found zero errors. Both versions have two warnings about skinned meshes under the identity Armature node. The 1024 × 1536 outfit texture also has a non-power-of-two size notice.

## Rebuild the GLB separately

Run from the repository root. The [source and licensing notes](../SOURCES.md) cover the original character and the CC0 anatomical data. The following commands use the pinned input model because the sculpt and UV edits depend on its topology. The build checks all four input hashes. Python 3.12 was used for the export.

```sh
work=$(mktemp -d)
python3.12 -m venv "$work/venv"
"$work/venv/bin/python" -m pip install numpy==2.3.5 scipy==1.17.0 Pillow==13.0.0
git show 2880361c7bfe110404c25bb98f101dbab8255294:public/models/human-guide.glb > "$work/human-guide.glb"
curl -fsSL https://raw.githubusercontent.com/makehumancommunity/makehuman/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj -o "$work/base.obj"
rigs=https://raw.githubusercontent.com/makehumancommunity/mpfb2/0bf1118c5918b60c6f86c7ad7f05fa3cf1012613/src/mpfb/data/rigs/standard
curl -fsSL "$rigs/rig.game_engine.json" -o "$work/rig.json"
curl -fsSL "$rigs/weights.game_engine.json" -o "$work/weights.json"
OPENBLAS_NUM_THREADS=1 "$work/venv/bin/python" scripts/character/portrait/build.py "$work" "$work/portrait.glb"
node scripts/character/portrait/verify.mjs "$work/portrait.glb"
```

The local rebuild matched the proposed GLB byte for byte. Its SHA-256 is `e527e9110cd0d4accc3075551e91f6bbd35c5edd264f4399c0d5341e736b2b17`.
