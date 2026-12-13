"""MakeHuman data readers and small Blender helpers.

Reads only CC0 data files from the MakeHuman and MPFB repositories (see
SOURCES.md). No MakeHuman or MPFB code is imported or copied; the target
weighting rules are re-implemented from their documented behaviour.
"""
import json
import os

import bpy
import bmesh
import numpy as np
from mathutils import Vector, kdtree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MH = os.path.join(ROOT, "src/mh/makehuman/data")
MPFB = os.path.join(ROOT, "src/mpfb2/src/mpfb/data")

BODY_VERTS = 13380  # 0..13379 skin; the rest are helpers and joint cubes


# ---------------------------------------------------------------- files

def load_obj(path):
    """Return verts (N,3), uvs (M,2), faces [(group, [vi], [ti])]."""
    verts, uvs, faces = [], [], []
    group = None
    with open(path) as fh:
        for line in fh:
            if line.startswith("v "):
                verts.append([float(x) for x in line.split()[1:4]])
            elif line.startswith("vt "):
                uvs.append([float(x) for x in line.split()[1:3]])
            elif line.startswith("g "):
                group = line.split(None, 1)[1].strip()
            elif line.startswith("f "):
                vi, ti = [], []
                for tok in line.split()[1:]:
                    parts = tok.split("/")
                    vi.append(int(parts[0]) - 1)
                    ti.append(int(parts[1]) - 1 if len(parts) > 1 and parts[1] else -1)
                faces.append((group, vi, ti))
    return np.array(verts, dtype=np.float64), np.array(uvs, dtype=np.float64), faces


def load_target(path):
    idx, delta = [], []
    with open(path) as fh:
        for line in fh:
            if not line.strip() or line.startswith("#"):
                continue
            p = line.split()
            idx.append(int(p[0]))
            delta.append([float(p[1]), float(p[2]), float(p[3])])
    return np.array(idx, dtype=np.int64), np.array(delta, dtype=np.float64)


# ---------------------------------------------------------------- macros

def _three(v, lo, mid, hi):
    vmax = max(0.0, v * 2 - 1)
    vmin = max(0.0, 1 - v * 2)
    return {lo: vmin, mid: 1 - (vmin + vmax), hi: vmax}


def _age(v):
    w = dict(baby=0.0, child=0.0, young=0.0, old=0.0)
    if v < 0.1875:
        w["baby"] = 1 - v / 0.1875
        w["child"] = 1 - w["baby"]
    elif v < 0.5:
        w["child"] = 1 - (v - 0.1875) / (0.5 - 0.1875)
        w["young"] = 1 - w["child"]
    else:
        w["young"] = 1 - (v - 0.5) / 0.5
        w["old"] = 1 - w["young"]
    return w


def macro_targets(m):
    gender = {"female": 1 - m["gender"], "male": m["gender"]}
    age = _age(m["age"])
    muscle = _three(m["muscle"], "minmuscle", "averagemuscle", "maxmuscle")
    weight = _three(m["weight"], "minweight", "averageweight", "maxweight")
    tot = m["african"] + m["asian"] + m["caucasian"]
    race = {k: m[k] / tot for k in ("african", "asian", "caucasian")}
    hmax, hmin = max(0.0, m["height"] * 2 - 1), max(0.0, 1 - m["height"] * 2)
    pideal, punc = max(0.0, m["proportions"] * 2 - 1), max(0.0, 1 - m["proportions"] * 2)
    out = []
    for g, gw in gender.items():
        for a, aw in age.items():
            if gw * aw == 0:
                continue
            for r, rw in race.items():
                out.append((f"macrodetails/{r}-{g}-{a}.target", gw * aw * rw))
            for mu, mw in muscle.items():
                for we, ww in weight.items():
                    base = gw * aw * mw * ww
                    if base == 0:
                        continue
                    out.append((f"macrodetails/universal-{g}-{a}-{mu}-{we}.target", base))
                    if hmax:
                        out.append((f"macrodetails/height/{g}-{a}-{mu}-{we}-maxheight.target", base * hmax))
                    if hmin:
                        out.append((f"macrodetails/height/{g}-{a}-{mu}-{we}-minheight.target", base * hmin))
                    if pideal:
                        out.append((f"macrodetails/proportions/{g}-{a}-{mu}-{we}-idealproportions.target", base * pideal))
                    if punc:
                        out.append((f"macrodetails/proportions/{g}-{a}-{mu}-{we}-uncommonproportions.target", base * punc))
    return [(p, w) for p, w in out if w > 1e-6]


def apply_targets(coords, targets):
    co = coords.copy()
    for rel, w in targets:
        idx, d = load_target(os.path.join(MH, "targets", rel))
        if len(idx):
            co[idx] += d * w
    return co


