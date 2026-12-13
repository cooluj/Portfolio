"""Garments built over the shaped body.

The shirt and trousers start from the base mesh's CC0 'helper-tights' body
suit (already fitted to the body by the targets and fully weighted), cut to
the garment's outline, offset, draped and smoothed. The collar, buttons,
belt, trim, pocket, belt loops, sneakers and watch are modelled here in code
around that geometry. Every part returns a Part: arrays plus bone weights.
"""
import math

import numpy as np
from mathutils import Vector

import geom
import mh
from geom import smoothstep

HEM_Z = 1.034        # shirt hem, hanging just over the belt's upper edge
WAIST_TOP = 1.060    # trousers waistband top (under the shirt)
BELT_TOP, BELT_BOT = 1.046, 1.012
NECK_CUT = 1.550
V_Z = 1.405          # bottom of the open collar's V
SLEEVE_T = 0.74      # sleeve ends this far down the upper arm bone


class Part:
    def __init__(self, name, co, faces, uvs, mat, W, material_names):
        self.name, self.co, self.faces, self.uvs, self.mat, self.W = name, co, faces, uvs, mat, W
        self.material_names = material_names


# ---------------------------------------------------------------- helpers

def bone(ctx, name):
    b = ctx["arm"].data.bones[name]
    return np.array(b.head_local), np.array(b.tail_local)


def bone_t(ctx, name, pts):
    h, t = bone(ctx, name)
    d = t - h
    return ((pts - h) @ d) / (d @ d)


def restrict(W, bones, allowed):
    W = W.copy()
    mask = np.array([b in allowed for b in bones])
    W[:, ~mask] = 0
    s = W.sum(1, keepdims=True)
    s[s == 0] = 1
    return W / s


def components(faces, nv):
    parent = list(range(nv))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    for f in faces:
        for v in f[1:]:
            ra, rb = find(f[0]), find(v)
            if ra != rb:
                parent[ra] = rb
    return np.array([find(f[0]) for f in faces])


def drop_small(co, faces, uvs, orig, min_faces=40):
    comp = components(faces, len(co))
    ids, counts = np.unique(comp, return_counts=True)
    good = set(ids[counts >= min_faces])
    mask = [c in good for c in comp]
    c2, f2, u2, o2 = geom.submesh(co, faces, mask, uvs)
    return c2, f2, u2, orig[o2]


def tights(ctx):
    faces = [(vi, ti) for g, vi, ti in ctx["faces"] if g == "helper-tights"]
    used = sorted({v for vi, _ in faces for v in vi})
    remap = {v: i for i, v in enumerate(used)}
    uvs = ctx["uvs"]
    T = dict(
        co=ctx["co"][used].copy(),
        faces=[[remap[v] for v in vi] for vi, _ in faces],
        uvs=[[tuple(uvs[t]) for t in ti] for _, ti in faces],
        orig=np.array(used),
    )
    T["W"] = ctx["W_all"][used]
    T["dom"] = np.array(ctx["bones"])[T["W"].argmax(1)]
    return T


def rim(co, faces, uvs, mat, loop, normals, depth, mat_index=0, down=None):
    """Thickness strip around a boundary loop, turned inward by depth."""
    co = list(co)
    new = []
    for v in loop:
        p = co[v] - normals[v] * depth
        if down is not None:
            p = p + down
        co.append(p)
        new.append(len(co) - 1)
    n = len(loop)
    for i in range(n):
        a, b = loop[i], loop[(i + 1) % n]
        na, nb = new[i], new[(i + 1) % n]
        faces.append([a, b, nb, na])
        uvs.append([(0.0, 0.0), (0.02, 0.0), (0.02, 0.01), (0.0, 0.01)])
        mat.append(mat_index)
    return np.array(co), new


def smooth_loops(c, f, iters=6, lam=0.5):
    """Relax each boundary loop along itself (removes the stair steps of a face cut)."""
    c = c.copy()
    for L in geom.boundary_loops(f):
        L = np.array(L)
        for _ in range(iters):
            p = c[L]
            avg = 0.5 * (np.roll(p, 1, 0) + np.roll(p, -1, 0))
            c[L] = p + lam * (avg - p)
    return c


def smooth_rows(rows, iters=3):
    out = []
    for r in rows:
        p = np.array(r)
        for _ in range(iters):
            p = p + 0.5 * (0.5 * (np.roll(p, 1, 0) + np.roll(p, -1, 0)) - p)
        out.append(list(p))
    return out


def surface_sampler(co, faces):
    tree = geom.bvh(co, faces)

    def cast(origin, direction, maxd=2.0):
        hit = tree.ray_cast(Vector(origin), Vector(direction), maxd)
        if hit[0] is None:
            return None, None
        return np.array(hit[0]), np.array(hit[1])

    def nearest(p):
        hit = tree.find_nearest(Vector(p))
        return np.array(hit[0]), np.array(hit[1])
    return cast, nearest


# ---------------------------------------------------------------- shirt

