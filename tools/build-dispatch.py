"""역풍의 편지. Brass, paper, sealing wax and a forked teal streamer.
Blender 5.2 -b --factory-startup --python-exit-code 1 -P tools/build-dispatch.py
The four local pivots are independent of the assembled study.
"""
import bpy, pathlib, sys
from math import sin, cos, pi, tau
from mathutils import Vector as V
root=pathlib.Path(__file__).resolve().parent.parent
studio=root/'art'/'wind-post'
sys.path.insert(0,str(studio))
sys.dont_write_bytecode=True
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
from joinery import Form, O, X, Y, Z, pt, oval, turn, cord, hoop, block, quad, grid

parch=['ac6333','f9cb88','ffefc8']
paper=['bf783f','ffdfaa','fff7da']
gold=['65271b','d78b27','ffe58a']
sun=['8c3916','ffc54c','fff5af']
red=['6f0b22','d72518','ff8848']
navy='173351'
stamp='d92d22'
teal=['0d3851','01868a','61eee1']

def case():
    f=Form()
    block(f,O,X*.226,Y*.147,Z*.024,parch)
    # An inset, airmail trim and convex folds on both faces.
    for sign in (1,-1):
        u=X*sign
        front=Z*sign
        plane=front*.0245
        quad(f,[plane+u*x+Y*y for x,y in ((-.197,-.12),(.197,-.12),(.197,.12),(-.197,.12))],navy)
        for h in (1,-1):
            for i in range(9):
                a=plane+Y*(h*.117)+u*(i*.042-.181)
                quad(f,[a,a+u*.024,a+u*.037+Y*h*.018,a+u*.013+Y*h*.018],navy if i%2 else stamp)
            for i in range(5):
                a=plane+u*(h*.19)+Y*(i*.04-.099)
                quad(f,[a,a+u*(h*.016)+Y*.011,a+u*(h*.016)+Y*.032,a+Y*.021],stamp if i%2 else navy)
            # Edges meet at an embossed cross-fold with a small shadow.
            left=plane-u*.19+Y*(h*.117)
            right=plane+u*.19+Y*(h*.117)
            base=plane+Y*(.117*h)
            fold=plane+front*(.011 if h>0 else .005)-Y*h*.038
            crease=base.lerp(fold,.38)+front*.005
            f.part([left,right,fold,crease],[(0,1,3),(1,2,3),(2,0,3)],
                   ['ffe4a9','fff8de','db9c54','ffedc5'])
            cord(f,[left,fold,right],.0027,parch,front,n=4)
        if sign<0:
            hoop(f,front*.041,.047,.004,gold,16,steps=4)
            for s in (-1,1):
                f.leaf(front*.041-Y*.066*s,front*.041+Y*.066*s,.024,X,'42606f','ffc750',front*.012)
    # Outboard plates and wind vanes.
    for s in (-1,1):
        a=pt(s*.224,.034,0)
        turn(f,a,[(-.029,.023,gold[0]),(0,.033,gold[1]),(.029,.029,sun[2])],10)
        points=[pt(s*(.18+.031*sin(t*pi*1.7)+.216*t*t),.13+.127*(2.6*t-1.6*t*t),-.018-.038*t)
                for t in [j/14 for j in range(15)]]
        cord(f,points,[.004+.0022*cos(i*.34) for i in range(15)],sun, n=5)
        oval(f,points[-1],.016,.009,.008,sun,8,4)
    block(f,-Y*.151,X*.081,Y*.014,Z*.012,gold)
    return f.finish('LetterCase')


def seal():
    f=Form()
    # Scalloped wax edge. Four chased facets stand proud in direct light.
    rings=[]
    for h,r,c in [(0,.085,red[0]),(.01,.106,red[0]),(.025,.106,red[1]),
                  (.04,.094,red[2]),(.028,.082,red[1]),(.024,.074,red[0]),(.028,.06,red[1])]:
        row=[]
        for j in range(32):
            a=j*tau/32
            v=r*(1+.031*cos(8*a)+.018*sin(5*a))
            row.append((pt(v*cos(a),v*sin(a),h),c))
        rings.append(row)
    grid(f,rings,True,True)
    hoop(f,Z*.03,.076,.0041,['8f1811','db4c12','ff9740'],24,steps=4)
    for i in range(4):
        a=i*pi/2
        u=X*cos(a)+Y*sin(a);v=Z.cross(u)
        tip=u*(.111 if i%2 else .094)+Z*.046
        for s in (-1,1):
            f.part([tip,(u+v*s)*.026+Z*.039,Z*.072],[(0,1,2)],
                   [sun[2],sun[0 if s<0 else 1],sun[1 if s<0 else 2]])
    oval(f,Z*.073,.014,.014,.008,sun,9,4)
    return f.finish('LetterSeal')


