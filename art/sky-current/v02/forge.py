"""Blender 5.2. Separate components, shared vertex colours. +Y points forward."""
import bpy,bmesh
from math import pi,cos,sin
from mathutils import Vector
from pathlib import Path
folder=Path(__file__).resolve().parent
out=folder.parents[2]/'assets/models/sky-current'
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
tau=pi*2
dark='18324b'; jade='128b91'; sea='40d4cd'; gold='f3b055'; cream='fff1bc'; coral='f05c39'; night='242446'
paint=bpy.data.materials.new('Pigment')
paint.use_nodes=True
n=paint.node_tree.nodes
v=n.new('ShaderNodeVertexColor');v.layer_name='Ink'
paint.node_tree.links.new(v.outputs[0],n.get('Principled BSDF').inputs['Base Color'])
parts={};verts=[];faces=[];cols=[]
def vertex(p,c):
    verts.append(tuple(p));cols.append(c);return len(verts)-1
def skin(rings,smooth=True):
    first=len(verts)
    for ps in rings:
        ids=[vertex(p,c) for p,c in ps]
        if ids[0]==first:
            faces.append((ids[::-1],False))
        else:
            for i in range(len(ids)):faces.append(([prev[i-1],prev[i],ids[i],ids[i-1]],smooth))
        prev=ids
    faces.append((prev,False))
def finish(name):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],[f for f,_ in faces]);mesh.update()
    for p,(_,s) in zip(mesh.polygons,faces):p.use_smooth=s
    layer=mesh.color_attributes.new(name='Ink',type='BYTE_COLOR',domain='POINT')
    for i,c in enumerate(cols):layer.data[i].color_srgb=tuple(x/255 for x in bytes.fromhex(c))+(1,)
    b=bmesh.new();b.from_mesh(mesh);bmesh.ops.recalc_face_normals(b,faces=list(b.faces));b.to_mesh(mesh);b.free()
    assert not mesh.validate() and all(p.area>1e-9 for p in mesh.polygons),name
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    obj.data.materials.append(paint);parts[name]=obj
    verts.clear();faces.clear();cols.clear()
def pole(a,b,r,w,c,d=None,N=8,smooth=False):
    a,b=Vector(a),Vector(b);z=(b-a).normalized();x=z.orthogonal().normalized();y=z.cross(x)
    skin([[(p+R*(x*cos(t*tau/N)+y*sin(t*tau/N)),C) for t in range(N)]for p,R,C in [(a,r,c),(b,w,d or c)]],smooth)
def ball(p,r,c,N=10):
    skin([[((p[0]+r[0]*cos(h)*cos(t*tau/N),p[1]+r[1]*cos(h)*sin(t*tau/N),p[2]+r[2]*sin(h)),c)for t in range(N)]for h in [-1.51,-.91,-.41,.21,.83,1.51]])
def hoop(p,r,w,c,N=28,flat=False):
    def at(t):return Vector(p)+Vector((cos(t)*r,sin(t)*r if flat else 0,0 if flat else sin(t)*r))
    for i in range(N):pole(at(i*tau/N),at((i+1)*tau/N),w,w,c,N=6)
def export(name):
    bpy.ops.object.select_all(action='DESELECT')
    for ob in parts.values():ob.select_set(True)
    bpy.context.view_layer.objects.active=next(iter(parts.values()))
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_vertex_color='ACTIVE',export_materials='NONE')
    for i,ob in enumerate(parts.values()):ob.location.x=5*i
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)
    print('BUILT',name,(out/(name+'.glb')).stat().st_size,{k:len(o.data.polygons) for k,o in parts.items()})
    for obj in list(parts.values()):bpy.data.objects.remove(obj,do_unlink=True)
    parts.clear()

# The six moving relics use their world-space impact point as the origin.
ice='8feefa';rose='fa9a98';amethyst='bc89ff';tide='256395'
def stack(layers,N=12):
    for (bottom,a,c),(top,b,d) in zip(layers,layers[1:]):
        pole((0,0,bottom),(0,0,top),a,b,c,d,N)
def ray(t,r,h):
    return (r*cos(t),r*sin(t),h)
stack([(-.63,.12,cream),(-.42,.69,gold),(-.31,.72,dark),(.12,.54,jade),(.22,.59,gold),(.33,.39,cream),(.59,.11,gold)])
for h,r in [(-.34,.7),(.19,.58)]:
    hoop((0,0,h),r,.048,gold,16,True)
hoop((0,0,.67),.185,.042,gold,16)
for i in range(8):
    t=i*tau/8
    pole(ray(t,.74,-.36),ray(t,.59,.19),.047,.026,gold)
finish('Drop_balance')
# Paired crescent edges with a violet tear in the negative space.
for i in range(16):
    a=i*pi/16;b=(i+1)*pi/16
    def moon(t): return (-.72*sin(t)+.22,0,.92*cos(t))
    pole(moon(a),moon(b),.025+.18*sin(a),.025+.18*sin(b),amethyst if i%4 else gold,N=5)
ball((.03,0,0),(.21,.19,.27),night)
ball((.05,-.16,0),(.089,.085,.173),amethyst)
for i in range(5):
    t=(i-2)*.47
    pole((-.51*cos(t),0,.64*sin(t)),(-.97*cos(t),0,1.13*sin(t)),.11,.013,night,gold,6)
finish('Drop_shadow')
# Reed green crystal cluster.
for i in range(5):
    t=tau*i/5
    pole((0,0,-.42),ray(t,.33,.26),.055,.115,jade,sea,5)
    pole(ray(t,.33,.26),ray(t,.42,.59),.115,.008,sea,cream,5)
stack([(-1,.01,cream),(-.18,.37,'3ca474'),(.24,.34,'50ffcf'),(.95,.012,cream)],6)
hoop((0,0,-.08),.37,.032,gold,12,True)
finish('Drop_sift')
# Breaking wave with a rolled foaming crest.
for i in range(10):
    t=tau*i/10
    x=(i-4.5)*.21
    z=.19+.57*(.5+.5*cos(t))
    pole((x,0,-.32),(x,.15,z),.171,.124,tide,ice,6)
    ball((x,.13,z),(.151,.153,.115),cream,6)
    pole((x,.13,z),(x,-.21,z+.064),.128,.09,ice,cream,6)
finish('Drop_water')
# Falling lantern and curling flames.
ball((0,0,0),(.48,.48,.55),coral,10)
for i in range(7):
    t=i*tau/7
    pole(ray(t,.27,-.36),ray(t+.3,.36,.42),.17,.19,'d5381b','ffab30',5)
    pole(ray(t+.3,.36,.42),ray(t+.6,.17,1.16-.45*(i%2)),.19,.01,'ffab30',cream,5)
hoop((0,0,-.11),.51,.04,gold,10,True)
finish('Drop_fire')
# Reversible hourglass. Amber sand above and below the throat.
for side in [-1,1]:
    pole((0,0,0),(0,0,side*.48),.065,.34,cream,amethyst,10)
    pole((0,0,side*.48),(0,0,side*.59),.43,.43,gold,cream,10)
    for j in range(3):
        t=tau*j/3
        pole(ray(t,.37,0),ray(t,.37,side*.5),.037,.047,dark,gold,6)
hoop((0,0,0),.74,.028,gold,24)
finish('Drop_strata')
export('omens')
