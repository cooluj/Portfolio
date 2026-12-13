"""Shoe last and cuff lining."""

import numpy as np

from features import normals
from model import mix, smooth, unit


def shoes(p, n, uv, c, j, w, f, cut, orig):
    # Build a rounded last at the forefoot. All stations must be monotone along +Z.
    ok = np.isin(cut, [26, 32])
    for side, group in [(1, 26), (-1, 32)]:
        a = cut == group
        for st, depth, centre, width, base, oldcenter, oldwidth in [
            (0.404286, 0.163, 0.202, 0.064, 0.001, 0.20185, 0.06415),
            (0.435143, 0.18, 0.200, 0.061, 0.0033, 0.1949, 0.0568),
            (0.466, 0.194, 0.198, 0.054, 0.006, 0.19016, 0.0441),
            (0.4756, 0.205, 0.197, 0.042, 0.009, 0.20094, 0.05193),
            (0.4828, 0.212, 0.196, 0.024, 0.011, 0.20094, 0.02794),
            (0.49, 0.215, 0.196, 0.005, 0.012, 0.20094, 0.00665),
        ]:
            k = a & (np.abs(orig[:, 0] - st) < 0.001)
            if not k.any():
                continue
            q = p[k].copy()
            slope = (q[:, 1] - q[:, 1].min()) / (q[:, 1].max() - q[:, 1].min())
            q[:, 0] = side * centre + (q[:, 0] - side * oldcenter) * width / oldwidth
            q[:, 2] = depth - (slope**4) * smooth(0.178, 0.217, depth) * 0.003
            q[:, 1] = base + slope * (0.077 - 0.013 * smooth(0.166, 0.215, depth) - base)
            if st == 0.49:
                q[:, 0] = side * centre + (q[:, 0] - side * centre) * 0.16
            p[k] = q
            c[k, :3] = np.maximum(c[k, :3], 50020)
        # planar mapping for only the toe and heel end triangles, strip for the rest
        uv[a, 1] = (1256 + (orig[a, 1] * 1024 - 616) * 144 / 189) / 1536
        cap = (
            a
            & ((orig[:, 0] > 0.489) | (orig[:, 0] < 0.0101))
            & np.isclose(orig[:, 1], 0.71, atol=0.001)
        )
        uv[cap, 0] = 0.461
        uv[cap, 1] = (1393 - 61 * smooth(0.012, 0.045, p[cap, 1])) / 1536
        # top of the shoe rises into the cuff
        p[a, 1] += 0.029 * smooth(0.05, 0.118, p[a, 1]) * smooth(0.144, 0.018, p[a, 2])
        lace = np.isin(cut, range(group + 1, group + 6))
        p[lace, 1] += 0.029 * smooth(0.05, 0.118, p[lace, 1]) * smooth(0.144, 0.018, p[lace, 2])
        p[lace, 0] = side * 0.201 + (p[lace, 0] - side * 0.201) * 1.28
        p[lace, 1] += 0.002
        c[lace, :3] = 55000
    # merge normals at the toe and UV cut, including the duplicate cap rim
    ia = np.flatnonzero(ok)
    verts, inv = np.unique(p[ia].round(6), axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    table = np.zeros(len(p), int)
    table[ia] = inv
    tri = table[f[ok[f].all(1)]]
    ns = normals(verts, tri)
    n[ia] = ns[inv]


def linings(p, n, uv, c, j, w, f, cut):
    lin = []
    for g in [9, 11]:
        h = (cut == g) & (p[:, 1] < 0.135)
        # Get the bottom perimeter by removing the duplicate rim positions
        ring = np.flatnonzero(h)
        mid = np.array([-0.201 if g == 9 else 0.201, 0.0, 0.025])
        th = np.arctan2(p[ring, 0] - mid[0], p[ring, 2] - mid[2])
        rr = np.linalg.norm((p[ring] - mid)[:, [0, 2]], axis=1)
        chosen = []
        for a in np.linspace(-np.pi, np.pi, 22, endpoint=False):
            dist = abs(np.angle(np.exp(1j * (th - a))))
            chosen.append(ring[(p[ring, 1] + 0.26 * dist - 0.27 * rr).argmin()])
        chosen = list(dict.fromkeys(chosen))
        num = len(chosen)
        a = np.arange(num)
        b = (a + 1) % num
        mid[1] = 0.14
        orig = p[chosen]
        ring = mix(mid, orig, 0.98)
        top = mix(mid, orig, 0.34)
        top[:, 1] = 0.145
        pos = np.vstack([ring, top])
        co = np.full((len(pos), 4), 20000)
        co[:, 3] = 65535
        tex = np.tile([0.288, 0.984], (len(pos), 1))
        faces = np.column_stack([a, a + num, b, b, a + num, b + num]).reshape(-1, 3)
        norm = unit(mid - pos)
        lin.append([pos, norm, tex, co, j[chosen * 2], w[chosen * 2], faces])
    return lin
