"""Small objects of Mumu Planet. Run from the project root with Blender 5.2."""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
from math import cos,sin,pi,tau
import bpy
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'fog-harbor'))
from lamps import (V,rod,stack,skin,finish,parts,stage,shade,ink,metal,ochre,gold,pale,deep,
                   sea,green,edge,red,silk,wood,dark,amber,paper,heart)
oak='b67541';cedar='714029';wheat='dfa463';rope='e6bc81';ivory='fae9c1'
iron='304153';grass='499052';lime='9dc252';leaf='235751';snow='def4fa'
# Coordinates below follow the game. +Z is the front, +Y is up.
def xyz(x,y,z):return V((x,-z,y))
def bar(a,b,r,c,w=None,d=None,n=6):rod(xyz(*a),xyz(*b),r,w if w is not None else r,c,d,n)
def box(x,y,z,w,h,d,c,tilt=0,yaw=0,bevel=.009):
    b=min(w*.22,d*.22,bevel)
    W=w/2;D=d/2
    def pt(u,v,t):
        u,v=u*cos(tilt)-v*sin(tilt),v*cos(tilt)+u*sin(tilt)
        return xyz(x+u*cos(yaw)+t*sin(yaw),y+v,z+t*cos(yaw)-u*sin(yaw))
    corners=[(-W+b,D),(W-b,D),(W,D-b),(W,-D+b),(W-b,-D),(-W+b,-D),(-W,-D+b),(-W,D-b)] if b else [(-W,D),(W,D),(W,-D),(-W,-D)]
    skin([[(pt(u,v,t),c) for u,t in corners] for v in [-h/2,h/2]])
def dot(x,y,z,r,c):
    skin([[(xyz(x+r*size*cos(a*pi/3),y+r*offset,z+r*size*sin(a*pi/3)),c) for a in range(6)] for offset,size in [(-.92,.31),(0,1),(.92,.31)]])
def band(y,r,h,c,n=12):stack([(y-h/2,r,c),(y+h/2,r,c)],n)
def chain(x,y,z,r,w,c,n=16,flat=False):
    def at(i):
        a=tau*i/n
        return (x+r*cos(a),y if flat else y+r*sin(a),z+r*sin(a) if flat else z)
    for i in range(n):bar(at(i),at(i+1),w,c,n=4)
def seal(x,y,z,s):
    box(x,y,z,.62*s,.378*s,.026*s,ivory)
    for side in [-1,1]:
        bar((x+.30*s*side,y+.17*s,z+.016*s),(x,y-.035*s,z+.019*s),.014*s,ochre,n=4)
    bar((x,y,z+.02*s),(x,y,z+.055*s),.077*s,red,.061*s,silk,8)
    box(x,y,z+.06*s,s*.057,s*.057,.008*s,pale,pi/4,bevel=0)
def knot(x,y,z,s):
    for k in [-1,1]:
        a=(x,y,z);b=(x+.08*k*s,y+.042*s,z+.025*s)
        bar(a,b,s*.021,red,s*.034,silk)
        bar(b,(x,y-.025*s,z),s*.025,silk,s*.014,red)
        bar(a,(x+.056*s*k,y-s*(.159+.052*k),z+.044*s),s*.018,red,s*.026,silk,4)
    dot(x,y,z+.032*s,.031*s,gold)
def leaflet(x,y,z,a,r,h,w,c,tip):
    def at(d,t,l):return xyz(x+d*cos(a)-l*sin(a),y+t,z+d*sin(a)+l*cos(a))
    skin([[(at(d,t+v,u),col) for u,v in [(-b,0),(0,b*.37),(b,0),(0,-b*.22)]]
        for d,t,b,col in [(0,0,w*.12,c),(.56*r,.68*h,w,c),(r,h,w*.07,tip)]])
