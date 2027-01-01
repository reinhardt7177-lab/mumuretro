"""Six working postal instruments and their couriers. Blender 5.2.
Run from the project root. Every GLB node has a gameplay pivot rather than
a display pivot. The .blend assembles the parts AFTER exporting each kit.
The slate relief comes from the existing, editable field study.
"""
import sys
from pathlib import Path
from math import sin, cos, pi, tau, sqrt, atan2
from random import Random
import bpy
from mathutils import Vector

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
import build as b
from build import shaft, rod, part, join, jewel, slab, save, mix

b.OUT=HERE.parents[1]/'tmp/afterglow-raw'
b.OUT.mkdir(exist_ok=True,parents=True)
amber='d59339'
gold='efb747'
shine='ffe29a'
brass='975423'
ink='162338'
steel='385068'
fog='a0b6ba'
chalk='fff1cd'
jade='166770'
sea='239a89'
opal='80ffe1'
scarlet='cf3821'
plum='462345'
coal='271e30'

def box(x,y,z,w,h,d,c,m=0,bevel=.035,cut=.09,a=0):
    """Bevel the eight vertical corners and the two exposed rims."""
    bvl=min(h*.33,w*.09,d*.09,bevel)
    r=min(cut,w*.25,d*.25)
    v=[]
    for t,i in [(-h/2,bvl),(-h/2+bvl,0),(h/2-bvl,0),(h/2,bvl)]:
        u=w/2-i
        e=d/2-i
        j=max(r-i*.42,.001)
        for p,q in [(-u+j,-e),(u-j,-e),(u,-e+j),(u,e-j),(u-j,e),(-u+j,e),(-u,e-j),(-u,-e+j)]:
            v.append((x+cos(a)*p+sin(a)*q,y+t,z+cos(a)*q-sin(a)*p))
    join(v,8,c,m)

def tube(points,r,c,m=1,n=5):
    for a,d in zip(points,points[1:]):
        rod(a,d,r,c,m,n)

def ellipse(x,y,z,rx,ry,rz,c,m=0,n=10,rows=6):
    v=[]
    for j in range(rows+1):
        t=(j/rows-.5)*(pi-.09)
        for i in range(n):
            a=(i+.5)*tau/n
            v.append((x+rx*cos(t)*cos(a),y+ry*sin(t),z+rz*cos(t)*sin(a)))
    join(v,n,c,m)

def hoop(x,y,z,r,w,c,m=1,axis='y',n=32,k=5):
    v=[]
    for i in range(n):
        a=i*tau/n
        for j in range(k):
            t=tau*(j+.5)/k
            u=(r+w*cos(t))*cos(a)
            v1=(r+w*cos(t))*sin(a)
            t1=w*sin(t)
            p,q,s=(u,t1,v1) if axis=='y' else (t1,u,v1) if axis=='x' else (u,v1,t1)
            v.append((x+p,y+q,z+s))
    part(v,[(i*k+j,i*k+(j+1)%k,((i+1)%n)*k+(j+1)%k,((i+1)%n)*k+j) for i in range(n) for j in range(k)],c,m)

def vane(start,end,rise,width,c,m=0,bend=0,axis=(0,1,0),n=6):
    """Convex, folded, tapered feather/petal. Return the midrib for gilding."""
    u,v=Vector(start),Vector(end)
    a=Vector(axis)
    t=(v-u).normalized()
    s=t.cross(a).normalized()
    normal=s.cross(t)
    out=[]
    ridge=[]
    for j in range(n+1):
        d=j/n
        w=sin(pi*(.01+.98*d))**.72
        center=u.lerp(v,d)+normal*(rise*w)+s*(bend*w)
        for side,fold in [(-1,0),(0,.32),(1,0),(0,-.18)]:
            out.append(center+(s*side+normal*fold)*width*w)
        ridge.append(center+normal*width*w*.32)
    join(out,4,c,m)
    return ridge

def compass(x,y,z,r,tone=opal):
    shaft(x,z,[(y,r),(y+.03,r),(y+.046,r*.94)],brass,24,1)
    shaft(x,z,[(y+.045,r*.92),(y+.052,r*.92)],ink,24)
    hoop(x,y+.053,z,r*.82,.015,shine,n=24)
    for i in range(8):
        a=i*pi/4
        u=sin(a)
        w=cos(a)
        s=r*(.62 if i%2 else .93)
        for side,c in [(-1,amber),(1,shine)]:
            trip=[(0,0),(side*.14*r*w+.21*r*u,-side*.14*r*u+.21*r*w),(s*u,s*w)]
            join([(x+p,t,z+q) for t in [y+.051,y+.065] for p,q in trip],3,c,1)
    jewel(x,y+.084,z,r*.2,.065,r*.2,tone,2)

def glyph(x,y,z,r,c,side=1):
    """Raised eight-pointed postal seal on a vertical surface facing Z."""
    rod((x,y,z),(x,y,z+.024*side),r,ink,0,14)
    hoop(x,y,z+.023*side,r,.014,gold,axis='z',n=16)
    for i in range(8):
        a=i*pi/4
        q=r*(.93 if i%2==0 else .58)
        o=z+.027*side
        rod((x,y,o),(x+q*sin(a),y+q*cos(a),o),r*.155,shine if i%2==0 else gold,1,4,.006)
    jewel(x,y,z+.06*side,r*.23,.23*r,.057,c,2)

def courier(index):
    """A fork-tailed swallow carrying a folded letter, negative Z forward."""
    dark,main,flash,gem=[
        ('105043','2e9c6a','ffaa34','adff96'),
        ('2b2254','6752ac','91a7ff','89faff'),
        ('612d20','cf5333','ffca43','aaffcc'),
        ('173464','1885d1','7be9ff','cefff6'),
        ('5e2138','b4261e','fa7525','fff87a'),
        ('302454','874080','ffa5d8','fbeba1')][index]
    ellipse(0,.02,0,.165,.18,.43,dark,0,12,8)
    ellipse(0,-.045,-.07,.138,.158,.312,chalk,0,10)
    ellipse(0,.108,-.322,.16,.151,.185,main,0,12)
    rod((0,.069,-.414),(0,.061,-.637),.081,gold,1,6,.008)
    ellipse(0,.012,-.333,.115,.09,.121,flash)
    for s in [-1,1]:
        ellipse(s*.129,.135,-.413,.036,.044,.035,ink,0,7,4)
        jewel(s*.15,.15,-.43,.014,.017,.019,shine,2)
        vane((s*.031,.22,-.33),(s*.09,.32,-.104+index*.022),.025,.048,flash,1)
        # Six pen-feathers tucked under three rows of overlapping coverts.
        for i in range(6):
            x=1.24-.126*i
            z=-.036+.143*i
            root=(s*(.077+.012*i),.047,-.238+.061*i)
            mid=vane(root,(s*x,.202+.071*cos(i*.62),z),.057,.125-.01*i,
                     [dark,main,main,dark,main,dark][i],0,.044*s)
            tube(mid[2:5],.009,flash,1,4)
        for j in range(4):
            vane((s*.063,.093,-.256+.047*j),(s*(.96-.151*j),.332,.007+.118*j),
                 .033,.088,flash if j==0 else main,1,.045*s)
        vane((s*.074,.146,-.22),(s*.62,.284,-.064),.065,.082,gold,1)
        vane((s*.039,-.012,.128),(s*(.46+.043*(index%3)),.066,.998+.08*(index%2)),
             .067,.108,main,0,.063*s)
        vane((s*.012,.017,.151),(s*.244,.106,.74),.07,.089,flash,1,.038*s)
        jewel(s*.395,.122,.866,.042,.055,.088,gem,2)
    box(0,-.165,-.034,.302,.062,.215,chalk,0,.009,.015)
    slab(0,-.166,-.034,.052,.07,.22,scarlet)
    jewel(0,-.205,-.034,.05,.028,.045,gold)
    jewel(0,.206,-.02,.082,.049,.13,gem,2)
    save('Courier')

