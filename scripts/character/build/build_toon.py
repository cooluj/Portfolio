"""Build the toon character: mesh, textures, rig, clips, GLB.

Run with the bpy venv:  venv/bin/python build/build_toon.py OUT.glb
"""
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy
import numpy as np
from mathutils import Vector

import body
import garments as G
import geom
import hair_toon as HT
import mh
import textures as TX

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TEXDIR = os.path.join(ROOT, "toon", "tex")
HEAD_YC = -0.058


# ---------------------------------------------------------------- face features

def front_tree(co, faces):
    return geom.bvh(co, faces)


def front_hit(tree, x, z):
    h = tree.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)), 2.0)
    return None if h[0] is None else np.array(h[0])


def eye_contour(body_tree, eye_tree, cx, cz):
    """Upper and lower lid curves (front x, z) where the eyeball is visible."""
    xs = np.arange(cx - 0.032, cx + 0.032, 0.0004)
    zs = np.arange(cz - 0.022, cz + 0.022, 0.0003)
    up, lo = [], []
    for x in xs:
        vis = []
        for z in zs:
            hb = body_tree.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)), 2.0)
            he = eye_tree.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)), 2.0)
            if he[0] is not None and (hb[0] is None or he[3] < hb[3] - 1e-5):
                vis.append(z)
        if vis:
            up.append((x, max(vis)))
            lo.append((x, min(vis)))
    return np.array(up), np.array(lo)


def project(tree, pts_xz, lift=0.0):
    out = []
    for x, z in pts_xz:
        p = front_hit(tree, x, z + lift)
        if p is not None:
            out.append(p)
    return out


