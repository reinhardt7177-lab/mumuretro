"""The paired transit dials of the Star Meadow. Web Y up after export.
blender -b --factory-startup -t 3 --python-exit-code 1 -P tools/build-crossings.py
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
from goldsmith import gem, rim, FWD, RIGHT


dull,gold,shine='a45822','ecaa39','ffe192'
deep,body,edge='0d303d','136067','24a89c'

def belt(f,lo,hi,start,end,tints,n=20):
    f.shaft(UP*lo,UP*hi,start,end,tints,n,False)

def lathe(f,profile,n=20):
    # Shared silhouette. Each different pair of heights is an enamel,
    # brass or stone course with its own crisp boundary.
    for j in range(len(profile)-1):
        a,x,base=profile[j]
        b,y,top=profile[j+1]
        belt(f,a,b,x,y,[base,top],n)

def compass():
    f=Form()
    lathe(f,[(0,.412,deep),(.072,.431,body),(.11,.43,dull),(.134,.441,gold),
             (.159,.431,shine),(.184,.406,'ba6c25'),(.208,.381,deep),(.322,.286,body),
             (.361,.291,dull),(.388,.318,shine),(.411,.318,dull),(.443,.266,deep),
             (.83,.241,'23777a'),(.89,.351,'1c6d70'),(.925,.38,gold),(.956,.406,shine),
             (1.007,.354,dull),(1.056,.354,body),(1.073,.409,gold),(1.114,.41,shine),
             (1.144,.325,dull),(1.161,.294,edge)])
    f.shaft(UP*1.158,UP*1.188,.309,.278,[deep,edge],20)
    f.shaft(UP*1.189,UP*1.201,.19,.18,['81fff7','edfff4'],18)
    for i in range(8):
        a=tau*i/8
        d=unit(a)
        w=unit(a+pi/2)
        m=d*.275+UP*.627
        f.part([m-UP*.172,m-w*.099,m+UP*.218,m+w*.099,m+d*.056],
               [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],[dull,gold,shine,dull,shine])
        if i%2==0:
            f.shaft(d*.32+UP*.64,d*.359+UP*.64,.052,.037,['108379','93fff8'],8)
        f.shaft(d*.339+UP*1.027,d*.372+UP*1.027,.035,.028,[dull,shine],6)
        for sign in [-1,1]:
            p=UP*.222+d*.36
            f.shaft(p,p+w*.13*sign+UP*.081-d*.096,.024,.012,[gold,dull],5,False)
    f.finish('CompassPost')

def stones():
    f=Form()
    def flat(points,c):
        f.part(points,[tuple(range(len(points)))],c)
    # Low perimeter. Three steps of patinated brass break up the seam
    # between a wave mosaic and a sixteen point wind rose.
    lathe(f,[(0,3.28,'7b684e'),(.067,3.244,'e2c494'),(.087,3.132,'fff0cb'),
             (.089,3.094,dull),(.096,3.072,gold)],48)
    f.shaft(UP*.023,UP*.075,3.08,3.08,'886346',48)
    for i in range(32):
        a=tau*i/32
        u=unit(a+.005)
        v=unit(a+tau/32-.005)
        z=UP*(.092+.0012*sin(5.5*i))
        tone=['e7ceaa','d6b58b','eccda4','d6c1a1','e6bc8f'][i%5]
        flat([z+u*2.26,z+u*3.075,z+v*3.075,z+v*2.26],['977753',tone,tone,'c79762'])
        c=unit(a+pi/32)*2.757+UP*.098
        dx=unit(a+pi/32);dy=unit(a+pi/32+pi/2)
        if i%4==0:
            flat([c-dx*.26,c-dy*.151,c+dx*.251,c+dy*.151],[dull,body,deep,body])
            flat([c-dx*.14+UP*.004,c-dy*.067+UP*.004,c+dx*.14+UP*.004,c+dy*.067+UP*.004],shine)
        else:
            flat([c-dx*.049-dy*.029,c+dx*.11-dy*.022,c+dx*.11+dy*.022,c-dx*.049+dy*.029],'997450')
    f.shaft(UP*.039,UP*.1,2.315,2.287,['713e28','e1ae56'],48)
    f.shaft(UP*.101,UP*.103,2.184,2.15,[deep,'104651'],48)
    for i in range(16):
        a=tau*i/16;dx=unit(a);dy=unit(a+pi/2)
        v=unit(a+pi/8)
        z=UP*.106
        flat([z+dx*.58,z+dx*2.1,z+v*2.1,z+v*.58],
             [deep,'16737b' if i%2 else '0e5964',body,deep])
        z=UP*.114
        end=[2.264,1.219,1.817,1.219][i%4]
        w=.117 if i%2 else .185
        flat([z+dx*.394,z+dx*.964-dy*w,z+dx*end],[dull,gold,shine])
        flat([z+dx*.394,z+dx*end,z+dx*.964+dy*w],[dull,'fffbce',shine])
        if i%2:
            u=z+dx*1.733
            flat([u-dx*.21,u-dy*.114,u+dx*.21,u+dy*.114],[edge,body,'8affe1','afffe5'])
    f.finish('WindPavement')

def orrery():
    f=Form()
    # Astrolabe: knurled inner hoop, a broken outer meridian and
    # a faceted sea-green stone hung from the pole star.
    c=UP*.628
    rim(f,c,.462,.022,gold,28)
    rim(f,c,.393,.009,shine,24)
    for i in range(8):
        d=RIGHT*cos(i*pi/4)+UP*sin(i*pi/4)
        w=UP*cos(i*pi/4)-RIGHT*sin(i*pi/4)
        a=c+d*.462
        r=.166 if i%2==0 else .089
        f.part([a-d*r,a-w*r*.38,a+d*r,a+w*r*.38,a+FWD*.041,a-FWD*.041],
               [(0,1,4),(1,2,4),(2,3,4),(3,0,4),(1,0,5),(2,1,5),(3,2,5),(0,3,5)],
               [gold,dull,shine,gold,'ffefb2',shine])
    # Equatorial facets and the star-shaped gold reflection near one tip.
    for i in range(8):
        d=unit(i*pi/4)
        e=unit((i+1)*pi/4)
        u=c+d*.218
        v=c+e*.218
        tones=['159e9c','68ffeb','26ced4','73ece1','18aea5','23d0be','73ece1','9efdda']
        f.part([u,v,c+e*.124+UP*.227,c+d*.124+UP*.227,c+UP*.34,c-UP*.337],
               [(0,1,2,3),(3,2,4),(1,0,5)],
               ['086778',tones[i],tones[(i+3)%8],'b6faff','fff9cb','063445'])
    f.finish('Meridian')

compass()
stones()
orrery()
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'crossings.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_materials='EXPORT',export_normals=True,export_texcoords=False,
    export_animations=False,export_cameras=False,export_lights=False)
for i,o in enumerate(bpy.context.scene.objects):
    o.location=(i*4.2,0,0)
bpy.ops.wm.save_as_mainfile(filepath=str(artist/'crossings.blend'))
