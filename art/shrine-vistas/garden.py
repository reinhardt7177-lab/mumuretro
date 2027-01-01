"""Moon gardens • edition III. Blender 5.2. All dimensions in Three.js metres.
Run from the repository. Use -- shadow (etc.) for an iteration, full run for the .blend.
"""
import bpy,sys,pathlib,random,json
from math import pi,tau,cos,sin,sqrt
from mathutils import Vector

HERE=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
import build as b
from build import shaft,part,slab,rod,jewel,curve,join,mix
b.OUT=HERE.parents[1]/'tmp/shrine-garden'
b.OUT.mkdir(exist_ok=True,parents=True)
navy='121932'
bronze='976037'
aurum='ebb85c'
pale='ffe3a2'
porcelain='b7f4ff'
lagoon='38cbd5'
violet='7564b8'
jade='195474'
ALLOY=1
LIT=2
OPAL=4
LILY=11
FOIL=5
STREAM=6
BLOOM=7

def place(x,y,z,yaw=0,scale=1):
    return [round(float(f),4) for f in (x,y,z,yaw,scale)]
def issue(name,transforms):
    assert len(transforms) and len(b.verts) and not any(t[4]<=0 for t in transforms)
    item=b.save(name)
    # Keep one prototype per mesh. The runtime draws all transforms in one call.
    item['stations']=json.dumps(transforms,separators=(',',':'))
    catalogue.append((item,transforms))

def ring(x,y,z,r,w,c,m=ALLOY,n=20,a0=0,a1=tau):
    curve([(x+r*cos(a0+(a1-a0)*i/n),y+r*sin(a0+(a1-a0)*i/n),z)
          for i in range(n+1)],w,w,c,m)

def star(x,y,z,r,h,color,m=ALLOY):
    # Faceted four-point compass, both faces modelled.
    edge=[(x+r*cos(a*pi/4)*(.31 if a%2 else 1),y+h*sin(a*pi/4)*(.31 if a%2 else 1),z)
          for a in range(8)]
    part(edge+[(x,y,z+r*.45),(x,y,z-r*.45)],[(i,(i+1)%8,j) for j in [8,9] for i in range(8)],color,m)

def crescent(x,y,z,r,c,m=ALLOY):
    # An actual crescent in relief, open towards the palm of the star.
    def pt(i):
        a=(.25+i*1.5/20)*pi
        center=cos(a)
        return [(x+r*(center+offset*sin(i*pi/20)**.85),y+r*sin(a),z+d*r*.09)
               for offset,d in [(0,-1),(.46,-1),(.46,1),(0,1)]]
    join([v for i in range(21) for v in pt(i)],4,c,m,False)

def lantern(k):
    glass,edge,panel,tip={
        1:('7edfff','1b8de5','253063','c6faff'),
        2:('ffd892','ff8139','772835','ffedac'),
        3:('79fafa','168fb6','134772','eafffb'),
        5:('eea5fe','ad64d5','44315d','ffefc0')
    }[k]
    # Swivel, bell, dark folded canopy and turned brass collars.
    ring(0,-.106,0,.10,.024,pale,n=10)
    shaft(0,0,[(-.19,.046),(-.24,.125),(-.294,.09),(-.41,.11)],aurum,8,ALLOY)
    shaft(0,0,[(-.36,.156),(-.47,.23),(-.58,.39),(-.65,.395)],panel,8)
    shaft(0,0,[(-.568,.399),(-.608,.433),(-.635,.407)],aurum,8,ALLOY)
    shaft(0,0,[(-.32,.12),(-.362,.182)],pale,8,ALLOY)
    if k==5:profile=[(-.64,.248),(-.85,.205),(-1.03,.069),(-1.36,.245),(-1.39,.23)]
    elif k==3:profile=[(-.64,.163),(-.99,.31),(-1.17,.29),(-1.34,.186),(-1.39,.135)]
    elif k==2:profile=[(-.64,.23),(-.77,.32),(-1.04,.29),(-1.29,.24),(-1.39,.22)]
    else:profile=[(-.64,.16),(-.906,.278),(-1.1,.236),(-1.282,.122),(-1.39,.043)]
    shaft(0,0,profile,[v for c in [edge,glass,tip,glass,edge] for v in [c]*8],8,OPAL)
    for i in range(6):
        a=tau*i/6
        def polar(r,h):return (cos(a)*r,h,sin(a)*r)
        rod(polar(.16,-.385),polar(.413,-.596),.016,pale,1,4)
        if k==1 and i%3!=0:continue
        path=[polar(.34,-.62),polar(.415,-1),polar(.265,-1.35)]
        if k==3:path[1]=polar(.367,-1.12)
        for j in range(2):rod(path[j],path[j+1],.023,aurum,1,4)
        jewel(*path[1],.047,.084,.046,tip,LIT)
    shaft(0,0,[(-1.33,.254),(-1.4,.29),(-1.51,.1),(-1.59,.06)],panel,8)
    shaft(0,0,[(-1.332,.275),(-1.388,.311)],aurum,8,ALLOY)
    shaft(0,0,[(-1.5,.132),(-1.552,.128)],pale,8,ALLOY)
    if k==1:
        crescent(.036,-.972,.015,.55,aurum)
        ring(.036,-.972,-.055,.578,.017,pale,n=24)
    if k==5:ring(0,-1,0,.437,.038,aurum,n=4,a0=pi/4,a1=tau+pi/4)
    if k==2:
        shaft(0,0,[(-.991,.327),(-1.049,.327)],bronze,8,ALLOY)
        for i in [-1,1]:rod((i*.33,-.64,0),(i*.5,-1.41,0),.035,aurum,1,4,.006)
    if k==3:
        for i in [-1,1]:curve([(i*x,y,0) for x,y in [(.1,-.36),(.32,-.57),(.49,-1),(.37,-1.32),(.1,-1.48)]],.041,.029,pale,1)
    for i in (-1,0,1):
        x=i*.147
        t=-1.68 if i else -1.96
        rod((x,-1.409,0),(x,t,0),.016,aurum,1,4)
        star(x,t,0,.065 if i else .105,.115 if i else .196,glass if i else pale,LIT if i else ALLOY)

def pier(k):
    shaft(0,0,[(-25,2.28),(-8,1.75),(-6,1.41),(-4,1.24),(-3.82,1.49),(-3.67,1.25),(-1.06,.96),(0,.91)],b.shale)
    for t in (-3.79,-1.22,-.53):
        shaft(0,0,[(t,1.25),(t+.12,1.29),(t+.19,1.11)],b.tile2)
        shaft(0,0,[(t+.083,1.31),(t+.121,1.29)],aurum,8,1)
    # Cloisonné spine and paired ribs under the lamp cage. Keep the pier's base
    # narrow enough to see the second tier of aqueducts between the towers.
    for j in range(8):
        a=tau*j/8
        def stem(r,t,h):
            return (r*cos(a)-t*sin(a),h,r*sin(a)+t*cos(a))
        for s in (-1,1):
            rod(stem(1.158,.328*s,-3.72),stem(.903,.256*s,-1.163),.028,aurum,1,4,.018)
        points=[stem(1.17,0,-3.61),stem(1.057,-.258,-2.279),stem(.91,0,-1.28),
                stem(1.057,.258,-2.279),stem(1.193,0,-2.27)]
        part(points,[(i,(i+1)%4,4) for i in range(4)],[b.ink,b.tile,b.glow,b.tile2,b.tile2])
        points=[stem(1.22,0,-3.021),stem(1.198,-.122,-2.33),stem(1.121,0,-1.72),
                stem(1.198,.122,-2.33),stem(1.228,0,-2.33)]
        part(points,[(i,(i+1)%4,4) for i in range(4)],[b.tile2,b.high,b.high,b.glow,b.glow],LIT)
        # The lowest drum is visible at eye level when looking across the garden.
        for h,radius in [(-4.36,1.212),(-5.644,1.287)]:
            rod(stem(radius,-.284,h),stem(1.282,0,-4.983),.047,aurum,1,4)
            rod(stem(radius,.284,h),stem(1.282,0,-4.983),.047,aurum,1,4)
        rod(stem(1.169,.427,-4.13),stem(1.34,.491,-5.946),.045,b.tile2,0,5)
        x,_,z=stem(1.298,0,0)
        jewel(x,-4.983,z,.123,.337,.123,b.glow,OPAL)
    for y in (-6.14,-5.929):
        shaft(0,0,[(y,1.482),(y+.081,1.473)],b.stone,8)
    b.tower(k,0,0,0,1.05,sleeve=True)
    for i in range(6):
        a=tau*i/6
        x=1.395*cos(a);z=1.395*sin(a)
        shaft(x,z,[(-.6,.083),(-.16,.13),(0,.09)],aurum,6,1)
        jewel(x,-.07,z,.106,.27,.11,b.glow,2)

