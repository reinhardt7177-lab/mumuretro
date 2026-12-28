"""Weapons for the tide pilot. Grip-space +Z in the game, -Y in Blender.
blender -b --factory-startup -t 3 --python-exit-code 1 -P tools/build-armory.py
"""
import bpy, pathlib, sys
from math import sin, cos, pi, tau
from mathutils import Vector as V

root = pathlib.Path(__file__).resolve().parent.parent
studio = root/'art'/'wind-post'
# Keep the earlier edit scene. A staging directory also supports building
# a candidate without replacing the web file before the gameplay checks.
params = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
stage = pathlib.Path(params[0]) if params else None
if stage is not None:
    stage.mkdir(exist_ok=True,parents=True)
web = stage if stage is not None else root/'assets'/'v2'
edit = stage if stage is not None else studio
sys.path.insert(0, str(studio))
sys.dont_write_bytecode = True
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
from pigment import Form, ORIGIN, UP, linear
from goldsmith import gem, FWD, RIGHT

navy=['101b35','203b57','378891']
gilt=['73361b','cd832f','ffd884']
light=['efaf41','ffe4a2','fffdea']
ice=['224e9b','3ac9dd','c6fff7']
saffron=['d4471e','ff952b','ffed91']
jade=['103554','127681','66e4b0']
plum=['361456','963ec1','f19aff']
rose=['982482','fc81cd','ffdfab']
leather=['371e25','673334','a05b39']
# Surface response is stored in the spare channel of the existing opaque
# vertex colours. This keeps the same seven pieces, with no texture reads
# or additional draw calls. Always leave the shared pigment material opaque.
finish_by_color = {linear(c): gloss for palette, gloss in
                   ((leather,.12), (navy,.31), (jade,.39), (plum,.56),
                    (rose,.61), (saffron,.64), (ice,.72), (gilt,1.), (light,.95))
                   for c in palette}


class Instrument(Form):
    def __init__(self):
        super().__init__()
        self.smooth = set()
        self.cuts = set()

    def round_sides(self, vertex_count, face_count, corners=()):
        # Keep the cap normals and the hard shoulders of a turned part.
        self.smooth.update(range(len(self.f)-face_count,len(self.f)-2))
        offset = len(self.v)-vertex_count
        for i, j in corners:
            self.cuts.add(tuple(sorted((i+offset,j+offset))))

    def finish(self, name):
        obj = super().finish(name)
        mesh = obj.data
        for i in self.smooth:
            mesh.polygons[i].use_smooth = True
        for e in mesh.edges:
            if e.key in self.cuts:
                e.use_edge_sharp = True
        tint = mesh.color_attributes['Pigment']
        for slot, color in zip(tint.data,self.c):
            slot.color = (*color,finish_by_color.get(color,.82))
        mesh.update()
        return obj

def xyz(x,y,z):
    return RIGHT*x+UP*y+FWD*z

def tube(f,pts,width,colors,faces=6):
    # One rail per inlay. Transport the section across each bend so there
    # are no slits between cylinders, including at the compass ring splice.
    loop=(pts[0]-pts[-1]).length<1e-6
    if loop:
        pts=pts[:-1]
    seg=[(b-a).normalized() for a,b in zip(pts,pts[1:]+pts[:1])]
    seed=seg[0].cross(seg[1])
    u=seed.normalized() if seed.length>1e-5 else seg[0].orthogonal().normalized()
    vertices,quads,tints=[],[],[]
    for j,p in enumerate(pts):
        if not loop and j==0:
            axis=seg[0]
        elif not loop and j==len(pts)-1:
            axis=seg[j-1]
        else:
            axis=(seg[j-1]+seg[j]).normalized()
        u=(u-axis*u.dot(axis)).normalized()
        v=axis.cross(u)
        for i in range(faces):
            a=tau*i/faces
            vertices.append(p+width*(u*cos(a)+v*sin(a)))
            # Do not alternate highlight and shadow along the length.
            # A closed ring has continuous colour through the last segment.
            tints.append(colors[0 if loop else round(j*(len(colors)-1)/(len(pts)-1))])
            if loop or j:
                k=j*faces+i
                m=j*faces+(i+1)%faces
                quads.append(((k-faces)%(len(pts)*faces),(m-faces)%(len(pts)*faces),m,k))
    if not loop:
        quads.extend([tuple(reversed(range(faces))),tuple(range(len(vertices)-faces,len(vertices)))])
    f.part(vertices,quads,tints)
    # A closed rail has no flat end caps.
    if loop:
        f.smooth.update(range(len(f.f)-len(quads),len(f.f)))
    else:
        f.round_sides(len(vertices),len(quads))


