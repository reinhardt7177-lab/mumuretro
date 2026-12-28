"""Brass compass duelling float, local floor at zero, entrance faces -Z.
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/build-duelling-deck.py
"""
import bpy, pathlib, sys
from math import sin, cos, pi, tau
from random import Random
from mathutils import Quaternion as Q
root=pathlib.Path(__file__).resolve().parent.parent
studio=root/'art'/'wind-post'
sys.path.insert(0,str(studio))
sys.dont_write_bytecode=True
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
from joinery import Form, O, X, Y, Z, pt, oval, turn, cord, block, quad, grid
rng=Random(483497)
gold=['894923','de9039','ffd879']
dark=['291c31','463347','72412b']
amber=['9b5123','f5b444','ffeca0']
teal=['06313b','06656c','2a9690']
steel=['171b2f','2b4050','53626c']
rope=['91562e','e8a858','ffdf91']
red=['922120','ed4625','ff9d48']
ivory=['957c6c','f4d29c','fff4dc']
blue='17394d'
woods=[('4c3339','935e46','b87e5c'),('603636','996047','cf8f59'),('4b323b','7f5045','ab6b50'),
       ('623a37','b06742','df9555'),('58363c','955342','bd764d'),('693b32','a76644','d0895b')]
R=9.48
BAYS=16


def polar(t,r,h=0):
    return pt(sin(t)*r,h,cos(t)*r)


def band(f,inside,outside,y,cols,n=96):
    grid(f,[[(polar(i*tau/n,r,y),c) for i in range(n)] for r,c in [(outside,cols[1]),(inside,cols[0])]],True)


def floor():
    f=Form()
    # Dark seams under shipwright's boards and brass coping.
    turn(f,O,[(-1.64,8.88,steel[0]),(-.947,9.17,teal[1]),(-.69,9.22,teal[2]),
              (-.58,9.32,steel[0]),(-.51,9.35,gold[1]),(-.438,9.36,amber[2]),
              (-.421,9.37,steel[0]),(-.253,R,teal[1]),(-.107,R,teal[2]),
              (-.073,R,gold[0]),(-.013,R,gold[1]),(0,R-.04,amber[2]),(.004,R-.186,gold[1]),
              (-.052,R-.24,'3c2630'),(-.057,.061,'37222c')],80,Y)
    for i in range(64):
        a=i*tau/64
        l=a+.0019
        r=(i+1)*tau/64-.0019
        span=[.95,3.772,6.39+rng.uniform(-1,1),8.49,9.279]
        for j in range(4):
            tones=rng.choice(woods)
            if j==3:tones=['38333b','563937','a76744']
            near,far=span[j]+.012,span[j+1]-.012
            quad(f,[polar(l,near),polar(l,far),polar(r,far),polar(r,near)],[tones[1],tones[1],tones[1],tones[2]])
            # A thin cut bevel, including the cross-grain end at each seam.
            quad(f,[polar(l,near),polar(l+.004,near,.005),polar(l+.004,far,.005),polar(l,far)],
                 [tones[0],tones[2],tones[2],tones[0]])
            quad(f,[polar(r,far),polar(r+.004,far,-.043),polar(r+.004,near,-.043),polar(r,near)],tones[0])
            quad(f,[polar(l,far),polar(r,far),polar(r,far+.02,-.039),polar(l,far+.02,-.039)],tones[0])
            if j<3:
                for k in range(3):
                    u=rng.uniform(l+.012,r-.014)
                    d=rng.uniform(.002,.0047)
                    m=rng.uniform(near+.212,far-.16)
                    low=rng.uniform(near,m)
                    high=rng.uniform(m,far)
                    h=rng.uniform(-.006,.006)
                    quad(f,[polar(u+h,low,.006),polar(u-d,m,.006),polar(u-h,high,.006),polar(u+d,m,.006)],
                         [tones[1],tones[0] if k else tones[2],tones[1],tones[1]])
        u=(i+.5)*tau/64
        if i%2==0:
            quad(f,[polar(u-.007,8.57,.01),polar(u-.007,8.86,.01),polar(u+.007,8.86,.01),polar(u+.007,8.57,.01)],amber[1])
        for r in [4.09,8.118]:
            f.part([polar(u+x*.008,r+y*.044,.012) for x,y in [(-1,0),(0,-1),(1,0),(0,1)]],[(0,1,2,3)],dark[1])
    # Inlaid eight-point star. Brass and rope share the same compass centre.
    for r,w,c,h in [(8.49,.127,gold,.018),(8.227,.043,amber,.016),(3.76,.124,gold,.016),
                    (3.58,.048,amber,.013),(3.92,.043,gold,.02)]:
        band(f,r-w*.5,r+w*.5,h,c)
    for i in range(16):
        u=i*tau/16
        corner=polar(u,1.24,.027)
        peak=polar(u,3.76 if i%4==0 else 2.87 if i%2==0 else 1.91,.027)
        for s in [-1,1]:
            side=polar(u+s*pi/16,1.24,.027)
            f.part([corner,peak,side],[(0,1,2)],['d28b42' if s==1 else 'ffe190','fff09a',gold[0 if s==1 else 1]])
    turn(f,O,[(.002,1.281,gold[0]),(.026,1.268,amber[1]),(.034,1.121,gold[2]),
              (.03,1.061,blue),(.032,.057,'225064')],48,Y)
    # The centre on the floor carries the same seal as the breast pocket.
    o=Y*.045
    quad(f,[o-X*.614-Z*.402,o-X*.614+Z*.402,o+X*.614+Z*.402,o+X*.614-Z*.402],ivory[1])
    for s in [-1,1]:
        cord(f,[pt(s*.603,.047,-.398),pt(0,.056,.103)],.027,blue,Y,n=4)
    turn(f,Y*.048,[(0,.208,red[0]),(.016,.212,red[1]),(.026,.149,red[2]),(.025,.125,red[1])],14,Y)
    f.finish('TideFloor')

