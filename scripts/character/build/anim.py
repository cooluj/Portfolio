"""Keyed clips: idle (a dramatic manga style stand that breathes and rocks
its weight), walk (an in-place stroll with planted feet) and turn (a stepped
half turn into a back-to-camera pose, looking back over the shoulder).

Poses are written as armature-space rotations applied down the hierarchy,
so each line reads like a direction: "turn the chest 4 degrees to his
right". Armature space: +X is his left, -Y is his front, +Z is up.

The legs are placed with a two-bone IK solved here in Python: each clip
says where the ankle and the foot's pitch should be, and the thigh and calf
are aimed to reach it. That is what keeps the feet planted: in the walk the
standing foot slides back at exactly the stride speed (so it holds still on
the floor once the site moves him forward), and in the idle the feet stay
put while the hips shift over them. Every frame is keyed, so nothing is
lost to curve interpolation.
"""
import math

import bpy
from mathutils import Matrix, Quaternion, Vector

FPS = 30
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
FINGERS = ("index", "middle", "ring", "pinky")

# walk: one cycle is 33 frames (1.1 s). The site plays it at about 0.9x while
# moving him at up to 0.8 units/s, which is about 0.61 m/s for this model, so a
# stride (two steps) of 0.74 m keeps the standing foot still on the floor.
WALK_FRAMES = 33
STRIDE = 0.74
STANCE = 0.6
IDLE_FRAMES = 180


def reset(arm):
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = Quaternion()
        pb.location = Vector()
        pb.scale = Vector((1, 1, 1))


def _update():
    bpy.context.view_layer.update()


def rot(arm, bone, axis, deg):
    """Rotate a bone about an armature-space axis through its head, on top of its current pose."""
    pb = arm.pose.bones[bone]
    _update()
    M = pb.matrix.to_quaternion()
    R = Quaternion(Vector(axis).normalized(), math.radians(deg))
    pb.rotation_quaternion = pb.rotation_quaternion @ (M.inverted() @ R @ M)


def aim(arm, bone, direction, roll=0.0):
    """Point a bone (head to tail) along an armature-space direction."""
    pb = arm.pose.bones[bone]
    _update()
    cur = pb.matrix.col[1].to_3d().normalized()
    R = cur.rotation_difference(Vector(direction).normalized())
    if roll:
        R = Quaternion(Vector(direction).normalized(), math.radians(roll)) @ R
    M = pb.matrix.to_quaternion()
    pb.rotation_quaternion = pb.rotation_quaternion @ (M.inverted() @ R @ M)


def aim_at_child(arm, bone, child, direction):
    """Rotate a bone so the line from its head to its child's head points along direction."""
    pb, ch = arm.pose.bones[bone], arm.pose.bones[child]
    _update()
    cur = (ch.head - pb.head).normalized()
    R = cur.rotation_difference(Vector(direction).normalized())
    M = pb.matrix.to_quaternion()
    pb.rotation_quaternion = pb.rotation_quaternion @ (M.inverted() @ R @ M)


def move(arm, bone, offset):
    pb = arm.pose.bones[bone]
    _update()
    rest = pb.bone.matrix_local.to_quaternion()
    pb.location = pb.location + rest.inverted() @ Vector(offset)


def set_rotation(arm, bone, R):
    """Give a bone an armature-space rotation R relative to its rest orientation, keeping its head where it is."""
    pb = arm.pose.bones[bone]
    _update()
    M = (R.to_matrix().to_4x4() @ pb.bone.matrix_local.to_3x3().to_4x4())
    M.translation = pb.matrix.translation
    pb.matrix = M


def attached(arm, bone, p):
    """Where a rest-pose armature-space point rides when it is carried by a bone's current pose."""
    pb = arm.pose.bones[bone]
    _update()
    return (pb.matrix @ pb.bone.matrix_local.inverted()) @ Vector(p)


