"""The keeper of the pass. Export at joint-local origins, then stage in Blender.
blender -b --factory-startup -t 3 --python-exit-code 1 -P tools/build-rime.py
"""
import bpy, pathlib, sys
from math import sin, cos, pi, tau
from mathutils import Vector as V

root = pathlib.Path(__file__).resolve().parent.parent
studio = root/'art'/'wind-post'
sys.path.insert(0, str(studio))
sys.dont_write_bytecode = True
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
from pigment import Form, ORIGIN, UP, unit
from goldsmith import gem, FWD, RIGHT

blue=['14193c','213576','4576ad']
midnight=['13102e','152449','264674']
cobalt=['29347a','3379b2','58d5ef']
mist=['548fcc','9be2f3','fffdf3']
snow=['8cbbd6','ffedc9','fffdee']
brass=['993919','fa9b2e','ffe274']
lemon=['fea32c','fff27f','ffffda']
ice=['326bca','44ceed','c3faff']
frost=['379dcf','91eeff','fbffff']


def at(x,y,z):
    return RIGHT*x+UP*y+FWD*z

def bake(f,name,smooth=True):
    obj=f.finish(name)
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth=True

def curl(f,path,pigments,front=FWD,n=8,squash=1):
    # Tapered, swept profile. Preserve a coherent outside edge through tight curls.
    pts,faces,shades=[],[],[]
    for j,(x,y,z,r) in enumerate(path):
        c=at(x,y,z)
        d=(at(*path[min(j+1,len(path)-1)][:3])-at(*path[max(0,j-1)][:3])).normalized()
        u=d.cross(front).normalized()
        v=d.cross(u)
        palette=pigments[min(j,len(pigments)-1)]
        for i in range(n):
            a=tau*i/n
            pts.append(c+r*(u*cos(a)+v*sin(a)*squash))
            shades.append(palette[0 if sin(a)>.35 else 2 if sin(a)<-.55 else 1])
            k=j*n+i
            h=j*n+(i+1)%n
            if j: faces.append((k-n,h-n,h,k))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
    f.part(pts,faces,shades)

def fang(f,o,end,w,fold,swatch,bend=ORIGIN,side=FWD):
    # Prismatic, slightly asymmetric, in three bands from root to tip.
    d=end-o
    x=d.cross(side).normalized()*w
    z=x.cross(d).normalized()*fold
    pts,colors,faces=[],[],[]
    for j,(v,r) in enumerate(((0,.41),(.39,1),(.72,.76))):
        c=o+d*v+bend*(4*v*(1-v))
        pts.extend([c+r*s for s in (x,z*1.2,-x,-z*.66)])
        colors.extend([swatch[1],swatch[min(2,j+1)],swatch[0 if j<2 else 1],swatch[0]])
        if j:
            for i in range(4):
                a=j*4+i
                b=j*4+(i+1)%4
                faces.append((a-4,a,b,b-4))
    pts.append(end)
    colors.append(swatch[2])
    faces.extend([(0,1,2,3),(8,12,9),(9,12,10),(10,12,11),(11,12,8)])
    f.part(pts,faces,colors)

def star(f,c,w,h,depth,swatch):
    pts=[c+FWD*depth]
    colors=[swatch[2]]
    faces=[]
    for i in range(8):
        a=i*pi/4
        k=.47 if i%2 else 1
        pts.append(c+at(w*k*cos(a),h*k*sin(a),0))
        colors.append(swatch[i%2 if i>3 else 1+i%2])
        faces.append((0,i+1,(i+1)%8+1))
    f.part(pts,faces,colors)

