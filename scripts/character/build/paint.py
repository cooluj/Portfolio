"""Tiny numpy painter for flat, toon-ready textures.

Canvases are float arrays (H, W, 3) in sRGB 0..1, row 0 at the bottom (the
same way round as Blender UVs). Shapes are drawn with signed distances and a
one pixel smoothstep, so edges stay hard but not jagged.
"""
import numpy as np


def canvas(h, w, color):
    c = np.zeros((h, w, 3), dtype=np.float32)
    c[:] = np.array(color, dtype=np.float32) / (255.0 if max(color) > 1 else 1.0)
    return c


def rgb(c):
    c = np.asarray(c, dtype=np.float32)
    return c / 255.0 if c.max() > 1 else c


def _seg_dist(px, py, ax, ay, bx, by):
    """Distance from points to segment ab, and the parameter t along it."""
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy
    if L2 < 1e-12:
        return np.hypot(px - ax, py - ay), np.zeros_like(px)
    t = np.clip(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1)
    return np.hypot(px - (ax + t * dx), py - (ay + t * dy)), t


def blend(cv, mask, color, alpha=1.0, region=None):
    color = rgb(color)
    a = np.clip(mask * alpha, 0, 1)[..., None]
    if region is None:
        cv[:] = cv * (1 - a) + color * a
    else:
        y0, y1, x0, x1 = region
        sub = cv[y0:y1, x0:x1]
        sub[:] = sub * (1 - a) + color * a


def stroke(cv, pts, w0, w1=None, color=(0, 0, 0), alpha=1.0, wmid=None, scale=(1.0, 1.0)):
    """Tapered brush stroke through pts (pixel coords x, y). Widths in pixels.

    wmid makes the stroke swell in the middle (classic ink line). scale
    stretches distances (for anisotropic canvases): x distances are divided
    by scale[0] and y by scale[1] before measuring.
    """
    pts = np.asarray(pts, dtype=np.float64)
    if w1 is None:
        w1 = w0
    H, W = cv.shape[:2]
    pad = max(w0, w1, wmid or 0) + 3
    x0 = int(max(0, np.floor(pts[:, 0].min() - pad * scale[0])))
    x1 = int(min(W, np.ceil(pts[:, 0].max() + pad * scale[0]) + 1))
    y0 = int(max(0, np.floor(pts[:, 1].min() - pad * scale[1])))
    y1 = int(min(H, np.ceil(pts[:, 1].max() + pad * scale[1]) + 1))
    if x1 <= x0 or y1 <= y0:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float64)
    xx = (xx + 0.5) / scale[0]
    yy = (yy + 0.5) / scale[1]
    P = pts / np.array(scale)
    seglen = np.hypot(*(np.diff(P, axis=0).T))
    cum = np.concatenate([[0], np.cumsum(seglen)])
    total = max(cum[-1], 1e-9)
    best = np.full(xx.shape, 1e9)
    for i in range(len(P) - 1):
        d, t = _seg_dist(xx, yy, P[i, 0], P[i, 1], P[i + 1, 0], P[i + 1, 1])
        s = (cum[i] + t * seglen[i]) / total
        if wmid is not None:
            w = np.where(s < 0.5, w0 + (wmid - w0) * np.sin(np.pi * s), w1 + (wmid - w1) * np.sin(np.pi * s))
        else:
            w = w0 + (w1 - w0) * s
        best = np.minimum(best, d - 0.5 * w)
    m = np.clip(0.5 - best, 0, 1)
    blend(cv, m, color, alpha, (y0, y1, x0, x1))


def polygon(cv, pts, color, alpha=1.0, feather=0.7):
    """Filled polygon (pixel coords), soft by about one pixel at the edge."""
    pts = np.asarray(pts, dtype=np.float64)
    H, W = cv.shape[:2]
    x0 = int(max(0, np.floor(pts[:, 0].min() - 2)))
    x1 = int(min(W, np.ceil(pts[:, 0].max() + 3)))
    y0 = int(max(0, np.floor(pts[:, 1].min() - 2)))
    y1 = int(min(H, np.ceil(pts[:, 1].max() + 3)))
    if x1 <= x0 or y1 <= y0:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float64)
    xx += 0.5
    yy += 0.5
    inside = np.zeros(xx.shape, dtype=bool)
    dist = np.full(xx.shape, 1e9)
    n = len(pts)
    for i in range(n):
        ax, ay = pts[i]
        bx, by = pts[(i + 1) % n]
        cond = ((ay > yy) != (by > yy)) & (xx < (bx - ax) * (yy - ay) / ((by - ay) + 1e-12) + ax)
        inside ^= cond
        d, _ = _seg_dist(xx, yy, ax, ay, bx, by)
        dist = np.minimum(dist, d)
    sd = np.where(inside, -dist, dist)
    m = np.clip(0.5 - sd / feather, 0, 1)
    blend(cv, m, color, alpha, (y0, y1, x0, x1))


def disc(cv, cx, cy, r, color, alpha=1.0):
    H, W = cv.shape[:2]
    x0, x1 = int(max(0, cx - r - 2)), int(min(W, cx + r + 3))
    y0, y1 = int(max(0, cy - r - 2)), int(min(H, cy + r + 3))
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float64)
    d = np.hypot(xx + 0.5 - cx, yy + 0.5 - cy) - r
    blend(cv, np.clip(0.5 - d, 0, 1), color, alpha, (y0, y1, x0, x1))


def rect(cv, x0, y0, x1, y1, color):
    H, W = cv.shape[:2]
    cv[max(0, int(y0)):min(H, int(y1)), max(0, int(x0)):min(W, int(x1))] = rgb(color)


def save(cv, path, name):
    import bpy
    H, W = cv.shape[:2]
    img = bpy.data.images.new(name, W, H, alpha=False)
    rgba = np.ones((H, W, 4), dtype=np.float32)
    rgba[..., :3] = np.clip(cv, 0, 1)
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    return img