def balance():
    """A long scale from the mail quay. The three sockets are in world order."""
    rng=Random(6894)
    box(0,-.97,.7,4.32,1.72,9.95,'566050',0,.16,.34)
    box(0,-.235,.7,4.39,.22,10,jade,1,.043,.24)
    box(0,-.165,.7,4.4,.059,10.005,amber,1,.016,.24)
    for i in range(4):
        for j in range(9):
            x=(i-1.5)*1.054
            z=.7+(j-4)*1.08
            c=['c8bc90','b8b798','d9cdab','bdbb94','aeaa8b'][rng.randrange(5)]
            box(x,-.084,z,1.04,.165,1.064,c,0,.033,.061)
            if i in (0,3):
                side=-1 if i==0 else 1
                slab(x+side*.425,.003,z,.055,.008,1.07,jade)
                jewel(x+side*.425,.013,z,.081,.021,.11,amber)
    for side in [-1,1]:
        for i in range(13):
            z=-3.78+i*.746
            box(side*2.04,-.741,z,.37,.83,.689,'79866e',0,.065,.08)
            if not i%3:
                box(side*2.043,-.39,z,.388,.217,.702,jade)
                jewel(side*2.234,-.39,z,.063,.14,.14,gold)
        for j in range(6):
            z=rng.uniform(-3.75,5.25)
            ellipse(side*2,-1.24,z,.521,.47,.69,'8b906d',0,6,4)
        for j,z in enumerate((2.2,.2,-1.8)):
            x=side*.952
            box(x,.011,z,.634,.049,.284,jade,0,.009,.048)
            for k in range(j+1):
                jewel(x+side*(k-j*.5)*.149,.038,z,.064,.013,.115,shine,2)
        # Quill flourishes along the travel of the pin.
        for j in range(18):
            z=-2.41+j*.296
            slab(side*1.33,.009,z,.063,.015,.031,brass)
    save('Pavement')
    box(0,-.134,0,1.135,.224,7,'4a3029',0,.055,.2)
    box(0,-.14,0,1.153,.107,6.98,jade,0,.014,.2)
    for j in range(13):
        z=(j-6)*.497
        box(0,-.031,z,1.055,.068,.487,['bf7839','d8964e','c9904d'][j%3],0,.017,.036)
        for x in (-.367,.367):
            shaft(x,z,[(-.003,.036),(.014,.033)],brass,6,1)
        if j!=6:slab(0,.007,z,.39,.014,.048,shine)
    for side in [-1,1]:
        for i in range(15):
            z=(i-7)*.416
            jewel(side*.58,-.14,z,.018,.048,.084,shine)
        box(0,-.106,side*3.302,1.193,.282,.332,amber,1,.029,.093)
        box(0,-.095,side*3.302,1.204,.293,.139,jade,1,.025,.061)
        for x in [-.528,.528]:
            rod((x,-.012,-3.16),(x,-.012,3.16),.029,gold,1,6)
    compass(0,-.039,0,.332)
    # Laminated tongue under the spherical weight. Never extends the
    # far walking edge of the scale, the changing angle belongs to Beam.
    box(0,-.142,3.751,.773,.197,.79,brass,1,.059,.101)
    box(0,-.076,3.772,.578,.061,.719,jade)
    save('Beam')
    # The fulcrum rides just under the centre of the movable beam.
    box(0,.094,0,1.572,.183,.778,jade,0,.045,.136)
    for s in [-1,1]:
        for x,r,c in [(.55,.368,steel),(.698,.327,amber),(.754,.272,jade)]:
            rod((s*x,.32,0),(s*(x+.09),.32,0),r,c,1,12)
        hoop(s*.856,.32,0,.201,.024,gold,axis='x',n=18)
        jewel(s*.861,.32,0,.096,.186,.105,opal,2)
    rod((-.67,.295,0),(.67,.295,0),.19,brass,1,12)
    save('Fulcrum')
    # An old round parcel, held shut with bronze hoops.
    v=[];n=13
    for i in range(7):
        a=(i/6-.5)*3.03
        for j in range(n):
            t=j*tau/n+.171*sin(i)
            r=cos(a)*rng.uniform(.991,1.146)
            v.append((r*cos(t),sin(a)*1.041,r*sin(t)))
    join(v,n,[rng.choice(['657675','758479','657475','90978a']) for p in v])
    hoop(0,0,0,1.107,.082,jade,axis='x')
    for side in [-1,1]:
        hoop(.082*side,0,0,1.104,.03,gold,axis='x')
        rod((side*.91,0,0),(side*1.142,0,0),.4,brass,1,12)
        hoop(1.158*side,0,0,.354,.05,shine,axis='x',n=18)
        jewel(1.16*side,0,0,.106,.29,.24,opal,2)
        for i in range(11):
            a=rng.uniform(-2.29,2.49)
            x=side*rng.uniform(.21,.66)
            z=.636*sin(a)
            y=sqrt(max(.1,1.05-x*x-z*z))
            ellipse(x,y,z,.184,.139,.186,rng.choice(['3f763d','798e35','9cab45']),0,7,4)
            if i%2:
                vane((x,y,z),(x+side*.078,y+.24,z+.24),.071,.083,'9eb535')
    save('Boulder')
    return {'Beam':(0,.6,0),'Boulder':(0,1.04,4.65),'Courier':(0,3.5,2)}

