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
from textures import HAIR_V_HI, HAIR_V_PLAIN

HAIR_U0, HAIR_U1 = 0.5, 0.75     # atlas strip for the hair (u range)
HAIR_PAD = 8 / 1024.0            # keep clear of the strip edges so filtering never reaches the palette
SIDES = 8
# lens section: sharp side edges at 0 and 4, full top (outward), flatter underside
SECTION = [(1.0, 0.0), (0.72, 0.78), (0.0, 1.0), (-0.72, 0.78), (-1.0, 0.0), (-0.72, -0.4), (0.0, -0.5), (0.72, -0.4)]
SHELL_UV = (HAIR_U0 + HAIR_PAD + 0.012, 0.012)   # the dark root band of the hair strip


def col_u(k):
    """u of section vertex k (0..SIDES) in the hair strip."""
    return HAIR_U0 + HAIR_PAD + (HAIR_U1 - HAIR_U0 - 2 * HAIR_PAD) * k / SIDES


def env_thickness(height, phi):
    """Hair mass thickness over the skull: thin at the hairline, tall over the crown (the approved
    design's hair stands well above the head), a little fuller over the sides and back."""
    return (0.020 + 0.064 * smoothstep(0.1, 1.05, height) + 0.012 * smoothstep(0.8, 2.2, phi)
            + 0.010 * smoothstep(0.3, 0.8, height) * smoothstep(0.9, 1.6, phi))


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
    th = env_thickness(height, phi)
    th = 0.004 + (th - 0.004) * taper
    shell = sc + n * th[:, None]
    shell = geom.taubin(shell, sf, 4, pin=bnd)
    return sc, sf, n, shell, bnd, ring


class Clumps:
    """Clumps walked over the head: each one lies on the hair envelope (the skull plus the shell's
    thickness), following the skull's curve, and only its last stretch leaves the surface and
    rolls outward into the flick. That keeps the mass close to the head with the points at the
    ends, the way inked hair is drawn."""

    def __init__(self, skin_tree, env):
        self.mb = geom.MeshBuilder()
        self.tree = skin_tree
        self.env = env

    def snap(self, p):
        q, n = self.tree.find_nearest(Vector(p))[:2]
        q, n = np.array(q), np.array(n)
        return q, n / np.linalg.norm(n)

    def add(self, root, d0, length, width, thick, curl, free=0.55, bend=0.0, rise=0.012, twist=0.0,
            segs=10, sink=0.01, hi=True):
        """root: a point near the head; d0: the start heading. curl: the outward roll (radians) spent
        over the free stretch (the last `1 - free` of the length); bend: a sideways turn (radians)
        spread over the lying stretch; rise: how far the clump lifts off the envelope before it
        leaves it."""
        mb = self.mb
        q, n = self.snap(root)
        p = q + n * (self.env(q) - sink)
        h = np.asarray(d0, float)
        h = h - n * (h @ n)
        h /= np.linalg.norm(h)
        pts, nrm = [p], [n]
        step = length / segs
        for i in range(segs):
            s = (i + 0.5) / segs
            if s < free:
                if bend:
                    h = geom.rot_matrix(n, bend / (free * segs)) @ h
                q, n2 = self.snap(p + h * step)
                lift = rise * smoothstep(0.0, free, s) - sink * (1 - smoothstep(0.0, 0.25, s))
                p_new = q + n2 * (self.env(q) + lift)
                h = p_new - p
                h /= np.linalg.norm(h)
                n = n2
            else:
                ax = np.cross(h, n)
                ax /= np.linalg.norm(ax)
                ang = curl / ((1 - free) * segs)
                h = geom.rot_matrix(ax, ang) @ h
                n = geom.rot_matrix(ax, ang) @ n
                p_new = p + h * step
            p = p_new
            pts.append(p)
            nrm.append(n)
        pts = np.array(pts)
        rings = []
        for i in range(segs + 1):
            s = i / segs
            tg = pts[min(i + 1, segs)] - pts[max(i - 1, 0)]
            tg /= np.linalg.norm(tg)
            up = nrm[i] - tg * (nrm[i] @ tg)
            up /= max(np.linalg.norm(up), 1e-6)
            side = np.cross(tg, up)
            side /= np.linalg.norm(side)
            if twist:
                R = geom.rot_matrix(tg, twist * s)
                side, up = R @ side, R @ up
            # full while it lies on the head, then tapering to a point over the free stretch
            taper = 1.0 - smoothstep(free - 0.2, 1.02, s)
            w = width * (0.8 + 0.2 * min(1.0, s * 3.0)) * taper ** 0.75
            t = thick * (0.45 + 0.55 * taper)
            w = max(w, 0.0012)
            t = max(t, 0.0008)
            rings.append([mb.v(pts[i] + side * a * w * 0.5 + up * b * t * 0.5) for a, b in SECTION])
        v0, v1 = HAIR_V_HI if hi else HAIR_V_PLAIN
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
            mb.f([rings[segs][k], rings[segs][k2], tip], [(col_u(k), v1), (col_u(k + 1), v1), (uc, v1 + 0.012)])
        return pts


