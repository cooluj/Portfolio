"""Sculpted anime hair: a scalp shell for the mass plus 18 big, deliberate locks.

The language is the inked hair of JoJo style comics: a few large locks, thick at
the root and tapering to sharp points, swept in one clear flow from a crown
point at the back of the top. Four locks come forward over the hairline and fall
onto the forehead; a lock a side rolls outward and up at the temple and another
at the top of the ear, the curled points of the approved design's wavy mop; two
big rolling locks on top give the height; a lock a side covers the temple in
front of the ear; six wide wedges make the layered back, their points flicking
out at the nape.

Every lock is one smooth surface: its centre line is walked over a smooth
envelope round the head (the scalp shell's outer surface, dilated and blurred,
so it never picks up the ears or the shell's facets), resampled by arc length
and swept with a lens shaped section (a fuller crest, a flatter underside and
narrow side edges). The texture strip gives every lock ink down its two side
edges and one tapered highlight stripe along its upper curve. The stripe sits on
whichever side of the crest faces the figure's key light (upper left, from the
viewer), so every lock catches the light from the same direction. Everything is
skinned to the head bone.
"""
import math

import numpy as np
from mathutils import Vector

import geom
import mh
from geom import smoothstep
from hair import landmarks, hairline_z
from textures import HAIR_BANDS, HAIR_STRIPE_THETA

HAIR_U0, HAIR_U1 = 0.5, 0.75     # atlas strip for the hair (u range)
HAIR_PAD = 8 / 1024.0            # keep clear of the strip edges so filtering never reaches the palette
SIDES = 12                       # section vertices round each lock
SHELL_UV = (HAIR_U0 + HAIR_PAD + 0.012, 0.012)   # the root band of the hair strip
# the figure's key light in model space (the shader's view space key, upper left from the viewer,
# with the figure facing the camera): his right (-x), toward the front (-y) and up
KEY = np.array([-0.62, -0.58, 0.52]) / np.linalg.norm([-0.62, -0.58, 0.52])


def col_u(k):
    """u of section position k (0..SIDES, fractional allowed) in the hair strip."""
    return HAIR_U0 + HAIR_PAD + (HAIR_U1 - HAIR_U0 - 2 * HAIR_PAD) * k / SIDES


def env_thickness(height, phi):
    """Hair mass thickness over the skull: thin at the hairline, taller over the crown, a little
    fuller over the back; the big locks on top of it carry the rest of the volume."""
    th = 0.018 + 0.046 * smoothstep(0.1, 1.05, height) - 0.006 * smoothstep(1.8, 2.8, phi) * smoothstep(0.6, 1.0, height)
    # close over the sides below the crown, so the width stays near the temples
    side = smoothstep(0.7, 1.3, phi) * (1.0 - smoothstep(2.2, 2.8, phi)) * (1.0 - smoothstep(0.55, 0.95, height))
    return th * (1.0 - 0.45 * side)


def _shell(ctx, lm):
    co = ctx["co"][:mh.BODY_VERTS]
    faces = [vi for g, vi, _ in ctx["faces"] if g == "body"]
    hz = hairline_z(lm, co[:, 0], co[:, 1])
    on = lm["head_dom"] & (co[:, 2] > hz)
    fmask = [all(on[v] for v in f) for f in faces]
    sc, sf, _, _ = geom.submesh(co, faces, fmask)
    bnd = geom.boundary_verts(len(sc), sf)
    # the face mask leaves a stepped edge: lay the boundary onto the hairline curve itself (it is
    # where the painted hairline band sits), sliding each edge vertex over the skin
    hmask = [all(lm["head_dom"][v] for v in f) for f in faces]
    hc, hf, _, _ = geom.submesh(co, faces, hmask)
    skin = geom.bvh(hc, hf)
    for v in np.nonzero(bnd)[0]:
        x, y = sc[v, 0], sc[v, 1]
        zt = float(hairline_z(lm, np.array([x]), np.array([y]))[0]) + 0.001
        sc[v] = np.array(skin.find_nearest(Vector((x, y, zt)))[0])
    sc = geom.laplacian(sc, sf, 3, 0.5, pin=bnd)
    sc = np.array([skin.find_nearest(Vector(p))[0] for p in sc])
    n = geom.vertex_normals(sc, sf)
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
    shell = geom.taubin(shell, sf, 6, pin=bnd)
    return sc, sf, n, shell, bnd


