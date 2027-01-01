"""Mumu Planet / Fog Harbor. Blender 5.2, metres. Each swatch is painted in sRGB.
The origin is the ground (or waterline). Z becomes Y on glTF export.
Run blender -b --factory-startup --python-exit-code 1 -P art/fog-harbor/lamps.py
then node tools/pack-fog-lamps.mjs. No add-ons or external textures.
"""
from pathlib import Path
from math import sin,cos,pi,tau
import bpy,bmesh
from mathutils import Vector as V
from functools import lru_cache
folder=Path(__file__).resolve().parent
stage=folder.parents[1]/'tmp'/'fog-foundry'
stage.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
ink='182334';metal='452c26';ochre='955326';gold='eead4b';pale='f9da89'
deep='102638';sea='145466';green='218489';edge='53b8af'
red='c33522';silk='f05734';wood='803f25';dark='30313c'
# The game's lamp shader only lights paint with a fully saturated red channel.
amber='ff7621';paper='ffe89b';heart='fff8c7'
mat=bpy.data.materials.new('Enamel, granite and silk')
mat.use_nodes=True
nodes=mat.node_tree.nodes
paint=nodes.new('ShaderNodeVertexColor');paint.layer_name='Pigment'
mat.node_tree.links.new(paint.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
@lru_cache(None)
def tint(c):
    return tuple(q/255 for q in bytes.fromhex(c))+(1,)
verts=[];faces=[];cols=[];parts=[]
def polar(a,r,z):
    return V((r*cos(a),r*sin(a),z))
def skin(rows,soft=False):
    prev=None
    for row in rows:
        ids=[]
        for point,c in row:
            ids.append(len(verts));verts.append(tuple(point));cols.append(c)
        if prev is None:faces.append((ids[::-1],False))
        else:
            for i in range(len(ids)):faces.append(([prev[i-1],prev[i],ids[i],ids[i-1]],soft))
        prev=ids
    faces.append((prev,False))
def stack(profile,n=12,angle=0,flute=0,soft=False):
    skin([[(polar(angle+tau*i/n,r,z+flute*(i%2)),c) for i in range(n)] for z,r,c in profile],soft)
def rod(a,b,r,w,c,d=None,n=5):
    a,b=V(a),V(b);k=(b-a).normalized();u=k.orthogonal().normalized();v=k.cross(u)
    skin([[(p+R*(cos(i*tau/n)*u+sin(i*tau/n)*v),C) for i in range(n)] for p,R,C in [(a,r,c),(b,w,d or c)]],True)
def finish(name):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],[p for p,s in faces]);mesh.update()
    for p,(_,s) in zip(mesh.polygons,faces):p.use_smooth=s
    layer=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    for i,c in enumerate(cols):layer.data[i].color_srgb=tint(c)
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    assert not mesh.validate() and all(p.area>1e-10 for p in mesh.polygons),name
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat);parts.append(ob)
    print(name,'triangles',sum(len(p.vertices)-2 for p in mesh.polygons))
    verts.clear();faces.clear();cols.clear()

def foot(far):
    # Wide foot below grade on the downhill side. Carved rings catch the sun.
    if far:
        stack([(-.4,.215,dark),(.14,.218,'777672'),(.19,.114,'4c5661'),(.373,.134,'55566a'),(.42,.214,ochre)],8)
        return
    stack([(-.405,.214,dark),(.047,.233,'656370'),(.109,.227,'79757a'),(.139,.2,'b6ac92'),
           (.151,.174,'66595b'),(.174,.17,ink),(.191,.183,'98938a'),(.216,.145,'a4a191'),
           (.238,.133,'434352'),(.34,.126,'595865'),(.378,.148,'929184'),(.39,.18,'544a46')],8,pi/8)
    stack([(.246,.137,ochre),(.254,.137,gold),(.267,.133,metal)],8,pi/8)
    for i in range(4):
        a=i*pi/2
        rod(polar(a,.126,.282),polar(a,.125,.356),.034,.007,sea,edge,4)
        rod(polar(a,.119,.315),polar(a,.147,.315),.017,.009,ochre,gold,5)
def floatwood(far):
    stack([(-.116,.249,deep),(.044,.326,wood),(.104,.388,ochre),(.141,.38,deep),(.155,.389,gold),(.182,.333,metal)],10)
    if far:return
    for i in range(10):
        a=(i+.5)*tau/10
        rod(polar(a,.339,.074),polar(a,.361,.123),.019,.015,ochre,pale,5)
        # Small lacquered petal floats like an opening water lily.
        side=polar(a+pi/2,1,0)
        skin([[(polar(a,r,z)+side*(w*cos(k*pi/2))+V((0,0,.017*sin(k*pi/2))),c) for k in range(4)]
         for r,z,w,c in [(.19,.188,.036,deep),(.326,.19,.085,sea),(.424,.271,.006,edge)]])
