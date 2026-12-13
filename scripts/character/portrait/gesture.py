"""The idle and step-turn share a planted start. Gallery translation stays on the player."""

from math import pi, sin

import numpy as np
from scipy.spatial.transform import Rotation as R

from model import unit


def orient(yaw=0, pitch=0, roll=0):
    return R.from_euler("YXZ", [yaw, pitch, roll], degrees=True).as_matrix()


def arc(a, b):
    """Shortest rotation between limb axes, retaining the reference twist."""
    u, v = unit(a), unit(b)
    return R.from_quat(np.r_[np.cross(u, v), 1 + u @ v]).as_matrix()


def ease(x, start, end):
    u = min(1.0, max(0.0, (x - start) / (end - start)))
    return u**3 * (10 + u * (-15 + 6 * u))


def beat(t, a, b, c, d):
    return ease(t, a, b) * (1 - ease(t, c, d))


class Stance:
    def __init__(self, m):
        rest = m.pose()
        self.bind = {n: rest[i, :3, :3] for n, i in m.byn.items()}
        self.offset = {
            name: np.array(m.nodes[i].get("translation", [0, 0, 0])) for name, i in m.byn.items()
        }
        self.parent = {
            name: m.nodes[m.parent[i]]["name"] for name, i in m.byn.items() if i in m.parent
        }
        # Borrow the neutral arm roll and half-curled fingers at mid-stride on each side.
        self.hand = {}
        for side, t in [("l", 0.88), ("r", 0.33)]:
            ref = m.pose("walk", t)
            self.hand.update(
                {n: ref[i, :3, :3] for n, i in m.byn.items() if n.endswith("_" + side)}
            )

    def solve(self, t, turn=False):
        s = t / (50 / 30) if turn else 0
        phase = 0 if turn else pi * t / 3
        breathe = sin(2 * phase - 0.28)
        shift = sin(phase - 0.36)
        glance = 0 if turn else beat(t, 1.24, 2.13, 2.7, 4.10)
        follow = 0 if turn else beat(t, 1.44, 2.44, 2.85, 4.53)
        nod = 0 if turn else beat(t, 3.13, 3.65, 3.69, 4.61)
        step = sin(pi * ease(s, 0.03, 0.97))
        yaw = 180 * ease(s, 0.04, 0.96)
        spin = orient(yaw)
        pelvis = np.array([0.022 + 0.014 * shift, 1.023 + 0.0016 * shift, 0.002 - 0.008 * shift])
        if turn:
            # Load the right foot, then transfer to the left as it lands.
            pelvis += spin.T @ np.array(
                [-0.051 * beat(s, 0.01, 0.21, 0.63, 0.95), -0.021 * step, 0.018 * step]
            )
        world = {"Root": np.eye(3)}
        out = {"Root": spin}

        def set_bone(name, rotation):
            parent = self.parent[name]
            out[name] = world[parent].T @ rotation
            world[name] = rotation

        def pose(name, angle):
            set_bone(name, angle @ self.bind[name])

        # Rotations and joint locations below use the frame of the rotating root.
        pose("pelvis", orient(6 + shift, 0, 1.6 + 0.5 * shift))
        pose("spine_01", orient(1 + shift, -0.8, -1.3))
        pose("spine_02", orient(-5 - 2 * follow, -1.5 - 0.4 * breathe, -2.1))
        chest = orient(-12 - 4 * follow + 6 * step, -2.4 - 0.95 * breathe, -2.7 + 0.62 * shift)
        pose("spine_03", chest)
        pose("neck_01", orient(-7 - 7 * glance + 12 * step, 1 + 0.8 * nod, -0.95))
        pose(
            "head",
            orient(
                -3.7 - 14 * glance + 1.6 * shift + 31 * step,
                1.35 + 4.6 * nod - 2 * glance - 0.6 * breathe,
                -0.46 + 0.74 * shift,
            ),
        )
        for side, sign in [("l", 1), ("r", -1)]:

            def bone(part, side=side):
                return part + "_" + side

            clav = bone("clavicle")
            pose(clav, chest @ orient(0, 0, sign * (-1.4 + 0.85 * breathe)))
            # Solve both leg segments against the world-space shoe position.
            thigh, calf, foot, ball = map(bone, ["thigh", "calf", "foot", "ball"])
            swing = ease(s, 0.075, 0.535) if sign == 1 else ease(s, 0.445, 0.91)
            lift = sin(pi * swing)
            ankle = np.array([0.172 * sign, 0.092973, -0.068 if sign == 1 else 0.077])
            goal = spin.T @ (orient(180 * swing) @ ankle + [0, 0.066 * lift, 0])
            hip = pelvis + world["pelvis"] @ self.offset[thigh]
            ab = goal - hip
            d = np.linalg.norm(ab)
            a, b = np.linalg.norm(self.offset[calf]), np.linalg.norm(self.offset[foot])
            if d >= a + b:
                raise ValueError(f"Ankle outside reach at {t}, {side}, {d - a - b}")
            along = (a * a + d * d - b * b) / (2 * d)
            pole = orient(0.34 * (180 * swing - yaw) + sign * 9) @ np.array([0.0, 0.0, 1.0])
            axis = unit(ab)
            knee = (
                hip
                + axis * along
                + unit(pole - axis * (pole @ axis)) * np.sqrt(a * a - along * along)
            )
            for name, child, vec in [(thigh, calf, knee - hip), (calf, foot, goal - knee)]:
                base = orient(0.46 * (180 * swing - yaw) + sign * 8) @ self.bind[name]
                set_bone(name, arc(base @ self.offset[child], vec) @ base)
            pose(foot, orient(180 * swing - yaw + sign * 11, 9 * lift))
            pose(ball, orient(180 * swing - yaw + sign * 11, 6 * lift))

            # The shoulder leads, then the wrist and fingers settle beside the thigh.
            swing_arm = sign * step * 11
            drift = sin(phase - 0.76 * sign)
            release = 0 if turn else beat(t, 1.61, 2.58, 2.94, 4.85)
            # Clear the leg on the moving side, including the weight transfer before toe-off.
            clearance = (
                beat(s, 0.035, 0.175, 0.316, 0.51)
                if sign == 1
                else beat(s, 0.50, 0.665, 0.792, 0.936)
            )
            if sign == 1:
                upper = [
                    0.19 + 0.017 * drift + 0.045 * step + 0.053 * clearance,
                    -1.0,
                    -0.291 + 0.062 * drift,
                ]
                lower = [0.097 + 0.11 * step + 0.041 * clearance, -1.0, 0.271 + 0.09 * drift]
                palm = [-0.042, -1.0, 0.092 + 0.055 * drift]
                roll = 6 + 5 * drift
            else:
                upper = [
                    -0.239 - 0.067 * release - 0.066 * step - 0.104 * clearance,
                    -1.0,
                    -0.066 + 0.055 * drift + 0.12 * release,
                ]
                lower = [
                    -0.109 + 0.059 * release - 0.039 * step - 0.077 * clearance,
                    -1.0,
                    0.61 + 0.314 * release + 0.061 * drift,
                ]
                palm = [0.032 + 0.091 * release, -1.0, 0.154 + 0.083 * drift]
                roll = -12 - 12 * release
            up, lo, hand = map(bone, ["upperarm", "lowerarm", "hand"])
            for name, child, direction in [
                (up, lo, upper),
                (lo, hand, lower),
                (hand, bone("middle_01"), palm),
            ]:
                ref = self.hand[name]
                target = orient(0, swing_arm) @ np.array(direction)
                tw = roll * ({up: 0.14, lo: 0.58, hand: 1}[name])
                twist = R.from_rotvec(unit(target) * np.deg2rad(tw)).as_matrix()
                set_bone(name, twist @ arc(ref @ self.offset[child], target) @ ref)
            for i, finger in enumerate(["index", "middle", "ring", "pinky", "thumb"]):
                lag = sin(phase - 0.7 - 0.16 * i)
                for j in range(1, 4):
                    joint = bone(f"{finger}_0{j}")
                    neutral = self.hand[self.parent[joint]].T @ self.hand[joint]
                    flex = (2.1 * lag + release * (5 + i * 1.96)) * (1 if j == 2 else 0.56) + (
                        [-6, -5, -3, 0][i] if i < 4 and j == 1 else 0
                    )
                    out[joint] = (
                        neutral @ orient(0, flex)
                        if finger != "thumb"
                        else neutral @ orient(0, 20 if j == 1 else 6, (-sign) * 12 if j == 1 else 0)
                    )
        return out, pelvis


