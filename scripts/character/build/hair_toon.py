"""Sculpted manga hair: a scalp shell for the mass plus big curled clumps.

Each clump is a soft, rounded lock whose spine turns into a loose C-curl
with a rounded end (softer than inked comic hair, closer to the reference). The layout follows the
approved design: a fringe of curls on the forehead, volume on the crown,
hooked curls flaring out over the ears and a curled nape. Everything is
skinned to the head bone.
"""
import math
import random

import numpy as np
from mathutils import Vector

import geom
import mh
from geom import smoothstep
from hair import landmarks, hairline_z

HAIR_U0, HAIR_U1 = 0.5, 0.75     # atlas strip for the hair (u range)
SHELL_UV = (0.53, 0.02)          # a dark texel of the hair strip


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
    th = 0.022 + 0.028 * smoothstep(0.1, 1.0, height) + 0.016 * smoothstep(0.8, 2.2, phi)
    th = 0.004 + (th - 0.004) * taper
    shell = sc + n * th[:, None]
    shell = geom.taubin(shell, sf, 4, pin=bnd)
    return sc, sf, n, shell, bnd, ring


class Clumps:
    def __init__(self):
        self.mb = geom.MeshBuilder()

    def add(self, root, d0, nn, length, width, thick, curl, curl_axis=None, twist=0.0, segs=7, sink=0.012,
            lift=0.25):
        """One blade. d0: start heading (unit), nn: outward normal at the root.

        curl: total turn (radians) about curl_axis (default: d0 x nn, so a
        positive curl rolls the tip outward, away from the head)."""
        mb = self.mb
        # softer, fuller locks: looser curls, a little wider, rounded ends
        curl *= 0.74
        width *= 1.12
        thick *= 1.1
        d0 = np.asarray(d0, float) / np.linalg.norm(d0)
        nn = np.asarray(nn, float) / np.linalg.norm(nn)
        if curl_axis is None:
            curl_axis = np.cross(d0, nn)
        curl_axis = np.asarray(curl_axis, float)
        curl_axis /= np.linalg.norm(curl_axis)
        # start a little lifted off the surface
        h = d0 * math.cos(lift) + nn * math.sin(lift)
        h /= np.linalg.norm(h)
        pts = [np.asarray(root, float) - nn * sink]
        heads = []
        step = length / segs
        for i in range(segs):
            s = (i + 0.5) / segs
            ang = curl * s ** 1.6
            R = geom.rot_matrix(curl_axis, ang)
            hd = R @ h
            heads.append(hd)
            pts.append(pts[-1] + hd * step)
        pts = np.array(pts)
        rings = []
        sides = 6
        for i in range(segs + 1):
            s = i / segs
            tg = pts[min(i + 1, segs)] - pts[max(i - 1, 0)]
            tg /= np.linalg.norm(tg)
            up = nn - tg * (nn @ tg)
            if np.linalg.norm(up) < 1e-4:
                up = curl_axis
            up /= np.linalg.norm(up)
            side = np.cross(tg, up)
            side /= np.linalg.norm(side)
            if twist:
                R = geom.rot_matrix(tg, twist * s)
                side, up = R @ side, R @ up
            w = width * (0.75 + 0.25 * math.sin(min(s * 2.2, 1.0) * math.pi / 2)) * (0.3 + 0.7 * (1 - s ** 2.2))
            t = thick * (0.35 + 0.65 * (1 - s ** 2.0))
            w = max(w, 0.006)
            t = max(t, 0.004)
            # rounded section, so the locks read as soft hair rather than blades
            shape = [(1.0, 0.0), (0.58, 0.96), (-0.58, 0.96), (-1.0, 0.0), (-0.58, -0.9), (0.58, -0.9)]
            ids = [mb.v(pts[i] + side * a * w * 0.5 + up * b * t * 0.5) for a, b in shape]
            rings.append(ids)
        for i in range(segs):
            for k in range(sides):
                k2 = (k + 1) % sides
                uv = [(HAIR_U0 + (HAIR_U1 - HAIR_U0) * (k / sides), 0.02 + 0.96 * i / segs),
                      (HAIR_U0 + (HAIR_U1 - HAIR_U0) * ((k + 1) / sides), 0.02 + 0.96 * i / segs),
                      (HAIR_U0 + (HAIR_U1 - HAIR_U0) * ((k + 1) / sides), 0.02 + 0.96 * (i + 1) / segs),
                      (HAIR_U0 + (HAIR_U1 - HAIR_U0) * (k / sides), 0.02 + 0.96 * (i + 1) / segs)]
                mb.f([rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]], uv)
        tip = mb.v(pts[-1] + (pts[-1] - pts[-2]) * 0.18)
        for k in range(sides):
            k2 = (k + 1) % sides
            mb.f([rings[segs][k], rings[segs][k2], tip],
                 [(HAIR_U0 + 0.04, 0.98), (HAIR_U0 + 0.05, 0.98), (HAIR_U0 + 0.045, 0.99)])
        # cap the root (hidden in the shell, but keeps the blade closed)
        return pts


