"""Build original, editable blockout rigs. Run with Blender 4.3 in background."""
from pathlib import Path
import math
import bpy
from mathutils import Vector

OUTPUT = Path(__file__).parent / "public" / "models"

# Blender coordinates are metres, +Z up and -Y facing forward.
JOINTS = {
    "hips": ((0, 0, .94), (0, 0, 1.10), None),
    "spine": ((0, 0, 1.10), (0, 0, 1.52), "hips"),
    "head": ((0, 0, 1.52), (0, 0, 1.87), "spine"),
}
for side, sign in (("L", -1), ("R", 1)):
    shoulder = (.255 * sign, 0, 1.48)
    elbow = (.355 * sign, 0, 1.20)
    wrist = (.382 * sign, -.04, .95)
    hip = (.123 * sign, 0, .98)
    knee = (.145 * sign, -.02, .54)
    ankle = (.16 * sign, 0, .115)
    JOINTS.update({
        f"upper_arm.{side}": (shoulder, elbow, "spine"),
        f"forearm.{side}": (elbow, wrist, f"upper_arm.{side}"),
        f"hand.{side}": (wrist, (.386 * sign, -.055, .79), f"forearm.{side}"),
        f"thigh.{side}": (hip, knee, "hips"),
        f"shin.{side}": (knee, ankle, f"thigh.{side}"),
        f"foot.{side}": (ankle, (.16 * sign, -.23, .09), f"shin.{side}"),
    })