def arm_ik(arm, side, wrist, pole):
    """Aim the upper arm and forearm so the wrist lands on `wrist`, the elbow bending toward `pole`."""
    b = arm.data.bones
    l1 = (b[f"lowerarm_{side}"].head_local - b[f"upperarm_{side}"].head_local).length
    l2 = (b[f"hand_{side}"].head_local - b[f"lowerarm_{side}"].head_local).length
    _update()
    sh = arm.pose.bones[f"upperarm_{side}"].head.copy()
    d = Vector(wrist) - sh
    dist = min(d.length, (l1 + l2) * 0.999)
    dn = d.normalized()
    cos_a = (l1 ** 2 + dist ** 2 - l2 ** 2) / (2 * l1 * dist)
    a = math.acos(max(-1.0, min(1.0, cos_a)))
    pv = Vector(pole)
    pv = (pv - dn * pv.dot(dn)).normalized()
    elbow = sh + (dn * math.cos(a) + pv * math.sin(a)) * l1
    aim_at_child(arm, f"upperarm_{side}", f"lowerarm_{side}", elbow - sh)
    aim_at_child(arm, f"lowerarm_{side}", f"hand_{side}", sh + dn * dist - elbow)


def aim_palm(arm, bone, direction, palm):
    """Point a hand along `direction` with its palm (the side the fingers curl toward, local +Z)
    turned as close as it can get to `palm`."""
    aim(arm, bone, direction)
    pb = arm.pose.bones[bone]
    _update()
    d = Vector(direction).normalized()
    cur = pb.matrix.col[2].to_3d()
    want = Vector(palm)
    cur = (cur - d * cur.dot(d)).normalized()
    want = (want - d * want.dot(d)).normalized()
    ang = cur.angle(want)
    if cur.cross(want).dot(d) < 0:
        ang = -ang
    R = Quaternion(d, ang)
    M = pb.matrix.to_quaternion()
    pb.rotation_quaternion = pb.rotation_quaternion @ (M.inverted() @ R @ M)


def vee_hand(arm, side, k=1.0):
    """Index and middle fingers out and a little apart, ring and little finger folded, thumb over them."""
    for n, f in enumerate(FINGERS):
        for j in (1, 2, 3):
            b = f"{f}_0{j}_{side}"
            if b in arm.pose.bones:
                pb = arm.pose.bones[b]
                d = (4 + 3 * n) * k if f in ("index", "middle") else (64 if j == 1 else 78) * k
                pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(X, math.radians(d))
        b = f"{f}_01_{side}"
        if b in arm.pose.bones and f in ("index", "middle"):
            pb = arm.pose.bones[b]
            pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(Z, math.radians((5 if f == "index" else -4) * k))
    for j in (2, 3):
        b = f"thumb_0{j}_{side}"
        if b in arm.pose.bones:
            pb = arm.pose.bones[b]
            pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(X, math.radians(30 * k))


def relax_hand(arm, side, k=1.0, fist=0.0):
    """A relaxed hand: fingers curl a little more toward the little finger, thumb soft and slightly in."""
    for n, f in enumerate(FINGERS):
        base = (10 + 5 * n) * k + 40 * fist
        for j in (1, 2, 3):
            b = f"{f}_0{j}_{side}"
            if b in arm.pose.bones:
                pb = arm.pose.bones[b]
                d = base * (0.7 if j == 1 else 1.0 if j == 2 else 0.8)
                pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(X, math.radians(d))
    for j in (2, 3):
        b = f"thumb_0{j}_{side}"
        if b in arm.pose.bones:
            pb = arm.pose.bones[b]
            pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(X, math.radians(8 * k + 10 * fist))


# ---------------------------------------------------------------- legs

