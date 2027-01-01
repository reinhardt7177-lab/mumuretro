"""Blender 5.2 - derive small, self-contained GLBs from editable originals.
blender -b --factory-startup --python-exit-code 1 -P art/planet-craft/export_reserve.py
Files use .bin so a failed GLB route does not prevent a second transfer.
"""
import bpy
from pathlib import Path
import tempfile, struct, json
here=Path(__file__).resolve().parent
destination=here.parents[1]/'assets/v2/reserve'
destination.mkdir(exist_ok=True)
def bake(original,horse=False,only=None):
    # Work on an unsaved copy. Preserve local pivots and colour discontinuities.
    bpy.ops.wm.open_mainfile(filepath=str(original),load_ui=False)
    groups={}
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH': continue
        name='frostmane' if horse else obj['edition']
        groups.setdefault(name,[]).append(obj)
        if not horse: obj.location=(0,0,0)
        if len(obj.data.polygons)>80:
            m=obj.modifiers.new('Distance silhouette','DECIMATE')
            m.ratio=(.90 if obj.name in ('Poll','Eyes','Ruff') or obj.name.endswith('Hoof') else .66) if horse else .52
            m.use_collapse_triangulate=True
    assert sum(map(len,groups.values()))==(20 if horse else 13 if only else 43)
    for name,group in groups.items():
        if only and name!=only:continue
        if not only and name=='wild':continue
        bpy.ops.object.select_all(action='DESELECT')
        for obj in group: obj.select_set(True)
        bpy.context.view_layer.objects.active=group[0]
        with tempfile.TemporaryDirectory(prefix='mumu-silhouette-') as temp:
            f=Path(temp)/'reserve.glb'
            bpy.ops.export_scene.gltf(filepath=str(f),export_format='GLB',use_selection=True,
                export_animations=False,export_apply=True,export_yup=True,
                export_vertex_color='ACTIVE',export_materials='NONE')
            data=f.read_bytes()
        size=struct.unpack_from('<I',data,12)[0]
        gltf=json.loads(data[20:20+size])
        assert {n['name'] for n in gltf['nodes']}=={o.name for o in group}
        for mesh in gltf['meshes']:
            assert all('COLOR_0' in p['attributes'] for p in mesh['primitives']),mesh['name']
        (destination/(name+'.bin')).write_bytes(data)
        print('RESERVE',name,len(group),len(data))
bake(here/'workbench.blend')
bake(here/'meadow.blend',only='wild')
bake(here.parent/'frost-mane'/'Frostmane.blend',True)
