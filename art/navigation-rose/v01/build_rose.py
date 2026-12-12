"""Blender still of the brass wind rose carried on the Mumu skyship."""
import bpy
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector

root=Path(__file__).resolve().parents[3]
source=Path(__file__).resolve().parent
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
def material(name,color,metal,rough):
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
    return mat
brass=material('Antique brass',(.54,.295,.09),.72,.31)
edge=material('Polished brass edge',(.84,.53,.20),.76,.23)
ivory=material('Shell inlay',(.83,.72,.47),.13,.36)
jade=material('Enamel • tide',(.036,.16,.153),.23,.32)
ink=material('Blue black enamel',(.013,.047,.055),.18,.33)
steel=material('Tempered needle',(.19,.29,.29),.66,.29)
def disc(name,r,h,z,mat,xy=(0,0),n=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=(*xy,z))
    ob=bpy.context.object;ob.name=name;ob.data.materials.append(mat)
    return ob
def hoop(name,r,t,z,mat,xy=(0,0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=80,minor_segments=10,major_radius=r,minor_radius=t,location=(*xy,z))
    ob=bpy.context.object;ob.name=name;ob.data.materials.append(mat)
    for poly in ob.data.polygons:poly.use_smooth=True
    return ob
def polygon(name,verts,faces,mats,ids):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob)
    for mat in mats:mesh.materials.append(mat)
    for face,idx in zip(mesh.polygons,ids):face.material_index=idx
    return ob
hoop('Lanyard ring',.132,.037,-.064,brass,(0,1.006))
disc('Bezel back',.98,.085,-.054,brass)
disc('Dial face',.923,.026,.000,ink)
hoop('Rolled lip',.946,.030,.020,edge);hoop('Etched rim',.818,.010,.033,brass)
hoop('Inner ring',.565,.012,.039,brass)
hoop('Inlay border',.496,.006,.040,jade)
for i in range(48):
    a=2*pi*i/48; major=(i%4==0)
    r=.766 if major else .842; end=.882; width=.017 if major else .008
    q=Vector((sin(a),cos(a)));side=Vector((cos(a),-sin(a)))
    xy=[q*r-side*width*.45,q*r+side*width*.45,q*end+side*width,q*end-side*width]
    polygon('Dial graduation '+str(i+1),[(*p,.036) for p in xy],[(0,1,2,3)],[ivory if major else brass],[0])
for i in range(8):
    a=i*pi/4+.025; main=i%2==0; radial=Vector((sin(a),cos(a)));side=Vector((cos(a),-sin(a)))
    end=.755 if main else .48;width=.13 if main else .085
    xy=[radial*.10-side*width,radial*end,radial*.10+side*width,radial*.25]
    verts=[(*xy[0],.041),(*xy[1],.052),(*xy[2],.041),(*xy[3],.104)]
    polygon('Faceted wind rose '+str(i+1),verts,[(0,3,1),(3,2,1),(0,2,3)],[ivory,brass,jade],[0,1,2] if main else [1,2,2])
# A bifurcated needle resembles the updraft sign on the glider.
ang=-.34;axis=Vector((sin(ang),cos(ang)));perp=Vector((cos(ang),-sin(ang)))
coords=[(0,.81),(.063,.40),(.10,.11),(.055,-.24),(.092,-.51),(0,-.423),(-.092,-.51),(-.055,-.24),(-.10,.11),(-.063,.40)]
verts=[(*(axis*y+perp*x),.119) for x,y in coords]+[(0,0,.177)]
polygon('Swallowtail magnetic needle',verts,[(i,(i+1)%10,10) for i in range(10)],[edge,steel,ivory,jade],[2,0,0,1,3,3,1,3,3,2])
disc('Pivot collar',.099,.037,.168,edge,n=36);disc('Axle',.052,.038,.193,jade,n=32)
for x,y in [(.644,.644),(-.644,.644),(.644,-.644),(-.644,-.644)]:
    disc('Brass pin',.023,.022,.046,brass,(x,y),16)
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=96;scene.cycles.use_denoising=True
scene.render.film_transparent=True;scene.render.resolution_x=896;scene.render.resolution_y=896;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.view_settings.view_transform='AgX'
scene.world.use_nodes=True
world=scene.world.node_tree.nodes['Background'];world.inputs['Color'].default_value=(.75,.81,.8,1);world.inputs['Strength'].default_value=.47
def light(name,loc,energy,size,color):
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size;data.color=color
    ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
light('Warm key',(-2.7,-2.7,3.4),320,2.,(1,.91,.76));light('Cool window',(2.4,.8,3),230,2.8,(.70,.88,1));light('Thin rim',(-1.1,3,2.5),145,1.6,(1,.94,.84))
data=bpy.data.cameras.new('Instrument portrait');cam=bpy.data.objects.new(data.name,data);scene.collection.objects.link(cam);scene.camera=cam
data.type='ORTHO';data.ortho_scale=2.42;cam.location=(.18,-.77,4.3)
cam.rotation_euler=(Vector((0,.052,0))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath=str(root/'tmp/graphics-20261203/navigation-rose.png')
bpy.ops.wm.save_as_mainfile(filepath=str(source/'mumu-navigation-rose.blend'),compress=True)
bpy.ops.render.render(write_still=True)
print('NAVIGATION_ROSE',len(scene.objects))