def rodrigues(v, axis, ang):
    """v turned by ang (radians, right handed) about the unit axis."""
    c, s = math.cos(ang), math.sin(ang)
    return v * c + np.cross(axis, v) * s + axis * (axis @ v) * (1 - c)


def unit(v):
    return v / max(np.linalg.norm(v), 1e-9)


def sphere_dir(a, e):
    """Direction from the head centre: azimuth a (0 front, + his left), elevation e (radians)."""
    return np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)])


class Envelope:
    """The outer surface of the hair mass as a smooth radius function round the head centre: the
    farthest of the shell and the skin (ears included) along each direction, dilated and blurred,
    so a lock walked over it follows one clean curve."""

    def __init__(self, ctr, shell_tree, skin_tree, na=96, ne=56, e0=-75.0, e1=90.0):
        self.ctr, self.na, self.ne = ctr, na, ne
        self.e0, self.e1 = math.radians(e0), math.radians(e1)
        R = np.zeros((ne, na))
        for j in range(ne):
            e = self.e0 + (self.e1 - self.e0) * j / (ne - 1)
            for i in range(na):
                d = sphere_dir(2 * math.pi * i / na - math.pi, e)
                r_sh = self._far(shell_tree, d)
                r_sk = self._far(skin_tree, d)
                R[j, i] = max(r_sh or 0.0, (r_sk + 0.005) if r_sk else 0.0)
        # fill the rare misses from the row above, then dilate and blur (azimuth wraps)
        for j in range(ne - 2, -1, -1):
            R[j][R[j] == 0] = R[j + 1][R[j] == 0]
        D = R.copy()
        for dj in (-1, 0, 1):
            for di in (-1, 0, 1):
                D = np.maximum(D, np.roll(np.pad(R, ((1, 1), (0, 0)), mode="edge")[1 + dj:ne + 1 + dj], di, axis=1))
        for _ in range(4):
            D = 0.25 * np.roll(D, 1, axis=1) + 0.5 * D + 0.25 * np.roll(D, -1, axis=1)
            P = np.pad(D, ((1, 1), (0, 0)), mode="edge")
            D = 0.25 * P[:-2] + 0.5 * P[1:-1] + 0.25 * P[2:]
        self.R = D

    def _far(self, tree, d):
        o, last, dv = Vector(self.ctr), None, Vector(d)
        for _ in range(8):
            h = tree.ray_cast(o, dv, 0.3)
            if h[0] is None:
                break
            last = h[0]
            o = h[0] + dv * 1e-4
        return None if last is None else (np.array(last) - self.ctr) @ d

    def radius(self, d):
        a = math.atan2(d[0], -d[1])
        e = math.asin(max(-1.0, min(1.0, d[2])))
        x = (a + math.pi) / (2 * math.pi) * self.na
        y = (e - self.e0) / (self.e1 - self.e0) * (self.ne - 1)
        y = max(0.0, min(self.ne - 1.001, y))
        i0, j0 = int(math.floor(x)), int(math.floor(y))
        fx, fy = x - i0, y - j0
        i0 %= self.na
        i1 = (i0 + 1) % self.na
        r0 = self.R[j0, i0] * (1 - fx) + self.R[j0, i1] * fx
        r1 = self.R[j0 + 1, i0] * (1 - fx) + self.R[j0 + 1, i1] * fx
        return r0 * (1 - fy) + r1 * fy

    def point(self, d, lift):
        return self.ctr + d * (self.radius(d) + lift)


def lens(theta, w, t_up, t_dn):
    """Section point (side, up) at angle theta: a fuller crest, a flatter underside, narrow edges."""
    s = math.sin(theta)
    t = t_up if s >= 0 else t_dn
    return 0.5 * w * math.cos(theta), 0.5 * t * s * (0.55 + 0.45 * abs(s))


def profile(s, body=0.32):
    """Width along the lock: it swells from the root to its full body, then tapers in one long
    convex curve to a sharp point at s = 1."""
    grow = 0.78 + 0.22 * smoothstep(0.0, 0.22, s)
    u = min(max((s - body) / (1.0 - body), 0.0), 1.0)
    return grow * (1.0 - u ** 1.6) ** 0.85