class Legs:
    """Rest measurements for the leg IK, read once from the skeleton."""

    def __init__(self, arm):
        b = arm.data.bones
        self.rest = {}
        for s in ("l", "r"):
            hip, knee, ankle = b[f"thigh_{s}"].head_local, b[f"calf_{s}"].head_local, b[f"foot_{s}"].head_local
            ball = b[f"ball_{s}"].head_local
            self.rest[s] = dict(
                hip=hip.copy(), ankle=ankle.copy(), ball=ball.copy(),
                heel=Vector((ankle.x, ankle.y + 0.045, 0.0)),
                l1=(knee - hip).length, l2=(ankle - knee).length,
            )
        self.clamped = 0

    def foot_points(self, s, shift, pitch, pivot, yaw=0.0):
        """Ankle position for a foot moved by shift (armature space), pitched heel-up by pitch degrees
        about its heel ('heel'), ball ('ball') or ankle ('ankle'), and turned by yaw degrees about Z."""
        r = self.rest[s]
        Rz = Matrix.Rotation(math.radians(yaw), 3, "Z")
        Rx = Matrix.Rotation(math.radians(pitch), 3, "X")
        A, P = r["ankle"], r[pivot] if pivot != "ankle" else r["ankle"]
        # rotate about the rest ankle for the yaw, then about the pivot for the pitch
        A_y = A
        P_y = r["ankle"] + Rz @ (P - r["ankle"])
        A_p = P_y + (Rz @ Rx @ Rz.inverted()) @ (A_y - P_y)
        return A_p + Vector(shift)

    def solve(self, arm, s, ankle, pitch=0.0, yaw=0.0, toe=None, knee_out=0.12):
        """Aim thigh and calf so the ankle lands on `ankle`, then set the foot's pitch and yaw in armature space."""
        r = self.rest[s]
        _update()
        hip = arm.pose.bones[f"thigh_{s}"].head.copy()
        d = Vector(ankle) - hip
        reach = (r["l1"] + r["l2"]) * 0.9995
        dist = d.length
        if dist > reach:
            self.clamped += 1
            dist = reach
        dn = d.normalized()
        cos_a = (r["l1"] ** 2 + dist ** 2 - r["l2"] ** 2) / (2 * r["l1"] * dist)
        a = math.acos(max(-1.0, min(1.0, cos_a)))
        side = 1.0 if s == "l" else -1.0
        hint = Vector((side * knee_out, -1.0, 0.0))
        Rz = Matrix.Rotation(math.radians(yaw), 3, "Z")
        hint = Rz @ hint
        pole = (hint - dn * hint.dot(dn)).normalized()
        knee = hip + (dn * math.cos(a) + pole * math.sin(a)) * r["l1"]
        target = hip + dn * dist
        aim_at_child(arm, f"thigh_{s}", f"calf_{s}", knee - hip)
        aim_at_child(arm, f"calf_{s}", f"foot_{s}", target - knee)
        Rq = (Matrix.Rotation(math.radians(yaw), 3, "Z") @ Matrix.Rotation(math.radians(pitch), 3, "X")).to_quaternion()
        set_rotation(arm, f"foot_{s}", Rq)
        tp = 0.0 if toe is None else toe
        set_rotation(arm, f"ball_{s}", (Matrix.Rotation(math.radians(yaw), 3, "Z") @ Matrix.Rotation(math.radians(tp), 3, "X")).to_quaternion())


def smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def smoother(t):
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (6 * t - 15) + 10)


# ---------------------------------------------------------------- idle

def hang_arms(arm, swing_l=0.0, swing_r=0.0, bend=14.0, out=0.2):
    """Arms hanging loose at the sides, elbows soft, palms toward the thighs."""
    for side, sg, sw in (("l", 1, swing_l), ("r", -1, swing_r)):
        hang_arms_side(arm, side, sg, sw, bend, out)


def fan_hand(arm, side, k=1.0):
    """An open, expressive hand: index almost straight, each finger after it curled a little more,
    fingers fanned slightly apart, thumb open. Elegant rather than clawed."""
    for n, f in enumerate(FINGERS):
        for j in (1, 2, 3):
            b = f"{f}_0{j}_{side}"
            if b in arm.pose.bones:
                pb = arm.pose.bones[b]
                d = (2 + 7 * n) * k * (0.6 if j == 1 else 1.0 if j == 2 else 0.7)
                pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(X, math.radians(d))
        b = f"{f}_01_{side}"
        if b in arm.pose.bones:
            pb = arm.pose.bones[b]
            pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(Z, math.radians(1.8 * (n - 1.3) * k))
    for j in (2, 3):
        b = f"thumb_0{j}_{side}"
        if b in arm.pose.bones:
            pb = arm.pose.bones[b]
            pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(X, math.radians(-4 * k))


def point_hand(arm, side):
    """Index finger pointing, the other fingers folded, thumb resting on them."""
    for n, f in enumerate(FINGERS):
        for j in (1, 2, 3):
            b = f"{f}_0{j}_{side}"
            if b in arm.pose.bones:
                pb = arm.pose.bones[b]
                d = 3 if f == "index" else (62 if j == 1 else 72)
                pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(X, math.radians(d))
    for j in (2, 3):
        b = f"thumb_0{j}_{side}"
        if b in arm.pose.bones:
            pb = arm.pose.bones[b]
            pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(X, math.radians(26))


