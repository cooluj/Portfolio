"""Flat toon textures: the skin and face sheet, the outfit atlas and the eye.

All colours are picked from the approved design. The face is painted in
manga ink: thick upper lash lines, heavy straight brows, a nose shadow line,
the lip line and a few hatch strokes, all placed by projecting points of the
real head surface into the texture.
"""
import math

import numpy as np

import paint as P

SKIN = (186, 120, 76)
SKIN_SHADE = (150, 92, 58)
INK = (28, 16, 14)
LIP = (150, 84, 66)

# head cylinder mapping (skin texture, v from 0.25 to 1)
TH_K = np.array([-math.pi, -1.2, 0.0, 1.2, math.pi])
U_K = np.array([0.0, 0.12, 0.5, 0.88, 1.0])
Z_K = np.array([1.36, 1.55, 1.72, 1.80])
V_K = np.array([0.25, 0.40, 0.92, 1.0])
FLAT_SKIN_UV = (0.95, 0.12)
EYE_BOX = (0.0, 0.0, 0.25, 0.25)

# outfit atlas
CELL = 64
PALETTE = {
    "Shirt": (40, 37, 46), "ShirtDark": (22, 20, 26), "Button": (150, 104, 50),
    "Trousers": (214, 202, 178), "Belt": (34, 31, 33), "Brass": (204, 156, 64),
    "Loop": (206, 44, 124), "Zip": (70, 64, 58), "ShoeUpper": (240, 236, 228),
    "ShoeSole": (214, 214, 222), "Outsole": (52, 52, 60), "Lace": (232, 230, 224),
    "WatchBand": (26, 26, 30), "WatchCase": (48, 48, 54), "WatchFace": (16, 16, 20),
    "Ink": (10, 8, 12), "Collar": (46, 43, 54),
}
TRIM_U0, TRIM_U1 = 0.75, 1.0


def cell_uv(name):
    i = list(PALETTE).index(name)
    cx, cy = i % 8, i // 8
    return ((cx + 0.5) * CELL / 1024.0, (cy + 0.5) * CELL / 1024.0)


def theta_of(p, yc):
    return math.atan2(p[0], -(p[1] - yc))


def uv_cyl(p, yc):
    th = theta_of(p, yc)
    return float(np.interp(th, TH_K, U_K)), float(np.interp(p[2], Z_K, V_K))


# ---------------------------------------------------------------- outfit

