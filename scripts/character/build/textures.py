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
    "Shirt": (30, 26, 30), "ShirtDark": (18, 16, 20), "Button": (150, 104, 50),
    "Trousers": (204, 194, 178), "Belt": (28, 25, 27), "Brass": (204, 156, 64),
    "Loop": (206, 44, 124), "Zip": (70, 64, 58), "ShoeUpper": (226, 216, 204),
    "ShoeSole": (204, 202, 206), "Outsole": (40, 40, 46), "Lace": (236, 232, 224),
    "WatchBand": (22, 22, 26), "WatchCase": (48, 48, 54), "WatchFace": (14, 14, 18),
    "Ink": (12, 10, 16), "Collar": (40, 36, 42),
}
TRIM_U0, TRIM_U1 = 0.75, 1.0
HAIR_U0, HAIR_U1, HAIR_PAD = 0.5, 0.75, 8 / 1024.0
HAIR = (24, 23, 30)            # near black, a touch cool
HAIR_ROOT = (15, 15, 20)
HAIR_HI = (128, 146, 206)      # painted highlight (the shader shows it on the lit side only)
STROKE = (44, 34, 38)          # fold and seam ink on the pale trousers and shoes

# trousers unwrap (u 0..0.5): legs below the crotch, one quarter each, and the hips above
TR_LEG_V = (0.40, 0.90)
TR_LEG_Z = (0.0, 0.86)
TR_HIP_V = (0.925, 1.0)
TR_HIP_Z = (0.86, 1.075)
# shoe strip (u 0..0.5, v 0.20..0.38): u runs heel to toe, v around the profile
SHOE_BOX = (0.0, 0.20, 0.5, 0.38)


def cell_uv(name):
    i = list(PALETTE).index(name)
    cx, cy = i % 8, i // 8
    return ((cx + 0.5) * CELL / 1024.0, (cy + 0.5) * CELL / 1024.0)


def tr_leg_uv(alpha, z, side):
    """alpha: angle round the leg from the inner seam (0) through front (pi/2), outer (pi), back."""
    u0 = 0.0 if side == "l" else 0.25
    u = u0 + 0.25 * (0.02 + 0.96 * alpha / (2 * math.pi))
    t = (z - TR_LEG_Z[0]) / (TR_LEG_Z[1] - TR_LEG_Z[0])
    return u, TR_LEG_V[0] + (TR_LEG_V[1] - TR_LEG_V[0]) * min(max(t, 0.0), 1.0)


def tr_hip_uv(theta, z):
    """theta: angle round the hips, 0 at the front, +pi/2 at his left, +-pi at the back."""
    u = 0.5 * (0.01 + 0.98 * (theta + math.pi) / (2 * math.pi))
    t = (z - TR_HIP_Z[0]) / (TR_HIP_Z[1] - TR_HIP_Z[0])
    return u, TR_HIP_V[0] + (TR_HIP_V[1] - TR_HIP_V[0]) * min(max(t, 0.0), 1.0)


def shoe_uv(s, q):
    """s: 0 heel .. 1 toe, q: 0..1 round the profile (see garments.SHOE_PROFILE)."""
    x0, y0, x1, y1 = SHOE_BOX
    return x0 + (x1 - x0) * (0.02 + 0.96 * s), y0 + (y1 - y0) * (0.02 + 0.96 * q)


def theta_of(p, yc):
    return math.atan2(p[0], -(p[1] - yc))


def uv_cyl(p, yc):
    th = theta_of(p, yc)
    return float(np.interp(th, TH_K, U_K)), float(np.interp(p[2], Z_K, V_K))


# ---------------------------------------------------------------- outfit

def _hair_strip(cv, S):
    x0, x1 = int(HAIR_U0 * S), int(HAIR_U1 * S)
    P.rect(cv, x0, 0, x1, S, HAIR)
    P.rect(cv, x0, 0, x1, int(0.10 * S), HAIR_ROOT)
    p0 = (HAIR_U0 + HAIR_PAD) * S
    fw = ((HAIR_U1 - HAIR_U0 - 2 * HAIR_PAD) * S) / 8.0
    rng = np.random.default_rng(5)
    # one hard, jagged highlight per clump on the top faces (columns 1 and 2), a thin crescent
    # across the clump a third of the way along it
    xa, xb = p0 + 0.85 * fw, p0 + 3.15 * fw
    n = 7
    top, bot = [], []
    for k in range(n + 1):
        f = k / n
        xx = xa + (xb - xa) * f
        arch = math.sin(math.pi * f)
        top.append((xx, (0.36 + 0.07 * arch) * S + (rng.uniform(4, 10) if k % 2 else 0)))
        bot.append((xx, (0.33 + 0.05 * arch) * S - (rng.uniform(2, 8) if k % 2 == 0 else 0)))
    P.polygon(cv, top + bot[::-1], HAIR_HI)
    # ink down both sharp edges of every clump (section vertices 0 and 4, and 8 where it wraps)
    for xc, wl, wr in ((p0, 0, 7), (p0 + 4 * fw, 4, 4), (p0 + 8 * fw, 7, 0)):
        P.rect(cv, xc - wl, 0, xc + wr, S, PALETTE["Ink"])