def saddle(f):
    # Stationary fore-end below the three spinning chambers. Measurements
    # are taken at full recoil and the lowest/highest playable line of aim.
    sections=[(.089,-.046,-.028,.010),(.122,-.043,-.020,.018),
              (.152,-.032,-.016,.024),(.172,-.023,-.016,.029),
              (.213,-.023,-.016,.027),(.251,-.019,-.015,.011)]
    points,faces,colors=[],[],[]
    for j,(z,bottom,top,w) in enumerate(sections):
        for i,(u,v,shade) in enumerate([(-1,.54,gilt[1]),(-.77,.14,leather[2]),
                (0,0,leather[0]),(.77,.14,leather[2]),(1,.54,gilt[1]),
                (.88,1,gilt[2]),(-.88,1,gilt[2])]):
            points.append(xyz(u*w,bottom+(top-bottom)*v,z))
            colors.append(shade if j not in (0,5) else gilt[1])
            if j:
                k,m=j*7+i,j*7+(i+1)%7
                faces.append((k-7,m-7,m,k))
    faces.extend([tuple(reversed(range(7))),tuple(range(len(points)-7,len(points)))])
    f.part(points,faces,colors)

def turn(f,c,rings,n=12,axis=FWD,dx=RIGHT,lower=1.):
    dy=axis.cross(dx)
    pts,cols,faces=[],[],[]
    for j,(z,rad,col) in enumerate(rings):
        for i in range(n):
            a=(i+.5)*tau/n
            sy=sin(a)
            pts.append(c+axis*z+rad*(dx*cos(a)+dy*(sy if sy>=0 else sy*lower)))
            cols.append(col)
            k=j*n+i;l=j*n+(i+1)%n
            if j: faces.append((k-n,l-n,l,k))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
    f.part(pts,faces,cols)
    cuts=[]
    for j in range(1,len(rings)-1):
        a,b,d=(V((z,r)) for z,r,_ in rings[j-1:j+2])
        if (b-a).angle(d-b,0)>.61:
            cuts.extend((j*n+i,j*n+(i+1)%n) for i in range(n))
    f.round_sides(len(pts),len(faces),cuts)

def panel(f,rows):
    # Forged cross-sections, independent crest, fuller and honed edge.
    pts,faces,cols=[],[],[]
    for j,(p,side,top,palette) in enumerate(rows):
        knots=[(-1,0,2),(-.76,.62,1),(-.22,.89,0),(0,1,1),
               (.22,.89,0),(.76,.62,1),(1,0,2),(.63,-.74,0),(0,-1,1),(-.63,-.74,0)]
        n=len(knots)
        for i,(u,v,h) in enumerate(knots):
            pts.append(p+side*u+top*v);cols.append(palette[h])
            k=j*n+i;l=j*n+(i+1)%n
            if j: faces.append((k-n,k,l,l-n))
    faces.extend([tuple(range(n)),tuple(reversed(range(len(pts)-n,len(pts))))])
    f.part(pts,faces,cols)
    # Continuous light along the blade, crisp facets across the fuller.
    f.round_sides(len(pts),len(faces),((i,i+n) for i in range(len(pts)-n)))