def apply_gesture(m):
    stance = Stance(m)
    for clip in ["idle", "turn"]:
        keys = m.keys[clip]
        clock = keys["head", "rotation"]["input"]
        times = m.arr[clock][:, 0]
        frames = [stance.solve(float(t), clip == "turn") for t in times]
        if clip == "idle":
            frames[-1] = frames[0]
        for bone in frames[0][0]:
            track = keys[bone, "rotation"]
            q = R.from_matrix(np.array([f[0][bone] for f in frames])).as_quat()
            for i in range(1, len(q)):
                if q[i] @ q[i - 1] < 0:
                    q[i] *= -1
            if np.max(np.abs(q - q[0])) < 1e-7:
                track.update(
                    input=m.add(times[[0, -1]], "SCALAR"),
                    output=m.add(q[[0, -1]], "VEC4"),
                    interpolation="LINEAR",
                )
            else:
                track.update(input=clock, output=m.add(q, "VEC4"), interpolation="LINEAR")
        keys["pelvis", "translation"].update(
            input=clock, output=m.add([f[1] for f in frames], "VEC3"), interpolation="LINEAR"
        )

    ease_walk(m, stance)


def ease_walk(m, stance):
    """Ease the walk's broad arm swing without changing the stride or gait timing."""
    keys = m.keys["walk"]
    clock = keys["head", "rotation"]["input"]
    times = m.arr[clock][:, 0]
    neutral = stance.solve(0)[0]
    for bone, rest in neutral.items():
        part = bone.split("_")[0]
        if part not in (
            "upperarm",
            "lowerarm",
            "hand",
            "thumb",
            "index",
            "middle",
            "ring",
            "pinky",
        ):
            continue
        target = R.from_matrix(rest).as_quat()
        track = keys[bone, "rotation"]
        values = m.arr[track["output"]].copy()
        signs = np.where(values @ target < 0, -1.0, 1.0)
        amount = {"upperarm": 0.31, "lowerarm": 0.39, "hand": 0.49}.get(part, 0.81)
        q = unit((1 - amount) * values + amount * target * signs[:, None])
        track.update(output=m.add(q, "VEC4"))
    # Compensate for the rebuilt sneaker toe at toe-off. Keep x and z unchanged.
    track = keys["pelvis", "translation"]
    pos = m.arr[track["output"]].copy()
    assert len(times) == len(pos)
    for k, t in enumerate(times):
        vertices, _ = m.deformed(m.skin("walk", t), 2)
        pos[k, 1] -= vertices[:, 1].min()
    pos[-1] = pos[0]
    track.update(input=clock, output=m.add(pos, "VEC3"))