def span(k,length,distant=False):
    # Paired supports share a span. Reversing each second span preserves the sag.
    def pos(t):
        return (0,1.4*t-1.85*sin(pi*t),length*t)
    if distant:
        # Keep the three suspension points exact even with the slim, single cord.
        for i in range(12):rod(pos(i/12),pos((i+1)/12),.051,bronze,1,3)
        return
    for i in range(18):
        a,c=pos(i/18),pos((i+1)/18)
        rod(a,c,.045,bronze,1,4)
        rod((0,a[1]+.051,a[2]),(0,c[1]+.051,c[2]),.017,pale,1,3)
    for i in range(1,12):
        x,y,z=pos(i/12)
        if i%3==0:
            shaft(x,z,[(y-.118,.067),(y-.023,.146),(y+.066,.094)],aurum,6,1)
        elif i not in (1,11):
            h=.24+.15*(i%2)
            rod((x,y,z),(x,y-h,z),.016,pale,1,4)
            shaft(x,z,[(y-h-.015,.066),(y-h+.087,.119),(y-h+.155,.035)],aurum,5,1)
            jewel(x,y-h-.127,z,.087,.165,.087,b.glow,OPAL)
            jewel(x,y-h-.274,z,.043,.063,.043,pale,1)

def distant_lamp(k):
    # Same envelope and tint from the opposite end of a valley.
    shaft(0,0,[(.062,.037),(-.18,.062),(-.58,.403),(-.636,.394)],aurum,6,1)
    shaft(0,0,[(-.652,.194),(-1.031,.298),(-1.378,.13)],b.glow,6,OPAL)
    if k==1:ring(0,-.96,0,.54,.027,aurum,n=9)
    shaft(0,0,[(-1.318,.263),(-1.596,.07),(-1.98,.028)],aurum,6,1)

def distant_pier(k):
    shaft(0,0,[(-24,2.28),(-3.99,1.3),(-3.78,1.412),(-1,1.194),(1.537,1.019)],b.shale,8)
    shaft(0,0,[(.13,1.296),(.226,1.3)],aurum,8,1)
    shaft(0,0,[(1.45,.837),(2.73,.823)],b.glow,6,LIT)
    shaft(0,0,[(2.453,1.296),(2.788,1.297),(3.03,.82),(3.568,.76),(4.611,.017)],b.tile,8)
    jewel(0,4.912,0,.2,.398,.2,b.glow,LIT)

def hanging(k):
    w,end,start=b.bounds[k]
    step=(start-end)*.173
    poles=[];spans=[];pendants=[]
    for s in (-1,1):
        x=s*(w+3.2)
        base=[8,4.5,3.6,6,9,6][k]
        for j in range(6):
            z=end+(start-end)*.04+step*j
            poles.append(place(x,base+j%2*1.4,z))
            if j==5:continue
            # One local span rises by 1.4m, its mate is mirrored in plan.
            spans.append(place(x,base,z+step*(j%2),pi*(j%2)))
            for i in (1,2,3):
                t=i*.25
                size=1 if i==2 else .78
                h=base+1.4*abs(j%2-t)-1.85*sin(pi*t)-.06
                pendants.append(place(x,h,z+step*t,-s*(.82+.13*cos(i+j)),size))
    pier(k);issue('Beacon',poles)
    span(k,step);issue('Cable',spans)
    span(k,step,True);b.save('Cable_Far')
    lantern(k);issue('Lustre',pendants)
    distant_lamp(k);b.save('Lustre_Far')
    distant_pier(k);b.save('Beacon_Far')

def plinths(k):
    # Seams below the towers echo the local geology and break up their long shafts.
    w,end,start=b.bounds[k]
    source=random.Random(103+k)
    for side in (-1,1):
        for j in range(6):
            z=end+(start-end)*(.04+j*.173)
            x=side*(w+3.2)
            y=[0,-3,-2.5,-1,0,-3.6][k]+source.uniform(-.7,.7)
            for i in range(3):
                d=source.uniform(.8,2.05)
                b.rock(x+d*cos(i*2.1),y-10,z+d*sin(i*2.1),1.65,9+source.random()*2,1.97,
                       [b.ink,b.shale,b.tile,b.high,b.stone],6)
            shaft(x,z,[(y-3,2.44),(y-.54,1.95),(y-.34,2.28),(y-.09,2.31),(y+.09,1.69)],b.ink)
            shaft(x,z,[(y-.31,2.32),(y-.15,2.32)],b.tile2,8)
            shaft(x,z,[(y-.19,2.326),(y-.14,2.326)],aurum,8,1)

def leaffall(x,y,z,l,size,rand,shade):
    # Vines on the sill trail away from the current.
    a=rand.random()*5
    n=max(4,int(l*7))
    def stem(t):
        return Vector((x+.117*sin(4*t+a),y-l*t,z+.08*cos(a+3*t)))
    for j in range(3):rod(stem(j/3),stem((j+1)/3),.013,shade,0,3)
    for j in range(n):
        t=j/n
        start=stem(t);w=size*(1.1-t*.61)*rand.uniform(.58,1.23)
        reach=Vector((w*(1 if j%2 else -1),-1.19*w,.44*w))
        f=start+reach*.44;lateral=Vector((.48*w,.42*w,0))
        tip=b.mix(shade,'8dedcc',rand.uniform(.14,.72))
        part([start,f+lateral,start+reach,f-lateral,f+Vector((0,0,.34*w))],
             [(i,(i+1)%4,4) for i in range(4)],[shade,shade,tip,shade,tip],FOIL)

def sluice():
    # A suspended moonwell. Layers read from great distance, down to its copper nails.
    rand=random.Random(78)
    slate='393577'
    shaft(0,0,[(-9,.17),(-6,.82),(-5.7,1.13),(-4.24,1.27),(-2.97,1.95),
               (-2.39,1.94),(-1.52,2.38),(-.66,2.75),(-.19,2.72)],navy,12)
    for y,r in [(-6,.83),(-4.27,1.42),(-3.07,1.99),(-1.47,2.52),(-.7,2.85)]:
        shaft(0,0,[(y-.12,r*.88),(y,r),(y+.16,r),(y+.21,r*.962)],slate,12)
        shaft(0,0,[(y+.123,r*1.006),(y+.17,r*1.003)],aurum,12,1)
    for i in range(12):
        a=tau*i/12
        x,z=cos(a),sin(a)
        rod((1.08*x,-5.7,1.08*z),(2.89*x,-.24,2.89*z),.116,jade,0,5,.302)
        rod((1.18*x,-5.7,1.18*z),(3.10*x,-.24,3.10*z),.033,bronze,1,4,.064)
        jewel(2.64*x,-1.47,2.64*z,.126,.251,.114,lagoon,2)
    shaft(0,0,[(-.49,2.82),(-.27,3.12),(-.11,3.16),(.026,3.01)],slate,16)
    shaft(0,0,[(-.276,3.14),(-.214,3.18)],aurum,16,ALLOY)
    shaft(0,0,[(.015,2.97),(.065,2.96)],'3387a4',16,2)
    # Split parapet leaves a genuine spillway; the two stone horns form a moon.
    for s in [-1,1]:
        def pt(t,y,r):
            return (s*r*sin(t),y,r*cos(t))
        for i in range(7):
            t=i*.39+.29
            path=[pt(t+j*.39,jy,r) for j in (0,1) for jy,r in
                  [(-.039,2.42),(.39,2.47),(.39,2.94),(-.039,3.003)]]
            join(path,4,slate if i%2 else '303563')
            rod(pt(t,.39,2.823),pt(t+.39,.39,2.823),.088,aurum,1,5)
            x,y,z=pt(t,.4,2.63)
            if i in [0,2,4,6]:
                shaft(x,z,[(.31,.245),(.49,.307),(.61,.188),(.869,.108)],navy,6)
                shaft(x,z,[(.806,.196),(.862,.221)],aurum,6,ALLOY)
                jewel(x,.99,z,.129,.257,.132,porcelain,LIT)
        for i in range(6):
            a=.39+.222*i
            leaffall(*pt(a,.18,3.095),rand.uniform(.88,2.92),.21,rand,'167777')
        # Lobed pointed arch and gilded archivolt above the fountainhead.
        x=s*1.79
        shaft(x,-.39,[(.05,.48),(.28,.63),(.52,.44),(.83,.39),(2.42,.29),(2.57,.38),(2.79,.47)],'373168',8)
        for y,r in [(.37,.56),(.8,.411),(2.43,.371),(2.74,.51)]:
            shaft(x,-.39,[(y,r),(y+.093,r*1.023)],aurum,8,1)
        shaft(x,-.39,[(2.84,.46),(3.1,.57),(3.42,.27),(4.23,.026)],jade,8)
        path=[(s*1.79*(1-t*t),2.77+2.05*t+.21*sin(pi*t),-.39) for t in [i/12 for i in range(13)]]
        curve(path,.235,.255,slate,0)
        curve([(x,y+.122,z+.269) for x,y,z in path],.037,.05,aurum)
        curve([(x*.91,y-.182,z) for x,y,z in path],.054,.075,aurum)
        for j in range(5):
            t=rand.uniform(.05,1.57)
            b.rock(s*(.98+t),-.27,rand.uniform(.08,1.32),.62,rand.uniform(.75,1.31),.69,
                   ['1d3354','115366','19766c','3f9894','83dbe6'],6)
    ring(0,2.469,-.378,1.247,.051,aurum,n=32)
    ring(0,2.469,-.378,1.061,.019,porcelain,LIT,n=32)
    crescent(0,2.469,-.378,.836,pale)
    star(.285,2.5,-.3,.331,.519,porcelain,LIT)
    rod((0,3.71,-.39),(0,4.73,-.39),.047,pale)
    for z in [-.11,-.65]:star(0,4.69,z,.386,.681,aurum)
    shaft(0,.117,[(0,1.13),(.33,.96),(.52,.45),(.741,.33),(.91,.811),(1.025,.853)],slate,12)
    shaft(0,.117,[(.931,.87),(1,.9)],aurum,12,1)
    shaft(0,.117,[(1.01,.83),(1.067,.801)],lagoon,12,2)
    for x in [-.5,0,.5]:
        rod((x,1.041,.117),(x*.88,1.48-.52*abs(x),.117),.069,porcelain,LIT,5,.021)