def moon():
    f=Instrument()
    # 80% mount scale. The gloved hand has a 31–38 mm interior diameter.
    # Keep the established pommel, guard, blade and trail endpoints.
    turn(f,ORIGIN,[(-.232,.01,gilt[1]),(-.196,.062,light[0]),(-.151,.054,gilt[0]),
           (-.137,.022,navy[2]),(-.083,.018,navy[0]),(.079,.019,navy[1]),
           (.104,.023,gilt[1]),(.128,.069,gilt[2]),(.174,.068,gilt[0])],9)
    for i in range(7):
        z=-.134+i*.033
        r=[.024,.022,.018,.017,.019,.021,.023][i]
        turn(f,ORIGIN,[(z,r,navy[0]),(z+.014,r+.002,jade[1]),
                       (z+.025,r+.002,navy[1]),(z+.031,r,navy[0])],7)
    for z in (-.135,.091):
        turn(f,ORIGIN,[(z,.021,gilt[0]),(z+.005,.026,gilt[2]),(z+.008,.024,gilt[1])],8)
    gem(f,FWD*(-.211),(.034,.064,.034),ice,8,4)
    # A curved upper blade with a pearl bevel and a deeply tinted root.
    shape=[(.15,0,.068,.033,navy),(.28,0,.112,.042,jade),(.37,.002,.088,.038,navy),
           (.62,.009,.076,.031,['137dae','60eafe','fdffff']),
           (1.04,.018,.084,.024,['3abfd9','8afff9','ffffff']),
           (1.27,.038,.077,.021,ice),(1.38,.069,.049,.014,ice),(1.53,.124,.002,.002,light)]
    panel(f,[(xyz(x,0,z),RIGHT*r,UP*t,c) for z,x,r,t,c in shape])
    for s in [-1,1]:
        # Swept guard with enamel inlay and two turned-up wings.
        rail=[(0,.19,.079),(.092,.212,.061),(.19,.26,.037),(.288,.35,.023),(.304,.412,.001)]
        panel(f,[(xyz(x*s,0,z),FWD*r,UP*(.62*r),gilt if x<.28 else light) for x,z,r in rail])
        for face in [-1,1]:
            tube(f,[xyz(x*s,face*.64*r,z) for x,z,r in rail[:-1]],.012,[navy[1],jade[1],ice[2]],5)
            tube(f,[xyz(.048*s,face*.027,.32),xyz(.052*s,face*.026,.371),
                    xyz(.013*s,face*.038,.451)],.007,[gilt[2],light[1]],4)
        gem(f,xyz(.183*s,0,.255),(.034,.044,.037),ice,6,4)
        f.leaf(xyz(.082*s,0,.215),xyz(.204*s,0,.126),.031,FWD,navy[1],light[0],UP*.027)
        # Intentional open circle with a compass crystal suspended over the guard.
        c=xyz(0,.048*s,.245)
        tube(f,[c+(RIGHT*cos(tau*i/16)+FWD*sin(tau*i/16))*.098 for i in range(17)],.014,[gilt[1],gilt[2]],5)
        gem(f,c,(.061,.102,.047),ice,6,4)
        gem(f,c+UP*(s*.047),(.019,.058,.009),light,4,4)
        tube(f,[xyz(.002,s*.039,.45),xyz(.018,s*.027,1.04),xyz(.076,s*.013,1.387)],
             .006,[light[1],ice[2]],4)
    return f.finish('TideSabre')

