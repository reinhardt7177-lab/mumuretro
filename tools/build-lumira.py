"""The sleeping moth at the twin falls. Blender 5.2, camera faces local -Y.
The GLB contains pivot-space members. The .blend contains their assembled study.
blender -b --factory-startup --python-exit-code 1 -P tools/build-lumira.py
"""
import bpy, pathlib, sys
from mathutils.bvhtree import BVHTree
from math import sin, cos, pi, tau, sqrt
root=pathlib.Path(__file__).resolve().parent.parent
atelier=root/'art'/'wind-post'
sys.path.insert(0,str(atelier))
sys.dont_write_bytecode=True
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
from joinery import Form, O, X, Y, Z, pt, oval, turn, cord, grid, plume, shell

gold=['793224','e69838','ffea9a']
gilt=['ad4d20','ffc350','fff5b6']
petal=['866283','ffead0','fff8df']
snow=['81607a','f4cab9','fff1da']
violet=['301a55','6944ba','b398ff']
blue=['152878','31dbe6','adfff6']
face=['170f3b','2a2159','4b397b']
flame=['9a421b','ffbb3a','fffcb7']
objects={}

def piece(key,form):
    obj=form.finish('Lumi'+key)
    objects[key]=obj
    for p in obj.data.polygons:
        p.use_smooth=True
    return obj

def mix(a,b,f):
    k=max(0,min(1,f))
    return ''.join('%02x'%round(x+(y-x)*k) for x,y in zip(bytes.fromhex(a),bytes.fromhex(b)))

def crystal(f,c,w,h,d,colors):
    # Stepped metal bezel, reverse-cut glass with a very light upper face.
    points=[]
    for k,depth,color in [(1,-.36,gold[0]),(1,.025,gold[1]),(.89,.28,gilt[2]),(.74,.29,gold[1]),(.64,.11,gold[0]),(.62,.41,colors[1])]:
        row=[]
        for i in range(4):
            a=i*pi/2
            row.append((c+pt(w*k*cos(a),h*k*sin(a),d*depth),color))
        points.append(row)
    grid(f,points,True)
    for i in range(4):
        a=points[-1][i][0]
        b=points[-1][(i+1)%4][0]
        k=[2,1,0,1][i]
        q=a.lerp(b,.54)+Z*(d*.21)
        f.part([a,b,c+Z*d,q],[(0,3,2),(3,1,2)],[colors[k],colors[k],colors[2],colors[1 if i<2 else 0]])

def rounded(f,origin,end,width,depth,palette,bend=O,sections=8):
    # Gradated velvet whiskers or padded feathers. The joint end buries
    # itself under the next feather, while the tip rolls away from it.
    end=pt(*end)
    axis=end-origin
    across=axis.cross(Z).normalized()
    profile=[]
    for t,w,c in [(0,.05,0),(.16,.62,0),(.42,1,1),(.62,.93,2),(.81,.61,1),(.956,.255,1),(1,.014,0)]:
        o=origin.lerp(end,t)+4*t*(1-t)*bend
        profile.append([(o+w*(across*width*cos(u)+Z*depth*sin(u)),palette[c if sin(u)>.01 else max(0,c-1)])
                        for u in (i*tau/sections for i in range(sections))])
    grid(f,profile,True,True)

def head():
    f=Form()
    # Royal hood, dark velvet mask and pale leaf-shaped ears.
    shell(f,[(-.63,.29,.29,.019,'311749'),(-.568,.61,.51,.021,'472873'),
       (-.406,.856,.686,.05,'6343ae'),(-.105,.956,.76,.038,'7651c1'),
       (.173,.92,.741,.017,'825fcd'),(.47,.803,.667,-.006,'976de6'),
       (.721,.57,.515,-.054,'9970e6'),(.853,.221,.26,-.09,'b999ff'),(.87,.104,.12,-.1,'aa8bee')],28)
    oval(f,pt(0,-.018,.483),.811,.646,.422,face,30,14)
    for s in (-1,1):
        tip=pt(s*1.206,1.058,-.148)
        plume(f,pt(s*.605,-.213,-.032),tip,pt(s*.13,.006,.027),pt(.299,-s*.176,0),Z*.247,violet,True)
        plume(f,pt(s*.741,-.032,.095),tip+pt(-s*.064,-.154,.154),pt(s*.091,.016,.147),pt(.212,-s*.112,0),
              Z*.054,['624287','b579d8','eeb6e5'])
        arc=[pt(s*(.063+.664*t),.617+.104*sin(pi*t)-.021*t,.705-.472*t**1.8) for t in (i/12 for i in range(13))]
        cord(f,arc,[.098*(1-(i/12)**2)+.012 for i in range(13)],gold,-Z,7)
        # A cheek mark follows the face rather than a flat decal.
        for i in range(3):
            stripe=[]
            for j in (-1,0,1):
                x=.459+i*.061-j*.024
                y=-.132+.031*j-.013*i
                z=.483+.422*sqrt(max(.01,1-(x/.811)**2-((y+.018)/.646)**2))
                stripe.append(pt(s*x,y,z+.009))
            cord(f,stripe,[.009,.018,.009],'ff778c',Z,5)
    crystal(f,pt(0,.736,.762),.348,.407,.235,blue)
    return piece('Head',f)