def build_hair(ctx, seed=11):
    rng = random.Random(seed)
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

    yc, ez, top = lm["yc"], lm["eye_z"], lm["top"]
    ctr = np.array([0.0, yc, ez + 0.02])

    def hit(phi, zz, depth=0.0):
        """Point on the shell at azimuth phi (0 = front, +x = character's left) and height zz."""
        d = np.array([math.sin(phi), -math.cos(phi), 0.0])
        o = np.array([0.0, yc, zz]) + d * 0.4
        h = tree.ray_cast(Vector(o), Vector(-d), 1.0)
        if h[0] is None:
            return None, None
        return np.array(h[0]) - np.array(h[2]) * depth, np.array(h[1])

    def hit_dir(dirv):
        dirv = np.asarray(dirv, float) / np.linalg.norm(dirv)
        o = ctr + dirv * 0.4
        h = tree.ray_cast(Vector(o), Vector(-dirv), 1.0)
        if h[0] is None:
            return None, None
        return np.array(h[0]), np.array(h[1])

    def tangent_down(nn):
        g = np.array([0, 0, -1.0]) - nn * (-nn[2])
        return g / max(np.linalg.norm(g), 1e-6)

    n_cl = 0
    # crown: broad blades sweeping out from the whorl, tips hooking out and up
    for ring_i, (els, cnt, ln) in enumerate((((30, 44), 14, (0.105, 0.13)), ((50, 64), 10, (0.09, 0.115)))):
        for k in range(cnt):
            a = 2 * math.pi * (k + 0.5 * ring_i) / cnt + rng.uniform(-0.1, 0.1)
            el = math.radians(rng.uniform(*els))
            dirv = np.array([math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el)])
            p, nn = hit_dir(dirv)
            if p is None:
                continue
            out = np.array([math.sin(a), -math.cos(a), 0.0])
            d0 = out - nn * (out @ nn)
            d0 = d0 / np.linalg.norm(d0)
            front = math.cos(a) > 0.6
            if front:
                d0 = d0 + np.array([0, 0, -0.6])
            C.add(p, d0, nn, length=rng.uniform(*ln), width=rng.uniform(0.060, 0.076),
                  thick=rng.uniform(0.024, 0.030), curl=rng.uniform(3.0, 3.8) * (1 if rng.random() < 0.8 else -0.6),
                  lift=0.45, twist=rng.uniform(-0.5, 0.5))
            n_cl += 1
    # fringe: curls falling onto the forehead, each rolling into a loop
    for k in range(9):
        phi = -0.70 + 1.40 * k / 8 + rng.uniform(-0.04, 0.04)
        p, nn = hit(phi, ez + 0.070 + rng.uniform(-0.004, 0.010))
        if p is None:
            continue
        down = tangent_down(nn)
        sidev = np.array([math.cos(phi), math.sin(phi), 0.0]) * (1 if phi >= 0 else -1)
        d0 = down + sidev * rng.uniform(-0.15, 0.4)
        C.add(p + nn * 0.008, d0, nn, length=rng.uniform(0.070, 0.090), width=rng.uniform(0.036, 0.046),
              thick=0.017, curl=rng.uniform(2.6, 3.4), lift=0.2, twist=rng.uniform(-0.6, 0.6))
        n_cl += 1
    # sides: two rows of big hooks flaring out over the ears
    for s in (-1, 1):
        for row, (z0, ph0, cnt) in enumerate(((ez + 0.050, 0.95, 5), (ez + 0.012, 1.20, 5))):
            for k in range(cnt):
                phi = s * (ph0 + 0.25 * k + rng.uniform(-0.05, 0.05))
                zz = z0 - 0.008 * k + rng.uniform(-0.006, 0.006)
                p, nn = hit(phi, zz)
                if p is None:
                    continue
                down = tangent_down(nn)
                outv = np.array([math.sin(phi), -math.cos(phi), 0.0])
                d0 = down * 0.8 + outv * 0.45
                C.add(p, d0, nn, length=rng.uniform(0.090, 0.120), width=rng.uniform(0.050, 0.062),
                      thick=0.021, curl=rng.uniform(2.6, 3.4), lift=0.4, twist=rng.uniform(-0.3, 0.3))
                n_cl += 1
    # back and nape: layered blades flicking out at the tips
    for row, (zz, cnt, ln) in enumerate(((ez + 0.045, 6, 0.12), (ez + 0.000, 6, 0.10), (ez - 0.040, 5, 0.08))):
        for k in range(cnt):
            phi = math.pi + (k - (cnt - 1) / 2) * (1.9 / cnt) + rng.uniform(-0.06, 0.06)
            p, nn = hit(phi, zz)
            if p is None:
                continue
            down = tangent_down(nn)
            C.add(p, down, nn, length=ln * rng.uniform(0.9, 1.1), width=rng.uniform(0.055, 0.068),
                  thick=0.021, curl=rng.uniform(1.6, 2.4), lift=0.35, twist=rng.uniform(-0.4, 0.4))
            n_cl += 1
    hco, hf, huv, hmat = mb.arrays()
    W = np.zeros((len(hco), len(ctx["bones"])))
    W[:, ctx["bones"].index("head")] = 1.0
    return dict(co=hco, faces=hf, uvs=huv, mat=hmat, W=W, landmarks=lm, n_clumps=n_cl)