def face():
    f=Form()
    # Head origin is the neck joint at (0, .77, .22). The broad ink face
    # is shared with the tiny bell spirits of the meadow.
    gem(f,at(0,.029,.015),(.561,.46,.521),blue,22,12)
    gem(f,at(0,.009,.235),(.506,.354,.373),midnight,22,12)
    for s in [-1,1]:
        # Double spiral horns with a wide brass root and a pale tip.
        profile=[(.34,.272,.045,.194),(.53,.411,.059,.18),(.62,.445,.08,.176),
                 (.66,.45,.087,.164),(.795,.445,.107,.144),(.908,.351,.14,.133),
                 (.953,.218,.16,.122),(.949,.156,.17,.116),(.936,.10,.17,.108),
                 (.894,.031,.183,.094),(.828,.007,.211,.08),(.752,.024,.274,.07),
                 (.721,.082,.31,.045),(.738,.154,.347,.004)]
        curl(f,[(s*x,y,z,r) for x,y,z,r in profile],
             [midnight,brass,lemon,midnight,blue,blue,cobalt,brass,lemon,midnight,blue,cobalt,ice,snow],FWD,12)
        # Raised bands need split boundaries to retain a crisp reflection.
        for i,r,w in [(1,.184,.026),(2,.177,.015),(6,.126,.019),(8,.115,.014)]:
            o=at(*profile[i][:3]);o.x*=s
            rail=at(*profile[i+1][:3])-at(*profile[i-1][:3]);rail.x*=s;rail.normalize()
            f.shaft(o-rail*w,o,r,r+.008,[brass[1],lemon[1]],12,False)
            f.shaft(o,o+rail*w,r+.008,r,[lemon[1],brass[1]],12,False)
        gem(f,at(.565*s,.415,.25),(.047,.034,.045),ice,8,5)
        gem(f,at(.566*s,.42,.276),(.016,.011,.016),lemon,7,4)
        # Guard whiskers and the white jowl. The eyebrow moves separately.
        for i in range(3):
            x=.52+i*.063
            curl(f,[(.26*s,-.19+i*.088,.263,.146),(.409*s,-.177+i*.065,.27,.139),
                    (x*s,-.186+i*.1,.25,.083),((x+.134)*s,-.104+i*.122,.21,.004)],
                 [cobalt,mist,snow if i==1 else mist,snow],n=7,squash=.76)
        curl(f,[(.261*s,-.091,.43,.053),(.387*s,-.082,.419,.071),(.499*s,-.026,.408,.013)],
             [brass,lemon,brass],n=6,squash=.51)
        gem(f,at(.092*s,-.13,.548),(.124,.091,.094),snow,12,7,-s*.12)
        gem(f,at(.174*s,-.144,.592),(.018,.018,.017),blue,7,4)
        # Two short golden guide rails lead to the North Star.
        curl(f,[(.035*s,.365,.455,.013),(.112*s,.359,.433,.026),
                (.252*s,.336,.364,.034),(.412*s,.299,.286,.009)],[brass,lemon,brass],n=5)
    gem(f,at(0,-.192,.507),(.142,.096,.073),mist,12,6)
    gem(f,at(0,-.069,.63),(.085,.038,.055),midnight,10,6)
    gem(f,at(-.021,-.05,.66),(.025,.008,.012),mist,7,4)
    # The forehead crest remains after the frost falls away.
    gem(f,at(0,.314,.415),(.135,.074,.142),blue,8,6)
    star(f,at(0,.311,.488),.182,.209,.066,brass)
    star(f,at(0,.311,.534),.095,.115,.049,ice)
    star(f,at(-.012,.326,.578),.022,.042,.012,lemon)
    for i in range(-1,2):
        x=i*.126
        curl(f,[(x,.375,.14,.084),(x,.474,.226,.108),(x*1.53,.59-.079*abs(i),.236,.062),
                (x*1.75,.70-.122*abs(i),.141,.008)],[blue,cobalt,ice,mist])
    bake(f,'RimeMask')
    f=Form()
    gem(f,ORIGIN,(.071,.039,.108),['e26516','ffbf39','fff9bd'],12,7)
    gem(f,at(-.007,.008,.034),(.036,.016,.073),midnight,9,6)
    gem(f,at(-.021,.043,.049),(.026,.011,.031),'fffdec',8,5)
    gem(f,at(.022,-.042,.043),(.012,.007,.015),'fffdec',7,4)
    bake(f,'RimeEye')
    f=Form()
    curl(f,[(-.124,-.032,0,.022),(-.047,-.01,.003,.047),(.073,.04,-.031,.062),(.159,.1,-.056,.032),
            (.209,.179,-.106,.004)],[mist,snow,snow,mist,snow],n=8)
    bake(f,'RimeBrow')
    f=Form()
    curl(f,[(-.044,-.06,0,.083),(.065,.058,.008,.141),(.122,.157,.014,.093),
            (.163,.291,-.036,.003)],[midnight,blue,cobalt,mist],n=8,squash=.63)
    fang(f,at(.025,.038,.085),at(.144,.231,.022),.061,.009,['b1514c','fe9370','ffd79d'],at(.002,0,.03))
    bake(f,'RimeEar')

