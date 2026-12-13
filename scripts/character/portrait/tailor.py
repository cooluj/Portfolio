"""Tailoring in garment space. All material islands share the original outfit draw call."""

from math import pi

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

from features import Pen, components, join, normals, rgb, select
from fit import linings, shoes
from model import mix, smooth, unit


def silk(front):
    H = 384 if front else 256
    y, x = np.mgrid[:H, :512].astype(float) + 0.5
    x = (x - 256) / 0.656
    y = 1580 - y * (580 / H)

    def e(cx, cy, sx, sy):
        return np.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2)

    b = (
        13
        + 12 * e(-98, 1406, 129, 110)
        + 9 * e(104, 1420, 77, 127)
        + 6 * e(-189, 1460, 86, 90)
        + 4 * e(34, 1100, 200, 140)
    )
    if front:
        b += (
            4 * smooth(14, 11, abs(x))
            - 10 * np.exp(-(((x + 11) / 2) ** 2))
            + 6 * np.exp(-(((x - 9) / 2) ** 2))
        )
        b -= 10 * e(0, 1443, 79, 59)
    else:
        b += 9 * e(5, 1412, 143, 92)
    # Bias-cut creases and fold shadows at the yoke, armpits and hem. Each stroke narrows at the end.
    creases = [
        (20, 1077, 150, 1117, 24, 16, 13),
        (-150, 1072, -14, 1110, -12, 14, 18),
        (-153, 1153, -28, 1126, 12, 15, 15),
        (49, 1112, 170, 1151, 9, 14, 12),
        (-189, 1230, -28, 1164, -29, 14, 13),
        (24, 1142, 170, 1248, -18, 16, 11),
        (75, 1215, 196, 1402, 30, 17, 12),
        (-189, 1376, -40, 1201, -29, 17, 12),
        (119, 1090, 190, 1292, -12, 12, 11),
        (-178, 1309, -132, 1103, -14, 10, 10),
        (-166, 1431, -55, 1175, 18, 12, 9),
        (155, 1496, 91, 1405, 12, 13, 14),
        (-203, 1490, -80, 1360, -6, 13, 10),
        (-254, 1479, -119, 1427, 4, 12, 9),
        (183, 1490, 108, 1323, -15, 11, 13),
        (228, 1485, 155, 1309, -20, 13, 11),
        (-302, 1326, -232, 1482, 12, 12, 17),
        (230, 1468, 269, 1306, 16, 17, 18),
        (-224, 1489, -206, 1322, 5, 9, 17),
        (221, 1487, 218, 1339, -9, 7, 15),
        (277, 1468, 321, 1321, -8, 14, 11),
        (-272, 1444, -240, 1320, -10, 13, 10),
    ]
    if front:
        creases.extend(
            [
                (18, 1360, 158, 1423, 20, 16, 10),
                (-152, 1408, -15, 1351, 11, 12, 11),
                (14, 1304, 100, 1359, -10, 12, 8),
                (-11, 1276, -92, 1342, -4, 14, 13),
                (17, 1263, 75, 1275, 5, 5, 9),
            ]
        )
    else:
        creases.extend(
            [
                (-201, 1459, 5, 1271, -6, 21, 12),
                (-152, 1257, 74, 1141, -14, 14, 17),
                (58, 1473, 20, 1263, 22, 18, 9),
            ]
        )
    for i, (x1, y1, x2, y2, arc, r, pow_) in enumerate(creases):
        dx = x2 - x1
        dy = y2 - y1
        l = np.hypot(dx, dy)
        u = np.clip(((x - x1) * dx + (y - y1) * dy) / l**2, 0.0, 1.0)
        f = 4 * u * (1 - u)
        v = ((y - y1) * dx - (x - x1) * dy) / l + arc * f
        z = v / (r * (0.25 + 0.8 * f))
        b += f * (
            pow_ * np.exp(-(((z - 0.82) / 0.73) ** 2))
            - 0.92 * pow_ * np.exp(-(((z + 0.34) / 0.86) ** 2))
        )
    b += 1.7 * np.sin(0.91 * (x + 0.6 * y)) + 1.1 * np.cos(0.86 * (x - y))
    b -= 6 * smooth(1078, 1050, y)
    im = rgb(np.maximum(4, b)[..., None] * [1.04, 1.0, 1.091] + [1, 0, 5])
    p = Pen(im, lambda xx, yy: (256 + xx * 0.656, (1580 - yy) * (H / 580)))
    ink = (7, 6, 13)
    if front:
        p.stroke(ink, (-11, 1416, 1.4), (-11, 1285, 2.5), (-11, 1150, 1.7), (-11, 1035, 2.4))
        for i in range(50):
            yy = 1406 - i * 7.5
            p.stroke((75, 67, 71, 172), (8, yy, 0.66), (8, yy - 3, 1.5))
    else:
        p.stroke(ink, (-200, 1447, 1.2), (0, 1431, 3), (200, 1447, 1.2))
    for s in [-1, 1]:
        p.stroke(
            ink, (206 * s, 1516, 1), (197 * s, 1469, 2.6), (194 * s, 1390, 2), (196 * s, 1310, 0.6)
        )
        p.stroke(
            (68, 62, 69),
            (212 * s, 1516, 0.3),
            (201 * s, 1469, 2),
            (197 * s, 1390, 0.7),
            (200 * s, 1336, 0.45),
        )
        p.stroke(ink, (378 * s, 1364, 2), (302 * s, 1301, 2.8), (236 * s, 1260, 2.3))
        p.stroke((70, 64, 76), (378 * s, 1369, 0.9), (302 * s, 1306, 1.3), (236 * s, 1265, 1.1))
        if front:
            p.stroke(
                (68, 61, 66, 189), (203 * s, 1474, 0.3), (166 * s, 1434, 2.4), (141 * s, 1400, 0.2)
            )
            p.stroke(
                (8, 7, 14, 211), (197 * s, 1328, 0.2), (157 * s, 1268, 2.8), (101 * s, 1185, 0.15)
            )
    return im


