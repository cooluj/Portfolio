# Home hero character build

These scripts build `public/models/human-guide.glb`: a stylised 3D version of Ujjawal's approved character design (`assets/character/approved-character-front.png`) drawn in a clean anime look inspired by JoJo's Bizarre Adventure (flat painted colour, hard cel tones with blue-violet shadows, bold ink outlines, dramatic poses). It is an original character in that visual language, not a copy of any existing character.

The site turns the model's materials into cel materials and adds the ink outline at load time, in `src/visuals/gallery/RiggedAvatar.ts`. The figure carries its own light rig inside that shader (a key from the viewer's upper left, blue-violet shadow tone, a screen tone only in the deepest shadow, a crisp blue rim, hard highlights on hair and skin), so he reads in the dark blue room without brightening the rest of the scene; the room's lights only add a small tint. The GLB itself only carries flat base-colour textures, the skeleton and the clips.

## What the build makes

- One skinned figure (body, shirt, camp collar, buttons, trousers with the woven diamond trim, belt with buckle and loops, zip pocket, sneakers, watch, sculpted hair) and the eyes, on a 53-bone skeleton whose head bone is named `head`.
- Two 1024 px textures: `skin` (skin tone, the face painted in ink from the reference, and the eye sheet) and `outfit` (a flat palette, the hair sheen strip and the diamond trim strip).
- Clips: `idle` (6 s loop: hips thrown over the standing leg, free leg turned in with the heel up, chest counter-twisted, left hand on the hip, right hand raised open by the jaw; it breathes and rocks its weight while both feet stay planted), `walk` (1.1 s in-place stroll: heel strike, flat foot, roll over the ball; the standing foot slides back at the stride speed, 0.74 m per cycle, which matches the site moving him at up to 0.8 units/s with the clip at about 0.9x), `turn` (1.67 s stepped half turn, feet stepping one at a time, into a back-to-camera pose looking over the left shoulder, left hand pointing down and out, right hand on the hip).
- Feet at y 0, facing +z, metres, about 1.89 m to the top of the hair, about 23k triangles, about 1.3 MB, no Draco or KTX2.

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
- `build/anim.py`: the three clips, written as armature-space rotations, with a two-bone leg IK solved in Python so feet stay planted; every frame of the walk and turn is keyed.
- `proof/`: a small three.js page that loads the model through `RiggedAvatar.ts` under the gallery's own lights, and a Playwright script that screenshots views and clip times.
