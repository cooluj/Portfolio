"""Register uncollapsed MakeHuman arms to the figure's rest joints, keeping skin and action names."""

import json
from pathlib import Path

import numpy as np
from scipy.interpolate import RBFInterpolator

from features import join, normals, select
from model import mix, smooth


def source(folder):
    folder = Path(folder)
    positions = []
    faces = []
    groups = {}
    for line in (folder / "base.obj").read_text().splitlines():
        if line.startswith("v "):
            positions.append(list(map(float, line.split()[1:4])))
        if line.startswith("g "):
            g = line.split()[1]
        if line.startswith("f "):
            a = [int(k.split("/")[0]) - 1 for k in line.split()[1:]]
            if g == "body":
                for i in range(2, len(a)):
                    faces.append((a[0], a[i - 1], a[i]))
            elif g.startswith("joint"):
                groups.setdefault(g, set()).update(a)
    pos = np.array(positions) / 10.0
    rig = json.loads((folder / "rig.json").read_text())
    bones = {
        b: pos[list(groups[v["head"]["cube_name"]])].mean(0)
        for b, v in rig.items()
        if "cube_name" in v["head"]
    }
    weights = json.loads((folder / "weights.json").read_text())["weights"]
    return pos, np.array(faces), bones, weights


def arm_data(m, folder):
    src, faces, bones, weights = source(folder)
    W = np.zeros((len(src), len(m.bones)))
    for b, pairs in weights.items():
        if b in m.bn and len(pairs):
            ids, w = np.array(pairs).T
            W[ids.astype(int), m.bn[b]] = w
    ind = np.argsort(-W, axis=1)[:, :4]
    w = np.take_along_axis(W, ind, axis=1)
    w /= np.maximum(w.sum(1)[:, None], 1e-12)
    dest = {key: m.pose()[m.byn[key], :3, 3] for key in bones if key in m.byn}
    for sg, side in [(1, "l"), (-1, "r")]:
        names = [
            b
            for b in dest
            if b.endswith("_" + side) and b.split("_")[0] not in ("calf", "thigh", "foot", "ball")
        ]
        q = (src[:, 0] * sg > 0.15) & (
            W[:, [m.bn[b] for b in names if not b.startswith("clavicle")]].sum(1) > 0.4
        )
        ids, index = np.unique(faces[q[faces].all(1)], return_inverse=True)
        src_a = src[ids]
        tri = index.reshape(-1, 3)
        joints = ind[ids]
        wt = w[ids]
        sb, tb = [np.array([d[k] for k in names]) for d in [bones, dest]]
        now = RBFInterpolator(sb, tb, kernel="thin_plate_spline", degree=1, smoothing=0.00004)(
            src_a
        )
        u, e, h = [dest[name + "_" + side] for name in ["upperarm", "lowerarm", "hand"]]
        eu = e - u
        he = h - e
        upper = ((now - u) @ eu) / (eu @ eu)
        lower = ((now - e) @ he) / (he @ he)
        axis_up = u + upper[:, None] * eu
        axis_low = e + lower[:, None] * he
        cent = mix(axis_up, axis_low, smooth(0.78, 1.07, upper)[:, None])
        rr = now - cent
        yield now, rr, upper, lower, joints, wt, tri


def arms(m, folder):
    parts = [m.prim(1)]
    for now, rr, upper, lower, jj, ww, tri in arm_data(m, folder):
        # mild muscle line from the brachioradialis toward the thumb, taper under the watch
        extra = 0.087 * np.exp(-(((upper - 0.67) / 0.23) ** 2)) + 0.065 * np.exp(
            -(((lower - 0.26) / 0.28) ** 2)
        )
        now += rr * extra[:, None]
        nn = normals(now, tri)
        uv = np.column_stack(
            [0.579 + 0.014 * np.clip(lower * 1.6, -0.8, 1), 0.914 + 0.016 * nn[:, 1]]
        )
        c = np.ones_like(ww) * 65535
        c[:, :3] *= (0.98 - 0.61 * smooth(0.78, 0.59, upper) - 0.07 * np.maximum(0, -nn[:, 2]))[
            :, None
        ]
        data = select([now, nn, uv, c, jj, ww, tri], upper > 0.36)
        parts.append(data)
    m.setprim(1, join(*parts))