def shadow():
    """Study slate, a matching glider inlay on the lake and a three-stone dial."""
    with bpy.data.libraries.load(str(HERE/'studies/traveller.blend'),link=False) as (src,dest):
        dest.meshes=list(src.meshes)
    source={m.name:m for m in dest.meshes}
    for component,names in [('Tablet',['Night_slate','Lapis_fillet','Star_chart']),
                            ('Traveller',['Post_rider','Mail_scarf'])]:
        for name in names:
            mesh=source[name]
            base=len(b.verts)
            b.verts.extend([tuple(v.co) for v in mesh.vertices])
            b.faces.extend([tuple(base+i for i in f.vertices) for f in mesh.polygons])
            b.colors.extend([tuple(v.color[:3]) for v in mesh.color_attributes['Glaze'].data])
            b.finish.extend([0]*len(mesh.vertices))
        save(component)
    for mesh in source.values():bpy.data.meshes.remove(mesh)
    slate='26294e'
    iris='594986'
    moon='98e6ff'
    # The lit side of the step and the dark slate echo the observation
    # above the sundial. A worn surface, no lettering or footprint targets.
    # Local zero is the physical landing, not the bottom of the rocks.
    shale=['535466','6b6d78','756e79','646170']
    shaft(0,0,[(-1.65,.72),(-.66,.79),(-.51,.72),(-.25,.72)],slate,12)
    for n in range(10):
        a=tau*n/10
        u,v=cos(a),sin(a)
        h=-.28-.16*(.5+.5*sin(2.55*n))
        shaft(u*.63,v*.63,[(-1.62,.301),(-.58,.28),(h-.067,.221),(h,.196)],shale[n%4],6)
        if n%3==1:
            for q in [-1,1]:
                vane((u*.839,-.76,v*.839),(u*1.04+q*.12*v,h-.025,v*1.04-q*.12*u),
                     .034,.084,'629044' if q==1 else '96ac4b',n=4)
    shaft(0,0,[(-.69,.68),(-.41,.744),(-.294,.69),(-.224,.79),(-.149,.82),(-.105,.815)],iris,16)
    for y,r,w,c in [(-.338,.721,.026,brass),(-.223,.787,.023,gold),(-.082,.782,.015,shine)]:
        hoop(0,y,0,r,w,c,n=20,k=4)
    shaft(0,0,[(-.145,.83),(-.07,.83),(-.018,.779),(-.012,.756)],'c5b9a0',20)
    shaft(0,0,[(-.015,.693),(-.004,.681)],slate,26)
    hoop(0,-.007,0,.619,.012,shine,n=28,k=4)
    # A fine gilded sickle, with the stone showing between its points.
    cr=[]
    for j in range(19):
        a=pi*(j/18-.5)
        z=.377*sin(a)
        x=-.372*cos(a)
        w=.18*cos(a)**2+.003
        cr.extend([(x,y,z) for y in [-.01,.013]]+[(x+w,y,z) for y in [.013,-.01]])
    join(cr,4,shine,1)
    for x,z,r in [(.161,-.044,.133),(.268,.217,.057),(.32,-.28,.045)]:
        jewel(x,.006,z,r*.51,.018,r,moon,2)
        jewel(x,.006,z,r,.015,r*.39,chalk,1)
    for j in range(12):
        x,z=cos(tau*j/12),sin(tau*j/12)
        jewel(.54*x,.004,.54*z,.03,.014,.03,moon if j%3==0 else gold,1)
        jewel(.772*x,-.268,.772*z,.042,.069,.039,moon if j%3==0 else gold,1)
    save('Sunstone')
    shaft(0,0,[(-.57,.56),(.09,.56),(.14,.624),(.21,.642),(.26,.461),(.51,.432),(.6,.625),(.702,.661),(.744,.618)],slate,16)
    for y,r,w,c in [(.138,.605,.047,gold),(.245,.473,.038,amber),(.538,.455,.031,shine),(.662,.65,.043,gold),(.747,.574,.023,shine)]:
        hoop(0,y,0,r,w,c,n=24)
    shaft(0,0,[(.739,.564),(.759,.556)],iris,24)
    compass(0,.733,0,.341,moon)
    for i in range(24):
        t=tau*i/24
        x=cos(t)
        z=sin(t)
        rod((x*(.395+.047*(i%2)),.766,z*(.395+.047*(i%2))),(x*.525,.766,z*.525),.021,
            moon if i%6==0 else shine,2 if i%6==0 else 1,5)
        if i%2==0:
            jewel(x*.449,.391,z*.449,.056,.121,.057,moon if i%8==0 else gold,2 if i%8==0 else 1)
    save('Sundial')
    # The game places the feet of each pilot at local +Z.
    shaft(0,0,[(-.42,2.59),(-.22,3),(-.16,3.1),(-.09,3.056),(-.05,2.9),(-.021,2.88)],slate,36)
    for r,y,w,c in [(3.06,-.14,.047,amber),(2.884,-.045,.056,gold),(2.654,-.012,.029,moon),(2.288,-.01,.016,shine)]:
        hoop(0,y,0,r,w,c,n=56)
    for i in range(36):
        a=i*tau/36
        x=cos(a)
        z=sin(a)
        jewel(2.478*x,-.003,2.478*z,.078,.037,.09,moon if i%3==0 else gold,2 if i%3==0 else 1)
        if i%6==0:
            shaft(2.84*x,2.84*z,[(-.19,.163),(.04,.136),(.29,.081),(.36,.16)],brass,8,1)
            shaft(2.84*x,2.84*z,[(.36,.166),(.6,.138),(.705,.024)],moon,8,2)
            hoop(2.84*x,.598,2.84*z,.153,.025,gold,n=10)
        if i%3==0:
            rod((x*.32,-.009,z*.32),(x*2.22,-.009,z*2.22),.017,iris,0)
    for r in [.84,1.38,2.13]:hoop(0,-.011,0,r,.018,iris,n=36)
    save('Lake')
    # Curved fan of the glider and the traveller hanging beneath it.
    for s in [-1,1]:
        def top(t):return (s*t*1.93,.009,-1.012+1.33*t*t)
        def base(t):return (s*t*1.93,.009,.189-.078*sin(pi*t)+.132*t**3)
        for i in range(8):
            a=i/8;q=(i+1)/8
            poly=[top(a),top(q),base(q),base(a)]
            if i==7:poly.pop(2)
            join([(x,y+h,z) for h in [-.021,0] for x,y,z in poly],len(poly),chalk if i%2 else 'e4b87c')
            rod(top(a),base(a),.021,brass,1)
            rod(top(a),top(q),.036,shine,1)
            rod(base(a),base(q),.024,gold,1)
        rod((s*.537,.018,.004),(0,.018,.708),.025,amber)
        rod((0,.018,1.02),(s*.26,.018,1.563),.074,chalk)
        rod((0,.022,.675),(s*.394,.022,.14),.064,chalk)
    shaft(0,.39,[(.008,.167),(.033,.179)],chalk,14)
    rod((0,.022,.59),(0,.022,1.08),.127,chalk)
    compass(0,.019,-.402,.261,moon)
    save('Sail')
    return {'Sunstone':(-2.32,.275,-1.41),'Sundial':(-1.58,-.713,1.14),'Lake':(5.62,.1,0),'Sail':(5.62,.1,0),'Courier':(.023,1.2,.2)}

