# Character sources and licences

Every third-party input used to build the home hero character, with its licence and the exact commit it came from. Only CC0 assets end up in the shipped model. Build tools (Blender, MPFB) are used to run the build and are never copied into the repo or the GLB.

The character is a stylised likeness of an approved character design (`assets/character/approved-character-front.png`). It is not a scan of anyone.

## Assets (CC0 1.0 Universal)

### MakeHuman base data
- Repo: https://github.com/makehumancommunity/makehuman
- Commit: `a8bc2d54ff0ac92e78ff71431b1023eda42bf482` (2024-06-26), shallow sparse clone
- Licence: assets are CC0 1.0 (`LICENSE.md` section C and `LICENSE.ASSETS.md`; each file header also says "explicitly released as CC0 in september 2020"). Copyright holders at release: Data Collection AB, Joel Palmius, Jonas Hauquier; targets originally by Manuel Bastioni (copyright transferred 2016).
- Files used:
  - `makehuman/data/3dobjs/base.obj` (base mesh hm08: 13,380 skin vertices plus helper geometry and joint cubes, with UVs)
  - `makehuman/data/targets/macrodetails/*.target`, `.../height/*.target`, `.../proportions/*.target` (macro targets: gender, age, muscle, weight, height, proportions, ethnic blend)
  - `makehuman/data/rigs/default.mhskel` and `makehuman/data/rigs/default_weights.mhw` (default skeleton, 163 bones, and its skin weights, both marked "license": "CC0")
  - `makehuman/data/eyes/low-poly/low-poly.{mhclo,obj}` and `makehuman/data/eyes/materials/brown_eye.png` (eye proxy and texture)
- Not used: `makehuman/data/animations/walks/*.bvh` and `walks.mhanim` are marked "license AGPL3", so they are excluded. MakeHuman program code is AGPL and is not used.

### MPFB2 data files
- Repo: https://github.com/makehumancommunity/mpfb2
- Commit: `0bf1118c5918b60c6f86c7ad7f05fa3cf1012613` (2026-12-12), shallow sparse clone
- Licence: assets are CC0 1.0 (`LICENSE.md` section C lists "Rigs, poses and expressions" and "JSON data with mesh information"; `LICENSE.ASSETS.md`). MPFB source code is GPLv3 (`LICENSE.CODE.md`): it is not imported, run or copied by these scripts; only the JSON data files are read.
- Files used:
  - `src/mpfb/data/rigs/standard/rig.default.json` (the default skeleton with joint placement strategies and bone rolls)
  - Planned: `src/mpfb/data/rigs/standard/rig.game_engine.json` and `weights.game_engine.json` (53-bone game skeleton, lighter for the web)
  - Reference only: `src/mpfb/data/mesh_metadata/basemesh_vertex_groups.json` (vertex ranges of the base mesh groups)

## Build tools (not shipped)
- bpy 5.0.1 (Blender as a Python module) from PyPI, Python 3.11.18 venv made with uv 0.11.32. Blender is GPL-2.0-or-later; output files made with it are not covered by its licence. bpy 5.0.1 is the newest release on PyPI for Python 3.11 (5.1.0 and later require Python 3.13).
- numpy 1.26.4 from PyPI (BSD-3-Clause).

## Original work
Everything else (clothing, hair, shoes, belt, watch, textures, animation clips) is modelled, painted and keyed by the build scripts in `scripts/character/`, from the approved design.
