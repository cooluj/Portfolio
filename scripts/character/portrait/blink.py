"""A sliding upper lid fitted to the exposed part of each cornea. Only the small eyes mesh morphs."""

import numpy as np

from features import join, ramp, rgb
from model import smooth, unit


def front(data, x, y):
    p, _n, u, _c, _j, _w, f = data
    pts = p[f] * 1e3
    ok = (
        (pts[:, :, 0].max(1) > x.min())
        & (pts[:, :, 0].min(1) < x.max())
        & (pts[:, :, 1].max(1) > y.min())
        & (pts[:, :, 1].min(1) < y.max())
        & (pts[:, :, 2].max(1) > 109)
    )
    out = np.full_like(x, -999.0)
    for a, b, d in pts[ok]:
        inside = (
            (x >= min(a[0], b[0], d[0]))
            & (x <= max(a[0], b[0], d[0]))
            & (y >= min(a[1], b[1], d[1]))
            & (y <= max(a[1], b[1], d[1]))
        )
        b = b - a
        d = d - a
        det = b[0] * d[1] - b[1] * d[0]
        if abs(det) < 1e-10 or not inside.any():
            continue
        X = x[inside] - a[0]
        Y = y[inside] - a[1]
        u = (X * d[1] - Y * d[0]) / det
        v = (Y * b[0] - X * b[1]) / det
        hit = (u >= -0.0001) & (v >= -0.0001) & (u + v <= 1.0001)
        out[inside] = np.maximum(out[inside], np.where(hit, a[2] + b[2] * u + d[2] * v, -999.0))
    return out


def blink(m):
    eye = m.prim(0)
    skin = m.prim(1)
    x = np.arange(10.0, 49.0, 0.18)
    y = np.arange(1675.0, 1696.0, 0.125)
    xx, yy = np.meshgrid(x, y)
    ze = front(eye, xx, yy)
    zs = front(skin, xx, yy)
    ok = (ze > zs - 0.07) & (ze > 119)
    cols = ok.sum(0) > 1
    x = x[cols]
    y0 = np.where(ok, yy, np.inf).min(0)[cols]
    y1 = np.where(ok, yy, -np.inf).max(0)[cols]
    z = ze[:, cols]
    extras = [eye]
    deltas = [np.zeros_like(eye[0])]
    for sg in [-1, 1]:
        idx = np.rint(np.linspace(0, len(x) - 1, 22)).astype(int)
        xs = x[idx]
        low = y0[idx] - 1.26
        high = y1[idx] + 1.32
        height = np.array([0.0, 0.065, 0.132, 0.25, 0.49, 0.78, 1.0])
        xc = np.tile(xs, (len(height), 1))
        xc[:, 0] -= 0.72
        xc[:, -1] += 0.75
        yc = low[None, :] + (high - low)[None, :] * height[:, None]
        top = high[None, :] + 0.28 * height[:, None]
        zc = np.tile(z[:, idx].max(0) + 0.52, (len(height), 1)) - 0.038 * (yc - 1684.0) ** 2
        zc[:2] += 0.36
        xo = xc * sg
        opened = np.stack([xo, top, zc - 0.46], -1)
        closed = np.stack([xo, yc, zc + 0.4], -1)
        ij = np.arange(xc.size).reshape(xc.shape)
        a, b, d, e = [s.flatten() for s in [ij[:-1, :-1], ij[:-1, 1:], ij[1:, 1:], ij[1:, :-1]]]
        tri = np.stack([a, b, d, a, d, e], 1).reshape(-1, 3)
        if sg < 0:
            tri = tri[:, ::-1]
        v = opened.reshape(-1, 3) / 1e3
        joints = np.zeros((len(v), 4), int)
        joints[:, 0] = m.bn["head"]
        weights = np.zeros_like(joints)
        weights[:, 0] = 1
        norm = unit(np.column_stack([v[:, 0] * 7.3, np.full(len(v), -0.04), np.ones(len(v))]))
        uv = (
            np.stack(
                [
                    (xc - xs.min()) / (xs.max() - xs.min()) * 111 + 884,
                    np.broadcast_to(985 - height[:, None] * 132, yc.shape),
                ],
                axis=2,
            ).reshape(-1, 2)
            / 1024
        )
        extras.append([v, norm, uv, None, joints, weights, tri])
        deltas.append((closed - opened).reshape(-1, 3) / 1000)
    m.setprim(0, join(*extras))
    # Keep the eye shader and its existing material. The lid occupies an unused corner of the atlas.
    skinmap = m.image(0)
    y, x = np.mgrid[0:164, 0:156]
    h = (151 - y) / 132
    color = ramp(np.array([163.0, 94.0, 52.0]), [97, 46, 30], smooth(0.0, 0.95, h))
    color = ramp(color, [13, 8, 12], smooth(0.23, 0.14, h))
    skinmap.paste(rgb(color), (868, 834))
    m.setimage(0, skinmap, optimize=True)
    delta = np.vstack(deltas)
    ai = m.add(delta, "VEC3")
    m.g["accessors"][ai].update(min=delta.min(0).tolist(), max=delta.max(0).tolist())
    mesh = m.g["meshes"][0]
    mesh.update(weights=[0.0], extras={"targetNames": ["Blink"]})
    mesh["primitives"][0]["targets"] = [{"POSITION": ai}]
    for a in m.g["animations"]:
        if a["name"] != "idle":
            continue
        times = [0.0]
        v = [0.0]
        for t in [1.365, 4.837]:
            times.extend(t + np.array([-0.082, -0.046, -0.013, 0.022, 0.065, 0.128]))
            v.extend([0, 0.36, 1, 1, 0.47, 0])
        times.append(6.0)
        v.append(0.0)
        a["channels"].append(
            {"sampler": len(a["samplers"]), "target": {"node": m.byn["Eyes"], "path": "weights"}}
        )
        a["samplers"].append(
            {
                "input": m.add(times, "SCALAR"),
                "output": m.add(v, "SCALAR"),
                "interpolation": "LINEAR",
            }
        )
