"""Sculpt and paint in the existing model's rest space, in millimetres."""

import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import CubicSpline
from scipy.sparse import coo_matrix, csgraph

from model import mix, smooth, unit


def components(p, tri):
    e = tri[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)
    return csgraph.connected_components(
        coo_matrix((np.ones(len(e)), e.T), shape=(len(p), len(p))), directed=False
    )[1]


def normals(p, f):
    n = np.zeros_like(p, dtype=float)
    v = p[f]
    fn = np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0])
    for i in range(3):
        np.add.at(n, f[:, i], fn)
    return unit(n)


def select(data, keep):
    *arr, tri = data
    idx = np.cumsum(keep) - 1
    tri = tri[keep[tri].all(1)]
    return [x[keep].copy() if x is not None else None for x in arr] + [idx[tri]]


def join(*items):
    out = [
        np.concatenate(xs, axis=0) if xs[0] is not None else None for xs in list(zip(*items))[:-1]
    ]
    out.append(
        np.concatenate(
            [
                data[-1] + k
                for data, k in zip(items, np.cumsum([0] + [len(x[0]) for x in items[:-1]]))
            ]
        )
    )
    return out


def curve(coords, n, **kwargs):
    co = np.array(coords)
    d = np.r_[
        0,
        np.cumsum(np.maximum(np.linalg.norm(np.diff(co[:, :2], axis=0), axis=1), 0.00001) ** 0.63),
    ]
    return CubicSpline(d / d[-1], co, bc_type="natural", **kwargs)(np.linspace(0, 1, n))


class Pen:
    def __init__(self, canvas, xf):
        self.d = ImageDraw.Draw(canvas, "RGBA")
        self.xf = xf

    def poly(self, color, pts):
        self.d.polygon([tuple(self.xf(x, y)) for x, y in pts], fill=color)

    def stroke(self, color, *pts):
        v = curve(pts, len(pts) * 7)
        N = unit(np.gradient(v[:, :2], axis=0)[:, ::-1] * [-1, 1])
        D = N * np.maximum(v[:, 2:], 0.02) * 0.5
        self.poly(color, np.r_[v[:, :2] + D, (v[:, :2] - D)[::-1]])

    def dot(self, color, x, y, r, s=None):
        tt = np.linspace(0, 2 * np.pi, 45)
        self.poly(color, zip(x + r * np.cos(tt), y + (s or r) * np.sin(tt)))


def ramp(base, target, weight):
    return mix(base, np.asarray(target), np.clip(weight, 0, 1)[..., None])


def rgb(a):
    return Image.fromarray(np.clip(np.round(a), 0, 255).astype("u1"))


def skinuv(x, y):
    return (512 + x * 4.8, np.interp(y, [1350, 1470, 1570, 1745, 1800], [1006, 953, 812, 24, 8]))


