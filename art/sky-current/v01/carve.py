"""Blender 5.2. Separate components, shared vertex colours. +Y points forward."""
import bpy,bmesh,math,random,sys,json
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
def fin(rows):
    skin([[((x+w*cos(i*tau/8),y,z+h*sin(i*tau/8)),c)for i in range(8)] for x,y,z,w,h,c in rows])
def line(points,width,c):
    for a,b in zip(points,points[1:]):pole(a,b,width,width*.89,c,N=5)
# Silk carp. Separate colour fields follow the belly, saddle and dorsal fin.
profile=[(-1,.02,.02,.06),(-.76,.10,.12,.06),(-.5,.16,.20,.05),(-.1,.235,.293,.02),(.18,.248,.30,0),(.46,.22,.24,-.025),(.65,.16,.146,-.03),(.73,.05,.054,-.06)]
skin([[((w*cos(i*tau/16),y,z+h*sin(i*tau/16)),(cream if i>=9 else [jade,gold,sea,coral,coral,cream,gold,jade][j] if i in (0,8) else [jade,jade,sea,'ef582a','eb401c',coral,cream,cream][j])) for i in range(16)] for j,(y,w,h,z) in enumerate(profile)])
fin([(0,.47,.16,.03,.03,gold),(0,.17,.29,.045,.10,coral),(0,-.34,.31,.039,.16,gold),(0,-.68,.24,.01,.01,cream)])
for s in [-1,1]:
    for x,y,z,r,c in [(.197,.492,.035,.075,gold),(.227,.505,.04,.057,dark),(.267,.526,.067,.018,cream)]:
        ball((s*x,y,z),(r*.71,r,r),c)
    for j in range(4):
        y=.12-j*.147
        ball((s*(.249-.017*j),y,.027+sin(j*1.8)*.043),(.018,.049,.043),cream if j%2==0 else gold,7)
    line([(s*.083,.7,-.074),(s*.253,.79,-.17),(s*.42,.49,-.19),(s*.5,.18,-.067)],.012,gold)
    fin([(s*.19,.31,-.04,.035,.016,gold),(s*.38,.03,.03,.23,.055,jade),(s*.56,-.27,.105,.29,.034,sea),(s*.82,-.59,.27,.14,.021,gold),(s*.98,-.79,.43,.01,.009,cream)])
    line([(s*.21,.29,-.036),(s*.54,-.12,.115),(s*.82,-.57,.295),(s*.98,-.78,.43)],.012,cream)
    fin([(0,-.69,.064,.082,.04,gold),(s*.077,-.94,.06+s*.12,.112,.14,coral),(s*.16,-1.24,.12+s*.26,.10,.18,gold),(s*.23,-1.57,.19+s*.49,.005,.015,cream)])
finish('SilkCarp')
# A weathered miniature bell gate on a mossy ledge.
for z,w,d,c in [(-.38,.81,.61,dark),(.06,.68,.64,'547577'),(.17,.61,.58,'94a559'),(.26,.46,.41,dark),(.34,.43,.39,gold)]:
    pole((0,0,z),(0,0,z+.11 if z>0 else .07),w,d,c,N=9)
for s in [-1,1]:
    pole((s*.36,0,.3),(s*.36,0,1.53),.09,.055,dark,jade)
    for z in [.42,1.24,1.43]:pole((s*.36,0,z),(s*.36,0,z+.055),.103,.092,gold)
    pole((0,0,1.4),(s*.65,0,1.56),.095,.046,dark,gold)
    pole((0,0,1.8),(s*.66,0,1.56),.135,.055,jade,sea)
    ball((s*.64,0,1.63),(.065,.065,.113),gold)
