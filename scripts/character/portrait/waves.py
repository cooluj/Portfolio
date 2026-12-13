"""Volume sweeps for curls. Centreline controls use eye-relative height and actual depth."""

from math import cos, pi, sin

import numpy as np
from scipy.interpolate import CubicSpline

from features import join, ramp, rgb, select
from model import mix, smooth, unit


def tress_maps():
    maps = []
    for k in range(4):
        t, s = np.mgrid[0:256, 0:256].astype(float) / 255
        s = (s - 0.032) / 0.936
        # Combed strands with tapered ink separations, a pair of curved specular bands
        u = (s - 0.5) * 2
        v = t + 0.055 * np.sin(u * 7 + k) * np.cos(t * 4) + 0.08 * u
        q = u + 0.024 * np.sin(v * 6 + u * 5 + k * 1.3) + 0.015 * np.sin(v * 9 - u * 12 + 3 * k)
        lit = np.clip((1 - abs(q) * 1.6), 0, 1) ** 0.7
        broad = np.exp(-(((v - 0.45 - 0.1 * sin(k * 2)) / 0.24) ** 2))
        base = ramp(np.array([10.0, 9.0, 17.0]), [39, 37, 48], lit * (0.28 + 0.65 * broad))
        streaks = np.cos(48 * q + 0.75 * np.sin(70 * q + k) + v * 1.2) * 0.5 + 0.5
        silk = np.cos(126 * q + 2 * np.cos(38 * q + 3 * k) + t * 3) * 0.5 + 0.5
        st = lit * 0.9 * streaks**4 + silk**3 * 0.24
        base += st[..., None] * broad[..., None] * np.array([21, 21, 24])
        for j in [-0.39, -0.29, -0.21, 0.016, 0.18, 0.26, 0.44]:
            base *= (
                1.0
                - (
                    0.44
                    * np.exp(-(((q - j - 0.025 * sin(k * 2 + j)) / 0.012) ** 2))
                    * smooth(0.1, 0.3, t)
                    * smooth(0.86, 0.57, t)
                )[..., None]
            )
        hv = 0.44 + 0.1 * sin(k * 2)
        spec = v - hv - 0.058 * np.sin(14 * q + k) - 0.016 * np.cos(q * 54)
        sw = 0.027 + 0.026 * streaks + 0.017 * silk + 0.027 * (0.5 + 0.5 * np.cos(q * 31))
        a = (
            smooth(0.08, 0.6, lit)
            * smooth(sw, 0.005, abs(spec))
            * (0.18 + 0.4 * streaks + 0.2 * silk)
        )
        b = smooth(0.32, 0.74, lit) * smooth(0.025, 0.004, abs(spec - 0.204)) * (0.1 + 0.23 * silk)
        base = ramp(base, [108, 114, 140], a + b)
        for j in [-0.17, 0.095, 0.34]:
            a = (
                np.exp(-(((q - j - 0.06 * sin(18 * j + 2 * k)) / 0.005) ** 2))
                * smooth(0.1, 0.39, t)
                * smooth(0.79, 0.53, t)
                * lit
            )
            base = ramp(base, [129, 134, 153], a * 0.73)
        maps.append(base)
    return rgb(np.concatenate(maps, axis=0))


