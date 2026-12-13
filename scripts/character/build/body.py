"""Shape the MakeHuman base mesh to the approved design and rig it.

The design: young adult man, slim athletic build, long limbs and neck, about
1.78 m in shoes. Settings are MakeHuman slider values (0..1) and target
weights; every target file is CC0 MakeHuman data.
"""
import os

import bpy
import numpy as np
from mathutils import Vector

import mh

MACRO = dict(
    gender=1.0,
    age=0.42,          # about 21 years
    muscle=0.64,
    weight=0.36,       # slim
    height=0.75,
    proportions=1.0,   # MakeHuman "ideal" proportions: longer legs, smaller head
    african=0.30, asian=0.15, caucasian=0.55,
)

# (target path without .target, weight). "lr:" expands to l- and r- files.
DETAIL = [
    ("measure/measure-upperleg-height-incr", 0.60),
    ("measure/measure-lowerleg-height-incr", 0.50),
    ("measure/measure-upperarm-length-incr", 0.25),
    ("measure/measure-lowerarm-length-incr", 0.25),
    ("measure/measure-neck-height-incr", 0.45),
    ("measure/measure-neck-circ-decr", 0.10),
    ("measure/measure-waist-circ-decr", 0.35),
    ("measure/measure-hips-circ-decr", 0.25),
    ("measure/measure-shoulder-dist-incr", 0.50),
    ("torso/torso-vshape-incr", 0.70),
    ("torso/torso-scale-depth-decr", 0.15),
    ("head/head-scale-vert-decr", 0.18),
    ("head/head-square", 0.70),          # an angular, squared jaw (no oval: it rounded it off)
    ("head/head-scale-depth-decr", 0.12),
    ("head/head-scale-horiz-decr", 0.10),
    ("head/head-age-decr", 0.35),
    ("chin/chin-width-incr", 0.35),
    ("chin/chin-prominent-incr", 0.40),
    ("chin/chin-height-decr", 0.20),
    ("lr:cheek/%s-cheek-bones-incr", 0.70),
    ("lr:cheek/%s-cheek-volume-decr", 0.60),
    ("lr:eyes/%s-eye-scale-incr", 0.70),
    ("lr:eyes/%s-eye-height1-incr", 0.60),   # open the eyes: taller lids at the inner and outer thirds
    ("lr:eyes/%s-eye-height2-incr", 0.50),
    ("lr:eyes/%s-eye-height3-incr", 0.60),
    ("lr:eyes/%s-eye-trans-up", 0.20),
    ("eyebrows/eyebrows-trans-down", 0.50),  # low, intense brows
    ("eyebrows/eyebrows-angle-down", 0.30),
    ("nose/nose-scale-vert-incr", 0.30),
    ("nose/nose-width2-decr", 0.2),
    ("nose/nose-point-width-decr", 0.40),
    ("nose/nose-hump-decr", 0.50),
    ("mouth/mouth-lowerlip-volume-incr", 0.25),
    ("mouth/mouth-upperlip-volume-incr", 0.15),
    ("mouth/mouth-angles-up", 0.25),
    ("mouth/mouth-scale-horiz-decr", 0.1),
    ("lr:armslegs/%s-lowerarm-muscle-incr", 0.65),
    ("lr:armslegs/%s-upperarm-muscle-incr", 0.60),
    ("lr:armslegs/%s-hand-scale-incr", 0.1),
]

BODY_HEIGHT = 1.755   # barefoot skin height; shoes add about 2.5 cm
SOLE = 0.024          # the body stands this high, on the sneaker soles


def detail_targets():
    out = []
    for path, w in DETAIL:
        if path.startswith("lr:"):
            for side in ("l", "r"):
                out.append((path[3:] % side + ".target", w))
        else:
            out.append((path + ".target", w))
    return out


def build_body():
    co_mh, uvs, faces = mh.load_obj(os.path.join(mh.MH, "3dobjs/base.obj"))
    targets = mh.macro_targets(MACRO) + detail_targets()
    co_mh = mh.apply_targets(co_mh, targets)
    co = mh.mh_to_blender(co_mh)
    body_idx = slice(0, mh.BODY_VERTS)
    ground = co[body_idx, 2].min()
    co[:, 2] -= ground
    s = BODY_HEIGHT / co[body_idx, 2].max()
    co *= s
    co_mh_scaled = co_mh  # proxies are fitted in MH space, converted after
    co[:, 2] += SOLE

    groups = {}
    for g, vi, _ in faces:
        if g and g.startswith("joint-"):
            groups.setdefault(g, set()).update(vi)
    groups = {k: sorted(v) for k, v in groups.items()}

    def to_bl(c_mh):
        c = mh.mh_to_blender(c_mh)
        c[:, 2] -= ground
        c *= s
        c[:, 2] += SOLE
        return c

    body_faces = [(vi, ti) for g, vi, ti in faces if g == "body"]
    body = mh.make_mesh("Body", co[:mh.BODY_VERTS], [vi for vi, _ in body_faces],
                        uvs, [ti for _, ti in body_faces])

    rig = mh.load_json(os.path.join(mh.MPFB, "rigs/standard/rig.game_engine.json"))
    arm = mh.build_armature("Skeleton", rig, co, groups)
    # Root at the floor origin, pointing up, so the whole character turns about it
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    rb = arm.data.edit_bones["Root"]
    rb.head = Vector((0, 0, 0))
    rb.tail = Vector((0, 0, 0.15))
    rb.roll = 0
    bpy.ops.object.mode_set(mode="OBJECT")

    wjson = mh.load_json(os.path.join(mh.MPFB, "rigs/standard/weights.game_engine.json"))
    bones = [b.name for b in arm.data.bones]
    W_all = mh.weights_matrix(wjson["weights"], bones, len(co))
    return dict(co=co, co_mh=co_mh_scaled, to_bl=to_bl, uvs=uvs, faces=faces, groups=groups,
                body=body, arm=arm, bones=bones, W_all=W_all, scale=s, ground=ground,
                rig=rig, targets=targets)


def helper_mesh(ctx, group, name):
    """Build a mesh from one of the base mesh's helper groups (tights, hair...)."""
    faces = [(vi, ti) for g, vi, ti in ctx["faces"] if g == group]
    used = sorted({v for vi, _ in faces for v in vi})
    remap = {v: i for i, v in enumerate(used)}
    ob = mh.make_mesh(name, ctx["co"][used], [[remap[v] for v in vi] for vi, _ in faces],
                      ctx["uvs"], [ti for _, ti in faces])
    return ob, np.array(used)