def face_sheet():
    v, u = np.mgrid[0:1024, 0:1024].astype(float) + 0.5
    x = (u - 512) / 4.8
    d = abs(x)
    y = np.interp(v, [8, 24, 812, 953, 1006], [1800, 1745, 1570, 1470, 1350])

    def ell(h, k, w, t):
        return np.exp(-(((d - h) / w) ** 2) - ((y - k) / t) ** 2)

    a = np.full((*x.shape, 3), [185.0, 119.0, 72.0])
    a = ramp(a, [201, 135, 83], 0.9 * ell(12, 1651, 47, 56))
    a = ramp(a, [132, 66, 38], smooth(41, 78, d) * 0.57 + ell(11, 1700, 55, 25) * 0.56)
    a = ramp(a, [156, 69, 46], 0.36 * ell(42, 1662, 17, 10))
    a = ramp(a, [238, 171, 109], 0.47 * ell(32, 1666, 14, 5) + 0.42 * ell(0, 1596, 15, 5))
    a = ramp(
        a,
        [100, 46, 31],
        0.64 * ell(26, 1693, 23, 11) + 0.55 * ell(12, 1689, 9, 12) + 0.6 * ell(27, 1679, 16, 5),
    )
    a = ramp(
        a,
        [88, 37, 27],
        0.22 * ell(9, 1650, 5, 18) + 0.62 * ell(0, 1640, 11, 3.5) + 0.5 * ell(0, 1609, 15, 4),
    )
    a = ramp(a, [236, 166, 101], 0.72 * ell(0, 1669, 4, 19) + 0.82 * ell(0, 1650, 6, 5))
    a = ramp(
        a,
        [124, 65, 38],
        0.88 * smooth(1593, 1577, y) * smooth(1515, 1568, y) + 0.24 * ell(0, 1468, 16, 10),
    )
    a = ramp(a, [222, 153, 96], ell(19, 1485, 14, 16) * 0.5)
    im = rgb(a)
    for s in (-1, 1):
        p = Pen(im, lambda x, y, s=s: skinuv(s * x, y))
        ink = (17, 12, 17)
        # Tapered, asymmetric brows and upper eyelid
        r = 0.77 if s == 1 else -0.23
        p.stroke(
            (76, 34, 24, 128),
            (6, 1691, 0.3),
            (15, 1698, 5),
            (32, 1702 + r, 7),
            (47, 1699, 3),
            (51, 1695, 0.1),
        )
        p.stroke(
            ink,
            (5.6, 1693.5, 1.3),
            (10, 1695, 7.8),
            (21, 1699, 8.7),
            (33, 1702 + r, 7.6),
            (44, 1700, 5.4),
            (52, 1697, 0.45),
        )
        p.stroke((50, 33, 31), (10, 1699, 0.2), (23, 1703, 1), (37, 1704 + r, 0.1))
        for k in range(4):
            p.stroke(
                ink,
                (8 + k * 2.7, 1694.1 + k * 0.71, 0.22),
                (7 + k * 3.6, 1697.6 + k * 0.78, 1.2),
                (6.5 + k * 3.4, 1697 + k * 0.99, 0.16),
            )
            p.stroke(
                ink,
                (35 + 1.8 * k, 1704 + r, 0.12),
                (45 + k * 0.96, 1702 - k, 0.87),
                (50 + k, 1698 - k * 0.9, 0.1),
            )
        p.stroke(
            (43, 19, 16),
            (11, 1688, 0.1),
            (18, 1694, 1.05),
            (29, 1695, 1.1),
            (39, 1694, 1),
            (46, 1690, 0.1),
        )
        p.stroke((222, 155, 93), (12, 1685, 0.15), (24, 1693, 1.2), (34, 1693, 0.12))
        p.stroke(
            ink,
            (11.1, 1681.3, 0.25),
            (15.5, 1685.3, 1.9),
            (22, 1689.85, 3.6),
            (29, 1691.0, 4.1),
            (36, 1689.9, 3.65),
            (41.8, 1687.25, 2.9),
            (44, 1686.25, 1.3),
            (47, 1686.8, 0.1),
        )
        p.poly(
            ink,
            [
                (37, 1688.5),
                (41.8, 1685),
                (44, 1686),
                (47, 1686.9),
                (45, 1687.4),
                (43, 1688.1),
                (44, 1689),
                (41, 1689.5),
            ],
        )
        p.stroke(
            (44, 18, 15),
            (14, 1680.9, 0.1),
            (20, 1679.2, 0.4),
            (29, 1678.5, 1.18),
            (37, 1679.4, 1.5),
            (42, 1682.0, 1.65),
            (45, 1686, 0.4),
        )
        p.stroke((91, 41, 22), (18, 1675, 0.1), (30, 1674.6, 0.68), (41, 1678, 0.1))
        p.stroke((232, 163, 95), (25, 1677.2, 0.16), (34, 1677.5, 0.94), (39, 1678.8, 0.15))
        p.stroke((80, 40, 22, 171), (45, 1679.4, 0.15), (49, 1680.6, 0.71), (52, 1682, 0.15))
        p.stroke((112, 52, 34, 139), (56, 1661, 0.16), (51, 1654, 1.1), (43, 1645, 0.12))
        for i in range(5):
            p.stroke(
                (113, 55, 30, 140),
                (37 + i * 2, 1673 + i * 0.42, 0.05),
                (38.3 + i * 2, 1671.5 + i * 0.51, 0.55),
                (41 + i * 2, 1669.5 + i * 0.6, 0.1),
            )
        # nose planes, wing, nostril
        p.stroke(
            (96, 46, 25, 166),
            (9, 1640, 0.3),
            (13.1, 1642, 1.05),
            (14, 1646, 0.65),
            (12.5, 1649, 0.13),
        )
        p.stroke(
            (64, 28, 18),
            (2.5, 1639.4, 0.1),
            (5.6, 1641.3, 1.9),
            (8.1, 1641.5, 1.55),
            (10.5, 1640.8, 0.2),
        )
        p.stroke((52, 26, 18), (4, 1639.8, 0.1), (6.4, 1640.7, 1.3), (9.4, 1640.8, 0.23))
        p.stroke((248, 175, 108), (9, 1646, 0.2), (11, 1646.3, 0.91), (12.6, 1645, 0.1))
        p.stroke((84, 37, 24, 97), (12.5, 1639, 0.2), (15.8, 1636, 0.4), (19, 1630, 0.1))
        # ear interior, jaw and clavicles
        p.stroke(
            (83, 36, 24, 180),
            (80, 1641, 0.1),
            (77, 1657, 6),
            (83, 1673, 5),
            (89, 1667, 2),
            (86, 1656, 0.1),
        )
        p.stroke(
            (230, 155, 93, 190), (77, 1650, 0.2), (80, 1669, 2), (86, 1671, 1.2), (88, 1668, 0.1)
        )
        p.stroke(
            (39, 17, 13, 180),
            (1, 1581, 0.3),
            (15, 1583, 1.1),
            (29, 1589, 1.4),
            (44, 1599, 1.8),
            (52, 1611, 0.1),
        )
        p.stroke(
            (75, 39, 24, 144), (51, 1582, 0.2), (36, 1548, 3.4), (24, 1511, 1.8), (11, 1480, 0.21)
        )
        p.stroke((226, 155, 99, 167), (31, 1543, 0.4), (23, 1514, 5), (14, 1493, 0.2))
        p.stroke(
            (76, 40, 25, 178), (5, 1468, 0.15), (23, 1478, 2.5), (50, 1479, 1.1), (76, 1485, 0.2)
        )
        p.stroke((242, 175, 109, 164), (10, 1471, 0.1), (27, 1482, 1.6), (54, 1481, 0.2))
    p = Pen(im, skinuv)
    p.stroke(
        (112, 54, 27, 181),
        (11, 1685, 0.1),
        (6, 1677, 1.1),
        (5, 1668, 1.3),
        (7, 1657, 0.8),
        (8, 1651, 0.1),
    )
    p.stroke((248, 188, 130, 189), (-2.5, 1681, 0.2), (-2, 1669, 1.9), (-2.4, 1656, 0.3))
    p.stroke((255, 199, 139), (-5, 1649, 0.1), (-1, 1650, 1.95), (4, 1649, 0.15))
    p.stroke((100, 48, 28), (-5, 1640, 0.3), (-1, 1638.4, 1.2), (4, 1640, 0.3))
    p.stroke(
        (133, 72, 42, 209),
        (-24, 1623, 0.12),
        (-13, 1624, 4.6),
        (-6, 1624.6, 4.4),
        (0, 1623.6, 4),
        (6, 1624.8, 4.3),
        (15, 1624, 3.9),
        (24, 1624.8, 0.2),
    )
    p.stroke(
        (169, 94, 52, 130),
        (-19, 1622, 0.1),
        (-10, 1619.3, 5.5),
        (0, 1618.9, 7.6),
        (10, 1619, 6.3),
        (19, 1622, 0.12),
    )
    p.stroke(
        (42, 16, 13),
        (-25, 1625, 0.35),
        (-22, 1622.8, 2.0),
        (-11, 1622.4, 1.85),
        (0, 1622, 2.2),
        (12, 1622.4, 1.8),
        (21, 1624.4, 2.25),
        (25, 1625.5, 0.49),
    )
    p.stroke((66, 25, 17), (-26, 1621, 0.2), (-23, 1623, 1.85), (-19, 1622.4, 0.25))
    p.stroke((66, 25, 17), (17, 1623, 0.16), (22, 1624, 1.85), (25, 1622, 0.2))
    p.stroke((220, 143, 89, 99), (-9, 1618, 0.1), (-3, 1617.6, 1.8), (2, 1617.8, 0.5))
    p.stroke((217, 141, 88), (2.7, 1617.8, 0.21), (4, 1618, 1), (6, 1618.25, 0.1))
    p.stroke((104, 47, 31), (-12, 1612, 0.1), (0, 1610.5, 2.36), (14, 1612, 0.1))
    p.stroke((232, 162, 103, 165), (-9, 1599, 0.3), (0, 1598.9, 1.8), (10, 1599, 0.11))
    # Colour chart on the lower left is shared by both physically inset eyes.
    y, x = np.mgrid[0:192, 0:192].astype(float)
    x = (x - 96) / 5.6
    y = (y - 96) / 5.6
    rr = np.hypot(x, y + 0.55)
    angle = np.arctan2(y + 0.55, x)
    iris = ramp(np.array([56.0, 26.0, 14.0]), [151, 81, 28], smooth(-3, 5, y))
    iris += ((np.sin(31 * angle) + np.sin(angle * 43 + 1.2)) * 7 * smooth(3, 6, rr))[..., None]
    iris = ramp(iris, [27, 12, 11], smooth(5.25, 6.2, rr))
    iris = ramp(iris, [12, 7, 10], smooth(3.65, 3.35, rr))
    sclera = ramp(
        np.array([232.0, 215.0, 198.0]),
        [127, 79, 64],
        0.65 * smooth(7, 15, abs(x)) + 0.63 * smooth(0, -6, y),
    )
    eye = ramp(sclera, iris, smooth(7.35, 6.98, rr))
    eye = ramp(eye, [37, 20, 25], 0.53 * smooth(-2.8, -4, y))
    for h, k, r in [(-2.75, -2.15, 1.25), (3, 2.2, 0.38), (-4.57, -0.3, 0.43)]:
        eye = ramp(eye, [255, 243, 217], smooth(r + 0.1, r - 0.18, np.hypot(x - h, y - k)))
    im.paste(rgb(eye), (0, 832))
    return im


