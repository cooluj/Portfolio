# Character sources and licences

Every third-party input used to build the home hero character, with its licence and the exact commit it came from. Only CC0 data ends up in the shipped model. Build tools (Blender as a Python module) run the build and are never copied into the repo or the GLB.

The character is a stylised 3D build of an approved character design (`assets/character/approved-character-front.png`), drawn in a manga style inspired by the look of JoJo's Bizarre Adventure. It is an original character, not a copy of any existing character, and it is not a scan of anyone.

## Data (CC0 1.0 Universal)

### MakeHuman base data
- Repo: https://github.com/makehumancommunity/makehuman
- Commit: `a8bc2d54ff0ac92e78ff71431b1023eda42bf482` (2024-06-26), shallow sparse clone
- Licence: assets are CC0 1.0 (`LICENSE.md` section C and `LICENSE.ASSETS.md`; each file header also says "explicitly released as CC0 in september 2020"). Copyright holders at release: Data Collection AB, Joel Palmius, Jonas Hauquier; targets originally by Manuel Bastioni (copyright transferred 2016).
- Files used:
  - `makehuman/data/3dobjs/base.obj` (base mesh hm08 with its body suit helper, joint cubes and UVs)
  - `makehuman/data/targets/macrodetails/**` (gender, age, muscle, weight, height, proportions, ethnic blend)
  - detail targets in `makehuman/data/targets/{measure,torso,head,chin,cheek,eyes,eyebrows,nose,mouth,armslegs}/` (the list is `DETAIL` in `build/body.py`)
  - `makehuman/data/eyes/low-poly/low-poly.{mhclo,obj}` (eye proxy geometry; its texture is not used, the eyes are repainted)
- Not used: the AGPL walk animations in `makehuman/data/animations/`, and all MakeHuman program code (AGPL).

### MPFB2 data files
- Repo: https://github.com/makehumancommunity/mpfb2
- Commit: `0bf1118c5918b60c6f86c7ad7f05fa3cf1012613` (2026-12-12), shallow sparse clone
- Licence: assets are CC0 1.0 (`LICENSE.md` section C, `LICENSE.ASSETS.md`); the weights file also carries `"license": "CC0"`. MPFB source code is GPLv3 (`LICENSE.CODE.md`): it is not imported, run or copied; only the JSON data files are read.
- Files used:
  - `src/mpfb/data/rigs/standard/rig.game_engine.json` (53-bone game skeleton: joint placement and bone rolls)
  - `src/mpfb/data/rigs/standard/weights.game_engine.json` (its skin weights)

## Build tools (not shipped)
- bpy 5.0.1 (Blender as a Python module) from PyPI, Python 3.11 venv made with uv. Blender is GPL-2.0-or-later; files made with it are not covered by its licence.
- numpy 1.26.4 from PyPI (BSD-3-Clause).
- three.js (already a site dependency) and Playwright, only for the proof renders in `proof/`.

## Original work
Everything else is made by the scripts in `build/` from the approved design: the clothing (shirt, camp collar, buttons, flared trousers, diamond trim, belt, buckle, loops, zip pocket, sneakers, watch), the sculpted hair, the painted textures (skin, face ink, eyes, palette, trim pattern, hair sheen) and the three animation clips.