# Hand placed layout. Azimuth 0 = front, + = his left; elevation in degrees above the head
# centre's horizontal; heights in metres above the eyes. curl is the outward roll of the tip.
CROWN = [  # (azimuth, elevation, length, width, thick, curl, free, bend)
    # short clumps from the whorl, flicking up early: the points on top of the silhouette
    (0.35, 80, 0.090, 0.088, 0.036, 0.95, 0.55, 0.0),
    (-0.9, 78, 0.090, 0.088, 0.036, 1.05, 0.55, 0.2),
    (1.6, 76, 0.090, 0.088, 0.036, 1.05, 0.55, -0.2),
    (-2.4, 74, 0.095, 0.088, 0.036, 0.95, 0.55, 0.2),
    (2.7, 74, 0.095, 0.088, 0.036, 0.95, 0.55, -0.2),
    # long clumps over the sides of the crown, flicking out round the head
    (0.65, 52, 0.130, 0.094, 0.034, 1.30, 0.60, -0.25),
    (-0.65, 52, 0.130, 0.094, 0.034, 1.30, 0.60, 0.25),
    (1.65, 46, 0.125, 0.094, 0.034, 1.40, 0.58, 0.2),
    (-1.65, 46, 0.125, 0.094, 0.034, 1.40, 0.58, -0.2),
    (2.55, 44, 0.125, 0.096, 0.034, 1.25, 0.60, 0.15),
    (-2.55, 44, 0.125, 0.096, 0.034, 1.25, 0.60, -0.15),
]
# rolling curls on the crown: short, thick clumps that lie outward and roll up and over, so the
# top of the silhouette is tall and lumpy rather than one flat dome
ROLL = [  # (azimuth, elevation, length, width, thick, curl)
    (-0.25, 66, 0.085, 0.082, 0.040, 2.3),
    (1.05, 64, 0.085, 0.082, 0.040, 2.4),
    (-1.35, 62, 0.085, 0.082, 0.040, 2.4),
    (2.1, 60, 0.085, 0.080, 0.038, 2.2),
    (-2.05, 60, 0.085, 0.080, 0.038, 2.2),
]
FRINGE = [  # (phi, root height above the eyes, length, width, curl, sideways, free)
    (-0.66, 0.092, 0.068, 0.060, 1.05, -0.60, 0.50),
    (-0.36, 0.100, 0.084, 0.062, 0.70, -0.25, 0.64),   # loose curls falling onto the forehead
    (0.02, 0.104, 0.072, 0.066, 1.15, 0.12, 0.50),
    (0.30, 0.100, 0.088, 0.060, 0.65, 0.30, 0.66),
    (0.66, 0.092, 0.068, 0.060, 1.05, 0.60, 0.50),
]
SIDE = [  # (|phi|, root height above the eyes, length, width, curl)
    (1.10, 0.066, 0.092, 0.080, 1.85),
    (1.45, 0.060, 0.094, 0.082, 1.95),
    (1.80, 0.054, 0.094, 0.082, 1.80),
    (2.15, 0.048, 0.098, 0.084, 1.55),
]
BACK = [  # (phi offset from the back, root height above the eyes, length, width, curl)
    (-0.62, 0.075, 0.118, 0.100, 1.15),
    (0.00, 0.082, 0.124, 0.102, 1.05),
    (0.62, 0.075, 0.118, 0.100, 1.15),
]
NAPE = [
    (-0.95, 0.025, 0.085, 0.080, 1.30),
    (-0.55, 0.012, 0.095, 0.085, 1.15),
    (-0.18, 0.005, 0.100, 0.085, 1.00),
    (0.18, 0.005, 0.100, 0.085, 1.00),
    (0.55, 0.012, 0.095, 0.085, 1.15),
    (0.95, 0.025, 0.085, 0.080, 1.30),
]


