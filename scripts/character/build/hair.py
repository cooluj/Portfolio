"""Voluminous wavy black hair as real geometry.

A lumpy shell grown from the scalp gives the mass; on top of it, tapered
ribbon locks with waves and flicked tips give the curly silhouette of the
design (fringe over the forehead, tufts over the ears, curls on the crown).
All of it is skinned to the head bone.
"""
import math
import random

import numpy as np
from mathutils import Vector

import geom
import mh
from geom import smoothstep


def landmarks(ctx):
    co = ctx["co"]
    eyes = {}
    for g, vi, _ in ctx["faces"]:
        if g in ("helper-l-eye", "helper-r-eye"):
            eyes.setdefault(g, set()).update(vi)
    le = co[sorted(eyes["helper-l-eye"])].mean(0)
    re = co[sorted(eyes["helper-r-eye"])].mean(0)
    body = co[:mh.BODY_VERTS]
    dom = np.array(ctx["bones"])[ctx["W_all"][:mh.BODY_VERTS].argmax(1)]
    head = body[dom == "head"]
    top = head[:, 2].max()
    yc = 0.5 * (head[head[:, 2] > le[2], 1].min() + head[head[:, 2] > le[2], 1].max())
    return dict(eye_l=le, eye_r=re, eye_z=0.5 * (le[2] + re[2]), top=top, yc=yc,
                head_dom=(dom == "head"))


def hairline_z(lm, x, y):
    """Height of the hairline around the head (front high, over the ears, low at the nape). It
    runs in a soft M across the forehead (no widow's peak) and comes down at the temples."""
    phi = np.abs(np.arctan2(x, -(y - lm["yc"])))  # 0 front, pi back
    ez = lm["eye_z"]
    pts = np.array([0.0, 0.32, 0.55, 0.80, 1.05, 1.45, 1.9, 2.4, math.pi])
    zs = np.array([0.059, 0.062, 0.054, 0.044, 0.038, 0.024, 0.004, -0.040, -0.062]) + ez
    return np.interp(phi, pts, zs)


