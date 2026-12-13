"""Sculpted manga hair: a scalp shell for the mass plus about 30 big clumps.

Each clump is a broad, flattened lens (8 sides: a full top, a flatter
underside, sharp side edges) that sweeps out from the head and turns at the
tip in a soft S or C, in the manner of inked comic hair. The clumps are
placed by hand, not at random, so the silhouette reads as one big wavy mass
with a few clear points: volume on the crown, a fringe of curls that clears
the brows, C hooks over the ears and a flicked nape, about 1.4 times the
head's width. The texture strip gives every clump ink down its two sharp
edges and one painted highlight on its top face. Everything is skinned to
the head bone.
"""
import math

import numpy as np
from mathutils import Vector

import geom
import mh
from geom import smoothstep
from hair import landmarks, hairline_z

HAIR_U0, HAIR_U1 = 0.5, 0.75     # atlas strip for the hair (u range)
HAIR_PAD = 8 / 1024.0            # keep clear of the strip edges so filtering never reaches the palette
SIDES = 8
# lens section: sharp side edges at 0 and 4, full top (outward), flatter underside
SECTION = [(1.0, 0.0), (0.72, 0.78), (0.0, 1.0), (-0.72, 0.78), (-1.0, 0.0), (-0.72, -0.4), (0.0, -0.5), (0.72, -0.4)]
SHELL_UV = (HAIR_U0 + HAIR_PAD + 0.012, 0.012)   # the dark root band of the hair strip


def col_u(k):
    """u of section vertex k (0..SIDES) in the hair strip."""
    return HAIR_U0 + HAIR_PAD + (HAIR_U1 - HAIR_U0 - 2 * HAIR_PAD) * k / SIDES


def _shell(ctx, lm):
    co = ctx["co"][:mh.BODY_VERTS]
    faces = [vi for g, vi, _ in ctx["faces"] if g == "body"]
    hz = hairline_z(lm, co[:, 0], co[:, 1])
    on = lm["head_dom"] & (co[:, 2] > hz)
    fmask = [all(on[v] for v in f) for f in faces]
    sc, sf, _, _ = geom.submesh(co, faces, fmask)
    n = geom.vertex_normals(sc, sf)
    bnd = geom.boundary_verts(len(sc), sf)
    adj = geom.adjacency(len(sc), sf)
    ring = np.full(len(sc), 99)
    ring[bnd] = 0
    frontier = list(np.nonzero(bnd)[0])
    for r in range(1, 7):
        nxt = []
        for v in frontier:
            for a in adj[v]:
                if ring[a] > r:
                    ring[a] = r
                    nxt.append(a)
        frontier = nxt
    taper = np.clip(ring / 5.0, 0, 1) ** 0.7
    height = (sc[:, 2] - lm["eye_z"]) / (lm["top"] - lm["eye_z"])
    phi = np.abs(np.arctan2(sc[:, 0], -(sc[:, 1] - lm["yc"])))
    th = 0.020 + 0.030 * smoothstep(0.1, 1.0, height) + 0.010 * smoothstep(0.8, 2.2, phi)
    th = 0.004 + (th - 0.004) * taper
    shell = sc + n * th[:, None]
    shell = geom.taubin(shell, sf, 4, pin=bnd)
    return sc, sf, n, shell, bnd, ring


