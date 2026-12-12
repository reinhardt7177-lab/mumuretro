"""Photograph the in-game mail case, notebook and compass for the first letter."""
from pathlib import Path
import bpy
import math
from mathutils import Vector,Matrix

ROOT=Path(__file__).resolve().parents[3]
HERE=Path(__file__).resolve().parent
TEMP=ROOT/'tmp/graphics-20261203'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
def imported(file):
    prior=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(file))
    return list(set(bpy.data.objects)-prior)
def bbox(objects):
    coords=[ob.matrix_world@Vector(p) for ob in objects if ob.type=='MESH' for p in ob.bound_box]
    return Vector(tuple(min(p[i] for p in coords) for i in range(3))),Vector(tuple(max(p[i] for p in coords) for i in range(3)))
def arrange(label,objects,target,width,angle):
    bpy.context.view_layer.update()
    lo,hi=bbox(objects);width0=max(hi.x-lo.x,hi.y-lo.y)
    centre=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))
    group=bpy.data.objects.new(label,None);scene.collection.objects.link(group)
    transform=Matrix.Translation(Vector(target))@Matrix.Rotation(math.radians(angle),4,'Z')@Matrix.Scale(width/width0,4)@Matrix.Translation(-centre)
    copied=[(ob,ob.matrix_world.copy()) for ob in objects if ob.type=='MESH']
    for ob,world in copied:
        ob.parent=group;ob.matrix_world=transform@world
    bpy.context.view_layer.update()
    return group,[ob for ob,_ in copied]
ship=imported(ROOT/'assets/models/starsail-v03.glb');case=bpy.data.objects['MailCase'];lid=bpy.data.objects['MailLid']
members=set(case.children_recursive)|set(lid.children_recursive)
group,chest=arrange('Parcel on the deck',members,(-.56,.40,0),1.56,-12)
for ob in ship:
    if ob not in chest: bpy.data.objects.remove(ob,do_unlink=True)
book_source=imported(ROOT/'assets/models/heritage/explorer-notebook.glb')
# The turnable sheet is modeled separately from the underlying writing spread.
for ob in book_source:
    if ob.name.startswith('Leaf'):ob.hide_render=True
# The runtime's open book faces its UI camera along glTF -Z. Lay the writing
# side face-up on the tabletop for the still, preserving the original model.
book_matrices=[(ob,ob.matrix_world.copy()) for ob in book_source if ob.type=='MESH']
for ob,matrix in book_matrices:
    ob.parent=None;ob.matrix_world=Matrix.Rotation(math.pi/2,4,'X')@matrix
bpy.context.view_layer.update()
group,book=arrange('Unwrapped expedition notebook',[o for o in book_source if not o.hide_render],(.40,-.22,0),1.56,12)
with bpy.data.libraries.load(str(ROOT/'art/navigation-rose/v01/mumu-navigation-rose.blend'),link=False) as (source,target):
    target.objects=list(source.objects)
compass=[ob for ob in target.objects if ob and ob.type=='MESH']
for ob in compass:scene.collection.objects.link(ob)
group,rose=arrange('Loose navigation instrument',compass,(-.84,-.58,.011),.50,26)
for obj in list(bpy.data.objects):
    if obj not in scene.objects.values() or (obj.type=='EMPTY' and not obj.children): bpy.data.objects.remove(obj,do_unlink=True)
bpy.ops.outliner.orphans_purge(do_recursive=True)
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=64;scene.cycles.use_denoising=True
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.view_settings.view_transform='AgX'
world=scene.world or bpy.data.worlds.new('Gallery light');scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs['Color'].default_value=(.84,.89,.95,1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=.44
def light(name,coords,energy,size,col):
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.size=size;data.color=col
    ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob);ob.location=coords;ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
light('Port window',(-2.8,-3.4,4.6),330,3.1,(1,.90,.74))
light('Sky over the rail',(2.1,.42,3.4),150,2.7,(.70,.85,1))
light('Leather edge',(-1.8,2.8,2.8),100,1.8,(1,.93,.77))
data=bpy.data.cameras.new('Letters from the skyship');cam=bpy.data.objects.new(data.name,data);scene.collection.objects.link(cam);scene.camera=cam;data.type='ORTHO'
def frame(objects,heading,lens_pad):
    bpy.context.view_layer.update()
    lo,hi=bbox(objects);cen=(lo+hi)/2;v=Vector(heading).normalized()
    cam.location=cen+v*8;cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
    bpy.context.view_layer.update()
    to_camera=cam.matrix_world.inverted()
    coords=[to_camera@ob.matrix_world@Vector(p) for ob in objects for p in ob.bound_box]
    left,right=min(p.x for p in coords),max(p.x for p in coords);bottom,top=min(p.y for p in coords),max(p.y for p in coords)
    cam.location+=cam.matrix_world.to_3x3()@Vector(((left+right)/2,(top+bottom)/2,0))
    aspect=scene.render.resolution_x/scene.render.resolution_y
    data.ortho_scale=max(right-left,(top-bottom)*aspect)*lens_pad
scene.render.resolution_x=920;scene.render.resolution_y=650;scene.render.resolution_percentage=100
frame(chest+book+rose,(2.0,-4.7,4.1),1.04)
scene.render.filepath=str(TEMP/'parcel-letter.png')
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'mumu-parcel-letter.blend'),compress=True)
bpy.ops.render.render(write_still=True)
for ob in chest+rose:ob.hide_render=True
scene.render.resolution_x=360;scene.render.resolution_y=360
frame(book,(.5,-2.2,3.8),1.025);scene.render.filepath=str(TEMP/'field-notebook.png')
bpy.ops.render.render(write_still=True)
print('PARCEL_STILL',len(chest),len(book),len(rose))
