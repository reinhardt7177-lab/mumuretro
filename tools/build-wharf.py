"""Blender props aboard the water mill quay. Web Y up after export.
blender -b --factory-startup -t 3 --python-exit-code 1 -P tools/build-wharf.py
"""
import bpy, pathlib, sys
from math import sin, cos, pi, tau
from mathutils import Vector as V
root=pathlib.Path(__file__).resolve().parent.parent
artist=root/'art'/'wind-post'
sys.path.insert(0,str(artist))
sys.dont_write_bytecode=True
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
from pigment import Form, ORIGIN, UP, unit
from goldsmith import pip, gem, rim, FWD, RIGHT

def medallion(f,center):
    f.shaft(center-FWD*.142,center+FWD*.012,.76,.779,['613024','a65624'],28)
    f.shaft(center+FWD*.014,center+FWD*.078,.77,.69,['bd6a27','ffd779'],28)
    f.shaft(center+FWD*.08,center+FWD*.097,.66,.62,['123a46','17606a'],28)
    rim(f,center+FWD*.103,.565,.012,'fac262',28)
    for j in range(12):
        a=tau*j/12
        r=RIGHT*cos(a)+UP*sin(a)
        f.shaft(center+r*.709+FWD*.057,center+r*.709+FWD*.092,.036,.028,['743414','fff3bc'],6)
    return center+FWD*.12

def bakery():
    f=Form()
    c=medallion(f,UP*.78)
    # A rounded loaf, three flour cuts and two ears of ripe wheat.
    g=c+FWD*.047-UP*.077
    gem(f,g,(.39,.093,.219),['b84d1b','fa9338','ffce6f'],16,9,.12)
    for i in range(3):
        h=g+RIGHT*((i-1)*.155)+UP*(.066+.018*i)+FWD*.079
        gem(f,h,(.028,.021,.096),'fff3bf',9,5,.43)
    for side in [-1,1]:
        foot=g+RIGHT*(.092*side)-UP*.287
        for j in range(8):
            a=j*.173+.22
            d=V((side*cos(a),0,sin(a)))
            b=foot+d*.083
            f.shaft(foot,b,.013,.012,'ffb535',5,False)
            if j>2:
                angle=side*(a-pi/2+.47*(-1 if j%2 else 1))
                gem(f,b,(.026,.032,.062),'ffea95',6,4,-angle)
            foot=b
    for x in [-.1,.107]:
        v=c+RIGHT*x+UP*.209
        for i in range(5):
            b=v+V((.026*cos(i*1.67),0,.039))
            f.shaft(v,b,.018,.014,'fff4d1',6,False)
            v=b
    f.finish('BakerySeal')

def clock():
    f=Form()
    p=medallion(f,UP*.78)
    f.shaft(p-FWD*.05,p,.535,.521,'ffe9aa',30)
    for i in range(12):
        a=tau*i/12
        r=RIGHT*cos(a)+UP*sin(a)
        g=p+r*.457
        f.shaft(g+FWD*.01-r*(.061 if i%3==0 else .019),g+FWD*.01+r*.04,.026,.024,'724029',5)
    for a,h in [(.56,.406),(2.51,.307)]:
        r=RIGHT*cos(a)+UP*sin(a)
        f.shaft(p+FWD*.067-r*.083,p+FWD*.067+r*h,.044,.022,'143645',6)
    gem(f,p+FWD*.11,(.081,.045,.081),'d77b1c',9,5)
    f.finish('RoseClock')

def heart():
    f=Form()
    p=medallion(f,UP*.78)
    # A drop in the central bronze boss mirrors the six canvas sails.
    for i in range(6):
        a=tau*i/6
        tip=RIGHT*sin(a)+UP*cos(a)
        dw=RIGHT*cos(a)-UP*sin(a)
        f.leaf(p+tip*.09,p+tip*.532,.135,dw,'77dee2','fff2b2',FWD*.106)
    gem(f,p+FWD*.109,(.168,.106,.168),['114758','2cc0c6','a2ffeb'],14,8)
    gem(f,p+FWD*.19+UP*.06-RIGHT*.07,(.047,.024,.035),'fff7d5')
    f.finish('WaterRose')

def awning():
    # One bay measured from the lintel toward the street. Instances share
    # the same pattern, with different over-dyes on the even/odd panels.
    f=Form()
    points,faces,colors=[],[],[]
    profile=[(0,.88,'9d7764'),(.043,.881,'fff9eb'),(.16,.821,'fffdf8'),
      (.45,.605,'fffbf2'),(.71,.533,'fffdf8'),(.98,.507,'fef8f2'),(1,.51,'fffef3'),
      (1.007,.47,'ffe9c9'),(1.005,.456,'b5834a'),(1.004,.427,'ffeac1'),
      (1.002,.402,'fffbe0'),(1,.21,'fff8db'),(.99,.064,'f7cd73'),
      (.99,.04,'934f2d'),(.988,.0,'d69036')]
    n=10
    for j,(s,h,color) in enumerate(profile):
        for i in range(n+1):
            a=i/n
            side=cos(a*pi)**2
            k=max(0,min(1,(j-7)/6))
            lift=k*(.231*side+.025*cos(10*pi*a))
            y=1.76*s+.067*k*(1-side)
            z=h+lift+.066*sin(pi*s)*(1-side)+.036*sin(s*pi*1.5)*side
            points.append((a-.5,-y,z+.025))
            colors.append('ce9360' if (i==0 or i==n) and j<8 else color)
            if j and i:
                q=j*(n+1)+i
                faces.append((q-1-n,q-2-n,q-1,q))
    f.part(points,faces,colors)
    f.finish('SugarScallop')

pip()
bakery()
clock()
heart()
awning()
for item in bpy.context.scene.objects:
    # Share normals across the turned bronze, the rounded seed lobes and
    # cut stones. Each enamel inlay retains its own hard outer edge.
    for polygon in item.data.polygons:
        polygon.use_smooth=True
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'wharf.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_materials='EXPORT',export_normals=True,export_texcoords=False,
    export_animations=False,export_cameras=False,export_lights=False)
for i,o in enumerate(bpy.context.scene.objects):
    o.location=(2.1*i,0,0)
bpy.ops.wm.save_as_mainfile(filepath=str(artist/'wharf.blend'))