class Clumps:
    def __init__(self):
        self.mb = geom.MeshBuilder()

    def add(self, root, d0, nn, length, width, thick, curl, twist=0.0, segs=9, sink=0.012, lift=0.2,
            bend=0.0):
        """One clump. d0: start heading, nn: outward normal at the root.

        curl: total turn (radians) about d0 x nn, so a positive curl rolls the tip
        outward, away from the head; it is spent mostly toward the tip, so the clump
        sweeps rather than hooks. bend: a sideways turn (radians) about nn, which gives
        the clump a gentle S when it opposes the curl."""
        mb = self.mb
        d0 = np.asarray(d0, float) / np.linalg.norm(d0)
        nn = np.asarray(nn, float) / np.linalg.norm(nn)
        d0 = d0 - nn * (d0 @ nn)
        d0 /= np.linalg.norm(d0)
        axis = np.cross(d0, nn)
        axis /= np.linalg.norm(axis)
        h = d0 * math.cos(lift) + nn * math.sin(lift)
        h /= np.linalg.norm(h)
        pts = [np.asarray(root, float) - nn * sink]
        step = length / segs
        for i in range(segs):
            s = (i + 0.5) / segs
            R = geom.rot_matrix(axis, curl * s ** 1.5)
            if bend:
                R = geom.rot_matrix(nn, bend * math.sin(math.pi * s)) @ R
            pts.append(pts[-1] + (R @ h) * step)
        pts = np.array(pts)
        rings = []
        for i in range(segs + 1):
            s = i / segs
            tg = pts[min(i + 1, segs)] - pts[max(i - 1, 0)]
            tg /= np.linalg.norm(tg)
            up = nn - tg * (nn @ tg)
            if np.linalg.norm(up) < 1e-4:
                up = axis
            up /= np.linalg.norm(up)
            # once the tip has rolled over, keep the top face turned outward from the curl
            side = np.cross(tg, up)
            side /= np.linalg.norm(side)
            if twist:
                R = geom.rot_matrix(tg, twist * s)
                side, up = R @ side, R @ up
            # full body that rounds off into a point over the last third
            w = width * (0.72 + 0.28 * min(1.0, s * 3.0)) * max(0.0, 1.0 - s ** 2.4) ** 0.55
            t = thick * max(0.0, 1.0 - s) ** 0.6
            w = max(w, 0.0012)
            t = max(t, 0.0008)
            rings.append([mb.v(pts[i] + side * a * w * 0.5 + up * b * t * 0.5) for a, b in SECTION])
        v0, v1 = 0.03, 0.97
        for i in range(segs):
            va, vb = v0 + (v1 - v0) * i / segs, v0 + (v1 - v0) * (i + 1) / segs
            for k in range(SIDES):
                k2 = (k + 1) % SIDES
                ua, ub = col_u(k), col_u(k + 1)
                mb.f([rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]],
                     [(ua, va), (ub, va), (ub, vb), (ua, vb)])
        tip = mb.v(pts[-1] + (pts[-1] - pts[-2]) * 0.5)
        for k in range(SIDES):
            k2 = (k + 1) % SIDES
            uc = 0.5 * (col_u(k) + col_u(k + 1))
            mb.f([rings[segs][k], rings[segs][k2], tip], [(col_u(k), v1), (col_u(k + 1), v1), (uc, 0.985)])
        return pts


# Hand placed layout. Angles: phi/azimuth 0 = front, + = his left; el = elevation above the
# head centre's horizontal. Lengths and widths in metres, curl in radians.
CROWN = [  # (azimuth, elevation deg, length, width, curl, bend)
    (0.00, 72, 0.130, 0.100, 1.30, 0.00),
    (1.10, 66, 0.130, 0.100, 1.45, 0.25),
    (-1.10, 66, 0.130, 0.100, 1.45, -0.25),
    (2.25, 60, 0.125, 0.100, 1.35, 0.20),
    (-2.25, 60, 0.125, 0.100, 1.35, -0.20),
    (math.pi, 58, 0.125, 0.105, 1.20, 0.00),
    (0.55, 46, 0.120, 0.090, 1.60, -0.20),
    (-0.55, 46, 0.120, 0.090, 1.60, 0.20),
    (1.70, 40, 0.115, 0.090, 1.70, 0.15),
    (-1.70, 40, 0.115, 0.090, 1.70, -0.15),
]
FRINGE = [  # (phi, root height above the eyes, length, width, curl, sideways)
    (-0.58, 0.084, 0.070, 0.060, 1.25, -0.55),
    (-0.29, 0.092, 0.074, 0.064, 1.35, -0.30),
    (0.02, 0.095, 0.076, 0.066, 1.40, 0.10),
    (0.31, 0.092, 0.074, 0.064, 1.35, 0.35),
    (0.60, 0.084, 0.070, 0.060, 1.25, 0.55),
]
SIDE = [  # (|phi|, root height above the eyes, length, width, curl)
    (1.05, 0.060, 0.095, 0.075, 1.80),
    (1.38, 0.050, 0.092, 0.075, 1.90),
    (1.72, 0.045, 0.090, 0.075, 1.75),
    (2.05, 0.040, 0.095, 0.078, 1.55),
]
NAPE = [  # (phi offset from the back, root height above the eyes, length, width, curl)
    (-0.95, 0.020, 0.095, 0.075, 1.40),
    (-0.55, 0.010, 0.105, 0.080, 1.20),
    (-0.18, 0.000, 0.110, 0.080, 1.05),
    (0.18, 0.000, 0.110, 0.080, 1.05),
    (0.55, 0.010, 0.105, 0.080, 1.20),
    (0.95, 0.020, 0.095, 0.075, 1.40),
]
BACK = [  # an upper back row so the back of the head reads as layered clumps
    (-0.55, 0.070, 0.120, 0.095, 1.25),
    (0.00, 0.075, 0.125, 0.100, 1.15),
    (0.55, 0.070, 0.120, 0.095, 1.25),
]