def build_shirt(ctx, T):
    co, dom, z = T["co"], T["dom"], T["co"][:, 2]
    x, y = co[:, 0], co[:, 1]
    lower = np.isin(dom, [b for b in ctx["bones"] if b.startswith(("lowerarm", "hand", "thumb", "index",
                                                                      "middle", "ring", "pinky"))])
    leg = np.isin(dom, [b for b in ctx["bones"] if b.startswith(("thigh", "calf", "foot", "ball"))])
    head = (dom == "head") | ((dom == "neck_01") & (z > NECK_CUT - 0.022))
    tL = bone_t(ctx, "upperarm_l", co)
    tR = bone_t(ctx, "upperarm_r", co)
    t_arm = np.where(x > 0, tL, tR)
    t_arm[(np.abs(x) < 0.12) | (z < 1.22)] = -1   # the sleeve cut never reaches the waist
    keep = ~lower & ~head & (z >= 0.95) & (z <= NECK_CUT)
    keep &= ~(t_arm > SLEEVE_T)
    vee = (y < -0.02) & (z > V_Z) & (np.abs(x) < 0.62 * (z - V_Z) + 0.004)
    keep &= ~vee
    fmask = [all(keep[v] for v in f) and z[f].max() > HEM_Z + 0.012 for f in T["faces"]]
    c, f, u, o = geom.submesh(co, T["faces"], fmask, T["uvs"])
    c, f, u, o = drop_small(c, f, u, o, 40)
    c[:, 2] = np.maximum(c[:, 2], HEM_Z)
    orig = T["orig"][o]
    W = T["W"][o]
    t = t_arm[o]
    zc = c[:, 2]

    n = geom.vertex_normals(c, f)
    arm = t > 0.0
    d = np.full(len(c), 0.011)
    # a trim camp sleeve that follows the arm: a small, even stand-off, a touch of ease on the
    # underside near the hem, and a turned cuff (the last centimetre stands 3 mm proud, so the ink
    # steps cleanly at its top edge)
    tt = np.clip(t / SLEEVE_T, 0, 1)
    under = np.clip(-n[:, 2], 0, 1)
    cuff = smoothstep(SLEEVE_T - 0.045, SLEEVE_T - 0.035, t)
    # (slimmer than before over the upper arm, so it hugs it; a little more room toward the hem so
    # the arm never pushes through the cuff when it bends)
    d[arm] = (0.0056 + 0.0030 * smoothstep(0.55, 1.0, tt) + 0.0016 * under * smoothstep(0.6, 1.0, tt)
              + 0.0028 * cuff)[arm]
    c = c + n * d[:, None]

    # drape: below the chest the shirt hangs nearly straight (boxy camp shirt)
    torso = (t <= 0.0) & (np.abs(c[:, 0]) < 0.2)
    band = torso & (zc > 1.30) & (zc < 1.37)
    yc = 0.5 * (c[torso, 1].min() + c[torso, 1].max())
    ang = np.arctan2(c[:, 1] - yc, c[:, 0])
    rad = np.hypot(c[:, 0], c[:, 1] - yc)
    bins = 48
    bi = ((ang + math.pi) / (2 * math.pi) * bins).astype(int) % bins
    rchest = np.zeros(bins)
    for b in range(bins):
        m = band & (bi == b)
        rchest[b] = rad[m].max() if m.any() else 0
    # fill empty bins
    for b in range(bins):
        if rchest[b] == 0:
            nb = [rchest[(b + k) % bins] for k in (-2, -1, 1, 2) if rchest[(b + k) % bins] > 0]
            rchest[b] = max(nb) if nb else 0
    k = smoothstep(1.34, 1.18, zc) * 0.88
    rh = rchest[bi] * 0.975
    target = np.where(torso & (rh > rad), rad + k * (rh - rad), rad)
    target += np.where(torso, 0.014 * smoothstep(1.13, HEM_Z, zc), 0)  # hem eases out
    c[:, 0] = np.where(torso, np.cos(ang) * target, c[:, 0])
    c[:, 1] = np.where(torso, yc + np.sin(ang) * target, c[:, 1])

    pin = geom.boundary_verts(len(c), f)
    c = geom.taubin(c, f, 8, pin=pin)
    # cloth relief: soft wrinkles, stronger on the lower torso and sleeves
    n = geom.vertex_normals(c, f)
    amp = 0.0 * c[:, 2]
    rel = np.array([geom.fbm(p, 9.0, 2) for p in c])
    c = c + n * (rel * amp)[:, None]
    # level the hem, then smooth every opening's edge along itself
    hem = pin & (c[:, 2] < HEM_Z + 0.03) & (np.abs(c[:, 0]) < 0.25)
    c[hem, 2] = HEM_Z
    c = smooth_loops(c, f, 6)
    # sleeve hems: put every edge vertex on one plane square to the upper arm, and pull back any
    # cloth that reaches past it, so the hem is one clean line instead of a sawtooth face cut
    for L in geom.boundary_loops(f):
        L = np.array(L)
        if np.abs(c[L, 0]).mean() < 0.2:
            continue
        side = "l" if c[L, 0].mean() > 0 else "r"
        bh, btl = bone(ctx, f"upperarm_{side}")
        ax = btl - bh
        ln = np.linalg.norm(ax)
        ax /= ln
        tv = ((c - bh) @ ax) / ln
        on_side = arm & (np.sign(c[:, 0]) == np.sign(c[L, 0].mean()))   # sleeve cloth only
        t_hem = float(np.median(tv[L]))
        c[L] += ax[None, :] * ((t_hem - tv[L]) * ln)[:, None]
        over = on_side & (tv > t_hem - 0.012)
        over[L] = False
        c[over] += ax[None, :] * ((t_hem - 0.012 - tv[over]) * ln)[:, None]

    mat = [0] * len(f)
    f, u = list(f), list(u)
    n = geom.vertex_normals(c, f)
    loops = geom.boundary_loops(f)
    neck_loop = max(loops, key=lambda L: c[L, 2].mean())
    for L in loops:
        if L is neck_loop:
            continue
        # the sleeve hems turn in far enough to meet the arm, so the cuff reads as one clean edge
        sleeve = np.abs(c[L, 0]).mean() > 0.2
        c, new = rim(c, f, u, mat, L, n, 0.011 if sleeve else 0.007)
        W = np.vstack([W, W[L]])
        orig = np.concatenate([orig, orig[L]])
    shirt = Part("Shirt", c, f, u, mat, W, ["Shirt"])
    collar = build_collar(ctx, c, f, neck_loop, W)
    buttons = build_buttons(ctx, c, f, W)
    return shirt, collar, buttons


