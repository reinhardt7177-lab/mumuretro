"""Three original coast creatures. Edit the standing assembly in wildlife.blend.
blender -b --factory-startup -t 3 --python-exit-code 1 -P tools/build-wildlife.py

Local web pivots are at the joint. All paint is per vertex with no texture maps.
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
from pigment import Form, ORIGIN, UP, unit
from goldsmith import gem, FWD, RIGHT

def q(x,y,z):
    return V((x,-z,y))

def part(f,name,soft=True):
    ob=f.finish(name)
    if soft:
        for poly in ob.data.polygons:
            poly.use_smooth=True
    return ob

def oval(f,p,rx,ry,rz,pig,n=12,rows=6,tilt=0):
    gem(f,p,(rx,rz,ry),pig,n,rows,tilt)

def body(f,levels,n=18):
    """Cross sections of a pear, with a separate colour and forward offset at each level."""
    pts,polys,pigments=[],[],[]
    for j,(y,w,d,z,col) in enumerate(levels):
        for i in range(n):
            t=i*tau/n
            pts.append(q(sin(t)*w,y,z+cos(t)*d))
            pigments.append(col)
            if j:
                k=(j-1)*n
                a=k+i
                b=k+(i+1)%n
                polys.append((a,b,b+n,a+n))
    k=n*(len(levels)-1)
    polys.extend([tuple(range(n-1,-1,-1)),tuple(range(k,k+n))])
    f.part(pts,polys,pigments)

def plume(f,p,to,bend,width,across,lift,colors):
    """Folded rib, rolled edges and a differently lit back."""
    pts,faces,cols=[],[],[]
    ring=[(-1,0),(-.71,.36),(-.08,1),(.08,1),(.71,.36),(1,0),(0,-.51)]
    rows=[(0,.24),(.2,.72),(.44,1),(.72,.77),(.91,.42),(1,.032)]
    for j,(u,w) in enumerate(rows):
        seat=p.lerp(to,u)+bend*(4*u*(1-u))
        for i,(a,b) in enumerate(ring):
            pts.append(seat+(across*(a*width)+lift*b)*w)
            cols.append(colors[2 if j>=4 or b>.93 else 0 if b<.04 or j==0 else 1])
            if j:
                k=(j-1)*7
                h=k+i
                r=k+(i+1)%7
                faces.append((h,r,r+7,h+7))
    f.part(pts,faces,cols)

# Warm glazes and dark crescent rims recur on the pilot's instruments.
night=['150e2e','202546','324772']
cream=['ce7942','ffe0a0','fffde6']
brass=['8c341c','f4a333','fff28b']
rust=['653249','c0512c','ff9251']
jade=['124251','209481','7ce9a8']
moss=['15604c','6baf4c','d4dd52']
peach=['913354','fb6673','ffce9f']
sky=['243163','247ac2','64d6ec']
wool=['90718c','eee8de','ffffeb']
milky=['65589c','a7defd','fcfdff']
brine=['19579f','3fcdd9','b7fff4']
pearl='fffdeb'
rock=['292543','4e626b','83a6a0']

def eye():
    f=Form()
    oval(f,ORIGIN,.079,.137,.054,cream,16,8)
    oval(f,q(.004,.005,.039),.052,.092,.027,night,14,7)
    oval(f,q(-.009,.046,.063),.022,.029,.012,pearl,9,5)
    oval(f,q(.018,-.028,.066),.011,.011,.007,sky[2],7,4)
    part(f,'GleamEye')

def seal(f,o,r):
    f.shaft(o-FWD*r*.32,o,r,r*.95,brass,10)
    f.shaft(o,o+FWD*r*.14,r*.81,r*.74,night,12)
    for s in (RIGHT,UP):
        f.leaf(o-s*r*.72+FWD*r*.2,o+s*r*.72+FWD*r*.2,r*.29,
               s.cross(FWD),brass[1],pearl,FWD*r*.29)

def shield(f,origin,u,v,w,h,depth,colors,steps=7):
    """Convex slate with the light catching only on the chamfer."""
    n=u.cross(v).normalized()
    pts=[origin+n*depth]
    cols=[colors[1]]
    faces=[]
    for j,(radius,z,shade) in enumerate([(.78,.86,1),(.98,.41,2),(1,0,0),(.79,-.71,0)]):
        k=len(pts)
        for i in range(steps):
            a=tau*i/steps+pi/2
            r=radius*(1+.052*sin(31*i))
            pts.append(origin+(u*(cos(a)*w)+v*(sin(a)*h))*r+n*(z*depth))
            cols.append(colors[shade if j!=0 or sin(a)<.5 else 2])
            t=k+(i+1)%steps
            if j:faces.append((k+i-steps,k+i,t,t-steps))
            else:faces.append((0,i+1,t))
    faces.append(tuple(range(len(pts)-1,k-1,-1)))
    f.part(pts,faces,cols)

def mossback():
    f=Form()
    oval(f,q(0,.535,-.163),.626,.476,.663,rust,20,10)
    oval(f,q(0,.49,-.435),.483,.386,.442,cream,18,10)
    for s in (-1,1):
        for i in range(3):
            oval(f,q((.533-.047*i)*s,.61+.060*i,-.506-.075*i),
                 .093-.016*i,.061-.009*i,.073,brass,8,4)
        # A protective ruff which stops short of the amber tail.
        for i in range(4):
            plume(f,q(.49*s,.463,-.077+i*.088),q(.655*s,.247,-.3+i*.145),
                  q(.093*s,.04,0),.118,FWD,RIGHT*.044*s,cream)
    part(f,'MossBody')
    f=Form()
    oval(f,ORIGIN,.19,.158,.244,rust,12,6)
    for i in (-1,0,1):
        oval(f,q(.086*i,-.045,.179-.028*abs(i)),.053,.052,.09,cream,8,4)
    part(f,'MossFoot')

    f=Form()
    # Broad screen of basalt, like the coast basalt over the village.
    oval(f,q(0,.23,-.17),.72,.568,.686,rock,15,7)
    oval(f,q(0,-.042,.389),.47,.229,.184,night,20,8)
    shield(f,q(0,.339,.429),RIGHT,UP+FWD*-.31,.483,.34,.174,rock)
    for s in (-1,1):
        sig=s*RIGHT
        for i in range(3):
            theta=.68+i*.487
            face=FWD*cos(theta)+sig*sin(theta)
            p=q(0,.205,-.149)+face*.639
            shield(f,p,RIGHT*cos(theta)-FWD*(sin(theta)*s),UP,
                   .353,.452-.042*i,.153,rock)
            # Deep copper seams cut across the dark plates.
            f.leaf(p+face*.16-UP*.117,p+face*.16+UP*.172,.035,
                   RIGHT*cos(theta)-FWD*(sin(theta)*s),brass[0],brass[2],face*.028)
        plume(f,q(.024*s,.072,.504),q(.493*s,.222,.418),q(0,.056,.061),
              .094,UP,FWD*.071,rock)
        shield(f,q(.376*s,-.175,.362),RIGHT,UP,.217,.159,.076,rock,6)
    seal(f,q(0,.337,.617),.125)
    part(f,'MossHelm')
    f=Form()
    for x,y,z,r in [(0,.014,0,.51),(.37,-.118,.018,.355),(-.36,-.084,.071,.33),
                     (.115,-.093,-.355,.31),(-.1,.024,.29,.28)]:
        oval(f,q(x,y,z),r,.117,r*.87,moss,11,6)
        for j in range(4):
            a=tau*j/4+x
            tip=RIGHT*cos(a)+FWD*sin(a)
            f.leaf(q(x,y+.05,z),q(x,y+.188,z)+tip*(r*.89),.054,
                   tip.cross(UP),jade[0],moss[2],UP*.025)
    for x,h,z in [(-.237,.284,.01),(.06,.377,-.04),(.288,.177,.058)]:
        p=q(x,h,z)
        f.shaft(q(x,0,z),p,.032,.021,moss,5)
        f.bloom(p,.12,7,cream[0],pearl,brass[1],.88,x*5)
    part(f,'MossGarden')
    f=Form()
    for x,z,h,r in [(-.17,-.21,.36,.144),(.18,.006,.226,.124),(-.28,.045,.192,.089)]:
        f.shaft(q(x,.044,z),q(x,h,z),r*.43,r*.36,cream,7)
        oval(f,q(x,h,z),r,r*.76,r,peach,12,6)
        for i in range(4):
            oval(f,q(x+r*.72*cos(i*pi/2),h+r*.453,z+r*.72*sin(i*pi/2)),
                 r*.145,r*.16,r*.15,pearl,6,4)
    part(f,'MossCaps')
    f=Form()
    # The soft orange end curls toward the sky. No armour behind the shoulders.
    plume(f,ORIGIN,q(0,.283,-.398),q(0,-.106,-.09),.116,RIGHT,FWD*.11,rust)
    oval(f,q(0,.302,-.41),.161,.168,.157,brass,12,7)
    for i in range(5):
        a=tau*i/5
        p=q(0,.306,-.481)
        d=RIGHT*cos(a)+UP*sin(a)
        f.leaf(p,p+d*.236,.081,d.cross(FWD),brass[1],cream[2],-FWD*.058)
    oval(f,q(0,.308,-.545),.09,.09,.047,peach,10,5)
    part(f,'MossTail')

def courier():
    f=Form()
    oval(f,q(0,.551,0),.405,.477,.38,sky,19,10)
    oval(f,q(0,.535,.126),.365,.386,.317,wool,17,9)
    for s in (-1,1):
        # Small articulated feather cuffs above tucked boots.
        oval(f,q(s*.166,.194,.006),.12,.137,.119,night,10,5)
        oval(f,q(s*.166,.103,.069),.113,.074,.165,brass,10,5)
        for i in [-1,0,1]:
            oval(f,q(s*.166+.064*i,.072,.18-.02*abs(i)),.039,.043,.083,brass,6,4)
    # A mailbag and a wax seal on a cross-body strap.
    points=[q(-.27,.769,.289),q(-.161,.662,.398),q(.019,.569,.442),q(.205,.464,.39),q(.336,.368,.25)]
    for i in range(len(points)-1):
        f.shaft(points[i],points[i+1],.041,.043,rust[0],7)
    o=q(.272,.406,.332)
    p=RIGHT*.154
    h=UP*.095
    f.part([o-p-h,o-p+h,o+p+h,o+p-h,o+FWD*.079],
           [(0,3,4),(3,2,4),(2,1,4),(1,0,4),(0,1,2,3)],
           [cream[1],pearl,pearl,cream[1],cream[0]])
    oval(f,o+FWD*.076,.049,.049,.021,peach,9,4)
    part(f,'SkyVest')
    f=Form()
    oval(f,q(0,.066,-.017),.481,.412,.438,sky,21,10)
    for s in (-1,1):
        oval(f,q(.174*s,.017,.265),.261,.275,.172,wool,15,8,tilt=-.22*s)
        oval(f,q(.184*s,.064,.352),.178,.179,.112,night,16,8)
        plume(f,q(.009*s,.19,.373),q(.521*s,.462,-.221),q(.092*s,.112,.04),.125,UP,
              FWD*.067,sky)
        plume(f,q(.008*s,.163,.437),q(.417*s,.227,.256),q(0,.08,.068),.079,UP,FWD*.035,cream)
        for i in (0,1,2):
            plume(f,q(.25*s,-.06+.081*i,.204),q(.532*s,-.267+.128*i,.038),
                  q(.05*s,0,.093),.085,UP,FWD*.037,wool)
    f.shaft(q(0,-.023,.394),q(0,-.141,.548),.108,.008,brass,6)
    seal(f,q(0,.286,.334),.086)
    part(f,'SkyHood')

    f=Form()
    oval(f,q(.143,.026,-.031),.229,.141,.218,sky,11,6)
    for i in range(4):
        plume(f,q(.074,.025,.085-.09*i),q(.62-.055*i,-.068-.095*i,.101-.106*i),
              q(.045,.095,.06),.116,FWD,UP*.065,sky if i!=2 else milky)
    for i in range(3):
        plume(f,q(.013,.054,.138-.151*i),q(.348,.055,.072-.16*i),
              q(0,.076,.042),.078,FWD,UP*.048,cream if i==1 else sky)
    part(f,'SkyWing')

    f=Form()
    for i in range(6):
        plume(f,q(0,0,.114-.071*i),q(.683-.082*i,.108-.115*i,.094-.139*i),
              q(.119,.094,.046),.102,FWD,UP*.062,sky if i%3!=1 else wool)
    part(f,'SkyFinger')
    f=Form()
    for i in range(-2,3):
        plume(f,q(.036*i,0,.045),q(.214*i,.116-.089*abs(i),-.717+.13*abs(i)),
              q(0,.147,-.06),.13,RIGHT,UP*.067,sky if i%2 else wool)
    part(f,'SkyTrain')

def lily():
    f=Form()
    body(f,[(.016,.26,.24,0,sky[0]),(.032,.527,.49,0,sky[1]),(.105,.638,.57,.005,brine[1]),
         (.271,.689,.606,0,brine[0]),(.48,.618,.576,0,brine[1]),(.674,.584,.49,-.017,brine[1]),
         (.793,.485,.421,-.03,brine[2]),(.94,.371,.343,-.04,brine[1]),
         (1.132,.273,.226,-.062,brine[2]),(1.20,.058,.04,-.066,pearl)],24)
    part(f,'Pool')
    f=Form()
    # The pad has a radial notch and individual raised veins.
    pts=[q(0,.061,0)]
    cols=[moss[1]]
    faces=[]
    for i in range(17):
        a=.421+i*(tau-.526)/16
        p=q(.421*sin(a),.036+.026*cos(a*4),.37*cos(a))
        pts.append(p)
        cols.append(moss[1 if i%2 else 2])
        if i:faces.append((0,i,i+1))
        if i%2==0:f.shaft(pts[0],p+UP*.009,.011,.004,moss[0],4)
    f.part(pts,faces,cols)
    for i in range(11):
        a=i*tau/11
        d=RIGHT*sin(a)+FWD*cos(a)
        plume(f,q(0,.06,-.052),q(0,.284 if i%2 else .167,-.06)+d*(.159 if i%2 else .277),
              -UP*.063,.087,d.cross(UP),UP*.043,peach)
    oval(f,q(0,.179,-.06),.104,.117,.108,brass,12,7)
    part(f,'PoolLotus')

    f=Form()
    # A bright tiny fish navigates inside the clear body.
    oval(f,ORIGIN,.151,.091,.073,brass,14,7)
    oval(f,q(.087,.029,.058),.024,.031,.017,night,7,5)
    for s in (-1,1):
        plume(f,q(-.093,0,0),q(-.25,s*.114,-.032),UP*s*.026,.06,UP,FWD*.028,peach)
        plume(f,q(.015,-.018,s*.052),q(-.079,-.08,s*.102),q(0,.014,0),.033,UP,FWD*s*.014,rust)
    for x,y,z,r in [(.193,.091,.01,.033),(.227,.196,-.085,.061),(.126,.251,-.12,.025),(-.21,.234,.079,.028)]:
        oval(f,q(x,y,z),r,r,r,milky,7,5)
    part(f,'PoolFish')

    f=Form()
    oval(f,q(.093,.003,0),.172,.161,.14,brine,10,6)
    for i in range(3):
        oval(f,q(.166+.049*i,.097+.059*i,0),.062,.076,.062,brine,8,5)
    part(f,'PoolFin')
    f=Form()
    for s in (-1,1):
        oval(f,q(.356*s,.554,.455),.069,.021,.015,peach,9,4)
        for k in range(2):
            oval(f,q(s*(.278+.074*k),.837-.079*k,.342),.066-.02*k,.033-.012*k,.031,milky,8,4,-.72*s)
        f.shaft(q(0,.536,.561),q(.069*s,.568,.56),.013,.007,night[1],6)
    part(f,'PoolSmile')
    f=Form()
    for i in range(11):
        a=tau*(i+.5)/11
        d=RIGHT*sin(a)+FWD*cos(a)
        p=d*.581
        height=.39+.42*(.5+.5*sin(93*i))*(1-.64*max(0,cos(a)))
        # Jagged facets, with bright caps. Keep the eyes above the near lip.
        ring=[p+q(0,.071,0)+q(.162*sin(a+k*tau/5),0,.161*cos(a+k*tau/5)) for k in range(5)]
        shoulder=[x+d*.042+UP*height*.61 for x in ring]
        tip=p+UP*height+d*.152
        pts=ring+shoulder+[tip]
        polys=[(k,(k+1)%5,5+(k+1)%5,5+k) for k in range(5)]+[(5+k,5+(k+1)%5,10) for k in range(5)]
        f.part(pts,polys,[brine[0]]*5+[milky[1],brine[2],milky[1],brine[1],milky[1],pearl])
    part(f,'PoolIce',False)

eye()
mossback()
courier()
lily()
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'wildlife.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_materials='EXPORT',export_normals=True,export_texcoords=False,
    export_animations=False,export_cameras=False,export_lights=False)

# Assemble editable hierarchies after exporting the untransformed local parts.
used=set()
def mount(key,parent,x,y,z,mirror=1):
    src=bpy.data.objects[key]
    if key not in used:
        obj=src
        used.add(key)
    else:
        obj=src.copy()
        bpy.context.collection.objects.link(obj)
    obj.parent=parent
    obj.location=q(x,y,z)
    obj.scale=(mirror,1,1)
    return obj

badger=mount('MossBody',None,-2.8,0,0)
helmet=mount('MossHelm',badger,0,.571,.109)
mount('MossGarden',helmet,0,.741,-.125)
caps=mount('MossCaps',helmet,0,.741,-.125)
mount('MossTail',badger,0,.442,-.68)
owl=mount('SkyVest',None,0,.68,0)
head=mount('SkyHood',owl,0,.954,.075)
mount('SkyTrain',owl,0,.448,-.266)
dew=mount('Pool',None,2.74,0,0)
dew.display_type="WIRE"
mount('PoolLotus',dew,0,1.132,-.065)
mount('PoolSmile',dew,0,0,0)
mount('PoolFish',dew,0,.402,.182)
glaze=mount('PoolIce',dew,0,0,0)
glaze.hide_set(True)
for s in (-1,1):
    mount('GleamEye',helmet,s*.178,-.043,.562,s)
    for z in [.265,-.375]:
        mount('MossFoot',badger,s*.397,.158,z,s)
    wing=mount('SkyWing',owl,s*.328,.786,-.03,s)
    mount('SkyFinger',wing,.424,.014,-.035)
    mount('GleamEye',head,s*.184,.065,.459,s)
    mount('PoolFin',dew,s*.536,.354,.039,s)
    mount('GleamEye',dew,s*.189,.646,.484,s)
assert len(used)==18 and all(o.data.name in used for o in bpy.data.objects), sorted(used)
bpy.ops.wm.save_as_mainfile(filepath=str(studio/'wildlife.blend'))