class Locks:
    def __init__(self, env):
        self.env = env
        self.mb = geom.MeshBuilder()
        self.n = 0
        self.groups, self.clump, self.lock_verts = [], [], []

    def walk(self, a, e, psi, length, lie, curl, sweep, bend, droop, fall, lift, sink, steps=90):
        """Centre line and outward vector of one lock. It starts at (azimuth a, elevation e) heading
        psi from straight down the meridian (+ turns toward his left), lies on the envelope for the
        first `lie` of its length (bend: a sideways turn spread over that stretch; droop: a pull
        toward the floor), then leaves it: curl rolls the heading outward (radians, negative turns
        it back in), sweep swings it sideways round the outward vector and fall pulls it toward the
        floor."""
        env = self.env
        d = sphere_dir(a, e)
        down_m = np.array([math.sin(a) * math.sin(e), -math.cos(a) * math.sin(e), -math.cos(e)])
        east = np.array([math.cos(a), math.sin(a), 0.0])
        h = unit(math.cos(psi) * down_m + math.sin(psi) * east)
        step = length / steps
        n_lie = max(1, int(round(lie * steps)))
        pts = [env.point(d, -sink)]
        ups = [d.copy()]
        grav = np.array([0.0, 0.0, -1.0])
        for i in range(n_lie):
            s = (i + 1) / steps
            r = env.radius(d) + lift
            ang = step / r
            d2 = unit(d * math.cos(ang) + h * math.sin(ang))
            h = unit(h * math.cos(ang) - d * math.sin(ang))
            d = d2
            h = rodrigues(h, d, bend / n_lie)
            if droop:
                g = grav - d * (grav @ d)
                h = unit(h + droop * g / steps * 10.0)
            h = unit(h - d * (h @ d))
            rise = lift * smoothstep(0.0, 0.22, s / max(lie, 1e-3)) - sink * (1.0 - smoothstep(0.0, 0.18, s))
            pts.append(env.point(d, rise))
            ups.append(d.copy())
        t = unit(pts[-1] - pts[-2])
        o = unit(ups[-1] - t * (ups[-1] @ t))
        n_free = steps - n_lie
        for i in range(n_free):
            ax = unit(np.cross(t, o))
            k = smoothstep(0.0, 0.35, (i + 0.5) / max(n_free, 1))
            # turning about t x o carries t toward o: a positive curl rolls the lock outward
            ang = curl / n_free * k * 1.2
            t, o = rodrigues(t, ax, ang), rodrigues(o, ax, ang)
            t = rodrigues(t, o, sweep / n_free)
            if fall:
                g = grav - t * (grav @ t)
                t = unit(t + g * fall / n_free)
                o = unit(o - t * (o @ t))
            pts.append(pts[-1] + t * step)
            ups.append(o.copy())
        return np.array(pts), np.array(ups)

    def add(self, a, e, psi, length, width, thick, lie=0.6, curl=0.6, sweep=0.0, bend=0.0, droop=0.0,
            fall=0.0, lift=None, sink=0.02, body=0.32, rings=None):
        a, e, psi = math.radians(a), math.radians(e), math.radians(psi)
        bend, sweep, curl = math.radians(bend), math.radians(sweep), math.radians(curl)
        lift = 0.3 * thick if lift is None else lift
        pts, ups = self.walk(a, e, psi, length, lie, curl, sweep, bend, droop, fall, lift, sink)
        # resample by arc length, then relax the line so no kink survives
        seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
        arc = np.concatenate([[0.0], np.cumsum(seg)])
        N = rings or int(min(26, max(16, round(length / 0.0075))))
        ss = np.linspace(0.0, arc[-1], N + 1)
        P = np.array([np.interp(ss, arc, pts[:, k]) for k in range(3)]).T
        U = np.array([np.interp(ss, arc, ups[:, k]) for k in range(3)]).T
        for _ in range(3):
            P[1:-1] = 0.5 * P[1:-1] + 0.25 * (P[:-2] + P[2:])
            U[1:-1] = 0.5 * U[1:-1] + 0.25 * (U[:-2] + U[2:])
        frames = []
        for i in range(N + 1):
            tg = unit(P[min(i + 1, N)] - P[max(i - 1, 0)])
            up = unit(U[i] - tg * (U[i] @ tg))
            side = np.cross(tg, up)
            frames.append((tg, up, side))
        prof = [profile(i / N, body) for i in range(N + 1)]
        # pick the highlight band: the stripe position round the section that best faces the key
        # light over the visible body of the lock
        best, band = -9.0, 0
        for b, th_c in enumerate(HAIR_STRIPE_THETA):
            score = 0.0
            for i in range(N + 1):
                s = i / N
                if not 0.2 <= s <= 0.85:
                    continue
                tg, up, side = frames[i]
                w, t = width * prof[i], thick * max(prof[i], 0.05) ** 0.8
                x0, y0 = lens(th_c - 0.01, w, t, 0.55 * t)
                x1, y1 = lens(th_c + 0.01, w, t, 0.55 * t)
                dt = side * (x1 - x0) + up * (y1 - y0)
                nrm = unit(np.cross(dt, tg))
                xm, ym = lens(th_c, w, t, 0.55 * t)
                if nrm @ (side * xm + up * ym) < 0:
                    nrm = -nrm
                score += nrm @ KEY
            if score > best:
                best, band = score, b
        v0, v1 = HAIR_BANDS[band]
        mb = self.mb
        first = len(mb.co)
        ring_ids = []
        for i in range(N):
            tg, up, side = frames[i]
            w = width * prof[i]
            t = thick * max(prof[i], 0.0) ** 0.8
            ids = []
            for k in range(SIDES):
                x, y = lens(2 * math.pi * k / SIDES, w, t, 0.55 * t)
                ids.append(mb.v(P[i] + side * x + up * y))
            ring_ids.append(ids)
        tip = mb.v(P[N])
        root = mb.v(P[0] - frames[0][0] * 0.002)

        def vv(i):
            return v0 + (v1 - v0) * i / N

        for i in range(N - 1):
            for k in range(SIDES):
                k2 = (k + 1) % SIDES
                mb.f([ring_ids[i][k], ring_ids[i][k2], ring_ids[i + 1][k2], ring_ids[i + 1][k]],
                     [(col_u(k), vv(i)), (col_u(k + 1), vv(i)), (col_u(k + 1), vv(i + 1)), (col_u(k), vv(i + 1))])
                self.groups.append(k // 3)
                self.clump.append(self.n)
        for k in range(SIDES):
            k2 = (k + 1) % SIDES
            mb.f([ring_ids[N - 1][k], ring_ids[N - 1][k2], tip],
                 [(col_u(k), vv(N - 1)), (col_u(k + 1), vv(N - 1)), (col_u(k + 0.5), vv(N))])
            mb.f([ring_ids[0][k2], ring_ids[0][k], root], [SHELL_UV] * 3)
            self.groups += [k // 3, -1]
            self.clump += [self.n, self.n]
        self.lock_verts.append((first, len(mb.co)))
        self.n += 1
        return P


# The layout, drawn from the approved design. Angles in degrees: azimuth a (0 front, + his left),
# elevation e above the head centre's horizontal, heading psi from straight down the meridian
# (+ toward his left). Lengths in metres. Layers are built back to front, each a little higher than
# the one before, so the front locks lie over the top ones and the top ones over the back. A layer
# marked mirror is built for both sides (a, psi, sweep and bend flip for his right).
def L(a, e, psi, length, width, thick, **kw):
    return dict(a=a, e=e, psi=psi, length=length, width=width, thick=thick, **kw)


LAYERS = [
    # the nape: three short wedges under the crown wedges, their points flicking out
    (False, [L(180, 12, 0, 0.115, 0.090, 0.032, lie=0.70, curl=46),
             L(180 - 36, 12, -8, 0.110, 0.086, 0.030, lie=0.70, curl=48, sweep=-10),
             L(180 + 36, 12, 8, 0.110, 0.086, 0.030, lie=0.70, curl=48, sweep=10)]),
    # the upper back: three big wedges from the crown
    (False, [L(180, 64, 0, 0.190, 0.104, 0.038, lie=0.78, curl=40),
             L(180 - 52, 62, -16, 0.180, 0.104, 0.038, lie=0.78, curl=32, sweep=-8, bend=-8),
             L(180 + 52, 62, 16, 0.180, 0.104, 0.038, lie=0.78, curl=32, sweep=8, bend=8)]),
    # over the ears: one lock a side down the side of the head, rolling outward at the top of the ear
    (True, [L(96, 46, 26, 0.140, 0.086, 0.030, lie=0.70, curl=50, sweep=18, bend=4)]),
    # the upper sides: one lock a side from the crown, down over the temple and rolling outward and
    # up into the curled point of the approved design's mop
    (True, [L(60, 72, 8, 0.140, 0.092, 0.038, lie=0.64, curl=96, sweep=4)]),
    # the top: two big rolling locks over the front of the crown, the height of the mop
    (False, [L(-14, 82, -6, 0.130, 0.096, 0.042, lie=0.50, curl=88, sweep=-28),
             L(22, 80, 8, 0.125, 0.092, 0.040, lie=0.50, curl=86, sweep=30)]),
    # the temples: one lock a side falling over the temple in front of the ear, so the hairline
    # never shows there as a hard edge
    (True, [L(74, 40, -6, 0.115, 0.072, 0.028, lie=0.64, curl=8, sweep=-20, fall=0.6)]),
    # the front: four locks over the forehead, coming forward over the hairline and falling onto
    # the forehead to just above the brows, the outer ones hooking to the side at the points
    (False, [L(-38, 58, -16, 0.140, 0.078, 0.030, lie=0.60, curl=24, sweep=-30, fall=0.5),
             L(-11, 62, -4, 0.150, 0.088, 0.032, lie=0.62, curl=14, sweep=-14, fall=0.7),
             L(13, 62, 6, 0.146, 0.086, 0.032, lie=0.62, curl=16, sweep=18, fall=0.7),
             L(40, 58, 18, 0.136, 0.076, 0.030, lie=0.60, curl=24, sweep=32, fall=0.5)]),
]


def build_hair(ctx, seed=11):
    lm = landmarks(ctx)
    sc, sf, n, shell, bnd = _shell(ctx, lm)
    co = ctx["co"][:mh.BODY_VERTS]
    faces = [vi for g, vi, _ in ctx["faces"] if g == "body"]
    hmask = [all(lm["head_dom"][v] for v in f) for f in faces]
    hc, hf, _, _ = geom.submesh(co, faces, hmask)
    yc, ez = lm["yc"], lm["eye_z"]
    ctr = np.array([0.0, yc, ez + 0.02])
    env = Envelope(ctr, geom.bvh(shell, sf), geom.bvh(hc, hf))

    locks = Locks(env)
    mb = locks.mb
    base = mb.extend(shell, sf, [[SHELL_UV] * len(f) for f in sf])
    for loop in geom.boundary_loops(sf):
        inner = [mb.v(sc[v] - n[v] * 0.002) for v in loop]
        m = len(loop)
        for i in range(m):
            a, b = base + loop[i], base + loop[(i + 1) % m]
            mb.f([a, b, inner[(i + 1) % m], inner[i]], [SHELL_UV] * 4)
    n_shell_verts = len(mb.co)
    n_shell_faces = len(mb.faces)

    for li, (mirror, specs) in enumerate(LAYERS):
        for spec in specs:
            for sgn in ((1, -1) if mirror else (1,)):
                k = dict(spec)
                for key in ("a", "psi", "sweep", "bend"):
                    k[key] = sgn * k.get(key, 0.0)
                locks.add(k.pop("a"), k.pop("e"), k.pop("psi"), k.pop("length"), k.pop("width"), k.pop("thick"),
                      lift=0.3 * spec["thick"] + 0.0025 * li, **k)
    hco, hf2, huv, hmat = mb.arrays()
    W = np.zeros((len(hco), len(ctx["bones"])))
    W[:, ctx["bones"].index("head")] = 1.0
    groups = [-1] * n_shell_faces + locks.groups
    clump = [-1] * n_shell_faces + locks.clump
    # occlusion for the hair is set, not baked: the shell under the locks always takes the cool
    # shadow tone (so the gaps between locks read as depth), the locks are shaded by the key only
    ao = np.ones(len(hco))
    ao[:n_shell_verts] = 0.0
    return dict(co=hco, faces=hf2, uvs=huv, mat=hmat, W=W, landmarks=lm, n_clumps=locks.n, groups=groups,
                clump=clump, ao=ao)