def twill():
    y, x = np.mgrid[:616, :512].astype(float) + 0.5
    b = np.full_like(y, 1.0)
    b -= 0.09 * (1 - np.cos(x * pi / 64)) * 0.5
    b -= 0.12 * np.exp(-(((y - 61) / 33) ** 2))
    for k in [0, 1]:
        off = k * 256

        def fold(x1, y1, x2, y2, bend, width, strength, off=off):
            dx = x2 - x1
            dy = y2 - y1
            L = np.hypot(dx, dy)
            t = np.clip(((x - off - x1) * dx + (y - y1) * dy) / L**2, 0, 1)
            f = 4 * t * (1 - t)
            r = (((y - y1) * dx - (x - off - x1) * dy) / L + f * bend) / (0.6 + width * f)
            b[:] += (
                strength
                * f
                * (0.44 * np.exp(-(((r - 0.95) / 1.11) ** 2)) - np.exp(-(((r + 0.24) / 0.7) ** 2)))
            )

        for i, (x1, y1, x2, y2, bend, width, strength) in enumerate(
            [
                (30, 132, 93, 188, 9, 6, 0.21),
                (24, 202, 93, 155, 14, 4, 0.1),
                (84, 117, 112, 203, -4, 8, 0.09),
                (3, 232, 40, 414, 7, 12, 0.16),
                (105, 228, 54, 357, -13, 8, 0.12),
                (28, 283, 85, 407, 12, 6, 0.16),
                (63, 369, 120, 348, 2, 8, 0.16),
                (3, 346, 70, 373, 3, 9, 0.24),
                (97, 376, 29, 401, 10, 6, 0.13),
                (33, 381, 85, 470, -7, 6, 0.1),
                (15, 559, 109, 374, -14, 12, 0.15),
                (38, 473, 11, 540, 6, 5, 0.19),
                (107, 505, 25, 542, -3, 12, 0.17),
                (3, 512, 80, 534, 1, 5, 0.27),
                (38, 562, 126, 534, 8, 9, 0.27),
                (114, 495, 60, 563, -3, 5, 0.17),
                (135, 230, 211, 376, -13, 9, 0.1),
                (161, 332, 230, 355, -5, 7, 0.17),
                (146, 352, 217, 364, -9, 6, 0.11),
                (213, 358, 183, 397, 4, 8, 0.14),
                (240, 537, 169, 564, 15, 8, 0.13),
                (127, 541, 224, 588, 14, 10, 0.23),
                (129, 563, 192, 552, -2, 4, 0.16),
            ]
        ):
            shift = 8 * np.sin(i * 2.23 + k * 4.0)
            fold(x1, y1 + shift, x2, y2 - 3 * k, bend, width, strength)
    b += 0.013 * np.sin(x * 2.43 + y * 1.73) + 0.006 * np.cos(y * 2.56 - x * 1.8)
    a = b[..., None] * [211, 198, 178]
    im = rgb(a)
    pen = Pen(im, lambda x, y: (x, y))
    ink = (63, 48, 40, 218)
    light = (248, 224, 186, 230)
    for k in [0, 1]:
        pp = Pen(im, lambda x, y, k=k: (k * 256 + x, y))
        for start in [10, 115, 143, 246]:
            pp.stroke(ink, (start, 99, 1.3), (start, 268, 1.1), (start, 606, 1.6))
            for v_ in range(112, 600, 9):
                pp.stroke(light, (start + 2, v_, 1), (start + 2, v_ + 4, 1))
        pp.stroke(ink, (19, 336 + k * 8, 0.1), (31, 346 + k * 6, 1.9), (55, 359, 0.1))
        pp.stroke(ink, (102, 361, 0.1), (77, 375 + k * 5, 1.35), (56, 390, 0.1))
        pp.stroke(ink, (120, 520, 0.12), (109, 529, 1.5), (68, 543, 0.09))
        pp.stroke(ink, (35, 504, 0.2), (57, 513 + k * 2, 1.3), (74, 514, 0.2))
        pp.stroke(ink, (11, 528, 0.1), (33, 540, 1.45), (54, 545, 0.1))
        pp.stroke(ink, (166, 341, 0.1), (189, 351, 1.65), (218, 353, 0.1))
        pp.stroke(ink, (227, 370, 0.1), (208, 373, 1.25), (186, 367, 0.1))
        for dy in [0, 4]:
            pp.stroke(
                ink,
                (12, 579 + dy, 1.6),
                (68, 548 + dy, 1.5),
                (128, 579 + dy, 1.4),
                (190, 591 + dy, 1.25),
                (245, 579 + dy, 1.2),
            )
    for s in [-1, 1]:
        pp = Pen(im, lambda x, y, s=s: (256 + s * x, y))
        pp.stroke(ink, (40, 17, 2), (51, 39, 2), (72, 47, 2.2), (104, 51, 2))
        pp.stroke(light, (45, 17, 1.65), (55, 37, 2), (76, 45, 1.6), (104, 48, 1))
        pp.stroke(
            ink,
            (133, 41, 1.7),
            (142, 70, 1.5),
            (165, 91, 0.5),
            (190, 69, 1.5),
            (186, 39, 1.7),
            (133, 41, 1.7),
        )
        pp.stroke(ink, (136, 46, 0.8), (183, 44, 1))
        pp.dot((72, 45, 24), 50, 29, 2.3)
        pp.dot((239, 187, 99), 49.8, 28.7, 1.16)
    pen.stroke(ink, (256, 2, 2), (256, 62, 2), (256, 102, 1.35))
    pen.stroke(ink, (269, 11, 1.6), (269, 58, 1.2), (265, 69, 1.7), (256, 76, 1))
    pen.stroke(ink, (0, 25, 1.6), (262, 25, 1.8), (512, 25, 1.6))
    # bound piping under the waistband
    return im


