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
HAIR_HI = (82, 87, 128)        # cool grey-violet highlight slivers (the shader shows them on the lit side only)
HAIR_V_HI = (0.03, 0.47)       # v range of the clumps that carry highlights (crown, sides)
HAIR_V_PLAIN = (0.53, 0.97)    # v range of the plain clumps (fringe, back, nape): black with ink edges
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
    P.rect(cv, x0, 0, x1, int(0.025 * S), HAIR_ROOT)
    p0 = (HAIR_U0 + HAIR_PAD) * S
    fw = ((HAIR_U1 - HAIR_U0 - 2 * HAIR_PAD) * S) / 8.0
    rng = np.random.default_rng(5)
    # highlights: short, broken slivers running along the clump (v is the clump's length), on the
    # upper face just off its crest (columns 1 to 3), only in the highlighted half of the strip.
    # Each sliver is a thin spindle with a jagged side, and they come in a broken run of two or
    # three dashes, like a brush flicked along the lock.
    va, vb = HAIR_V_HI
    L = vb - va
    runs = [  # (column position, start, end along the clump 0..1, width px)
        (1.55, 0.20, 0.33, 9.0), (1.70, 0.37, 0.50, 7.0), (1.80, 0.54, 0.60, 5.0),
        (2.55, 0.28, 0.40, 6.0), (2.45, 0.44, 0.52, 4.5),
    ]
    for col, s0, s1, w in runs:
        xc = p0 + col * fw
        y0, y1 = (va + L * s0) * S, (va + L * s1) * S
        n = 6
        left, right = [], []
        for k in range(n + 1):
            f = k / n
            yy = y0 + (y1 - y0) * f
            half = 0.5 * w * math.sin(math.pi * f) ** 0.7
            lean = 3.0 * (f - 0.5)
            jag = rng.uniform(0.0, 0.45 * w) if 0 < k < n and k % 2 else 0.0
            left.append((xc + lean - half - jag, yy))
            right.append((xc + lean + half, yy))
        P.polygon(cv, left + right[::-1], HAIR_HI)
    # ink down both sharp edges of every clump (section vertices 0 and 4, and 8 where it wraps)
    for xc, wl, wr in ((p0, 0, 8), (p0 + 4 * fw, 5, 5), (p0 + 8 * fw, 8, 0)):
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
        # inner front of the knee: one short diagonal fold
        ln([(0.24 * pi, k + 0.045), (0.40 * pi, k + 0.015)], 1.2, 1.0, 3.0, 0.8)
        # outer knee fold
        ln([(0.82 * pi, k + 0.03), (0.95 * pi, k)], 1.5, 1.5, 3.0)
        # the break above the flare: one diagonal on the outer front
        ln([(0.62 * pi, 0.26), (0.80 * pi, 0.215)], 1.2, 1.0, 3.0, 0.8)
        # hem break where the cuff rests on the shoe: a shallow curve
        ln([(0.40 * pi, 0.142), (0.5 * pi, 0.134), (0.60 * pi, 0.140)], 1.0, 1.0, 2.5, 0.6)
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
    """Toon eyes in the proxy's own layout: a large amber-brown iris tucked up under the upper lid
    (so the eye reads intent, never staring), a soft grey shadow the lid casts across the top of
    the white, a hard black ring, a big pupil and two hard highlights (a big angled one top left,
    a small dot below right)."""
    box = int(EYE_BOX[2] * S)
    full = cv
    cv = P.canvas(box, box, (214, 204, 196))   # drawn on its own sheet, so nothing spills onto the skin
    for (u, v) in ((0.293, 0.297), (0.703, 0.707)):
        cx, cy = u * box, (v + 0.035) * box
        r = 0.30 * box
        # the lid's shadow over the top of the white
        P.polygon(cv, [(cx - r * 2.0, cy + r * 0.45), (cx + r * 2.0, cy + r * 0.45), (cx + r * 2.0, cy + r * 2.0),
                       (cx - r * 2.0, cy + r * 2.0)], (128, 112, 116), 0.9)
        P.disc(cv, cx, cy, r + 4, (14, 8, 8))
        P.disc(cv, cx, cy, r, (84, 42, 18))
        P.disc(cv, cx, cy - r * 0.18, r * 0.74, (150, 86, 34))
        P.disc(cv, cx, cy - r * 0.30, r * 0.42, (178, 108, 44))
        # the lid's shadow across the top of the iris
        P.polygon(cv, [(cx - r * 1.1, cy + r * 0.30), (cx + r * 1.1, cy + r * 0.30), (cx + r * 1.1, cy + r * 1.1),
                       (cx - r * 1.1, cy + r * 1.1)], (30, 14, 10), 0.85)
        P.disc(cv, cx, cy, r * 0.42, (8, 4, 4))
        # highlights (v is up: +y toward the top of the eye)
        hx, hy, hs = cx - r * 0.38, cy + r * 0.24, r * 0.24
        P.polygon(cv, [(hx - hs, hy), (hx, hy + hs * 0.8), (hx + hs, hy), (hx, hy - hs * 0.8)], (255, 255, 255))
        P.disc(cv, cx + r * 0.36, cy - r * 0.36, r * 0.10, (245, 236, 226))
    full[:box, :box] = cv
