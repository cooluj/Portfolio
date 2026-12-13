"""Keyed clips: idle (a dramatic standing pose that breathes), walk (in-place
swagger), turn (a half turn into a back-to-camera pose, looking over the
shoulder).

Poses are written as armature-space rotations applied down the hierarchy,
so each line reads like a direction: "turn the chest 12 degrees to his
right", "lean the spine back". Armature space: +X is his left, -Y is his
front, +Z is up.
"""
import math

import bpy
from mathutils import Quaternion, Vector

FPS = 30
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
FINGERS = ("index", "middle", "ring", "pinky")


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


def move(arm, bone, offset):
    pb = arm.pose.bones[bone]
    _update()
    rest = pb.bone.matrix_local.to_quaternion()
    pb.location = pb.location + rest.inverted() @ Vector(offset)


def curl(arm, side, deg, thumb=None, spread=0.0):
    for f in FINGERS:
        for j in (1, 2, 3):
            b = f"{f}_0{j}_{side}"
            if b in arm.pose.bones:
                pb = arm.pose.bones[b]
                pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(X, math.radians(deg * (0.8 if j == 1 else 1.0)))
    if thumb is not None:
        for j in (2, 3):
            b = f"thumb_0{j}_{side}"
            pb = arm.pose.bones[b]
            pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(X, math.radians(thumb))
    if spread:
        for k, f in enumerate(FINGERS):
            b = f"{f}_01_{side}"
            pb = arm.pose.bones[b]
            pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(Z, math.radians(spread * (k - 1.2)))


def key(arm, frame):
    for pb in arm.pose.bones:
        pb.keyframe_insert("rotation_quaternion", frame=frame)
        pb.keyframe_insert("location", frame=frame)


def new_action(arm, name):
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    if arm.animation_data is None:
        arm.animation_data_create()
    arm.animation_data.action = act
    return act


# ---------------------------------------------------------------- poses

def pose_idle(arm, breath=0.0, sway=0.0):
    """A JoJo-style stand: hips thrown to his left, torso counter-twisted and
    leaning back, right hand spread in front of his face, left hand on the hip."""
    reset(arm)
    s = sway
    move(arm, "pelvis", (0.045 + 0.004 * s, 0.0, -0.012))
    rot(arm, "pelvis", Z, 14)
    rot(arm, "pelvis", Y, -7 - 1.0 * s)
    # standing leg (his left) straight under the body, free leg bent and turned in
    rot(arm, "thigh_l", Y, 8)
    rot(arm, "thigh_l", X, -2)
    rot(arm, "thigh_r", X, -16)
    rot(arm, "thigh_r", Y, 2)
    rot(arm, "thigh_r", Z, -18)
    rot(arm, "calf_r", X, 34)
    rot(arm, "foot_r", X, -18)
    rot(arm, "foot_l", Y, -6)
    # S-curve through the spine, chest open, leaning back
    rot(arm, "spine_01", Z, -10)
    rot(arm, "spine_01", Y, 7 + 1.0 * s)
    rot(arm, "spine_02", Z, -12)
    rot(arm, "spine_02", X, -4 - 1.2 * breath)
    rot(arm, "spine_03", Z, -8)
    rot(arm, "spine_03", X, -2 - 1.0 * breath)
    rot(arm, "spine_03", Y, 5)
    rot(arm, "clavicle_l", Y, -3 * breath)
    rot(arm, "clavicle_r", Y, 3 * breath)
    rot(arm, "neck_01", X, 2)
    rot(arm, "neck_01", Y, -6)
    rot(arm, "head", Z, 16)
    rot(arm, "head", Y, -12)
    rot(arm, "head", X, 7 + 1.0 * breath)
    # left hand on the hip, elbow out and back
    aim(arm, "upperarm_l", (0.62, 0.42, -0.66))
    aim(arm, "lowerarm_l", (-0.55, -0.35, -0.62))
    aim(arm, "hand_l", (-0.45, -0.1, -0.85))
    curl(arm, "l", 18, thumb=10)
    # right arm raised, forearm across, fingers spread before the face
    aim(arm, "upperarm_r", (-0.86, -0.30, 0.40 + 0.02 * breath))
    aim(arm, "lowerarm_r", (0.86, -0.34, 0.38))
    aim(arm, "hand_r", (0.80, -0.45, 0.40), roll=60)
    curl(arm, "r", 2, thumb=-6, spread=12)


