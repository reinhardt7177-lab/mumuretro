"""Verify a saved navigator studio, with optional Cycles contact prints.

Blender 5.2 --background --factory-startup --disable-autoexec --python-exit-code 1
    --python tools/blender/check_navigator_studio.py -- studio.blend [fresh_dir] [size] [samples]
Nothing is written to the source file. The frame markers select four stills.
"""
from pathlib import Path
import sys
import bpy
from mathutils import Vector, Quaternion
from bpy_extras.object_utils import world_to_camera_view

args=sys.argv[sys.argv.index('--')+1:]
file=Path(args[0]).resolve()
output=Path(args[1]).resolve() if len(args)>1 else None
size=int(args[2]) if len(args)>2 else 720
samples=int(args[3]) if len(args)>3 else 8
bpy.ops.wm.open_mainfile(filepath=str(file),load_ui=False,use_scripts=False)
scene=bpy.context.scene
if output:
    output.mkdir(parents=True,exist_ok=True)
    assert not any(output.glob('*.png')), 'Use another output folder'
    scene.render.resolution_percentage=100
    scene.render.resolution_x=scene.render.resolution_y=size
    scene.cycles.samples=samples
    scene.render.image_settings.file_format='PNG'
    scene.render.use_file_extension=True
rig=next(o for o in scene.objects if o.type=='ARMATURE')
assert len(rig.pose.bones)==24
assert scene.frame_start==1 and scene.frame_end==4
assert not any(ob.type=='MESH' and ob.data is None for ob in scene.objects)
assert scene.objects['Navigator body'].hide_render
assert len(scene.timeline_markers)==4
cameras={m.frame:m.camera for m in scene.timeline_markers}
assert len(set(cameras.values()))==len(cameras)==4
sets=['Sabre','Pistol','Bloom']
for ob in scene.objects:
    if ob.type!='MESH':
        continue
    for m in ob.data.materials:
        if not m or not m.use_nodes:
            continue
        for n in m.node_tree.nodes:
            if n.type=='TEX_IMAGE' and n.image:
                assert n.image.packed_file, (ob.name,n.name,'external texture')


def bounds(camera):
    graph=bpy.context.evaluated_depsgraph_get()
    matrix=camera.matrix_world.inverted()
    left,right,low,high=1.,0.,1.,0.
    for ob in scene.objects:
        if ob.type!='MESH' or ob.hide_render:
            continue
        obj=ob.evaluated_get(graph)
        to_view=matrix @ obj.matrix_world
        used={i for p in obj.data.polygons for i in p.vertices}
        if not used:
            continue
        pts=[to_view @ obj.data.vertices[i].co for i in used]
        assert min(-p.z for p in pts)>camera.data.clip_start, ob.name
        for point in (min(pts,key=lambda p:p.x),max(pts,key=lambda p:p.x),
                      min(pts,key=lambda p:p.y),max(pts,key=lambda p:p.y)):
            s=world_to_camera_view(scene,camera,camera.matrix_world @ point)
            left=min(left,s.x)
            right=max(right,s.x)
            low=min(low,s.y)
            high=max(high,s.y)
    span=max(right-left,high-low)
    assert .8<span<=.95, (span,camera.name)
    return min(left,1-right,low,1-high)


def follow():
    # Move an upper arm, confirm the weapon and hand follow exactly, restore.
    joint=rig.pose.bones['RightArm']
    saved=joint.rotation_quaternion.copy()
    glove=scene.objects['Navigator glove Right']
    tip=next(o for k in sets for o in bpy.data.collections[k].objects if not o.hide_render)
    def delta():
        return glove.matrix_world.inverted() @ tip.matrix_world
    ref=delta()
    before=glove.matrix_world.translation.copy()
    try:
        joint.rotation_quaternion=Quaternion(Vector((.3,.42,.83)).normalized(),.2) @ saved
        bpy.context.view_layer.update()
        aligned=delta()
        err=max(abs(ref[r][c]-aligned[r][c]) for r in range(4) for c in range(4))
        motion=(glove.matrix_world.translation-before).length
        assert motion>.008 and err<1e-4, (tip.name,motion,err)
    finally:
        joint.rotation_quaternion=saved
        bpy.context.view_layer.update()


for i,name in enumerate(['travel','sabre','pistol','bloom'],1):
    scene.frame_set(i)
    bpy.context.view_layer.update()
    assert scene.camera==cameras[i], (i,scene.camera,cameras[i])
    for j,group in enumerate(sets,2):
        objs=bpy.data.collections[group].objects
        assert len(objs)>0 and all(o.hide_render==(j!=i) and o.hide_viewport==(j!=i)
                                   for o in objs), (i,group)
    if i>1:
        follow()
    margin=bounds(scene.camera)
    assert margin>.034, (i,margin)
    print('Pose',name,'nearest edge %.2f%%'%(100*margin),flush=True)
    if output:
        scene.render.filepath=str(output/(name+'.png'))
        bpy.ops.render.render(write_still=True)
        assert Path(scene.render.filepath).stat().st_size>9000
print('PASS studio · armature, attachments, packed surfaces, four cameras',flush=True)