def glance():
    f=Form()
    # The sleeping arc is an actual crescent with sharp tips.
    arc=[pt((i/14-.5)*.381,-.109*sin(pi*i/14)**.77,.045*sin(i*pi/14)) for i in range(15)]
    cord(f,arc,[.003+.036*sin(i*pi/14) for i in range(15)],gilt,-Z,8)
    piece('Lid',f)
    f=Form()
    oval(f,O,.119,.209,.078,['0e3359','33ddeb','96fffa'],16,9)
    oval(f,Z*.052,.077,.147,.034,'141545',12)
    oval(f,pt(-.024,.067,.094),.037,.044,.018,'fffde6',8,5)
    oval(f,pt(.048,-.053,.082),.018,.018,.017,'cffeff',6,4)
    piece('Eye',f)

def antenna():
    f=Form()
    def spine(k):return pt(1.364*k,.507*k+.094*sin(pi*k),-.203*k-.053*sin(2*pi*k))
    cord(f,[spine(k/20) for k in range(21)],[.012+.048*(1-k/20) for k in range(21)],gilt,-Z,6)
    for i in range(6):
        a=spine(.052+i*.132)
        v=1-.47*i/6
        for d in (-1,1):
            b=a+pt(v*(.261-.093*d),v*(.071+d*.189),.019)
            plume(f,a,b,pt(.016,.038*d,.021),pt(.037*d,-.045,0),.032*Z,gilt)
    oval(f,spine(1),.077,.117,.083,blue,10,6,-.464)
    piece('Fern',f)

def body():
    f=Form()
    oval(f,pt(0,-.896,.026),.746,.833,.683,violet,23,10)
    for k in range(3):
        plume(f,pt(.23*(k-1),-.565,-.337),pt(.48*(k-1),-1.85+.139*abs(k-1),-.656),
              pt(.146*(k-1),0,-.279),X*.293,Z*.166,['221858','664fcb','be8df1'])
    piece('Body',f)
    f=Form()
    for s in (-1,1):
        # A heavy rolled ruff. The second tier stops short of the hands.
        for i in range(3):
            x=.044+i*.213
            rounded(f,pt(s*x,-.17,.48-i*.04),(s*(.376+i*.376),-1.16+i*.189,.764-i*.196),
                    .248,.209,snow,pt(.148*s,.059,.141))
        for i in range(4):
            x=i*.195
            rounded(f,pt(s*x,-.203,.641-i*.07),(s*(.309+i*.292),-1.056+.169*i,.927-i*.178),
                    .231,.199,petal,pt(s*.124,.152,.115))
    rounded(f,pt(0,-.401,.82),(0,-1.352,1.056),.306,.173,petal,Z*.092)
    crystal(f,pt(0,-.578,1.197),.471,.464,.233,blue)
    piece('Collar',f)
    f=Form()
    oval(f,pt(0,-.124,.04),.242,.249,.275,['1f144b','352869','68429a'],15,7,-.3)
    oval(f,pt(-.107,-.116,.15),.107,.139,.187,['241647','382568','7956af'],10,6)
    piece('Paw',f)
    f=Form()
    oval(f,pt(0,-.297,.044),.228,.453,.269,violet,16,8,-.153)
    turn(f,pt(.044,-.655,.099),[(-.204,.028,gold[0]),(-.134,.106,gold[1]),(-.044,.133,gold[2]),(.005,.17,gold[1]),(.031,.164,gold[2])],14,axis=Y)
    piece('Boot',f)

def curved(points,k):
    n=len(points)
    i=int(k)
    a,b,c,d=(points[(i+j)%n] for j in (-1,0,1,2))
    t=k-i
    return b+(c-a)*(.5*t)+(a*2-b*5+c*4-d)*(.5*t*t)+(-a+b*3-c*3+d)*(.5*t**3)