def spillway():
    # The local x coordinate runs across the ribbon. Surface and plunge share UV-free flow.
    steps=[(1.22,.081,.549),(2.54,.081,.754),(2.917,.063,.78),(3.26,-.05,.768),
           (3.538,-.317,.791),(3.744,-.783,.802),(3.99,-1.76,.782),
           (4.26,-3.57,.825),(4.45,-6.05,.878),(4.74,-10.31,1.04),(4.84,-15,1.126)]
    v=[];cs=[];f=[]
    for i,(z,y,w) in enumerate(steps):
        for j in range(11):
            x=(j-5)/5
            v.append((x*w,y+.041*cos(j)*max(0,1-i*.31),z+.048*sin(j*4)+.087*cos(x*pi)))
            cs.append(('63e0ed' if j%3 else 'b8feff') if i<5 else ('2e9ecd' if j%3 else '90cded'))
            if i>0 and j>0:
                n=len(v)-1
                f.append((n-12,n-11,n,n-1))
    part(v,f,cs,STREAM)

def distant_well():
    # Matching outline beyond the first set of towers. The water remains continuous.
    shaft(0,0,[(-9,.17),(-4.24,1.31),(-.62,2.89),(-.22,3.13),(.026,3.01)],navy,10)
    shaft(0,0,[(-.271,3.16),(-.18,3.15)],aurum,10,1)
    shaft(0,0,[(.015,2.96),(.065,2.89)],'3387a4',10,2)
    shaft(0,.117,[(0,1.04),(.44,.55),(.78,.309),(.939,.857)],'373168',8)
    shaft(0,.117,[(.916,.878),(.995,.872)],aurum,8,1)
    shaft(0,.117,[(.983,.791),(1.046,.798)],lagoon,8,LIT)
    for s in (-1,1):
        shaft(s*1.79,-.39,[(.05,.49),(2.74,.38),(3.08,.55),(4.23,.036)],'373168',6)
        curve([(s*1.79*(1-t*t),2.77+2.05*t+.21*sin(pi*t),-.39) for t in [i/6 for i in range(7)]],.23,.24,aurum,1)
        for i in range(4):
            t=i*.78+.29
            x,z=s*2.63*sin(t),2.63*cos(t)
            shaft(x,z,[(.005,.283),(.577,.206),(.843,.113)],'373168',4)
            shaft(x,z,[(.754,.208),(.869,.215)],aurum,4,1)
            jewel(x,.989,z,.124,.247,.138,porcelain,LIT)
        for i in range(6):
            a=.29+.456*i
            def edge(a):return (s*2.833*sin(a),.231,2.833*cos(a))
            rod(edge(a),edge(a+.456),.244,'393577',1,4)
            x,y,z=edge(a)
            u,v,w=edge(a+.456)
            rod((x,.401,z),(u,.401,w),.069,aurum,1,3)
    rod((0,3.65,-.39),(0,4.71,-.39),.067,pale,1,4)
    ring(0,2.469,-.378,1.2,.056,aurum,n=14)
    crescent(0,2.469,-.378,.836,pale)
    star(.285,2.5,-.3,.331,.519,porcelain,LIT)
    star(0,4.69,-.19,.386,.681,aurum)

def tablet():
    # Wall brackets keep clear of the playable floor. Reading surfaces are dynamic in game.
    slab(0,0,0,3.792,1.576,.207,'171934')
    for s in (-1,1):
        x=s*1.862
        shaft(x,0,[(-.818,.097),(-.67,.137),(-.52,.096),(.44,.099),(.634,.135),(.767,.094)],'352e50',8)
        for t in (-.782,-.623,.574,.703):
            shaft(x,0,[(t,.134),(t+.053,.145)],aurum,8,1)
        jewel(x,.862,0,.094,.157,.094,'61b3c7',LIT)
        slab(0,s*.775,0,3.743,.074,.266,'483557')
        slab(0,s*.799,0,3.695,.027,.291,'a6784f',1)
        # Folded bronze shelf and curled console.
        u=s*1.279
        slab(u,-.907,-.33,.271,.15,.97,'263459')
        slab(u,-1.02,-.778,.251,.51,.154,navy)
        rod((u,-1.275,-.693),(u,-.91,.08),.069,bronze)
        shaft(u,.025,[(-1.12,.081),(-.946,.147),(-.82,.122)],aurum,6,1)
        for d in (-1,1):
            path=[(s*t/18,.815+.166*(1-t/18)**3,d*.126) for t in range(19)]
            curve(path,.033,.029,aurum)
    ring(0,.975,0,.178,.046,'53404e',n=16)
    ring(0,.975,0,.146,.021,pale,n=16)
    star(0,.975,0,.097,.154,porcelain,LIT)

def panel(k):
    # One metre along Z, stretched to the rail's actual post interval in the runtime.
    # The posts and locked walkway silhouette stay where the room placed them.
    x=0
    for y,w,r,tone,m in [(.063,.188,.123,b.tile,0),(.131,.19,.033,bronze,1),
                          (.914,.159,.062,b.tile,0),(.861,.122,.031,aurum,1)]:
        slab(x,y,0,w,r,1,tone,m)
    for s in [-1,1]:
        z=s*.5
        slab(x,.481,z,.193,.718,.113,b.ink)
        for t,d,w in [(.14,.107,.247),(.2,.031,.215),(.769,.046,.212),(.852,.092,.259)]:
            slab(x,t,z,w,d,w*.57,bronze if t<.15 else aurum,1)
        def trace(points,c,r):
            for (u,y),(v,h) in zip(points,points[1:]):
                rod((x,y,u*s),(x,h,v*s),r,c,1,4)
        trace([(.458,.789),(.314,.735),(.167,.513),(.115,.442),(0,.231)],'ae8154',.026)
        trace([(.453,.158),(.197,.381),(.092,.628),(0,.782)],'74533a',.021)
    jewel(0,.52,0,.058,.167,.071,'277c98' if k==1 else b.tile2,1)

