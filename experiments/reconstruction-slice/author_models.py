"""Build original, editable cartoon feasibility rigs. Run with Blender 4.3 in background."""
from pathlib import Path
import math
import bpy
from mathutils import Vector

OUTPUT = Path(__file__).parent / "public" / "models"

# Blender coordinates are metres, +Z up and -Y facing forward.
JOINTS = {
    "hips": ((0, 0, .69), (0, 0, .86), None),
    "spine": ((0, 0, .86), (0, 0, 1.25), "hips"),
    "head": ((0, 0, 1.25), (0, 0, 1.72), "spine"),
}
for side, sign in (("L", -1), ("R", 1)):
    shoulder = (.255 * sign, 0, 1.17)
    elbow = (.352 * sign, -.012, .96)
    wrist = (.382 * sign, -.075, .76)
    hip = (.142 * sign, 0, .72)
    knee = (.158 * sign, -.025, .44)
    ankle = (.16 * sign, 0, .115)
    JOINTS.update({
        f"upper_arm.{side}": (shoulder, elbow, "spine"),
        f"forearm.{side}": (elbow, wrist, f"upper_arm.{side}"),
        f"hand.{side}": (wrist, (.387 * sign, -.09, .65), f"forearm.{side}"),
        f"thigh.{side}": (hip, knee, "hips"),
        f"shin.{side}": (knee, ankle, f"thigh.{side}"),
        f"foot.{side}": (ankle, (.16 * sign, -.23, .09), f"shin.{side}"),
    })