def mh_to_blender(co):
    """MakeHuman decimetres, Y up, facing +Z  ->  metres, Z up, facing -Y."""
    out = np.empty_like(co)
    out[:, 0] = co[:, 0] * 0.1
    out[:, 1] = -co[:, 2] * 0.1
    out[:, 2] = co[:, 1] * 0.1
    return out


# ---------------------------------------------------------------- proxies

def fit_proxy(mhclo_path, base_co_mh):
    refs, scales, obj_file, material = [], {}, None, None
    in_verts = False
    with open(mhclo_path) as fh:
        for line in fh:
            s = line.strip()
            if not s or s.startswith("#"):
                continue
            p = s.split()
            if in_verts:
                if p[0].isdigit() or (len(p) >= 9):
                    refs.append(p)
                    continue
                in_verts = False
            if p[0] == "verts":
                in_verts = True
            elif p[0] in ("x_scale", "y_scale", "z_scale"):
                scales[p[0][0]] = (int(p[1]), int(p[2]), float(p[3]))
            elif p[0] == "obj_file":
                obj_file = p[1]
            elif p[0] == "material":
                material = p[1]
    axis = {"x": 0, "y": 1, "z": 2}
    scale = np.ones(3)
    for k, (a, b, d) in scales.items():
        i = axis[k]
        scale[i] = abs(base_co_mh[a, i] - base_co_mh[b, i]) / d
    co, ref_idx, ref_w = [], [], []
    for p in refs:
        if len(p) == 1:
            v = int(p[0])
            co.append(base_co_mh[v])
            ref_idx.append([v, v, v])
            ref_w.append([1.0, 0.0, 0.0])
        else:
            v = [int(x) for x in p[0:3]]
            w = [float(x) for x in p[3:6]]
            off = np.array([float(x) for x in p[6:9]]) * scale
            co.append(w[0] * base_co_mh[v[0]] + w[1] * base_co_mh[v[1]] + w[2] * base_co_mh[v[2]] + off)
            ref_idx.append(v)
            ref_w.append(w)
    folder = os.path.dirname(mhclo_path)
    return dict(co=np.array(co), ref_idx=np.array(ref_idx), ref_w=np.array(ref_w),
                obj=os.path.join(folder, obj_file),
                material=os.path.normpath(os.path.join(folder, material)) if material else None)


# ---------------------------------------------------------------- blender

def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def make_mesh(name, co, faces, uvs=None, face_uvs=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.asarray(co).tolist(), [], [list(f) for f in faces])
    if uvs is not None and face_uvs is not None:
        layer = me.uv_layers.new(name="UVMap")
        flat = [uvs[t] for f in face_uvs for t in f]
        layer.data.foreach_set("uv", np.array(flat, dtype=np.float32).ravel())
    me.validate()
    me.update()
    me.polygons.foreach_set("use_smooth", [smooth] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    link(ob)
    return ob


def get_co(ob):
    n = len(ob.data.vertices)
    a = np.empty(n * 3, dtype=np.float64)
    ob.data.vertices.foreach_get("co", a)
    return a.reshape(n, 3)


def set_co(ob, co):
    ob.data.vertices.foreach_set("co", np.asarray(co, dtype=np.float64).ravel())
    ob.data.update()


def get_normals(ob):
    me = ob.data
    n = len(me.vertices)
    a = np.empty(n * 3, dtype=np.float32)
    me.vertex_normals.foreach_get("vector", a)
    return a.reshape(n, 3).astype(np.float64)


def joint_position(spec, co_bl, groups):
    st = spec["strategy"]
    if st == "CUBE":
        return co_bl[groups[spec["cube_name"]]].mean(axis=0)
    if st == "VERTEX":
        return co_bl[spec["vertex_index"]]
    if st == "MEAN":
        return co_bl[spec["vertex_indices"]].mean(axis=0)
    raise ValueError(st)


def build_armature(name, rig, co_bl, groups):
    arm = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name, arm)
    link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    for bname, b in rig.items():
        eb = arm.edit_bones.new(bname)
        eb.head = Vector(joint_position(b["head"], co_bl, groups))
        eb.tail = Vector(joint_position(b["tail"], co_bl, groups))
        if (eb.tail - eb.head).length < 1e-5:
            eb.tail = eb.head + Vector((0, 0, 0.01))
        eb.roll = b.get("roll", 0.0)
    for bname, b in rig.items():
        if b.get("parent"):
            arm.edit_bones[bname].parent = arm.edit_bones[b["parent"]]
            arm.edit_bones[bname].use_connect = bool(b.get("use_connect", False))
    bpy.ops.object.mode_set(mode="OBJECT")
    return ob