def build_collar(ctx, c, f, loop, W):
    cast, nearest = surface_sampler(c, f)
    n_all = geom.vertex_normals(c, f)
    L = list(loop)
    # start the loop at the V bottom (lowest point) so the lapels are symmetric
    s0 = int(np.argmin(c[L, 2]))
    L = L[s0:] + L[:s0]
    P = c[L]
    N = n_all[L]
    m = len(L)
    cen = P.mean(0)
    rows = [[], [], [], []]
    for i in range(m):
        p, nn = P[i], N[i]
        tg = P[(i + 1) % m] - P[(i - 1) % m]
        tg /= np.linalg.norm(tg)
        a = np.cross(nn, tg)
        away = p - cen
        away[2] = -0.04  # away from the opening, and down
        if a @ away < 0:
            a = -a
        a /= np.linalg.norm(a)
        back = smoothstep(-0.03, 0.06, p[1])          # 1 at the back of the neck
        lowv = smoothstep(V_Z + 0.06, V_Z, p[2]) * (p[1] < 0)
        w = 0.050 * (1 - back) + 0.034 * back
        w *= 1 - 0.85 * lowv
        stand = 0.011 * back + 0.004
        r0 = p + nn * 0.0015
        r1 = p + nn * 0.010 + np.array([0, 0, stand]) - a * 0.004
        q2, n2 = nearest(p + a * w * 0.5)
        q3, n3 = nearest(p + a * w)
        r2 = q2 + n2 * 0.011
        r3 = q3 + n3 * 0.004
        for r, pt in zip(rows, (r0, r1, r2, r3)):
            r.append(pt)
    rows = smooth_rows(rows, 4)
    mb = geom.MeshBuilder()
    idx = [[mb.v(p) for p in r] for r in rows]
    for j in range(3):
        for i in range(m):
            a, b = idx[j][i], idx[j][(i + 1) % m]
            cc, d = idx[j + 1][(i + 1) % m], idx[j + 1][i]
            mb.f([a, b, cc, d], [(0, 0), (0.02, 0), (0.02, 0.02), (0, 0.02)])
    co, faces, uvs, mat = mb.arrays()
    Wc = mh.transfer_weights(co, c, W, k=3)
    return Part("Collar", co, faces, uvs, mat, Wc, ["Shirt"])


def build_buttons(ctx, c, f, W):
    cast, nearest = surface_sampler(c, f)
    mb = geom.MeshBuilder()
    zs = np.linspace(V_Z - 0.03, HEM_Z + 0.06, 6)
    seg = 8
    for zb in zs:
        hit, nn = cast((0.0, -1.0, zb), (0, 1, 0))
        if hit is None:
            continue
        nn = nn / np.linalg.norm(nn)
        u = np.cross(nn, [0, 0, 1.0])
        u /= np.linalg.norm(u)
        v = np.cross(nn, u)
        r, h = 0.0058, 0.0028
        base = hit + nn * 0.0012
        top = hit + nn * (0.0012 + h)
        ring_b = [mb.v(base + r * (math.cos(2 * math.pi * k / seg) * u + math.sin(2 * math.pi * k / seg) * v)) for k in range(seg)]
        ring_t = [mb.v(top + 0.85 * r * (math.cos(2 * math.pi * k / seg) * u + math.sin(2 * math.pi * k / seg) * v)) for k in range(seg)]
        ctr = mb.v(top + nn * 0.0006)
        for k in range(seg):
            a, b = k, (k + 1) % seg
            mb.f([ring_b[a], ring_b[b], ring_t[b], ring_t[a]])
            mb.f([ring_t[a], ring_t[b], ctr])
    co, faces, uvs, mat = mb.arrays()
    Wb = mh.transfer_weights(co, c, W, k=2)
    return Part("Buttons", co, faces, uvs, mat, Wb, ["Button"])


# ---------------------------------------------------------------- trousers

def leg_axis(ctx, side, zq):
    """Point on the leg's bone axis at height zq (hip-knee-ankle polyline)."""
    H, K = bone(ctx, f"thigh_{side}")
    _, A = bone(ctx, f"calf_{side}")
    out = np.zeros((len(zq), 3))
    for i, zz in enumerate(zq):
        if zz >= K[2]:
            s = (zz - K[2]) / (H[2] - K[2])
            out[i] = K + (H - K) * s
        else:
            s = (zz - A[2]) / (K[2] - A[2])
            out[i] = A + (K - A) * s
    return out


TROUSER_BONES = {"pelvis", "spine_01", "thigh_l", "thigh_r", "calf_l", "calf_r", "Root"}


def flare_profile(ctx, zz):
    _, K = bone(ctx, "thigh_l")
    return 0.060 * smoothstep(K[2] + 0.06, 0.10, zz) ** 1.25