def wing(high):
    f=Form()
    # Clockwise fan. The perimeter, linework, pearls and subdivisions
    # share the same convex airfoil instead of hovering on a flat plane.
    outline=[(-.235,.129),(-.077,1.095),(.83,1.54),(1.905,1.997),(2.96,2.313),(3.709,2.292),
             (3.587,1.487),(3.271,.893),(2.519,.285),(1.792,.068),(.811,-.009)] if high else [
             (-.23,.128),(.771,.273),(1.73,.088),(2.427,-.569),(2.552,-.919),
             (2.19,-1.06),(2.053,-1.642),(2.145,-2.149),(1.646,-1.891),(1.144,-1.526),
             (.84,-1.644),(.676,-2.004),(.457,-1.479),(.145,-.83)]
    hub=pt(1.021,.659,.068) if high else pt(.948,-.559,.091)
    ring=[pt(x,y,-.139-.037*x+.045*sin(x*1.3+y)) for x,y in outline]
    n=5*len(ring)
    def uv(i,r):
        p=hub.lerp(curved(ring,i/5),r)
        p+=Z*(.182*sin(pi*r)+.006*r*sin(i*tau/5))
        return p
    layers=[]
    positions=(.001,.14,.29,.44,.67,.833,.878,.899,.937,.976,1)
    for radius in positions:
        row=[]
        for i in range(n):
            p=uv(i,radius)
            x,z,y=p
            if radius>.878:
                c={.899:'332460',.937:'4d4485',.976:'26215b',1:'171540'}[radius]
            else:
                # Pigment and vein shadows are baked in the mesh. A second
                # wash of pearl travels across it as the membrane bends.
                tide=sin(i*.537+x*1.13)
                v=1.13-.337*abs(x-1.39)-.32*abs(y-(1.06 if high else -1.224))
                v+=.238*tide+.115*sin(13*i)-.41*radius
                ink='231d72' if high else '332278'
                mid='384fc3' if high else '5856cd'
                c=mix(ink,mid,v*1.93) if v<.51 else mix(mid,'5beafd',v*1.84-.92)
                if not high:c=mix(c,'bd81fb',max(0,1-abs(y+.659)*1.64)*.72)
                if i%5==0:c=mix(c,'142463',.32)
                if radius==.878:c=mix(c,'211043',.48)
            row.append((p,c))
        layers.append(row)
    grid(f,layers,True)
    # Project both faces of the eyespot onto the actual quads. Solid
    # diamonds on a flat plane cut the cloth on the outer shoulder.
    surface=BVHTree.FromPolygons(f.v,f.f)
    def cloth(p):
        at=surface.ray_cast(p+Z*2,-Z,4)[0]
        return at if at is not None else p
    for r,size,col in [(1,.023,gilt),(.885,.014,gold)]:
        cord(f,[uv(i,r) for i in range(n)],size,col,-Z,n=5,loop=True)
    for i in range(0,n,5):
        line=[uv(i,r) for r in positions[:7]]
        cord(f,line,[.022-.009*j/6 for j in range(7)],['503561','733d53','f1ba70'],-Z,6)
        if i%10==0:
            twig=[cloth(uv(i+2.56*j/6,.44+.438*j/6)) for j in range(7)]
            cord(f,twig,.01,['70456d','60385a','d89367'],-Z,4)
    for i in range(1,n,2):
        dot=uv(i,.938)
        s=.061 if i%6==3 else .034
        oval(f,dot+Z*.012,s*.842,s,.038,petal,6,4,-.35)
    # Large turquoise diamond eyespot set in the wider outer panel.
    c=pt(2.174,1.123,0) if high else pt(1.493,-.83,0)
    start=len(f.v)
    r=.526 if high else .302
    turn(f,c,[(-.105,r*.71,'30154c'),(-.098,r*.946,'d39240'),(-.062,r*1.05,'3b1b61'),
              (.028,r*1.05,'421b55'),(.051,r*1.01,'ffb642'),(.063,r*.861,'2b1a56')],4)
    turn(f,c,[(-.144,r*.06,'acfbff'),(-.119,r*.49,'29a4d8'),(-.1,r*.6,'eeab48')],4)
    crystal(f,c+Z*.119,r*.721,r*.739,r*.294,blue)
    for k in range(start,len(f.v)):
        x,z,y=f.v[k]
        f.v[k]=tuple(cloth(pt(x,y,0))-Z*z)
    return piece('Fore' if high else 'Hind',f)