def curls(m):
    p, _n, _u, _c, j, _w, _f = m.prim(2)
    keep = np.arange(len(p)) < 5196
    data = select(m.prim(2), keep)
    shell = slice(4875, 5196)
    data[0][shell, 1] = 1.685 + (data[0][shell, 1] - 1.685) * 0.822
    data[2][shell] = [0.515, 0.011]
    bunch = []

    def lock(width, points, depth=0.63, bias=0.0, count=12, sides=7):
        if len(bunch) >= 47:
            count, sides = 9, 5
        pts = np.array(points, dtype=float)
        if len(bunch) < 9:
            pts[:, 1] += np.interp(pts[:, 1], [0, 36, 85], [6, 4, 0])
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1) ** 0.82)]
        line = CubicSpline(d / d[-1], pts, bc_type="natural")
        t = np.linspace(0, 1, count)
        xyz = line(t)
        D = unit(line(t, 1))
        N = unit((xyz - [0, 14, 45]) * [1.0, 0.77, 0.95])
        cross = np.cross(D, N)
        B = []
        for h in range(count):
            axis = cross[h]
            if h:
                last = np.cross(np.cross(D[h], B[-1]), D[h])
                if axis @ last < 0:
                    axis = -axis
                axis = last * 0.72 + axis * 0.28
            B.append(unit(axis))
        B = np.array(B)
        A = unit(np.cross(B, D))
        tilt = bias + 0.22 * np.sin(t * 4 + len(bunch))
        B = B * np.cos(tilt)[:, None] + A * np.sin(tilt)[:, None]
        A = unit(np.cross(B, D))
        # cross section swells before the bend, then cuts to a fine hook
        r = width * np.interp(
            t,
            [0, 0.14, 0.34, 0.53, 0.7, 0.86, 0.96, 1],
            [0.39, 0.79, 1, 0.96, 0.73, 0.41, 0.126, 0.018],
        )
        theta = np.linspace(-pi, pi, sides + 1)
        ss, cc = np.sin(theta)[None, :, None], np.cos(theta)[None, :, None]
        vd = ss * B[:, None] + depth * cc * A[:, None]
        v = xyz[:, None, :] + r[:, None, None] * vd
        # normals follow the bend, with smoothly pooled rim light across the curved forms
        along = unit(np.gradient(v, axis=0))
        around = cc * B[:, None] - ss * depth * A[:, None]
        norm = unit(np.cross(around, along))
        ns = unit(mix(norm, N[:, None], 0.47))
        v[:, :, 1] += 1685
        uv = np.zeros((*v.shape[:2], 2))
        uv[:, :, 0] = np.linspace(0.508, 0.742, sides + 1)[None, :]
        uv[:, :, 1] = ((len(bunch) * 3 % 4) + 0.035 + 0.93 * t[:, None]) / 4
        jj = np.zeros((*v.shape[:2], 4))
        jj[:, :, 0] = m.bn["head"]
        wt = np.zeros_like(jj)
        wt[:, :, 0] = 1
        co = np.ones_like(jj) * 65535
        co[:, :, :3] *= np.clip(
            (0.44 + 0.33 * np.sin(np.pi * t))[:, None, None] + 0.16 * cc, 0.06, 1
        )
        ix = np.arange(count * (sides + 1)).reshape(count, -1)
        a, b, d, c0 = ix[:-1, :-1], ix[:-1, 1:], ix[1:, :-1], ix[1:, 1:]
        faces = np.stack([a, b, c0, a, c0, d], axis=2).reshape(-1, 3)
        pack = [ar.reshape(-1, ar.shape[-1]) for ar in [v / 1000, ns, uv, co, jj, wt]]
        bunch.append(pack + [faces])

    # forehead, parted above his left brow. Each hook has a different return.
    lock(
        24,
        [
            (-21, 107, 93),
            (6, 107, 134),
            (19, 86, 155),
            (12, 59, 160),
            (-7, 39, 155),
            (-2, 20, 149),
            (7, 23, 147),
        ],
        0.64,
    )
    lock(
        20,
        [
            (16, 108, 120),
            (-8, 96, 142),
            (-24, 68, 159),
            (-14, 43, 164),
            (-17, 25, 159),
            (-31, 19, 149),
            (-36, 27, 144),
        ],
        0.65,
        0.14,
    )
    lock(
        19,
        [
            (-4, 106, 103),
            (-34, 96, 131),
            (-45, 78, 150),
            (-39, 49, 153),
            (-50, 30, 144),
            (-61, 34, 133),
        ],
        0.7,
    )
    lock(
        16,
        [
            (-13, 94, 137),
            (-39, 83, 143),
            (-57, 63, 140),
            (-64, 44, 131),
            (-59, 30, 124),
            (-53, 32, 122),
        ],
        0.68,
    )
    lock(
        19,
        [
            (7, 97, 133),
            (32, 91, 149),
            (43, 69, 153),
            (36, 50, 157),
            (19, 38, 159),
            (15, 27, 151),
            (20, 21, 147),
        ],
        0.72,
    )
    lock(
        16,
        [(28, 92, 130), (49, 83, 139), (60, 61, 140), (52, 40, 138), (44, 30, 136), (47, 22, 132)],
        0.72,
    )
    lock(
        13,
        [(24, 87, 155), (20, 68, 163), (9, 54, 176), (7, 36, 167), (-2, 28, 156), (-10, 29, 152)],
        0.54,
        0.34,
        11,
    )
    lock(
        10,
        [(-29, 70, 152), (-35, 54, 166), (-32, 40, 164), (-40, 31, 159), (-46, 37, 153)],
        0.5,
        0.1,
        10,
        6,
    )
    lock(9, [(34, 74, 148), (51, 51, 153), (39, 31, 151), (31, 26, 146)], 0.55, 0.2, 9, 6)
    # pronounced crest with fine flyaway ends
    lock(
        28,
        [
            (20, 86, 61),
            (9, 118, 85),
            (-16, 132, 92),
            (-38, 124, 90),
            (-51, 110, 102),
            (-79, 110, 92),
            (-86, 121, 76),
        ],
        0.61,
    )
    lock(
        25,
        [
            (23, 93, 73),
            (0, 115, 108),
            (-24, 111, 128),
            (-46, 91, 131),
            (-71, 89, 114),
            (-80, 96, 102),
        ],
        0.69,
    )
    lock(
        23,
        [(9, 87, 61), (40, 105, 79), (62, 96, 92), (77, 81, 88), (96, 85, 78), (95, 97, 74)],
        0.75,
    )
    lock(
        20,
        [(0, 90, 80), (26, 100, 115), (51, 86, 128), (70, 62, 116), (89, 60, 102), (102, 73, 85)],
        0.64,
    )
    lock(
        15, [(10, 105, 103), (-7, 131, 127), (-28, 136, 113), (-45, 130, 99), (-50, 143, 94)], 0.64
    )
    lock(11, [(14, 90, 73), (46, 113, 60), (73, 106, 57), (79, 90, 64)], 0.65)
    lock(
        12,
        [(-22, 86, 138), (-37, 100, 154), (-56, 90, 138), (-67, 82, 125), (-85, 91, 114)],
        0.61,
        0.21,
    )
    # sideburns, open space around the ear and the small S turns along the temples
    for side in (-1, 1):

        def sl(width, coords, depth=0.68, steps=11, sides=6, side=side):
            lock(
                width,
                [(side * x, y + side * 2.7 * sin(0.31 * y + z * 0.05), z) for x, y, z in coords],
                depth,
                0.17 * side,
                steps,
                sides,
            )

        sl(
            20,
            [
                (28, 90, 92),
                (58, 78, 112),
                (77, 48, 106),
                (74, 21, 115),
                (60, 8, 113),
                (58, -4, 108),
            ],
        )
        sl(15, [(49, 82, 110), (72, 63, 120), (75, 42, 120), (62, 24, 121), (61, 14, 113)])
        sl(13, [(47, 55, 123), (61, 47, 132), (66, 28, 132), (59, 12, 122), (64, 5, 114)])
        sl(
            17,
            [(69, 61, 84), (77, 37, 97), (74, 12, 96), (64, -9, 88), (64, -31, 84), (70, -37, 86)],
        )
        sl(11, [(78, 41, 78), (75, 15, 99), (68, -10, 99), (62, -23, 97), (63, -35, 88)], 0.61, 10)
        sl(
            20,
            [(42, 85, 61), (70, 87, 74), (92, 64, 90), (88, 38, 101), (77, 29, 102), (76, 15, 95)],
        )
        sl(14, [(54, 65, 118), (78, 48, 118), (97, 50, 109), (110, 73, 88), (106, 80, 79)], 0.65)
        sl(11, [(72, 54, 102), (88, 41, 111), (105, 41, 113), (116, 51, 101)], 0.58, 9)
        sl(20, [(63, 79, 64), (86, 55, 62), (94, 32, 79), (89, 16, 88), (95, 7, 85), (105, 14, 81)])
        sl(17, [(64, 95, 25), (93, 72, 43), (97, 43, 41), (90, 25, 42), (86, 9, 48), (91, -4, 48)])
        sl(14, [(64, 58, 55), (89, 36, 67), (102, 24, 66), (112, 30, 57), (113, 37, 48)], 0.7, 10)
        sl(21, [(51, 92, -7), (81, 70, 5), (96, 42, 13), (90, 16, 19), (78, -8, 23), (79, -22, 26)])
        sl(16, [(83, 56, -2), (91, 21, 9), (85, -9, 14), (93, -22, 18), (101, -14, 23)], 0.64)
        sl(16, [(83, 12, 9), (77, -9, 15), (70, -32, 21), (75, -48, 20), (84, -45, 12)], 0.6, 10)
        sl(13, [(70, 4, 17), (72, -26, 11), (64, -52, 26), (70, -67, 31), (78, -62, 28)], 0.65, 10)
        sl(12, [(66, 0, 3), (65, -30, 16), (58, -54, 12), (49, -70, 15), (53, -83, 17)], 0.69, 10)
        sl(
            20,
            [
                (29, 86, -33),
                (52, 64, -54),
                (71, 40, -46),
                (83, 25, -24),
                (96, 22, -9),
                (101, 33, 0),
            ],
            0.67,
            11,
        )
        sl(
            17,
            [(69, 59, -22), (86, 28, -28), (78, -1, -20), (75, -28, -13), (86, -37, -5)],
            0.69,
            10,
        )
    # crown and occipital flow
    for k in range(8):
        phi = k * pi / 4 + 0.12
        points = []
        for j, (r, y, a) in enumerate(
            [
                (0, 88, 0),
                (32, 119, 0.35),
                (64, 101, 0.33),
                (86, 83, 0.12),
                (93, 64, -0.22),
                (96, 75, -0.49),
            ]
        ):
            points.append((r * sin(a + phi), y + 5 * cos(phi + j), 37 + r * cos(a + phi) * 1.18))
        lock(21, points, 0.74, 0.09, 11, 6)
    for i in range(-3, 4):
        a = 0.406 * i
        q = -1 if i % 2 else 1
        lock(
            21,
            [
                (r * sin(a + b * q), y + 7 * sin(i + 2 * b), 33 - 1.24 * r * cos(a + b * q))
                for r, y, b in [
                    (56, 89, 0.08),
                    (84, 60, -0.12),
                    (95, 33, -0.12),
                    (96, 15, 0.08),
                    (106, 17, 0.26),
                ]
            ],
            0.65,
            0.18,
            10,
            6,
        )
        lock(
            18,
            [
                (r * sin(a + b), y + 6 * cos(i + 4 * b), 36 - 1.18 * r * cos(a + b))
                for r, y, b in [
                    (70, 53, -0.16),
                    (93, 30, -0.16),
                    (95, 4, 0),
                    (88, -20, 0.20),
                    (93, -33, 0.16),
                    (105, -28, 0.04),
                ]
            ],
            0.69,
            0.24,
            11,
            6,
        )
        lock(
            14,
            [
                (r * sin(a + b), y + 5 * cos(2 * i) - 13 * cos(a), 28 - 1.16 * r * cos(a + b))
                for r, y, b in [
                    (71, 17, 0.12),
                    (83, -6, -0.07),
                    (74, -39, 0.014),
                    (62, -55, 0.22),
                    (72, -65, 0.38),
                ]
            ],
            0.65,
            0.16,
            9,
            6,
        )
    m.setprim(2, join(data, *bunch))
    atlas = m.image(1)
    atlas.paste(tress_maps(), (512, 0))
    m.setimage(1, atlas, optimize=True)
