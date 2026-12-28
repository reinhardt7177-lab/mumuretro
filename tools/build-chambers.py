"""Small instanced objects for the coast interiors. Blender 5.2, Z up.
blender -b --factory-startup -t 3 -P tools/build-chambers.py
"""
import bpy, pathlib, sys
from math import cos, sin, tau, pi
from mathutils import Vector as V

root=pathlib.Path(__file__).resolve().parent.parent
artist=root/'art'/'wind-post'
sys.path.insert(0,str(artist))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
from pigment import Form, ORIGIN, UP, unit

def spire(form,c,steps,n,turn,texture=.06):
    """Continuous tilted strata, chipped shoulders, one bevel on the cap."""
    rows=[]
    for j,(z,r,col) in enumerate(steps):
        row=[]
        for k in range(n):
            a=turn+k*tau/n
            s=1+texture*(sin(17*a+turn)+.27*cos(5*j+k))
            row.append(V(c)+unit(a)*(r*s)+UP*(z+(r*.042*cos(a+turn*2) if j else 0)))
        rows.append(row)
    for j,(low,high) in enumerate(zip(rows,rows[1:])):
        cols=steps[j][-1],steps[j+1][-1]
        for k in range(n):
            t=(k+1)%n
            form.part([low[k],low[t],high[t],high[k]],[(0,1,2,3)],[cols[0]]*2+[cols[1]]*2)
    form.part(rows[-1],[tuple(range(n))],steps[-1][-1])
    form.part(rows[0],[tuple(reversed(range(n)))],steps[0][-1])

def basalt():
    f=Form()
    for j in range(7):
        a=j*pi/3
        c=unit(a)*(.79 if j else 0)
        h=4.35 if j==0 else 2.2+1.3*sin(j*1.47)**2
        r=.51 if not j else .43+.095*cos(j*2.17)
        # Unequal cooling joints. A gilded edge catches lava from below.
        spire(f,c,[(0,r*1.16,'ff762a'),(.21*h,r*1.02,'b84728'),(.43*h,r,'58283c'),
           (.445*h,r*.92,'2a2333'),(.456*h,r,'583443'),(.81*h,r*.93,'493949'),
           (.833*h,r*.88,'2a2434'),(.85*h,r*.94,'71505a'),(.982*h,r*.91,'453a4c'),
           (h,r*.81,'79606a')],6,j*.113,.035)
    f.finish('BasaltSpur')

def bluff(f,c,h,width,seed):
    # Tilted shelves with narrow, weathered vertical fissures. Each edge
    # is shared between its neighbouring courses to avoid gaps at a bend.
    profile=[(0,1.12,'2e5158'),(.22,1.07,'47586a'),(.38,1.02,'82585a'),
      (.435,.96,'ab654d'),(.49,.955,'744543'),(.535,.934,'c48160'),
      (.555,.978,'daa477'),(.58,.942,'a96650'),(.734,.89,'ad6857'),
      (.78,.84,'894b43'),(.809,.884,'b45a3e'),(.85,.841,'c37856'),
      (.947,.806,'df9462'),(.963,.82,'ffcf87'),(.988,.789,'a88a4b'),
      (1,.723,'91a34b')]
    n=14
    rings=[]
    for j,(y,r,tint) in enumerate(profile):
        ring=[]
        for k in range(n):
            a=k*tau/n+seed
            weak=sin(3*a+seed)*.19+cos(5*a+seed*4)*.104+sin(4.13*k)*.07
            age=1+weak+.088*sin(7*a+j*.28)
            edge=unit(a)
            edge.x*=1.12
            edge.y*=.73
            cut=(.085*cos(a*3+seed)+.049*sin(7*a+seed+j*.19))*(1-y*.68) if j else 0
            recede=unit(seed*.51)*(.19*y+.12*sin(y*4.1+seed))
            ring.append(c+UP*(h*y+cut)+width*(edge*(r*age)+recede))
        rings.append(ring)
    for j,(low,high) in enumerate(zip(rings,rings[1:])):
        col=profile[j][-1],profile[j+1][-1]
        for k in range(n):
            t=(k+1)%n
            f.part([low[k],low[t],high[t],high[k]],[(0,1,2),(0,2,3)],[col[0]]*2+[col[1]]*2)
    for k in range(n):
        f.part([rings[-1][k],rings[-1][(k+1)%n],c+UP*(h+.03)],[(0,1,2)],['719148','94ab51','bdc65c'])
    f.part(rings[0],[tuple(reversed(range(n)))],profile[0][-1])

def pine(f,c,height,j):
    f.shaft(c,c+UP*height,.036*height,.014,'663b2c',5)
    for k in range(4):
        p=c+UP*height*(.18+k*.184)
        r=(.31-k*.056)*height
        a=j*.6+k*.76
        f.shaft(p,p+UP*height*(.35-.028*k),r,r*.053,
                ['194754',['31604c','507a50','588b46','adb957'][k]],7)
        for l in range(4):
            d=unit(a+l*pi*.5)
            f.shaft(p+d*r*.72-UP*(.03*height),p+UP*height*.168,
                    r*.41,r*.17,['244d45','629441'],5)