def post(f,p,height):
    turn(f,p,[(-.61,.164,steel[0]),(-.45,.211,gold[1]),(-.18,.24,gold[2]),
              (-.118,.216,dark[0]),(.039,.21,teal[0]),(.068,.196,amber[1]),
              (.154,.19,gold[2]),(.182,.142,gold[0]),(.213,.139,dark[0]),
              (height-.131,.131,woods[1][1]),(height-.121,.169,teal[1]),
              (height-.059,.166,teal[2]),(height-.052,.161,gold[0]),(height,.171,gold[1]),
              (height+.011,.157,amber[2])],10,Y)
    oval(f,p+Y*(height+.126),.141,.158,.141,gold,10,5)


def rail():
    # Repeated sparingly. Section centred on +Z, leaving one full bay for the gangplank.
    f=Form()
    r=9.132
    p=polar(-pi/BAYS,r)
    post(f,p,1.147)
    c=polar(0,9.186,-1.228)
    oval(f,c,1.602,.859,.78,teal,14,7)
    for k in [-1,0,1]:
        t=k*.109
        along=polar(t,1)
        u=Y.cross(along)
        block(f,along*9.441-Y*.314,u*.178,Y*.334,along*.088,gold)
        oval(f,along*9.545-Y*.307,.074,.068,.061,steel,7,4)
    # Two strands of tarred rope wound with flax.
    def knot(t):
        return polar((t*2-1)*pi/BAYS,r,1.04-1.004*t*(1-t))
    cord(f,[knot(i/24) for i in range(25)],.04,rope,Z,n=6)
    for i in range(3):
        mid=(i+1)*.25
        a=knot(mid-.084)
        b=knot(mid+.084)
        tint=teal if i==1 else red
        bottom=knot(mid)+Z*.088-Y*(.58 if i==1 else .51)
        f.part([a,b,a.lerp(b,.55)-Y*.14+Z*.067,bottom],[(0,2,1),(0,3,2),(1,2,3)],
               [tint[0],tint[1],tint[2],tint[1]])
        for d in [a,b]:
            f.shaft(d+X*.023,d-X*.023,.053,.053,amber,6)
    f.finish('TideRail')
    f=Form()
    post(f,p,1.147)
    f.finish('TideEnd')


def plank():
    f=Form()
    start=-15.22
    end=-9.233
    width=1.751
    # Bridge terminates flush with the rim, using the same height as the shoreward ramp.
    for s in [-1,1]:
        x=s*1.621
        block(f,pt(x,-.197,(start+end)/2),X*.145,Y*.129,Z*3.062,dark)
        for i in range(4):
            z=start+.051+i*1.933
            post(f,pt(x,0,z),.864)
            if i<3:
                cord(f,[pt(x,.769-.214*sin(k*pi/8),z+1.933*k/8) for k in range(9)],.034,rope,X)
            f.shaft(pt(x,-1.74,z),pt(x,-.377,z),.197,.174,dark,7)
    for i in range(14):
        z=start+(i+.5)*(end-start)/14
        width=1.751+rng.uniform(-.044,.043)
        block(f,pt(0,-.078,z),X*width,Y*.071,Z*.207,rng.choice(woods))
        for s in [-1,1]:
            x=s*1.397
            turn(f,pt(x,0,z),[(0,.037,steel[0]),(.007,.028,steel[2])],6,Y)
        for k in range(5):
            x=rng.uniform(-1.23,1.27)
            dz=rng.uniform(-.151,.151)
            quad(f,[pt(x-.174,0,z+dz),pt(x,0,z+dz+.009),pt(x+.291,0,z+dz+.031),pt(x+.003,0,z+dz-.008)],
                 ['bb7955','8c593d','b97a56','995d48'])
    # The matching rim is level, so the entrance remains a smooth walk.
    f.finish('TidePlank')


floor()
rail()
plank()
# The planks are already split along their bevels. Smooth only connected
# faces, so a rope or post does not duplicate every vertex at export.
for mesh in bpy.data.meshes:
    for face in mesh.polygons:
        face.use_smooth=True
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'duelling-deck.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_materials='EXPORT',export_normals=True,export_texcoords=False,
    export_animations=False,export_cameras=False,export_lights=False)
for index in range(1,BAYS):
    obj=bpy.data.objects['TideRail']
    if index>1:
        obj=obj.copy()
        bpy.context.collection.objects.link(obj)
    obj.rotation_mode='QUATERNION'
    obj.rotation_quaternion=Q(Y,pi+tau*index/BAYS)
end=bpy.data.objects['TideEnd']
end.rotation_mode='QUATERNION'
end.rotation_quaternion=Q(Y,pi)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        s=area.spaces.active
        s.region_3d.view_distance=27
        s.region_3d.view_location=pt(0,0,-2.52)
        s.shading.color_type='VERTEX'
        s.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(studio/'duelling-deck.blend'))