HIP_WRIST = (0.204, 0.006, 1.122)   # rest-pose spot for the wrist, carried by the pelvis


def hand_on_hip(arm, side, sg):
    """Hand laid flat on the side of the hip, over the belt: the wrist stands clear of the trousers,
    the fingers reach forward and down over the hip bone, the elbow is thrown out and back."""
    wrist = attached(arm, "pelvis", (sg * HIP_WRIST[0], HIP_WRIST[1], HIP_WRIST[2]))
    arm_ik(arm, side, wrist, (sg * 1.0, 0.55, 0.15))
    # the fingers run down and forward along the side of the hip and the palm faces in, so the hand
    # lies on the trousers instead of curling into them
    aim_palm(arm, f"hand_{side}", (sg * 0.16, -0.58, -0.80), (-sg * 1.0, 0.10, -0.05))
    relax_hand(arm, side, 0.35)


def pose_idle(arm, legs, t):
    """t in [0, 1): a 6 s loop of a dramatic, manga style stand. Hips thrown to his left over the
    standing leg, the free leg turned in with the heel up, the chest counter-twisted and leaning
    back, left hand on the hip, right hand raised open beside the jaw. It breathes, the weight
    rocks a little and the raised hand drifts, while both feet stay planted."""
    reset(arm)
    w = math.sin(2 * math.pi * t)
    br = math.sin(2 * math.pi * 2 * t)
    look = math.sin(2 * math.pi * t + 1.1)
    move(arm, "pelvis", (0.07 + 0.008 * w, 0.0, -0.022 - 0.003 * w))
    rot(arm, "pelvis", Z, 13 + 1.2 * w)
    rot(arm, "pelvis", Y, -10 - 1.0 * w)
    legs.solve(arm, "l", legs.foot_points("l", (0.05, -0.01, 0.0), 0.0, "ankle", 16), 0.0, 16, knee_out=0.2)
    legs.solve(arm, "r", legs.foot_points("r", (0.03, -0.11, 0.0), 14, "ball", -26), 14, -26, toe=0.0, knee_out=-0.45)
    rot(arm, "spine_01", Z, -9)
    rot(arm, "spine_01", Y, 6 + 0.8 * w)
    rot(arm, "spine_02", Z, -11)
    rot(arm, "spine_02", X, -4 - 1.1 * br)
    rot(arm, "spine_03", Z, -14)
    rot(arm, "spine_03", X, -2 - 0.9 * br)
    rot(arm, "spine_03", Y, 4)
    rot(arm, "clavicle_l", Y, -1.5 * br)
    rot(arm, "clavicle_r", Y, 1.5 * br)
    rot(arm, "neck_01", Y, -5)
    rot(arm, "neck_01", Z, 6)
    rot(arm, "head", Z, 12 + 2.5 * look)
    rot(arm, "head", Y, -9)
    rot(arm, "head", X, 11 + 0.8 * br)
    hand_on_hip(arm, "l", 1)
    # right arm: the elbow lifted away from the ribs, the hand up beside his face in a V, palm to the
    # front, so the arm frames the face with clear space between arm and body
    # (the V sits at the temple, in front of the ear and clear of the face, so the face still
    # reads when he is turned side on)
    wrist = attached(arm, "spine_03", (-0.192 + 0.004 * look, -0.074, 1.590 + 0.004 * br))
    arm_ik(arm, "r", wrist, (-1.0, 0.35, -0.30))
    aim_palm(arm, "hand_r", (0.16, -0.20, 0.97), (0.0, -1.0, 0.1))
    vee_hand(arm, "r", 1.0 + 0.08 * look)


def pose_back(arm, legs):
    """The turn's end, in his own frame (the Root carries the 180 degrees): back to camera, hips
    angled, chest twisted so the left shoulder comes round, looking back over it; left arm thrown
    down and out with the index finger pointing, right hand on the hip."""
    move(arm, "pelvis", (-0.04, 0.0, -0.02))
    rot(arm, "pelvis", Z, -12)
    rot(arm, "pelvis", Y, 6)
    rot(arm, "spine_01", Z, 9)
    rot(arm, "spine_02", Z, 13)
    rot(arm, "spine_02", X, -4)
    rot(arm, "spine_03", Z, 9)
    rot(arm, "neck_01", Z, 14)
    rot(arm, "head", Z, 32)
    rot(arm, "head", Y, 7)
    rot(arm, "head", X, 4)
    aim(arm, "upperarm_l", (0.80, 0.26, -0.54))
    aim(arm, "lowerarm_l", (0.84, 0.18, -0.50))
    aim(arm, "hand_l", (0.86, 0.12, -0.48))
    point_hand(arm, "l")
    hand_on_hip(arm, "r", -1)