def return_arch(k):
    slate='363067' if k==1 else b.tile
    # Gateway on the last stone, framed around an open view of the coast.
    slab(0,-.14,0,5.74,.28,1.38,b.ink)
    for i in range(3):
        slab(0,.009+i*.007,-.478+i*.22,4.69,.021,.079,aurum,ALLOY)
    for s in (-1,1):
        x=s*2.411
        shaft(x,0,[(-.4,.526),(.119,.63),(.41,.56),(.628,.399),(2.11,.325),(2.34,.515),(2.61,.486)],slate,8)
        for y,r in [(.131,.662),(.37,.58),(.63,.422),(2.092,.429),(2.333,.536)]:
            shaft(x,0,[(y,r),(y+.066,r*1.028)],aurum,8,1)
        for i in range(6):
            a=tau*i/6
            rod((x+.411*cos(a),.62,.411*sin(a)),(x+.342*cos(a),2.145,.342*sin(a)),.037,aurum,1,4)
        shaft(x,0,[(2.55,.482),(2.72,.591),(2.844,.362),(3.368,.155),(3.977,.025)],b.tile2,8)
        shaft(x,0,[(2.721,.601),(2.802,.486)],aurum,8,1)
        jewel(x,3.97,0,.118,.303,.135,b.glow,LIT)
        for r,w,d,z,c,m in [(2.33,.281,.378,0,slate,0),(2.60,.067,.437,0,aurum,1),
                               (2.101,.067,.412,0,'bd905a',1),(2.045,.023,.41,0,b.glow,2)]:
            a0=0 if s==1 else pi/2
            curve([(r*cos(a0+i*pi/40),2.44+r*sin(a0+i*pi/40),z) for i in range(21)],w,d,c,m)
        for i in range(12):
            a=(i+.5)*pi/24
            p=s*cos(a);q=sin(a)
            for d in (-1,1):
                rod((p*2.218,2.44+q*2.218,d*.394),(p*2.455,2.44+q*2.455,d*.394),.027,pale,1,4)
                if i%3==0:star(p*2.37,2.44+q*2.37,d*.42,.079,.162,b.glow,2)
        # Censers at the sides cast no puzzle shadows.
        ring(x,1.36,-.386,.239,.027,aurum,n=16)
        star(x,1.36,-.432,.141,.237,b.glow,LIT)
        for i in range(4):
            u=x+s*(.423+i*.286)
            slab(u,.369-i*.21,0,.36,2.701-i*.36,.69,slate)
            slab(u,1.716-i*.386,0,.459,.119,.842,bronze,1)
            star(u,1.893-i*.386,0,.098,.186,b.glow,2)
    for d in (-1,1):
        for r,w,c in [(.56,.086,bronze),(.52,.035,pale)]:
            ring(0,4.714,d*.493,r,w,c,n=24)
        shaft_z=d*.511
        if k==1:crescent(0,4.714,shaft_z,.395,pale)
        star(.13 if k==1 else 0,4.721,shaft_z,.134,.241,b.glow,LIT)
    # Backlit enamel infill of the arch. Local coordinates address a tiny animated vista.
    v=[(-2.221,-.176,0),(2.221,-.176,0)]
    v.extend((2.221*cos(i*pi/40),2.44+2.221*sin(i*pi/40),0) for i in range(41))
    part(v,[tuple(range(len(v)))],slate,8)

def shoes():
    # Free-standing bronze lecterns at the last bridge have no parapet behind them.
    for s in (-1,1):
        x=s*1.279
        shaft(x,-.24,[(-2.926,.287),(-2.123,.291),(-1.972,.367),(-1.854,.183),
                          (-1.195,.144),(-1.106,.279),(-.864,.211)],b.tile,8)
        for y,r in [(-2.059,.365),(-1.881,.248),(-1.227,.203),(-1.132,.269)]:
            shaft(x,-.24,[(y,r),(y+.051,r+.007)],aurum,8,1)
        rod((s*.43,-.865,-.093),(x,-1.657,-.24),.053,bronze,1,5)
        star(x,-1.504,-.012,.078,.189,porcelain,LIT)
    slab(0,-1.996,-.214,3.03,.186,.613,b.ink)
    slab(0,-1.926,-.209,3.08,.058,.677,bronze,1)

def inlay(k):
    ring(0,0,.01,.521,.029,'c9975e',n=32)
    ring(0,0,.012,.371,.016,'c9975e',n=24)
    for j in range(8):
        a=tau*j/8
        jewel(.444*cos(a),.444*sin(a),.015,.033,.048,.033,b.glow,LIT if j%2==0 else 1)
    star(0,0,.011,.195,.333,aurum,ALLOY)
    star(0,0,.061,.073,.141,b.glow,LIT)
    # A bronze clasp ties the reverse of each dial into its standing post.
    # The post is straight while the round face turns slightly towards the path.
    slab(0,-.867,.102,.484,.78,.261,b.ink)
    slab(0,-.868,.235,.493,.685,.042,bronze,1)
    slab(0,-.868,.264,.42,.634,.056,b.tile)
    for s in (-1,1):
        rod((s*.222,-1.141,.291),(s*.222,-.586,.291),.017,pale,1,4)
        for y in (-.611,-1.122):
            jewel(.167*s,y,.297,.026,.035,.017,pale,1)
    ring(0,-.845,.316,.174,.021,'c28d4f',n=6,a0=pi/2,a1=tau+pi/2)
    jewel(0,-.847,.334,.071,.162,.038,b.glow,LIT)
    for dy in (-.308,.301):
        rod((-.271,dy-.866,.276),(.271,dy-.866,.276),.029,aurum,1,6)

def wisteria(distant=False):
    rng=random.Random(534)
    bark='42334a'
    # Crooked trunk, clasping roots and asymmetrical branches. One reusable flowering tree.
    def branch(points):
        n=6;v=[];cs=[]
        for j,(x,y,z,r) in enumerate(points):
            for i in range(n):
                a=tau*i/n+.19*j
                v.append((x+r*cos(a),y,z+r*sin(a)))
                cs.append(['231e3a','705773','57446c','554366','271f39','31283a'][i])
        join(v,n,cs)
    branch([(0,-.16,0,.41),(.05,.27,.03,.223),(-.13,.6,.02,.184),(-.09,.94,-.02,.172),
            (.16,1.39,.03,.163),(.17,1.625,.08,.127),(.01,1.861,.035,.133),
            (-.23,2.214,.07,.118),(-.11,2.83,.11,.073),(-.44,3.196,.07,.017)])
    for i in range(6):
        a=tau*i/6
        v=Vector((.66*cos(a),-.035,.62*sin(a)))
        rod(v,(0,.314,0),.11,bark,0,5,.18)
    # Irregular scalloped crowns with raised cool edges. Inside faces are deep indigo.
    heads=[(-1.045,2.286,.32,.929),(-1.67,2.07,.13,.62),(.72,2.36,-.51,.83),
           (1.376,2.656,-.17,.716),(.414,2.75,.718,.859),
           (-.769,2.882,-.56,.861),(-.275,3.245,.043,.99)]
    for j,(x,y,z,w) in enumerate(heads):
        knee=(x*.64,y-.248,z*.671)
        joint=(-.095 if x<0 else .121,1.521 if y<2.675 else 2.117,.062)
        rod(joint,knee,.124,bark,0,5,.074)
        rod(knee,(x,y,z),.083,'554368',0,5,.025)
        def crown(cx,cy,cz,r,h,n):
            v=[];cs=[]
            level=[(-.49,.45,'1b2c57'),(-.11,1,'284986'),(.4,.83,'4765a3'),(.76,.33,'899ae5')]
            for dy,rr,c in level:
                for i in range(n):
                    a=tau*i/n
                    v.append((cx+r*rr*cos(a),cy+(dy+rng.uniform(-.24,.19))*h,cz+r*.755*rr*sin(a)))
                    cs.append(mix(c,'925ec6',rng.uniform(.04,.46)))
            join(v,n,cs,FOIL)
        if distant:
            crown(x,y,z,w*1.055,.674*w,6)
            for v in (-1,1):jewel(x+v*w*.583,y-.237*w,z,.143*w,.469*w,.15*w,'879fef',BLOOM)
            continue
        crown(x,y,z,w,.566*w,9)
        for i in range(4):
            a=tau*(i+.15*j)/4
            vx=x+cos(a)*w*.666;vz=z+sin(a)*w*.538;vy=y+rng.uniform(-.128,.166)
            crown(vx,vy,vz,w*rng.uniform(.37,.56),.4*w,5)
            for t in range(2):
                # Taper a chain of linked racemes, lavender at the stems and pearl at the tips.
                h=rng.uniform(.49,1.12)*w
                u=vx+rng.uniform(-.21,.21);d=vz+rng.uniform(-.213,.213)
                steps=5 if t else 3
                points=[];tints=[]
                for n in range(steps+1):
                    f=n/steps;size=( .029+.061*(1-f))*(.67 if n%2 else 1.235)
                    if n==steps:size=.009
                    for i2 in range(4):
                        theta=tau*i2/4+.31*n
                        points.append((u+size*cos(theta)+.074*sin(3*f+a),vy-f*h,d+size*sin(theta)-.048*f))
                        c=mix('58439e' if i%2 else '395ab7','e9b4ff' if t else '90f7ff',f**.83)
                        tints.append(c)
                join(points,4,tints,BLOOM,False)

        # Silhouette sprigs and raised, two-tone petals between the lilac clusters.
        petals=random.Random(139+j)
        for k in range(34):
            a=petals.random()*tau
            x0=x+w*cos(a)*petals.uniform(.42,1.071);z0=z+w*sin(a)*petals.uniform(.39,.813)
            y0=y+w*petals.uniform(-.13,.39)
            A=Vector((x0,y0,z0))
            D=Vector((cos(a),petals.uniform(-.51,.82),sin(a)))*w*petals.uniform(.147,.327)
            U=Vector((-sin(a),.23,cos(a)))*w*.067
            petal=petals.choice(['76ccf1','a690ff','b5a7ec','756ad2','57aac4'])
            part([A,A+D*.51+U,A+D,A+D*.51-U,A+D*.52+Vector((0,.044,0))],
                 [(h,(h+1)%4,4) for h in range(4)],['394a91',petal,petal,'554db5',petal],BLOOM)

