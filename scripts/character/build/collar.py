"""Camp collar: a clean folded band around the shirt's neckline.

The cut neckline of the shirt is jagged (it follows mesh faces), so the
collar follows a smoothed copy of it: resampled by angle around the neck,
relaxed, with the V bottom pinned. The cross-section is a closed loop (stand,
fold, fall lying on the shirt, and its underside), and the fall widens into
pointed lapels at the front.
"""
import math

import numpy as np

import geom
import mh
from garments import Part, surface_sampler
from geom import smoothstep


def neck_curve(c, f, n_samples=72):
    loops = geom.boundary_loops(f)
    L = max(loops, key=lambda L: c[L, 2].mean())
    P = c[L]
    cen = np.array([0.0, P[:, 1].mean(), 0.0])
    ang = np.arctan2(P[:, 0], -(P[:, 1] - cen[1]))  # 0 at the front (V), +x is his left
    # the curve runs from the V bottom on his left, round the back, to the V bottom on his right
    t = np.where(ang >= 0, ang, ang + 2 * math.pi)  # 0..2pi starting at the front, going to his left
    order = np.argsort(t)
    t, P = t[order], P[order]
    zb = P[:, 2].min()
    vbot = P[np.argmin(P[:, 2])]
    ts = np.linspace(0.0, 2 * math.pi, n_samples)
    out = []
    for tt in ts:
        d = np.abs((t - tt + math.pi) % (2 * math.pi) - math.pi)
        w = np.exp(-(d / 0.12) ** 2)
        out.append((P * w[:, None]).sum(0) / w.sum())
    out = np.array(out)
    out[0] = out[-1] = vbot
    for _ in range(30):
        mid = 0.5 * (out[:-2] + out[2:])
        out[1:-1] += 0.5 * (mid - out[1:-1])
    out[0] = out[-1] = vbot
    return out, ts


def build_collar(ctx, shirt):
    c, f = np.asarray(shirt.co), shirt.faces
    cast, nearest = surface_sampler(c, f)
    curve, ts = neck_curve(c, f)
    m = len(curve)
    rows = [[] for _ in range(9)]
    for i in range(m):
        p = curve[i]
        q, n = nearest(p)
        n = n / np.linalg.norm(n)
        tg = curve[min(i + 1, m - 1)] - curve[max(i - 1, 0)]
        tg /= np.linalg.norm(tg)
        a = np.cross(n, tg)
        radial = np.array([p[0], p[1] - curve[:, 1].mean(), 0.0])
        if a @ radial < 0:
            a = -a
        # lapels: near both ends of the curve the fall turns down toward the V
        e = min(i, m - 1 - i) / (m - 1)          # 0 at the V, 0.5 at the back
        lap = smoothstep(0.16, 0.0, e)
        a = a + np.array([0, 0, -1.4]) * lap
        a = a - n * (a @ n)
        a /= np.linalg.norm(a)
        back = smoothstep(0.30, 0.48, e)
        stand = 0.006 + 0.016 * back
        w = 0.036 + 0.010 * smoothstep(0.35, 0.15, e) + 0.026 * lap
        up = np.array([0, 0, 1.0]) - n * n[2]
        up /= max(np.linalg.norm(up), 1e-6)
        r0 = p - n * 0.003
        r1 = p + n * 0.006 + up * stand
        q2, n2 = nearest(p + a * w * 0.5)
        q3, n3 = nearest(p + a * w)
        r2 = q2 + n2 * (0.010 + 0.004 * back)
        r3 = q3 + n3 * 0.0045
        r3u = q3 + n3 * 0.0018
        r2u = q2 + n2 * (0.006 + 0.003 * back)
        r1u = p + n * 0.002 + up * (stand - 0.003)
        r0u = p - n * 0.006
        q2b, n2b = nearest(p + a * w * 0.86)
        r2b = q2b + n2b * (0.0065 + 0.002 * back)
        for r, pt in zip(rows, (r0, r1, r2, r2b, r3, r3u, r2u, r1u, r0u)):
            r.append(pt)
    mb = geom.MeshBuilder()
    idx = [[mb.v(p) for p in r] for r in rows]
    nr = len(rows)
    # rows: 0 r0, 1 r1, 2 r2, 3 r2b, 4 r3, 5 r3u, 6 r2u, 7 r1u, 8 r0u. The outer rim of the
    # fall (r2b to r3u) is inked so the collar reads against the shirt of the same colour.
    ink_bands = {3, 4}
    for j in range(nr):
        j2 = (j + 1) % nr
        for i in range(m - 1):
            mb.f([idx[j][i], idx[j][i + 1], idx[j2][i + 1], idx[j2][i]], mat=1 if j in ink_bands else 0)
    # close both lapel tips
    for i in (0, m - 1):
        ring = [idx[j][i] for j in range(nr)]
        mb.f(ring if i == 0 else ring[::-1], mat=1)
    co, faces, uvs, mat = mb.arrays()
    W = mh.transfer_weights(co, c, shirt.W, k=3)
    return Part("Collar", co, faces, uvs, mat, W, ["Collar", "Ink"])