def flare():
    f=Instrument()
    # The handle centre, the moving trigger and the contact on the
    # undercarriage are measured in the navigator's aiming pose.
    heel=xyz(0,-.154,-.035)
    axis=xyz(0,.975,.223).normalized()
    turn(f,heel,[(-.029,.044,gilt[0]),(-.016,.052,gilt[2]),(.013,.052,gilt[1]),
                 (.04,.029,navy[0]),(.106,.016,leather[1]),(.191,.017,leather[1]),
                 (.209,.021,navy[0]),(.243,.038,gilt[1])],10,axis)
    for i in range(6):
        t=.036+.026*i
        r=[.03,.025,.02,.018,.019,.019][i]
        turn(f,heel,[(t,r,leather[0]),(t+.017,r+.002,leather[2]),
                     (t+.024,r,leather[0])],9,axis)
    gem(f,heel-UP*.024,(.021,.029,.017),saffron,6,4)
    # Oval underside clears the thumb web without moving the sightline.
    center=UP*.125
    turn(f,center,[(-.172,.019,gilt[1]),(-.133,.063,gilt[2]),(-.106,.073,navy[2]),
             (-.046,.099,navy[0]),(.031,.089,navy[1]),(.047,.095,gilt[2]),(.058,.095,gilt[0])],lower=.664)
    turn(f,center,[(.053,.046,navy[0]),(.318,.049,gilt[1]),(.398,.051,navy[2])],8)
    # Offset the knuckle bow to the far side of the stock. During a reload
    # the index finger straightens past the trigger on the near side.
    tube(f,[xyz(0,-.064,-.016),xyz(.004,-.067,.054),xyz(.01,-.046,.086),
            xyz(.015,.004,.091),xyz(.019,.024,.084),xyz(.009,.073,.049)],.0054,gilt)
    saddle(f)
    for s in [1,-1]:
        turn(f,xyz(.026*s,.249,.005),[(0,.022,gilt[1]),(.087,.023,navy[2]),
                             (.215,.021,jade[0]),(.33,.027,gilt[2])],7)
        panel(f,[(xyz(x*s,y,z),RIGHT*w,UP*h,c) for x,y,z,w,h,c in [
            (.045,.118,.025,.043,.078,gilt),(.064,.16,-.076,.024,.044,jade),
            (.053,.224,-.147,.015,.025,gilt),(.029,.303,-.192,.002,.004,light)]])
        gem(f,xyz(.083*s,.145,-.012),(.02,.042,.043),gilt,8,4)
        gem(f,xyz(.102*s,.148,-.012),(.017,.032,.031),saffron,6,4)
    frame=f.finish('FlareStock')

    f=Instrument()
    # Local pivot directly under the breech; release returns to zero.
    turn(f,ORIGIN,[(-.013,.012,gilt[0]),(0,.016,gilt[2]),(.013,.012,gilt[1])],8,RIGHT,UP)
    tube(f,[ORIGIN,xyz(0,-.019,.001),xyz(0,-.035,.004),
            xyz(0,-.046,.009)],.0075,[gilt[0],gilt[2],light[0]],7)
    lever=f.finish('FlareTrigger')

    f=Instrument()
    turn(f,ORIGIN,[(-.107,.084,gilt[0]),(-.096,.108,gilt[2]),(-.076,.113,navy[1]),
           (.069,.112,navy[0]),(.087,.117,gilt[2]),(.103,.086,gilt[1])],12)
    for i in range(3):
        a=i*tau/3+pi/2
        normal=RIGHT*cos(a)+UP*sin(a)
        side=RIGHT*sin(a)-UP*cos(a)
        turn(f,normal*.09,[(-.065,.033,gilt[2]),(-.051,.04,gilt[1]),(-.04,.042,saffron[0]),
           (.042,.042,light[1]),(.064,.034,gilt[1])],8)
        other=-normal*.106
        f.leaf(other-FWD*.085,other+FWD*.085,.057,side,gilt[1],light[0],-normal*.022)
        f.leaf(other-FWD*.053-normal*.013,other+FWD*.053-normal*.013,.026,side,ice[2],jade[1],-normal*.025)
    wheel=f.finish('FlareWheel')

    f=Instrument()
    turn(f,ORIGIN,[(.261,.086,gilt[1]),(.295,.093,gilt[2]),(.312,.086,navy[0]),
            (.36,.082,jade[1]),(.418,.069,navy[1]),(.568,.055,navy[0]),
            (.58,.084,gilt[1]),(.608,.073,gilt[2]),(.609,.049,navy[0]),
            (.59,.046,'0b0e24'),(.589,.024,saffron[0])],12)
    for i in range(6):
        a=tau*i/6+pi/2
        n=RIGHT*cos(a)+UP*sin(a)
        tangent=UP*cos(a)-RIGHT*sin(a)
        panel(f,[(n*r+FWD*z,tangent*w,n*h,c) for z,r,w,h,c in [
            (.297,.09,.012,.012,gilt),(.357,.083,.028,.019,gilt),
            (.39,.074,.015,.008,light),(.52,.062,.012,.009,gilt),
            (.607,.079,.016,.012,light),(.682,.108,.001,.001,gilt)]])
        f.leaf(n*.084+FWD*.38,n*.071+FWD*.553,.01,tangent,saffron[0],saffron[2],n*.013)
    gem(f,xyz(0,.105,.53),(.021,.036,.031),saffron,6,4)
    f.shaft(xyz(0,.075,.524),xyz(0,.103,.53),.021,.012,gilt,6)
    muzzle=f.finish('FlareBarrel')
    return frame,wheel,muzzle,lever