def shape(v):
    x, y, z = (v * 1000).T
    d = abs(x)
    side = np.sign(x)
    taper = np.interp(
        y,
        [1440, 1510, 1570, 1595, 1612, 1630, 1655, 1685, 1710, 1760],
        [1, 0.87, 0.87, 0.968, 0.974, 0.974, 0.969, 0.97, 0.984, 1],
    )
    face = smooth(73, 114, z)
    orbital = smooth(1670, 1681, y) * smooth(1704, 1691, y) * smooth(108, 122, z)
    # give the outer canthus lift and widen both openings with the eyeball
    w = smooth(2, 16, d) * smooth(59, 43, d) * orbital
    xx = x * taper + side * w * (3.55 + (d - 27) * 0.182)
    yy = y + w * ((y - 1685) * -0.13 + (d - 27) * 0.086 - 1.56 * smooth(1685, 1691, y))
    zz = z - 3.3 * face * smooth(1610, 1623, y) * smooth(1641, 1629, y) * smooth(27, 8, d)
    zz -= 3.2 * face * smooth(1662, 1651, y) * smooth(1634, 1646, y) * smooth(17, 4, d)
    zz += 1.5 * orbital * w
    return np.stack((xx, yy, zz), 1) * 0.001


def face(m):
    ep, en, eu, ec, ej, ew, ef = m.prim(0)
    x, y, z = (ep * 1000).T
    eu[:, 0] = (96 + 5.9 * (x - 27.2 * np.sign(x))) / 1024
    eu[:, 1] = (928 - 5.1 * (y - 1685.15)) / 1024
    m.setprim(0, [shape(ep), en, eu, ec, ej, ew, ef])
    p, n, u, c, j, w, f = m.prim(1)
    cid = components(p, f)
    p, n, u, c, j, w, f = select(m.prim(1), ~np.isin(cid, [2, 5]))
    x, y, z = (p * 1000).T
    d = abs(x)
    # stretch out over the ear and bridge the UV seam behind the head
    xx = np.sign(x) * np.clip(
        d + smooth(110, 46, z) * (8 + 12 * smooth(64, 48, d)) * smooth(1540, 1640, y), 0, 95
    )
    xx = np.where((z < 50) & (y > 1582), np.sign(x + 1e-7) * np.maximum(np.abs(xx), 92), xx)
    yy = y - 12 * smooth(117, 80, z) * smooth(1620, 1594, y)
    u[:] = np.stack(skinuv(xx, yy), axis=1) / 1024
    u[:, 0] = np.where(y < 1576, np.clip(u[:, 0], 0.213, 0.808), u[:, 0])
    u[(y < 1414) | (d > 103)] = [0.716, 0.907]
    c[(z > 103) & (y < 1712), :3] = np.maximum(c[(z > 103) & (y < 1712), :3], 43500)
    p = shape(p)
    a = smooth(0.102, 0.127, p[:, 2]) * smooth(1.56, 1.61, p[:, 1])
    n = unit(
        mix(
            n,
            unit(np.column_stack([p[:, 0] * 10.3, (p[:, 1] - 1.668) * 6, np.ones(len(p))])),
            a[:, None] * 0.68,
        )
    )
    m.setprim(1, [p, n, u, c, j, w, f])
    m.setimage(0, face_sheet(), optimize=True)