def aqueduct(distant=False):
    # A lower, distant arcade whose cutouts expose the mist between upper and lower spans.
    blu='2a3566'
    x=-4
    if distant:
        slab(x,-11.,0,2.,21.,2.,blu)
        slab(0,-.482,0,8.015,1.021,1.931,blu)
        slab(0,.74,0,8.015,.21,.62,'716990')
        curve([(4*cos(pi*i/8),-4.63+3.48*sin(pi*i/8),0) for i in range(9)],.558,.96,blu,0)
        shaft(x,0,[(0,.67),(2.33,.512),(3.13,.038)],b.tile,5)
        jewel(x,1.96,0,.65,.61,.63,'83c4ea',LIT)
        return
    shaft(x,0,[(-24,1.89),(-6,.944),(-4.48,.89),(-4.07,1.246),(-1.32,1.274),(-.23,1.58)],blu,8)
    shaft(x,0,[(-4.21,1.315),(-4,1.28)],'8495c1',8)
    slab(0,-.484,0,8.015,1.021,1.931,blu)
    slab(0,.021,0,8.004,.14,2.24,'716990')
    slab(0,-.88,0,8.01,.104,1.966,'5a8db1')
    curve([(4*cos(pi*i/12),-4.63+3.48*sin(pi*i/12),0) for i in range(13)],.485,.96,blu,0)
    curve([(3.568*cos(pi*i/10),-4.63+2.926*sin(pi*i/10),.918) for i in range(11)],.057,.145,'7498be',0)
    for i in range(5):
        slab(-4+i*1.6,.414,0,.287,.826,.526,blu)
    slab(0,.801,0,8.02,.135,.634,'584d79')
    shaft(x,0,[(0,.701),(1.1,.407),(1.24,.541),(1.56,.282)],navy,6)
    shaft(x,0,[(1.51,.213),(2.26,.341)],'83c4ea',6,LIT)
    shaft(x,0,[(2.23,.604),(2.351,.423),(3.13,.039)],blu,6)

def orchards():
    trees=[]
    for x,z,a,s in [(-9.385,7.847,.153,.803),(9.406,7.387,-1.277,.782),
                    (-9.41,15.62,-.43,1.28),(10.42,15.273,2.6,.82),
                    (-10.18,-13.352,.629,.912),(10.38,-14.116,1.704,.926),
                    (-9.27,-34.164,-1.377,1.184),(8.34,-34.337,1.42,1.013),
                    (-9.062,-52.276,1.04,1.06),(8.726,-52.191,.812,.826)]:
        trees.append(place(x,-.718,z,a,s))
    wisteria();issue('Wisteria',trees)
    wisteria(True);b.save('Wisteria_Far')
    bridges=[]
    for s in [-1,1]:
        for j in range(13):
            bridges.append(place(s*24.16,2.44 if s==1 else 1.94,26-8*j,-s*pi/2))
    for j in range(6):bridges.append(place(-20+8*j,.69,30,pi))
    aqueduct();issue('Aqueduct',bridges)
    aqueduct(True);b.save('Aqueduct_Far')

def low_banks():
    # Cover both ends of each garden. The moon court floor slabs overhang
    # the walking bounds. Leave room for the metal rim and the flowers.
    slab(0,-.194,0,9.643,.47,.47,'213262')
    slab(0,.048,0,9.69,.093,.61,'756492')
    slab(0,.106,0,9.675,.028,.38,'427c9b',1)
    for s in (-1,1):
        slab(0,.118,s*.24,9.712,.047,.067,'bd935a',1)
        slab(0,.133,s*.16,9.684,.022,.025,'6cc6df',2)
    for i in range(-3,4):
        x=i*1.57
        shaft(x,0,[(.054,.331),(.155,.308),(.39,.21)],navy,6)
        shaft(x,0,[(.313,.28),(.403,.254)],'b2814c',6,1)
        if not i%2:
            shaft(x,0,[(.403,.263),(.49,.14),(.533,.059)],b.tile2,6)
    banks=[place(x*s,-.559,z) for s in (-1,1) for x,z in
        [(7.69,5.98),(7.69,17.45),(7.53,-11.98),(7.53,-16.02),(7.53,-31.98),
         (7.53,-36.02),(7.53,-49.98),(7.53,-54.02)]]
    issue('Rill',banks)
    # Gilded cup and two ranks of folded opal petals. The pearl grows from
    # the stem, above the paving, with no cut across the centre of the gem.
    shaft(0,0,[(0,.136),(.088,.207),(.118,.263),(.147,.185)],'433458',8)
    shaft(0,0,[(.086,.217),(.118,.274),(.146,.272)],aurum,8,1)
    shaft(0,0,[(.118,.062),(.31,.074),(.359,.119)],'7988ac',6,1)
    for i in range(12):
        a=tau*i/12
        outer=i%2
        d=Vector((cos(a),0,sin(a)))
        right=Vector((-sin(a),0,cos(a)))
        def stem(h,width,r):return Vector((0,h,0))+right*width+d*r
        verts=[stem(.129,0,.046),stem(.246,.107,.197),stem(.305 if outer else .433,0,.379 if outer else .224),
               stem(.246,-.107,.197),stem(.289 if outer else .311,0,.157)]
        c=['133361','6aa3ce' if outer else '988ad7','60ecff' if outer else 'ffddb5','3779ac','c8ffff']
        part(verts,[(j,(j+1)%4,4) for j in range(4)],c,LILY)
    shaft(0,0,[(.321,.059),(.382,.111),(.467,.088),(.561,.009)],
          [col for col in ('4e70be','6cd7ed','ddf5f9','f8dcb2') for _ in range(6)],6,LILY)
    issue('Pearl',[place(x+offset*1.57,y+.388,z,offset*.17) for x,y,z,_,_ in banks for offset in (-3,-1,1,3)])
    # Smooth shale, moss and silver ferns gather around the visible roots.
    rng=random.Random(874)
    for j in range(7):
        a=2*pi*j/7;size=rng.uniform(.21,.42)
        x=.687*cos(a);z=.814*sin(a)
        b.rock(x,.034,z,size,rng.uniform(.12,.23),size*.825,['263050','273658','38436a','47597a','486c89'],5)
    for j in range(14):
        a=2*pi*j/14
        f=Vector((.796*cos(a),.065,.935*sin(a)))
        D=Vector((.68*cos(a),.84,.68*sin(a)))*rng.uniform(.4,.86)
        U=Vector((-.12*sin(a),.02,.12*cos(a)))
        c=rng.choice(['439bab','56bcb8','9672c0','6985b7'])
        part([f,f+.65*D+U,f+D,f+.65*D-U,f+.72*D+Vector((0,.125,0))],
             [(i,(i+1)%4,4) for i in range(4)],['20365b','2c5574',c,'45508a',c],FOIL)
    trees=next(rows for base,rows in catalogue if base.name=='shadow_Wisteria')
    issue('Understory',trees)