def iris():
    # Six copies unfold about the seed. Petals have a shaped golden rim and
    # a deep amethyst facet, open at the tip to hold a pollen crystal.
    f=Instrument()
    panel(f,[(xyz(.022*y,y,z),RIGHT*r,FWD*h,c) for y,z,r,h,c in [
        (0,0,.021,.022,gilt),(.08,.029,.054,.027,plum),(.182,.02,.081,.044,rose),
        (.267,-.029,.042,.018,plum),(.292,-.053,.006,.009,gilt)]])
    for s in [-1,1]:
        tube(f,[xyz(s*x,y,z) for x,y,z in [(.008,.01,.006),(.049,.082,.037),(.077,.177,.03),
                 (.037,.294,-.046),(.005,.357,-.064)]],.007,[gilt[1],gilt[2],light[1],gilt[1]],5)
        f.leaf(xyz(0,.033,.012),xyz(.119*s,.17,.044),.023,RIGHT,gilt[1],rose[1],FWD*.015)
        f.leaf(xyz(0,.077,.025*s+.028),xyz(0,.26,.024*s-.027),
               .025,RIGHT,light[0],rose[2],FWD*(s*.03))
    gem(f,xyz(0,.317,-.048),(.021,.032,.025),rose,6,4)
    petal=f.finish('OrbitPetal')
    f=Instrument()
    gem(f,ORIGIN,(.109,.143,.102),rose,8,6)
    for i in range(6):
        a=i*tau/6
        d=RIGHT*cos(a)+UP*sin(a)
        f.leaf(d*.15,d*.077+FWD*.096,.044,FWD.cross(d),gilt[1],light[2],d*.025)
    gem(f,FWD*.096,(.055,.071,.042),light,6,4)
    return petal,f.finish('OrbitHeart')

blade=moon()
gun,wheel,barrel,lever=flare()
petal,core=iris()
bpy.ops.export_scene.gltf(filepath=str(web/'armory.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_materials='EXPORT',export_normals=True,export_texcoords=False,
    export_animations=False,export_cameras=False,export_lights=False)

# Editable assembly. Keep each local origin usable in both applications.
blade.location=(-.6,.22,0)
gun.location=(0,.18,0)
wheel.parent=barrel.parent=lever.parent=gun
lever.location=xyz(0,.064,.037)
wheel.location=xyz(0,.125,.185)
barrel.location=xyz(0,.125,0)
core.location=(.76,0,0)
for i in range(6):
    if i==0:
        obj=petal
    else:
        obj=petal.copy()
        bpy.context.collection.objects.link(obj)
    obj.parent=core
    a=tau*i/6
    obj.location=xyz(.13*sin(a),.13*cos(a),0)
    obj.rotation_euler=(.33,a,0)
bpy.ops.wm.save_as_mainfile(filepath=str(edit/'armory-v04.blend'))