def build_trousers(ctx, T):
    co, dom, z = T["co"], T["dom"], T["co"][:, 2]
    ok = np.isin(dom, ["pelvis", "spine_01", "thigh_l", "thigh_r", "calf_l", "calf_r"])
    keep = ok & (z <= WAIST_TOP) & (z >= 0.125)
    fmask = [all(keep[v] for v in f) for f in T["faces"]]
    c, f, u, o = geom.submesh(co, T["faces"], fmask, T["uvs"])
    c, f, u, o = drop_small(c, f, u, o, 40)
    W = restrict(T["W"][o], ctx["bones"], TROUSER_BONES)
    zc = c[:, 2]
    _, K = bone(ctx, "thigh_l")

    n = geom.vertex_normals(c, f)
    d = 0.009 + 0.013 * smoothstep(0.98, K[2], zc)
    c = c + n * d[:, None]
    # flare below the knee: radial growth about each leg's axis
    side = np.where(c[:, 0] > 0, "l", "r")
    ax = np.zeros_like(c)
    for s in ("l", "r"):
        m = side == s
        ax[m] = leg_axis(ctx, s, c[m, 2])
    rv = c - ax
    rv[:, 2] = 0
    rr = np.linalg.norm(rv, axis=1, keepdims=True)
    rh = rv / np.maximum(rr, 1e-6)
    leg = zc < 0.80
    fl = flare_profile(ctx, zc) * leg
    c = c + rh * fl[:, None]
    pin = geom.boundary_verts(len(c), f)
    c = geom.taubin(c, f, 40, pin=pin)

    # extend each leg below the ankle into the flared hem
    f, u = list(f), list(u)
    loops = geom.boundary_loops(f)
    bottom = [L for L in loops if c[L, 2].mean() < 0.4]
    top = [L for L in loops if c[L, 2].mean() >= 0.4]
    c = list(c)
    W = list(W)
    hem_loops = []
    nring = 4
    for L in bottom:
        P = np.array([c[v] for v in L])
        s = "l" if P[:, 0].mean() > 0 else "r"
        axb = leg_axis(ctx, s, P[:, 2])
        rv = P - axb
        rv[:, 2] = 0
        r0 = np.linalg.norm(rv, axis=1)
        rh = rv / r0[:, None]
        front = smoothstep(-0.3, 1.0, -rh[:, 1])
        # the hem rides higher at the front, over the instep, so the sneaker's toe box shows
        zhem = 0.030 + 0.088 * front + 0.006 * smoothstep(0.2, 1.0, np.abs(rh[:, 0]))
        prev = list(L)
        for j in range(1, nring + 1):
            tj = j / nring
            zj = P[:, 2] + (zhem - P[:, 2]) * tj
            axj = leg_axis(ctx, s, zj)
            rj = r0 + 0.11 * (P[:, 2] - zj) + 0.014 * front * tj   # and stands clear of the toe box
            ring = []
            for i in range(len(L)):
                p = axj[i] + rh[i] * rj[i]
                p[2] = zj[i]
                c.append(p)
                W.append(W[L[i]])
                ring.append(len(c) - 1)
            for i in range(len(L)):
                a, b = prev[i], prev[(i + 1) % len(L)]
                f.append([a, b, ring[(i + 1) % len(L)], ring[i]])
                u.append([(0.1, 0.1), (0.11, 0.1), (0.11, 0.09), (0.1, 0.09)])
            prev = ring
        hem_loops.append(prev)
    c = np.array(c)
    W = np.array(W)
    mat = [0] * len(f)
    n = geom.vertex_normals(c, f)
    for L in hem_loops + top:
        before = len(c)
        c, new = rim(c, f, u, mat, L, n, 0.007)
        W = np.vstack([W, W[L]])
    u = trouser_uvs(ctx, c, f)
    return Part("Trousers", c, f, u, mat, W, ["TrouserTex"])


def trouser_uvs(ctx, c, f):
    """Per face uvs into the trousers region of the atlas: each leg unwrapped round its own axis
    (seam on the inner side, where nothing is drawn), the hips round the body."""
    import textures as TX
    out = []
    for fv in f:
        P = c[fv]
        cen = P.mean(0)
        if cen[2] < TX.TR_LEG_Z[1] and abs(cen[0]) > 0.004:
            s = "l" if cen[0] > 0 else "r"
            sg = 1.0 if s == "l" else -1.0
            ax = leg_axis(ctx, s, P[:, 2])
            al = []
            for p, a in zip(P, ax):
                th = math.atan2(sg * (p[0] - a[0]), -(p[1] - a[1]))
                al.append((th + math.pi / 2) % (2 * math.pi))
            if max(al) - min(al) > math.pi:
                al = [x + 2 * math.pi if x < math.pi else x for x in al]
            al = [min(x, 2 * math.pi) for x in al]
            out.append([TX.tr_leg_uv(x, p[2], s) for x, p in zip(al, P)])
        else:
            th = [math.atan2(p[0], -p[1]) for p in P]
            if max(th) - min(th) > math.pi:
                th = [x + 2 * math.pi if x < 0 else x for x in th]
                th = [x - 2 * math.pi if x > math.pi else x for x in th] if max(th) > 1.5 * math.pi else th
            out.append([TX.tr_hip_uv(max(-math.pi, min(math.pi, x)), p[2]) for x, p in zip(th, P)])
    return out


