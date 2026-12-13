# Home hero character build

These scripts build `public/models/human-guide.glb`: a stylised 3D version of Ujjawal's approved character design (`assets/character/approved-character-front.png`) drawn in a manga, JoJo-inspired look (flat painted colour, hard light steps, ink outlines). It is an original character in that visual language, not a copy of any existing character.

The site turns the model's materials into toon materials and adds the ink outline at load time, in `src/visuals/gallery/RiggedAvatar.ts`. The GLB itself only carries flat base-colour textures, the skeleton and the clips.

## What the build makes

- One skinned figure (body, shirt, camp collar, buttons, trousers with the woven diamond trim, belt with buckle and loops, zip pocket, sneakers, watch, sculpted hair) and the eyes, on a 53-bone skeleton whose head bone is named `head`.
- Two 1024 px textures: `skin` (skin tone, the face painted in ink from the reference, and the eye sheet) and `outfit` (a flat palette, the hair sheen strip and the diamond trim strip).
- Clips: `idle` (4 s loop: hips thrown out, torso counter-twisted, a hand at the temple, breathing sway), `walk` (1.07 s in-place swagger loop), `turn` (1.67 s half turn into a back-to-camera pose, looking back over the shoulder).
- Feet at y 0, facing +z, metres, about 1.89 m to the top of the hair, about 23k triangles, about 1.2 MB, no Draco or KTX2.

## Running it

1. Data (CC0, see `SOURCES.md`): sparse clones of `makehumancommunity/makehuman` and `makehumancommunity/mpfb2` at the commits listed there, placed so that `src/mh/makehuman/data` and `src/mpfb2/src/mpfb/data` sit next to the `build/` folder.
2. A Python 3.11 venv with `bpy==5.0.1` and `numpy==1.26.4` (for example `uv venv -p 3.11 venv && uv pip install -p venv bpy==5.0.1 numpy==1.26.4`).
3. `venv/bin/python build/build_toon.py out/human-guide.glb` (about 5 seconds). Textures are written to `toon/tex/` beside the build folder.

## Files

- `build/build_toon.py`: the whole pipeline (body, garments, hair, eyes, culling of hidden skin, UVs, face paint, materials, skinning, clips, export).
- `build/body.py`, `build/mh.py`: MakeHuman base mesh, targets (proportions: long legs, broad shoulders, square jaw) and the game skeleton with its weights.
- `build/garments.py`, `build/collar.py`: clothing built over the base mesh's body suit helper, the camp collar on a smoothed neckline, sneakers, belt, trim, watch.
- `build/hair.py`, `build/hair_toon.py`: scalp shell plus curled, tapered blades (fringe, crown, side hooks, nape).
- `build/textures.py`, `build/paint.py`: the painted textures (numpy brush strokes, no image library needed).
- `build/anim.py`: the three clips, written as armature-space rotations.
- `proof/`: a small three.js page that loads the model through `RiggedAvatar.ts` under the gallery's own lights, and a Playwright script that screenshots views and clip times.