def body():
    f=Form()
    gem(f,at(0,.607,-.204),(.526,.708,.406),blue,19,11)
    for s in [-1,1]:
        gem(f,at(s*.327,.55,-.462),(.236,.318,.332),cobalt,13,8)
        for i in range(5):
            x=(.33+.045*(i%2))*s
            z=.12-i*.107
            h=.45+i*.124
            curl(f,[(x,h,z,.09),(.54*s,h+.023,z-.162,.144),
                    (s*(.701+.105*(i%2)),h+.114,z-.31,.119),
                    (s*(.88-.046*i),h+.265,z-.559,.005)],
                 [midnight,blue if i%2 else cobalt,cobalt,mist if i%2 else ice],n=7,squash=.74)
        # Three locks of white wool on the breast.
        for i in range(3):
            x=s*(.071+i*.144)
            curl(f,[(x,.71,.259,.101),(x*1.27,.502,.366,.135),
                    (x*1.08,.351+i*.034,.49,.081),(x*1.18,.186+i*.075,.52,.005)],[cobalt,mist,snow],n=7)
        curl(f,[(s*.037,.32,.604,.024),(s*.232,.373,.543,.035),
                (s*.48,.495,.355,.052),(s*.531,.702,.121,.049)],[brass,brass,lemon,brass],n=6)
    for i in range(5):
        z=-.116-i*.151
        h=.882-.027*i
        fang(f,at(0,h,z),at(0,h+.293,z-.3),.12,.119,cobalt,at(0,.04,0),RIGHT)
    gem(f,at(0,.308,.585),(.125,.108,.127),brass,12,7)
    star(f,at(0,.313,.694),.062,.079,.026,lemon)
    bake(f,'RimeBody')
    f=Form()
    # Origin at the shoulder, below which the whole paw swings.
    gem(f,at(0,-.147,.016),(.162,.231,.174),blue,11,7)
    gem(f,at(0,-.277,.018),(.169,.177,.058),brass,12,5)
    gem(f,at(0,-.367,.05),(.181,.214,.126),midnight,12,6)
    for i in [-1,0,1]:
        gem(f,at(.102*i,-.403,.206-.029*abs(i)),(.059,.092,.055),mist,8,4)
    gem(f,at(0,-.471,.078),(.121,.153,.022),blue,9,5)
    bake(f,'RimePaw')
    f=Form()
    curl(f,[(0,0,0,.115),(0,-.01,-.193,.089),(.032,.094,-.358,.057),(.058,.294,-.45,.053),
            (.083,.45,-.494,.073),(.113,.527,-.51,.034)],[blue,cobalt,midnight,brass,lemon,cobalt],RIGHT)
    for i in [-1,0,1]:
        curl(f,[(.11,.476,-.515,.03),(.101+i*.051,.556,-.579,.079),
                (.12+i*.094,.731-.048*abs(i),-.568,.061),(.16+i*.116,.826-.045*abs(i),-.451,.003)],
             [cobalt,ice,mist,snow],n=7)
    bake(f,'RimeTail')

def armor():
    # A pair of radiant vanes folds against the neck when it lunges.
    f=Form()
    for i in range(8):
        a=.086+i*.255
        r=(1.073 if i%2==0 else .912)+.118*sin(a)
        start=at(.286*sin(a),.326*cos(a),-.061)
        tip=at(sin(a)*r,cos(a)*r*.893,-.302-.219*(i%2))
        w=.174-.029*(i%2)
        fang(f,start,tip,w,.156,ice if i%2 else frost,at(.032,.045,.117))
        # An interior glint on the long facets.
        fang(f,start.lerp(tip,.39)+FWD*.257,tip+FWD*.023,w*.34,.052,
             frost if i%2 else snow,at(.012,.022,.04))
    for i in range(5):
        a=.285+i*.4
        fang(f,at(.31*sin(a),.288*cos(a),-.183),at(.96*sin(a),.811*cos(a),-.84),
             .167,.153,ice,at(.081,.062,.022))
    bake(f,'RimeVane',False)
    f=Form()
    for i in range(4):
        v=at(cos(tau*i/4),sin(tau*i/4),0)
        fang(f,ORIGIN,v*.122,.049,.039,lemon)
    bake(f,'RimeStar')