def build_belt(ctx, tr):
    cast, nearest = surface_sampler(tr.co, tr.faces)
    seg = 56
    zs = [BELT_TOP, (BELT_TOP + BELT_BOT) / 2, BELT_BOT]
    yc = 0.0
    rows = []
    for zz in zs:
        row = []
        for k in range(seg):
            a = 2 * math.pi * k / seg - math.pi / 2  # start at the front centre
            dirv = np.array([math.cos(a), math.sin(a), 0.0])
            hit, nn = cast(np.array([0, yc, zz]) + dirv * 0.6, -dirv)
            if hit is None:
                hit, nn = nearest(np.array([0, yc, zz]) + dirv * 0.15)
            row.append(hit + dirv * 0.0045)
        rows.append(row)
    mb = geom.MeshBuilder()
    idx = [[mb.v(p) for p in r] for r in rows]
    # inner edges for thickness
    inner_top = [mb.v(rows[0][k] - (rows[0][k] - np.array([0, yc, rows[0][k][2]])) / np.linalg.norm(rows[0][k][:2] - [0, yc]) * 0.004) for k in range(seg)]
    inner_bot = [mb.v(rows[2][k] - (rows[2][k] - np.array([0, yc, rows[2][k][2]])) / np.linalg.norm(rows[2][k][:2] - [0, yc]) * 0.004) for k in range(seg)]
    for k in range(seg):
        k2 = (k + 1) % seg
        for j in range(2):
            mb.f([idx[j][k], idx[j + 1][k], idx[j + 1][k2], idx[j][k2]], [(k / seg, 0.5 * j), (k / seg, 0.5 * j + 0.5), (k2 / seg, 0.5 * j + 0.5), (k2 / seg, 0.5 * j)])
        mb.f([inner_top[k], idx[0][k], idx[0][k2], inner_top[k2]])
        mb.f([idx[2][k], inner_bot[k], inner_bot[k2], idx[2][k2]])
    # buckle: a brass frame at the front centre
    front = rows[1][0]
    nn = np.array([0, -1.0, 0])
    bw, bh, th, bar = 0.046, 0.040, 0.005, 0.007
    cx = front + nn * 0.003 + np.array([-0.006, 0, 0])
    def box(cen, sx, sz, sy):
        vs = []
        for dx in (-sx / 2, sx / 2):
            for dz in (-sz / 2, sz / 2):
                for dy in (0, sy):
                    vs.append(mb.v(cen + np.array([dx, -dy, dz])))
        # index layout: [x][z][y]
        def q(a, b, c_, d):
            mb.f([vs[a], vs[b], vs[c_], vs[d]], mat=1)
        q(0, 2, 6, 4); q(1, 5, 7, 3); q(0, 4, 5, 1); q(2, 3, 7, 6); q(0, 1, 3, 2); q(4, 6, 7, 5)
    box(cx + np.array([0, 0, bh / 2 - bar / 2]), bw, bar, th)
    box(cx + np.array([0, 0, -bh / 2 + bar / 2]), bw, bar, th)
    box(cx + np.array([-bw / 2 + bar / 2, 0, 0]), bar, bh, th)
    box(cx + np.array([bw / 2 - bar / 2, 0, 0]), bar, bh, th)
    box(cx + np.array([0.004, 0, 0]), 0.0035, bh - bar, th * 0.8)  # prong bar
    co, faces, uvs, mat = mb.arrays()
    Wb = mh.transfer_weights(co, tr.co, tr.W, k=4)
    Wb = restrict(Wb, ctx["bones"], {"pelvis", "spine_01"})
    return Part("Belt", co, faces, uvs, mat, Wb, ["Belt", "Brass"])


def build_loops_and_pocket(ctx, tr):
    """Magenta belt loops and the diagonal zip pocket on the right thigh."""
    cast, nearest = surface_sampler(tr.co, tr.faces)
    mb = geom.MeshBuilder()
    for ang in (-62, -24, 24, 62, 180 - 40, 180 + 40):
        a = math.radians(ang) - math.pi / 2
        dirv = np.array([math.cos(a), math.sin(a), 0.0])
        top, n1 = cast(np.array([0, 0, BELT_TOP + 0.006]) + dirv * 0.6, -dirv)
        bot, n2 = cast(np.array([0, 0, BELT_BOT - 0.012]) + dirv * 0.6, -dirv)
        if top is None or bot is None:
            continue
        side = np.cross([0, 0, 1.0], dirv)
        w = 0.0065
        pts = [bot + dirv * 0.002, bot + dirv * 0.0085, top + dirv * 0.0085, top + dirv * 0.002]
        vs = [[mb.v(p - side * w), mb.v(p + side * w)] for p in pts]
        for i in range(3):
            mb.f([vs[i][0], vs[i][1], vs[i + 1][1], vs[i + 1][0]], [(0, i / 3), (1, i / 3), (1, (i + 1) / 3), (0, (i + 1) / 3)], mat=0)
    # zip pocket: a short diagonal slit with a metal zip on the right thigh front
    p0 = np.array([-0.155, 0, 0.885])
    p1 = np.array([-0.075, 0, 0.928])
    nseg = 6
    ridge = []
    for i in range(nseg + 1):
        q = p0 + (p1 - p0) * i / nseg
        hit, nn = cast(np.array([q[0], -0.8, q[2]]), (0, 1, 0))
        if hit is None:
            continue
        ridge.append((hit, nn))
    if len(ridge) > 1:
        rows = []
        for hit, nn in ridge:
            along = (p1 - p0) / np.linalg.norm(p1 - p0)
            up = np.cross(nn, along)
            up /= np.linalg.norm(up)
            rows.append([mb.v(hit + nn * 0.0015 - up * 0.004), mb.v(hit + nn * 0.0025), mb.v(hit + nn * 0.0015 + up * 0.004)])
        for i in range(len(rows) - 1):
            for j in range(2):
                mb.f([rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]], mat=1)
        # zip pull
        hit, nn = ridge[-1]
        along = (p1 - p0) / np.linalg.norm(p1 - p0)
        down = np.array([0, 0, -1.0])
        a = hit + nn * 0.003
        b = a + down * 0.012 + along * 0.002
        sv = np.cross(nn, down)
        sv /= np.linalg.norm(sv)
        q = [mb.v(a - sv * 0.003), mb.v(a + sv * 0.003), mb.v(b + sv * 0.0025), mb.v(b - sv * 0.0025)]
        mb.f(q, mat=1)
    co, faces, uvs, mat = mb.arrays()
    W = mh.transfer_weights(co, tr.co, tr.W, k=4)
    return Part("Details", co, faces, uvs, mat, W, ["Loop", "Zip"])