BACK_FEET = {"l": ((0.06, 0.0, 0.0), 0.0, "ankle", 18.0), "r": ((-0.02, 0.06, 0.0), 12.0, "ball", -14.0)}
IDLE_FEET = {"l": ((0.05, -0.01, 0.0), 0.0, "ankle", 16.0), "r": ((0.03, -0.11, 0.0), 14.0, "ball", -26.0)}


# ---------------------------------------------------------------- walk

def foot_track(ph):
    """Ankle shift, pitch, pivot and toe pitch of one foot at cycle phase ph (0 = its heel strike)."""
    half = STRIDE * STANCE / 2
    if ph < STANCE:
        u = ph / STANCE
        y = -half + 2 * half * u                     # slides back at the walking speed
        if u < 0.12:
            pitch = -11 * (1 - smooth(0, 0.12, u))   # heel strike, toe up, rolling flat
            return (0.0, y, 0.0), pitch, "heel", pitch
        if u < 0.62:
            return (0.0, y, 0.0), 0.0, "ankle", 0.0
        pitch = 34 * smooth(0.62, 1.0, u) ** 1.2      # heel rises, rolling over the ball
        return (0.0, y, 0.0), pitch, "ball", 0.0
    s = (ph - STANCE) / (1 - STANCE)
    e = smoother(s)
    y = half - 2 * half * e
    lift = 0.075 * math.sin(math.pi * min(1.0, s * 1.1)) ** 1.3
    pitch = 34 + (-11 - 34) * smooth(0.0, 0.75, s)
    toe = pitch * smooth(0.0, 0.35, s)
    return (0.0, y, lift), pitch, "swing", toe


def pose_walk(arm, legs, ph):
    """In-place stroll; ph in [0, 1): 0 = left heel strike, 0.5 = right heel strike."""
    reset(arm)
    a = 2 * math.pi * ph
    sw = math.cos(a)                                 # + : left leg forward (at its heel strike)
    move(arm, "pelvis", (0.016 * math.cos(2 * math.pi * (ph - 0.3)), 0.0,
                         -0.022 + 0.012 * math.cos(4 * math.pi * (ph - 0.3))))
    rot(arm, "pelvis", Z, -8 * sw)
    rot(arm, "pelvis", Y, -4.0 * math.cos(2 * math.pi * (ph - 0.3)))
    rot(arm, "pelvis", X, -2.0)
    for s, sg, off in (("l", 1, 0.0), ("r", -1, 0.5)):
        p = (ph - off) % 1.0
        shift, pitch, pivot, toe = foot_track(p)
        shift = (-sg * 0.008 + shift[0], shift[1], shift[2])   # feet land a touch toward the line
        if pivot == "swing":
            # carry the ankle from where toe-off left it to where the next heel strike wants it
            half = STRIDE * STANCE / 2
            e = smoother((p - STANCE) / (1 - STANCE))
            off = legs.foot_points(s, (shift[0], half, 0.0), 34, "ball")
            on = legs.foot_points(s, (shift[0], -half, 0.0), -11, "heel")
            ankle = off.lerp(on, e) + Vector((0, 0, shift[2]))
        else:
            ankle = legs.foot_points(s, shift, pitch, pivot)
        legs.solve(arm, s, ankle, pitch, 0.0, toe=toe, knee_out=0.1)
    # chest counter-rotates, head stays level and forward
    # the chest counter-rotates hard against the hips and rides lifted, the head stays level
    rot(arm, "spine_01", Z, 2.5 * sw)
    rot(arm, "spine_02", Z, 7.0 * sw)
    rot(arm, "spine_02", X, -2.5)
    rot(arm, "spine_03", Z, 6.0 * sw)
    rot(arm, "spine_03", X, -3.0)
    rot(arm, "spine_03", Y, 2.0 * math.cos(2 * math.pi * (ph - 0.3)))
    rot(arm, "neck_01", Z, -5.0 * sw)
    rot(arm, "head", Z, -2.5 * sw)
    rot(arm, "head", X, 5.0 + 1.0 * math.cos(4 * math.pi * (ph - 0.35)))
    # arms swing wide opposite the legs, a beat behind, elbows bending more on the forward swing
    lag = 2 * math.pi * 0.05
    arm_l = -math.cos(a - lag)                       # + : left arm forward
    for side, sg, aw in (("l", 1, arm_l), ("r", -1, -arm_l)):
        swing = 26 * aw + 3
        bend = 12 + 24 * max(0.0, aw)
        hang_arms_side(arm, side, sg, swing, bend, out=0.2)
        relax_hand(arm, side, 0.8)