def rampart():
    # W=2.7, D=.9, H=1.15, the flat walkable top in gale.js. The crystals
    # grow within that same volume so there is no false lip to snag a boot.
    f=Form()
    def slab(o,w,d,rows):
        outline=[(-.72,1),(.66,1),(1,.67),(1,-.63),(.69,-1),(-.55,-1),(-1,-.64),(-1,.71)]
        pts,faces,cols=[],[],[]
        for j,(h,r,shift,p) in enumerate(rows):
            for i,(x,z) in enumerate(outline):
                k=j*8+i
                l=j*8+(i+1)%8
                pts.append(o+at(x*w*r+shift,h,z*d*r))
                cols.append(p[(i+2*j)%3])
                if j:faces.append((k-8,l-8,l,k))
        faces.extend([tuple(reversed(range(8))),tuple(range(len(pts)-8,len(pts)))])
        f.part(pts,faces,cols)

    slab(ORIGIN,1.317,.351,[(0,1,0,blue),(.46,.994,0,cobalt),(.961,1,0,ice),(1.084,.96,0,frost)])
    for i in range(-4,5):
        x=i*.279
        h=.97+.047*sin(3.2*i+.78)
        k=.031*cos(i*2.43)
        pale=frost if abs(i)%2 else ice
        slab(at(x,0,0),.164,.421-.012*cos(i*1.78),[
            (0,.969,.022,cobalt),(.116,1.033,.018,ice),
            (h*.41,1,k,ice if i%2 else cobalt),(h*.87,1,k,pale),(h,.89,.021,frost)])
    # Snow-shelf cap, at the actual floor height. The blue shapes visible
    # through the front echo the facets of the guardian's ice plates.
    slab(ORIGIN,1.348,.446,[(1.006,.979,0,mist),(1.067,1,0,frost),
                             (1.15,.97,0,['ccecf7','efffff','f9ffff'])])
    for s in [-1,1]:
        for i in range(-4,5):
            x=i*.278+.054
            o=at(x,1.092,s*.422)
            f.leaf(o,o+at(-.052,-.18-.22*abs(sin(i*2.23)),.024*s),.075,RIGHT,'ffffff','50c9f9',FWD*(s*.022))
            if i in [-3,-2,2,3]:
                star(f,at(x,.52+.14*sin(i*2.6),s*.435),.034,.084,.018*s,ice)
        for i in [-1,1]:
            o=at(i*1.127,.056,s*.338)
            fang(f,o,o+at(i*.194,.511,.104*s),.084,.043,frost)
            gem(f,o,(.176,.111,.056),mist,7,4)
        star(f,at(0,.545,.436*s),.352,.362,.02*s,ice)
        star(f,at(0,.545,.455*s),.197,.271,.015*s,frost)
    bake(f,'RimeRampart',False)

body()
face()
armor()
rampart()
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'rime.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_materials='EXPORT',export_normals=True,export_texcoords=False,
    export_animations=False,export_cameras=False,export_lights=False)

def place(label,x,y,z,base='Body',s=1,scale=1,copy=False):
    obj=bpy.data.objects['Rime'+label]
    if copy:
        obj=obj.copy()
        bpy.context.collection.objects.link(obj)
    obj.parent=bpy.data.objects['Rime'+base]
    obj.location=at(s*x,y,z)
    obj.scale=(s*scale,scale,scale)
    return obj

place('Mask',0,.77,.22)
place('Tail',0,.569,-.82)
for s in [1,-1]:
    for label,x,y,z in [('Eye',.19,.046,.566),('Brow',.182,.182,.516),
                        ('Ear',.368,.376,-.083),('Vane',0,.013,-.069)]:
        place(label,x,y,z,'Mask',s,copy=s<0)
    place('Paw',.323,.493,.27,s=s,copy=s<0)
    place('Paw',.332,.449,-.474,s=s,scale=.91,copy=True)
place('Star',0,2.053,0)
bpy.data.objects['RimeRampart'].location=at(-3.12,0,0)
bpy.ops.wm.save_as_mainfile(filepath=str(studio/'rime.blend'))
