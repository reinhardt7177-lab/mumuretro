"""Alpine headwaters, assembled against sampled glacial and basalt surfaces.
blender -b --factory-startup -t 3 --python-exit-code 1 -P tools/build-headwaters.py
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

def cedar():
    f=Form()
    # A ten-sided silhouette per whorl alternates shadow and sunlit tips.
    f.shaft(ORIGIN,UP*.71,.053,.011,['523a39','6d6639'],4,False)
    for i,(base,top,r,bark,needle,tip) in enumerate([
        (.135,.658,.227,'184043','24624c','568350'),
        (.36,.837,.183,'1b4a48','377757','71a454'),
        (.58,1,.129,'19574b','549258','a3bb59')]):
        verts=[UP*top]
        cols=[tip]
        for k in range(10):
            p=unit(k*pi/5+i*.535)
            t=.045*sin(3*k+2.1*i)
            verts.append(UP*(base+t+(k%2)*.12)+p*r*(1-.37*(k%2)+t*2))
            cols.append(bark if k%2 else needle)
        f.part(verts,[(0,j+1,(j+1)%10+1) for j in range(10)],cols)
    f.finish('RidgeCedar')

def strata(f,center,h,r,tilt,ice=False):
    rings=[]
    cap='e4f8f9' if ice else 'adc757'
    bank=[(0,1.06,'33455c'),(.21,1.02,'58657a'),(.50,.9,'48576b'),(.53,1.01,'748394'),
          (.61,.94,'68778a'),(.64,.97,'adb1ad'),(.66,.9,'657a92'),(.90,.88,'9ca4a3'),
          (.93,.86,'596e68'),(.958,.95,'678245'),(1,.77,cap)]
    if ice:
        bank=[(0,.16,'72d2df'),(.27,.71,'3488b0'),(.57,.97,'52c1d8'),(.78,1,'9aeced'),
              (.86,1.04,'79bcd3'),(.97,.94,'c6f6ff'),(1,.88,cap)]
    N=7
    for j,(z,w,col) in enumerate(bank):
        row=[]
        for i in range(N):
            a=tau*i/N+tilt
            crinkle=1+.14*sin(17*a+tilt)+.049*sin(31*i+j*.34)
            rise=z*(1+.037*cos(a*3+tilt)+.06*sin(a+.73))
            v=unit(a)*(w*r*crinkle)+V((z*.21*r,0,h*rise))
            v.y*=.83
            row.append(v+V(center))
        rings.append(row)
        if j:
            for i in range(N):
                k=(i+1)%N
                f.part([rings[-2][i],rings[-2][k],row[k],row[i]],[(0,1,2,3)],
                       [bank[j-1][2]]*2+[col]*2)
    f.part(rings[-1],[tuple(range(N))],cap)
    f.part(rings[0],[tuple(reversed(range(N)))],bank[0][2])

def bluff():
    f=Form()
    for i,(x,y,z,r,h) in enumerate([(-.35,.23,0,.82,2.78),(.65,.33,.3,.65,2.17),
        (-.73,-.32,.16,.49,2.27),(.31,-.41,0,.43,1.87),(-.19,-.54,.36,.38,1.62)]):
        strata(f,(x,y,z),h,r,.32+i*2)
    # Trailing plants are rooted in the strata, with broad leaf clumps.
    for k,(x,y,z) in enumerate([(-.73,-.59,2.42),(-.41,-.47,2.82),(.36,-.62,1.86),(.81,-.21,2.38)]):
        t=V((x,y,z))
        for j in range(4+(k%2)):
            b=t+V((.047*cos(2*j+5*k),-.1/(j+.54),-.22))
            f.shaft(t,b,.096-.008*j,.076-.01*j,['739343','426b3d'],4,False)
            t=b
            d=V(((1-2*(j%2))*.18,-.1,-.25))
            f.leaf(b,b+d,.111,unit(1.34), '365b40','87aa41',V((0,-.1,0)))
    f.finish('MossLedge')

def ice():
    f=Form()
    for j in range(4):
        h=1+.32*sin(9*j+.46)
        strata(f,((j-1.5)*.335,.22*cos(j*2.2),1.32-h),h,.316,1.77*j,True)
    # Small uneven glassy pendants hang independently under the sill.
    for j in range(8):
        x=(j-3.5)*.177
        p=V((x,-.267-.072*cos(j*2.7),.79+.11*cos(3*j)))
        if not j: q=V((x,-.19,0))
        else: q=p+V((-.036,.044,-.18-.38*sin(2.129*j)**2))
        f.shaft(q,p,.006,.102,['aee9fc','56b4d6'],5)
    f.finish('IceEaves')

cedar()
bluff()
ice()
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'headwaters.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_materials='EXPORT',export_normals=True,export_texcoords=False,
    export_animations=False,export_cameras=False,export_lights=False)
for obj,x in zip(bpy.context.scene.objects,[-3,0,3]):
    obj.location=(x,0,0)
bpy.ops.wm.save_as_mainfile(filepath=str(artist/'headwaters.blend'))