def wing():
    f=Form()
    # Pinions share a fan-shaped hinge. Ridges and shadows alternate, so a
    # folded wing has a readable section in silhouette and against the sky.
    for k,(x,y) in enumerate([( .511,.196),(.481,.094),(.437,.002),(.365,-.072),
                              (.29,-.123),(.204,-.146),(.123,-.151),(.052,-.112)]):
        tip=pt(x,y,-.146-.015*k)
        root=pt(.034+.005*(7-k),.014-.005*k,-.013*k)
        if k==0: tip.y+=.022
        d=tip-root
        w=Z.cross(d).normalized()
        cross=.063-.002*k
        ridge=root+d*.57+Z*(.054-.004*k)
        upper=root+d*.46+w*cross
        lower=root+d*.68-w*(cross*.84)-Z*.009
        side=root+d*.28-w*cross*.77
        middle=root+d*.29+Z*.033
        f.part([root,upper,lower,side,middle,ridge,tip],
               [(0,4,1),(1,4,5),(1,5,6),(0,3,4),(3,2,5,4),(2,6,5)],
               ['bf733e','fecc82','d4995b','9e502b','ffe2a3','fffdef','ffefc6'])
        f.part([root,side,lower,tip,upper],[(0,4,1),(1,4,2),(2,4,3)],parch[1])
    # Wrap the feather roots in a brass cuff. Its spine reaches behind
    # the paper stack so the knuckle stays connected when seen edge-on.
    block(f,pt(.057,.003,-.026),X*.059,Y*.029,Z*.023,gold)
    cord(f,[pt(.008,-.012,-.013),pt(.031,-.021,-.053),pt(.064,-.043,-.079),
            pt(.106,-.065,-.109)],[.021,.023,.026,.012],gold,n=7)
    # Brass double pin and accent screw.
    cord(f,[Z*.015,pt(.065,.019,.033),pt(.13,.059,.026)],
         [.025,.019,.009],gold,n=6)
    turn(f,O,[(-.026,.027,gold[0]),(.035,.035,gold[1]),(.046,.028,sun[2]),
              (.05,.019,gold[0]),(.061,.013,sun[1])],12)
    oval(f,pt(.077,.026,.05),.009,.009,.008,sun,8,4)
    return f.finish('LetterWing')


def tail():
    f=Form()
    # Taper, quarter turn and split into a thin gold seam. Vertex depth is
    # used at runtime as distance from this hinge during a change of heading.
    rows=[]
    n=19
    for i in range(n):
        t=i/(n-1)
        p=pt(.139*t+.106*t*t-.024*sin(t*tau),-.43*t-.04*sin(5.6*t),-.612*t)
        roll=.48+1.74*t-.52*sin(t*6.3)
        w=pt(cos(roll),-.74*sin(roll),.59*sin(roll))
        r=.002+.014*(1-t)+.017*sin(t*pi)**2+.016*sin(2.24*pi*t)**2
        row=[(p+w*(u*r)+Z*h*r,c) for u,h,c in [
            (-1,0,gold[0]),(-.86,.3,sun[1]),(-.71,.25,sun[2]),(-.65,.2,teal[0]),
            (.23,.39,teal[2]),(.61,.13,teal[1]),(.69,.2,sun[0]),(.9,.25,sun[2]),(1,0,gold[1])]]
        rows.append(row)
    grid(f,rows)
    oval(f,O,.019,.016,.016,gold,8,4)
    return f.finish('LetterTail')


body=case()
wax=seal()
fan=wing()
ribbon=tail()
for obj in (wax,ribbon):
    for poly in obj.data.polygons:
        poly.use_smooth=True
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'dispatch.glb'),export_format='GLB',
    export_yup=True,export_vertex_color='ACTIVE',export_materials='EXPORT',
    export_normals=True,export_texcoords=False,export_animations=False,
    export_cameras=False,export_lights=False)
wax.parent=body
wax.location=Z*.035
body['study']='dispatch-study.png'
body['webForward']='+Z'
for obj,x,y,z in [(fan,.231,.034,0),(ribbon,.048,-.158,-.005)]:
    obj.parent=body
    obj.location=pt(x,y,z)
    second=obj.copy()
    bpy.context.collection.objects.link(second)
    second.location.x=-x
    second.scale.x=-1
scene=bpy.context.scene
for name,x,y,z in [('앞면',.33,.294,2.92),('옆면',3.25,.24,.19),('바람',1.49,.59,2.35)]:
    cam=bpy.data.objects.new(name,bpy.data.cameras.new(name))
    bpy.context.collection.objects.link(cam)
    cam.location=pt(x,y,z)
    cam.rotation_euler=(pt(0,-.179,-.209)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=55
    scene.camera=cam
scene.render.resolution_x=1280
scene.render.resolution_y=900
scene.render.resolution_percentage=100
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        s=area.spaces.active
        s.region_3d.view_distance=2.02
        s.region_3d.view_location=pt(0,-.156,-.15)
        s.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
        s.shading.color_type='VERTEX'
        s.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(studio/'dispatch.blend'))
print('Dispatch',sum(len(me.loop_triangles) for me in bpy.data.meshes),'triangles in the library')