def build_hair(ctx, seed=11):
    lm = landmarks(ctx)
    sc, sf, n, shell, bnd, ring = _shell(ctx, lm)
    tree = geom.bvh(shell, sf)
    C = Clumps()
    mb = C.mb
    base = mb.extend(shell, sf, [[SHELL_UV] * len(f) for f in sf])
    for L in geom.boundary_loops(sf):
        inner = [mb.v(sc[v] - n[v] * 0.002) for v in L]
        m = len(L)
        for i in range(m):
            a, b = base + L[i], base + L[(i + 1) % m]
            mb.f([a, b, inner[(i + 1) % m], inner[i]], [SHELL_UV] * 4)

    yc, ez = lm["yc"], lm["eye_z"]
    ctr = np.array([0.0, yc, ez + 0.02])

    def hit(phi, zz):
        """Point on the shell at azimuth phi (0 = front, +x = his left) and height zz."""
        d = np.array([math.sin(phi), -math.cos(phi), 0.0])
        o = np.array([0.0, yc, zz]) + d * 0.4
        h = tree.ray_cast(Vector(o), Vector(-d), 1.0)
        if h[0] is None:
            return None, None
        return np.array(h[0]), np.array(h[1])

    def hit_dir(dirv):
        dirv = np.asarray(dirv, float) / np.linalg.norm(dirv)
        h = tree.ray_cast(Vector(ctr + dirv * 0.4), Vector(-dirv), 1.0)
        if h[0] is None:
            return None, None
        return np.array(h[0]), np.array(h[1])

    def tangent_down(nn):
        g = np.array([0, 0, -1.0]) - nn * (-nn[2])
        return g / max(np.linalg.norm(g), 1e-6)

    def outward(phi):
        return np.array([math.sin(phi), -math.cos(phi), 0.0])

    n_cl = 0
    # crown: broad clumps sweeping out from the whorl, tips lifting into the points of the silhouette
    for i, (a, el, ln, wd, cu, bd) in enumerate(CROWN):
        e = math.radians(el)
        p, nn = hit_dir([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)])
        if p is None:
            continue
        d0 = outward(a)
        if math.cos(a) > 0.6:      # the front of the crown falls forward over the fringe
            d0 = d0 + np.array([0, 0, -0.5])
        C.add(p, d0, nn, ln, wd, 0.028, cu, twist=0.15 * (1 if i % 2 else -1), lift=0.22, bend=bd)
        n_cl += 1
    # fringe: curls falling onto the forehead and sweeping aside, ending above the brows
    for phi, dz, ln, wd, cu, sd in FRINGE:
        p, nn = hit(phi, ez + dz)
        if p is None:
            continue
        sidev = np.array([math.cos(phi), math.sin(phi), 0.0])
        d0 = tangent_down(nn) + sidev * sd
        C.add(p + nn * 0.006, d0, nn, ln, wd, 0.018, cu, twist=0.2 * sd, lift=0.16, bend=-0.3 * sd)
        n_cl += 1
    # sides: C hooks over the ears, sweeping down and back, tips turning out and up
    for s in (-1, 1):
        for k, (ph, dz, ln, wd, cu) in enumerate(SIDE):
            phi = s * ph
            p, nn = hit(phi, ez + dz)
            if p is None:
                continue
            back = np.array([0, 1.0, 0])
            d0 = tangent_down(nn) * 0.85 + back * 0.35 + outward(phi) * 0.2
            C.add(p, d0, nn, ln, wd, 0.022, cu, twist=-0.15 * s, lift=0.2, bend=0.2 * s)
            n_cl += 1
    # upper back and nape: layered clumps falling down the back of the head, flicking out at the tips
    for row in (BACK, NAPE):
        for off, dz, ln, wd, cu in row:
            phi = math.pi + off
            p, nn = hit(phi, ez + dz)
            if p is None:
                continue
            d0 = tangent_down(nn) + outward(phi) * 0.15 * np.sign(off)
            C.add(p, d0, nn, ln, wd, 0.024, cu, twist=0.12 * np.sign(off), lift=0.2, bend=-0.15 * np.sign(off))
            n_cl += 1
    hco, hf, huv, hmat = mb.arrays()
    W = np.zeros((len(hco), len(ctx["bones"])))
    W[:, ctx["bones"].index("head")] = 1.0
    return dict(co=hco, faces=hf, uvs=huv, mat=hmat, W=W, landmarks=lm, n_clumps=n_cl)