def sift():
    """A two-post bell shelter. The missing clapper nests under the bronze shell."""
    bark='562819'
    cinnabar='ab3925'
    reef='13716a'
    mint='63bda9'
    tile='15334a'
    for s in [-1,1]:
        z=s*1.15
        box(0,.031,z,.7,.631,.7,'706450',0,.065,.109)
        box(0,.371,z,.594,.189,.594,'cbb58b')
        shaft(0,z,[(.403,.252),(.589,.217),(.715,.163),(2.592,.144),(2.703,.246),(3.2,.194)],cinnabar,12)
        for y,w,c in [(.514,.251,reef),(.712,.192,amber),(.833,.175,brass),(2.424,.162,gold),(2.639,.209,reef),(2.791,.245,shine)]:
            hoop(0,y,z,w,.03,c,n=12)
        for side in [-1,1]:
            x=side*.141
            rod((x,.865,z),(x,2.41,z),.023,amber,1,5)
            rod((x,.883,z-.055),(x,2.39,z-.055),.012,bark,0)
            rod((side*.02,2.68,z),(side*.652,3.372,z),.096,reef,0,6,.147)
            jewel(side*.186,2.2,z,.058,.18,.106,gold)
        for j,(w,h,c) in enumerate([(.488,.132,bark),(.78,.149,reef),(1.032,.151,cinnabar),(1.412,.14,mint),(1.79,.146,bark)]):
            box(0,2.933+j*.124,z,w,h,.36,c,0,.016,.038)
        for x in (-.624,0,.624):
            glyph(x,3.316,z+s*.186,.113,opal,s)
        rod((0,2.402,z),(0,3.243,s*.453),.103,bark,0,8,.145)
    for j,(y,h,w,d,c) in enumerate([(3.215,.233,.412,3.344,bark),(3.352,.052,.431,3.365,amber),
                 (3.444,.142,.526,3.44,reef),(3.561,.125,.677,3.559,cinnabar)]):
        box(0,y,0,w,h,d,c,0,.02,.045)
    # Curled ceramic eaves, exposed barge boards, ridge dragons and chimes.
    def eave(side,u,t,y=0):
        return (side*(.034+u*1.197),4.443-.985*u+.31*u*u+(.126+.323*u)*abs(t)**4+y,(1.54+.508*u)*t)
    for s in (-1,1):
        for j in range(16):
            t=j*.125-1
            v=[]
            for k in range(6):
                v.extend([eave(s,k*.2,t+q,h) for q,h in [(0,-.09),(.126,-.09),(.126,0),(0,0)]])
            join(v,4,tile if j%2 else '22445a')
            tube([eave(s,k*.2,t,.021) for k in range(6)],.042,'306379',1,6)
            x,y,z=eave(s,1,t)
            rod((x*.943,y-.014,z),(x*1.017,y-.004,z),.069,gold if j%4==0 else reef,1,8)
        tube([eave(s,1,j*.125-1,-.094) for j in range(17)],.069,cinnabar,1,6)
        for sign in [-1,1]:
            tube([eave(s,j*.2,sign,.054) for j in range(6)],.07,gold,1,6)
            x,y,z=eave(s,1,sign)
            rod((x,y,z),(x,y-.472,z),.018,brass,1)
            shaft(x,z,[(y-.484,.098),(y-.331,.052),(y-.247,.018)],gold,8,1)
            jewel(x,y-.601,z,.073,.16,.072,'85ffd7',2)
        # Tail fin with a light-catching edge.
        vane((0,4.498,s*1.315),(0,5.096,s*1.912),.103,.161,reef,1)
        tube([(0,4.53,s*1.247),(0,4.652,s*1.63),(0,4.89,s*1.816),(0,5.126,s*1.92)],.037,shine)
        vane((0,4.509,s*1.332),(0,4.658,s*2.064),.074,.109,cinnabar,1)
        jewel(0,4.669,s*1.633,.075,.129,.076,amber)
    box(0,4.442,0,.31,.233,3.09,reef,0,.046,.071)
    box(0,4.558,0,.173,.088,3.16,gold,1)
    for j in range(-5,6):
        for s in [-1,1]:
            jewel(s*.176,4.442,j*.244,.028,.083,.09,shine)
    save('Belfry')
    # The bell is hollow. Roll the rim back into the dark interior.
    shaft(0,0,[(-.046,.089),(-.199,.194),(-.245,.308),(-.349,.431),(-.698,.481),
               (-.972,.537),(-1.116,.604),(-1.207,.65),(-1.269,.656),(-1.3,.599),
               (-1.234,.553),(-1.096,.506),(-.567,.373),(-.42,.282)],'ba782e',28,1)
    hoop(0,-.083,0,.124,.039,gold,axis='z',n=14)
    for y,r,w,c in [(-.313,.413,.04,gold),(-.476,.469,.031,brass),(-.529,.478,.019,shine),
                    (-.943,.531,.024,shine),(-1.035,.59,.061,reef),(-1.137,.616,.023,shine),(-1.262,.655,.038,gold)]:
        hoop(0,y,0,r,w,c,n=28)
    for i in range(14):
        t=i*tau/14
        u,w=cos(t),sin(t)
        jewel(.391*u,-.295,.391*w,.064,.135,.061,shine)
        jewel(.594*u,-1.034,.594*w,.041,.052,.041,opal,2)
        for j in (-1,1):rod((u*.491,-.84,w*.491),(.48*cos(t+.143*j),-.612,.48*sin(t+.143*j)),.026,gold,1)
    for s in [-1,1]:
        rod((s*.415,-.734,0),(s*.54,-.734,0),.169,reef,1,14)
        hoop(s*.546,-.734,0,.161,.023,shine,axis='x',n=16)
        jewel(s*.565,-.734,0,.041,.132,.107,opal,2)
    save('Bell')
    shaft(0,0,[(-.923,.127),(-.795,.206),(-.676,.136),(-.595,.041),(.081,.055)],steel,10,1)
    for j in range(4):hoop(0,-.128*j-.052,0,.06,.017,brass,n=8)
    hoop(0,-.795,0,.207,.026,amber,n=12)
    jewel(0,-.956,0,.084,.157,.081,opal,2)
    save('Tongue')
    shaft(0,0,[(-.393,.42),(.126,.42),(.194,.356),(.291,.271),(.582,.235),(.703,.374),(.824,.398)],bark,10)
    for y,r,c in [(.194,.398,reef),(.323,.288,gold),(.656,.336,reef),(.806,.394,amber)]:
        hoop(0,y,0,r,.031,c,n=14)
    compass(0,.785,0,.303)
    save('Stand')
    ellipse(0,.023,0,.266,.218,.245,'262636',0,10,6)
    hoop(0,.023,0,.232,.031,'9b7756',axis='x',n=14)
    for s in [-1,1]:
        jewel(.25*s,.032,-.018,.05,.143,.112,gold)
        jewel(.295*s,.032,-.018,.024,.07,.057,opal,2)
    save('Magnet')
    # Each buried weight is one quadrant of the collar around the clapper.
    # The runtime instantiates this pivot four times around the spindle.
    v=[]
    for k in range(9):
        a=(k-4)*(pi*.5-.041)/8
        for radius,h in [(.202,-.064),(.248,-.081),(.286,-.049),(.292,.044),(.258,.082),(.202,.061)]:
            v.append((radius*sin(a),h,radius*cos(a)))
    join(v,6,steel,1)
    for h in [-.049,.049]:
        tube([(.288*sin(t*.186),h,.288*cos(t*.186)) for t in range(-4,5)],.014,gold,n=4)
    for s in [-1,1]:
        a=.674*s
        rod((.284*sin(a),-.063,.284*cos(a)),(.284*sin(a),.062,.284*cos(a)),.021,brass,1,6)
    jewel(0,0,.284,.076,.067,.033,amber)
    jewel(0,0,.32,.043,.043,.014,opal,2)
    save('Iron')
    # A gilt glass trinket catches light yet never attracts the lodestone.
    rod((0,0,-.035),(0,0,.032),.148,'a24c2e',1,10)
    for s in [-1,1]:
        hoop(0,0,.032*s,.128,.018,amber,axis='z',n=12,k=4)
        jewel(0,.006,.047*s,.087,.111,.049,'70e2ec',2)
    hoop(0,.154,0,.044,.011,brass,axis='z',n=8,k=4)
    save('Trinket')
    return {'Bell':(0,3.14,0),'Tongue':(0,2.64,0),'Magnet':(-2.3,1.02,2),
            'Iron':(-1.74,.389,1.96),'Trinket':(-1.33,.241,2),'Stand':(-2.3,0,2),'Courier':(-.4,5.36,1)}