def _trim_strip(cv, S):
    """Woven ribbon: blue piping either side, nested gold diamonds on tiles that cycle magenta,
    purple and teal, with a small orange accent at the heart."""
    x0, x1 = int(TRIM_U0 * S), S
    w = x1 - x0
    cxm = x0 + w / 2
    period = S / 4
    tiles = [(204, 44, 146), (96, 36, 134), (34, 160, 158)]
    inner = [(96, 36, 134), (34, 160, 158), (204, 44, 146)]
    gold = (246, 196, 52)
    P.rect(cv, x0, 0, x1, S, (96, 36, 134))
    for k in range(-1, 6):
        cy = (k + 0.5) * period
        t = tiles[k % 3]
        P.rect(cv, x0, cy - period / 2, x1, cy + period / 2, t)
        hw, hh = w * 0.36, period * 0.46
        layers = [(1.00, PALETTE["Ink"]), (0.90, gold), (0.70, inner[k % 3]), (0.56, gold),
                  (0.40, PALETTE["Ink"]), (0.32, tiles[(k + 1) % 3]), (0.17, (246, 140, 40))]
        for f, col in layers:
            P.polygon(cv, [(cxm, cy - hh * f), (cxm + hw * f, cy), (cxm, cy + hh * f), (cxm - hw * f, cy)], col)
        # small gold half diamonds in the gaps at the edges
        for sx, sg in ((x0 + 30, 1), (x1 - 30, -1)):
            yy = cy + period / 2
            P.polygon(cv, [(sx, yy - 40), (sx + sg * 24, yy), (sx, yy + 40)], gold)
        P.rect(cv, x0, cy + period / 2 - 2, x1, cy + period / 2 + 2, PALETTE["Ink"])
    for ex, sgn in ((x0, 1), (x1, -1)):
        a, b = sorted((ex, ex + sgn * 24))
        P.rect(cv, a, 0, b, S, (54, 84, 204))
        c, d = sorted((ex + sgn * 24, ex + sgn * 30))
        P.rect(cv, c, 0, d, S, PALETTE["Ink"])
        e, f2 = sorted((ex, ex + sgn * 5))
        P.rect(cv, e, 0, f2, S, PALETTE["Ink"])


def _trouser_region(cv, S, knee_z):
    x1 = int(0.5 * S)
    P.rect(cv, 0, int((TR_LEG_V[0] - 0.01) * S), x1, S, PALETTE["Trousers"])

    def leg_px(alpha, z, side):
        u, v = tr_leg_uv(alpha, z, side)
        return (u * S, v * S)

    def hip_px(theta, z):
        u, v = tr_hip_uv(theta, z)
        return (u * S, v * S)

    pi = math.pi
    for side in ("l", "r"):
        def ln(pts, w0, w1=None, wmid=None, alpha=0.9):
            P.stroke(cv, [leg_px(a, z, side) for a, z in pts], w0, w1, STROKE, alpha, wmid)
        k = knee_z
        # back of the knee: stacked V folds
        for j, dz in enumerate((0.0, 0.035, 0.07)):
            zc = k - 0.02 + dz
            ln([(1.5 * pi - 0.55, zc + 0.022), (1.5 * pi, zc), (1.5 * pi + 0.5, zc + 0.026)], 1.5, 1.5, 4.0)
        # inner front of the knee: two short diagonal folds
        ln([(0.25 * pi, k + 0.05), (0.42 * pi, k + 0.02)], 1.5, 1.5, 3.5)
        ln([(0.22 * pi, k - 0.01), (0.38 * pi, k - 0.04)], 1.5, 1.5, 3.0)
        # outer knee fold
        ln([(0.82 * pi, k + 0.03), (0.95 * pi, k)], 1.5, 1.5, 3.0)
        # the break above the flare, front and outer
        ln([(0.38 * pi, 0.27), (0.55 * pi, 0.235), (0.72 * pi, 0.25)], 1.5, 1.5, 4.0)
        ln([(0.85 * pi, 0.22), (1.05 * pi, 0.19)], 1.5, 1.5, 3.0)
        # hem break where the cuff rests on the shoe
        ln([(0.30 * pi, 0.15), (0.5 * pi, 0.128), (0.70 * pi, 0.15)], 1.5, 1.5, 4.5)
        # hem stitch line
        P.rect(cv, (0.0 if side == "l" else 0.25) * S, (TR_LEG_V[0] - 0.01) * S,
               (0.25 if side == "l" else 0.5) * S, (TR_LEG_V[0] + 0.004) * S, PALETTE["Trousers"])
    # hips: fly with its J curve and the front pocket openings
    P.stroke(cv, [hip_px(0.0, 1.035), hip_px(0.0, 0.92), hip_px(-0.12, 0.885)], 2.0, 2.0, STROKE, 0.95, 3.5)
    P.stroke(cv, [hip_px(0.18, 1.035), hip_px(0.18, 0.93), hip_px(0.06, 0.89)], 1.2, 1.2, STROKE, 0.6, 2.0)
    for sg in (1, -1):
        P.stroke(cv, [hip_px(sg * 0.62, 1.05), hip_px(sg * 0.85, 1.0), hip_px(sg * 1.12, 0.955)], 1.5, 1.5, STROKE,
                 0.9, 3.5)
    # waistband seam
    P.stroke(cv, [hip_px(-pi, 1.040), hip_px(pi, 1.040)], 1.5, 1.5, STROKE, 0.5)