def pose_walk(arm, ph):
    """Swagger walk in place; ph in [0, 1): 0 = left heel strike."""
    reset(arm)
    a = 2 * math.pi * ph
    sw = math.sin(a)          # + : left leg forward
    bob = math.cos(2 * a)
    move(arm, "pelvis", (0.018 * math.sin(a), 0.0, -0.012 + 0.012 * bob))
    rot(arm, "pelvis", Z, -9 * sw)
    rot(arm, "pelvis", Y, 4 * math.cos(a))
    for side, sg in (("l", 1), ("r", -1)):
        leg = sg * sw                              # + : this leg forward
        lift = max(0.0, -sg * math.cos(a))         # swing phase lift
        rot(arm, f"thigh_{side}", X, -26 * leg - 4)
        rot(arm, f"calf_{side}", X, 8 + 48 * lift ** 1.5 + 6 * max(0.0, leg))
        rot(arm, f"foot_{side}", X, -6 * leg + 10 * lift)
        rot(arm, f"thigh_{side}", Z, -sg * 4)
    rot(arm, "spine_01", X, -4)
    rot(arm, "spine_02", Z, 10 * sw)
    rot(arm, "spine_02", X, -5)
    rot(arm, "spine_03", Z, 6 * sw)
    rot(arm, "spine_03", Y, 3 * math.cos(a))
    rot(arm, "neck_01", Z, -8 * sw)
    rot(arm, "head", Z, -6 * sw)
    rot(arm, "head", X, 4)
    for side, sg in (("l", 1), ("r", -1)):
        arm_sw = -sg * sw                          # arms opposite the legs
        aim(arm, f"upperarm_{side}", (sg * 0.16, -0.38 * arm_sw, -0.92))
        aim(arm, f"lowerarm_{side}", (sg * 0.10, -0.20 - 0.45 * max(0.0, arm_sw), -0.90))
        aim(arm, f"hand_{side}", (sg * 0.06, -0.25 - 0.4 * max(0.0, arm_sw), -0.95))
        rot(arm, f"clavicle_{side}", X, -6 * arm_sw)
        curl(arm, side, 22, thumb=10)


def pose_back(arm, t=1.0, amount=1.0):
    """End of the turn: back to camera, chest twisted, looking back over his
    left shoulder, left arm thrown out and down with the index finger pointing,
    right hand raised to the side of his head. Directions are given in his own
    (turned) frame and rotated with the root."""
    reset(arm)
    yaw = 180.0 * t
    Rq = Quaternion(Z, math.radians(yaw))

    def d(v):
        return Rq @ Vector(v)

    k = amount
    rot(arm, "Root", Z, yaw)
    move(arm, "pelvis", d((-0.03 * k, 0.0, 0.0)) + Vector((0, 0, -0.015 * k)))
    rot(arm, "pelvis", Z, -10 * k)
    rot(arm, "thigh_r", d(Y), -6 * k)
    rot(arm, "thigh_l", d(X), -12 * k)
    rot(arm, "thigh_l", Z, 10 * k)
    rot(arm, "calf_l", d(X), 20 * k)
    rot(arm, "spine_01", Z, 18 * k)
    rot(arm, "spine_02", Z, 16 * k)
    rot(arm, "spine_02", d(X), -6 * k)
    rot(arm, "spine_03", Z, 12 * k)
    rot(arm, "neck_01", Z, 16 * k)
    rot(arm, "head", Z, 34 * k)
    rot(arm, "head", d(Y), 8 * k)
    rot(arm, "head", d(X), 4 * k)
    if k > 0.5:
        aim(arm, "upperarm_l", d((0.82, 0.25, -0.50)))
        aim(arm, "lowerarm_l", d((0.88, 0.10, -0.42)))
        aim(arm, "hand_l", d((0.90, 0.05, -0.40)))
        curl(arm, "l", 75, thumb=25)
        aim(arm, "index_01_l", d((0.92, 0.0, -0.36)))
        aim(arm, "index_02_l", d((0.92, 0.0, -0.36)))
        aim(arm, "index_03_l", d((0.92, 0.0, -0.36)))
        aim(arm, "upperarm_r", d((-0.80, 0.10, 0.45)))
        aim(arm, "lowerarm_r", d((0.62, -0.05, 0.62)))
        aim(arm, "hand_r", d((0.45, 0.05, 0.85)))
        curl(arm, "r", 10, thumb=0, spread=10)


def make_clips(arm):
    bpy.context.view_layer.objects.active = arm
    sc = bpy.context.scene
    sc.render.fps = FPS
    acts = []
    # idle: 4 s breathing loop
    act = new_action(arm, "idle")
    for i, f in enumerate(range(0, 121, 15)):
        ph = 2 * math.pi * f / 120
        pose_idle(arm, breath=math.sin(ph), sway=math.sin(ph + 0.8))
        key(arm, f)
    acts.append(act)
    # walk: one 32-frame stride cycle
    act = new_action(arm, "walk")
    for f in range(0, 33, 4):
        pose_walk(arm, (f % 32) / 32)
        key(arm, f)
    acts.append(act)
    # turn: from the idle stance, 180 degrees into the back pose
    act = new_action(arm, "turn")
    pose_idle(arm)
    key(arm, 0)
    for f, t in ((10, 0.22), (20, 0.6), (30, 0.92)):
        pose_back(arm, t, amount=min(1.0, t * 1.1))
        key(arm, f)
    pose_back(arm, 1.0)
    key(arm, 40)
    key(arm, 50)
    acts.append(act)
    # leave the idle clip active; the exporter writes every action
    arm.animation_data.action = acts[0]
    reset(arm)
    return acts