def water():
    """A water lily built around the steam tower. Landing height = 8.2 m."""
    deep='143456'
    lagoon='126188'
    foam='68f2f5'
    glaze='d9f6ee'
    sky='55b5c9'
    blue='217fc0'
    rng=Random(84)
    shaft(0,0,[(-1.89,1.776),(.146,1.704),(.368,1.557),(.553,1.541),(1.32,1.089),
               (2.78,1.113),(3.716,1.268),(4.187,1.182),(4.647,.934),(5.71,.891),
               (6.23,1.217),(7.768,1.37),(7.94,1.501),(8.146,1.46)],deep,20)
    for y,r,c in [(.21,1.665,lagoon),(.535,1.524,amber),(1.566,1.151,sky),(1.7,1.162,gold),(3.6,1.294,gold),
                  (3.99,1.342,sky),(4.21,1.236,amber),(5.817,1.092,gold),(6.18,1.292,lagoon),
                  (7.71,1.464,gold),(7.95,1.54,lagoon),(8.095,1.511,shine)]:
        hoop(0,y,0,r,.067,c,n=32)
    for i in range(10):
        a=i*tau/10
        x,z=cos(a),sin(a)
        # A pair of folded porcelain blades shades the turbine.
        for r,start,end,width,bend,c,y in [(2.275,.23,2.381,.436,.247,sea,.134),
                                            (2.08,5.861,7.796,.532,-.21,sky,.15),
                                            (1.857,6.45,8.032,.367,-.178,glaze,.081)]:
            if start>6:a+=pi/10
            u=cos(a)
            v=sin(a)
            rib=vane((u*1.207,start,v*1.207),(u*r,end,v*r),y,width,c,0,bend,axis=(u,0,v))
            tube(rib[1:6],.029,gold if start>6 else lagoon)
            jewel(u*r,end,v*r,.089,.145,.091,foam,2)
        rod((1.158*x,1.753,1.158*z),(1.276*x,3.635,1.276*z),.122,lagoon,0,8,.159)
        rod((1.246*x,1.833,1.246*z),(1.373*x,3.625,1.373*z),.041,foam,2)
        shaft(x*1.287,z*1.287,[(3.432,.142),(3.674,.241),(3.912,.169)],glaze,8)
        jewel(1.369*x,4.073,1.369*z,.123,.209,.127,foam,2)
        for q in range(3):
            rot=a+q*.072
            x0,z0=cos(rot),sin(rot)
            vane((1.48*x0,.062,1.48*z0),(rng.uniform(1.97,2.551)*x0,.211,rng.uniform(1.97,2.551)*z0),
                 rng.uniform(.14,.319),.187,sea if q%2 else jade,0,.126)
    shaft(0,0,[(8.095,1.478),(8.192,1.444)],glaze,24)
    for i in range(12):
        a=i*pi/6
        x,z=cos(a),sin(a)
        jewel(x*1.16,8.196,z*1.16,.148,.024,.15,lagoon)
        if i%2:
            jewel(x*1.412,8.172,z*1.412,.092,.085,.092,foam,2)
    hoop(0,8.192,0,.934,.026,gold,n=24)
    save('Fountain')
    # Fluted collar. Its luminous lip sits below the ice cap.
    shaft(0,0,[(-.78,1.588),(-.175,1.748),(.021,1.666),(.009,1.419),(-.167,1.347)],lagoon,24)
    for i in range(12):
        a=tau*i/12
        x,z=cos(a),sin(a)
        rod((1.484*x,-.017,1.484*z),(1.818*x,.168,1.818*z),.141,glaze,0,6,.193)
        jewel(1.831*x,.201,1.831*z,.132,.099,.137,sky if i%3 else foam,2 if not i%3 else 1)
        vane((1.619*x,-.058,1.619*z),(2.241*x,.122,2.241*z),.125,.27,jade,0,.195)
    hoop(0,.004,0,1.433,.044,foam,2,n=32)
    hoop(0,.025,0,1.697,.045,gold,n=32)
    save('Spring')
    # The steam impulse spins a golden cage just below the landing.
    for y,r,w,c in [(-.512,1.171,.067,gold),(-.394,1.198,.056,lagoon),(.394,1.198,.056,lagoon),(.512,1.171,.067,gold)]:
        hoop(0,y,0,r,w,c,n=28)
    for i in range(12):
        a=i*tau/12
        def point(t,y,r):return (r*cos(a+t),y,r*sin(a+t))
        rib=vane(point(-.188,-.454,1.177),point(.188,.454,1.177),.146,.189,blue if i%2 else glaze,1,.05,(cos(a),0,sin(a)))
        tube(rib,.024,gold)
        jewel(1.371*cos(a),0,1.371*sin(a),.121,.179,.123,foam,2)
    save('Wheel')
    return {'Spring':(-4,0,1),'Wheel':(0,5.108,0),'Courier':(.4,8.91,.4)}

