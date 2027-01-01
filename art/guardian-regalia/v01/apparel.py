"""Fitted ceremonial dress for the existing six playable sculptures.
Run in Blender 5.2 after sculpt.py. Inputs are the v9 landmarks, scaled
profiles and the unretouched front design. All runtime sizes are in metres.
"""
import bpy,bmesh,json,sys,math,random
from math import sin,cos,pi,tau
from mathutils import Vector
from pathlib import Path
import numpy as np
sys.path.insert(0,sys.argv[sys.argv.index('--')+1])
import picture
A=Path(__file__).resolve().parent
OUT=A.parents[2]/'assets/models/guardian-regalia'
OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
# Keep uv rails inside the painted subject. The ink of the turnaround does
# not extend to the corners of swept feathers. Use only nearby pigment.
art=picture.read(A/'sheets/front.png')
mask=picture.subject(art,26)
for j in range(4):
    mask=mask&np.roll(mask,1,0)&np.roll(mask,-1,0)&np.roll(mask,1,1)&np.roll(mask,-1,1)
def swatch(p):
    x,y=map(round,p)
    if not mask[y,x]:
        a,b=max(0,x-40),max(0,y-40)
        v,u=np.where(mask[b:y+41,a:x+41])
        if len(v):
            j=np.argmin((u+a-x)**2+(v+b-y)**2)
            x,y=u[j]+a,v[j]+b
    return ((x+.5)/1536,1-(y+.5)/1024)
