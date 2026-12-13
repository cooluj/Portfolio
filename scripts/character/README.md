# Home hero character build

These scripts build `public/models/human-guide.glb`: a stylised 3D version of Ujjawal's approved character design (`assets/character/approved-character-front.png`) drawn in a clean anime look inspired by JoJo's Bizarre Adventure (flat painted colour, hard cel tones with blue-violet shadows, bold ink outlines, dramatic poses). It is an original character in that visual language, not a copy of any existing character.

The site turns the model's materials into cel materials and adds the ink outline at load time, in `src/visuals/gallery/RiggedAvatar.ts`. The figure carries its own light rig inside that shader (a key from the viewer's upper left; deep, saturated shadows, violet on the clothes and warm red-brown on the skin, covering a good share of every form; a line tone over the shadow drawn on the body so it never swims; painted hair highlights shown on the lit side only; a crisp blue rim), so he reads in the dark blue room without brightening the rest of the scene; the room's lights only add a small tint. The ink outline is 2.4 to 4 px, thicker as he comes close and heavier where the surface turns downward. The GLB carries flat base-colour textures, an occlusion mask in its vertex colour (the shader reads it as a hard shadow mask only), custom normals on the face and the cloth, the skeleton and the clips. The same file also blends idle and walk from the root's measured speed, so the walk plays exactly fast enough for the feet to keep pace with the floor, and uses the walk's steps when he spins in place.

## What the build makes

- One skinned figure (body, boxy camp shirt with turned cuffs, camp collar, buttons, trousers with the woven diamond trim on the outer seam, belt with buckle and loops, zip pocket, chunky sneakers with a dark outsole, thick midsole and lace bars, watch, sculpted hair) and the eyes, on a 53-bone skeleton whose head bone is named `head`.
- Hair: a scalp shell for the mass plus 33 hand placed clumps (crown, fringe, C hooks over the ears, upper back, nape). Each clump is walked over the head at the hair envelope's height, following the skull, and only its last stretch leaves the surface, tapering to a point as it rolls outward. Every clump gets ink down its two sharp edges and one painted highlight from the texture strip.
- Two 1024 px textures: `skin` (skin tone, the face painted in ink: filled upper lids with a wing and two lash flicks, heavy lower lids, eye socket shadows, thick angular brows, the nose's shadow plane and the triangle under its tip, a firm mouth line, cheekbone lines and a jaw shadow; plus the eye sheet with a large iris and two hard highlights) and `outfit` (a flat palette, the hair strip, the trim strip, an unwrap of the trousers carrying fold and seam strokes, and an unwrap of the sneakers carrying the sole bands and panel lines).
- The face's normals come from a heavily smoothed copy pulled toward an ellipsoid, so its cel shadow falls as one clean shape; the shirt and trousers shade with smoothed normals too. Occlusion is baked per vertex (24 rays, 10 cm); the face only takes the hair's shadow.
- Clips: `idle` (6 s loop: hips thrown over the standing leg, chest twisted hard against them, head tipped down so the brows shade the eyes, left hand laid on the hip over the belt with the elbow out, right hand raised beside the face in a two-finger V with the elbow lifted clear of the ribs; it breathes and rocks while both feet stay planted), `walk` (1.1 s in-place strut: heel strike, flat foot, roll over the ball, strong shoulder counter-twist, lifted chest, wide arm swing; the standing foot slides back at the stride speed, 0.74 m per cycle), `turn` (1.67 s stepped half turn into a back-to-camera pose looking over the left shoulder; the hips and spine come upright mid-turn and the weight shifts over the planted foot). Arms that touch the body are placed with a two-bone arm IK.
- Feet at y 0, facing +z, metres, about 1.85 m to the top of the hair, about 24k triangles, about 1.4 MB, no Draco or KTX2.

## Running it

1. Data (CC0, see `SOURCES.md`): sparse clones of `makehumancommunity/makehuman` and `makehumancommunity/mpfb2` at the commits listed there, placed so that `src/mh/makehuman/data` and `src/mpfb2/src/mpfb/data` sit next to the `build/` folder.
2. A Python 3.11 venv with `bpy==5.0.1` and `numpy==1.26.4` (for example `uv venv -p 3.11 venv && uv pip install -p venv bpy==5.0.1 numpy==1.26.4`).
3. `venv/bin/python build/build_toon.py out/human-guide.glb` (about 12 seconds, most of it the occlusion bake). Textures are written to `toon/tex/` beside the build folder.

## Files

- `build/build_toon.py`: the whole pipeline (body, garments, hair, eyes, culling of hidden skin, UVs, face paint, occlusion bake, face and cloth normals, materials, skinning, clips, export).
- `build/body.py`, `build/mh.py`: MakeHuman base mesh, targets (proportions: long legs, broad shoulders, square jaw) and the game skeleton with its weights.
- `build/garments.py`, `build/collar.py`: clothing built over the base mesh's body suit helper, the camp collar on a smoothed neckline, sneakers, belt, trim, watch.
- `build/hair.py`, `build/hair_toon.py`: landmarks and hairline, the scalp shell and the hand placed clumps.
- `build/textures.py`, `build/paint.py`: the painted textures (numpy brush strokes, no image library needed).
- `build/anim.py`: the three clips, written as armature-space rotations, with two-bone leg and arm IK solved in Python so feet stay planted and hands rest on the body without sinking in; every frame of the walk and turn is keyed.
- `proof/`: a small three.js page that loads the model through `RiggedAvatar.ts` under the gallery's own lights, and a Playwright script that screenshots views and clip times (query: `clip`, `t`, `yaw`, `dist`, `yoff`, `ty` for the look height, `mode=face` with `fov` and `fy` for the height above the head bone).