def amber():
    f=Form()
    # Golden corolla. Socket tips never intersect the floating crystal.
    for s in (-1,1):
        line=[pt(s*(.035+.394*t*t),-.695+.324*t+.041*sin(t*tau-.29),.051-.049*t)
              for t in (i/14 for i in range(15))]
        cord(f,line,[.027+.049*sin(i*pi/14) for i in range(15)],gold,-Z,n=7)
        cord(f,[p+Z*.058 for p in line],.021,'fff0ac',Z,5)
    crystal(f,pt(0,-.715,0),.1,.129,.112,gilt)
    piece('Socket',f)
    f=Form()
    # Eight-sided amber double pyramid. Each pair of facets has its own
    # honey-coloured reflection. A little branching snow fern sits in front.
    for i in range(8):
        a=i*tau/8;b=a+tau/8
        p=pt(.327*sin(a),.019,.277*cos(a))
        q=pt(.327*sin(b),.019,.277*cos(b))
        base=[pt(0,-.504,0),p,q,pt(0,.544,0)]
        cols=['ffda50',['fff4a6','ff8716','ea5520','ffe464'][i%4],
              ['ff9513','ffda62','ffc654','ffc120'][i%4],'fff2b0']
        f.part(base,[(0,2,1),(1,2,3)],cols)
        cord(f,[base[0],p,base[3]],[.009,.014,.011],gilt,p.normalized().cross(Y),4)
    def ice(x,y):
        return pt(x,y,.31*(1-abs(y-.02)*1.91)-abs(x)*.28)
    cord(f,[ice(0,t) for t in (-.368,0,.04,.41)],.013,'fffdd5',Z,5)
    for s in (-1,1):
        for j in range(4):
            y=-.3+j*.141
            x=s*(.15-.027*j)
            cord(f,[ice(0,y),ice(.41*x,y+.084),ice(x,y+.144)],[.009,.013,.003],'fff8c0',Z,4)
    piece('Amber',f)

head()
glance()
antenna()
body()
wing(True)
wing(False)
amber()
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'lumira.glb'),export_format='GLB',
    export_yup=True,export_vertex_color='ACTIVE',export_materials='EXPORT',
    export_normals=True,export_texcoords=False,export_animations=False,
    export_cameras=False,export_lights=False)

# Assemble from the same 12 joints as the web rig, with real mirrored pivots.
# Open eyes remain available in the outliner for the waking pose.
scene=bpy.context.scene
moth=bpy.data.objects.new('루미라',None)
bpy.context.collection.objects.link(moth)
moth.location=pt(0,2.7,0)
moth['study']='lumira-study.png'
moth['webForward']='+Z'
for key in ('Body','Collar','Head'):
    objects[key].parent=moth
objects['Head'].location=pt(0,.238,.351)
for key,x,y,z in [('Lid',.368,.058,.855),('Eye',.368,.058,.855),('Fern',.19,.811,.115),
                  ('Boot',.34,-1.04,.193),('Paw',.696,-.794,.798),('Fore',.34,-.39,-.221),
                  ('Hind',.34,-.382,-.30),('Socket',.642,2.33,.26),('Amber',.642,2.33,.26)]:
    for s in [1,-1]:
        obj=objects[key]
        if s<0:
            obj=obj.copy()
            bpy.context.collection.objects.link(obj)
            obj.scale.x=s
        obj.parent=objects['Head'] if key in ('Lid','Eye','Fern') else moth
        obj.location=pt(s*x,y,z)
        if key in ('Lid','Eye'):
            obj.rotation_euler.z=s*.275
        if key=='Eye':
            obj.hide_render=True
            obj.hide_set(True)
        if key in ('Fore','Hind'):
            obj.rotation_euler.z=s*(.18 if key=='Fore' else .29)

for name,x,y,z in [('옆면',13.9,2.79,.177),('활공',6.28,3.71,10.29),('정면',0,2.69,14)]:
    cam=bpy.data.objects.new(name,bpy.data.cameras.new(name))
    bpy.context.collection.objects.link(cam)
    cam.location=pt(x,y,z)
    cam.rotation_euler=(pt(0,2.79,0)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'
    cam.data.ortho_scale=10.29
    scene.camera=cam
scene.render.resolution_x=1600
scene.render.resolution_y=1080
scene.render.resolution_percentage=100
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        s=area.spaces.active
        s.region_3d.view_distance=8.79
        s.region_3d.view_location=pt(0,2.79,0)
        s.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
        s.shading.color_type='VERTEX'
        s.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(atelier/'lumira.blend'))
print('Lumira',sum(len(me.loop_triangles) for me in bpy.data.meshes),'triangles in the library')