def bloom(x,y,z,r,col,n=6):
    for j in range(n):leaflet(x,y,z,tau*j/n,r,r*.39,r*.29,col,ivory)
    dot(x,y+r*.19,z,r*.4,gold)
def export(group):
    bpy.ops.object.select_all(action='DESELECT')
    live=[o for o in parts if not o.get('edition')]
    for ob in live:ob.select_set(True)
    bpy.context.view_layer.objects.active=live[0]
    bpy.ops.export_scene.gltf(filepath=str(stage/(group+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_vertex_color='ACTIVE',export_materials='NONE')
    for i,o in enumerate(live):o['edition']=group
def barrel():
    band(.60,.473,1.16,metal,16)
    for j in range(16):
        c=[cedar,oak,'965331','bc6d36'][j%4]
        def point(d,h,r):
            a=tau*(j+d)/16
            return xyz(r*sin(a),h,r*cos(a))
        skin([[(point(d,h,R),C)for d,R in [(-.483,r),(.483,r),(.469,r-.041),(-.469,r-.041)]]
            for h,r,C in [(0,.482,cedar),(.15,.507,c),(.6,.545,c),(1.045,.507,c),(1.19,.482,wheat)]])
    for h,r in [(.09,.511),(.317,.543),(.896,.539),(1.117,.51)]:
        stack([(h-.045,r,metal),(h-.03,r+.011,iron),(h+.022,r+.011,iron),(h+.041,r,gold)],16)
        for k in range(8):
            a=tau*k/8;bar((r*sin(a),h,r*cos(a)),((r+.027)*sin(a),h,(r+.027)*cos(a)),.025,ochre,.017,pale)
    for i in range(3):band(.534+i*.059,.558,.049,rope if i%2 else wheat,16)
    for j in range(-3,4):box(j*.118,1.181,0,.113,.026,2*(.459**2-(abs(j*.118)+.052)**2)**.5,[oak,wheat][j%2])
    chain(0,1.194,0,.454,.025,ochre,20,True)
    band(1.201,.086,.023,metal,8);band(1.217,.066,.014,gold,8)
    seal(.0,.55,.562,.45);finish('Cask')
def cargo():
    box(0,.54,0,.944,.94,.944,cedar)
    for k in range(4):
        a=k*pi/2
        def plank(u,y,t,w,h,d,c,roll=0):
            box(u*cos(a)+t*sin(a),y,t*cos(a)-u*sin(a),w,h,d,c,roll,a,0)
        for i in range(-2,3):plank(.173*i,.54,.476,.164,.846,.04,[oak,'995430','ac6838'][i%3])
        for s in [-1,1]:
            plank(s*.466,.54,.479,.122,.84,.086,wheat)
            plank(0,.54+s*.472,.48,1.074,.129,.117,wheat)
            for b in [-1,1]:
                plank(s*.45,.54+.47*b,.544,.143,.116,.025,iron)
                plank(s*.45,.54+.47*b,.561,.051,.051,.019,gold,pi/4)
        plank(0,.54,.514,1.047,.129,.045,oak,.78)
    for i in range(-2,3):box(i*.182,1.02,0,.173,.085,.877,oak if i%2 else wheat)
    for k in [-1,1]:box(k*.33,1.069,0,.051,.019,.87,iron)
    seal(-.07,.603,.543,.82);finish('Consignment')
def bouquets():
    stack([(0,.29,iron),(.066,.304,gold),(.086,.266,deep),(.341,.408,green),(.398,.412,deep),(.421,.427,gold),(.466,.427,pale),(.477,.39,sea),(.49,.39,metal)],12)
    for i in range(12):
        a=i*tau/12
        bar((.309*cos(a),.155,.309*sin(a)),(.396*cos(a),.348,.396*sin(a)),.019,ochre,.043,pale,4)
        leaflet(0,.42,0,a,.53,.197+.14*sin(i*4),.134,leaf,grass)
        leaflet(0,.42,0,a+.1,.29,.337+.105*sin(i*5),.104,grass,lime)
    for i in range(8):
        a=tau*i/7;r=.306 if i!=7 else 0
        x=r*cos(a);z=r*sin(a);h=.78+.119*sin(i*2.58)+(.19 if i==7 else 0)
        bar((x*.55,.48,z*.55),(x,h,z),.017,grass,n=4);bloom(x,h,z,.161,[silk,ivory,'ffaf57'][i%3])
    finish('FlowerUrn')
    box(0,.21,0,1.95,.375,.519,cedar)
    for j in range(-5,6):box(.17*j,.22,.259,.16,.32,.031,oak if j%3 else wheat,bevel=0)
    for h in [.071,.39]:box(0,h,0,2.045,.08,.595,oak)
    for k in [-1,0,1]:
        box(k*.89,.217,.302,.08,.403,.031,iron)
        for h in [.07,.384]:dot(k*.89,h,.329,.025,gold)
    for i in range(11):
        u=(i-5)*.173;h=.604+.091*sin(i*5)
        for k in range(4):leaflet(u,.366,0,1.31*k+i,.309,.138+.068*sin(i+k),.101,leaf,lime)
        v=.115*sin(i*4.4)
        bar((u,.415,0),(u,h,v),.012,grass,n=4);bloom(u,h,v,.125,[ivory,silk,ivory,'8cbdee'][i%4],5)
    finish('WindowGarden')

def harbor():
    barrel();cargo();bouquets()
    stack([(0,.218,iron),(.049,.261,ochre),(.068,.255,gold),(.094,.174,sea),(.123,.179,green),(.139,.194,gold)])
    shade(.143,False);finish('PierLight')
    # Suspended wire cage and scalloped metal leaves, origin at the window centre
    stack([(-.343,.021,gold),(-.275,.066,red),(-.259,.11,gold),(-.224,.162,metal),(-.19,.179,pale),(-.181,.145,sea)],10)
    stack([(-.184,.139,amber),(.017,.17,heart),(.188,.136,paper)],10)
    stack([(.18,.182,metal),(.202,.203,gold),(.22,.185,pale),(.238,.188,green),(.269,.118,sea),(.29,.067,gold),(.335,.034,metal)],10)
    for j in range(5):
        a=j*tau/5
        bar((.14*cos(a),-.192,.14*sin(a)),(.172*cos(a),0,.172*sin(a)),.014,metal,.011,gold,4)
        bar((.172*cos(a),0,.172*sin(a)),(.14*cos(a),.201,.14*sin(a)),.011,gold,.014,metal,4)
        dot(.172*cos(a),0,.172*sin(a),.027,green)
    chain(0,.351,0,.059,.012,ochre,10);finish('Sconce')
    # An embossed winged letter for the blue door
    for z,s,c in [(.015,.565,metal),(.04,.534,gold),(.063,.452,deep),(.081,.39,green)]:
        box(0,0,z,s,s,.028,c,pi/4)
    for k in [-1,1]:
        for i in range(3):box(k*(.26-.025*i),.045-.069*i,.101,.177-i*.028,.056,.028,pale,k*.377)
        dot(0,.287*k,.081,.037,pale)
    seal(0,0,.113,.668);finish('LetterTile')
    bar((0,0,0),(0,0,.055),.098,metal,.103,gold,10)
    bar((0,0,.049),(0,0,.12),.068,green,.048,sea)
    dot(0,0,.129,.063,gold);chain(0,-.117,.115,.107,.021,gold)
    box(0,-.261,.034,.113,.113,.043,ochre,pi/4);finish('DoorPull')
    # Quay rope wraps, with a dropped loop, are sleeves around the existing timber.
    for j in range(4):
        stack([(.076*j,.25,oak),(.076*j+.019,.277,rope),(.076*j+.057,.277,'f8d298'),(.076*j+.076,.25,wheat)],12)
    for a in range(0,360,30):
        u=a*pi/180
        bar((.272*sin(u),.005,.272*cos(u)),(.278*sin(u+.24),.288,.278*cos(u+.24)),.01,wheat,n=4)
    chain(.087,.076,.28,.109,.027,rope,12)
    knot(-.041,.19,.297,.94)
    finish('Hawser')
    # Cork ring with stitched bands and a loose lifeline
    for j in range(32):
        def point(theta,r):return (r*cos(theta),r*sin(theta),0)
        a=j*tau/32;b=(j+1)*tau/32
        col=ivory if j%8<=1 else red if j%8 in [2,7] else silk
        bar(point(a,.315),point(b,.315),.079,col,n=8)
        bar(point(a,.417),point(b,.417),.013,rope,n=4)
        if j%8==1:bar(point(a,.242),point(a,.429),.023,gold,n=5)
    finish('Lifebelt')
    stack([(-.02,.134,iron),(.073,.148,gold),(.091,.127,sea),(.141,.112,deep),
           (.165,.109,gold),(.177,.077,wood),(.716,.079,oak),(.733,.099,metal),
           (.757,.111,gold),(.775,.103,green),(.859,.11,sea),(.884,.129,pale),
           (.921,.117,ochre),(.949,.103,iron),(.981,.11,green),(1.014,.088,gold),(1.032,.047,pale)],8)
    for s in [-1,1]:
        box(.08*s,.514,0,.014,.262,.039,wheat,bevel=0)
        box(0,.509,.082*s,.071,.071,.017,gold,pi/4,bevel=0)
    finish('RailPost')
    # Stout ferrule and a faceted compass tip, no cloth on the mast itself
    stack([(-.361,.101,metal),(-.327,.119,gold),(-.284,.101,green),(-.107,.12,sea),
          (-.085,.143,gold),(-.05,.122,pale),(.002,.098,iron),(.094,.157,green),
          (.108,.167,gold),(.132,.153,pale),(.252,.058,sea),(.313,.023,gold)],8)
    for i in range(4):
        a=i*pi/2
        bar((.108*cos(a),-.248,.108*sin(a)),(.127*cos(a),-.15,.127*sin(a)),.008,ochre,.027,gold,4)
    finish('Finial')
    stack([(-1.036,.042,red),(-.988,.112,ochre),(-.865,.063,gold),(-.836,.293,metal),(-.817,.442,ochre),
        (-.773,.448,pale),(-.729,.431,gold),(-.676,.374,metal),(-.628,.355,sea),(-.593,.353,gold),
        (-.31,.28,ochre),(-.258,.281,gold),(-.221,.269,green),(-.162,.267,deep),(-.143,.224,gold),(-.103,.137,pale),(-.084,.082,metal)],16)
    for j in range(12):
        a=tau*j/12
        bar((.333*cos(a),-.566,.333*sin(a)),(.305*cos(a),-.337,.305*sin(a)),.028,gold,.047,pale,4)
    chain(0,-.054,0,.099,.027,gold,12);knot(0,-1.024,0,1.2);finish('DepartureBell')
    box(0,0,0,1.4,.88,.151,wood)
    box(0,0,.081,1.365,.836,.068,gold)
    box(0,0,.117,1.281,.763,.067,deep)
    seal(0,0,.17,1.21)
    for k in [-1,1]:
        for j in range(3):box(k*(.471-j*.017),.122-.097*j,.173,.208-.024*j,.063,.048,pale,k*.5)
        chain(.473*k,.451,0,.096,.026,ochre,10)
    finish('MailSign')
    # Keep the names legible on both faces of the existing CanvasTexture.
    box(0,0,0,2.014,.65,.086,wood)
    for k in [-1,1]:
        box(0,.337*k,0,2.157,.096,.171,cedar)
        box(0,.303*k,0,2.18,.026,.196,gold)
        bar((.5*k,-2.96,0),(.5*k,-.286,0),.086,wood,.069,oak,8)
        for h in [-.481,-.612,-2.462]:
            bar((k*.5,h,0),(k*.5,h+.056,0),.096,ochre,.092,pale,8)
        box(1.023*k,0,0,.108,.791,.143,sea)
        for s in [-1,1]:
            box(1.022*k,.331*s,0,.131,.131,.192,gold,pi/4)
            dot(1.022*k,.331*s,.103,.047,green)
        knot(k*.84,-.385,0,.835)
    box(0,.421,0,.354,.148,.187,sea)
    box(0,.462,0,.172,.172,.177,ochre,pi/4)
    dot(0,.476,.093,.053,pale)
    finish('RouteFrame')
    # Slim strips wrap existing window planters without replacing their seeded petals.
    box(0,-.124,.201,1.67,.04,.029,deep,bevel=0)
    for k in [-1,1]:
        box(.666*k,0,.236,.081,.321,.03,iron,bevel=0)
        for y in [-.109,.108]:dot(.666*k,y,.261,.024,gold)
    box(0,-.022,.222,.168,.168,.036,sea,pi/4,bevel=0)
    box(0,-.022,.247,.091,.091,.016,pale,pi/4,bevel=0)
    finish('PlanterBand')
    bar((0,0,-.081),(0,0,.047),.267,metal,.253,gold,16)
    bar((0,0,.041),(0,0,.064),.213,iron,.187,green,16)
    bar((0,0,.065),(0,0,.091),.159,deep,.141,sea,12)
    for j in range(8):dot(.212*cos(j*pi/4),.212*sin(j*pi/4),.064,.018,pale)
    for k in [-1,1]:box(.055*k,.047,.096,.008,.126,.012,edge,-.63,bevel=0)
    finish('Porthole')
    for w,h,z,c in [(1.218,.88,0,metal),(1.157,.823,.061,gold),(1.061,.717,.092,deep)]:
        box(0,0,z,w,h,.077,c)
    for k in [-1,1]:
        for y in [-.128,.055]:box(.149*k,y,.171,.407,.083,.055,gold,-k*.56)
        for s in [-1,1]:dot(.47*k,.289*s,.141,.035,pale)
    finish('LiftPlaque')
    stack([(-.048,.204,wood),(.015,.246,iron),(.038,.259,gold),(.073,.224,sea),(.112,.181,deep),(.121,.171,wheat)],10)
    band(.128,.123,.013,oak,10)
    for i in range(4):
        a=tau*i/4;dot(.226*cos(a),.071,.226*sin(a),.029,pale)
    finish('TimberCap')
    export('coast')
def woodland():
    stack([(-.36,.58,metal),(.01,.649,cedar),(.34,.526,wood),(.411,.537,oak),(.432,.487,wheat)],12)
    for i in range(10):
        a=i*tau/10
        bar((.545*cos(a),-.076,.545*sin(a)),(.479*cos(a),.383,.479*sin(a)),.145,cedar,.059,oak,5)
        if i%2:leaflet(.49*cos(a),.085,.49*sin(a),a,.196,.186,.102,grass,lime)
    for i in range(4):band(.438+i*.006,.456-i*.071,.007,[oak,wheat][i%2],16)
    for k in [-1,1]:
        leaflet(0,.461,-.256,pi/2+.265*k,.483,.018,.093,grass,lime)
        for j in range(3):bar((0,.508,-.14+.107*j),(.11*k,.514,-.042+.11*j),.008,ivory,n=4)
    bar((0,.489,-.338),(0,.525,.302),.018,leaf,n=5)
    for i in range(3):bloom(.44+.08*i,.22+.054*i,.219-.073*i,.091,ivory)
    finish('LeafStump')
    stack([(-.18,.151,wood),(.108,.137,cedar),(.136,.149,gold),(.16,.084,deep),
       (1.16,.071,oak),(1.48,.069,wheat),(1.536,.079,green),(1.583,.049,gold)],8)
    for y,w,h,d,c in [(1.12,.834,.612,.116,wood),(1.12,.783,.55,.143,green),(1.12,.685,.472,.163,ivory),
            (.794,.864,.059,.174,gold),(1.437,.961,.076,.27,deep),(1.487,.842,.047,.168,gold)]:box(0,y,0,w,h,d,c)
    for j in range(3):box(-.061,1.235-.103*j,.09,[.416,.292,.375][j],.018,.01,sea,bevel=0)
    seal(.203,1.015,.123,.339);knot(-.29,.803,.11,1.1)
    for k in [-1,1]:dot(.298*k,1.315,.094,.026,ochre)
    for i in range(6):leaflet(0,.032,0,i*1.14,.337,.17+.07*sin(i),.069,leaf,grass)
    finish('SurveyNote')
    stack([(-.092,.367,iron),(.071,.39,'818087'),(.11,.341,'c4bfa5'),(.156,.326,wood),
        (.19,.309,gold),(.227,.291,deep),(.334,.328,green),(.374,.409,wood),(.405,.441,oak),
        (.462,.443,gold),(.503,.397,wheat),(.51,.321,cedar)],12)
    for i in range(8):dot(.326*cos(i*pi/4),.29,.326*sin(i*pi/4),.031,pale)
    finish('BaitTray')
    # Rear pivot stays fixed. The open side faces the approach, even as the lid closes.
    for j in range(6):
        z=-.125-j*.25
        box(0,.621,z,1.555,.108,.241,[oak,wheat,'ad6332'][j%3])
        for s in [-1,1]:box(s*.717,.309,z,.096,.562,.237,[cedar,oak][j%2])
    for k in [-1,1]:
        box(.619*k,.701,-.75,.107,.078,1.55,iron)
        for z in [-.116,-.74,-1.362]:dot(.619*k,.739,z,.036,gold)
        for h in [.082,.517]:box(k*.77,h,-.75,.073,.113,1.51,wheat)
    for z in [-1.47,-.049]:
        box(0,.573,z,1.56,.148,.107,cedar);box(0,.671,z,1.602,.064,.119,gold)
    # Slatted front stays attached to the hinged lid.
    box(0,.066,-1.461,1.48,.102,.083,cedar)
    for j in range(-4,5):box(j*.149,.302,-1.463,.051,.436,.055,wood)
    for k in [-1,1]:dot(.588*k,.068,-1.505,.035,gold)
    for j in range(4):box(0,.089+.127*j,-.071,1.416,.116,.067,oak)
    for j in [-1,1]:box(j*.366,.349,-.026,.632,.059,.052,wheat,.43*j)
    box(0,.694,-.75,.422,.045,.422,sea,yaw=.785)
    for i in range(4):dot(.131*cos(i*.7+.53),.728,-.75+.131*sin(i*.7+.53),.047,pale)
    dot(0,.726,-.793,.087,ivory);finish('SnareBox')
    stack([(-.051,.057,cedar),(.063,.059,wood),(.1,.065,gold),(.131,.046,oak),(.774,.041,wheat),(.814,.063,green),(.893,.06,rope)],7)
    knot(0,.8,.06,.84);finish('SnareHook')
    stack([(-.13,.093,wood),(.04,.113,green),(.112,.078,gold),(.143,.046,metal),(.935,.033,wood),(1.067,.054,gold)],8)
    for i in [-1,1]:leaflet(0,.361+.106*i,0,pi if i==1 else 0,.216,.112,.058,grass,lime)
    knot(0,.751,.048,.66);finish('PinStem')
    for j in range(4):
        a=j*pi/2
        def blade(u,v,z):return xyz(u*cos(a)-v*sin(a),v*cos(a)+u*sin(a),z)
        c=gold if j%2 else silk
        skin([[(blade(x,w,z),col),(blade(x,0,z+.036),col),(blade(x,-w,z),col),(blade(x,0,z-.015),col)]
             for x,w,z,col in [(.012,.025,0,red),(.169,.124,.02,c),(.362,.104,.066,c),(.469,.014,.114,pale)]])
    bar((0,0,-.086),(0,0,.101),.089,sea,.073,gold,10);dot(0,0,.113,.056,pale);finish('Pinwheel')
    bar((0,-.04,0),(0,.611,0),.024,leaf,.018,grass)
    for i in range(4):leaflet(0,.116+i*.08,0,i*2.3,.235,.131,.089,grass,lime)
    finish('RunnerStem')
    bloom(0,0,0,.29,ivory,9);bloom(0,.012,0,.159,pale,6);dot(0,.043,0,.087,gold);finish('RunningDaisy')
    for bud in [True,False]:
        stack([(-.017,.539,leaf),(.024,.578,grass),(.051,.559,lime),(.029,.466,grass),(.04,.031,green)],13)
        for j in range(9):
            a=j*tau/9
            bar((0,.043,0),(.533*cos(a),.052,.533*sin(a)),.009,lime,.004,lime,4)
        for j in range(7):leaflet(0,.044,0,tau*j/7,.12 if bud else .345,.323 if bud else .112,.052 if bud else .112,'e15e83','f6afbd')
        for j in range(6):leaflet(0,.052,0,tau*j/6+.44,.079 if bud else .237,.341 if bud else .244,.054 if bud else .094,'ff9fac',ivory)
        if not bud:dot(0,.138,0,.079,gold)
        finish('LotusBud' if bud else 'WaterLily')
    stack([(-.23,1.02,'554949'),(.032,1.145,'605650'),(.122,1.13,'978b77'),(.167,1.03,'c9b993'),(.176,.951,'998966'),(.177,.892,metal)],12)
    for i in range(12):
        a=tau*i/12
        bar((.912*cos(a),.162,.912*sin(a)),(.976*cos(a),.172,.976*sin(a)),.016,ochre,.026,pale,4)
        if i%3==0:
            for j in [-1,0,1]:leaflet(cos(a),.031,sin(a),a+.55*j,.265,.128,.065,leaf,lime)
    finish('TrapBed')
    export('wild')

def voyage():
    # Pivot at the hinge, with a separate fixed socket for the original status lamp.
    stack([(-.04,.107,metal),(.084,.096,iron),(.13,.066,gold),(.169,.056,deep),
        (.672,.045,sea),(.719,.084,gold),(.763,.092,metal),(.802,.13,red),
        (.903,.16,silk),(.958,.136,red),(.98,.129,gold),(1.014,.081,pale)],12)
    for i in range(4):band(.23+i*.091,.058,.026,ochre)
    for a in [0,pi]:bar((0,0,0),(0,0,.14*cos(a)),.107,iron,.073,gold,10)
    bar((0,.894,.131),(0,.894,.167),.071,ochre,.057,pale,8);finish('IgnitionGrip')
    stack([(-.044,.439,iron),(.047,.456,wood),(.084,.421,gold),(.121,.407,deep),
         (.184,.383,green),(.207,.351,metal),(.55,.325,iron),(.584,.369,gold),
         (.623,.37,green),(.741,.373,sea),(.774,.394,gold),(.832,.343,iron),(.881,.293,metal)],12)
    for i in range(10):
        a=tau*i/10
        bar((.344*cos(a),.179,.344*sin(a)),(.315*cos(a),.543,.315*sin(a)),.024,ochre,.022,gold,4)
        dot(.411*cos(a),.113,.411*sin(a),.026,pale)
    chain(0,.66,.378,.153,.031,gold,16)
    for s in [-1,1]:box(.236*s,.906,0,.08,.26,.229,ochre)
    finish('IgnitionSocket')
    for k in [-1,1]:
        x=k*.541
        bar((x-.019,0,0),(x+.019,0,0),.517,iron,.513,gold,32)
        for j in range(12):
            a=tau*j/12
            dot(x,.516*cos(a),.516*sin(a),.024,pale)
    finish('DialRims')
    bar((0,0,-.18),(0,0,.01),.176,metal,.189,gold,10)
    bar((0,0,.01),(0,0,.044),.157,sea,.131,green,10)
    chain(0,-.12,.118,.118,.019,gold,12)
    bar((0,0,.044),(0,0,.133),.079,iron,.068,pale,8)
    finish('DrawerRing')
    export('voyage')
def shrine():
    # Open-sided miniature votives. Channels with red=1 carry warm paper light.
    stack([(-.045,.111,iron),(.011,.161,metal),(.039,.158,gold),(.062,.112,sea),(.116,.138,green),(.137,.157,pale)],8)
    stack([(.13,.092,'62add6'),(.219,.112,'a6ffff'),(.317,.076,'cafcff')],8)
    for i in range(4):
        a=pi*i/2
        bar((.112*cos(a),.128,.112*sin(a)),(.087*cos(a),.321,.087*sin(a)),.015,ochre,.012,gold,4)
    stack([(.315,.111,iron),(.331,.143,gold),(.35,.128,sea),(.411,.044,green),(.453,.019,pale)],8)
    finish('MoonVotive')
    # Shoulder plate on the outside of each baluster
    stack([(-.039,.127,iron),(.012,.152,gold),(.041,.128,deep),(.083,.121,green),(.103,.133,gold),(.129,.097,metal),(.144,.035,pale)],8)
    finish('GalleryCap')
    for name,c,t in [('Balance','13607c',gold),('Shadow','432d62','aba0ef'),('Sift','8f532b',wheat),
                    ('Water','0c7188','70dbfc'),('Fire','8a3024',silk),('Strata','61355c','d995ed')]:
        # Raised chapter badge. Six different silhouettes share one brass bezel.
        bar((0,0,-.013),(0,0,.027),.281,metal,.276,gold,12)
        bar((0,0,.028),(0,0,.054),.239,c,.219,c,12)
        for j in range(8):
            a=tau*j/8;dot(.25*cos(a),.25*sin(a),.04,.017,pale)
        def stroke(u,v,x,y,r=.014):bar((u,v,.071),(x,y,.071),r,t,n=5)
        if name=='Balance':
            stroke(0,-.14,0,.157);stroke(-.146,.062,.146,.062)
            for s in [-1,1]:
                stroke(s*.117,.058,s*.117,-.04);stroke(s*.166,-.049,s*.063,-.049,.03)
        elif name=='Shadow':
            for j in range(12):
                a=j*.32+1.27
                stroke(.144*cos(a),.144*sin(a),.144*cos(a+.32),.144*sin(a+.32),.022+.023*sin(j*pi/12))
            dot(.073,.02,.084,.037,pale)
        elif name=='Sift':
            for i in range(-1,2):
                stroke(.081*i,-.124,.081*i,.124);stroke(-.124,.081*i,.124,.081*i)
        elif name=='Water':
            for j in range(8):
                a=tau*j/8
                def wave(q):return (.112*cos(q)*(1-.69*sin(q)),.151*sin(q))
                stroke(*wave(a),*wave(a+pi/4),.021)
            dot(0,-.061,.074,.039,pale)
        elif name=='Fire':
            for j in range(-1,2):stroke(.036*j,-.118,.102*j,.163-.078*abs(j),.041)
        else:
            for i in range(-1,2):
                stroke(-.134,.08*i,.04,.08*i-.045,.023);stroke(.04,.08*i-.045,.134,.08*i+.014,.023)
        finish('Mark'+name)
    export('hall')
harbor();woodland();voyage();shrine()
for i,o in enumerate(parts):o.location=(2.69*(i%6),-2.55*(i//6),0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(here/'workbench.blend'),compress=True)