def fire():
    """A salamander furnace. No projection across the three cooling tiles."""
    plumrock='402b3d'
    rock='675059'
    ash='92716a'
    magma='ff6929'
    hot='ffd15e'
    red='a82619'
    rng=Random(947)
    # Forecourt starts 6.1 m to the west of the machine centre.
    box(-3.6,-1.336,0,5,2.461,5,plumrock,0,.094,.18)
    box(-3.6,-.18,0,5,.221,4.98,brass,1)
    for i in range(5):
        for j in range(5):
            x,z=i-5.6,j-2
            if i and abs(z)<2:continue
            box(x,-.061,z,.991,.122,.99,rng.choice(['84615a','966854','ac8063']),0,.024,.093)
            if i==0 or j==0 or j==4:
                jewel(x,.006,z,.061,.018,.123,amber)
    for side in [-1,1]:
        box(-3.666,.028,side*1.346,3.178,.189,.252,coal)
        for i in range(7):
            box(-4.91+i*.417,.102,side*1.345,.319,.057,.204,brass,1,.011,.021)
        for i in range(5):
            box(-5.593+i,-.698,side*2.44,.879,1.162,.39,rock,0,.044,.102)
    # Dark flanks and gallery, a two metre opening facing -X.
    # Recess the back into the basalt. The high shelf centres the letter
    # left of the player's silhouette. The open lid stays below the lintel.
    box(1.568,.179,0,2.264,5.814,1.843,plumrock)
    box(-.614,-.168,0,2.292,.302,1.84,rock)
    box(-.121,-.041,0,.367,.072,1.847,brass,1,.011,.021)
    for i in range(4):
        box(-.092,-.023,(i-1.5)*.445,.162,.047,.402,ash,0,.011,.022)
    # The stone strip between each pair of cooled plates is visible in
    # perspective. Raised trim sits at the rim, off the jumping path.
    for x in (-4.488,-3.05,-1.601):
        box(x,.013,0,.032,.018,2.366,coal,0,.003,.004)
        for s in [-1,1]:
            box(x,.027,s*.929,.148,.021,.414,brass,1,.004,.008)
            jewel(x,.043,s*1.043,.071,.029,.092,shine)
    # Gold-flecked firebrick altar and the half-open fire lily behind it.
    box(.081,.49,-.377,.66,.977,1.075,coal)
    for y,w,h,col in [(.074,.816,.136,rock),(.212,.742,.071,brass),(.856,.708,.08,brass),(.951,.779,.116,red),(1.048,.836,.064,gold)]:
        box(.079,y,-.377,w,h,1.129,col,1 if col in (brass,gold) else 0,.023,.065)
    for s in [-1,1]:
        z=-.377+.435*s
        shaft(-.232,z,[(.174,.117),(.292,.076),(.731,.067),(.906,.13)],brass,7,1)
        jewel(-.253,.521,z,.078,.122,.083,hot,2)
    for radius,col in [(.275,brass),(.211,amber)]:
        hoop(-.251,.519,-.377,radius,.019,col,axis='x',n=14,k=4)
    jewel(-.268,.522,-.377,.065,.219,.123,magma,2)
    # Channel the light vertically above the box. A second, slimmer band
    # on the opposite side picks out the vaulted rear even after cooling.
    for x,y,z,w,h,d,col in [(.386,1.521,-.329,.102,2.244,1.123,'732e30'),
                            (.367,1.527,.544,.132,2.323,.554,rock)]:
        box(x,y,z,w,h,d,col)
        for s in [-1,1]:
            box(x-w/2,y,z+d*.443*s,.048,h,.031,brass,1,.006,.008)
    for j in range(7):
        a=(j-3)*.334
        vane((.263,1.435,-.372),(.263,1.435+.997*cos(a),-.372+.552*sin(a)),.066,.061,
             [amber,magma,hot][j%3],2 if j in [1,3,5] else 1,axis=(-1,0,0),n=4)
    for j in range(3):
        jewel(.284,.675+.618*j,.54,.118,.206,.125,hot if j==2 else amber,2 if j==2 else 1)
    for side in [-1,1]:
        for h in [.102,.302,2.349,2.504]:
            box(-.905,h,.896*side,2.706,.053,.083,amber if h<.2 or h>2.4 else brass,1,.009,.022)
    box(-1.096,2.871,0,2.24,.643,1.847,plumrock)
    for side in [-1,1]:
        z=1.809 if side==1 else -1.991
        span=1.809 if side==1 else 2.186
        box(0,.323,z,4.39,5.743,span,plumrock,0,.068,.094)
        for j in range(4):
            for i in range(6):
                w=.721
                box(-1.812+i*w,-.615+j*.957,z+side*(span*.5-.026),w-.032,.935,.232,
                    rng.choice([rock,ash,'725158','503846']),0,.052,.06)
        for y in [.266,.822,2.634,3.038]:
            box(0,y,z+side*span*.5,4.427,.078,.224,brass,1,.017,.034)
        for i in range(4):
            glyph(-1.625+i*1.085,1.758,z+side*(span*.5+.11),.265,magma,side)
        for i in range(3):
            r=side*(1.274+.49*i)
            h=2.998+.189*sin(i*3.89)
            shaft(-2.139,r,[(-1.839,.306),(-.035,.375),(.16,.352),(h-.162,.307),(h,.257)],
                  [rock,plumrock,rock][i],7)
            for y in [.256,.584,2.467,2.726]:hoop(-2.139,y,r,.324,.048,brass if i==2 else amber,n=10)
        # Eyebrows and cheek plates flank the open lava curtain.
        for j in range(3):
            x=-2.421-j*.015
            z=side*(1.323+.242*j)
            y=2.021+.116*j
            jewel(x,y,z,.207,.572,.32,'943630' if j==0 else '452334')
            jewel(x-.19,y+.057,z,.078,.312,.133,gold if j==1 else red)
            rod((x-.089,y-.478,z),(x-.162,.692+.152*j,z),.076,brass,1,5,.009)
        jewel(-2.597,1.913,side*1.427,.071,.125,.214,hot,2)
        tube([(-2.45,2.038,side*1.087),(-2.625,2.22,side*1.426),(-2.547,2.462,side*2.078)],.079,gold)
        for j in range(3):
            rod((-2.154,2.803,side*(1.375+j*.368)),(-2.177,3.566+.184*j,side*(1.666+j*.366)),.182,amber,1,6,.014)
    # Flat tops remain flat where the player crosses the path.
    box(-1.083,2.856,0,2.237,.224,2.1,coal)
    for s in [-1,1]:
        tube([(-2.301,2.365,s*1.083),(-2.367,2.692,s*.838),(-2.33,2.826,s*.461),(-2.32,2.855,0)],.118,brass)
        box(-.136,3.207,s*.486,3.383,.06,.129,brass,1,.014,.045)
        box(.299,3.83,s*.592,.354,1.355,.239,rock)
        for y in [3.351,4.176,4.364]:
            box(.299,y,s*.592,.445,.084,.305,gold,1)
    box(.304,4.539,0,.389,.186,1.596,red)
    box(.304,4.621,0,.477,.071,1.696,amber,1)
    shaft(.3,-.869,[(3.181,.174),(3.439,.162),(3.503,.084),(3.95,.078)],brass,8,1)
    for j in range(11):
        a=tau*j/11
        x=1.5+.638*cos(a)
        z=.638*sin(a)
        shaft(x,z,[(3.143,.255),(3.463+rng.uniform(0,.175),.185),(3.662,.161)],coal,7)
    hoop(1.5,3.471,0,.8,.05,gold)
    hoop(1.5,3.609,0,.471,.071,magma,2)
    # Paired enamel strips guide the eye from the three capstones to
    # the brass wheel on the roof. The molten channel remains unobscured.
    for side in [-1,1]:
        for j in range(3):
            x=-1.354+1.22*j
            box(x,3.185,side*1.533,1.181,.057,1.754,'503247' if j%2 else '5f4154',0,.016,.075)
            jewel(x,3.218,side*1.886,.194,.019,.195,brass)
            jewel(x,3.236,side*1.886,.081,.021,.086,hot)
        for d in [.732,2.316]:
            box(.023,3.218,side*d,4.052,.025,.071,brass,1,.006,.011)
    for x,z,h,w in [(-3.2,-3.9,0,1.6),(-1.1,-4.1,1.07,1.7),(1,-4.1,2.14,1.7)]:
        shaft(x,z,[(h-4.2,w*.51),(h-.526,w*.487),(h-.29,w*.473),(h-.231,w*.531),(h-.095,w*.541),(h,w*.498)],rock,10)
        hoop(x,h-.257,z,w*.501,.051,amber,n=10)
        for i in range(8):
            a=tau*i/8
            jewel(x+w*.476*sin(a),h-.611,z+w*.476*cos(a),.093,.225,.087,brass)
        compass(x,h-.028,z,w*.338,hot)
    # Seat the entrance on a toe of dressed basalt. Bevel the side courses,
    # keeping every raised detail below the surface of the cooling path.
    for j in range(7):
        z=(j-3)*.677
        box(-5.996,-.516,z,.398,.778,.652,rock if j%2 else plumrock,0,.074,.085)
        box(-6.117,-.222,z,.237,.098,.566,brass,1,.016,.03)
    for side in [-1,1]:
        for j in range(4):
            box(-5.68+j*.989,-.257,side*2.39,.868,.38,.421,ash if j%2 else rock)
            jewel(-5.68+j*.989,-.203,side*2.613,.139,.123,.027,amber)
    save('Kiln')
    box(0,.428,0,.253,.952,.96,jade)
    for j in range(5):
        box(-.139,.425,-.394+j*.197,.047,.771,.132,sea if j%2 else jade,1,.009,.015)
    for y in [.081,.787,.888]:box(0,y,0,.314,.071,.982,amber,1)
    jewel(-.199,.438,0,.056,.272,.279,shine)
    jewel(-.252,.448,0,.028,.212,.177,magma,2)
    save('Shutter')
    hoop(0,0,0,.296,.046,gold,n=14)
    for j in range(6):
        t=tau*j/6
        x,z=.344*cos(t),.344*sin(t)
        rod((0,0,0),(x,0,z),.042,jade)
        jewel(x,.009,z,.06,.086,.06,hot)
    shaft(0,0,[(-.06,.104),(.076,.104),(.122,.05)],brass,8,1)
    save('Winch')
    return {'Shutter':(.3,4.13,0),'Winch':(.3,3.96,-.869),'Courier':(-2.42,4.521,.71)}