def build_trim(ctx, tr):
    """Woven diamond ribbon down the outer seam of each leg (its own UV strip)."""
    cast, nearest = surface_sampler(tr.co, tr.faces)
    mb = geom.MeshBuilder()
    width = 0.074
    ztop, zbot = WAIST_TOP - 0.03, 0.05
    nrow = 46
    tex_len = 0.16  # metres of ribbon per texture repeat
    kz = bone(ctx, "calf_l")[0][2]
    for s, sx in (("l", 1.0), ("r", -1.0)):
        rows, vcoord, acc, last = [], [], 0.0, None
        for i in range(nrow + 1):
            zz = ztop + (zbot - ztop) * i / nrow
            ax = leg_axis(ctx, s, [zz])[0]
            # on the outer seam: turned well toward the front over the thigh (32 degrees), so it
            # reads from straight on from the waistband down (as in the approved design), easing
            # back to 14 degrees on the flare so part of it still wraps round to show from behind
            thigh = smoothstep(kz - 0.06, kz + 0.16, zz)
            a = math.radians(14 + 18 * thigh)
            dirv = np.array([sx * math.cos(a), -math.sin(a), 0.0])
            hit, nn = cast(ax + dirv * 0.5 + np.array([0, 0, 0]), -dirv)
            if hit is None:
                continue
            side = np.cross(nn, [0, 0, 1.0])
            side /= np.linalg.norm(side)
            row = []
            wd = width * (1.0 + 0.16 * thigh)       # a little wider over the thigh
            for k, off in enumerate((-0.5, -0.17, 0.17, 0.5)):
                q, qn = nearest(hit + side * off * wd)
                row.append(q + qn * 0.0022)
            if last is not None:
                acc += np.linalg.norm(hit - last)
            last = hit
            rows.append(row)
            vcoord.append(acc / tex_len)
        idx = [[mb.v(p) for p in r] for r in rows]
        us = (0.0, 0.333, 0.667, 1.0)
        for i in range(len(rows) - 1):
            for k in range(3):
                a, b = idx[i][k], idx[i][k + 1]
                cc, d = idx[i + 1][k + 1], idx[i + 1][k]
                if sx < 0:
                    a, b, cc, d = b, a, d, cc
                    uv = [(us[k + 1], vcoord[i]), (us[k], vcoord[i]), (us[k], vcoord[i + 1]), (us[k + 1], vcoord[i + 1])]
                else:
                    uv = [(us[k], vcoord[i]), (us[k + 1], vcoord[i]), (us[k + 1], vcoord[i + 1]), (us[k], vcoord[i + 1])]
                mb.f([a, b, cc, d], uv)
    co, faces, uvs, mat = mb.arrays()
    W = mh.transfer_weights(co, tr.co, tr.W, k=4)
    return Part("Trim", co, faces, uvs, mat, W, ["Trim"])


# ---------------------------------------------------------------- shoes

# the sneaker's cross-section, round from the bottom centre: (lateral, level). Levels: 0 bottom,
# 1 outsole top, 2 midsole bulge, 3 midsole top, 4 upper (the arc), and lateral +1 is the outer side.
SHOE_PROFILE = ([(0.0, 0), (0.97, 0), (1.03, 1), (1.05, 2), (1.0, 3)]
                + [("arc", j) for j in range(7)]
                + [(-1.0, 3), (-1.05, 2), (-1.03, 1), (-0.97, 0)])
SHOE_Q = dict(outsole=2 / 16, midsole=5 / 16)


