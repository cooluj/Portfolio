"""Plain numpy mesh helpers (faces are lists of vertex index lists)."""
import math

import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree


def submesh(co, faces, face_mask, face_uvs=None):
    """Keep faces where face_mask; return co, faces, face_uvs, orig vertex index."""
    keep = [f for f, m in zip(faces, face_mask) if m]
    kuv = [u for u, m in zip(face_uvs, face_mask) if m] if face_uvs is not None else None
    used = sorted({v for f in keep for v in f})
    remap = {v: i for i, v in enumerate(used)}
    return co[used].copy(), [[remap[v] for v in f] for f in keep], kuv, np.array(used)


def vertex_normals(co, faces):
    n = np.zeros_like(co)
    for f in faces:
        p = co[f]
        fn = np.zeros(3)
        for i in range(len(f)):  # Newell normal (area weighted)
            a, b = p[i], p[(i + 1) % len(f)]
            fn += np.array([(a[1] - b[1]) * (a[2] + b[2]),
                            (a[2] - b[2]) * (a[0] + b[0]),
                            (a[0] - b[0]) * (a[1] + b[1])])
        n[f] += fn
    ln = np.linalg.norm(n, axis=1, keepdims=True)
    ln[ln == 0] = 1
    return n / ln


def adjacency(nv, faces):
    adj = [set() for _ in range(nv)]
    for f in faces:
        for i in range(len(f)):
            a, b = f[i], f[(i + 1) % len(f)]
            adj[a].add(b)
            adj[b].add(a)
    return [np.array(sorted(a), dtype=np.int64) for a in adj]


def edge_count(faces):
    ec = {}
    for f in faces:
        for i in range(len(f)):
            e = tuple(sorted((f[i], f[(i + 1) % len(f)])))
            ec[e] = ec.get(e, 0) + 1
    return ec


def boundary_verts(nv, faces):
    m = np.zeros(nv, dtype=bool)
    for (a, b), c in edge_count(faces).items():
        if c == 1:
            m[a] = m[b] = True
    return m


def boundary_loops(faces):
    """Ordered boundary loops, oriented consistently with the faces."""
    directed = {}
    for f in faces:
        for i in range(len(f)):
            directed[(f[i], f[(i + 1) % len(f)])] = True
    nxt = {}
    for (a, b) in directed:
        if (b, a) not in directed:
            nxt[b] = a  # walk the boundary opposite to face winding
    loops, seen = [], set()
    for s in list(nxt):
        if s in seen:
            continue
        loop, cur = [], s
        while cur not in seen and cur in nxt:
            seen.add(cur)
            loop.append(cur)
            cur = nxt[cur]
        if len(loop) > 2:
            loops.append(loop)
    return loops


def laplacian(co, faces, iters=5, lam=0.5, pin=None, weight=None):
    adj = adjacency(len(co), faces)
    c = co.copy()
    w = np.ones(len(co)) if weight is None else weight
    for _ in range(iters):
        avg = np.array([c[a].mean(0) if len(a) else c[i] for i, a in enumerate(adj)])
        step = (avg - c) * (lam * w)[:, None]
        if pin is not None:
            step[pin] = 0
        c += step
    return c


def taubin(co, faces, iters=5, lam=0.5, mu=-0.53, pin=None, weight=None):
    """Smoothing that keeps volume (alternating shrink and inflate)."""
    c = co
    for _ in range(iters):
        c = laplacian(c, faces, 1, lam, pin, weight)
        c = laplacian(c, faces, 1, mu, pin, weight)
    return c


def fbm(p, scale=1.0, octaves=3):
    v = 0.0
    amp = 1.0
    for o in range(octaves):
        v += amp * noise.noise(Vector(p) * scale * (2 ** o))
        amp *= 0.5
    return v


def bvh(co, faces):
    return BVHTree.FromPolygons([Vector(c) for c in co], [list(f) for f in faces])


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def triangulate(faces):
    out = []
    for f in faces:
        for i in range(1, len(f) - 1):
            out.append([f[0], f[i], f[i + 1]])
    return out


def rot_matrix(axis, ang):
    axis = np.asarray(axis, dtype=float)
    axis = axis / np.linalg.norm(axis)
    a = math.cos(ang / 2)
    b, c, d = -axis * math.sin(ang / 2)
    return np.array([[a * a + b * b - c * c - d * d, 2 * (b * c + a * d), 2 * (b * d - a * c)],
                     [2 * (b * c - a * d), a * a + c * c - b * b - d * d, 2 * (c * d + a * b)],
                     [2 * (b * d + a * c), 2 * (c * d - a * b), a * a + d * d - b * b - c * c]])


class MeshBuilder:
    """Accumulate verts, faces, per-loop uvs and per-face material index."""

    def __init__(self):
        self.co, self.faces, self.uvs, self.mat = [], [], [], []

    def v(self, p):
        self.co.append(np.asarray(p, dtype=float))
        return len(self.co) - 1

    def f(self, idx, uv=None, mat=0):
        self.faces.append(list(idx))
        self.uvs.append(uv if uv is not None else [(0.0, 0.0)] * len(idx))
        self.mat.append(mat)

    def extend(self, co, faces, uvs=None, mat=0):
        base = len(self.co)
        self.co.extend(np.asarray(co, dtype=float))
        for i, f in enumerate(faces):
            self.f([base + v for v in f], uvs[i] if uvs is not None else None, mat)
        return base

    def arrays(self):
        return np.array(self.co), self.faces, self.uvs, self.mat