ids=['shadow','sift','balance','water','fire','strata']
colors=['51ddff','a7f647','61ffcf','a0f6ff','ff8a1d','e9baff']
base=['14284c','812117','0b4b43','163379','62132a','372768']
gold='ffbe51'; light='ffefa6';shade='a75b24'
def lin(c):return [((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4]]
def reset():
    global coords,faces,uv,vc,serial,pattern
    coords=[];faces=[];uv=[];pattern=[];vc=[];serial=0
def hull(v,c=gold,mode=1,pixels=None):
    # All optical pieces are convex and carry their own identifier. Their
    # actual facets are shared by the visible mesh and moon shadow.
    global serial
    serial+=1
    bm=bmesh.new()
    for x,y,z in v:bm.verts.new((x,-z,y))
    bm.verts.index_update()
    bmesh.ops.convex_hull(bm,input=list(bm.verts),use_existing_faces=False)
    bm.verts.index_update()
    for f in bm.faces:faces.append(tuple(len(coords)+w.index for w in f.verts))
    for w in bm.verts:
        coords.append(tuple(w.co))
        uv.append((serial,1-mode))
        pattern.append((0.,0.) if pixels is None else swatch(pixels[w.index]))
        vc.append((*lin(c),1))
    bm.free()
def rod(a,b,r,c=gold,m=1,end=None,n=6):
    d=(Vector(b)-Vector(a)).normalized();u=d.orthogonal().normalized();v=d.cross(u)
    hull([Vector(p)+w*(u*cos(tau*j/n)+v*sin(tau*j/n)) for p,w in [(a,r),(b,end or r)] for j in range(n)],c,m)
def gem(x,y,z,w,h,c,m=2):
    hull([(x-w,y,z),(x+w,y,z),(x,y-h,z),(x,y+h,z),(x,y,z+w*.81),(x,y,z-w*.78)],c,m)
def drop(x,y,z,s):
    rod((x,y,z),(x,y-s*.6,z),.032*s)
    gem(x,y-.53*s,z,.13*s,.17*s,light,1)
    gem(x,y-.94*s,z,.17*s,.42*s,glow)
def arc(x,y,z,r,a,b,w,c=gold,m=1,n=16):
    points=[(x+r*cos(a+(b-a)*j/n),y+r*sin(a+(b-a)*j/n),z) for j in range(n+1)]
    for p,q in zip(points,points[1:]):rod(p,q,w,c,m)
def bez(p,t):
    while len(p)>1:p=[(1-t)*Vector(a)+t*Vector(b) for a,b in zip(p,p[1:])]
    return p[0]
def leaf(curve,width,pigment,detail=8,wire=True,sheen=0):
    # A leaf is an articulated ridge with a domed cross section. Gold edging
    # follows the two rails. Each design swatch is sampled along its own axis.
    sections=[];swatches=[]
    for j in range(detail+1):
        t=j/detail
        p=bez(curve,t)
        m=bez(curve,t+.001)-bez(curve,t-.001)
        side=Vector((-m.y,m.x,0)).normalized()
        r=width*(.026+.974*max(0,sin(pi*t))**.72)*(1.13-.32*t)
        sections.append([p+side*r*u+Vector((0,0,r*h)) for u,h in [(-1,0),(-.58,.36),(0,.51),(.58,.36),(1,0),(0,-.49)]])
        if not isinstance(pigment,str):
            a,b,d=pigment
            along=Vector(b)-Vector(a)
            swatches.append([tuple(Vector(a)+along*t+Vector((-along.y,along.x)).normalized()*d*u*r/width) for u in [-1,-.58,0,.58,1,0]])
    for j in range(detail):
        if swatches:hull(sections[j]+sections[j+1],mode=4,pixels=swatches[j]+swatches[j+1])
        else:hull(sections[j]+sections[j+1],pigment,sheen)
        if wire:
            for edge in [0,4]:rod(sections[j][edge],sections[j+1][edge],width*.058,light if edge==0 else gold)
def weave(s,points,w,pigment,n=8,wire=True,sheen=0):
    leaf([(s*x,y,z) for x,y,z in points],w,pigment,n,wire,sheen)
def cap(x,y,z,r):
    gem(x,y,z,r,r*1.42,gold,1)
    gem(x,y,z+r*.56,r*.61,r*.93,glow)
def plumage():
    # Owl. Preserve the space between the ears and the crescent on the shield.
    for s in (-1,1):
        weave(s,[(.48,1.77,.44),(.91,2.06,.49),(1.04,1.57,.38),(1.41,1.63,.13)],.182,[(322,187),(466,226),22],7)
        weave(s,[(.74,1.63,.51),(1.19,1.52,.43),(1.38,1.18,.26)],.146,[(361,232),(453,267),16],5)
        weave(s,[(.77,1.54,.45),(1.18,1.27,.41),(1.12,.55,.23)],.164,[(395,250),(410,399),21],6)
        drop(s*1.337,1.237,.25,.39)
        cap(s*.78,1.817,.606,.096)
        weave(s,[(0,2.61,.58),(.35,2.76,.49),(.51,2.64,.51),(.611,2.82,.36)],.053,light,5,False,1)
        for j in range(4):
            t=j*1.34/3
            gem(s*.51*cos(t),1.19-.51*sin(t),.864,.027,.034,glow)
    arc(0,3.02,.115,.133,2.35,6.85,.032,light,1,14)
    cap(0,2.822,.41,.104)
    cap(0,.65,.813,.075)
def harvest():
    for s in (-1,1):
        for j,(p,q,d) in enumerate([((854,269),(913,158),21),((867,344),(994,283),24),((868,365),(967,394),11)]):
            h=2.41-j*.76;w=1.51+.23*j
            weave(s,[(.32,.56,-.26),(.81,.58,-.57),(w+.32,h+.22,-.57),(w,h,-.24)],.308-j*.052,[p,q,d],13,False)
        weave(s,[(.44,1.84,.36),(.96,2.03,.49),(1.03,1.39,.55),(1.42,1.69,.18)],.187,[(814,196),(925,224),22])
        weave(s,[(.64,1.5,.48),(.96,1.18,.66),(.79,.66,.68),(1.19,.45,.36)],.182,[(851,285),(923,392),19])
        for j in range(5):
            t=j*.107
            weave(s,[(t,2.69+.22*t,.5-t*.41),(t+.11,2.69,.56-t*.39),(t+.16,2.86-.07*j,.47-t*.33)],.047,gold,4,False,1)
        cap(s*.654,1.83,.53,.102)
        drop(s*.73,2.49,.19,.27)
    cap(0,2.718,.555,.089)
    drop(0,.71,.812,.202)
def judge():
    for s in (-1,1):
        weave(s,[(.26,4.76,-.05),(.78,5.44,-.16),(1.67,5.1,-.14),(1.83,5.96,-.26)],.151,[(1304,91),(1401,23),11])
        weave(s,[(.46,4.88,-.14),(1.18,4.97,-.18),(1.56,5.41,-.23)],.112,'1da38a')
        for j in reversed(range(3)):
            weave(s,[(.38,3.97,.09),(1.19,4.36,.18),(1.63,3.16-j*.43,.17),(2.32-j*.29,3.77-j*.6,-.02)],.243,[(1309,134+j*17),(1442-j*21,171+j*45),19])
        weave(s,[(.77,3.38,-.01),(1.22,2.25,.27),(1.13,.95,.24),(1.94,.55,.06)],.21,[(1339,237),(1400,394),16])
        cap(s*.82,4.014,.35,.119)
        drop(s*1.85,3.23,.16,.46)
def frost():
    for s in (-1,1):
        for j in range(5):
            x=2.03-j*.204;y=3.21-.34*j
            weave(s,[(.47,3.41,.10),(1.45,3.86,.07),(x,3.44,.11),(x,y,.22)],.144,[(321,605),(445-j*12,658+j*37),11])
            drop(x*s,y+.03,.22,.42+j*.038)
        weave(s,[(.41,3.58,.25),(.94,3.35,.31),(1.34,3.68,.18)],.17,[(316,615),(396,585),19])
        for j in range(3):
            gem(s*(.22+j*.16),4.33-j*.118,.026,.086,.26-j*.033,glow)
        # Butterfly crest
        weave(s,[(0,4.26,.29),(.15,4.61,.28),(.39,4.57,.19)],.098,[(282,493),(308,465),8])
        weave(s,[(0,4.26,.29),(.23,4.11,.29),(.27,4.235,.23)],.091,[(284,494),(303,507),8])
        drop(s*.513,4.2,.12,.246)
    gem(0,4.54,.225,.058,.17,glow)
def forge():
    for s in (-1,1):
        weave(s,[(.218,4.045,.075),(.98,4.21,.066),(.25,4.51,0),(.328,4.84,-.07)],.129,[(902,568),(939,544),9])
        weave(s,[(.122,4.06,.265),(.56,4.07,.28),(.594,4.31,.161)],.061,'ff5922',7,False,2)
        for j in range(3):
            weave(s,[(.49,3.58-j*.18,.16),(.95,4.11-j*.57,.31),(1.49,3.32-j*.15,.12),(1.73+j*.142,3.65-j*.493,.011)],.211,[(863,570+j*25),(932,555+j*52),11])
        weave(s,[(.5,3.39,-.23),(1.58,2.65,-.4),(1.58,.77,-.32),(1.9,.34,-.47)],.382,[(897,720),(924,824),16])
        cap(.72*s,3.43,.438,.138)
        for j in range(3):
            weave(s,[(.18+j*.125,2.43,.485),(.18+j*.175,1.41,.65),(.34+j*.19,.495,.67)],.098,
                [(780+j*15,711),(799+j*12,829),8],7)
        weave(s,[(.45,3.51,.38),(.79,3.61,.48),(1.01,3.37,.36)],.104,[(832,579),(891,587),10])
    cap(0,4.109,.288,.106)
    cap(0,2.328,.545,.186)
def epoch():
    for s in (-1,1):
        weave(s,[(1.24,8.95,-.21),(3.43,9.6,-.28),(3.37,11.76,-.49),(1.84,12.98,-.36)],.561,[(1355,612),(1360,515),14],15)
        for j in range(3):
            weave(s,[(1.43,8.75,.41),(3.41,9.61-j*.37,1.23),(5.23,7.08-j*.71,1.03),(4.98-j*.73,5.36-j*.66,.526)],.563,[(1362,639),(1454-j*38,786),25],12)
        cap(s*2.645,8.57,1.231,.297)
        drop(s*4.32,6.7,.77,.94)
        for j in range(2):
            weave(s,[(.61+.56*j,7.65,1.27),(1.28+j*.59,5.61,1.56),(1.16+.65*j,.74,2.97)],.312,
                [(1316+j*32,744),(1351+j*32,943),17],12)
    for j in [0,1]:
        y=13.29+j*1.559
        rod((0,y-.071,.06),(0,y+.071,.06),.723,gold,n=24)
        rod((0,y,.06),(0,14.07,.06),.646,'bb8eff',2,.045,16)
    for s in (-1,1):rod((s*.669,13.29,.06),(s*.669,14.85,.06),.047,light)
def make(name):
    m=bpy.data.meshes.new(name);m.from_pydata(coords,[],faces);m.update()
    c=m.color_attributes.new(name='Inlay',type='FLOAT_COLOR',domain='POINT')
    for a,v in zip(c.data,vc):a.color=v
    u=m.uv_layers.new(name='Optics');v=m.uv_layers.new(name='Pattern')
    for l in m.loops:
        u.data[l.index].uv=uv[l.vertex_index]
        v.data[l.index].uv=pattern[l.vertex_index]
    o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);o.data.materials.append(paint)
    print(name,'facets',len(faces),'volumes',serial)
    return o