def weights_matrix(weights, bones, nverts):
    """bone -> [[v, w]] dict  ->  (nverts, nbones) dense array (normalised)."""
    W = np.zeros((nverts, len(bones)), dtype=np.float64)
    bi = {b: i for i, b in enumerate(bones)}
    for b, pairs in weights.items():
        if b not in bi or not pairs:
            continue
        arr = np.array(pairs, dtype=np.float64)
        v = arr[:, 0].astype(np.int64)
        ok = v < nverts
        W[v[ok], bi[b]] = arr[ok, 1]
    s = W.sum(1, keepdims=True)
    s[s == 0] = 1
    return W / s


def assign_weights(ob, W, bones, max_influences=4, min_w=1e-3):
    """Write a dense weight matrix to vertex groups, keeping the top influences."""
    W = np.asarray(W, dtype=np.float64).copy()
    if max_influences:
        order = np.argsort(-W, axis=1)
        keep = np.zeros_like(W, dtype=bool)
        rows = np.arange(len(W))[:, None]
        keep[rows, order[:, :max_influences]] = True
        W[~keep] = 0
    W[W < min_w] = 0
    s = W.sum(1, keepdims=True)
    s[s == 0] = 1
    W /= s
    for vg in list(ob.vertex_groups):
        ob.vertex_groups.remove(vg)
    for j, b in enumerate(bones):
        nz = np.nonzero(W[:, j])[0]
        if not len(nz):
            continue
        vg = ob.vertex_groups.new(name=b)
        # group vertices with equal weights to cut python calls
        for v in nz:
            vg.add([int(v)], float(W[v, j]), "REPLACE")


def read_weights(ob, bones):
    n = len(ob.data.vertices)
    W = np.zeros((n, len(bones)))
    gi = {vg.index: bones.index(vg.name) for vg in ob.vertex_groups if vg.name in bones}
    for v in ob.data.vertices:
        for g in v.groups:
            if g.group in gi:
                W[v.index, gi[g.group]] = g.weight
    return W


def transfer_weights(dst_co, src_co, src_W, k=4, power=2.0):
    """Inverse-distance blend of the k nearest source vertices' weights."""
    kd = kdtree.KDTree(len(src_co))
    for i, c in enumerate(src_co):
        kd.insert(c, i)
    kd.balance()
    out = np.zeros((len(dst_co), src_W.shape[1]))
    for i, c in enumerate(dst_co):
        hits = kd.find_n(Vector(c), k)
        ws = np.array([1.0 / max(d, 1e-5) ** power for _, _, d in hits])
        idx = [h[1] for h in hits]
        out[i] = (src_W[idx] * ws[:, None]).sum(0) / ws.sum()
    return out


def add_armature_mod(ob, arm_ob):
    mod = ob.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_ob
    ob.parent = arm_ob
    return mod


def delete_faces(ob, face_mask):
    """Delete faces where face_mask is True, and the loose verts left behind."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.faces.ensure_lookup_table()
    dead = [f for f, m in zip(bm.faces, face_mask) if m]
    bmesh.ops.delete(bm, geom=dead, context="FACES_ONLY")
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context="VERTS")
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.update()


def tri_count(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


def face_centers(ob):
    me = ob.data
    n = len(me.polygons)
    a = np.empty(n * 3)
    me.polygons.foreach_get("center", a)
    return a.reshape(n, 3)


def face_vert_lists(ob):
    return [list(p.vertices) for p in ob.data.polygons]


def boundary_loops(ob):
    """Ordered boundary vertex loops of a mesh (lists of vertex indices)."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    edges = [e for e in bm.edges if e.is_boundary]
    adj = {}
    for e in edges:
        a, b = e.verts[0].index, e.verts[1].index
        adj.setdefault(a, []).append(b)
        adj.setdefault(b, []).append(a)
    bm.free()
    seen, loops = set(), []
    for start in adj:
        if start in seen:
            continue
        loop = [start]
        seen.add(start)
        prev, cur = None, start
        while True:
            nxt = [n for n in adj[cur] if n != prev and n not in seen]
            if not nxt:
                break
            prev, cur = cur, nxt[0]
            loop.append(cur)
            seen.add(cur)
        loops.append(loop)
    return loops


def load_json(path):
    with open(path) as fh:
        return json.load(fh)


def make_mesh_loops(name, co, faces, loop_uvs=None, mat_idx=None, smooth=True):
    """Mesh from per-face uv lists (one uv per face corner) and material indices."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.asarray(co).tolist(), [], [list(f) for f in faces])
    if loop_uvs is not None:
        layer = me.uv_layers.new(name="UVMap")
        flat = np.array([uv for fu in loop_uvs for uv in fu], dtype=np.float32)
        layer.data.foreach_set("uv", flat.ravel())
    if mat_idx is not None:
        me.polygons.foreach_set("material_index", list(mat_idx))
    me.validate()
    me.update()
    me.polygons.foreach_set("use_smooth", [smooth] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    link(ob)
    return ob