def shade(z,far):
    def lat(rows,n=12,**kw):stack([(z+h,r,c)for h,r,c in rows],n,**kw)
    if far:
        lat([(0,.137,ink),(.051,.239,ochre),(.072,.19,gold)],6)
        lat([(.07,.177,amber),(.208,.183,heart),(.383,.17,paper)],6)
        lat([(.38,.18,deep),(.405,.322,gold),(.431,.326,sea),(.552,.097,green),(.634,.033,gold)],6)
        return
    lat([(-.023,.141,metal),(.012,.18,ochre),(.029,.242,gold),(.048,.249,pale),
         (.056,.242,ochre),(.068,.206,metal),(.083,.204,ink)],12)
    lat([(.08,.174,amber),(.133,.18,paper),(.233,.185,heart),(.326,.181,paper),(.389,.174,amber)],6)
    lat([(.375,.198,metal),(.39,.236,ochre),(.403,.247,gold),(.417,.22,deep)],12)
    for i in range(6):
        a=i*tau/6
        rod(polar(a,.189,z+.068),polar(a,.189,z+.393),.021,.017,metal,ochre,6)
        rod(polar(a,.19,z+.067),polar(a,.19,z+.114),.029,.025,ochre,pale)
        rod(polar(a,.188,z+.345),polar(a,.19,z+.388),.025,.028,gold,metal)
        b=a+pi/6
        def pane(u,h):return polar(b,.168,z+h)+polar(b+pi/2,u,0)
        for side in [-1,1]:
            # A six-sided pierced lattice with a bronze teardrop at its centre.
            rod(pane(side*.078,.13),pane(side*.032,.08),.008,.008,metal,ochre,4)
            rod(pane(side*.078,.296),pane(side*.011,.37),.008,.008,metal,ochre,4)
        rod(pane(0,.37),pane(0,.303),.006,.006,metal,ochre,4)
        for h in [.195,.313]:
            rod(pane(0,h),pane(0,.255),.0035,.034,ochre,metal,4)
        rod(pane(0,.255),polar(b,.205,z+.255),.022,.012,jade,edge,5)
    # Raised seams run to the swept eaves, with a gilded lip underneath.
    def tiles(rows):
        skin([[(polar(i*tau/24,r*(1+.075*cos(i*pi/2)),z+h+lift*(.5+.5*cos(i*pi/2))**2),
          c if i%4!=0 else ridge) for i in range(24)] for h,r,lift,c,ridge in rows])
    tiles([(.393,.213,0,ink,ink),(.397,.321,.052,metal,ochre),(.414,.33,.057,gold,pale),
       (.424,.334,.057,pale,gold),(.431,.336,.057,deep,sea),(.449,.306,.047,sea,edge),
       (.465,.231,.024,'176674',edge),(.513,.155,.009,green,edge),(.57,.101,.002,sea,green)])
    for i in range(6):
        a=i*pi/3
        rod(polar(a,.328,z+.493),polar(a,.36,z+.538),.016,.007,ochre,pale)
        if i%2==0:
            rod(polar(a,.32,z+.46),polar(a,.32,z+.388),.005,.006,gold,ochre,4)
            rod(polar(a,.32,z+.39),polar(a,.32,z+.34),.012,.032,pale,gold,6)
            rod(polar(a,.32,z+.34),polar(a,.32,z+.314),.011,.006,ochre,red,4)
    lat([(.558,.104,metal),(.582,.092,gold),(.589,.065,pale),(.612,.043,ochre),
         (.625,.058,sea),(.68,.023,edge),(.703,.009,pale)],10)
    # Short red knot, two uneven silk ends and a waxed cream mail slip.
    a=-pi/3
    def cord(x,r,h):return polar(a,r,z+h)+polar(a+pi/2,x,0)
    rod(cord(0,.194,.106),cord(0,.247,.065),.026,.034,red,silk)
    for s in [-1,1]:
        rod(cord(0,.246,.066),cord(s*.049,.263,.088),.012,.024,red,silk)
        rod(cord(s*.016,.26,.064),cord(s*.036,.277,-.068+s*.041),.008,.015,red,silk,4)
    skin([[(cord(.052+dx,r+dr,h),c)for dx,dr in [(-.028,-.003),(.028,-.003),(.028,.003),(-.028,.003)]]
          for h,r,c in [(-.085,.289,gold),(-.064,.292,pale),(.037,.268,'f9ebbd')]])
    rod(cord(.052,.281,-.019),cord(.052,.29,-.019),.017,.013,red,silk,4)
jade='129c94'
if __name__=='__main__':
    for far in [False,True]:
        foot(far);shade(.4,far);finish('ReedLantern'+('Far' if far else ''))
        floatwood(far);shade(.166,far);finish('PaperFerry'+('Far' if far else ''))
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.export_scene.gltf(filepath=str(stage/'reed.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_vertex_color='ACTIVE',export_materials='NONE')
    for i,ob in enumerate(parts):ob.location.x=1.16*(i-1.5)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'reed.blend'),compress=True)
