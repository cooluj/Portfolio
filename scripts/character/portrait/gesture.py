"""Local quaternions only. Solve in world space and leave the root path to the existing player."""

from math import pi, sin

import numpy as np
from scipy.spatial.transform import Rotation as R

from model import smooth, unit


def frame(y, z):
    y = unit(np.array(y, float))
    x = unit(np.cross(y, z))
    return np.stack((x, y, np.cross(x, y)), 1)


def axis(axis, deg):
    return R.from_rotvec(np.deg2rad(deg) * np.array(axis)).as_matrix()


def between(q, a, b):
    b = np.where(np.sum(a * b, axis=-1, keepdims=True) < 0, -b, b)
    return unit(a * (1 - q) + b * q)


def apply_gesture(m):
    bind = m.pose()

    def mat(b):
        return bind[m.byn[b]]

    def local(b):
        return R.from_quat(m.nodes[m.byn[b]]["rotation"]).as_matrix()

    times = m.arr[m.keys["idle"]["head", "rotation"]["input"]][:, 0]
    maps = []
    for t in times:
        ph = 2 * pi * t / 6.0
        idle = m.pose("idle", t)

        def orig(b, idle=idle):
            return idle[m.byn[b]]

        def pos(b):
            return orig(b)[:3, 3]

        def rot(b):
            return orig(b)[:3, :3]

        qs = {}

        # a slow settle, fingers gather, flick open, ease back. The wrist leads the fingertips.
        def beat(a, b, c, d, t=t):
            return float(smooth(a, b, t) * smooth(d, c, t))

        load = beat(0.8, 1.67, 1.78, 2.28)
        flick = beat(1.7, 2.36, 2.52, 3.82)
        bounce = beat(2.37, 2.72, 2.93, 3.54)
        spread = beat(1.86, 2.4, 2.64, 3.5)
        together = beat(1.05, 1.65, 1.84, 2.32)
        for side in ("r", "l"):
            right = side == "r"

            def name(b, side=side):
                return b + "_" + side

            upper, lower, palm = map(name, ["upperarm", "lowerarm", "hand"])
            S = pos(upper)
            if right:
                wrist = np.array(
                    [
                        -0.237 - 0.006 * sin(ph) + 0.018 * load - 0.034 * flick + 0.007 * bounce,
                        1.493 + 0.006 * sin(2 * ph) + 0.009 * load + 0.052 * flick - 0.008 * bounce,
                        0.096 + 0.005 * sin(ph) + 0.007 * load + 0.032 * flick,
                    ]
                )
                pole = [-1.0, -0.635 + 0.15 * load - 0.18 * flick, 0.21]
                normal = [
                    -0.17 + 0.08 * sin(ph) - 0.30 * load + 0.39 * flick,
                    -0.10 - 0.13 * flick,
                    1.0,
                ]
                ydir = [
                    0.27 + 0.035 * sin(ph) + 0.089 * load - 0.35 * flick + 0.09 * bounce,
                    0.95,
                    0.083 + 0.066 * load - 0.054 * flick,
                ]
            else:
                wrist = pos(palm) + [0.018, 0.006, 0.047]
                pole = [1, 0.38, -0.72]
                ydir = [-0.035, -0.765, 0.675]
                normal = [-1, -0.16, -0.18]
            d = np.linalg.norm(wrist - S)
            dhat = (wrist - S) / d
            a = np.linalg.norm(pos(lower) - S)
            b = np.linalg.norm(pos(palm) - pos(lower))
            along = (a * a - b * b + d * d) / (2 * d)
            E = (
                S
                + dhat * along
                + unit(pole - dhat * (pole @ dhat)) * np.sqrt(a * a - along * along)
            )
            elbow_axis = unit(np.cross(E - S, wrist - E))
            up = frame(E - S, np.cross(elbow_axis, E - S))
            low = frame(wrist - E, np.cross(elbow_axis, wrist - E))
            # blend forearm twist toward the orientation of the wrist
            rest_palm = mat(palm)[:3, :3]

            def base(f, rest_palm=rest_palm, palm=palm, name=name):
                return rest_palm.T @ (mat(name(f + "_01"))[:3, 3] - mat(palm)[:3, 3])

            geom_y = (base("index") + base("ring")) / 2
            geom_x = base("index") - base("pinky")
            palm_frame = frame(geom_y, np.cross(geom_x if right else -geom_x, geom_y))
            facing = frame(ydir, normal)
            hand = facing @ palm_frame.T
            rfore = hand @ local(palm).T
            wanted = low.T @ rfore
            amt = np.arctan2(wanted[0, 2] - wanted[2, 0], wanted[0, 0] + wanted[2, 2])
            low = low @ axis([0, 1, 0], np.clip(np.rad2deg(amt) * 0.46, -48, 48))
            qs[upper] = rot(name("clavicle")).T @ up
            qs[lower] = up.T @ low
            qs[palm] = low.T @ hand
            if right:
                for idx, digit in enumerate(["index", "middle", "ring", "pinky"]):
                    for jn in [1, 2, 3]:
                        key = name(digit + "_0" + str(jn))
                        if idx < 2:
                            angle = (13 if idx == 0 else -12.5) * (
                                1 - 0.91 * together + 0.37 * spread
                            )
                            curl = (
                                ([1, 3, 4] if idx == 0 else [3, 4, 6])[jn - 1]
                                + together * (5 + 2 * idx)
                                - spread * 1.35
                            )
                        else:
                            angle = 0 if idx == 2 else -5
                            curl = (
                                ([57, 84, 48] if idx == 2 else [63, 83, 47])[jn - 1]
                                + (3 if jn == 1 else 1) * sin(ph + 0.2 * idx)
                                - 4 * spread
                            )
                        if jn == 1:
                            baseR = palm_frame @ axis([0, 0, 1], -angle)
                        else:
                            baseR = np.eye(3)
                        qs[key] = baseR @ axis([1, 0, 0], curl)
                for jn in (1, 2, 3):
                    key = name("thumb_0" + str(jn))
                    qs[key] = local(key) @ axis(
                        [1, 0, 0], [8, 47, 31][jn - 1] - 0.9 * sin(ph) - 3 * spread
                    )
            else:
                for idx, digit in enumerate(["index", "middle", "ring", "pinky"]):
                    for jn in (1, 2, 3):
                        key = name(digit + "_0" + str(jn))
                        splay = (-5.4, 1.5, 7, 14)[idx]
                        baseR = palm_frame @ axis([0, 0, 1], -splay) if jn == 1 else np.eye(3)
                        curl = (10, 14, 15)[jn - 1] + 0.51 * sin(ph + idx * 0.41) - idx * 2.16
                        qs[key] = baseR @ axis([1, 0, 0], curl)
                to_parent = palm_frame
                for jn, dr in enumerate(
                    ([-0.53, 0.84, 0.19], [-0.24, 0.91, 0.32], [-0.19, 0.9, 0.42]), 1
                ):
                    key = name("thumb_0" + str(jn))
                    to = frame(dr, [0.45, 0.09, 0.84])
                    qs[key] = to_parent @ to
                    to_parent = to.T
        headR = (
            axis([0, 0, 1], -5.9 + 1.34 * load - 2.32 * flick)
            @ rot("head")
            @ axis([1, 0, 0], -5.0 + 3.7 * load - 2.2 * flick)
            @ axis([0, 1, 0], -1.6 - 4.25 * flick)
        )
        qs["head"] = rot("neck_01").T @ headR
        maps.append(qs)
    for key in maps[0]:
        track = m.keys["idle"][key, "rotation"]
        new = R.from_matrix(np.array([a[key] for a in maps])).as_quat()
        new[-1] = new[0]
        for k in range(1, len(new)):
            if new[k] @ new[k - 1] < 0:
                new[k] *= -1
        track["input"] = m.keys["idle"]["head", "rotation"]["input"]
        track["interpolation"] = "LINEAR"
        track["output"] = m.add(new, "VEC4")
        tr = m.keys["turn"][key, "rotation"]
        vals = m.arr[tr["output"]].copy()
        if len(vals) < 3:
            continue
        # carry the new entry pose through the beginning of the original turn
        tts = m.arr[tr["input"]]
        b = smooth(0, 0.58, tts)
        vals = between(b, new[:1], vals)
        tr["output"] = m.add(vals, "VEC4")