def build(role):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shirt = (.038, .19, .64, 1) if role == "batter" else (.72, .052, .14, 1)
    feather = (.20, .37, .51, 1) if role == "batter" else (.90, .54, .21, 1)
    colors = {
        "shirt": shirt, "trim": (.72, .88, 1, 1) if role == "batter" else (1, .65, .08, 1), "trousers": (.064, .099, .117, 1),
        "feather": feather, "mask": (.43, .56, .56, 1) if role == "batter" else (.83,.77,.64,1),
        "helmet": (.024, .09, .38, 1), "bone": (.8, .84, .76, 1),
        "beak": (.77, .52, .22, 1), "ink": (.008, .014, .02, 1),
        "wood": (.62, .34, .135, 1), "sole": (.47,.59,.68,1), "iris": (.19,.08,.035,1), "comb": (.85,.051,.095,1),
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

    def tapered_chain(first, second, radii, palette):
        """Continuous cross sections with blended weights across the flexion point."""
        a, joint, _ = JOINTS[first]
        _, b, _ = JOINTS[second]
        a, joint, b = Vector(a), Vector(joint), Vector(b)
        sides = 12
        vertices, faces = [], []
        for location, width, depth in radii:
            origin = a.lerp(joint, location + 1) if location < 0 else joint.lerp(b, location)
            for i in range(sides):
                angle = i * math.tau / sides
                vertices.append(tuple(origin + Vector((width * math.cos(angle), depth * math.sin(angle), 0))))
        faces.append(tuple(range(sides)))
        for ring in range(len(radii) - 1):
            for i in range(sides):
                nxt = (i + 1) % sides
                faces.append((ring*sides+i,(ring+1)*sides+i,(ring+1)*sides+nxt,ring*sides+nxt))
        faces.append(tuple(reversed(range((len(radii)-1)*sides,len(vertices)))))
        mesh = bpy.data.meshes.new(first + "_loft")
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        obj = bpy.data.objects.new(first, mesh)
        bpy.context.collection.objects.link(obj)
        for color in palette:
            mesh.materials.append(materials[color])
        for face in mesh.polygons:
            face.use_smooth = True
            face.material_index = int(len(palette) > 1 and face.index > 2*sides)
        near = obj.vertex_groups.new(name=first)
        far = obj.vertex_groups.new(name=second)
        for i, (location, _, _) in enumerate(radii):
            weight = max(0., min(1., .5 + location * 2.0))
            indices = list(range(i*sides,(i+1)*sides))
            if weight < 1:
                near.add(indices, 1-weight, "REPLACE")
            if weight > 0:
                far.add(indices, weight, "REPLACE")
        parts.append(obj)

    loft([(0,0,.61,.12,.13),(0,.02,.68,.23,.185),(0,.02,.78,.302,.227),
          (0,.008,.91,.333,.252),(0,0,1.04,.319,.229),(0,0,1.14,.275,.183),
          (0,-.004,1.218,.208,.133),(0,-.01,1.26,.145,.109)], "shirt", "spine", 24)
    loft([(0,0,1.204,.193,.128),(0,-.014,1.245,.175,.125),(0,-.019,1.273,.143,.107)], "trim", "spine")
    ellipsoid((0,.070,.708),(.264,.152,.104),"trousers","hips")
    ellipsoid((0,-.025,1.437),(.266,.237,.248),"feather","head")
    ellipsoid((0,-.159,1.357),(.219,.126,.148),"mask","head")
    ellipsoid((0,-.269,1.365),(.115,.126,.067),"beak","head",-.15)
    ellipsoid((0,-.271,1.322),(.092,.099,.037),"beak","head",-.12)
    ellipsoid((0,-.309,1.338),(.084,.065,.009),"ink","head")
    for sign in (-1,1):
        ellipsoid((sign*.116,-.214,1.488),(.092,.066,.104),"bone","head")
        ellipsoid((sign*.103,-.268,1.481),(.047,.024,.061),"iris","head")
        ellipsoid((sign*.103,-.287,1.484),(.027,.014,.044),"ink","head")
        ellipsoid((sign*.096,-.299,1.509),(.014,.006,.015),"bone","head")
        ellipsoid((sign*.12,-.21,1.598),(.083,.038,.019),"feather","head")
        ellipsoid((sign*.166,-.173,1.385),(.061,.058,.055),"mask","head")
    if role == "batter":
        ellipsoid((0,.002,1.594),(.279,.251,.158),"helmet","head")
        ellipsoid((0,-.217,1.569),(.221,.128,.026),"helmet","head")
        ellipsoid((0,-.003,1.735),(.043,.177,.011),"trim","head")
        for sign in (-1,1):
            ellipsoid((sign*.235,-.016,1.499),(.035,.095,.113),"helmet","head")
            ellipsoid((sign*.246,-.15,1.414),(.019,.103,.016),"sole","head",-.44)
        ellipsoid((0,-.027,1.452),(.247,.04,.055),"trim","head")
    else:
        for front, height, scale in [(-.104,1.658,.086),(-.017,1.733,.11),(.074,1.695,.097)]:
            ellipsoid((0,front,height),(.062,.075,scale),"comb","head",-.24)
        for offset in (-.035,.035):
            ellipsoid((offset,-.242,1.277),(.043,.041,.058),"comb","head")
    for sign in (-1,0,1):
        ellipsoid((sign*.075,.227,.775+abs(sign)*.028),(.061,.07,.145),"feather","hips",-.83)

    for side, sign in (("L",-1),("R",1)):
        tapered_chain(f"upper_arm.{side}",f"forearm.{side}",
           [(-1,.069,.076),(-.75,.101,.094),(-.5,.112,.096),(-.22,.102,.085),
            (0,.095,.071),(.26,.082,.066),(.57,.069,.06),(1,.056,.052)],["shirt","feather"])
        tapered_chain(f"thigh.{side}",f"shin.{side}",
           [(-1,.097,.091),(-.54,.097,.089),(-.22,.088,.078),(0,.083,.074),
            (.27,.078,.073),(.61,.065,.059),(1,.052,.054)],["trousers"])
        ellipsoid((sign*.386,-.088,.719),(.069,.068,.073),"bone" if role=="batter" else "feather",f"hand.{side}")
        ellipsoid((sign*.359,-.128,.723),(.036,.039,.048),"trim" if role=="batter" else "mask",f"hand.{side}")
        ellipsoid((sign*.16,-.098,.087),(.099,.157,.069),"ink",f"foot.{side}")
        ellipsoid((sign*.16,-.1,.052),(.101,.158,.022),"sole",f"foot.{side}")
        ellipsoid((sign*.16,-.128,.128),(.074,.027,.017),"trim",f"foot.{side}")
        if role=="batter":
            ellipsoid((sign*.155,-.074,.284),(.093,.067,.153),"bone",f"shin.{side}")
            for offset in (-.033,0,.033):
                ellipsoid((sign*.155+offset,-.136,.282),(.012,.012,.109),"trim",f"shin.{side}")

    if role=="batter":
        loft([(.40,-.102,.13,.04,.020),(.40,-.102,.156,.073,.027),(.40,-.102,.48,.067,.028),
              (.40,-.102,.548,.049,.021),(.40,-.102,.598,.022,.019)],"wood","hand.R",12)
        ellipsoid((.40,-.102,.679),(.023,.025,.131),"ink","hand.R")
        ellipsoid((.40,-.129,.465),(.039,.007,.044),"trim","hand.R")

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
    marker.matrix_world.translation = (.40,-.131,.386) if role=="batter" else (.387,-.140,.705)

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
        pose(98, {"spine":(-.16,0,-.13),"head":(-.2,0,.12),"upper_arm.L":(-2.25,0,-.42),
                  "forearm.L":(-.42,0,0),"upper_arm.R":(-1.62,0,.51),"forearm.R":(-.44,0,0)})
        pose(108, {"spine":(-.21,0,.16),"head":(.15,0,-.19),"upper_arm.L":(-2.62,0,-.56),
                   "forearm.L":(-.31,0,0),"upper_arm.R":(-1.92,0,.61),"forearm.R":(-.51,0,0)})
        pose(124, {})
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
    scene.frame_start, scene.frame_end = 1,124 if role == "batter" else 84
    scene.frame_set(1)
    rig.animation_data.action.name = "DriveStudy" if role == "batter" else "DeliveryStudy"
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT / f"{role}.glb"),export_format="GLB",export_animations=True,
                             export_materials="EXPORT",export_normals=True,export_skins=True)
    skinmesh.data.calc_loop_triangles()
    print(role, "bones", len(data.bones), "mesh triangles", len(skinmesh.data.loop_triangles))


if __name__ == "__main__":
    OUTPUT.mkdir(exist_ok=True, parents=True)
    for name in ("batter", "bowler"):
        build(name)