def hang_arms_side(arm, side, sg, swing, bend, out=0.17):
    a = math.radians(swing)
    up = Vector((sg * out, -math.sin(a), -math.cos(a))).normalized()
    b = a + math.radians(bend)
    lo = Vector((sg * out * 0.4, -math.sin(b), -math.cos(b))).normalized()
    c = b + math.radians(5)
    hd = Vector((sg * out * 0.2, -math.sin(c), -math.cos(c))).normalized()
    aim(arm, f"upperarm_{side}", up)
    aim(arm, f"lowerarm_{side}", lo)
    aim(arm, f"hand_{side}", hd)


# ---------------------------------------------------------------- turn

def local_pose(arm):
    return {pb.name: (pb.rotation_quaternion.copy(), pb.location.copy()) for pb in arm.pose.bones}


LEG_BONES = {f"{b}_{s}" for b in ("thigh", "calf", "foot", "ball") for s in ("l", "r")}


def right_arm(name):
    return name.endswith("_r") and not name.startswith(("thigh", "calf", "foot", "ball"))


def pose_chest_hand(arm):
    """On top of the idle: the right hand brought down in front of the chest, the turn's midpoint
    for that arm, so it never sweeps across his face on the way from the V to the hip."""
    wrist = attached(arm, "spine_03", (-0.120, -0.150, 1.290))
    arm_ik(arm, "r", wrist, (-1.0, 0.35, -0.25))
    aim_palm(arm, "hand_r", (0.55, -0.35, -0.10), (0.2, 0.3, -1.0))
    relax_hand(arm, "r", 0.6)


