"""First light, canopies shared between the coast, star meadow and ice town.
blender -b --factory-startup -t 3 --python-exit-code 1 -P tools/build-grove.py
"""
import bpy, pathlib, sys
from math import sin, cos, pi, tau
from mathutils import Vector as V

root = pathlib.Path(__file__).resolve().parent.parent
artist = root/'art'/'wind-post'
sys.path.insert(0, str(artist))
sys.dont_write_bytecode = True
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
from pigment import Form, ORIGIN, UP, unit


def finish(f,name):
    f.v=[(x,y,max(0,z)) for (x,y,z) in f.v]
    ob=f.finish(name)
    # The vertex colours carry the big plane changes. Soft normals prevent
    # a cut along the triangulation of the rolling top surfaces.
    for p in ob.data.polygons:
        p.use_smooth=True
    return ob

def oak(detail):
    f=Form()
    bark=['513532','724234']
    # The leading stem and exposed roots bend away from the water.
    a=V((-.012,.008,.22))
    b=V((.013,-.025,.38))
    c=V((-.034,-.029,.55))
    f.shaft(ORIGIN,a,.053,.036,bark,8 if detail else 5,False)
    f.shaft(a,b,.039,.033,['6d4230','8c593e'],6,False)
    f.shaft(b,c,.033,.024,['845238','694030'],6,False)
    f.shaft(c,UP*.89,.025,.008,bark,5,False)
    if detail:
        for i in range(5):
            d=unit(i*2.4)
            f.shaft(a*.53,d*(.123+.026*cos(i))+.007*UP,.022,.007,['744d38','69583a'],4,False)
    def crown(p,w,h,id,shape):
        # Uneven satellites, each an enclosed pendant with upward-facing
        # highlights and an underside that stays cool in light.
        bottom='244d47'
        dark=['2f6d47','356945','305d43','3b7449'][id%4]
        mid=['7caa40','91b943','72a445','acc744'][id%4]
        top=['c2d850','c1df6a','a5cc51','dfdf60'][id%4]
        n=shape
        rings=[(.9,-.39,dark),(1,.18,mid),(.62,.72,top)] if detail else [(.98,-.17,dark),(.81,.58,mid)]
        points=[p-h*UP*.8];colors=[bottom];faces=[]
        for j,(radius,dy,tint) in enumerate(rings):
            lo=len(points)
            for i in range(n):
                t=i*tau/n+id*.8+j*.28
                v=unit(t)
                x=(1+.17*cos(3*t+id)+.086*sin(9*t+j))*.99
                pos=p+v*(w*x*radius)+UP*(h*(dy+.167*sin(id+7*i+1.2*j)))
                points.append(pos)
                color=tint
                if j==0 and i%2==0:
                    color='436e41'
                elif j==1 and i%3==0:
                    color=['548b47','81a841','89ac41'][i%4-1]
                colors.append(color)
                k=lo+i
                l=lo+(i+1)%n
                faces.append((k-n,l,k) if j else (l,k,0))
                if j:
                    faces.append((k-n,l-n,l))
        end=len(points)
        points.append(p+h*UP+unit(id)*(.24*w))
        colors.append(top)
        for i in range(n):
            faces.append((end-n+i,end-n+(i+1)%n,end))
        f.part(points,faces,colors)
    # The low boughs are open underneath. Vary both the height and
    # overhang so rotating an instance changes its profile.
    for i in range(6):
        d=unit(2.4*i+.11)
        w=.158+.04*cos(5*i+.5)
        lower=a.lerp(b,.38+.077*i)
        elbow=d*.162+UP*(.455+.057*sin(i))
        edge=d*(.318+.045*cos(i*2.))+UP*(.563+.098*sin(3.8*i))
        f.shaft(lower,elbow,.022,.013,['6b433c','9a6542'],5 if detail else 3,False)
        f.shaft(elbow,edge,.014,.006,['965637','6a4133'],4 if detail else 3,False)
        crown(edge,w,.149+.023*sin(i),i,9 if detail else 5)
        if detail:
            p=edge+unit(2.4*i+1.7)*.124+UP*(.084*cos(i)-.047)
            f.shaft(elbow,p,.009,.003,bark,3,False)
            crown(p,.108,.08,i+6,6)
    for i in range(4):
        p=UP*(.777+.062*sin(4.1*i))+unit(i*1.57+.97)*.198
        if detail:
            f.shaft(c,p,.016,.006,bark,4,False)
        crown(p,.206,.178,8+i,10 if detail else 5)
    crown(UP*.87+unit(.64)*.045,.229,.168,13,11 if detail else 6)
    finish(f,'ValleyOak' if detail else 'ValleyOakFar')

def fir(detail,snow):
    f=Form()
    f.shaft(ORIGIN,UP*.93,.043,.011,['483638','765445'],7 if detail else 4,False)
    whorls=7 if detail else 5
    n=18 if detail else 10
    shade,deep,top=('1b3947','23525c','4e8477') if snow else ('1b4940','29694d','749c3a')
    for j in range(whorls):
        t=j/(whorls-1)
        r=.268-.18*t
        h=.232+.578*t
        a=j*2.41
        mid='386d63' if snow else ['46884d','559743','3b8452'][j%3]
        # Snow lies on the shoulder but the tips of the branches break
        # through. The two profiles meet at a deeply serrated lower edge.
        points=[UP*(h+.056)]
        colors=[shade]
        faces=[]
        for i in range(n):
            theta=i*tau/n+a
            d=unit(theta)
            reach=(.669 if i%2 else 1.)*(.937+.13*sin(j*8+i*6.94))
            points.append(d*(r*reach)+UP*(h+.028*sin(i*8+j)+(.047 if i%2 else 0)))
            colors.append((mid if i%2==0 else deep) if j<whorls-1 else top)
            faces.append((0,1+(i+1)%n,1+i))
        if detail or snow:
            for i in range(n):
                t0=i*tau/n+a
                d=unit(t0+.043)
                reach=(.51 if i%2 else .862)*(.89+.106*sin(j*8+i*6.94))
                points.append(d*(r*reach)+UP*(h+.052+.017*cos(i*4.2+j)))
                colors.append(('aed5ea' if i%2 else 'e6f8ff') if snow else (mid if i%2 else top))
                k=i+1
                l=(i+1)%n+1
                faces.append((k,l,l+n,k+n))
        end=len(points)
        points.append(UP*(1.03 if j==whorls-1 else h+.277-.078*t)+unit(a+1)*.016)
        colors.append('fffaef' if snow else ('b4c950' if j==whorls-1 else mid))
        for i in range(n):
            faces.append((end-n+i,end-n+(i+1)%n,end))
        f.part(points,faces,colors)
    finish(f,('RimeFir' if snow else 'ValleyFir')+('' if detail else 'Far'))

for close in [True,False]:
    oak(close)
    fir(close,False)
    fir(close,True)

bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'grove.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_materials='EXPORT',export_normals=True,export_texcoords=False,
    export_animations=False,export_cameras=False,export_lights=False)
for i,obj in enumerate(bpy.context.scene.objects):
    obj.location=(i%3*1.31-1.31,i//3*1.36,0)
bpy.ops.wm.save_as_mainfile(filepath=str(artist/'grove.blend'))