def clockwork():
    # ShadeCourt's live lamp travels at 4.8 m, along an ellipse with radii 5.4 / 6.2.
    # Two identical half-rings surround its track. No blockers or projected shadows.
    rx,rz=5.4,6.2
    def rim(a,off,y):
        return ((rx+off)*cos(a),y,(rz+off)*sin(a))
    for low,high,w,c,m in [(-.092,.092,.137,navy,0),(.081,.131,.166,aurum,1),
            (-.131,-.081,.166,'b27c47',1)]:
        verts=[rim(i*pi/32,x,y) for i in range(33)
               for x,y in ((-w,low),(w,low),(w,high),(-w,high))]
        join(verts,4,c,m,False)
    for j in range(12):
        a=pi*j/12
        for s in (-1,1):
            p=rim(a,s*.14,0)
            jewel(*p,.081,.116,.081,b.glow if j%3==0 else pale,LIT if j%3==0 else 1)
        if j%3==0:
            x,_,z=rim(a,0,0)
            shaft(x,z,[(.097,.21),(.212,.148),(.343,.07)],aurum,8,1)
            jewel(x,.426,z,.095,.164,.095,b.glow,OPAL)
    for a in (pi/6,pi/3,2*pi/3,5*pi/6):
        x,y,z=rim(a,0,.065);xx=6.1 if x>0 else -6.1
        rod((x,y,z),(xx,y,z),.052,bronze,1,5)
        rod((x,y,z),(xx,y+.716,z),.047,aurum,1,4)
        shaft(xx,z,[(-.121,.107),(.816,.083)],b.tile2,6)
    issue('Astrolabe',[place(0,6.7,-3),place(0,6.7,-3,pi)])
    shaft(0,0,[(.233,.06),(.631,.038),(.744,.092),(.84,.056),(1.59,.058),(1.7,.176),(1.814,.155)],bronze,8,1)
    shaft(0,0,[(1.617,.152),(1.704,.168)],b.glow,8,OPAL)
    for s in (-1,1):
        rod((0,.74,0),(s*.135,1.132,0),.017,aurum,1,4)
        rod((s*.135,1.132,0),(0,1.51,0),.017,aurum,1,4)
    jewel(0,1.132,0,.067,.188,.069,b.glow,LIT)
    b.save('Carriage')

def causeway():
    # The three 4.2 m bridges end at the raised sill of each hall. Brass rosettes
    # and a quiet stone field sit beneath the existing character contact shadow.
    part([(-2.096,.009,-2.985),(-2.096,.009,2.985),(2.096,.009,2.985),(2.096,.009,-2.985)],
         [(0,1,2,3)],'424078',9)
    for s in (-1,1):
        for t in (-1,1):
            points=[(s*x,.016,t*z) for x,z in ((1.611,2.83),(1.44,2.63),(1.18,2.63),
                    (1.38,2.451),(1.39,2.21),(1.611,2.438))]
            for p,q in zip(points,points[1:]):
                rod(p,q,.016,'b38758',1,4)
            jewel(s*1.63,.027,t*2.677,.104,.031,.106,'ab7653',1)
            jewel(s*1.63,.047,t*2.677,.047,.022,.047,'85bacc',1)
    issue('Causeway',[place(0,0,z) for z in (-14,-34,-52)])

def garden():
    wells=[place(-20.69,-.57,-7.87,.93,.91),place(20.52,-1.07,-6.21,-.99,.815),
           place(-20,1.57,12.3,1.79),place(18.88,.97,13.65,-1.87,1.29)]
    for s in (-1,1):
        for j in range(4):
            wells.append(place(s*(17.8+.53*sin(j*3.7)),.6+cos(j*2+s)*2.72,
                               -17-15.4*j+2.11*s,-s*(1.05+.31*cos(j*3)),.78+.36*(j%2)))
    wells.extend([place(-10.1,1,25.15,2.74,.94),place(10.8,-1.26,27,-2.79,1.43)])
    sluice();issue('Moonwell',wells)
    distant_well();b.save('Moonwell_Far')
    spillway();issue('Cascade',wells)
    orchards()

def cliff_garden(k):
    # Hanging shelves receive the weight of each mill and fossil. Laminated
    # earth is visible below the bridge, with ferns growing out of the lip.
    copper=k==2
    rng=random.Random(128+k)
    layers=[(-13,.54,'552c40'),(-7,1.19,'954a4f'),(-4.7,1.42,'e19a5c'),
            (-4.36,1.71,'864041'),(-2.24,2.43,'d47243'),(-2.083,2.73,'ffd386'),
            (-1.97,2.62,'c75c39'),(-.64,3.11,'76383b'),(-.41,3.33,'d48144'),
            (-.22,3.21,'ecb96f'),(-.12,3.31,'777235'),(0,3.24,'abaf4f')] if copper else [
            (-14,.63,'403459'),(-9,1.69,'874255'),(-6.62,2.41,'ca6454'),(-4.62,2.76,'6b4a71'),
            (-3.95,3.16,'9d584b'),(-3.42,2.98,'f3b87f'),(-3.28,2.92,'db955a'),
            (-2.68,3.42,'803e52'),(-2.24,3.55,'e4a16f'),(-1.94,3.63,'a66866'),
            (-.73,3.76,'8e565d'),(-.4,4.067,'fea55d'),(-.17,3.99,'977d61'),(0,3.93,'548982')]
    n=14
    radius=[rng.uniform(.91,1.09) for j in range(n)]
    slope=[rng.uniform(-.43,.37) for j in range(n)]
    v=[];cs=[]
    for j,(y,r,c) in enumerate(layers):
        for i in range(n):
            a=tau*i/n
            h=y+slope[i]*min(.95,abs(y)*.36)
            v.append((r*radius[i]*cos(a)+.088*y,h,r*radius[i]*sin(a)))
            cs.append(mix(c,'e7bc95',rng.uniform(0,.19)))
    join(v,n,cs)
    for i in range(8):
        a=tau*(i+.119)/8
        r=(2.84 if copper else 3.53)
        x,z=r*cos(a),r*sin(a)
        b.rock(x,-.23,z,.845,.42+rng.random()*.411,.593,[b.shale,b.stone,b.high,b.leaf,b.leaf2],6)
        if z>-.6:leaffall(x,-.07,z+.45,rng.uniform(1.17,2.7),.254,rng,'536833' if copper else '175362')
    if not copper:
        for x,z,h in [(-2.8,-1.37,2.93),(-2.43,-2.088,4.86),(2.63,-1.66,2.48),(3,.226,1.43)]:
            b.pine(x,-.11,z,h,k)

def gristmill(far=False):
    shaft(0,0,[(-.136,1.721),(.716,1.672),(1.098,1.474),(3.475,1.155),
               (3.702,1.277),(3.978,1.252)],'ffe1ad',12)
    shaft(0,0,[(-.03,1.777),(.625,1.698),(.72,1.715)],'aa5435',12)
    for y,r in [(.71,1.774),(1.484,1.599),(3.411,1.428),(3.69,1.558)]:
        shaft(0,0,[(y,r),(y+.118,r-.023)],'654039',12)
    shaft(0,0,[(3.791,1.656),(4.06,1.573),(4.55,.887),(5.31,.328),(5.381,.091)],'aa3e26',12)
    shaft(0,0,[(3.748,1.77),(3.842,1.751),(4.03,1.595)],'ed7833',12)
    shaft(0,0,[(5.124,.386),(5.287,.336),(5.477,.13),(6.113,.023)],aurum,8,1)
    jewel(0,5.694,0,.218,.389,.218,pale,LIT)
    for i in range(8):
        a=tau*i/8
        rod((1.486*cos(a),1.137,1.486*sin(a)),(1.152*cos(a),3.741,1.152*sin(a)),.096,'833c22',0,5)
        if far:continue
        u=a+.386
        def pt(t,r,y):return (r*cos(u)-t*sin(u),y,r*sin(u)+t*cos(u))
        for t in (-.245,.245):rod(pt(t,1.417,1.681),pt(t,1.273,2.594),.061,bronze,1,4)
        front=[pt(t,r,y) for t,r,y in [(-.227,1.431,1.707),(.227,1.431,1.707),
                (.227,1.318,2.603),(0,1.261,2.781),(-.227,1.318,2.603)]]
        part(front,[tuple(range(5))],'ffba54',LIT)
        rod(pt(-.283,1.434,2.074),pt(.283,1.434,2.074),.027,bronze,1,4)
        rod(pt(0,1.49,1.714),pt(0,1.326,2.84),.029,bronze,1,4)
        rod(pt(-.28,1.602,.747),pt(.28,1.506,1.547),.051,bronze,1,4)
        rod(pt(.28,1.602,.747),pt(-.28,1.506,1.547),.051,bronze,1,4)
        rod((1.603*cos(a),3.97,1.603*sin(a)),(.266*cos(a),5.274,.266*sin(a)),.042,'f0a34d',1,4)
    # Unbroken axletree to the live rotor.
    rod((0,2.906,1.04),(0,2.906,2.072),.183,bronze,1,8)
    if not far:
        for s in (-1,1):
            for j in range(3):
                x=s*(1.66+j*.379);z=-.18+.497*j;h=1.44+.524*(2-j)
                shaft(x,z,[(-.044,.419),(h-.3,.369),(h-.08,.457),(h+.29,.067)],'aa5132',8)
                for y in (.18,h-.39):shaft(x,z,[(y,.45),(y+.086,.443)],aurum,8,1)