def pose_turn(arm, legs, t, A, B, C):
    """t in [0, 1]: from the idle stance (A) to the back pose (B), turning 180 degrees to his left.
    The upper body blends between the two poses, the head leads, the right hand drops to the chest
    (C) in the first half and goes on to the hip in the second, and the feet step round one at a
    time (left first) to their places in the back pose."""
    reset(arm)
    e = smoother(smooth(0.05, 0.92, t))
    yaw = 180 * e
    for name, (qa, la) in A.items():
        if name in LEG_BONES or name == "Root":
            continue
        qb, lb = B[name]
        pb = arm.pose.bones[name]
        k = smoother(smooth(0.1, 0.95, t)) if name not in ("pelvis",) else e
        if right_arm(name):
            # the right arm moves ahead of the body: down to the chest before he is side on
            k = smoother(smooth(0.0, 0.75, t))
            qc, lc = C[name]
            if k < 0.5:
                h = smoother(k / 0.5)
                pb.rotation_quaternion = qa.slerp(qc, h)
                pb.location = la.lerp(lc, h)
            else:
                h = smoother((k - 0.5) / 0.5)
                pb.rotation_quaternion = qc.slerp(qb, h)
                pb.location = lc.lerp(lb, h)
            continue
        pb.rotation_quaternion = qa.slerp(qb, k)
        pb.location = la.lerp(lb, k)
    step = math.sin(math.pi * smooth(0.05, 0.95, t)) ** 0.7
    # mid-turn the hips and spine come upright: the idle's and the back pose's tilts lean opposite
    # ways, and halfway between them the body would hang off to one side over the stepping legs
    for name in ("pelvis", "spine_01", "spine_02", "spine_03"):
        pb = arm.pose.bones[name]
        pb.rotation_quaternion = pb.rotation_quaternion.slerp(Quaternion(), 0.92 * step)
    pb = arm.pose.bones["pelvis"]
    pb.location = pb.location.lerp(Vector(), 0.92 * step)
    rot(arm, "Root", Z, yaw)
    move(arm, "pelvis", (0.0, 0.0, -0.018 * step))
    lead = 16 * math.sin(math.pi * smooth(0.0, 0.85, t))
    rot(arm, "spine_03", Z, 0.4 * lead)
    rot(arm, "head", Z, 0.6 * lead)
    feet = {}
    for s, w0, w1 in (("l", 0.1, 0.55), ("r", 0.45, 0.92)):
        k = smoother(smooth(w0, w1, t))
        sa, pa, va, ya = IDLE_FEET[s]
        sb, pb_, vb, yb = BACK_FEET[s]
        a0 = legs.foot_points(s, sa, pa, va, ya)
        a1 = Matrix.Rotation(math.pi, 3, "Z") @ legs.foot_points(s, sb, pb_, vb, yb)
        # carry the foot round the turn on an arc, lifted while it moves
        ang = math.pi * k
        mid = Matrix.Rotation(ang, 3, "Z") @ a0.lerp(Matrix.Rotation(-math.pi, 3, "Z") @ a1, k)
        lift = 0.06 * math.sin(math.pi * smooth(w0, w1, t))
        feet[s] = (mid + Vector((0, 0, lift)), pa + (pb_ - pa) * k, ya + (yb + 180 - ya) * k, k,
                   math.sin(math.pi * smooth(w0, w1, t)))
    # weight over the feet: through the middle of the turn the hips travel over the support (the
    # planted foot while the other one is in the air, the point between them while both are down),
    # so the body stands over its feet instead of hanging off to one side of them
    _update()
    hips = arm.pose.bones["pelvis"].head.copy()
    wl, wr = 1.0 - feet["l"][4], 1.0 - feet["r"][4]
    sup = (feet["l"][0] * wl + feet["r"][0] * wr) / max(wl + wr, 1e-6)
    shift = Vector((sup.x - hips.x, sup.y - hips.y, 0.0)) * 0.8 * step
    move(arm, "pelvis", Matrix.Rotation(-math.radians(yaw), 3, "Z") @ shift)
    for s in ("l", "r"):
        ankle, pitch, yw, k, _ = feet[s]
        legs.solve(arm, s, ankle, pitch, yw, toe=0.0, knee_out=0.2 if s == "l" else -0.45 * (1 - k) + 0.1 * k)


# ---------------------------------------------------------------- clips

def key(arm, frame, prev):
    for pb in arm.pose.bones:
        q = pb.rotation_quaternion
        p = prev.get(pb.name)
        if p is not None and p.dot(q) < 0:
            pb.rotation_quaternion = -q
        prev[pb.name] = pb.rotation_quaternion.copy()
        pb.keyframe_insert("rotation_quaternion", frame=frame)
        pb.keyframe_insert("location", frame=frame)


def new_action(arm, name):
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    if arm.animation_data is None:
        arm.animation_data_create()
    arm.animation_data.action = act
    return act


def linear(act):
    try:
        curves = act.fcurves
    except AttributeError:
        curves = [fc for layer in act.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]
    for fc in curves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"


def make_clips(arm):
    bpy.context.view_layer.objects.active = arm
    sc = bpy.context.scene
    sc.render.fps = FPS
    legs = Legs(arm)
    acts = []
    act = new_action(arm, "idle")
    prev = {}
    for f in range(0, IDLE_FRAMES + 1, 3):
        pose_idle(arm, legs, (f % IDLE_FRAMES) / IDLE_FRAMES)
        key(arm, f, prev)
    acts.append(act)
    act = new_action(arm, "walk")
    prev = {}
    for f in range(0, WALK_FRAMES + 1):
        pose_walk(arm, legs, (f % WALK_FRAMES) / WALK_FRAMES)
        key(arm, f, prev)
    linear(act)
    acts.append(act)
    pose_idle(arm, legs, 0.0)
    A = local_pose(arm)
    pose_chest_hand(arm)
    C = local_pose(arm)
    reset(arm)
    pose_back(arm, legs)
    B = local_pose(arm)
    act = new_action(arm, "turn")
    prev = {}
    for f in range(0, 51):
        pose_turn(arm, legs, f / 50, A, B, C)
        key(arm, f, prev)
    acts.append(act)
    print("leg IK clamped on", legs.clamped, "solves")
    arm.animation_data.action = acts[0]
    reset(arm)
    return acts
