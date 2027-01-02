"""Open each Stage 2 master in Blender and check editable source structure."""
from pathlib import Path
import bpy

models = Path(__file__).resolve().parent / "roster"
paths = sorted(models.glob("*.blend"))
assert len(paths) == 10

for path in paths:
    bpy.ops.wm.open_mainfile(filepath=str(path))
    collections = sorted(bpy.context.scene.collection.children, key=lambda c: c.name)
    assert len(collections) == 3
    for i, collection in enumerate(collections):
        assert collection.name.startswith(f"LOD{i}")
        rigs = [obj for obj in collection.objects if obj.type == "ARMATURE"]
        meshes = [obj for obj in collection.objects if obj.type == "MESH"]
        assert len(rigs) == 1 and len(meshes) == 5
        rig = rigs[0]
        assert len(rig.data.bones) == (19 if i == 2 else 27)
        assert len(rig.animation_data.nla_tracks) >= 24
        assert collection.hide_render == (i > 0)
        for mesh in meshes:
            assert len(mesh.data.uv_layers) == 1
            assert len(mesh.vertex_groups) > 0
            assert mesh.parent == rig
            assert all(abs(sum(group.weight for group in vertex.groups) - 1) < 1e-5
                       for vertex in mesh.data.vertices)
    print("MASTER", path.stem, "three validated export collections", flush=True)