def paddles():
    # Finish 10 is one rigid rotor about the axletree. UVs, colour and
    # distance are shared with the building. No CPU animation per windmill.
    for j in range(6):
        a=tau*j/6
        def pt(r,t,z):return (cos(a)*r-sin(a)*t,sin(a)*r+cos(a)*t,z)
        rod(pt(.061,0,0),pt(2.423,0,0),.076,'653939',10,5,.049)
        rod(pt(.845,-.113,.02),pt(2.35,-.513,.025),.041,'9f552a',10,4)
        for k in range(6):
            def point(i,t):
                f=i/6
                return pt(.84+1.53*f,t*(.125+.399*f),-.21*t*(1-t)-.069*t)
            for step in (0,.5):
                v=[point(k,step),point(k+1,step),point(k+1,step+.5),point(k,step+.5)]
                part(v,[(0,1,2,3)],['efac56','fff4c8','ffedb4','efc273'] if k!=4 else 'd75929',10)
            rod(point(k,0),point(k,1),.022,'99502c',10,4)
        jewel(*pt(2.427,0,.004),.092,.087,.08,'ffd776',10)
    rod((0,0,-.124),(0,0,.144),.395,bronze,10,10,.236)
    rod((0,0,.131),(0,0,.242),.241,pale,10,10,.13)
    star(0,0,.267,.15,.235,'ffde78',10)

def helix(far=False):
    # Fossil bed. The segmented shell grows logarithmically around its centre.
    sandstone='ba6b53'
    for s in (-1,1):
        x=s*2.417
        shaft(x,0,[(-.75,.843),(.374,.758),(.51,.892),(.69,.81),
                    (2.667,.462),(2.771,.676),(3.04,.697)],sandstone,8)
        for h,r in [(.568,.921),(2.881,.716)]:
            shaft(x,0,[(h,r),(h+.14,r*.962)],'f1bc7a',8,1)
        if not far:
            for j in range(4):
                a=tau*j/4
                rod((x+.617*cos(a),.793,.617*sin(a)),(x+.512*cos(a),2.598,.512*sin(a)),.073,b.tile,0,4)
            jewel(x,1.695,.626,.18,.424,.104,'64e4d1',LIT)
    span=9 if far else 17
    def arc(r,z):
        return [(r*cos(pi*i/span),2.948+r*sin(pi*i/span),z) for i in range(span+1)]
    curve(arc(2.401,0),.414,.623,'774361',0)
    curve(arc(2.478,.637),.063,.045,'dfaa51',1)
    curve(arc(2.069,.591),.041,.052,'8ef2dc',LIT)
    for i in range(9):
        a=pi*i/8
        jewel(2.446*cos(a),2.948+2.446*sin(a),.737,.122,.129,.082,b.glow,LIT)
    star(0,5.398,.745,.243,.541,pale)
    for j in range(3):
        slab(0,.121+j*.201,.071,3.48-j*.75,.257,1.65-j*.29,[b.tile,b.tile2,b.stone][j])
    # Two brass uprights cradle the specimen without covering its centre.
    for s in (-1,1):
        rod((s*.61,.53,.12),(s*.459,1.523,.179),.093,bronze,1,6,.048)
        jewel(s*.612,.745,.138,.11,.22,.135,pale,1)
    def fossil(u):
        a=u*tau*2.284-.719
        r=.174*pow(10.39,u)
        return Vector((r*cos(a),2.51+r*sin(a),.236)),r
    if far:
        # Preserve the same winding and silhouette in the distant rendering.
        v=[];cs=[]
        for i in range(34):
            u=i/33
            centre,r=fossil(u)
            a=u*tau*2.284-.719
            width=.068+.238*r
            side=Vector((cos(a),sin(a),0))*width
            v.extend((centre-side,centre+Vector((0,0,width)),centre+side))
            cs.extend(('a05547','ffdf9d' if i%2 else 'd89854','e3b566'))
        join(v,3,cs)
        jewel(0,2.518,.48,.124,.167,.114,'a0f4df',OPAL)
        return
    for i in range(47):
        x,r=fossil(i/47);y,r2=fossil((i+1)/47)
        thick=.059+.244*r;other=.054+.234*r2
        rod(x,y,thick,['dda465','f9d699','f7c786','ffedbf'][i%4],0,7,other)
        rod(x,x.lerp(y,.15),thick*1.042,'95526b',0,7,thick)
        rod(x+Vector((0,0,thick)),y+Vector((0,0,other)),.018,'fff0a9',1,4)
    jewel(0,2.524,.419,.138,.205,.122,'a0f4df',OPAL)
    for s in (-1,1):
        for j in range(3):
            h=1.31-.211*j
            x=s*(1.609+.344*j)
            rod((x,.065,.958),(x+.17*s,h,1.016),.197,'59b7ae',0,5,.043)
            jewel(x+.17*s,h,1.016,.103,.207,.103,'b6f0ff',OPAL)

def exhibit(k):
    amber=k==2
    if amber:
        anchors=[(-17.68,-2.07,1.49,.864,1.073),(18.43,-1.795,.367,-.891,.916),
                 (-16.328,-.032,13.779,1.807,1.06),(15.987,-.325,15.276,-1.884,1.21)]
    else:
        anchors=[(-19.14,-2.193,-1.26,.83,1.134),(19.51,-2.24,-2.619,-.804,1.019),
                 (-17.801,-1.17,14.776,1.876,.906),(17.44,-.943,14.108,-1.927,1.251)]
    for j in range(3):
        for s in (-1,1):
            anchors.append((s*((15.276 if amber else 18.145)+.611*cos(j)),.531+sin(j*1.716+s)*1.953,
                           (-11.568 if amber else -17.631)-(15.411 if amber else 18.268)*j+.791*s,
                           -s*(1.167+.376*cos(j)),.923+.207*(j%2)))
    site=[place(*row) for row in anchors]
    cliff_garden(k);issue('HangingShelf',site)
    build,name=(gristmill,'GrainMill') if amber else (helix,'FossilGate')
    build();issue(name,site)
    build(True);b.save(name+'_Far')
    if amber:
        paddles();issue('WindWheel',[place(x+2.041*s*sin(a),y+2.906*s,z+2.041*s*cos(a),a,s)
                                  for x,y,z,a,s in anchors])