def export(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(o.name+'.glb')),use_selection=True,export_format='GLB',
          export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_cameras=False,export_lights=False)
paint=bpy.data.materials.new('Cast gold and lapis')
paint.use_nodes=True
nodes=paint.node_tree.nodes
v=nodes.new('ShaderNodeVertexColor');v.layer_name='Inlay'
paint.node_tree.links.new(v.outputs['Color'],nodes['Principled BSDF'].inputs['Base Color'])
# Sample hand-fitted points to match the depth and wing sweep on the older statues.
for i,func in enumerate([plumage,harvest,judge,frost,forge,epoch]):
    name=ids[i];glow=colors[i];reset()
    path=A/name
    model=json.loads((path/'model.json').read_text())
    front=json.loads((path/'marks.json').read_text())['views']['front']
    ref=model['points']
    target=['mantle','tails','wings','veil','armour','mantle'][i]
    span=ref[target+'_r'][0]-ref[target+'_l'][0]
    relief=ref[target+'_r'][1]-ref[target+'_l'][1]
    func()
    # Width and depth of the ceremonial mantle relative to each court.
    fx=.88+.12*span/[1.96,2.29,1.57,.55,1.09,.87][i]
    fz=.9+.1*relief/[.97,.97,.51,.38,.61,.57][i]
    coords=[(x*fx,y*fz,z) for x,y,z in coords]
    o=make('dress-'+name)
    export(o)
    o.location.x=[0,5,11,18,24,35][i]
# A single shared glaze atlas for the six layered garments.
image=bpy.data.images.load(str(A/'sheets/front.png'))
scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=96
scene.view_settings.view_transform='Standard'
image.save_render(str(OUT/'glaze.jpg'),scene=scene)
image.pack()
mat=paint.node_tree
tex=nodes.new('ShaderNodeTexImage');tex.image=image
uvmap=nodes.new('ShaderNodeUVMap');uvmap.uv_map='Pattern'
mat.links.new(uvmap.outputs[0],tex.inputs[0])
mask=nodes.new('ShaderNodeMath');mask.operation='GREATER_THAN';mask.inputs[1].default_value=.001
mat.links.new(uvmap.outputs[0],mask.inputs[0])
blend=nodes.new('ShaderNodeMixRGB');mat.links.new(mask.outputs[0],blend.inputs[0])
mat.links.new(v.outputs[0],blend.inputs[1]);mat.links.new(tex.outputs[0],blend.inputs[2])
mat.links.new(blend.outputs[0],nodes['Principled BSDF'].inputs['Base Color'])
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_location=(17,0,4)
            area.spaces.active.region_3d.view_distance=33
bpy.ops.wm.save_as_mainfile(filepath=str(A/'regalia.blend'),compress=True)