def build_shoes(ctx):
    """Chunky cream sneakers: a dark outsole, a thick off-white midsole with a lip where the upper
    sits in it, a rounded toe and heel, lace bars over the instep. The whole shoe is unwrapped
    into its own strip of the atlas (heel to toe by round the profile), which carries the sole
    bands and the panel lines."""
    import textures as TX
    mb = geom.MeshBuilder()
    body_co = ctx["co"][:mh.BODY_VERTS]
    dom = np.array(ctx["bones"])[ctx["W_all"][:mh.BODY_VERTS].argmax(1)]
    Wrows = []
    npf = len(SHOE_PROFILE)
    for s, sx in (("l", 1), ("r", -1)):
        foot = body_co[np.isin(dom, [f"foot_{s}", f"ball_{s}"])]
        heel_y, toe_y = foot[:, 1].max() + 0.024, foot[:, 1].min() - 0.034
        cxm = np.median(foot[:, 0])
        L = heel_y - toe_y
        start = len(mb.co)

        def section(t):
            yy = heel_y - L * t
            sl = foot[np.abs(foot[:, 1] - yy) < 0.02]
            if len(sl):
                xmin, xmax = sl[:, 0].min(), sl[:, 0].max()
            else:
                xmin, xmax = cxm - 0.03, cxm + 0.03
            hw = max(0.5 * (xmax - xmin) + 0.024, 0.036)
            cx = 0.5 * (xmin + xmax)
            toe_lift = 0.014 * smoothstep(0.80, 1.0, t)
            zb = toe_lift * 0.6
            z1 = zb + 0.008      # a thin dark outsole line under the thick cream midsole
            z3 = 0.058 - 0.010 * t - 0.012 * smoothstep(0.6, 1.0, t) + toe_lift   # the sole thins toward the toe
            z2 = 0.5 * (z1 + z3)
            zt = (0.128 * (1 - smoothstep(0.0, 0.45, t)) + 0.108 * smoothstep(0.0, 0.45, t) * (1 - smoothstep(0.45, 1.0, t))
                  + 0.084 * smoothstep(0.45, 1.0, t))
            lv = [zb, z1, z2, z3]
            pts = []
            for a, lev in SHOE_PROFILE:
                if a == "arc":
                    th = math.pi * lev / 6
                    cs, sn = math.cos(th), math.sin(th)
                    aa = 0.95 * math.copysign(abs(cs) ** 0.7, cs)
                    zz = z3 + (zt - z3) * sn ** 0.8
                else:
                    aa, zz = a, lv[lev]
                pts.append(np.array([cx + sx * hw * aa, yy, zz]))
            return pts, cx, yy

        rings, svals = [], []
        nr = 14
        for i in range(nr + 1):
            t = 0.05 + 0.90 * i / nr
            pts, _, _ = section(t)
            rings.append(pts)
            svals.append(t)
        # round the heel and toe in plan: the section shrinks sideways as it wraps round the end
        n_sole = 5          # profile vertices 0..4 and their mirrors are the sole; the rest is the upper
        for end, sgn in ((0, 1.0), (nr, -1.0)):
            base = rings[end]
            ctr_x = np.mean([p[0] for p in base])
            caps = []
            if end == 0:
                # the heel: four rings on a quarter circle in plan, so it reads round, not boxy
                rr = 0.028
                for lat, ext in ((0.92, 0.38 * rr), (0.72, 0.70 * rr), (0.45, 0.90 * rr), (0.14, 0.99 * rr)):
                    ring = []
                    for p in base:
                        q = p.copy()
                        q[0] = ctr_x + (p[0] - ctr_x) * lat
                        q[1] = p[1] + sgn * ext
                        ring.append(q)
                    caps.append(ring)
                rings = caps[::-1] + rings
                svals = [0.0, 0.012, 0.024, 0.036] + svals
                continue
            # the toe: five rings on a quarter ellipse, in plan and in profile, so the toe box rolls
            # down into a rounded nose at the midsole instead of ending in a flat front face; the
            # midsole runs only a touch further round than the upper (a deep lip there drew an ink
            # frame round the toe), and the outsole lifts at the tip (toe spring)
            rr = 0.036
            z_mid = base[4][2]          # the midsole top at the last section
            for k, th in enumerate(np.radians([18, 36, 54, 70, 84])):
                ring = []
                for j, p in enumerate(base):
                    q = p.copy()
                    sole = j < n_sole or j > npf - n_sole
                    lat = math.cos(th) ** (0.7 if sole else 0.78)
                    q[0] = ctr_x + (p[0] - ctr_x) * lat
                    q[1] = p[1] + sgn * rr * math.sin(th) * (1.0 if sole else 0.97)
                    if not sole:
                        q[2] = z_mid + (p[2] - z_mid) * math.cos(th) ** 0.9
                    elif p[2] < z_mid - 0.004:
                        q[2] = p[2] + 0.010 * math.sin(th) ** 1.5 * (1.0 - (p[2] - base[0][2]) / max(z_mid - base[0][2], 1e-6))
                    ring.append(q)
                caps.append(ring)
            rings = rings + caps
            svals = svals + [0.958, 0.968, 0.978, 0.989, 1.0]
        idx = [[mb.v(p) for p in r] for r in rings]
        for i in range(len(rings) - 1):
            for k in range(npf):
                k2 = (k + 1) % npf
                qa, qb = k / npf, (k + 1) / npf
                uv = [TX.shoe_uv(svals[i], qa), TX.shoe_uv(svals[i], qb), TX.shoe_uv(svals[i + 1], qb),
                      TX.shoe_uv(svals[i + 1], qa)]
                quad = [idx[i][k], idx[i][k2], idx[i + 1][k2], idx[i + 1][k]]
                if sx < 0:
                    quad, uv = quad[::-1], uv[::-1]
                mb.f(quad, uv, mat=0)
        # close the small holes left at the heel and toe: stitch each side of the profile to its
        # mirror across the shoe, so every band (outsole, midsole, upper) runs straight across the
        # end instead of fanning to a point
        for end in (0, len(rings) - 1):
            R_ = idx[end]
            for k in range(npf // 2):
                a, b, c2, d2 = k, k + 1, npf - k - 1, (npf - k) % npf
                if k == 0:
                    qs = [a, b, c2]          # the bottom centre to the first pair
                elif k == npf // 2 - 1:
                    qs = [a, b, d2]          # the last pair to the top centre
                else:
                    qs = [a, b, c2, d2]
                poly = [R_[q] for q in qs]
                # a mirrored vertex takes its partner's place in the strip (the bands are the same on
                # both sides), so the uvs never sweep across every band on the way over the end
                uv = [TX.shoe_uv(svals[end], min(q, (npf - q) % npf) / npf) for q in qs]
                if (end == 0) == (sx > 0):
                    poly, uv = poly[::-1], uv[::-1]
                mb.f(poly, uv, mat=0)
        # laces: raised bars over the instep
        for j in range(5):
            t = 0.40 + 0.075 * j
            pts, cx, yy = section(t)
            ztop = max(p[2] for p in pts) + 0.004
            for a, b in ((-0.020, 0.020),):
                v0 = mb.v((cx + a, yy + 0.006, ztop - 0.004))
                v1 = mb.v((cx + b, yy + 0.006, ztop - 0.004))
                v2 = mb.v((cx + b, yy - 0.006, ztop))
                v3 = mb.v((cx + a, yy - 0.006, ztop))
                mb.f([v0, v1, v2, v3] if sx > 0 else [v1, v0, v3, v2], mat=1)
        n_new = len(mb.co) - start
        w = np.zeros((n_new, len(ctx["bones"])))
        bi = ctx["bones"].index(f"foot_{s}")
        bb = ctx["bones"].index(f"ball_{s}")
        ball_y = bone(ctx, f"ball_{s}")[0][1]
        for i in range(n_new):
            p = mb.co[start + i]
            tb = smoothstep(ball_y + 0.02, ball_y - 0.03, p[1])
            w[i, bi] = 1 - tb
            w[i, bb] = tb
        Wrows.append(w)
    co, faces, uvs, mat = mb.arrays()
    return Part("Shoes", co, faces, uvs, mat, np.vstack(Wrows), ["ShoeTex", "Lace"])


# ---------------------------------------------------------------- watch

def build_watch(ctx):
    body_co = ctx["co"][:mh.BODY_VERTS]
    H, Tt = bone(ctx, "lowerarm_l")
    axis = (Tt - H) / np.linalg.norm(Tt - H)
    cen = Tt - axis * 0.035
    # forearm cross-section near the watch
    rel = body_co - cen
    along = rel @ axis
    dom = np.array(ctx["bones"])[ctx["W_all"][:mh.BODY_VERTS].argmax(1)]
    sl = rel[(np.abs(along) < 0.006) & np.isin(dom, ["lowerarm_l", "hand_l"])]
    sl = sl - np.outer(sl @ axis, axis)
    # local frame: e1 toward +X (outer side, where the face sits)
    e1 = np.array([1.0, 0, 0]) - axis * axis[0]
    e1 /= np.linalg.norm(e1)
    e2 = np.cross(axis, e1)
    seg = 18
    mb = geom.MeshBuilder()
    rows = []
    ang_s = np.arctan2(sl @ e2, sl @ e1)
    rad_s = np.linalg.norm(sl, axis=1)
    for half in (-0.009, 0.009):
        row_o, row_i = [], []
        for k in range(seg):
            a = 2 * math.pi * k / seg
            dif = np.abs((ang_s - a + math.pi) % (2 * math.pi) - math.pi)
            r = rad_s[dif < 0.5].max() if (dif < 0.5).any() else rad_s.mean()
            dvec = math.cos(a) * e1 + math.sin(a) * e2
            row_o.append(cen + axis * half + dvec * (r + 0.0045))
            row_i.append(cen + axis * half + dvec * (r + 0.0005))
        rows.append((row_o, row_i))
    io = [[mb.v(p) for p in rows[j][0]] for j in range(2)]
    ii = [[mb.v(p) for p in rows[j][1]] for j in range(2)]
    for k in range(seg):
        k2 = (k + 1) % seg
        mb.f([io[0][k], io[0][k2], io[1][k2], io[1][k]])
        mb.f([ii[0][k2], ii[0][k], ii[1][k], ii[1][k2]])
        mb.f([io[0][k2], io[0][k], ii[0][k], ii[0][k2]])
        mb.f([io[1][k], io[1][k2], ii[1][k2], ii[1][k]])
    # case: a rounded square on the outer side with a dark face
    r_face = rad_s[np.abs(ang_s) < 0.4].max() + 0.0045
    fc = cen + e1 * r_face
    sz = 0.019
    def vtx(du, dv, h):
        return fc + axis * du + e2 * dv + e1 * h
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    bot = [mb.v(vtx(cu * sz, cv * sz * 0.95, 0.0)) for cu, cv in corners]
    top = [mb.v(vtx(cu * sz * 0.92, cv * sz * 0.88, 0.009)) for cu, cv in corners]
    for k in range(4):
        k2 = (k + 1) % 4
        mb.f([bot[k], bot[k2], top[k2], top[k]], mat=1)
    mb.f(top, mat=2)
    co, faces, uvs, mat = mb.arrays()
    W = mh.transfer_weights(co, body_co, ctx["W_all"][:mh.BODY_VERTS], k=4)
    W = restrict(W, ctx["bones"], {"lowerarm_l", "hand_l"})
    return Part("Watch", co, faces, uvs, mat, W, ["WatchBand", "WatchCase", "WatchFace"])
