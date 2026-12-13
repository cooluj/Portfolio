"""Sculpted manga hair: a scalp shell for the mass plus 38 big clumps.

Each clump has a ridged section (8 sides: two flat upper flanks meeting at a
raised crest, a flatter underside, sharp side edges), lies on the hair
envelope following the skull and only rolls off it at the tip, in the manner
of inked comic hair. The clumps are placed by hand, not at random, so the
silhouette reads as one wavy mass matching the approved design: about 1.6
times the face's width at the temples, the sides lying close over the ears
and sweeping back, the height and the rolling curls on top and over the
front hairline, two loose locks breaking the hairline above the brows. The
texture strip gives every clump ink down its two sharp edges and one long,
tapered highlight crescent per upper flank. Everything is skinned to the head
bone.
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
# ridged section: sharp side edges at 0 and 4, two flat upper flanks meeting at a raised crest (2)
# and a flatter underside, so the cel split gathers along the crest and every lock reads as a
# sculpted, inked clump rather than a soft lens
SECTION = [(1.0, 0.0), (0.5, 0.65), (0.0, 1.3), (-0.5, 0.65), (-1.0, 0.0), (-0.62, -0.36), (0.0, -0.46), (0.62, -0.36)]
# plane group of each facet column (0 and 1: flank A, 2 and 3: flank B, then the two underside halves)
FACET_GROUP = [0, 0, 1, 1, 2, 2, 3, 3]
SHELL_UV = (HAIR_U0 + HAIR_PAD + 0.012, 0.012)   # the dark root band of the hair strip


def col_u(k):
    """u of section vertex k (0..SIDES) in the hair strip."""
    return HAIR_U0 + HAIR_PAD + (HAIR_U1 - HAIR_U0 - 2 * HAIR_PAD) * k / SIDES


def env_thickness(height, phi):
    """Hair mass thickness over the skull: thin at the hairline, tall over the crown (the approved
    design's hair stands well above the head), a little fuller over the sides and back."""
    th = 0.018 + 0.058 * smoothstep(0.1, 1.05, height) + 0.004 * smoothstep(1.6, 2.6, phi)
    # close over the sides below the crown, so the width stays near the temples
    side = smoothstep(0.7, 1.3, phi) * (1.0 - smoothstep(2.2, 2.8, phi)) * (1.0 - smoothstep(0.55, 0.95, height))
    return th * (1.0 - 0.38 * side)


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
        self.groups = []     # per face: plane group (-1 for the smooth scalp shell)
        self.clump = []      # per face: clump index (-1 for the shell)
        self.n = 0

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
                self.groups.append(FACET_GROUP[k])
                self.clump.append(self.n)
        tip = mb.v(pts[-1] + (pts[-1] - pts[-2]) * 0.5)
        # the cap is plain black (no ink columns converging on the point, which read as a dark
        # ring when a tip faces the camera)
        cap = (0.5 * (col_u(2) + col_u(3)), v1)
        for k in range(SIDES):
            k2 = (k + 1) % SIDES
            mb.f([rings[segs][k], rings[segs][k2], tip], [cap, cap, cap])
            self.groups.append(FACET_GROUP[k])
            self.clump.append(self.n)
        self.n += 1
        return pts


# Hand placed layout. Azimuth 0 = front, + = his left; elevation in degrees above the head
# centre's horizontal; heights in metres above the eyes. curl is the outward roll of the tip.
# The mass follows the approved design: about 1.6 times the face's width at the temples, the sides
# lying close over the ears and sweeping back, the height and the curls on top and at the front.
CROWN = [  # (azimuth, elevation, length, width, thick, curl, free, bend)
    # short clumps from the whorl, flicking up early: the points on top of the silhouette
    (0.35, 80, 0.090, 0.088, 0.036, 0.95, 0.55, 0.0),
    (-1.15, 74, 0.088, 0.090, 0.036, 1.10, 0.55, 0.2),
    (1.15, 74, 0.088, 0.090, 0.036, 1.05, 0.55, -0.2),
    (-2.65, 74, 0.088, 0.088, 0.036, 0.60, 0.58, 0.2),
    (2.7, 74, 0.095, 0.088, 0.036, 0.95, 0.55, -0.2),
    # longer clumps over the sides of the crown, lying back round the head with a small flick
    (0.65, 54, 0.105, 0.090, 0.032, 0.55, 0.66, -0.25),
    (-0.65, 54, 0.105, 0.090, 0.032, 0.55, 0.66, 0.25),
    (1.70, 50, 0.092, 0.080, 0.024, 0.30, 0.72, 0.45),
    (-1.70, 50, 0.092, 0.080, 0.024, 0.30, 0.72, -0.45),
    (2.55, 46, 0.095, 0.090, 0.030, 0.50, 0.66, 0.15),
    (-2.55, 46, 0.095, 0.090, 0.030, 0.50, 0.66, -0.15),
]
# rolling curls on the crown: short, thick clumps that lie outward and roll up and over, so the
# top of the silhouette is tall and lumpy rather than one flat dome. Three of them sit forward
# and roll over the front hairline, the wavy volume over the forehead in the approved design.
ROLL = [  # (azimuth, elevation, length, width, thick, curl)
    (-0.20, 62, 0.085, 0.084, 0.040, 2.3),
    (0.50, 55, 0.072, 0.078, 0.036, 2.3),
    (-0.62, 55, 0.068, 0.078, 0.036, 2.0),
    (2.62, 66, 0.072, 0.076, 0.034, 1.9),
    (-2.62, 66, 0.072, 0.076, 0.034, 1.9),
]
FRINGE = [  # (phi, root height above the eyes, length, width, curl, sideways, free)
    (-0.66, 0.092, 0.062, 0.058, 0.85, -0.60, 0.52),
    (-0.36, 0.094, 0.074, 0.060, 0.40, -0.25, 0.66),   # two loose locks falling onto the forehead,
    (0.02, 0.104, 0.066, 0.064, 0.90, 0.12, 0.52),
    (0.30, 0.094, 0.076, 0.058, 0.38, 0.30, 0.68),     # breaking the hairline, tips above the brows
    (0.66, 0.092, 0.062, 0.058, 0.85, 0.60, 0.52),
]
SIDE = [  # (|phi|, root height above the eyes, length, width, curl): close over the ears, swept back
    (1.10, 0.064, 0.086, 0.076, 1.05),
    (1.45, 0.058, 0.088, 0.078, 1.10),
    (1.80, 0.052, 0.088, 0.078, 1.00),
    (2.15, 0.046, 0.090, 0.080, 0.90),
]
BACK = [  # (phi offset from the back, root height above the eyes, length, width, curl)
    (-0.62, 0.075, 0.096, 0.090, 0.50),
    (0.00, 0.086, 0.090, 0.096, 0.35),
    (0.62, 0.075, 0.096, 0.090, 0.50),
]
NAPE = [
    (-0.95, 0.025, 0.080, 0.076, 1.10),
    (-0.55, 0.012, 0.090, 0.082, 1.05),
    (-0.18, 0.005, 0.095, 0.082, 0.95),
    (0.18, 0.005, 0.095, 0.082, 0.95),
    (0.55, 0.012, 0.090, 0.082, 1.05),
    (0.95, 0.025, 0.080, 0.076, 1.10),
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
        # the locks over the sides lie flat on the mass; the ones at the front and back may lift
        C.add(on_dir(a, el), d0, ln, wd, th, 0.8 * cu, free=fr, bend=bd, rise=0.010 if abs(math.sin(a)) < 0.8 else 0.002)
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
            # the side locks lie close over the ears and sweep back, so the mass stays near the
            # temples as in the approved design (the height is on top, not at the sides)
            d0 = down * 0.85 + np.array([0, 1.0, 0]) * 0.45
            C.add(at(phi, ez + dz), d0, ln, wd, 0.022, 0.9 * cu, free=0.60, bend=0.25 * s, rise=0.004)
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
    groups = [-1] * (len(hf2) - len(C.groups)) + C.groups
    clump = [-1] * (len(hf2) - len(C.clump)) + C.clump
    return dict(co=hco, faces=hf2, uvs=huv, mat=hmat, W=W, landmarks=lm, n_clumps=n_cl, groups=groups, clump=clump)