def build_hair(ctx, seed=11):
    lm = landmarks(ctx)
    sc, sf, n, shell, bnd, ring = _shell(ctx, lm)
    co = ctx["co"][:mh.BODY_VERTS]
    faces = [vi for g, vi, _ in ctx["faces"] if g == "body"]
    hmask = [all(lm["head_dom"][v] for v in f) for f in faces]
    hc, hf, _, _ = geom.submesh(co, faces, hmask)
    skin_tree = geom.bvh(hc, hf)
    yc, ez, top = lm["yc"], lm["eye_z"], lm["top"]

    def env(q):
        """Height of the hair envelope above the skin at q (the shell's thickness, thinning below
        the hairline so the fringe and the side curls lie close)."""
        height = (q[2] - ez) / (top - ez)
        phi = abs(math.atan2(q[0], -(q[1] - yc)))
        th = env_thickness(height, phi)
        below = float(hairline_z(lm, np.array([q[0]]), np.array([q[1]]))[0]) - q[2]
        return th - (th - 0.010) * smoothstep(0.0, 0.03, below)

    C = Clumps(skin_tree, env)
    mb = C.mb
    base = mb.extend(shell, sf, [[SHELL_UV] * len(f) for f in sf])
    for L in geom.boundary_loops(sf):
        inner = [mb.v(sc[v] - n[v] * 0.002) for v in L]
        m = len(L)
        for i in range(m):
            a, b = base + L[i], base + L[(i + 1) % m]
            mb.f([a, b, inner[(i + 1) % m], inner[i]], [SHELL_UV] * 4)

    ctr = np.array([0.0, yc, ez + 0.02])

    def on_dir(a, el):
        e = math.radians(el)
        return ctr + np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]) * 0.12

    def at(phi, zz):
        return np.array([0.0, yc, zz]) + np.array([math.sin(phi), -math.cos(phi), 0.0]) * 0.12

    def outward(phi):
        return np.array([math.sin(phi), -math.cos(phi), 0.0])

    down = np.array([0, 0, -1.0])
    n_cl = 0
    for a, el, ln, wd, th, cu, fr, bd in CROWN:
        d0 = outward(a) + down * 0.2
        if math.cos(a) > 0.6:
            d0 = outward(a) + down * 0.8
        C.add(on_dir(a, el), d0, ln, wd, th, 0.8 * cu, free=fr, bend=bd, rise=0.010)
        n_cl += 1
    for a, el, ln, wd, th, cu in ROLL:
        C.add(on_dir(a, el), outward(a) + down * 0.1, ln, wd, th, cu, free=0.42, rise=0.016)
        n_cl += 1
    for phi, dz, ln, wd, cu, sd, fr in FRINGE:
        sidev = np.array([math.cos(phi), math.sin(phi), 0.0])
        C.add(at(phi, ez + dz), down + sidev * sd, ln, wd, 0.020, 0.85 * cu, free=fr, bend=-0.25 * sd, rise=0.005,
              hi=False)
        n_cl += 1
    for s in (-1, 1):
        for ph, dz, ln, wd, cu in SIDE:
            phi = s * ph
            # the C hooks over the ears stand off the head a little more, so the mass is wider than
            # the temples as in the approved design
            d0 = down * 0.85 + np.array([0, 1.0, 0]) * 0.4 + outward(phi) * 0.3
            C.add(at(phi, ez + dz), d0, ln, wd, 0.026, 0.9 * cu, free=0.48, bend=0.25 * s, rise=0.020)
            n_cl += 1
    for row in (BACK, NAPE):
        for off, dz, ln, wd, cu in row:
            phi = math.pi + off
            C.add(at(phi, ez + dz), down + outward(phi) * 0.1 * np.sign(off), ln, wd, 0.026, 0.8 * cu, free=0.55,
                  bend=-0.2 * np.sign(off), rise=0.012, hi=row is BACK)
            n_cl += 1
    hco, hf2, huv, hmat = mb.arrays()
    W = np.zeros((len(hco), len(ctx["bones"])))
    W[:, ctx["bones"].index("head")] = 1.0
    return dict(co=hco, faces=hf2, uvs=huv, mat=hmat, W=W, landmarks=lm, n_clumps=n_cl)