def face_features(ctx, eyes_co, eyes_faces):
    co = ctx["co"][:mh.BODY_VERTS]
    faces = [vi for g, vi, _ in ctx["faces"] if g == "body"]
    bt = front_tree(co, faces)
    et = geom.bvh(eyes_co, eyes_faces)
    lm = {}
    for side, g in (("l", "joint-l-eye"), ("r", "joint-r-eye")):
        lm[side] = co[ctx["groups"][g]].mean(0) if False else ctx["co"][ctx["groups"][g]].mean(0)
    E = 0.5 * (lm["l"][2] + lm["r"][2])
    ex = abs(lm["l"][0])
    # lip seam: the deepest point of the mouth profile at x = 0
    best, zs = None, None
    for z in np.arange(1.600, 1.632, 0.0003):
        p = front_hit(bt, 0.0, z)
        if p is not None and (best is None or p[1] > best):
            best, zs = p[1], z
    feat = {}
    INK = TX.INK
    for s, side in ((1, "l"), (-1, "r")):
        up, lo = eye_contour(bt, et, s * ex, E)
        if len(up) < 5:
            print("eye contour failed", side)
            continue
        order = np.argsort(up[:, 0] * s)  # inner -> outer
        up, lo = up[order], lo[order]
        n = len(up)
        # upper lash line: thick, extends past the outer corner with a flick
        ul = [(x, z + 0.0006) for x, z in up[::2]]
        ox, oz = up[-1]
        ul += [(ox + s * 0.0035, oz + 0.0004), (ox + s * 0.0065, oz + 0.0022)]
        feat[f"lash_{side}"] = dict(kind="line", pts=project(bt, ul), w0=5.0, wmid=16.0, w1=5.0, color=(10, 6, 6))
        # lid crease
        cr = [(x, z + 0.0042 + 0.0012 * math.sin(math.pi * i / max(1, n - 1))) for i, (x, z) in enumerate(up)][n // 5::2]
        feat[f"crease_{side}"] = dict(kind="line", pts=project(bt, cr), w0=1.5, wmid=3.5, w1=1.5, alpha=0.85)
        # lower lid: outer part only, thin
        ll = [(x, z - 0.0006) for x, z in lo[n // 3::2]]
        feat[f"lower_{side}"] = dict(kind="line", pts=project(bt, ll), w0=1.5, wmid=4.5, w1=3.5, alpha=0.95)
        # under-eye line
        ue = [(x, z - 0.0045) for x, z in lo[n // 4: 3 * n // 4:2]]
        feat[f"bag_{side}"] = dict(kind="line", pts=project(bt, ue), w0=0.8, wmid=1.6, w1=0.8, alpha=0.1)
        # brow: bold and defined, with a soft arch sitting a little higher (friendlier than a straight, low brow)
        top = up[:, 1].max()
        b = [(s * 0.009, top + 0.0100), (s * 0.017, top + 0.0124), (s * 0.028, top + 0.0140),
             (s * 0.040, top + 0.0136), (s * 0.050, top + 0.0108), (s * 0.055, top + 0.0074)]
        feat[f"brow_{side}"] = dict(kind="line", pts=project(bt, b), w0=22.0, wmid=20.0, w1=5.0, color=(12, 8, 8))
        # cheekbone hatching
        for k in range(0):
            x0 = s * (0.046 + 0.0042 * k)
            h = [(x0, E - 0.020 - 0.001 * k), (x0 + s * 0.006, E - 0.032 - 0.001 * k)]
            feat[f"hatch_{side}{k}"] = dict(kind="line", pts=project(bt, h), w0=1.2, wmid=2.6, w1=1.0, alpha=0.55,
                                            color=(90, 48, 30))
        # nostril
        nz = zs + 0.0125
        feat[f"nostril_{side}"] = dict(kind="line", pts=project(bt, [(s * 0.0045, nz), (s * 0.0085, nz + 0.0012),
                                                                     (s * 0.0115, nz + 0.0035)]),
                                       w0=4.0, w1=1.5, color=(70, 36, 26))
        # neck cords and collarbones
        feat[f"neck_{side}"] = dict(kind="line", pts=project(bt, [(s * 0.042, 1.545), (s * 0.030, 1.515),
                                                                  (s * 0.012, 1.478)]),
                                    w0=1.0, wmid=2.6, w1=1.0, alpha=0.35, color=(96, 52, 32))
        feat[f"clav_{side}"] = dict(kind="line", pts=project(bt, [(s * 0.010, 1.448), (s * 0.040, 1.456),
                                                                  (s * 0.070, 1.464)]),
                                    w0=1.0, wmid=3.5, w1=1.0, alpha=0.5, color=(96, 52, 32))
    # nose shadow line on the side away from the key light (+x)
    feat["nose"] = dict(kind="line", pts=project(bt, [(0.0062, E - 0.016), (0.0068, E - 0.022),
                                                      (0.0090, E - 0.030), (0.0120, zs + 0.017)]),
                        w0=1.0, wmid=3.4, w1=2.0, color=(70, 38, 26), alpha=0.75)
    feat["nose_tip"] = dict(kind="line", pts=project(bt, [(-0.0035, zs + 0.0105), (0.0, zs + 0.0098),
                                                          (0.0035, zs + 0.0105)]),
                            w0=1.0, wmid=2.5, w1=1.0, alpha=0.6, color=(90, 48, 30))
    # mouth: lip line with a slight smile, upper lip tone, lower lip shadow, chin tick
    feat["lip_upper"] = dict(kind="poly", color=TX.LIP, alpha=0.75, pts=project(bt, [
        (-0.021, zs + 0.0012), (-0.010, zs + 0.0055), (-0.003, zs + 0.0062), (0.0, zs + 0.0052),
        (0.003, zs + 0.0062), (0.010, zs + 0.0055), (0.021, zs + 0.0012), (0.0, zs - 0.0002)]))
    feat["lip_lower"] = dict(kind="poly", color=(166, 98, 74), alpha=0.3, pts=project(bt, [
        (-0.016, zs - 0.0005), (0.0, zs - 0.0085), (0.016, zs - 0.0005), (0.0, zs - 0.001)]))
    feat["mouth"] = dict(kind="line", pts=project(bt, [(-0.0235, zs + 0.0058), (-0.013, zs + 0.0010),
                                                       (0.0, zs + 0.0002), (0.013, zs + 0.0010),
                                                       (0.0235, zs + 0.0058)]),
                         w0=1.5, wmid=4.6, w1=1.5, color=(60, 24, 22))
    feat["lip_shadow"] = dict(kind="line", pts=project(bt, [(-0.008, zs - 0.0095), (0.0, zs - 0.0102),
                                                            (0.008, zs - 0.0095)]),
                              w0=1.0, wmid=3.0, w1=1.0, alpha=0.7, color=(90, 48, 30))
    feat["chin"] = dict(kind="line", pts=project(bt, [(-0.006, zs - 0.024), (0.0, zs - 0.0255),
                                                      (0.006, zs - 0.024)]),
                        w0=1.0, wmid=2.4, w1=1.0, alpha=0.5, color=(96, 52, 32))
    return feat, dict(E=E, zs=zs)


# ---------------------------------------------------------------- body cull + uvs

def cull_body(ctx, covers):
    """Drop body faces hidden under the clothes (they would only poke through)."""
    co = ctx["co"][:mh.BODY_VERTS]
    faces = [vi for g, vi, _ in ctx["faces"] if g == "body"]
    hidden = np.zeros(len(co), dtype=bool)
    for cc, ff, maxd in covers:
        tree = geom.bvh(cc, ff)
        for i, p in enumerate(co):
            if hidden[i]:
                continue
            h = tree.find_nearest(Vector(p), maxd)
            if h[0] is None:
                continue
            q, n = np.array(h[0]), np.array(h[1])
            d = p - q
            beside = np.linalg.norm(d - n * (d @ n))
            if d @ n < 0.0015 and beside < 0.004:
                hidden[i] = True
    # rules by bone and height, for what the nearest-surface test misses
    dom = np.array(ctx["bones"])[ctx["W_all"][:mh.BODY_VERTS].argmax(1)]
    z = co[:, 2]
    torso = np.isin(dom, ["pelvis", "spine_01", "spine_02", "spine_03", "clavicle_l", "clavicle_r"])
    vee = (co[:, 1] < -0.02) & (z > G.V_Z - 0.06) & (np.abs(co[:, 0]) < 0.62 * (z - G.V_Z + 0.06) + 0.045)
    hidden |= torso & (z > G.HEM_Z - 0.04) & (z < G.NECK_CUT - 0.035) & ~vee
    hidden |= torso & (z <= G.HEM_Z - 0.04) & (z > 0.5)
    for side in ("l", "r"):
        t = G.bone_t(ctx, f"upperarm_{side}", co)
        hidden |= (dom == f"upperarm_{side}") & (t < G.SLEEVE_T - 0.10)
        hidden |= np.isin(dom, [f"thigh_{side}", f"calf_{side}", f"foot_{side}", f"ball_{side}"]) & (z > 0.02) & (z < G.WAIST_TOP - 0.03)
    adj = geom.adjacency(len(co), faces)
    h2 = hidden.copy()
    for _ in range(2):
        h2 = np.array([h2[i] and all(h2[a] for a in adj[i]) for i in range(len(co))])
    keep = [not all(h2[v] for v in f) for f in faces]
    return keep


def body_part(ctx, keep):
    co = ctx["co"][:mh.BODY_VERTS]
    allf = [(vi, ti) for g, vi, ti in ctx["faces"] if g == "body"]
    faces = [vi for (vi, ti), k in zip(allf, keep) if k]
    used = sorted({v for f in faces for v in f})
    remap = {v: i for i, v in enumerate(used)}
    nf = [[remap[v] for v in f] for f in faces]
    bco = co[used]
    W = ctx["W_all"][used]
    dom = np.array(ctx["bones"])[W.argmax(1)]
    uvs = []
    for f in faces:
        P = co[f]
        head = all(p[2] > 1.36 and abs(p[0]) < 0.105 for p in P) and all(
            d in ("head", "neck_01", "spine_03", "clavicle_l", "clavicle_r") for d in dom[[remap[v] for v in f]])
        if not head:
            uvs.append([TX.FLAT_SKIN_UV] * len(f))
            continue
        ths = [TX.theta_of(p, HEAD_YC) for p in P]
        wrap = max(ths) - min(ths) > math.pi
        fu = []
        for p, th in zip(P, ths):
            u, v = TX.uv_cyl(p, HEAD_YC)
            if wrap and th < 0:
                u += 1.0
            fu.append((u, v))
        uvs.append(fu)
    return G.Part("Body", bco, nf, uvs, [0] * len(nf), W, ["Skin"])


def eyes_part(ctx):
    eyes = mh.fit_proxy(os.path.join(mh.MH, "eyes/low-poly/low-poly.mhclo"), ctx["co_mh"])
    e_co, e_uv, e_faces = mh.load_obj(eyes["obj"])
    e_bl = ctx["to_bl"](eyes["co"])
    faces = [vi for _, vi, _ in e_faces]
    x0, y0, x1, y1 = TX.EYE_BOX
    uvs = [[(x0 + (x1 - x0) * e_uv[t][0], y0 + (y1 - y0) * e_uv[t][1]) for t in ti] for _, _, ti in e_faces]
    W = np.zeros((len(e_bl), len(ctx["bones"])))
    W[:, ctx["bones"].index("head")] = 1.0
    return G.Part("Eyes", e_bl, faces, uvs, [0] * len(faces), W, ["Skin"])


def orient(part, body_tree):
    """Make every connected piece face outward: closed pieces by signed volume,
    open ones by agreeing with the body surface underneath (area weighted)."""
    co = np.asarray(part.co)
    comp = G.components(part.faces, len(co))
    edges = {}
    for fi, f in enumerate(part.faces):
        for i in range(len(f)):
            e = tuple(sorted((f[i], f[(i + 1) % len(f)])))
            edges[e] = edges.get(e, 0) + 1
    flip_comp = {}
    for cid in np.unique(comp):
        fids = np.nonzero(comp == cid)[0]
        ce = [edges[tuple(sorted((part.faces[fi][i], part.faces[fi][(i + 1) % len(part.faces[fi])])))]
              for fi in fids for i in range(len(part.faces[fi]))]
        closed = np.mean(np.array(ce) == 1) < 0.15   # (nearly) closed: trust the signed volume
        vol, vote = 0.0, 0.0
        o = co[np.unique(np.concatenate([part.faces[fi] for fi in fids]))].mean(0)
        for fi in fids:
            P = co[part.faces[fi]] - o
            for i in range(1, len(P) - 1):
                vol += np.dot(P[0], np.cross(P[i], P[i + 1])) / 6.0
            n = np.zeros(3)
            for i in range(len(P)):
                a, b = P[i], P[(i + 1) % len(P)]
                n += np.cross(a, b)
            area = np.linalg.norm(n)
            if area < 1e-12:
                continue
            c = P.mean(0) + o
            h = body_tree.find_nearest(Vector(c))
            if h[0] is not None:
                vote += np.sign(np.dot(n, np.array(h[1]))) * area
        flip_comp[cid] = (vol < 0) if closed else (vote < 0)
    nf, nu = [], []
    for fi, (f, fu) in enumerate(zip(part.faces, part.uvs)):
        if flip_comp[comp[fi]]:
            nf.append(list(f)[::-1])
            nu.append(list(fu)[::-1])
        else:
            nf.append(list(f))
            nu.append(list(fu))
    part.faces, part.uvs = nf, nu
    return sum(1 for v in flip_comp.values() if v)


def to_atlas(part):
    """Point every face of a garment part at its palette cell (trim keeps its strip)."""
    uvs = []
    for f, fu, m in zip(part.faces, part.uvs, part.mat):
        name = part.material_names[m]
        if name == "Trim":
            uvs.append([(TX.TRIM_U0 + (TX.TRIM_U1 - TX.TRIM_U0) * (0.04 + 0.92 * u), v) for u, v in fu])
        elif name in ("Hair", "TrouserTex", "ShoeTex"):
            uvs.append(list(fu))
        else:
            uvs.append([TX.cell_uv(name)] * len(f))
    part.uvs = uvs
    part.mat = [0] * len(part.faces)
    part.material_names = ["Outfit"]
    return part


# ---------------------------------------------------------------- blender objects

def material(name, image_path):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 1.0
    b.inputs["Metallic"].default_value = 0.0
    try:
        b.inputs["Specular IOR Level"].default_value = 0.0
    except KeyError:
        pass
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(image_path)
    tex.interpolation = "Linear"
    nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    return m


def make_object(part, mats, arm):
    ob = mh.make_mesh_loops(part.name, part.co, part.faces, part.uvs, part.mat)
    for n in part.material_names:
        ob.data.materials.append(mats[n])
    mh.assign_weights(ob, part.W, arm_bones(arm))
    return ob


_bones = None


def arm_bones(arm):
    global _bones
    if _bones is None:
        _bones = [b.name for b in arm.data.bones]
    return _bones


def decimate_limbs(ob, part, ratio=0.55):
    """Thin out the flat-coloured skin below the collar (arms, hands); the painted head keeps every face."""
    co = np.asarray(part.co)
    vg = ob.vertex_groups.new(name="_decimate")
    sel = [i for i, p in enumerate(co) if p[2] < 1.40 or abs(p[0]) > 0.16]
    vg.add(sel, 1.0, "REPLACE")
    bpy.context.view_layer.objects.active = ob
    mod = ob.modifiers.new("dec", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.vertex_group = vg.name
    mod.use_symmetry = True
    mod.symmetry_axis = "X"
    before = mh.tri_count(ob)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    ob.vertex_groups.remove(ob.vertex_groups["_decimate"])
    print("body decimated", before, "->", mh.tri_count(ob))


def join(obs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    ob.data.name = name
    return ob


def build(out_glb, anim_module=None):
    t0 = time.time()
    os.makedirs(TEXDIR, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ctx = body.build_body()
    arm = ctx["arm"]
    T = G.tights(ctx)
    shirt, _, buttons = G.build_shirt(ctx, T)
    # the body of the shirt follows the spine only, so a swinging arm cannot lift the hem
    low = np.asarray(shirt.co)[:, 2] < 1.24
    body_only = G.restrict(shirt.W[low], ctx["bones"], {"pelvis", "spine_01", "spine_02", "spine_03"})
    blend = np.clip((1.24 - np.asarray(shirt.co)[low, 2]) / 0.06, 0, 1)[:, None]
    shirt.W[low] = shirt.W[low] * (1 - blend) + body_only * blend
    import collar as CL
    collar = CL.build_collar(ctx, shirt)
    tr = G.build_trousers(ctx, T)
    parts = [shirt, collar, buttons, tr, G.build_belt(ctx, tr), G.build_loops_and_pocket(ctx, tr),
             G.build_trim(ctx, tr), G.build_shoes(ctx), G.build_watch(ctx)]
    h = HT.build_hair(ctx)
    hair = G.Part("Hair", h["co"], h["faces"], h["uvs"], h["mat"], h["W"], ["Hair"])
    print("hair clumps", h["n_clumps"], "tris", sum(len(f) - 2 for f in h["faces"]))
    eyes = eyes_part(ctx)
    btree = geom.bvh(ctx["co"][:mh.BODY_VERTS], [vi for g, vi, _ in ctx["faces"] if g == "body"])
    for p in parts + [hair]:
        nflip = orient(p, btree)
        if nflip:
            print("flipped", nflip, "pieces of", p.name)
    # cull body under shirt, trousers and shoes
    shoes = parts[7]
    keep = cull_body(ctx, [(shirt.co, shirt.faces, 0.05), (tr.co, tr.faces, 0.06), (shoes.co, shoes.faces, 0.05)])
    bodyp = body_part(ctx, keep)
    print("body tris", sum(len(f) - 2 for f in bodyp.faces), "of", mh.tri_count(ctx["body"]))
    bpy.data.objects.remove(ctx["body"], do_unlink=True)
    # textures
    feat, info = face_features(ctx, eyes.co, eyes.faces)
    skin_png = TX.skin_sheet(os.path.join(TEXDIR, "skin.png"), feat, HEAD_YC)
    knee_z = float(ctx["arm"].data.bones["calf_l"].head_local[2])
    outfit_png = TX.outfit_atlas(os.path.join(TEXDIR, "outfit.png"), knee_z=knee_z, shoe_q=G.SHOE_Q)
    mats = {"Skin": material("Skin", skin_png), "Outfit": material("Outfit", outfit_png)}
    for p in parts:
        to_atlas(p)
    hair.material_names = ["Outfit"]
    body_ob = make_object(bodyp, mats, arm)
    decimate_limbs(body_ob, bodyp)
    obs = [body_ob]
    obs += [make_object(p, mats, arm) for p in parts + [hair]]
    eye_ob = make_object(eyes, mats, arm)
    figure = join(obs, "Figure")
    for ob in (figure, eye_ob):
        mh.add_armature_mod(ob, arm)
    tris = mh.tri_count(figure) + mh.tri_count(eye_ob)
    print("total tris", tris, "build", round(time.time() - t0, 1), "s")
    arm.name = "Armature"
    if anim_module is not None:
        anim_module.make_clips(arm)
    export(out_glb)
    print("exported", out_glb, os.path.getsize(out_glb), "bytes", round(time.time() - t0, 1), "s")
    return dict(tris=tris)


def export(path):
    bpy.ops.object.select_all(action="SELECT")
    kw = dict(filepath=path, export_format="GLB", use_selection=False, export_yup=True, export_apply=False,
              export_texcoords=True, export_normals=True, export_materials="EXPORT", export_skins=True,
              export_animations=True, export_draco_mesh_compression_enable=False, export_image_format="AUTO")
    try:
        bpy.ops.export_scene.gltf(**kw, export_animation_mode="ACTIONS", export_force_sampling=True)
    except TypeError:
        bpy.ops.export_scene.gltf(**kw)


if __name__ == "__main__":
    import anim
    out = sys.argv[-1] if sys.argv[-1].endswith(".glb") else os.path.join(ROOT, "toon", "human-guide.glb")
    build(out, anim)
