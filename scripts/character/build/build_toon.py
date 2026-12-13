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


def eye_uv_fit(eyes):
    """A linear map from a point on the front of each eyeball (x, z) to its place on the eye sheet
    (pixels of the eye box), so the painted eye can be fitted to the real lid opening."""
    co = np.asarray(eyes.co)
    x0, y0, x1, y1 = TX.EYE_BOX
    uv = {}
    for f, fu in zip(eyes.faces, eyes.uvs):
        for v, t in zip(f, fu):
            uv.setdefault(v, ((t[0] - x0) / (x1 - x0), (t[1] - y0) / (y1 - y0)))
    idx = np.array(sorted(uv))
    U, P = np.array([uv[i] for i in idx]), co[idx]
    fits = {}
    for s, side in ((1, "l"), (-1, "r")):
        m = np.sign(P[:, 0]) == s
        front = m & (P[:, 1] < np.percentile(P[m, 1], 30))
        A = np.c_[P[front, 0], P[front, 2], np.ones(front.sum())]
        fits[side] = (np.linalg.lstsq(A, U[front, 0], rcond=None)[0], np.linalg.lstsq(A, U[front, 1], rcond=None)[0])
    return fits


def face_features(ctx, eyes_co, eyes_faces, eye_fit):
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
    SH = TX.SKIN_SHADE
    for s, side in ((1, "l"), (-1, "r")):
        up, lo = eye_contour(bt, et, s * ex, E)
        if len(up) < 5:
            print("eye contour failed", side)
            continue
        order = np.argsort(up[:, 0] * s)  # inner -> outer
        up, lo = up[order], lo[order]
        n = len(up)
        top = up[:, 1].max()
        hgt = max(0.006, float((up[:, 1] - lo[:, 1]).max()))
        ix, iz = up[0]
        ox, oz = up[-1]
        # the eye itself is painted on the eyeball, fitted to this opening (see textures.eye_sheet)
        cu, cvv = eye_fit[side]
        to_sheet = lambda P: [(float(cu @ (x, z, 1.0)) * 256.0, float(cvv @ (x, z, 1.0)) * 256.0) for x, z in P]
        feat[f"eye_{side}"] = dict(kind="eye", up=to_sheet(up), lo=to_sheet(lo))
        # a soft socket shadow between the lid and the brow (structure, under the ink)
        sock = [(x, z + 0.0035) for x, z in up[::3]]
        sock += [(ox + s * 0.006, oz + 0.006), (ox + s * 0.004, top + 0.0105), (s * 0.028, top + 0.0125),
                 (ix + s * 0.001, top + 0.0095), (ix - s * 0.002, iz + 0.004)]
        feat[f"socket_{side}"] = dict(kind="poly", pts=project(bt, sock), color=(112, 56, 44), alpha=0.32)
        # one short tick under the cheekbone
        feat[f"cheek_{side}"] = dict(kind="line", pts=project(bt, [(s * 0.055, E - 0.031), (s * 0.050, E - 0.040)]),
                                     w0=1.0, wmid=2.6, w1=0.8, color=(110, 56, 36), alpha=0.7)
        # the upper lid: one heavy ink shape along the opening, thin at the inner corner, thickest
        # past the middle, then kicking up into a sharp outer wing (no lash flicks: a man's eye
        # in this style is a heavy, angled lid line). Every point sits on the lid skin just above the
        # opening: a ray through the opening would miss the eyeball and land deep in the socket.
        # (the lower edge hugs the opening, so no sliver of lid rim shows between this ink and the
        # ink painted on the eyeball)
        lid_lo = [(x, z + 0.0003) for x, z in up]
        lid_hi = []
        for i, (x, z) in enumerate(up):
            f = i / max(1, n - 1)
            th = 0.0018 + 0.0020 * math.sin(math.pi * min(1.0, f * 1.1)) + 0.0026 * f
            lid_hi.append((x, z + th))
        wing = [(ox + s * 0.0020, oz - 0.0002), (ox + s * 0.0065, oz + 0.0016), (ox + s * 0.0120, oz + 0.0060)]
        lid = lid_lo + wing + [(ox + s * 0.0050, lid_hi[-1][1] + 0.0006)] + lid_hi[::-1]
        # the lid's lower edge is carried 1.2 mm further down in texture space (same place round the
        # head, lower on it), so the lid rim that turns into the opening is inked too
        rim_pts = [p - np.array([0.0, 0.0, 0.0012]) for p in project(bt, lid_lo)]
        rest = project(bt, wing + [(ox + s * 0.0050, lid_hi[-1][1] + 0.0006)] + lid_hi[::-1])
        feat[f"lid_{side}"] = dict(kind="poly", pts=rim_pts + rest, color=(12, 6, 8), alpha=1.0)
        # lid crease, a clean line following the lid
        cr = [(x, z + hgt * 0.62 + 0.0012 * math.sin(math.pi * i / max(1, n - 1))) for i, (x, z) in enumerate(up)][n // 5::2]
        feat[f"crease_{side}"] = dict(kind="line", pts=project(bt, cr), w0=1.2, wmid=3.4, w1=2.0, alpha=0.85,
                                      color=(40, 18, 14))
        # a hard tick for the lower lid, under the outer third, meeting the wing
        ll = [(x, z - 0.0007) for x, z in lo[(3 * n) // 5::2]] + [(ox + s * 0.0018, oz - 0.0004)]
        feat[f"lower_{side}"] = dict(kind="line", pts=project(bt, ll), w0=1.0, wmid=5.5, w1=3.0, color=(20, 10, 10))
        # brow: a tapered wedge, low and heavy at the inner end (which dips toward the nose), rising
        # to a hard peak two thirds out and tapering to a point over the outer corner
        b_lo = [(s * 0.0075, top + 0.0036), (s * 0.016, top + 0.0060), (s * 0.030, top + 0.0086),
                (s * 0.042, top + 0.0094), (s * 0.052, top + 0.0068), (s * 0.060, top + 0.0030)]
        b_hi = [(s * 0.061, top + 0.0042), (s * 0.050, top + 0.0120), (s * 0.040, top + 0.0160),
                (s * 0.026, top + 0.0150), (s * 0.014, top + 0.0128), (s * 0.0085, top + 0.0108)]
        feat[f"brow_{side}"] = dict(kind="poly", pts=project(bt, b_lo + b_hi), color=(14, 9, 9), alpha=1.0)
        # a short crease mark between the brows, either side of the centre
        feat[f"glabella_{side}"] = dict(kind="line", pts=project(bt, [(s * 0.0030, top + 0.0040),
                                                                      (s * 0.0024, top + 0.0105)]),
                                        w0=1.0, wmid=2.2, w1=0.8, color=(84, 40, 28), alpha=0.75)
        # nostril tick
        nz = zs + 0.0128
        feat[f"nostril_{side}"] = dict(kind="line", pts=project(bt, [(s * 0.0055, nz - 0.0004), (s * 0.0095, nz + 0.0012),
                                                                     (s * 0.0115, nz + 0.0036)]),
                                       w0=3.5, w1=1.0, color=(58, 28, 22))
        # mouth corner ticks
        # mouth corners: a short tick turning up, for a confident set
        feat[f"corner_{side}"] = dict(kind="line", pts=project(bt, [(s * 0.0215, zs + 0.0026), (s * 0.0242, zs + 0.0046)]),
                                      w0=3.0, w1=1.0, color=(58, 24, 22), alpha=0.9)
        # one clean collarbone tick per side
        feat[f"clav_{side}"] = dict(kind="line", pts=project(bt, [(s * 0.016, 1.450), (s * 0.034, 1.455),
                                                                  (s * 0.050, 1.459)]),
                                    w0=0.8, wmid=2.6, w1=0.8, alpha=0.55, color=(96, 52, 32))
    # the hairline as ink, not a geometry edge: a dark band just under the hair shell's edge with a
    # broken, toothed lower side, from temple to temple
    import hair as HR
    hl = HR.landmarks(ctx)
    yc = hl["yc"]
    top_e, bot_e = [], []
    phis = np.linspace(-1.30, 1.30, 53)
    for i, ph in enumerate(phis):
        d = np.array([math.sin(ph), -math.cos(ph), 0.0])
        zh = float(HR.hairline_z(hl, np.array([d[0]]), np.array([yc + d[1]]))[0])
        tooth = (0.0042 if i % 4 == 1 else 0.0016 if i % 4 == 3 else 0.0026) * (1.0 - 0.4 * abs(ph) / 1.3)
        for zz, out in ((zh + 0.009, top_e), (zh - tooth, bot_e)):
            o = np.array([0.0, yc, zz]) + d * 0.3
            hit = bt.ray_cast(Vector(o), Vector(-d), 0.4)
            if hit[0] is not None:
                out.append(np.array(hit[0]))
    if len(top_e) > 10 and len(bot_e) > 10:
        feat["hairline"] = dict(kind="poly", pts=top_e + bot_e[::-1], color=(22, 18, 24), alpha=1.0)
    # nose: the shadow plane down the far side of the bridge, a crisp line along it, and a hard
    # triangle under the tip
    feat["nose_plane"] = dict(kind="poly", color=SH, alpha=0.85, pts=project(bt, [
        (0.0050, E - 0.014), (0.0080, E - 0.024), (0.0108, E - 0.035), (0.0125, zs + 0.019), (0.0060, zs + 0.0165),
        (0.0052, E - 0.031), (0.0040, E - 0.020)]))
    feat["nose_under"] = dict(kind="poly", color=(128, 70, 46), alpha=0.95, pts=project(bt, [
        (-0.0075, zs + 0.0150), (0.0095, zs + 0.0155), (0.0030, zs + 0.0108)]))
    # one crisp stroke down the lower half of the nose only (from the brow it read as a scar)
    feat["nose"] = dict(kind="line", pts=project(bt, [(0.0070, E - 0.024), (0.0086, E - 0.032),
                                                      (0.0108, zs + 0.0175)]),
                        w0=0.8, wmid=2.8, w1=2.5, color=(54, 26, 20), alpha=0.95)
    # mouth: one firm upper lip line with a faint confident lift at the corners, and a short dark
    # shadow under the lower lip
    feat["mouth"] = dict(kind="line", pts=project(bt, [(-0.0225, zs + 0.0030), (-0.013, zs + 0.0012),
                                                       (0.0, zs + 0.0006), (0.013, zs + 0.0012),
                                                       (0.0225, zs + 0.0030)]),
                         w0=2.2, wmid=5.5, w1=2.2, color=(52, 20, 20))
    feat["lip_shadow"] = dict(kind="poly", color=(112, 56, 40), alpha=1.0, pts=project(bt, [
        (-0.0105, zs - 0.0078), (-0.004, zs - 0.0066), (0.004, zs - 0.0066), (0.0105, zs - 0.0078),
        (0.004, zs - 0.0118), (-0.004, zs - 0.0118)]))
    # jaw: a hard shadow just under the jawline, on the neck
    feat["jaw"] = dict(kind="poly", color=SH, alpha=0.8, pts=project(bt, [
        (-0.050, zs - 0.020), (-0.030, zs - 0.040), (0.0, zs - 0.047), (0.030, zs - 0.040), (0.050, zs - 0.020),
        (0.046, zs - 0.042), (0.020, zs - 0.060), (0.0, zs - 0.064), (-0.020, zs - 0.060), (-0.046, zs - 0.042)]))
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
        hidden |= (dom == f"upperarm_{side}") & (t < G.SLEEVE_T - 0.012)   # skin under the snug sleeve would poke through it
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


def mesh_arrays(ob):
    me = ob.data
    co = np.empty(len(me.vertices) * 3, dtype=np.float64)
    me.vertices.foreach_get("co", co)
    nr = np.empty(len(me.vertices) * 3, dtype=np.float64)
    me.vertices.foreach_get("normal", nr)
    faces = [list(p.vertices) for p in me.polygons]
    return co.reshape(-1, 3), nr.reshape(-1, 3), faces


def hemisphere(n=24, seed=4):
    """Cosine weighted directions about +Z (a fixed, even spread)."""
    out = []
    ga = math.pi * (3 - math.sqrt(5))
    for i in range(n):
        r = math.sqrt((i + 0.5) / n)
        a = ga * i + seed
        out.append((r * math.cos(a), r * math.sin(a), math.sqrt(max(0.0, 1 - r * r))))
    return np.array(out)


def bake_ao(obs, face_ob, face_mask, hair_ob, reach=0.10, hair_ao=None):
    """Per vertex hemisphere occlusion against the whole figure, written as a colour attribute that
    the site reads as a hard shadow mask. The face only takes the hair's shadow (its own folds are
    drawn in the paint), so it stays one clean shape. The hair can bring its own mask (hair_ao)."""
    data = {ob.name: mesh_arrays(ob) for ob in obs}
    allco, allf, base = [], [], 0
    for ob in obs:
        co, _, f = data[ob.name]
        allco.append(co)
        allf += [[v + base for v in p] for p in f]
        base += len(co)
    tree = geom.bvh(np.vstack(allco), allf)
    hco, _, hf = data[hair_ob.name]
    htree = geom.bvh(hco, hf)
    dirs = hemisphere()
    for ob in obs:
        co, nr, f = data[ob.name]
        if ob is hair_ob and hair_ao is not None and len(hair_ao) == len(co):
            set_ao(ob, np.asarray(hair_ao, dtype=np.float32))
            continue
        ao = np.ones(len(co))
        for i, (p, nn) in enumerate(zip(co, nr)):
            ln = np.linalg.norm(nn)
            if ln < 1e-6:
                continue
            nn = nn / ln
            tx = np.cross(nn, (0, 0, 1.0) if abs(nn[2]) < 0.9 else (1.0, 0, 0))
            tx /= np.linalg.norm(tx)
            ty = np.cross(nn, tx)
            o = Vector(p + nn * 0.003)
            t = htree if (ob is face_ob and face_mask[i]) else tree
            hits = 0
            for d in dirs:
                dv = tx * d[0] + ty * d[1] + nn * d[2]
                if t.ray_cast(o, Vector(dv), reach)[0] is not None:
                    hits += 1
            ao[i] = 1.0 - hits / len(dirs)
        adj = geom.adjacency(len(co), f)
        for _ in range(2):
            ao = np.array([0.5 * ao[k] + 0.5 * ao[a].mean() if len(a) else ao[k] for k, a in enumerate(adj)])
        if ob.name == "Shoes":
            # the flared hem stands over the shoes and would drop a hard shadow over the whole toe
            # box (it read as a dark mouth at site scale): only deep occlusion stays on them
            ao = np.clip(ao + 0.28, 0, 1)
        set_ao(ob, ao)


def set_ao(ob, ao):
    attr = ob.data.color_attributes.new("AO", "BYTE_COLOR", "POINT")
    rgba = np.ones((len(ao), 4), dtype=np.float32)
    rgba[:, 0] = rgba[:, 1] = rgba[:, 2] = ao
    attr.data.foreach_set("color", rgba.ravel())
    ob.data.color_attributes.active_color = attr
    print("ao", ob.name, "shadowed share", round(float((ao < 0.55).mean()), 3))


def face_normals(ob, lm_yc, eye_z):
    """Give the face clean anime shading: its normals come from a heavily smoothed copy pulled
    toward an ellipsoid round the head, so the cel shadow falls as one simple shape; the angular
    structure (cheekbone, jaw, side of the nose) is painted instead."""
    co, nr, f = mesh_arrays(ob)
    vg = ob.vertex_groups.get("head")
    w = np.zeros(len(co))
    if vg is not None:
        for v in ob.data.vertices:
            for g in v.groups:
                if g.group == vg.index:
                    w[v.index] = g.weight
    x, y, z = co[:, 0], co[:, 1], co[:, 2]
    region = (geom.smoothstep(0.35, 0.8, w) * geom.smoothstep(eye_z - 0.105, eye_z - 0.075, z)
              * geom.smoothstep(0.078, 0.058, np.abs(x)) * geom.smoothstep(lm_yc + 0.02, lm_yc - 0.03, y)
              * geom.smoothstep(eye_z + 0.075, eye_z + 0.05, z))
    sel = region > 0
    adj = geom.adjacency(len(co), f)
    sm = nr.copy()
    for _ in range(24):
        avg = np.array([sm[a].mean(0) if len(a) else sm[k] for k, a in enumerate(adj)])
        sm = np.where(sel[:, None], avg, sm)
        sm /= np.maximum(np.linalg.norm(sm, axis=1, keepdims=True), 1e-9)
    c = np.array([0.0, lm_yc - 0.005, eye_z - 0.025])
    rad = np.array([0.072, 0.095, 0.11])
    el = (co - c) / rad ** 2
    el /= np.maximum(np.linalg.norm(el, axis=1, keepdims=True), 1e-9)
    tgt = sm * 0.4 + el * 0.6
    tgt /= np.linalg.norm(tgt, axis=1, keepdims=True)
    out = nr * (1 - region[:, None]) + tgt * region[:, None]
    out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)
    ob.data.normals_split_custom_set_from_vertices([tuple(v) for v in out])
    print("face normals set on", int(sel.sum()), "verts")


def smooth_normals(ob, iters):
    """Cleaner cel shapes on cloth: shade with normals averaged over the neighbourhood, so the
    shadow follows the garment's big forms rather than every bump of the body under it."""
    co, nr, f = mesh_arrays(ob)
    adj = geom.adjacency(len(co), f)
    sm = nr.copy()
    for _ in range(iters):
        sm = np.array([0.5 * sm[k] + 0.5 * sm[a].mean(0) if len(a) else sm[k] for k, a in enumerate(adj)])
        sm /= np.maximum(np.linalg.norm(sm, axis=1, keepdims=True), 1e-9)
    ob.data.normals_split_custom_set_from_vertices([tuple(v) for v in sm])


def shoe_normals(ob, top=0.050):
    """The sneaker uppers shade as one soft white shape: their normals are smoothed and tipped up,
    so the cel split never lands on the toe box as a flat front face (the outline and the panel
    lines carry the form); the soles keep their own normals."""
    co, nr, f = mesh_arrays(ob)
    adj = geom.adjacency(len(co), f)
    sm = nr.copy()
    for _ in range(4):
        sm = np.array([0.5 * sm[k] + 0.5 * sm[a].mean(0) if len(a) else sm[k] for k, a in enumerate(adj)])
        sm /= np.maximum(np.linalg.norm(sm, axis=1, keepdims=True), 1e-9)
    w = geom.smoothstep(top - 0.006, top + 0.008, co[:, 2])[:, None]
    up = sm * 0.45 + np.array([0.0, 0.0, 1.0]) * 0.55
    up /= np.linalg.norm(up, axis=1, keepdims=True)
    out = nr * (1 - w) + up * w
    out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)
    ob.data.normals_split_custom_set_from_vertices([tuple(v) for v in out])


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
    feat, info = face_features(ctx, eyes.co, eyes.faces, eye_uv_fit(eyes))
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
    lm = h["landmarks"]
    bco, _, _ = mesh_arrays(body_ob)
    fmask = (bco[:, 2] > lm["eye_z"] - 0.10) & (bco[:, 1] < lm["yc"] + 0.02) & (np.abs(bco[:, 0]) < 0.08)
    bake_ao(obs, body_ob, fmask, obs[-1], hair_ao=h.get("ao"))
    face_normals(body_ob, lm["yc"], lm["eye_z"])
    for ob in obs:
        if ob.name in ("Shirt", "Trousers"):
            smooth_normals(ob, 14 if ob.name == "Shirt" else 8)
        elif ob.name == "Shoes":
            shoe_normals(ob)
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
              export_animations=True, export_draco_mesh_compression_enable=False, export_image_format="AUTO",
              export_vertex_color="ACTIVE")
    try:
        bpy.ops.export_scene.gltf(**kw, export_animation_mode="ACTIONS", export_force_sampling=True)
    except TypeError:
        bpy.ops.export_scene.gltf(**kw)


if __name__ == "__main__":
    import anim
    out = sys.argv[-1] if sys.argv[-1].endswith(".glb") else os.path.join(ROOT, "toon", "human-guide.glb")
    build(out, anim)