pole((0,0,1.4),(0,0,1.21),.025,.025,gold)
pole((0,0,1.24),(0,0,.92),.09,.206,cream,gold,N=12)
pole((0,0,.95),(0,0,.88),.215,.24,gold,N=12)
pole((0,0,.95),(0,0,.58),.015,.015,dark)
ball((0,0,.74),(.058,.058,.06),coral)
ball((0,0,.54),(.052,.045,.116),jade)
finish('WindBell')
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
export('wind')
# Each side of the six arenas has its own silhouette. +Z is height.
for i,key in enumerate(['balance','shadow','sift','water','fire','strata']):
    rng=random.Random(38+i)
    a,b,c=[('302c54','84613c','f9bf60'),('150f32','463474','c59cff'),('15344c','1f908d','78ffcb'),('112c57','1078a4','96fafa'),('21162c','832b27','ff761e'),('272044','55447a','efae56')][i]
    def stack(x,y,h,r,n=6):
        pole((x,y,-7),(x,y,h),r*.68,r,a,b,n)
        pole((x,y,h),(x,y,h+.075),r*1.01,r,c,N=n)
        pole((x,y,h+.075),(x,y,h+.23),r,r*.88,b,a,n)
    if i==0:
        for j in range(5):
            h=j*.78-1.7;x=(j-2)*1.12
            stack(x,-.45,h,.81,8)
            pole((x,0,h),(x,0,h+3),.37,.23,b,gold,10)
            for k in [0,.3,2.8,3]:pole((x,0,h+k),(x,0,h+k+.14),.43,.4,c,N=10)
            ball((x,0,h+3.54),(.32,.32,.41),c,8)
    if i==1:
        for j in range(8):
            x,y,h=rng.uniform(-2,2),rng.uniform(-.7,.7),rng.uniform(-1.8,-.2)
            stack(x,y,h,.83)
            for k in range(3):
                pole((x,y,h+k*.68),(x,y,h+2.35+k*.84),.93-k*.21,.02,a,b,7)
        hoop((0,0,3),1.61,.066,c)
        for j in range(14):
            t=.35+5.6*j/13
            pole((1.76*cos(t),0,3+1.76*sin(t)),(2.2*cos(t),0,3+2.2*sin(t)),.10,.008,c)
    if i==2:
        for j in range(13):
            x,y=rng.uniform(-2.1,2.1),rng.uniform(-1,1)
            top=(x*1.5,y,rng.uniform(.25,5.15));w=rng.uniform(.34,.75)
            pole((x,y,-5),top,w*.56,w,a,b,5)
            pole(top,(x*1.64,y,top[2]+w*1.83),w,.009,b,c,5)
            line([(x,y,-3),(x*1.5,y-w,top[2]),(x*1.64,y,top[2]+w*1.83)],.021,c)
    if i==3:
        for j in range(5):
            x=j-2;h=1.3+1.2*cos(x*1.43)
            stack(x,.2,h,.72,7)
            for k in range(4):
                u=x+(k-1.5)*.22
                pole((u,-.46,h+.19),(u,-.65,-6),.13,.072,c if k==1 else b,a,7)
            for k in range(6):
                t=tau*k/6
                pole((x,0,h+.18),(x+.46*cos(t),.46*sin(t),h+.67),.145,.03,b,c)
    if i==4:
        for j in range(17):
            x,y=rng.uniform(-2.4,2.4),rng.uniform(-1.3,1.3)
            h=4.7-1.45*abs(x)-rng.uniform(.2,2.3);stack(x,y,h,.54)
            for k in range(2):
                pole((x,y,h+.2),(x+.21*k,y,h+rng.uniform(.4,1.8)),.17,.01,c,b,5)
    if i==5:
        stack(0,0,-.45,1.76,10)
        for s in [-1,1]:
            pole((s*1.28,0,-.6),(s*1.28,0,4.55),.29,.17,b,c)
            pole((s*1.28,0,4.5),(s*1.28,0,5.85),.32,.02,c,b)
        hoop((0,0,2.4),1.73,.115,b);hoop((0,0,2.4),1.34,.035,c)
        for j in range(24):
            t=tau*j/24
            pole((1.37*cos(t),0,2.4+1.37*sin(t)),(1.72*cos(t),0,2.4+1.72*sin(t)),.056 if j%3 else .128,.063,c,N=6)
        for s in [-.45,1.74]:pole((0,0,2.4),(1.2*sin(s),0,2.4+1.2*cos(s)),.14,.025,c)
    finish('Court_'+key)
export('courts')