def textile():
    # Navy / carmine / brass diamond jacquard on the outseam
    a = np.zeros((1536, 256, 3))
    y, x = np.mgrid[:1536, :256]
    x = (x - 128) / 102
    t = (y % 384 - 192) / 180
    d = np.abs(x) + np.abs(t)
    tone = np.array([[144, 36, 76], [42, 76, 121], [130, 35, 77], [44, 76, 119]])[y // 384]
    a[:] = tone
    for r, c in [
        (1.0, [20, 17, 30]),
        (0.942, [198, 145, 59]),
        (0.86, [46, 29, 51]),
        (0.76, [150, 50, 70]),
        (0.60, [33, 32, 54]),
        (0.53, [210, 157, 55]),
        (0.37, [66, 39, 60]),
        (0.246, [194, 128, 64]),
        (0.19, [33, 30, 56]),
    ]:
        a[d < r] = c
    a[(abs(x) > 0.79) & (abs(t) > 0.55)] = [34, 31, 61]
    a[(abs(x) > 0.91)] = [12, 18, 35]
    a[(abs(x) > 0.947) & (abs(x) < 1.02)] = [56, 94, 146]
    a[(abs(x) > 1.02)] = [32, 28, 39]
    a[(abs(x) > 0.893) & (abs(x) < 0.928) & (y % 18 < 9)] = [224, 168, 90]
    return rgb(a * (1 + 0.058 * np.cos(y * 2.7 + x * 4) + 0.039 * np.sin(x * 107))[:, :, None])


def watch(m, p, n, j, w):
    # Fit strap in the forearm frame, following the same skin weights as the skin underneath.
    now = m.pose()
    lo = now[m.byn["lowerarm_l"], :3, 3]
    hand = now[m.byn["hand_l"], :3, 3]
    axis = unit(hand - lo)
    u = unit(np.array([1, 0, 0]) - axis * axis[0])
    v = np.cross(axis, u)
    anchor = hand - axis * 0.035
    arm = m.prim(1)
    pts = arm[0] - anchor
    local = pts @ np.stack([u, v, axis], axis=1)
    ring = np.abs(local[:, 2]) < 0.0094
    ring &= np.linalg.norm(local[:, :2], axis=1) < 0.045
    a = local[ring]
    center = anchor + u * a[:, 0].mean() + v * a[:, 1].mean()
    av = arm[0][ring] - center
    e1, e2 = av @ u, av @ v
    rad, ph = np.hypot(e1, e2), np.arctan2(e2, e1)
    band = p[4791:4863]
    ang = np.arctan2((band - anchor) @ v, (band - anchor) @ u)

    def radius(t):
        return rad[np.argmin(abs(np.exp(1j * t) - np.exp(1j * ph)))]

    for i in range(len(band)):
        unit_dir = np.cos(ang[i]) * u + np.sin(ang[i]) * v
        outer = np.dot(n[4791 + i], unit_dir) > 0
        band[i] = (
            center
            + unit_dir * (radius(ang[i]) + (0.0044 if outer else -0.0015))
            + axis * np.sign((band[i] - anchor) @ axis) * 0.0115
        )
    case = p[4863:4875]
    case[:] += (case[:4].mean(0) - case) * 0.088
    case += center + u * (radius(0) - 0.0004) - case[:4].mean(0)
    idx = cKDTree(arm[0]).query(p[4791:4875])[1]
    j[4791:4875] = arm[4][idx]
    w[4791:4875] = arm[5][idx]


def dress(m):
    old = m.image(1)
    atlas = Image.new("RGB", (1024, 1536), (18, 16, 26))
    atlas.paste(silk(True), (0, 0))
    atlas.paste(silk(False), (0, 384))
    atlas.paste(twill(), (0, 640))
    atlas.paste(
        old.crop((0, 616, 512, 805)).resize((512, 144), Image.Resampling.LANCZOS), (0, 1256)
    )
    atlas.paste(
        old.crop((0, 832, 512, 1024)).resize((512, 136), Image.Resampling.NEAREST), (0, 1400)
    )
    atlas.paste(
        old.crop((512, 0, 768, 1024)).resize((256, 1536), Image.Resampling.BICUBIC), (512, 0)
    )
    atlas.paste(textile(), (768, 0))
    # brass, dark leather and linen
    pen = Pen(atlas, lambda x, y: (x, y))
    for i, col in [
        (2, (222, 162, 80)),
        (4, (29, 19, 20)),
        (5, (239, 177, 78)),
        (6, (145, 38, 74)),
        (7, (56, 43, 35)),
        (10, (32, 28, 34)),
        (11, (248, 234, 208)),
        (12, (20, 17, 25)),
        (13, (61, 54, 51)),
        (14, (15, 16, 26)),
        (16, (32, 29, 39)),
    ]:
        x = (i % 8) * 64
        y = 1536 - (i // 8 + 1) * 45
        pen.poly(col, [(x, y), (x + 63, y), (x + 63, y + 44), (x, y + 44)])
    pen.dot((62, 33, 18), 160, 1513, 21)
    pen.dot((230, 167, 76), 160, 1513, 16)
    pen.dot((146, 89, 35), 160, 1513, 10)
    pen.dot((255, 214, 141), 155, 1506, 6, 3)
    pen.dot((45, 31, 24), 156, 1514, 3)
    pen.dot((45, 31, 24), 164, 1514, 3)
    pen.stroke((210, 190, 156), (157, 1514, 2), (163, 1514, 2))
    p, n, uv, c, j, w, f = m.prim(2)
    ix = np.arange(len(p))
    orig = uv.copy()
    cut = components(p, f)
    watch(m, p, n, j, w)
    # Preserve the landmark coordinates on the hair strip, palette, shoe profile and side trim.
    palette = (cut < 41) & (uv[:, 1] > 0.813) & (uv[:, 0] < 0.50)
    uv[palette, 1] = 1 - (1 - uv[palette, 1]) * 1024 / 1536 * 136 / 192
    shoes(p, n, uv, c, j, w, f, cut, orig)
    # Cotton trousers with a small cuff break. The decorative strip shares the exact displacement.
    legs = np.isin(cut, [9, 11])
    uv[legs, 1] = (640 + uv[legs, 1] * 1024) / 1536
    hips = cut == 10
    uv[hips, 1] = (640 + uv[hips, 1] * 1024 * 1.28) / 1536
    jean = legs | hips | np.isin(cut, [22, 23, 24, 25])
    s = np.sign(p[:, 0])
    y = p[:, 1]
    centre = np.stack(
        [
            s * np.interp(y, [0, 0.21, 0.52, 0.86, 1.05], [0.201, 0.18, 0.144, 0.11, 0.103]),
            y,
            np.interp(y, [0, 0.21, 0.52, 0.86, 1.05], [0.028, 0.018, 0.036, 0.012, 0.009]),
        ],
        axis=1,
    )
    ray = p - centre
    angle = np.arctan2(ray[:, 0] * s, ray[:, 2])
    y2 = y + 0.021 * np.sin(angle * 1.78 + s * 0.31)

    # taken in at the calf, then stacked above the sneakers
    def bump(Y, W):
        return np.exp(-(((y2 - Y) / W) ** 2))

    k = (
        -0.096 * smooth(0.5, 0.25, y)
        + 0.07 * bump(0.106, 0.024)
        - 0.053 * bump(0.14, 0.022)
        + 0.061 * bump(0.172, 0.028)
        - 0.026 * bump(0.212, 0.038)
        + 0.029 * bump(0.451, 0.031)
        - 0.048 * bump(0.478, 0.026)
        + 0.02 * bump(0.535, 0.026)
    )
    p[jean] += ray[jean] * k[jean, None]
    p[jean, 1] += ((0.012 + 0.008 * np.cos(angle * 3.0)) * smooth(0.155, 0.044, y))[jean]
    trim = np.isin(cut, [24, 25])
    p[trim] += unit(ray[trim]) * 0.0041
    # Match the mesh unwrapping of the upper leg to the waistband instead of an abrupt horizontal line
    # belt ring generated from its sound bottom row. The previous upper casting passed through the hip.
    bot = p[3332:3388].copy()
    for i, (yy, inc) in enumerate(
        [(1.051, 0.008), (1.029, 0.007), (1.009, 0.005), (1.051, 0.001), (1.009, -0.001)]
    ):
        sl = slice(3220 + i * 56, 3220 + (i + 1) * 56)
        out = bot.copy()
        out[:, 1] = yy
        out[:, [0, 2]] += unit(bot[:, [0, 2]]) * inc
        p[sl] = out
    p[3500:3540, 2] += 0.005
    p[3500:3540, 1] -= 0.002
    c[3500:3540] = 65535
    # keep the waist seam inside the belt, with some slack under the shirt
    p[hips, 1] = np.minimum(p[hips, 1], 1.047 + (p[hips, 1] - 1.047) * 0.21)
    p[hips, 0] *= 1 - 0.018 * smooth(0.99, 1.034, p[hips, 1])
    p[hips, 2] *= 1 - 0.045 * smooth(0.992, 1.032, p[hips, 1])
    p[3220:3276, 1] += 0.006
    p[3388:3444, 1] += 0.006
    for i, angle in enumerate([-62, -24, 24, 62]):
        t = np.deg2rad(angle)
        radial = np.array([np.sin(t), 0, np.cos(t)])
        xunit = np.array([np.cos(t), 0, -np.sin(t)])
        q = t * 56 / (2 * pi)
        ix0 = int(np.floor(q))
        cen = mix(bot[ix0 % 56], bot[(ix0 + 1) % 56], q - ix0)
        for k, (yt, rad) in enumerate(
            [(1.002, 0.001), (1.002, 0.012), (1.056, 0.014), (1.056, 0.002)]
        ):
            for l in range(2):
                idx = 3540 + i * 8 + 2 * k + l
                p[idx] = cen + radial * rad + xunit * (l - 0.5) * 0.013
                p[idx, 1] = yt
    # stop the waistband and lower shirt drifting through each other as the hips twist
    fixed = (ix >= 3220) & (ix < 3572)
    blend = smooth(0.923, 1.007, y) * jean
    blend[fixed] = 1
    msk = blend > 0
    ww = np.zeros((len(p), 53), float)
    np.add.at(ww, (ix[:, None], j), w)
    ww[msk] *= 1 - blend[msk, None]
    ww[msk, 1] += blend[msk]
    j[msk] = np.argsort(-ww[msk], axis=1)[:, :4]
    w[msk] = np.take_along_axis(ww[msk], j[msk], axis=1)
    w[msk] /= w[msk].sum(1)[:, None]
    # Shirt, collar and button stand. Wrap about the lower torso, then a separate back chart.
    X, Y, Z = p.T.copy()
    ax = np.abs(X)
    hem = (ix < 1087) & (Y < 1.155)
    p[hem, 1] += (
        smooth(1.118, 1.034, Y)
        * (0.019 - 0.018 * smooth(0.022, 0.136, ax) + 0.003 * np.sin(X * 43))
    )[hem]
    torso = (ix < 1087) & (ax < 0.226)
    N = unit(np.column_stack([X, Y * 0, Z - 0.02]))
    wrinkle = 0.004 * np.sin((Y - ax * 0.34) * 72 + 0.8 * np.sin(X * 33)) + 0.003 * np.sin(
        114 * Y + 37 * X
    )
    drape = smooth(0.012, 0.112, ax) * (
        0.003 + 0.012 * smooth(1.218, 1.062, Y) + wrinkle * smooth(1.32, 1.06, Y)
    )
    p[torso] += (drape[:, None] * N)[torso]
    for k in range(3, 9):
        a = cut == k
        p[a, :] = (p[a] - p[a].mean(0)) * 1.20 + p[a].mean(0)
        p[a, 2] += 0.003
        uv[a, 0] = (160 + 2950 * p[a, 0]) / 1024
        uv[a, 1] = (1513 - 2950 * (p[a, 1] - p[a, 1].mean())) / 1536
        n[a] = unit(mix(n[a], np.array([0, 0.1, 1]), 0.6))
        c[a] = 65535
    # Inset line around the collar and a sharper fall at the points
    a = (cut == 1) | (cut == 2)
    p[a, 0] *= 1 + (0.19 * np.exp(-(((Y[a] - 1.448) / 0.030) ** 2)) * smooth(0.044, 0.097, ax[a]))
    p[a, 1] -= 0.019 * np.exp(-(((Y[a] - 1.448) / 0.026) ** 2)) * smooth(0.051, 0.10, ax[a])
    p[a, 2] += 0.009 * smooth(0.051, 0.11, Z[a])
    mat = np.where(cut == 1, 0, 1)
    uv[a, 0] = np.where(mat[a] == 0, 32, 480) / 1024 + X[a] * 0.049
    uv[a, 1] = np.where(mat[a] == 0, 1421, 1469) / 1536 + (Y[a] - 1.45) * 0.056
    # Extra skin lets the cuff stand away from the bicep.
    for side, sg in [("l", 1), ("r", -1)]:
        ma = m.pose()
        shoulder = ma[m.byn["upperarm_" + side], :3, 3]
        el = ma[m.byn["lowerarm_" + side], :3, 3]
        t = ((p - shoulder) @ (el - shoulder)) / np.sum((el - shoulder) ** 2)
        axis = shoulder + t[:, None] * (el - shoulder)
        arm = (ix < 1087) & (X * sg > 0.185) & (Y > 1.215)
        wt = smooth(0.24, 0.73, t) * smooth(0.18, 0.245, ax)
        p[arm] += (p - axis)[arm] * wt[arm, None] * 0.17
    # Recalculate only adjusted cloth normals. Blend toward the original shading for stability.
    gar = jean | torso | (ix < 1891)
    nn = normals(p, f)
    n[gar] = unit(mix(n[gar], nn[gar], 0.36))
    n[fixed] = nn[fixed]
    # fix degenerate normals at tiny accessory joins
    thin = np.linalg.norm(n, axis=1) < 0.1
    n[thin] = [0, 0, 1]
    # A dedicated chart for the back keeps the placket completely on the front.
    uv[:1087, 0] = (256 + X[:1087] * 656) / 1024
    uv[:1087, 1] = (1.58 - Y[:1087]) * 384 / 0.58 / 1536
    uv[:1087, 1] = np.clip(uv[:1087, 1], 0.002, 0.248)
    back = (f < 1087).all(1) & (Z[f].mean(1) < 0.018)
    front = ~back
    lining = linings(p, n, uv, c, j, w, f, cut)
    sides = [select([p, n, uv, c, j, w, f[front]], np.isin(ix, f[front]))]
    uv[:1087, 1] = (384 + (1.58 - Y[:1087]) * 256 / 0.58) / 1536
    sides.append(select([p, n, uv, c, j, w, f[back]], np.isin(ix, f[back])))
    m.setprim(2, join(*sides, *lining))
    m.setimage(1, atlas, "JPEG", quality=89, subsampling=0, optimize=True)