def strata():
    """Counter-turning dial beyond the shelf, clear of the letterbox at z=-20.4."""
    indigo='302555'
    violet='603a79'
    plumice='a572ae'
    snow='e5f4ff'
    frost='a7f8ff'
    signs=['ffb948','aa93ff','a2f875','61e5ff','ff7b46','ffa8de']
    # The pivot of all three pieces is the centre of the dial at y=9.6.
    for s in [-1,1]:
        x=s*5.88
        shaft(x,0,[(-10.87,1.19),(-8.53,1.12),(-7.94,.962),(-7.83,.696),
                   (-3.751,.583),(-2.632,.815),(-2.448,.838),(-2.148,.584)],indigo,10)
        for y,r,w,c in [(-8.053,1.014,.132,brass),(-7.65,.712,.054,gold),
                        (-4.148,.67,.084,amber),(-2.645,.852,.074,gold),(-2.49,.827,.082,shine)]:
            hoop(x,y,0,r,w,c,n=16)
        for j in range(5):
            a=j*tau/5
            xx,zz=.648*cos(a),.648*sin(a)
            rod((x+xx,-7.345,zz),(x+.91*xx,-4.395,.91*zz),.082,plumice,1)
        glyph(x,-5.707,.61,.521,frost)
        shaft(x,0,[(-2.253,.696),(-2.073,.654),(-1.38,.257),(-1.171,.109)],violet,10)
        shaft(x,0,[(-2.041,.697),(-1.836,.596),(-1.293,.24)],snow,10)
        jewel(x,-.754,0,.21,.603,.21,frost,2)
        for j in range(4):
            x1=s*(5.9+.574*j)
            x2=s*(3.493+.204*j)
            points=vane((x1,-5.986+.276*j,-.13*j),(x2,-.582+.676*j,-.56-.124*j),.27,.428-.048*j,
                        [violet,gold,indigo,plumice][j],1,.68*s,axis=(0,0,1),n=9)
            tube(points[1:9],.046,shine)
        # Airborne porcelain wing tips, swept upwards.
        for j in range(4):
            rib=vane((s*3.144,-.257-.479*j,-.281),(s*(7.497-.647*j),2.271-j*.97,-.231),
                     .066,.491-.045*j,[snow,plumice,violet,indigo][j],1,.478*s,axis=(0,0,1),n=8)
            tube(rib[1:7],.048,gold)
        for j in range(3):
            dy=3.427-.385*j
            dx=s*(1.614+.546*j)
            h=1.089-.192*j
            rod((dx,-dy,0),(dx,-dy-h,0),.02,gold)
            jewel(dx,-dy-h,0,.124,.333,.152,signs[j+3 if s>0 else j],2)
    for r,w,c in [(3.922,.292,indigo),(3.694,.084,amber),(4.166,.108,gold),(3.51,.049,frost)]:
        hoop(0,0,0,r,w,c,2 if c==frost else 1,'z',64,8)
    for j in range(24):
        t=j*tau/24
        x,y=3.926*sin(t),3.926*cos(t)
        if j%4==0:
            glyph(x,y,.273,.381,signs[j//4])
            jewel(x,y,.438,.186,.216,.164,signs[j//4],2)
        else:
            jewel(x,y,.284,.088,.107,.083,shine)
    for s in (-1,1):
        tube([(0,5.814,.079),(s*.548,4.793,.049),(s*1.83,3.552,.014)],.094,amber)
        tube([(0,5.103,.08),(s*.304,4.635,.078),(s*1.403,3.712,.081)],.043,shine)
    jewel(0,4.816,.121,.216,.453,.165,frost,2)
    save('Arch')
    hoop(0,0,0,3.048,.204,violet,1,'z',60,6)
    for r,c in [(2.912,shine),(3.161,gold)]:
        hoop(0,0,.146,r,.051,c,1,'z',60,5)
    for j in range(60):
        t=tau*j/60
        x,y=sin(t),cos(t)
        mark=j%5==0
        r0=2.354 if mark else 2.741
        rod((x*2.932,y*2.932,.064),(x*r0,y*r0,.064),.093 if mark else .038,shine if mark else plumice,1,5,.067 if mark else .032)
        if mark:
            jewel(x*2.34,y*2.34,.053,.107,.114,.1,frost,2)
            rod((x*.424,y*.424,-.148),(x*2.331,y*2.331,-.148),.036,brass)
    for j in range(6):
        a=j*tau/6
        x,y=sin(a),cos(a)
        # One coloured pane per keeper. The waterfall shows through the spaces.
        for s in [-1,1]:
            v=[(x*.653,y*.653),(x*1.49+s*.4*y,y*1.49-s*.4*x),(x*2.055,y*2.055)]
            join([(dx,dy,z) for z in [-.028,.032] for dx,dy in v],3,mix(signs[j],indigo,.32 if s<0 else .61),1)
        jewel(x*1.516,y*1.516,.036,.171,.184,.162,signs[j],2)
    save('Clock')
    rod((0,0,.101),(0,0,.601),.523,indigo,1,20)
    hoop(0,0,.57,.54,.056,amber,1,'z',28)
    glyph(0,0,.619,.424,shine)
    for length,angle,c,shift in [(2.84,.132,gold,.328),(1.921,1.78,shine,.476)]:
        x,y=sin(angle),cos(angle)
        rod((-.828*x,-.828*y,shift),(x*length,y*length,shift),.108,c,1,6,.025)
        jewel(-.794*x,-.794*y,shift,.174,.146,.119,violet)
        rod((x*length*.731,y*length*.731,shift),(x*length,y*length,shift),.176,frost,2,5,.006)
    save('Hand')
    return {'Arch':(0,9.6,0),'Clock':(0,9.6,0),'Hand':(0,9.6,0),'Courier':(0,12,3)}

def mailbox(index):
    """The letter chest. Origin of the cover is the existing rear hinge."""
    enamel,gem=[(jade,'afff9f'),('433265','a9f4ff'),('9f3726','ffc94a'),
                ('146da5','7dfcff'),('842333','ff8d3f')][index]
    wood='61332b'
    box(0,.209,0,.845,.408,.563,wood,0,.029,.049)
    for side in [-1,1]:
        for j in range(3):
            box(0,.156+.103*j,side*.273,.836,.096,.047,enamel,0,.011,.022)
        box(.381*side,.243,0,.066,.456,.601,amber,1,.013,.012)
        for y in [.141,.356]:
            jewel(.381*side,y,.308,.028,.03,.019,shine)
        rod((side*.438,.223,-.086),(side*.438,.223,.086),.031,gold)
        for z in [-.113,.113]:
            rod((side*.38,.264,z),(side*.444,.217,z),.032,brass)
    for y in [.065,.437]:
        box(0,y,0,.933,.065,.624,amber,1,.017,.046)
        box(0,y+.034,0,.904,.023,.607,shine,1,.005,.047)
    # Two folded sheets wait under the lid.
    for i in [0,1]:
        box(.046*i,.468+.009*i,0,.585,.014,.397,'e4c58b' if not i else chalk,0,.004,.02,.071*i)
    slab(0,.485,0,.584,.012,.044,scarlet)
    shaft(0,0,[(.49,.071),(.508,.062)],amber,8,1)
    for j in range(index+1):
        jewel((j-index*.5)*.081,.147,.311,.028,.037,.021,gem,2)
    save('Chest')
    # Each end of the barrel has painted staves, a strip and an inset clasp.
    for x,w,r,c,k in [(0,.861,.278,enamel,0),(-.383,.076,.301,gold,1),(.383,.076,.301,gold,1),
                      (0,.067,.295,amber,1)]:
        join([(x+u*w/2,r*sin(a*pi/14),.28+r*cos(a*pi/14)) for u in [-1,1] for a in range(15)],15,c,k)
    for j in range(1,6):
        a=j*pi/6
        y,z=.276*sin(a),.28+.276*cos(a)
        rod((-.342,y,z),(.342,y,z),.009,brass,1,4)
    box(0,-.038,.578,.153,.25,.043,brass,1,.014,.038)
    for s in [-1,1]:
        for j in range(3):
            vane((s*.053,-.038,.595),(s*(.329-.047*j),.121-.067*j,.601),.011,.032,
                 shine if j==0 else gold,1,s*.02,axis=(0,0,1),n=4)
    glyph(0,-.038,.614,.109,gem)
    save('Cover')

def blossom(j):
    """A single cutting. A bed is an instanced row following the terrain in-game."""
    outer,inner,stem,leaf,heart,petals,h=(
        ('ff8b22','fff095','486020','b1c751','753718',10,.71),
        ('b68aff','fffaff','135966','5abcd1','fff5af',6,.59),
        ('fc4b32','ffac38','305a36','78a244','fff6b6',5,.62),
        ('3794ea','b3faff','124353','40b994','ffed82',8,.47),
        ('f52f2e','ff9338','443548','b4483b','fffc91',5,.72),
        ('fca2ca','ffeeff','276785','8bd9e9','e8ffff',6,.54))[j]
    x=.118 if j%2 else -.072
    z=.05
    tube([(0,-.082,0),(-x*.4,h*.31,z*.33),(x*.5,h*.67,z),(x,h,z)],.022,stem,0,4)
    # Tilt the whole flower forward. Even a low view sees the pollen.
    for i in range(petals):
        a=tau*i/petals
        rr=(.225 if j==3 else .18)*(.83 if i%2 else 1.)
        up=.193 if j==4 else .062 if j in (1,5) else .095
        dx=cos(a)*rr
        dz=sin(a)*rr
        y=h+up-dz*.55
        col=outer if i%2==0 else mix(outer,inner,.52)
        vane((x,h,z),(x+dx,y,z+dz),-.031,.084 if petals<7 else .059,col,1,.017,n=3)
        if j in (3,4):
            vane((x,h+.006,z),(x+dx*.56,y+.012,z+dz*.57),-.021,.042,inner,1,n=2)
    jewel(x,h+.055,z+.02,.081,.069,.081,heart,2 if j in (1,4,5) else 0)
    for i in range(4):
        a=tau*i/4+.29
        jewel(x+.059*sin(a),h+.079,z+.018+.059*cos(a),.022,.034,.021,inner,2)
    for i in range(6):
        a=tau*i/6
        y=h*(.12+.34*(i%2))
        vane((0,y-.091,0),(.286*cos(a),y+.171,.286*sin(a)),.051,.072,
             leaf if i%2 else stem,0,.041,n=3)
    if j==3:
        # Retain water in a little brass jardiniere on the wooden pier.
        shaft(0,0,[(-.045,.134),(.07,.174),(.14,.218),(.174,.194)],jade,8)
        shaft(0,0,[(.135,.217),(.169,.225)],gold,8,1)
    save('Blossom')

def emit(j,draw):
    b.setup(j)
    b.collection=bpy.data.collections.new('%02d / %s'%(j+1,b.theme))
    b.scene.collection.children.link(b.collection)
    offsets=draw()
    if j<5:
        mailbox(j)
        offsets.update({'Chest':(3.24,.286,-1.36),'Cover':(3.24,.766,-1.64)})
    blossom(j)
    offsets['Blossom']=(-3,.04,1.8)
    courier(j)
    total=0
    for ob in b.collection.objects:
        assert len(ob.data.vertices)>0
        assert not ob.data.validate(verbose=False),ob.name
        ob.data.calc_loop_triangles()
        count=len(ob.data.loop_triangles)
        total+=count
        print("DETAIL",ob.name,len(ob.data.vertices),count)
    print("SCENE",b.theme,total)
    b.export('awaken-'+b.theme)
    for ob in b.collection.objects:
        x,y,z=offsets.get(ob.name.split('_',1)[1],(0,0,0))
        ob.location=((j%3-1)*16+x,-z+(j//3-.5)*18,y)
    return total

if __name__=='__main__':
    scenes=[balance,shadow,sift,water,fire,strata]
    total=sum(emit(j,draw) for j,draw in enumerate(scenes))
    print('REVIEW',len(scenes),'sites,',total,'triangles')
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.clip_start=.003
            view=space.region_3d
            view.view_distance=42
            view.view_location=(0,0,2.5)
            view.view_rotation=Vector((-11,-27,20)).to_track_quat('Z','Y')
            space.shading.color_type='VERTEX'
            space.overlay.show_overlays=False
    bpy.ops.object.select_all(action='DESELECT')
    if len(scenes)==6:bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'afterglow.blend'),compress=True)
