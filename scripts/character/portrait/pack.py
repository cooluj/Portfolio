"""Lossless track deduplication, sub-degree key reduction and core glTF normalized attributes."""

import numpy as np

from model import mix, unit


def samples(times, values, tol=0.00023):
    # Keep endpoints and recursively split at the largest quaternion error.
    keep = {0, len(values) - 1}

    def split(a, b):
        if b - a <= 1:
            return
        t = (times[a + 1 : b] - times[a]) / (times[b] - times[a])
        x, y = values[a], values[b]
        pred = unit(mix(x, y if x @ y >= 0 else -y, t))
        err = np.minimum(
            np.linalg.norm(pred - values[a + 1 : b], axis=1),
            np.linalg.norm(pred + values[a + 1 : b], axis=1),
        )
        if err.max() < tol:
            return
        k = int(err.argmax()) + a + 1
        keep.add(k)
        split(a, k)
        split(k, b)

    split(0, len(values) - 1)
    return sorted(keep)


def pack(m):
    g = m.g
    for p in m.prims:
        attrs = p["attributes"]
        i = attrs["WEIGHTS_0"]
        w = np.rint(m.arr[i] * 65535.0).astype("int32")
        w[np.arange(len(w)), w.argmax(axis=1)] += 65535 - w.sum(axis=1)
        assert (w >= 0).all() and (w.sum(axis=1) == 65535).all()
        m.arr[i] = w.astype("<u2")
        g["accessors"][i].update(componentType=5123, normalized=True)
        m.arr[attrs["JOINTS_0"]][w == 0] = 0
        if "COLOR_0" in attrs:
            i = attrs["COLOR_0"]
            m.arr[i] = np.rint(m.arr[i] / 257.0).astype("u1")
            g["accessors"][i].update(componentType=5121, normalized=True)
        i = attrs["TEXCOORD_0"]
        if m.arr[i].min() >= 0 and m.arr[i].max() <= 1:
            m.arr[i] = np.rint(m.arr[i] * 65535.0).astype("<u2")
            g["accessors"][i].update(componentType=5123, normalized=True)
    for a in g["animations"]:
        channels = []
        samplers = []
        for chan in a["channels"]:
            s = a["samplers"][chan["sampler"]]
            target = chan["target"]
            node = m.nodes[target["node"]]["name"]
            path = target["path"]
            vals = m.arr[s["output"]]
            if path in ("scale", "translation") and node != "pelvis":
                rest = m.nodes[target["node"]].get(
                    path, [1, 1, 1] if path == "scale" else [0, 0, 0]
                )
                assert np.max(np.abs(vals - rest)) < 0.00001
                continue
            if path == "scale":
                continue
            if path == "rotation":
                times = m.arr[s["input"]]
                vals = unit(vals)
                for idx in range(1, len(vals)):
                    if vals[idx] @ vals[idx - 1] < 0:
                        vals[idx] *= -1.0
                if (
                    len(vals) > 2
                    and s["interpolation"] == "LINEAR"
                    and a["name"] == "idle"
                    and not node.startswith(("foot", "thigh", "calf", "ball", "pelvis"))
                ):
                    ix = samples(times, vals, 0.00032 if "_0" in node else 0.00012)
                    times = times[ix]
                    vals = vals[ix]
                s["input"] = m.add(times, "SCALAR")
                s["output"] = m.add(vals, "VEC4")
            chan["sampler"] = len(samplers)
            channels.append(chan)
            samplers.append(s)
        a.update(channels=channels, samplers=samplers)
    aa = []
    ar = []
    vv = []
    views = []
    seen = {}

    def copyview(i):
        vv.append(g["bufferViews"][i].copy())
        views.append(m.views[i])
        return len(vv) - 1

    def register(i):
        a = g["accessors"][i].copy()
        x = m.arr[i]
        key = (x.dtype.str, x.shape, x.tobytes(), a["type"], "min" in a)
        if key not in seen:
            a["bufferView"] = copyview(a["bufferView"])
            seen[key] = len(aa)
            aa.append(a)
            ar.append(x)
        return seen[key]

    for p in m.prims:
        for k, i in p["attributes"].items():
            p["attributes"][k] = register(i)
        p["indices"] = register(p["indices"])
        for target in p.get("targets", []):
            for k, i in target.items():
                target[k] = register(i)
                vv[aa[target[k]]["bufferView"]]["target"] = 34962
    for sk in g["skins"]:
        sk["inverseBindMatrices"] = register(sk["inverseBindMatrices"])
    for a in g["animations"]:
        for s in a["samplers"]:
            s["input"] = register(s["input"])
            s["output"] = register(s["output"])
    for im in g["images"]:
        im["bufferView"] = copyview(im["bufferView"])
    g["accessors"] = aa
    g["bufferViews"] = vv
    g["asset"]["generator"] = "Portfolio character / portrait study, based on the Blender figure"
    m.arr = ar
    m.views = views