def orchard_tree(k,far=False):
    # A fruiting tree for the warm flour terraces, a split fan-leaf tree
    # for the fossil garden. Keep the silhouette legible against the mill.
    amber=k==2
    stem='683e32' if amber else '452e43'
    shade,base,middle,tip=(('284736','48773c','8eb047','e3d668') if amber else
        ('8a432d','d17824','eda52f','ffdc68'))
    rng=random.Random(k*473+6)
    for i in range(5):
        a=tau*i/5
        rod((0,.311,0),(.533*cos(a),.021,.48*sin(a)),.144,stem,0,5,.047)
    rings=[(0,-.134,0,.213),(.045,.32,-.037,.157),(-.154,.78,.041,.113),
           (-.144,1.236,-.014,.106),(.133,1.741,0,.081),(.101,2.181,.114,.067),(-.13,2.704,.138,.017)]
    join([(x+r*cos(i*tau/7),y,z+r*sin(i*tau/7)) for x,y,z,r in rings for i in range(7)],7,
         [mix(stem,'b56942',.28+.28*cos(tau*i/7)) for i in range(7)]*len(rings))
    if amber:
        clusters=[(-.81,1.52,.36,.829),(.666,1.791,-.12,.779),(.23,1.93,.634,.643),
                  (.851,1.599,.411,.481),(-.465,2.136,-.51,.763),(.064,2.455,.145,.87)]
    else:
        clusters=[(-.871,1.37,-.025,.691),(.691,1.655,.47,.676),
                  (-.608,2.047,.496,.601),(.391,2.23,-.506,.751),(-.085,2.685,.121,.715)]
    for j,(x,y,z,size) in enumerate(clusters):
        top=Vector((x,y,z));p=Vector((x*.72,y-.314,z*.747))
        rod((-.132 if j<3 else .107,y-.621,.02),p,.069,stem,0,5,.046)
        rod(p,top,.048,stem,0,5,.026)
        source=random.Random(j*183+5)
        def canopy(loc,r):
            n=6 if far else 9
            v=[];colors=[]
            for height,w,c in [(-.484,.361,shade),(-.06,.986,base),(.351,.859,middle),(.614,.342,tip)]:
                for i in range(n):
                    a=tau*i/n+.372*j+height*.17
                    d=source.uniform(.84,1.133)
                    delta=Vector((w*cos(a)*d,(height+source.uniform(-.128,.138))*(.71 if not amber else 1),w*sin(a)*d*.87))
                    v.append(loc+r*delta)
                    colors.append(mix(c,tip,source.uniform(.0,.218)))
            join(v,n,colors,FOIL)
        canopy(top,size)
        if far:continue
        for n in range(3):
            a=tau*n/3+j
            canopy(top+.736*size*Vector((cos(a),.066,sin(a))),size*.51)
        for i in range(39):
            a=rng.random()*tau
            reach=Vector((cos(a),rng.uniform(-.51,.441),sin(a)))
            side=Vector((-.079*sin(a),.031,.079*cos(a)))
            u=top+.833*size*reach
            D=reach*rng.uniform(.17,.33)
            C=u+D*.59+Vector((0,.084,0))
            if amber:
                part([u,C-side,u+D,C+side,C],[(m,(m+1)%4,4) for m in range(4)],
                    [shade,base,middle,tip,middle],BLOOM)
                if i%10==0:
                    v=u-Vector((0,.243,0))
                    rod(u,v,.014,stem,0,3)
                    shaft(v.x,v.z,[(v.y-.094,.035),(v.y,.107),(v.y+.075,.043)],
                          'fa9e2d' if i%20 else 'ec652a',6,BLOOM)
            else:
                # Fan-shaped ginkgo leaves with a notch, not a solid card.
                C=u+D+Vector((0,.046,0))
                part([u,C-side,C-side*.49+D*.148,C-D*.153,C+side*.47+D*.225,C+side],
                     [(0,m,m+1) for m in range(1,5)],[base,middle,tip,middle,tip,middle],BLOOM)
    if far:return
    for i in range(8):
        a=tau*i/8
        x=.511*cos(a);z=.497*sin(a);w=rng.uniform(.191,.415)
        b.rock(x,-.038,z,w,.247,w*.9,[stem,b.shale,'617443','818637','a1ae4d'],5)

def orchard(k):
    if k==2:
        trees=[(-6.679,7.486,.37,.796),(7.448,7.861,2.951,.713),(-8.13,14.581,-.821,1.21),(7.816,15.718,.555,.973)]
        beds=(-8,-24,-40)
    else:
        trees=[(-8.513,8.153,-.454,.834),(9.002,8.048,2.604,.932),(-9.631,15.257,1.336,.994),(8.631,15.362,-.39,1.14)]
        beds=(-13,-37,-57)
    for i,z in enumerate(beds):
        for s in (-1,1):trees.append((s*((7.162 if k==2 else 8.461)+.277*sin(i)),z+s*.269*i,.85+s*1.14*i,.79+.12*((i+s)%3)))
    orchard_tree(k);issue('Orchard',[place(x,-.731,z,a,s) for x,z,a,s in trees])
    orchard_tree(k,True);b.save('Orchard_Far')

def tide_panels():
    # Conform to the illuminated strip of the water passage. A distinct
    # narrow frame fits between the floor and the existing light at 90 cm.
    for y,w,h,color,m in [(.18,.15,.153,'176081',0),(.27,.155,.035,aurum,1),
            (.792,.147,.076,'185874',0),(.832,.155,.024,aurum,1),(.977,.158,.033,aurum,1)]:
        slab(0,y,0,w,h,1.375,color,m)
    for x in (-.046,.046):
        for t in (-1,1):
            def arc(i):
                a=pi*i/11
                return (x,.532+.211*t*sin(a),.56*cos(a))
            for i in range(11):
                rod(arc(i),arc(i+1),.021,'e7c27a',1,4)
    for s in (-1,1):
        z=.6875*s
        shaft(0,z,[(0,.144),(.25,.145),(.365,.095),(.69,.083),(.793,.134),(1.019,.122)],b.tile,8)
        for y in (.247,.741,.983):
            shaft(0,z,[(y,.147),(y+.048,.138)],aurum,8,1)
        jewel(0,.552,z,.104,.167,.108,b.glow,LIT)
    jewel(0,.567,0,.078,.17,.139,'45ede5',OPAL)
    for i in range(2):
        for s in (-1,1):
            rod((0,.481+.074*i,s*.202),(0,.522+.083*i,s*(.328-.034*i)),.017,'4bb7bf',1,5)
    issue('TideRail',[place(s*2.426,0,6.5+(i+.5)*1.375) for s in (-1,1) for i in range(8)])
    # A pearl, droplets and carved ripples sit just proud of the tilework.
    for i in range(2):
        r=1.066+.107*i
        ring(0,0,0,r,.018 if i else .034,'86e9e7' if i else aurum,
             LIT if i else ALLOY,36,pi*.082,pi*.918)
        ring(0,0,0,r,.018 if i else .034,'86e9e7' if i else aurum,
             LIT if i else ALLOY,36,pi*1.082,pi*1.918)
    for i in range(12):
        a=tau*i/12;r=1.126
        if i%3==0:
            star(r*cos(a),r*sin(a),.046,.089,.181,b.glow,2)
        else:jewel(r*cos(a),r*sin(a),.051,.046,.073,.039,pale,1)
    issue('TideRosette',[place(-2.465,2.54,9.25,pi*.5),place(2.465,2.54,9.25,-pi*.5)])

def stage(k):
    global catalogue
    catalogue=[]
    b.setup(k)
    b.collection=bpy.data.collections.new(b.theme+' | Hanging gardens')
    b.scene.collection.children.link(b.collection)
    towers=[]
    def observe(theme,x,y,z,scale):towers.append(place(x,y,z,0,scale))
    b.ridge(k);b.terraces(k,{1:16,2:11.2,5:7.4}.get(k,0),observe)
    b.tower(k,0,0,0,1);issue('Lookout',towers)
    b.gallery(k,custom=True)
    plinths(k);b.save('Court')
    hanging(k)
    if k==1:
        garden()
        causeway()
        clockwork()
        low_banks()
        tablet();b.save('Tablet')
        shoes();b.save('Feet')
        from instruments import instruments
        instruments(ring,star)
    if k in (2,5):
        exhibit(k);orchard(k)
    if k==3:
        tide_panels()
        return_arch(k);issue('Home',[place(0,0,17.92)])
    if k in (1,2,5):
        panel(k);b.save('Rail')
        inlay(k);b.save('Reverse')
        return_arch(k);issue('Home',[place(0,0,18.32)])
    b.export('vista-'+b.theme)
    # Assemble linked copies for the editable .blend only, after writing the shipping GLB.
    # These sockets follow the room geometry in play. Lay out their showroom samples here.
    for j,label in enumerate(('Tablet','Feet','Rail','Reverse','Carriage',
                              'OpticFoot','Speculum','Oculus','LightCase','ProjectionFrame','Witness','CompassWheel',
                              'BeaconCap','SurveyStand','Trolley','Track','NightWatch')):
        sample=b.collection.objects.get(b.theme+'_'+label)
        if sample:sample.location=((-4 if label=='Feet' else j*4-4),-20,2)
    for i,sample in enumerate(obj for obj in b.collection.objects if obj.name.endswith('_Far')):
        sample.location=(10*i-21,-39,0)
    for base,transforms in catalogue:
        for i,(x,y,z,yaw,scale) in enumerate(transforms):
            obj=base.copy() if i else base
            if i:
                b.collection.objects.link(obj)
                del obj['stations']
            obj.location=(x,-z,y);obj.rotation_euler.z=yaw
            obj.scale=(scale,scale,scale)
        del base['stations']
    for obj in b.collection.objects:obj.location.x+=(k-1)*163

if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for k in [1,2,3,5]:
        if not args or list(b.palettes)[k] in args:stage(k)
    if not args:
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type=='VIEW_3D':
                    view=area.spaces.active
                    view.shading.color_type='VERTEX'
                    view.region_3d.view_location=(0,10,1.8)
                    view.region_3d.view_distance=50
        bpy.ops.wm.save_as_mainfile(filepath=str(b.OUT/'valleys-iii.blend'),compress=True)