def build(role):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shirt = (0.027, .235, .197, 1) if role == "batter" else (.49, .091, .059, 1)
    feather = (.21, .31, .39, 1) if role == "batter" else (.6, .48, .33, 1)
    colors = {
        "shirt": shirt, "trim": (.78, .51, .155, 1), "trousers": (.064, .099, .117, 1),
        "feather": feather, "mask": (.43, .56, .56, 1) if role == "batter" else (.83,.77,.64,1),
        "helmet": (.035, .131, .151, 1), "bone": (.8, .84, .76, 1),
        "beak": (.77, .52, .22, 1), "ink": (.008, .014, .02, 1),
        "wood": (.62, .34, .135, 1), "sole": (.26,.31,.26,1),
    }
    materials = {}
    for name, color in colors.items():
        m = bpy.data.materials.new(name)
        m.diffuse_color = color
        materials[name] = m
    data = bpy.data.armatures.new(role + "_skeleton")
    rig = bpy.data.objects.new(role + "_rig", data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (head, tail, parent) in JOINTS.items():
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = head, tail
        if parent:
            bone.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    parts = []

    def skin(obj, color, bone):
        obj.data.materials.append(materials[color])
        group = obj.vertex_groups.new(name=bone)
        group.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
        for face in obj.data.polygons:
            face.use_smooth = True
        parts.append(obj)

    def ellipsoid(center, scale, color, bone, angle=0):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, location=center)
        obj = bpy.context.object
        obj.scale = scale
        obj.rotation_euler.x = angle
        skin(obj, color, bone)
        return obj

    def loft(rings, color, bone, sides=18):
        # Elliptical sections give the jersey and trousers a tailored silhouette.
        vertices = [
            (x + width * math.cos(i * math.tau / sides), y + depth * math.sin(i * math.tau / sides), z)
            for x,y,z,width,depth in rings for i in range(sides)
        ]
        faces = [tuple(reversed(range(sides)))]
        for j in range(len(rings)-1):
            for i in range(sides):
                n = (i+1) % sides
                faces.append((j*sides+i,j*sides+n,(j+1)*sides+n,(j+1)*sides+i))
        faces.append(tuple(range(len(vertices)-sides,len(vertices))))
        mesh = bpy.data.meshes.new(color + "_loft")
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        obj = bpy.data.objects.new(color, mesh)
        bpy.context.collection.objects.link(obj)
        skin(obj, color, bone)

    def limb(bone, width, depth, color, start=0.0, stop=1.0):
        a, b, _ = JOINTS[bone]
        a, b = Vector(a), Vector(b)
        axis = b - a
        obj = ellipsoid(a.lerp(b, (start + stop)/2),
                        (width, depth, axis.length * (stop-start)/2 + .025), color, bone)
        obj.rotation_mode = 'QUATERNION'
        obj.rotation_quaternion = axis.to_track_quat('Z','Y')

    loft([(0,0,.96,.17,.115),(0,0,1.11,.166,.108),(0,0,1.25,.192,.118),
          (0,0,1.43,.245,.137),(0,0,1.52,.207,.109),(0,0,1.55,.107,.078)], "shirt", "spine")
    loft([(0,0,.9,.166,.114),(0,0,1.038,.181,.12),(0,0,1.11,.162,.112)], "trousers", "hips")
    loft([(0,0,1.50,.111,.082),(0,0,1.56,.088,.073),(0,0,1.575,.077,.068)], "trim", "spine")
    ellipsoid((0,0,1.585),(.078,.077,.112),"feather","head")
    ellipsoid((0,-.014,1.71),(.105,.112,.135),"feather","head")
    ellipsoid((0,-.095,1.675),(.093,.049,.088),"mask","head")
    ellipsoid((0,-.158,1.674),(.051,.075,.032),"beak","head",.22)
    for sign in (-1,1):
        ellipsoid((sign*.069,-.097,1.723),(.026,.018,.025),"bone","head")
        ellipsoid((sign*.071,-.111,1.724),(.014,.011,.018),"ink","head")
    if role == "batter":
        ellipsoid((0,-.012,1.792),(.115,.122,.070),"helmet","head")
        ellipsoid((0,-.119,1.78),(.107,.071,.017),"helmet","head")
    else:
        for front, height in [(-.068,1.839),(-.018,1.881),(.033,1.854)]:
            ellipsoid((0,front,height),(.026,.036,.049),"shirt","head")
        ellipsoid((0,-.13,1.622),(.031,.047,.043),"shirt","head")
    # Two species-specific tail shapes, kept short to clear the crease and pads.
    for sign in (-1,0,1):
        ellipsoid((sign*.031,.115,.974),(.036,.075,.108),"feather","hips",.58)

    for side, sign in (("L",-1),("R",1)):
        limb(f"upper_arm.{side}",.076,.066,"shirt",0,.61)
        limb(f"upper_arm.{side}",.059,.052,"feather",.48,1)
        limb(f"forearm.{side}",.052,.049,"feather")
        limb(f"hand.{side}",.046,.035,"bone" if role=="batter" else "feather",0,.78)
        limb(f"thigh.{side}",.087,.088,"trousers")
        limb(f"shin.{side}",.056,.052,"trousers")
        ellipsoid((sign*.16,-.09,.089),(.07,.147,.065),"ink",f"foot.{side}")
        ellipsoid((sign*.16,-.09,.052),(.072,.147,.024),"sole",f"foot.{side}")
        if role=="batter":
            ellipsoid((sign*.154,-.058,.335),(.066,.05,.182),"bone",f"shin.{side}")
            for offset in (-.03,0,.03):
                ellipsoid((sign*.154+offset,-.104,.331),(.01,.01,.133),"trim",f"shin.{side}")

    if role=="batter":
        loft([(.40,-.055,.21,.036,.019),(.40,-.055,.23,.065,.026),(.40,-.055,.55,.064,.026),
              (.40,-.055,.64,.057,.021),(.40,-.055,.726,.026,.022)],"wood","hand.R",10)
        ellipsoid((.40,-.055,.753),(.021,.025,.125),"ink","hand.R")

    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    skinmesh = bpy.context.object
    skinmesh.name = role + "_skin"
    skinmesh.parent = rig
    modifier = skinmesh.modifiers.new("Deform","ARMATURE")
    modifier.object = rig

    marker = bpy.data.objects.new("BAT_FACE" if role=="batter" else "RELEASE_HAND", None)
    bpy.context.collection.objects.link(marker)
    marker.parent = rig
    marker.parent_type = "BONE"
    marker.parent_bone = "hand.R"
    bpy.context.view_layer.update()
    marker.matrix_world.translation = (.40,-.079,.46) if role=="batter" else (.382,-.077,.865)

    def pose(frame, adjustments):
        for bone in rig.pose.bones:
            bone.rotation_mode = "XYZ"
            bone.rotation_euler = adjustments.get(bone.name,(0,0,0))
            bone.keyframe_insert("rotation_euler",frame=frame,group=bone.name)

    if role=="batter":
        pose(1, {"spine":(.09,0,-.23),"upper_arm.R":(-.2,0,.30),"forearm.R":(-1.05,0,0),
                 "upper_arm.L":(-.20,0,-.26),"forearm.L":(-1.01,0,0),"thigh.L":(-.14,0,0),
                 "thigh.R":(-.13,0,0),"shin.L":(.21,0,0),"shin.R":(.21,0,0)})
        pose(20, {"spine":(.08,-.16,-.29),"upper_arm.R":(-.45,0,.42),"forearm.R":(-1.58,0,0),
                  "upper_arm.L":(-.43,0,-.31),"forearm.L":(-1.15,0,0),"thigh.L":(-.21,0,0),"shin.L":(.30,0,0)})
        pose(36, {"spine":(.22,.16,.35),"upper_arm.R":(-.36,.27,.32),"forearm.R":(-.60,0,0),
                  "upper_arm.L":(-.58,0,-.38),"forearm.L":(-.83,0,0),"thigh.L":(-.25,0,0),"shin.L":(.39,0,0)})
        pose(62, {"spine":(.1,.27,.60),"upper_arm.R":(-1.9,.44,.24),"forearm.R":(-.46,0,0),
                  "upper_arm.L":(-1.49,0,-.41),"forearm.L":(-.95,0,0),"thigh.L":(-.24,0,0),"shin.L":(.38,0,0)})
        pose(84, {})
    else:
        pose(1, {"thigh.L":(-.54,0,0),"shin.L":(.62,0,0),"thigh.R":(.32,0,0),"forearm.R":(-1.2,0,0),"upper_arm.L":(-.62,0,0)})
        pose(15, {"thigh.R":(-.63,0,0),"shin.R":(.71,0,0),"thigh.L":(.44,0,0),"forearm.R":(-1.18,0,0)})
        pose(29, {"thigh.L":(-.75,0,0),"shin.L":(.65,0,0),"spine":(-.13,0,.25),"upper_arm.R":(.61,0,.5),"forearm.R":(-1.33,0,0),"upper_arm.L":(-1.8,0,.08)})
        pose(44, {"thigh.L":(-.44,0,0),"shin.L":(.23,0,0),"thigh.R":(.38,0,0),"spine":(.25,0,-.15),
                  "upper_arm.R":(-2.86,.1,.09),"forearm.R":(-.13,0,0),"upper_arm.L":(-.47,0,0)})
        pose(70, {"thigh.R":(-.73,0,0),"shin.R":(.37,0,0),"spine":(.44,0,-.22),
                  "upper_arm.R":(-.29,0,.34),"upper_arm.L":(.22,0,-.21)})
        pose(84, {})
    scene = bpy.context.scene
    scene.render.fps = 60
    scene.frame_start, scene.frame_end = 1,84
    scene.frame_set(1)
    rig.animation_data.action.name = "DriveStudy" if role == "batter" else "DeliveryStudy"
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT / f"{role}.glb"),export_format="GLB",export_animations=True,
                             export_materials="EXPORT",export_normals=True,export_skins=True)
    print(role, "bones", len(data.bones), "mesh triangles", len(skinmesh.data.loop_triangles))


if __name__ == "__main__":
    OUTPUT.mkdir(exist_ok=True, parents=True)
    for name in ("batter", "bowler"):
        build(name)
