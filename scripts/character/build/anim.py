"""Keyed clips: idle (a relaxed stand that breathes and shifts its weight),
walk (an in-place stroll with planted feet) and turn (a stepped half turn
that ends back to camera, glancing over the shoulder).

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
        a = math.radians(sw)
        up = Vector((sg * out, -math.sin(a) - 0.03, -math.cos(a))).normalized()
        b = a + math.radians(bend)
        lo = Vector((sg * out * 0.45, -math.sin(b), -math.cos(b))).normalized()
        c = b + math.radians(4)
        hd = Vector((sg * out * 0.2, -math.sin(c), -math.cos(c))).normalized()
        aim(arm, f"upperarm_{side}", up)
        aim(arm, f"lowerarm_{side}", lo)
        aim(arm, f"hand_{side}", hd)


def pose_idle(arm, legs, t):
    """t in [0, 1): one 6 s loop with a slow weight shift from his left leg to his right and back,
    two breaths, and a small look around."""
    reset(arm)
    w = math.sin(2 * math.pi * t)                 # + : weight on his left leg
    br = math.sin(2 * math.pi * 2 * t)            # breathing, two per loop
    look = math.sin(2 * math.pi * t + 1.1)
    # hips over the standing leg, dropping on the free side
    move(arm, "pelvis", (0.03 * w, 0.004, -0.018 - 0.006 * abs(w)))
    rot(arm, "pelvis", Y, -3.2 * w)
    rot(arm, "pelvis", Z, 2.5 * w)
    # feet stay planted, a little apart and turned out
    for s, sg, fy, yaw in (("l", 1, -0.02, 7), ("r", -1, 0.03, -9)):
        ankle = legs.foot_points(s, (sg * 0.035, fy, 0.0), 0.0, "ankle", yaw)
        legs.solve(arm, s, ankle, 0.0, yaw, knee_out=0.18)
    # shoulders counter the hips, chest rises with the breath
    rot(arm, "spine_01", Y, 1.6 * w)
    rot(arm, "spine_02", Y, 1.4 * w)
    rot(arm, "spine_02", X, -1.0 * br)
    rot(arm, "spine_03", X, -0.8 * br)
    rot(arm, "spine_03", Z, -1.5 * w)
    rot(arm, "clavicle_l", Y, -1.2 * br)
    rot(arm, "clavicle_r", Y, 1.2 * br)
    rot(arm, "neck_01", Y, 1.0 * w)
    rot(arm, "head", Z, 5 * look)
    rot(arm, "head", Y, 1.5 * w - 1.0)
    rot(arm, "head", X, -2 + 0.8 * br)
    hang_arms(arm, swing_l=2 + 1.2 * br + 1.5 * w, swing_r=2 + 1.2 * br - 1.5 * w, bend=13 + 2 * br)
    relax_hand(arm, "l", 1.0)
    relax_hand(arm, "r", 1.0)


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
                         -0.034 + 0.014 * math.cos(4 * math.pi * (ph - 0.3))))
    rot(arm, "pelvis", Z, -5 * sw)
    rot(arm, "pelvis", Y, -2.5 * math.cos(2 * math.pi * (ph - 0.3)))
    rot(arm, "pelvis", X, -2.0)
    for s, sg, off in (("l", 1, 0.0), ("r", -1, 0.5)):
        p = (ph - off) % 1.0
        shift, pitch, pivot, toe = foot_track(p)
        shift = (sg * 0.012 + shift[0], shift[1], shift[2])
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
    rot(arm, "spine_01", Z, 2.5 * sw)
    rot(arm, "spine_02", Z, 3.0 * sw)
    rot(arm, "spine_02", X, -2.0)
    rot(arm, "spine_03", Z, 3.0 * sw)
    rot(arm, "spine_03", Y, 1.5 * math.cos(2 * math.pi * (ph - 0.3)))
    rot(arm, "neck_01", Z, -2.5 * sw)
    rot(arm, "head", Z, -1.5 * sw)
    rot(arm, "head", X, 2.0 + 1.0 * math.cos(4 * math.pi * (ph - 0.35)))
    # arms swing opposite the legs, a beat behind, elbows bending more on the forward swing
    lag = 2 * math.pi * 0.05
    arm_l = -math.cos(a - lag)                       # + : left arm forward
    for side, sg, aw in (("l", 1, arm_l), ("r", -1, -arm_l)):
        swing = 17 * aw + 3
        bend = 14 + 16 * max(0.0, aw)
        hang_arms_side(arm, side, sg, swing, bend)
        relax_hand(arm, side, 1.1)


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

def pose_turn(arm, legs, t):
    """t in [0, 1]: a stepped 180 degree turn to his left that ends back to camera, head turned
    back over his left shoulder. The feet step one at a time; the head leads the body."""
    reset(arm)
    yaw = 180 * smoother(smooth(0.05, 0.9, t))
    lead = 18 * math.sin(math.pi * smooth(0.0, 0.8, t))      # head and chest lead into the turn
    # the root turns, the hips settle a little lower while the feet step
    rot(arm, "Root", Z, yaw)
    step = math.sin(math.pi * smooth(0.08, 0.9, t))
    move(arm, "pelvis", (0.0, 0.0, -0.02 - 0.015 * step))
    _update()
    Rroot = Matrix.Rotation(math.radians(yaw), 3, "Z")
    for s, sg, w0, w1 in (("l", 1, 0.08, 0.55), ("r", -1, 0.42, 0.92)):
        k = smoother(smooth(w0, w1, t))                      # this foot's share of the turn
        fy = 180 * k
        base = Vector((sg * 0.035, -0.01, 0.0))
        lift = 0.06 * math.sin(math.pi * smooth(w0, w1, t))
        r = legs.rest[s]
        Rf = Matrix.Rotation(math.radians(fy), 3, "Z")
        ankle = Rf @ (r["ankle"] + base) + Vector((0, 0, lift))
        # the solver's yaw is about Z in armature space; Root already carries `yaw`
        legs.solve(arm, s, ankle, 8 * math.sin(math.pi * smooth(w0, w1, t)), fy, knee_out=0.15)
    rot(arm, "spine_02", Z, 0.45 * lead)
    rot(arm, "spine_03", Z, 0.35 * lead)
    end = smooth(0.7, 1.0, t)
    rot(arm, "neck_01", Z, 0.5 * lead + 12 * end)
    rot(arm, "head", Z, 0.6 * lead + 22 * end)
    rot(arm, "head", Y, 4 * end)
    hang_arms(arm, swing_l=3 + 8 * step, swing_r=3 - 6 * step, bend=14 + 6 * step)
    relax_hand(arm, "l", 1.0)
    relax_hand(arm, "r", 1.0)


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
    act = new_action(arm, "turn")
    prev = {}
    for f in range(0, 51):
        pose_turn(arm, legs, f / 50)
        key(arm, f, prev)
    acts.append(act)
    print("leg IK clamped on", legs.clamped, "solves")
    arm.animation_data.action = acts[0]
    reset(arm)
    return acts