def hoodoo():
    f=Form()
    bluff(f,ORIGIN,5.12,1.27,1.81)
    bluff(f,V((-.86,-.36,0)),3.68,.81,3.27)
    bluff(f,V((.58,-.44,0)),2.38,.89,4.45)
    for j in range(4):
        pine(f,unit(j*2.38)*.31+UP*5.036,[1.15,.83,.7,.46][j],j)
    pine(f,V((-.95,-.5,3.59)),.64,5)
    f.finish('HoodooGrove')
    f=Form()
    bluff(f,ORIGIN,4.36,1.41,4.36)
    bluff(f,V((.59,.74,0)),4.98,.87,2.81)
    bluff(f,V((-.46,-.77,0)),3.83,.72,1.04)
    for j in range(3):
        d=unit(j*2.41)*.52+UP*4.29
        for k in range(5):
            a=k*2.5
            f.shaft(d+unit(a)*.16,d+unit(a)*.23+UP*(.16+.09*sin(k)),.16,.094,
                    ['2e5945','81973e'],6)
    f.finish('HoodooShelf')

def cress():
    f=Form()
    # Silver bells in the grass outside the shadow gallery.
    for j in range(9):
        a=j*2.4
        d=unit(a)
        f.leaf(d*.018,d*(.38+.16*sin(j))+UP*(.32+.14*cos(j*4)),.119,unit(a+pi/2),
               '15374b','63ba9b',UP*.118)
    for j in range(4):
        d=unit(j*2.4)
        p=UP*(.91-.115*j)+d*(.08+.07*j)
        q=p+UP*.064+d*.114
        k=q+d*.099-UP*.04
        f.shaft(ORIGIN,p,.016,.01,['10605c','9ce0b9'],5)
        f.shaft(p,q,.011,.009,'9ce0b9',4)
        f.shaft(q,k,.009,.012,'9ce0b9',4)
        f.shaft(k-UP*.125,k,.049,.024,['6799e6','ffffed'],6)
        for t in range(6):
            a=t*tau/6
            f.leaf(k-UP*.02,k+unit(a)*.094-UP*.163,.035,unit(a+pi/2),
                   '79cac8','fff6db',unit(a)*.026)
        f.shaft(k-UP*.155,k-UP*.218,.018,.028,['ffce53','fff4c8'],5)
    f.finish('MoonCress')

def lotus():
    f=Form()
    for j in range(3):
        d=unit(j*2.39)*.236
        cols=['315553','6fa855','307f65']
        f.shaft(d,d+UP*.022,.215,.29,cols[j],10)
    p=UP*.069
    for i in range(15):
        a=i*tau/7.5
        t=i>7
        f.leaf(p,p+unit(a)*(.235 if t else .35)+UP*(.255 if t else .17),
               .106,unit(a+pi/2),'ffad84','fffde9' if t else 'ffedef',UP*-.035)
    f.shaft(p,p+UP*.129,.075,.085,['ef8130','fff28b'],8)
    f.finish('FloatingLotus')

def sconce():
    # The lower finial rests on the local plane. The wall mounts at +Y.
    f=Form()
    dark='4e302c'
    gold='dfa257'
    glint='fff1b0'
    wire='775035'
    blue='116276'
    for h,e,r,R,tone in [
      (0,.134,.021,.081,[gold,glint]),(.134,.23,.081,.05,dark),(.23,.342,.055,.221,[wire,gold]),
      (.342,.38,.242,.239,glint),(.38,.455,.201,.229,blue),(.455,.99,.21,.151,['ff9345','fffaaf']),
      (.99,1.014,.176,.176,glint),(1.014,1.052,.193,.183,wire),
      (1.052,1.096,.234,.247,[gold,glint]),(1.096,1.224,.246,.081,[blue,dark]),
      (1.224,1.341,.085,.028,[gold,glint])]:
        f.shaft(UP*h,UP*e,r,R,tone,8)
    for j in range(8):
        d=unit(j*tau/8)
        f.shaft(d*.225+UP*.434,d*.166+UP*.999,.015,.012,wire,5)
        f.shaft(d*.218+UP*.439,d*.213+UP*.547,.029,.007,gold,5)
        f.shaft(d*.163+UP*1.139,d*.047+UP*1.295,.012,.009,gold,4)
    f.shaft((0,.29,.34),(0,.29,1.14),.101,.1,dark,6)
    f.shaft((0,.02,.295),(0,.29,.435),.043,.036,wire,6)
    f.shaft((0,.02,1.175),(0,.29,1.078),.043,.036,gold,6)
    f.finish('CopperSconce')

def brazier():
    f=Form()
    for z,e,r,R,tone in [
       (0,.119,.64,.62,'302a3b'),(.119,.18,.621,.618,'bd6a38'),(.18,.32,.572,.419,'594154'),
       (.32,1.37,.34,.312,['292431','69443a']),(1.37,1.43,.411,.4,'dc8544'),
       (1.43,1.54,.427,.382,'583941'),(1.54,1.77,.363,.672,['292333','a04f31']),
       (1.77,1.84,.691,.697,'ffba54'),(1.84,1.93,.66,.694,'e57835'),
       (1.93,1.959,.628,.563,'ff761a')]:
        f.shaft(UP*z,UP*e,r,R,tone,8)
    for j in range(8):
        d=unit(j*tau/8)
        f.shaft(d*.351+UP*.26,d*.317+UP*1.387,.018,.019,'c08049',5)
        f.shaft(d*.515+UP*1.572,d*.68+UP*2.097,.061,.031,['742f25','ffc363'],5)
        f.shaft(d*.68+UP*2.097,d*.637+UP*2.229,.038,.009,'ffe6af',4)
    f.finish('FireBowl')

basalt()
hoodoo()
cress()
lotus()
sconce()
brazier()
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'chambers.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_materials='EXPORT',export_normals=True,export_texcoords=False,
    export_animations=False,export_cameras=False,export_lights=False)
for i,o in enumerate(bpy.context.scene.objects):
    o.location=([0,4.15,8.55,11.3,12.7,14.2,16.1][i],0,0)
bpy.ops.wm.save_as_mainfile(filepath=str(artist/'chambers.blend'))
