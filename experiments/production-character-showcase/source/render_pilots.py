import bpy
from mathutils import Vector
from pathlib import Path
workspace=Path(__file__).resolve().parents[3]
for species in ['pigeon','rooster']:
    bpy.ops.wm.open_mainfile(filepath=str(workspace/'experiments/production-character-showcase/source'/f'{species}.blend'))
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=24
    scene.cycles.use_denoising=False
    scene.render.resolution_x=630
    scene.render.resolution_y=720
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.world=bpy.data.worlds.new('Neutral stage')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.22,.29,.31,1)
    scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.55
    mat=bpy.data.materials['Franchise Fabric']
    p=mat.node_tree.nodes.get('Principled BSDF')
    t=next(node for node in mat.node_tree.nodes if node.type=='TEX_IMAGE')
    blend=mat.node_tree.nodes.new('ShaderNodeMixRGB')
    blend.blend_type='MULTIPLY'
    blend.inputs[0].default_value=1
    blend.inputs[2].default_value=(.085,.22,.61,1) if species=='pigeon' else (.58,.033,.081,1)
    mat.node_tree.links.new(t.outputs['Color'],blend.inputs[1])
    mat.node_tree.links.new(blend.outputs[0],p.inputs['Base Color'])
    for key in (['Keeper'] if species=='pigeon' else ['Keeper','PadsHelmet','Bat']):
        bpy.data.objects[key].hide_render=True
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.005))
    floor=bpy.data.materials.new('Neutral backdrop')
    floor.diffuse_color=(.12,.19,.18,1)
    bpy.context.object.data.materials.append(floor)
    def point(obj,target):
        obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=(2.7,-4.7,2.3))
    camera=bpy.context.object
    point(camera,(0,0,.91))
    camera.data.type='ORTHO'
    camera.data.ortho_scale=2.22
    scene.camera=camera
    for loc,energy,size in [((.8,-3.4,4.1),430,3),((-2,-.2,2),210,2.6),((1.8,2.4,2.8),680,2.2)]:
        bpy.ops.object.light_add(type='AREA',location=loc)
        light=bpy.context.object
        light.data.energy=energy
        light.data.shape='DISK'
        light.data.size=size
        point(light,(0,0,1))
    scene.render.filepath=str(workspace/'docs/reconstruction/character-production/recovery-evidence'/f'{species}-blender.png')
    bpy.ops.render.render(write_still=True)
