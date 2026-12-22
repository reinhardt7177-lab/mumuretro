"""Blender 5.2 --background --factory-startup --python art/windridge/v01/build.py"""
import bpy
from pathlib import Path
from math import cos, sin, tau, pi
from mathutils import Vector
from random import Random

HERE = Path(__file__).resolve().parent
DEST = HERE.parents[2] / 'assets/models/adventure/windridge-botanics-v01.glb'
rng = Random(5291)
rand = rng.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
mat = bpy.data.materials.new('Wild silk • painted facets')
mat.use_nodes = True
mat.use_backface_culling = False
paint = mat.node_tree.nodes.new('ShaderNodeVertexColor')
paint.layer_name = 'COLOR_0'
bsdf = mat.node_tree.nodes.get('Principled BSDF')
mat.node_tree.links.new(paint.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = .82
verts, faces, colors = [], [], []
vec = Vector
up = vec((0,0,1))
def ray(a, r=1): return vec((r*cos(a), r*sin(a), 0))
def color(c): return tuple(int(c[i:i+2],16)/255 for i in (0,2,4)) + (1.,)

def tri(a,b,c,tints):
    i = len(verts)
    verts.extend((a,b,c))
    faces.append((i,i+1,i+2))
    colors.extend(map(color, (tints,)*3 if isinstance(tints,str) else tints))

def quad(a,b,c,d,col):
    col = [col]*4 if isinstance(col,str) else col
    tri(a,b,c,col[:3])
    tri(a,c,d,(col[0],col[2],col[3]))

def piece(name, x):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    attr = mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
    for datum,tint in zip(attr.data,colors): datum.color_srgb = tint
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    ob.location.x = x
    mesh.materials.append(mat)
    print('SPECIMEN',name,len(faces))
    verts.clear();faces.clear();colors.clear()

def stalk(base, tip, w, bottom, top):
    for k in (0,1):
        side=ray(k*pi/2,w)
        quad(base-side,base+side,tip+side*.5,tip-side*.5,(bottom,bottom,top,top))

def blades(n,h):
    for i in range(n):
        a = rand(0,tau)
        base=ray(a, rand(0,.27))-up*.092
        v=ray(a+pi/2,rand(.016,.042))
        turn=ray(a,rand(.09,.28))
        mid=base+turn*.35+up*rand(.14,.23)*h
        end=base+turn*1.36+up*rand(.24,.55)*h+ray(.29,.12)
        tint=rng.choice(['93ad4e','7a9c54','9aaf44','78a25c'])
        quad(base-v*.5,base+v*.5,mid+v,mid-v,('314f42','354d2b',tint,tint))
        tri(mid-v,mid+v,end,(tint,tint,rng.choice(['d9db78','e3c767','acc669'])))

def bloom(p, scale, tint, tip, n):
    axis=vec((rand(-.48,.48),rand(-.48,.48),1)).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    def circle(a):return (u*cos(a)+v*sin(a))*scale
    for i in range(n):
        a=tau*i/n
        outer=p+circle(a)+axis*rand(.14,.38)*scale
        side=circle(a+pi/2)*.27
        quad(p,outer-side-circle(a)*.19,outer,outer+side-circle(a)*.19,('ffb42e',tint,tip,tint))
        tri(p+circle(a)*.33+axis*.15*scale,p+circle(a+tau/n)*.33+axis*.15*scale,p+axis*.39*scale,'ffcb53')

blades(26,1)
for n in range(7):
    a = n*2.4
    base=ray(a,rand(.04,.27))-up*.072
    tip=base+up*rand(.35,.67)+ray(a,.085)+ray(.26,.09)
    stalk(base,tip,.009,'345a30','9ab34a')
    p=base.lerp(tip,.65); axis=ray(a+1.3,.11); side=ray(a-.28,.034)
    quad(p,p+axis*.5+side,p+axis+up*.045,p+axis*.5-side,'90b155')
    bloom(tip, rand(.063,.104),*rng.choice([('fff3c0','fffde6'),('ff8140','ffcf60'),('f49e33','fff09a')]),7)
piece('SunDaisy', -3)

blades(24,1.18)
for n in range(5):
    base=ray(n*2.4,.2)-up*.076
    tip=base+up*rand(.56,.86)+ray(.18,.17)+ray(n*2.4,.08)
    stalk(base,tip,.011,'325140','cdd376')
    for i in range(10):
        p=base.lerp(tip,.57+i*.045)
        a=i*2.4
        dz=up*(.072-.002*i)
        side=ray(a+pi/2,.043-.0018*i)
        end=p+ray(a,.078-i*.003)+dz
        col=['3555b7','5356cc','7266df','9196ff','b4c5ff'][i//2]
        quad(p,end-dz*.49-side,end,end-dz*.49+side,('42377f',col,'f7e2fb',col))
piece('SkyLupin',-1.6)

blades(34,1.3)
for n in range(8):
    a=n*2.4
    base=ray(a,.24)-up*.08
    tip=base+up*rand(.55,.94)+ray(.38,.24)+ray(a,.12)
    stalk(base,tip,.007,'5a7038','f2cc7d')
    step = vec((.024,.011,.043))
    for i in range(6):
        p=tip+step*i
        wing=ray(i*2.4,.038)
        col='ffefb2' if i>=3 else 'e7b558'
        tri(p-wing,p+wing,p+step*2.4+wing,('c68c47',col,'fffae5'))
piece('SilkOat',0)

# A tilted, lichen-capped outcrop with a skirt buried in the hillside.
rings=[]
for z,r in [(-.53,.57),(.07,.64),(.24,.53),(.32,.32)]:
    ring=[]
    for i in range(9):
        a=tau*i/9
        v=ray(a,rand(.82,1.12)*r);v.y*=.76
        v.z=z+.16*v.x+rand(-.046,.046)
        ring.append(v)
    rings.append(ring)
for i in range(9):
    j=(i+1)%9
    for k in range(3):
        col=rng.choice([['425752','39493d'],['727865','69695d','88927d'],['849051','99a557','637a4a']][k])
        quad(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i],col)
    tri(rings[-1][i],rings[-1][j],up*.35,'aab766')
piece('MossShelf',1.5)

# Each barb is a pair of folded facets. The quill bends toward the tip.
def spine(t):return vec((.24*t*t-.08, -.06*sin(pi*t), t*1.45-.7))
for i in range(15):
    t=i/15
    p,q=spine(t),spine(t+1/15)
    edge=vec((.018*(1-t*.6),0,0))
    quad(p-edge,p+edge,q+edge,q-edge,('ffb02d','fffbda','fffacf','fff3aa'))
    if i<2:continue
    for sign in [-1,1]:
        t=(i-2)/13
        width=(.085+.175*sin(t*pi))*(1-t**4)*(1 if sign<0 else .8)
        lift=.28*(1-t**3)
        v=vec((sign*width,.055,lift))
        base=p+edge*sign*.48
        end=base+v
        rim=q+v*rand(.79,.96)
        if i in (5,10):rim-=v*.24
        low,mid,bright=('e16d11','ffbe21','fff589') if sign==1 else ('f69914','ffdf42','fff8c1')
        if i in (2,3,11):low,mid,bright='0d8883','19c1bb','aafff1'
        quad(base,base+v*.68,rim-v*.26,q,(low,mid,bright,mid))
        quad(base+v*.68,end,rim,rim-v*.26,(mid,bright,bright,mid))
piece('SunQuill',3)
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'windridge-botanics.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(DEST),export_format='GLB',export_yup=True,
    export_materials='EXPORT',export_all_vertex_colors=True,export_animations=False,
    export_cameras=False,export_lights=False,export_extras=False)
