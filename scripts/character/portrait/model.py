"""Read, skin, and repack the Portfolio character, retaining the original GLB schema."""

import io
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation as R


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, w):
    return a + (b - a) * w


class Model:
    def __init__(self, path):
        self.raw = Path(path).read_bytes()
        n = struct.unpack_from("<I", self.raw, 12)[0]
        self.g = g = json.loads(self.raw[20 : 20 + n])
        self.buf = self.raw[28 + n :]
        self.views = [
            self.buf[v.get("byteOffset", 0) : v.get("byteOffset", 0) + v["byteLength"]]
            for v in g["bufferViews"]
        ]
        self.arr = [
            np.frombuffer(
                self.views[a["bufferView"]],
                {5126: "<f4", 5123: "<u2", 5121: "u1", 5125: "<u4"}[a["componentType"]],
                offset=a.get("byteOffset", 0),
            )
            .reshape(a["count"], -1)
            .copy()
            for a in g["accessors"]
        ]
        self.prims = [p for m in g["meshes"] for p in m["primitives"]]
        self.nodes = g["nodes"]
        self.bones = g["skins"][0]["joints"]
        self.bn = {self.nodes[j]["name"]: i for i, j in enumerate(self.bones)}
        self.byn = {n["name"]: j for j, n in enumerate(self.nodes)}
        self.parent = {c: i for i, n in enumerate(self.nodes) for c in n.get("children", [])}
        self.keys = {
            a["name"]: {
                (self.nodes[c["target"]["node"]]["name"], c["target"]["path"]): a["samplers"][
                    c["sampler"]
                ]
                for c in a["channels"]
            }
            for a in g["animations"]
        }
        self.ib = (
            self.arr[g["skins"][0]["inverseBindMatrices"]].reshape(-1, 4, 4).transpose(0, 2, 1)
        )

    def prim(self, i):
        p = self.prims[i]
        result = []
        for k in ("POSITION", "NORMAL", "TEXCOORD_0", "COLOR_0", "JOINTS_0", "WEIGHTS_0"):
            idx = p["attributes"].get(k)
            data = self.arr[idx] if idx is not None else None
            if idx is not None and self.g["accessors"][idx].get("normalized"):
                if k == "COLOR_0" and data.dtype == np.uint8:
                    data = data.astype(float) * 257
                elif k != "COLOR_0":
                    data = data.astype(float) / np.iinfo(data.dtype).max
            result.append(data)
        return result + [self.arr[p["indices"]].reshape(-1, 3)]

    def setprim(self, i, attrs):
        p = self.prims[i]
        for idx, att in zip(
            [
                p["attributes"].get(k)
                for k in ("POSITION", "NORMAL", "TEXCOORD_0", "COLOR_0", "JOINTS_0", "WEIGHTS_0")
            ]
            + [p["indices"]],
            attrs,
        ):
            if idx is None:
                continue
            self.arr[idx] = np.array(att, dtype=self.arr[idx].dtype).reshape(
                -1, self.arr[idx].shape[-1]
            )

    def image(self, i):
        return Image.open(io.BytesIO(self.views[self.g["images"][i]["bufferView"]])).convert("RGB")

    def setimage(self, i, im, mode="PNG", **kw):
        buffer = io.BytesIO()
        im.save(buffer, mode, **kw)
        info = self.g["images"][i]
        self.views[info["bufferView"]] = buffer.getvalue()
        info["mimeType"] = "image/" + mode.lower()

    def add(self, data, typ):
        arr = np.array(data, dtype="<f4").reshape(len(data), -1)
        a = {"bufferView": len(self.views), "componentType": 5126, "count": len(data), "type": typ}
        if typ == "SCALAR":
            a.update(min=[float(arr.min())], max=[float(arr.max())])
        self.views.append(b"")
        self.arr.append(arr)
        self.g["bufferViews"].append({"buffer": 0, "byteLength": arr.nbytes})
        self.g["accessors"].append(a)
        return len(self.arr) - 1

    def save(self, path):
        for a, ar in zip(self.g["accessors"], self.arr):
            assert not a.get("byteOffset", 0)
            a["count"] = len(ar)
            if "min" in a:
                a.update(min=ar.min(0).tolist(), max=ar.max(0).tolist())
            self.views[a["bufferView"]] = ar.tobytes()
        buf = bytearray()
        for v, raw in zip(self.g["bufferViews"], self.views):
            v.update(byteOffset=len(buf), byteLength=len(raw))
            buf.extend(raw)
            buf.extend(b"\0" * (-len(buf) % 4))
        self.g["buffers"][0]["byteLength"] = len(buf)
        js = json.dumps(self.g, separators=(",", ":")).encode()
        js += b" " * (-len(js) % 4)
        Path(path).write_bytes(
            struct.pack("<4sIII4s", b"glTF", 2, 28 + len(js) + len(buf), len(js), b"JSON")
            + js
            + struct.pack("<I4s", len(buf), b"BIN\0")
            + buf
        )

    def keyvalue(self, s, t):
        tt = self.arr[s["input"]][:, 0]
        y = self.arr[s["output"]]
        i = np.searchsorted(tt, t, side="right") - 1
        if i < 0:
            return y[0]
        if i + 1 == len(tt) or s.get("interpolation") == "STEP":
            return y[i]
        v = (t - tt[i]) / (tt[i + 1] - tt[i])
        a, b = y[i], y[i + 1]
        if y.shape[1] == 4:
            if a @ b < 0:
                b = -b
            return unit(mix(a, b, v))
        return mix(a, b, v)

    def pose(self, clip="bind", t=0):
        local = [dict(n) for n in self.nodes]
        for (n, k), s in self.keys.get(clip, {}).items():
            if k == "weights":
                continue
            local[self.byn[n]][k] = self.keyvalue(s, t)
        trans = np.array([n.get("translation", [0, 0, 0]) for n in local])
        rot = R.from_quat([n.get("rotation", [0, 0, 0, 1]) for n in local]).as_matrix()
        scale = np.array([n.get("scale", [1, 1, 1]) for n in local])
        mats = np.tile(np.eye(4), (len(local), 1, 1))
        mats[:, :3, :3] = rot * scale[:, None, :]
        mats[:, :3, 3] = trans
        for j in self.bones:
            mats[j] = mats[self.parent[j]] @ mats[j]
        return mats

    def skin(self, clip="bind", t=0):
        m = self.pose(clip, t)
        return m[self.bones] @ self.ib

    def deformed(self, skin, i):
        p, n, _uv, _c, j, w, _tri = self.prim(i)
        blend = np.einsum("ij,ijkl->ikl", w, skin[j, :3, :])
        v = np.einsum("ijk,ik->ij", blend[:, :, :3], p) + blend[:, :, 3]
        norm = unit(np.einsum("ijk,ik->ij", blend[:, :, :3], n))
        return v, norm