def _shoe_strip(cv, S, profile_q):
    """profile_q: dict of q positions round the profile (outsole, midsole, upper bands)."""
    x0, y0, x1, y1 = [c * S for c in SHOE_BOX]
    P.rect(cv, x0, y0 - 4, x1, y1 + 4, PALETTE["ShoeUpper"])

    def px(s, q):
        u, v = shoe_uv(s, q)
        return (u * S, v * S)

    def band(qa, qb, col):
        (_, ya), (_, yb) = px(0, qa), px(0, qb)
        P.rect(cv, x0, min(ya, yb), x1, max(ya, yb), col)

    qo, qm = profile_q["outsole"], profile_q["midsole"]
    # outsole at both ends of the profile (it wraps under the shoe), then the midsole
    band(0.0, qo, PALETTE["Outsole"])
    band(1.0 - qo, 1.0, PALETTE["Outsole"])
    band(qo, qm, PALETTE["ShoeSole"])
    band(1.0 - qm, 1.0 - qo, PALETTE["ShoeSole"])
    # ink where sole meets upper and outsole meets midsole
    for q in (qo, qm, 1.0 - qm, 1.0 - qo):
        a, b = px(0, q)
        P.rect(cv, x0, b - 1.5, x1, b + 1.5, PALETTE["Ink"])
    # panels on the upper: toe cap, heel counter, a swoosh-free side panel and the eyestay
    for sideq in (0.0, 1.0):
        def q_up(f):   # f 0 = sole edge, 1 = top centre
            return qm + (0.5 - qm) * f if sideq == 0.0 else 1.0 - qm - (0.5 - qm) * f
        P.stroke(cv, [px(0.70, q_up(0.0)), px(0.74, q_up(0.5)), px(0.80, q_up(1.0))], 2.0, 2.0, STROKE, 0.95)
        P.stroke(cv, [px(0.30, q_up(0.0)), px(0.24, q_up(0.55)), px(0.12, q_up(0.75))], 2.0, 2.0, STROKE, 0.95)
        P.stroke(cv, [px(0.30, q_up(0.25)), px(0.50, q_up(0.32)), px(0.66, q_up(0.25))], 1.5, 1.5, STROKE, 0.8)
        P.stroke(cv, [px(0.38, q_up(0.72)), px(0.70, q_up(0.80))], 1.5, 1.5, STROKE, 0.8)
        # perforations on the toe cap
        for i in range(3):
            for j in range(2):
                a, b = px(0.82 + 0.04 * i, q_up(0.55 + 0.15 * j))
                P.disc(cv, a, b, 1.6, STROKE, 0.6)


def outfit_atlas(path, knee_z=0.52, shoe_q=None):
    S = 1024
    cv = P.canvas(S, S, (30, 30, 30))
    for i, (name, col) in enumerate(PALETTE.items()):
        cx, cy = i % 8, i // 8
        P.rect(cv, cx * CELL, cy * CELL, (cx + 1) * CELL, (cy + 1) * CELL, col)
    _hair_strip(cv, S)
    _trim_strip(cv, S)
    _trouser_region(cv, S, knee_z)
    _shoe_strip(cv, S, shoe_q or dict(outsole=0.12, midsole=0.27))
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
    """Toon eyes in the proxy's own layout: a large warm brown iris that fills the opening, shaded
    dark under the lid, and two hard highlights (a big angled one top left, a small dot below right)."""
    box = int(EYE_BOX[2] * S)
    P.rect(cv, 0, 0, box, box, (212, 202, 194))
    for (u, v) in ((0.293, 0.297), (0.703, 0.707)):
        cx, cy = u * box, v * box
        r = 0.25 * box
        P.disc(cv, cx, cy, r + 3, (20, 12, 10))
        P.disc(cv, cx, cy, r, (92, 50, 24))
        P.disc(cv, cx, cy - r * 0.15, r * 0.72, (138, 80, 36))
        # the lid's shadow across the top of the iris
        P.polygon(cv, [(cx - r * 1.1, cy + r * 0.38), (cx + r * 1.1, cy + r * 0.38), (cx + r * 1.1, cy + r * 1.1),
                       (cx - r * 1.1, cy + r * 1.1)], (40, 20, 14), 0.75)
        P.disc(cv, cx, cy, r * 0.40, (10, 6, 6))
        # highlights (v is up: +y toward the top of the eye)
        hx, hy, hs = cx - r * 0.38, cy + r * 0.32, r * 0.24
        P.polygon(cv, [(hx - hs, hy), (hx, hy + hs * 0.8), (hx + hs, hy), (hx, hy - hs * 0.8)], (255, 255, 255))
        P.disc(cv, cx + r * 0.36, cy - r * 0.36, r * 0.09, (245, 236, 226))
