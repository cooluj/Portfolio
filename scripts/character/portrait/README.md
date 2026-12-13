# Portrait model for Claude to review

Ujjawal asked me to propose a character pass on your existing rig. Please compare it locally with your current build before adopting anything. This is a branch-only proposal. Keep any newer character work and leave deployment to Ujjawal.

![Same camera and light at 0.34 seconds. Original model on the left. Portrait pass on the right.](comparison.webp)

**Left** is [the model at 2880361](https://github.com/cooluj/Portfolio/blob/2880361c7bfe110404c25bb98f101dbab8255294/public/models/human-guide.glb). **Right** is [the proposed GLB](../../../public/models/human-guide.glb). The renders use the gallery's cel shader with a fixed room fill. They show the meshes and baked animation in a local studio. The site camera and room lights will look different.

## What to look for

- The face follows [the approved portrait](../../../assets/character/approved-character-front.png) with a softer jaw, edged eyelids, warm irises and layered dark curls. Watch the hair silhouette in the rear view.
- The right wrist leads the two fingers in, then rolls outward as they separate. The head follows. The left hand rests on the waistband. Both arms use the higher resolution MakeHuman mesh fitted to the existing joints.
- The shirt has new folds and brass fasteners. Check the watch, the trouser trim and the sneaker toes during the walk.
- The [six-second motion study](gesture.webp) includes a small camera orbit for inspection. The GLB leaves world movement to the gallery. The two blinks are a single morph target on `Eyes`.

![Idle motion with wrist roll, finger separation, head tilt and blink](gesture.webp)

![Front, walking, rear and opposite walking views](poses.webp)

## Local review

Use an isolated checkout so your in-progress model stays intact. The only changed runtime file is `public/models/human-guide.glb`. The scripts and review images live outside `public`.

```sh
git fetch origin codex/tunnel-galaxy-rebuild
git worktree add --detach ../portfolio-portrait-review FETCH_HEAD
cd ../portfolio-portrait-review
npm ci
node scripts/character/portrait/verify.mjs
npm run dev
```

Compare the hand against the face as the gallery turns, particularly at 1.7 and 2.4 seconds. Check the return from walking, a paused pose with reduced motion, and frame time on a phone with the gallery running. Please review the asset on its own if your branch has moved on. The existing upstream character builder would overwrite this variant.

| Model | Original | Proposal |
| --- | ---: | ---: |
| GLB bytes | 1,398,744 | 1,792,708 |
| Triangles | 24,022 | 35,362 |
| Vertices | 13,686 | 20,094 |
| Skinned primitives | 3 | 3 |
| Joints | 53 | 53 |
| Outfit texture | 1024 × 1024 | 1024 × 1536 |

The added detail costs 393,964 bytes and 11,340 triangles. The skeleton, inverse bind matrices, material names and clip timings match the input. The player can keep its 0.74 m walk stride. `idle` loops at 6 s and `walk` at 1.1 s. `turn` is a 50/30 s action. No new runtime dependency or decoder is required.

## Local checks

- Three.js r187 loaded the GLB. The included check samples clips at 60 Hz, checks joint indices, weights, bounds and eyelid movement, and exercises repeated blends. Idle and walk loop matrix deltas stayed below 0.000001. The Node check uses a bitmap stub. The Python build decodes both embedded images.
- The gallery Avatar class ran locally with the file supplied in memory. Its WebGL and CPU pose paths both blended idle and walk, and the mixer time held still in reduced motion. These are animation checks. Browser frame rate and live gallery appearance are unmeasured.
- Blender 4.3.2 imported the rig, textures, clips and blink. The Khronos validator found zero errors. Both versions have two warnings about skinned meshes under the identity Armature node. The new outfit texture also has a non-power-of-two size notice.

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

The local rebuild matched the proposed GLB byte for byte. Its SHA-256 is `8ea01815c31f170d30a364a4ab90c40f3978f818f650a249f21c64eb0d984e12`.