def outfit_atlas(path):
    S = 1024
    cv = P.canvas(S, S, (30, 30, 30))
    for i, (name, col) in enumerate(PALETTE.items()):
        cx, cy = i % 8, i // 8
        P.rect(cv, cx * CELL, cy * CELL, (cx + 1) * CELL, (cy + 1) * CELL, col)
    # hair strip (u .5-.75): ink black with a cool sheen band on the outer faces
    x0, x1 = int(0.5 * S), int(0.75 * S)
    P.rect(cv, x0, 0, x1, S, (26, 25, 32))
    P.rect(cv, x0, 0, x1, int(0.12 * S), (16, 15, 20))
    fw = (x1 - x0) / 6.0
    rng = np.random.default_rng(3)
    # sheen: jagged band across faces 0..2 (the outward side) around 35-55 % of the length
    top = [(x0 + 0.2 * fw, 0.52 * S)]
    for k in range(9):
        xx = x0 + 0.2 * fw + (2.6 * fw) * (k + 0.5) / 9
        top.append((xx, (0.56 if k % 2 else 0.47) * S + rng.uniform(-8, 8)))
    top.append((x0 + 2.8 * fw, 0.5 * S))
    bot = [(x0 + 2.8 * fw, 0.40 * S), (x0 + 1.5 * fw, 0.33 * S), (x0 + 0.2 * fw, 0.40 * S)]
    P.polygon(cv, top + bot, (92, 100, 134))
    P.polygon(cv, [(x0 + 1.0 * fw, 0.45 * S), (x0 + 1.5 * fw, 0.50 * S), (x0 + 2.0 * fw, 0.45 * S),
                   (x0 + 1.5 * fw, 0.38 * S)], (150, 160, 196))
    # trim strip (u .75-1): woven diamond ribbon, 4 repeats over the height
    x0, x1 = int(TRIM_U0 * S), S
    w = x1 - x0
    P.rect(cv, x0, 0, x1, S, (92, 34, 128))
    period = S / 4
    cxm = x0 + w / 2
    for k in range(-1, 6):
        cy = (k + 0.5) * period
        # small half diamonds between the big ones, at the edges
        for sx in (x0 + 18, x1 - 18):
            P.polygon(cv, [(sx, cy + period / 2 - 46), (sx + 26 * (1 if sx < cxm else -1), cy + period / 2),
                           (sx, cy + period / 2 + 46)], (40, 170, 166))
        layers = [(1.00, INK), (0.94, (246, 196, 52)), (0.74, (224, 46, 140)), (0.56, (246, 140, 40)),
                  (0.40, (30, 20, 30)), (0.34, (246, 196, 52)), (0.18, (40, 170, 166))]
        hw, hh = w * 0.40, period * 0.47
        for f, col in layers:
            P.polygon(cv, [(cxm, cy - hh * f), (cxm + hw * f, cy), (cxm, cy + hh * f), (cxm - hw * f, cy)], col)
    # edge borders: blue band with ink lines either side
    for ex, sgn in ((x0, 1), (x1, -1)):
        a, b = sorted((ex, ex + sgn * 22))
        P.rect(cv, a, 0, b, S, (58, 82, 196))
        c, d = sorted((ex + sgn * 22, ex + sgn * 27))
        P.rect(cv, c, 0, d, S, INK)
        e, f2 = sorted((ex, ex + sgn * 4))
        P.rect(cv, e, 0, f2, S, INK)
    P.save(cv, path, "OutfitAtlas")
    return path


# ---------------------------------------------------------------- skin + face

def skin_sheet(path, feat, yc):
    """feat: dict of 3D polylines (lists of points on the head surface)."""
    S = 1024
    cv = P.canvas(S, S, SKIN)

    def px(p3):
        u, v = uv_cyl(p3, yc)
        return (u * S, v * S)

    def line(pts3, w0, w1=None, color=INK, alpha=1.0, wmid=None):
        pts = [px(p) for p in pts3]
        P.stroke(cv, pts, w0, w1, color, alpha, wmid)

    def poly(pts3, color, alpha=1.0):
        P.polygon(cv, [px(p) for p in pts3], color, alpha)

    for name, spec in feat.items():
        kind = spec["kind"]
        if kind == "poly":
            poly(spec["pts"], spec["color"], spec.get("alpha", 1.0))
    for name, spec in feat.items():
        if spec["kind"] == "line":
            line(spec["pts"], spec["w0"], spec.get("w1"), spec.get("color", INK), spec.get("alpha", 1.0),
                 spec.get("wmid"))
    # eye sheet in the corner box: toon eyes in the proxy's own layout
    eye_sheet(cv, S)
    P.save(cv, path, "SkinSheet")
    return path


def eye_sheet(cv, S):
    box = int(EYE_BOX[2] * S)
    P.rect(cv, 0, 0, box, box, (232, 226, 216))
    for (u, v) in ((0.293, 0.297), (0.703, 0.707)):
        cx, cy = u * box, v * box
        r = 0.165 * box
        P.disc(cv, cx, cy, r + 3, INK)
        P.disc(cv, cx, cy, r, (78, 42, 20))
        P.disc(cv, cx, cy - r * 0.18, r * 0.74, (126, 72, 34))
        P.disc(cv, cx, cy, r * 0.42, (12, 8, 8))
        P.disc(cv, cx - r * 0.38, cy + r * 0.38, r * 0.22, (255, 255, 255))
        P.disc(cv, cx + r * 0.35, cy - r * 0.4, r * 0.09, (240, 230, 220))