def build_hair(ctx, seed=7):
    rng = random.Random(seed)
    np_rng = np.random.default_rng(seed)
    lm = landmarks(ctx)
    co = ctx["co"][:mh.BODY_VERTS]
    faces = [vi for g, vi, _ in ctx["faces"] if g == "body"]
    hz = hairline_z(lm, co[:, 0], co[:, 1])
    on = lm["head_dom"] & (co[:, 2] > hz)
    fmask = [all(on[v] for v in f) for f in faces]
    sc, sf, _, sorig = geom.submesh(co, faces, fmask)
    scalp_faces_mask = fmask

    # ---- shell
    n = geom.vertex_normals(sc, sf)
    bnd = geom.boundary_verts(len(sc), sf)
    # graph distance (in rings) from the hairline, for a tapered edge
    adj = geom.adjacency(len(sc), sf)
    ring = np.full(len(sc), 99)
    ring[bnd] = 0
    frontier = list(np.nonzero(bnd)[0])
    for r in range(1, 6):
        nxt = []
        for v in frontier:
            for a in adj[v]:
                if ring[a] > r:
                    ring[a] = r
                    nxt.append(a)
        frontier = nxt
    taper = np.clip(ring / 4.0, 0, 1) ** 0.8
    phi = np.abs(np.arctan2(sc[:, 0], -(sc[:, 1] - lm["yc"])))
    height = (sc[:, 2] - lm["eye_z"]) / (lm["top"] - lm["eye_z"])
    th = 0.026 + 0.030 * smoothstep(0.15, 1.0, height) + 0.012 * smoothstep(1.2, 2.6, phi)
    th = 0.006 + (th - 0.006) * taper
    lump = np.array([geom.fbm(p, 16.0, 3) for p in sc])
    th = th + 0.012 * lump * taper
    shell = sc + n * th[:, None]
    shell = geom.taubin(shell, sf, 3, pin=bnd)
    mb = geom.MeshBuilder()
    base = mb.extend(shell, sf, [[(p[0] * 6, p[2] * 6) for p in shell[f]] for f in sf], mat=1)
    # close the hairline edge back down onto the scalp
    for L in geom.boundary_loops(sf):
        inner = [mb.v(sc[v] - n[v] * 0.002) for v in L]
        m = len(L)
        for i in range(m):
            a, b = base + L[i], base + L[(i + 1) % m]
            mb.f([a, b, inner[(i + 1) % m], inner[i]], mat=1)

    # ---- locks
    tree = geom.bvh(shell, sf)
    crown = np.array([0.0, lm["yc"] + 0.035, lm["top"] + 0.01])
    areas = []
    for f in sf:
        p = shell[f]
        areas.append(np.linalg.norm(np.cross(p[1] - p[0], p[2] - p[0])) * (1 if len(f) == 3 else 2))
    areas = np.array(areas)
    fh = np.array([shell[f][:, 2].mean() for f in sf])
    fphi = np.array([np.abs(np.arctan2(shell[f][:, 0].mean(), -(shell[f][:, 1].mean() - lm["yc"]))) for f in sf])
    fring = np.array([ring[f].min() for f in sf])
    prob = areas * (fring >= 1)
    prob /= prob.sum()

    def surface_point(fi):
        f = sf[fi]
        w = np_rng.dirichlet(np.ones(len(f)))
        p = (shell[f] * w[:, None]).sum(0)
        nn = (n[f] * w[:, None]).sum(0)
        return p, nn / np.linalg.norm(nn)

    locks = []
    # general locks over the whole shell
    picks = np_rng.choice(len(sf), size=78, replace=False, p=prob)
    for fi in picks:
        p, nn = surface_point(fi)
        locks.append(("body", p, nn))
    # fringe along the front hairline, falling onto the forehead
    for k in range(13):
        a = -0.75 + 1.5 * k / 12 + rng.uniform(-0.04, 0.04)
        dirv = np.array([math.sin(a), -math.cos(a), 0.0])
        zz = lm["eye_z"] + 0.072 + rng.uniform(-0.005, 0.012)
        hit = tree.ray_cast(Vector((dirv[0] * 0.3, lm["yc"] + dirv[1] * 0.3, zz)), Vector(-dirv), 1.0)
        if hit[0] is not None:
            locks.append(("fringe", np.array(hit[0]), np.array(hit[1])))
    # tufts over the ears and at the back
    for side in (-1, 1):
        for k in range(5):
            a = side * (1.25 + 0.32 * k + rng.uniform(-0.05, 0.05))
            dirv = np.array([math.sin(a), -math.cos(a), 0.0])
            zz = lm["eye_z"] + 0.035 + rng.uniform(0, 0.03) - 0.01 * k
            hit = tree.ray_cast(Vector((dirv[0] * 0.3, lm["yc"] + dirv[1] * 0.3, zz)), Vector(-dirv), 1.0)
            if hit[0] is not None:
                locks.append(("side", np.array(hit[0]), np.array(hit[1])))

    sides, segs = 6, 6
    for kind, root, nn in locks:
        tdir = root - crown
        tdir = tdir - nn * (tdir @ nn)
        if np.linalg.norm(tdir) < 1e-4:
            tdir = np.array([0, 1.0, 0]) - nn * nn[1]
        tdir /= np.linalg.norm(tdir)
        grav = np.array([0, 0, -1.0]) - nn * (-nn[2])
        if np.linalg.norm(grav) > 1e-3:
            grav /= np.linalg.norm(grav)
        flick_out = rng.random() < 0.3
        if kind == "fringe":
            g = 0.2 * tdir + 0.8 * grav
            length = rng.uniform(0.055, 0.080)
            width = rng.uniform(0.026, 0.036)
            a0, a1 = 0.6, -1.9
        elif kind == "side":
            g = 0.5 * tdir + 0.5 * grav
            length = rng.uniform(0.05, 0.075)
            width = rng.uniform(0.026, 0.036)
            a0, a1 = 0.7, (0.8 if flick_out else -1.6)
        else:
            up = smoothstep(0.55, 1.0, (root[2] - lm["eye_z"]) / (lm["top"] - lm["eye_z"]))
            g = (0.8 - 0.3 * up) * tdir + (0.2 + 0.3 * (1 - up)) * grav
            length = rng.uniform(0.055, 0.09)
            width = rng.uniform(0.030, 0.044)
            a0, a1 = rng.uniform(0.5, 0.9), (rng.uniform(0.4, 1.0) if flick_out else rng.uniform(-2.2, -1.4))
        g = g - nn * (g @ nn)
        g /= np.linalg.norm(g)
        g = geom.rot_matrix(nn, rng.uniform(-0.6, 0.6)) @ g
        b = np.cross(nn, g)
        wob = rng.uniform(-0.6, 0.6)
        thick = width * rng.uniform(0.5, 0.65)
        # C-shaped curl: the heading turns from outward to back into the mass
        centre = [root - nn * 0.006]
        step = length / segs
        for i in range(segs):
            s = (i + 0.5) / segs
            al = a0 + (a1 - a0) * s
            d = math.cos(al) * g + math.sin(al) * nn + b * wob * math.sin(math.pi * s) * 0.5
            d /= np.linalg.norm(d)
            centre.append(centre[-1] + d * step)
        centre = np.array(centre)
        ring_ids = []
        for i in range(segs + 1):
            s = i / segs
            tg = centre[min(i + 1, segs)] - centre[max(i - 1, 0)]
            tg /= np.linalg.norm(tg)
            side = np.cross(tg, nn)
            if np.linalg.norm(side) < 1e-4:
                side = b
            side /= np.linalg.norm(side)
            up = np.cross(side, tg)
            taper = 0.75 + 0.25 * math.sin(math.pi * min(s * 1.6, 1.0) * 0.5) - 0.65 * s ** 2
            ids = []
            for k in range(sides):
                a = 2 * math.pi * k / sides
                ids.append(mb.v(centre[i] + side * math.cos(a) * width * 0.5 * taper + up * math.sin(a) * thick * 0.5 * taper))
            ring_ids.append(ids)
        for i in range(segs):
            for k in range(sides):
                k2 = (k + 1) % sides
                uv = [(k / sides, i / segs), (k2 / sides, i / segs), (k2 / sides, (i + 1) / segs), (k / sides, (i + 1) / segs)]
                mb.f([ring_ids[i][k], ring_ids[i][k2], ring_ids[i + 1][k2], ring_ids[i + 1][k]], uv, mat=0)
        tip = mb.v(centre[-1] + (centre[-1] - centre[-2]) * 0.35)
        for k in range(sides):
            k2 = (k + 1) % sides
            mb.f([ring_ids[segs][k], ring_ids[segs][k2], tip], [(k / sides, 1), (k2 / sides, 1), (0.5, 1)], mat=0)
    hco, hf, huv, hmat = mb.arrays()
    W = np.zeros((len(hco), len(ctx["bones"])))
    W[:, ctx["bones"].index("head")] = 1.0
    return dict(co=hco, faces=hf, uvs=huv, mat=hmat, W=W, scalp_faces_mask=scalp_faces_mask, landmarks=lm,
                n_locks=len(locks))
