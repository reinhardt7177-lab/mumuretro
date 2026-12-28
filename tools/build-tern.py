"""바람을 재는 우편 검객 돛새. Edit the articulated assembly in tern.blend.
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/build-tern.py

Camera for review: (4.8,2.5,6.8) in game coordinates, toward (0,1.39,0).
Every exported mesh is in its own joint coordinates. The standing assembly is
built after export. The game poses the same parts to hit moving targets.
"""
import bpy, pathlib, sys
from math import sin, cos, pi, tau, sqrt, exp, asin, radians, atan2
from mathutils import Vector as V, Quaternion as Q
root=pathlib.Path(__file__).resolve().parent.parent
studio=root/'art'/'wind-post'
sys.path.insert(0,str(studio))
sys.dont_write_bytecode=True
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
from joinery import Form, O, X, Y, Z, pt, oval, shell, turn, cord, hoop, block, quad, grid, plume

cream=['ba8970','ffedcc','fffdf0']
ivory=['84738e','ffe8d5','fffdf5']
teal=['062038','056574','1cb2ac']
surf=['114a64','1cbfb2','a2fff3']
mint=['0a706f','49dfbc','edfff1']
gold=['733421','e69a37','ffdf7c']
bright=['a95121','ffd36a','fff7ae']
navy=['100e29','1d2443','434f7d']
ink=['050918','11132b','313753']
seal=['701327','da4029','ff9150']
red=['811924','ed421b','ff9860']
hide=['250f24','713a2d','ac6541']
boot=['140c1c','372032','673b39']
opal=['06152e','00a9b4','83fffd']
black='080d1e'
pure='fffdf2'
sun='ffce5b'
names=[]


def part(f,key,smooth=True):
    name='Tern'+key
    names.append(name)
    obj=f.finish(name)
    if smooth:
        for face in obj.data.polygons:
            face.use_smooth=True
    return obj


def crown():
    # Soft porcelain with a pointed cap. The dark crown descends over the
    # nape, but leaves enough white for the graphic eye shapes on both sides.
    f=Form()
    sides=48
    body=[]
    for j in range(18):
        row=[]
        for i in range(sides):
            t=(i/sides-.5)*tau
            cap=asin((.295-.169*exp(-19*t*t)-.205*(1-cos(t))**1.63)/.483)
            if j<=10:
                lat=(-pi*.5+.018)+(cap-.007+pi*.5-.018)*j/10
                c=['ac7a6b','ddafa0','ffe5d1','fff5dc','fff8eb'][min(4,j//2)]
            else:
                lat=cap+(.5*pi-.018-cap)*(j-11)/6
                c=['101328','171e36','20243b','252d51','29345e','3f4c70','485371'][j-11]
            v=sin(lat)
            row.append((pt(.526*cos(lat)*sin(t)*(1-.068*v),.483*v,
                           .467*cos(lat)*cos(t)-.044*v),c))
        body.append(row)
    grid(f,body,True,True)
    # Beak follows a curved spine. Black tip and separate mandible.
    def jaw(f,profile,sign):
        rows=[]
        for z,y,w,h,c in profile:
            shape=[(-1,0),(-.73,.52),(0,1),(.73,.52),(1,0),(0,-.094)]
            rows.append([(pt(x*w,y+sign*h*dy,z),c[2 if dy==1 else 1 if dy>0 else 0]) for x,dy in shape])
        grid(f,rows,True,True)
    jaw(f,[(.415,-.084,.175,.083,seal),(.493,-.097,.124,.121,['ba3911','ff7404','ffce30']),
           (.635,-.135,.071,.094,['bb4616','ff8e03','ffb62d']),(.657,-.141,.065,.083,ink),
           (.827,-.201,.002,.004,boot)],1)
    for s in (-1,1):
        oval(f,pt(s*.057,-.037,.526),.012,.012,.035,'7d2513',7,4)
        # Turned winding discs at the temples.
        d=X*s
        turn(f,d*.469,[(0,.128,navy[0]),(.057,.14,gold[0]),(.071,.145,sun),
                       (.123,.144,gold[1]),(.132,.124,bright[2]),(.136,.103,hide[1]),
                       (.14,.088,navy[1])],24,d,Y)
        turn(f,d*.606,[(0,.06,gold[0]),(.018,.049,gold[1]),(.024,.039,bright[2])],10,d,Y)
        for k in range(6):
            u=k*tau/6
            oval(f,d*.61+Y*(cos(u)*.072)+Z*(sin(u)*.072),.012,.014,.014,sun,5,3)
    part(f,'Head')
    f=Form()
    jaw(f,[(-.024,0,.136,.06,seal),(.117,-.015,.101,.054,red),(.209,-.039,.043,.029,red),
           (.289,-.061,.005,.002,ink)],-1)
    part(f,'Bill')
    f=Form()
    for i in range(2):
        k=2*i-1
        plume(f,pt(.02*k,.01,0),pt(k*.13,.196-.16*i,-.91-.28*i),
              pt(.02,.159+.096*i,-.09),X*(.139-.025*i),Y*.108,navy,1)
    part(f,'Crest')
    f=Form()
    plume(f,O,pt(-.413,.581,-.24),pt(.04,.061,0),pt(.093,.071,0),Z*.037,cream,1)
    plume(f,pt(-.27,.43,-.148),pt(-.422,.59,-.248),pt(0,.012,.003),pt(.057,.04,0),Z*.043,surf)
    cord(f,[O,pt(-.099,.196,-.057),pt(-.262,.407,-.108),pt(-.413,.581,-.24)],
         [.023,.014,.012,.003],gold)
    part(f,'Plume')


def face():
    # A curved enamel inlay. Pupils sit in front of the white sclera, under
    # the dark lid. Model only the +X side and mirror the socket in Blender.
    f=Form()
    def point(x,y,d):
        z=.467*sqrt(max(.006,1-(x/(.526*(1-.068*y/.483)))**2-(y/.483)**2))-.044*y/.483
        return pt(x,y,z+d)
    def lens(x,y,r,h,d,pig,power=0):
        rows=[]
        for u in [.003,.35,.65,.86,1]:
            row=[]
            for i in range(24):
                a=tau*i/24
                side=cos(a)
                dy=sin(a)*h*u*(1-power*abs(side))
                p=point(x+r*side*u,y+dy+side*r*u*.301,d+.006*(1-u))
                row.append((p,pig[0 if dy>h*.24 else 2 if dy<-h*.4 else 1]))
            rows.append(row)
        grid(f,rows,True)
    lens(.253,.031,.149,.121,.012,ink,.31)
    lens(.255,.024,.137,.105,.022,[pure,pure,'ffe7bd'],.34)
    lens(.234,.026,.104,.098,.035,[black,black,'172439'])
    lens(.232,.023,.089,.086,.046,['04192c','005261','03bcbd'])
    lens(.214,.038,.058,.062,.055,[black,black,'02293c'])
    lens(.195,.079,.022,.022,.066,[pure,pure,pure])
    lens(.253,-.033,.013,.011,.065,[pure,'83f4f4','8dffff'])
    arc=[(.101,.002),(.153,.07),(.241,.137),(.334,.162),(.423,.181)]
    cord(f,[point(x,y,.043) for x,y in arc],[.005,.012,.017,.023,.002],[black]*3)
    # Put the pivot at the eye centre for blinking.
    f.v=[V(v)-pt(0,.032,.346) for v in f.v]
    part(f,'Eye')
    f=Form()
    line=[(.094,.045),(.163,.136),(.247,.185),(.339,.203),(.426,.204)]
    cord(f,[point(x,y,.053)-pt(.191,.147,.395) for x,y in line],
         [.012,.023,.031,.032,.002],bright,n=7)
    part(f,'Brow')


def coat():
    f=Form()
    # Waist is the pivot. Gold-edged double-breasted greatcoat flared at the hem.
    shell(f,[(-.424,.574,.43,-.052,'171626'),(-.37,.613,.455,-.055,navy[1]),
             (-.128,.428,.318,-.033,navy[2]),(.08,.379,.26,0,navy[0])],36)
    shell(f,[(.01,.348,.292,-.01,teal[0]),(.12,.351,.316,.02,'124459'),
             (.273,.431,.333,.035,'006a76'),(.421,.48,.343,.026,'13838e'),
             (.538,.373,.288,0,teal[2]),(.585,.296,.249,0,teal[0])],28)
    rings=[(-.336,.7,.494,-.021,gold[0]),(-.304,.688,.48,-.019,bright[1]),
           (-.28,.669,.469,-.016,'05848b'),(-.195,.574,.431,-.018,'0b7885'),
           (-.082,.475,.366,-.011,'056773'),(.091,.365,.333,.014,'164161')]
    shell(f,rings,42,.18,tau-.36,False)
    for s in (-1,1):
        cord(f,[pt(s*w*sin(.18),y,z+d*cos(.18)) for y,w,d,z,c in rings],.017,bright)
        # Curl at the bottom corner. Follows the drape instead of floating.
        line=[]
        for k in range(17):
            u=k/16
            y=-.262+.071*sin(2*pi*u+.34)+.083*u
            theta=.267+.342*(1-cos(u*1.44*pi))
            line.append(pt(s*(.392-y*.972)*sin(theta),y,(.335-y*.501)*cos(theta)+.003))
        cord(f,line,[.005+.014*sin(k*pi/16) for k in range(17)],bright)
        for j in range(3):
            p=pt(s*.09,j*.216-.088,.348+.024*(j==2))
            f.shaft(p-X*.086*s,p,.015,.016,gold)
            turn(f,p,[(0,.043,gold[0]),(.023,.05,gold[1]),(.033,.032,bright[2])],9)
    shell(f,[(.016,.39,.341,.001,boot[0]),(.037,.389,.346,.002,hide[1]),
             (.105,.369,.335,.01,hide[2]),(.127,.366,.331,.008,boot[0])],28)
    # Double collar. The scarf passes under the beak.
    shell(f,[(.439,.312,.338,.014,red[0]),(.49,.433,.389,0,red[1]),
             (.556,.464,.418,-.037,'c22114'),(.636,.521,.45,-.071,'811525'),
             (.67,.529,.459,-.087,bright[1]),(.68,.52,.444,-.084,gold[0])],32)
    cord(f,[pt(-.366,.609,.211),pt(-.236,.519,.356),pt(0,.431,.393),pt(.226,.512,.358),pt(.364,.603,.213)],
         [.015,.025,.026,.025,.015],gold)
    # Over-the-shoulder satchel and diagonal strap.
    belt=[pt(-.48,-.02,-.052),pt(-.347,.052,.228),pt(-.162,.151,.36),pt(.124,.335,.393),
          pt(.306,.437,.269),pt(.386,.467,.04),pt(.336,.39,-.256),pt(.18,.25,-.316),
          pt(-.174,.103,-.318),pt(-.39,.016,-.223),pt(-.48,-.02,-.052)]
    rows=[]
    for i,p in enumerate(belt):
        d=(belt[min(i+1,len(belt)-1)]-belt[max(i-1,0)]).normalized()
        axis=(Z if i<5 else -Z).cross(d).normalized() if i not in [0,5,10] else Y
        if axis.y<0: axis=-axis
        rows.append([(p+axis*u,c) for u,c in [(-.072,gold[1]),(-.06,hide[0]),(.045,hide[1]),(.063,hide[2]),(.068,sun)]])
    grid(f,rows)
    # Message on the breast, with creased paper flap and red wax.
    o=pt(-.084,.31,.419)
    right=pt(.988,.154,.097).normalized()
    up=Z.cross(right).normalized()
    block(f,o,right*.205,up*.125,Z*.022,cream)
    for s in (-1,1):
        cord(f,[o+Z*.027+right*.193*s+up*.115,o+Z*.036-up*.029],.006,hide[2])
        cord(f,[o+Z*.027+right*.185*s-up*.106,o+Z*.03+right*.063*s],.004,cream[0],n=3)
    turn(f,o-Y*.018,[(.025,.05,seal[0]),(.043,.055,red[1]),(.052,.041,seal[1]),(.057,.034,seal[0])],12)
    oval(f,o+Z*.063-Y*.018,.026,.024,.008,red,8,4)
    part(f,'Coat')
    f=Form()
    block(f,O,X*.214,Y*.193,Z*.087,boot)
    block(f,Y*.044+Z*.089,X*.217,Y*.134,Z*.026,hide)
    cord(f,[pt(-.196,.115,.115),pt(-.173,-.074,.117),pt(0,-.083,.118),pt(.175,-.074,.117),pt(.196,.116,.115)],.009,gold)
    hoop(f,Z*.12,.065,.012,bright,14)
    for i in range(8):
        d=X*cos(i*pi/4)+Y*sin(i*pi/4)
        f.shaft(Z*.121+d*.06,Z*.121+d*.094,.012,.009,gold,5)
    oval(f,Z*.122,.029,.029,.014,bright,7,4)
    part(f,'Pouch')
    f=Form()
    turn(f,O,[(0,.109,navy[0]),(.067,.1,bright[0]),(.088,.081,sun),
              (.096,.04,gold[0]),(.203,.046,gold[1])],12)
    for s in (-1,1):
        hoop(f,Z*.226+X*s*.096,.093,.035,gold,16,Z,X,6)
    part(f,'Key')


def train():
    f=Form()
    # Back feathers fan out under the winding key.
    for s in (-1,1):
        for k in range(3):
            top=pt(s*(.12-.023*k),.04,.03)
            tip=pt(s*(.582-k*.183),-.54-.169*k,-1.02+.082*k)
            plume(f,top,tip,pt(s*.064,.104,-.204),pt(.144,0,.016),pt(0,.04,-.022),navy if k==0 else ivory)
    part(f,'Tail')
    f=Form()
    # forked end of silk streamers – use a grid so the runtime can flex them.
    rows=[]
    for j in range(19):
        u=j/18
        row=[]
        for h in [-1,-.889,-.17,.08,.88,1]:
            l=u*(1-.126*(1-abs(h))*u**6)
            p=pt(-.059*sin(l*pi*2)+.29*l+.057*h,l*.326+.153*sin(l*5.45)+h*(.079+.064*l),-1.524*l)
            col=gold[1] if abs(h)==1 else red[0] if h<-.65 else red[2] if h>.7 else red[1]
            row.append((p,col))
        rows.append(row)
    grid(f,rows)
    part(f,'Sash')


def joints():
    # Universal upward local axes. Placement scales Y only. Boots, hands and
    # epaulettes stay independent of the two-bone solve.
    f=Form()
    turn(f,O,[(0,.118,boot[0]),(.18,.135,navy[0]),(.225,.139,gold[1]),
              (.25,.138,bright[2]),(.29,.128,teal[1]),(.76,.114,teal[2]),
              (.814,.114,gold[1]),(.849,.113,bright[2]),(.91,.081,navy[0]),
              (1,.089,boot[1])],12,Y)
    part(f,'Arm')
    f=Form()
    turn(f,O,[(0,.107,boot[0]),(.12,.123,boot[2]),(.15,.124,sun),(.18,.127,gold[1]),
              (.22,.123,cream[0]),(.29,.12,cream[1]),(.72,.105,pure),
              (.761,.106,sun),(.784,.112,gold[0]),(.853,.109,bright[1]),
              (.889,.112,bright[2]),(.91,.101,boot[0]),(1,.09,boot[1])],12,Y)
    part(f,'Sleeve')
    f=Form()
    oval(f,O,.139,.142,.143,boot,14,7)
    for i in range(3):
        p=pt(.022,.077-i*.069,.104)
        block(f,p,X*.097,Y*.032,Z*.046,gold)
    oval(f,pt(.11,.065,.065),.073,.093,.072,hide,9,5,-.47)
    part(f,'Hand')
    f=Form()
    oval(f,O,.199,.237,.191,navy,14,7)
    for s in [-1,1]:
        turn(f,X*(s*.148),[(0,.088,gold[0]),(.035,.089,gold[1]),(.042,.072,bright[2]),
                            (.051,.051,teal[1])],12,s*X,Y)
    plume(f,pt(-.14,.036,.024),pt(.408,.098,-.069),pt(0,.142,0),Z*.211,Y*.045,gold)
    plume(f,pt(-.139,.051,.024),pt(.404,.112,-.069),pt(0,.148,0),Z*.207,Y*.048,teal)
    part(f,'Shoulder')
    f=Form()
    # A fan of two rows, tip feathers stream down and back in the guard pose.
    for j in range(7):
        t=j/6
        p=pt(.164*t,.043*t,-.035)
        end=pt(.27+t*1.197,-.443-.43*t-.106*sin(pi*t),-.22-.32*t)
        across=pt(.151*max(.48,1-t),.041+.142*t,0)
        col=navy if j in [0,5,6] else ivory
        plume(f,p,end,pt(.042,.096,-.034),across,pt(0,.017,.052),[gold[0] if j>4 else col[0],col[1],col[2]],1)
    for j in range(5):
        u=j*.25
        plume(f,pt(u*.227,.033,-.046),pt(.23+.78*u,-.34-.083*u,-.109-.13*u),
              pt(.132*u,.14,.03),pt(.138,.086,.027),Z*.039,[gold[1],navy[1],navy[2]],1)
    part(f,'Wing')
    f=Form()
    turn(f,O,[(0,.064,boot[0]),(.141,.09,gold[0]),(.18,.094,sun),(.23,.065,gold[1]),
              (.71,.072,gold[1]),(.85,.097,gold[0]),(.889,.102,sun),(1,.078,gold[1])],9,Y)
    part(f,'Leg')
    f=Form()
    shell(f,[(-.141,.133,.216,.045,boot[0]),(-.105,.149,.229,.063,gold[0]),
             (-.07,.149,.226,.062,sun),(.002,.135,.216,.065,boot[1]),
             (.064,.117,.158,.058,boot[2]),(.141,.084,.076,-.022,boot[1])],14)
    turn(f,-Z*.02,[(.029,.088,boot[0]),(.119,.119,boot[2]),(.13,.129,gold[1]),
                       (.202,.136,sun),(.213,.129,gold[0]),(.218,.087,boot[0])],12,Y)
    cord(f,[pt(-.112,-.052,.201),pt(-.073,.014,.159),pt(0,.051,.146),
            pt(.073,.014,.159),pt(.112,-.052,.201)],.012,gold,n=4)
    oval(f,pt(0,.168,.116),.042,.045,.024,opal,8,4)
    part(f,'Boot')


def arms():
    f=Form()
    # Feather sabre. Long luminous convex centre, scalloped tip, tang and basket.
    profiles=[(-.286,.048,boot[0]),(-.259,.061,gold[1]),(-.242,.065,bright[2]),
              (-.21,.054,hide[0]),(.134,.049,hide[1]),(.17,.121,gold[0]),
              (.189,.194,gold[1]),(.207,.199,bright[1]),(.229,.155,gold[1]),
              (.26,.093,bright[1]),(.312,.073,gold[0])]
    turn(f,O,profiles,14,Y)
    for j in range(5):
        turn(f,Y*(-.19+j*.068),[(0,.055,boot[0]),(.018,.057,gold[1])],9,Y,caps=False)
    for i in range(3):
        d=-X*cos((i-1)*1.279)+Z*sin((i-1)*1.279)
        cord(f,[Y*(.213*cos(j*pi/11)) + d*(.09+.149*sin(j*pi/11)) for j in range(12)],
             .021,gold,Y,6)
    oval(f,pt(0,.266,.082),.057,.064,.041,opal,9,5)
    rows=[]
    for y,w,x,col in [(.243,.052,.01,teal),(.48,.058,.027,teal),(.691,.098,.041,surf),
                      (1.097,.146,.014,mint),(1.393,.131,-.044,surf),
                      (1.592,.085,-.14,mint),(1.781,.006,-.259,mint)]:
        ring=[(-1,0,pure),(-.842,.026,col[2]),(-.202,.034,col[1]),(-.118,.048,col[2]),
              (-.043,.052,pure),(.046,.051,col[0]),(.79,.016,col[1]),(1,0,pure),
              (.76,-.021,col[2]),(.044,-.047,col[0]),(-.12,-.048,col[2]),(-.88,-.02,col[1])]
        rows.append([(pt(x+u*w,y,z*min(1,12*w)),c) for u,z,c in ring])
    grid(f,rows,True,True)
    part(f,'Sabre')
    # Brass bowl and raised dial. Needle moves with the attack wind-up.
    f=Form()
    turn(f,O,[(-.131,.198,navy[0]),(-.11,.46,hide[1]),(-.084,.564,gold[0]),
              (-.049,.598,gold[1]),(.025,.605,bright[1]),(.048,.574,bright[2]),
              (.05,.482,gold[1]),(.039,.46,gold[0]),(.027,.439,navy[1]),
              (.025,.063,'2d3b63')],40)
    hoop(f,Z*.048,.442,.012,bright,36,steps=4)
    hoop(f,Z*.032,.327,.008,gold,36,steps=4)
    for i in range(48):
        u=i*tau/48
        d=X*sin(u)+Y*cos(u)
        a=X*cos(u)-Y*sin(u)
        r=.014 if i%3==0 else .007
        for b,h,c,z in [(.582,.061,gold[0],.053),(.424,.046,sun,.037)]:
            p=Z*z+d*b
            q=p-d*h*(1 if i%3==0 else .51)
            quad(f,[p-a*r,q-a*r*.61,q+a*r*.61,p+a*r],c)
    for i in range(3):
        # Three plugs for the three new shots. Pivot at twelve o'clock.
        u=i*tau/3
        d=X*sin(u)+Y*cos(u)
        c=d*.535
        turn(f,c,[(.039,.082,gold[0]),(.082,.086,gold[1]),(.092,.075,bright[2]),
                  (.101,.058,navy[0])],14)
    part(f,'Dial')
    f=Form()
    for i in range(8):
        u=i*pi/4
        d=X*sin(u)+Y*cos(u)
        v=X*cos(u)-Y*sin(u)
        n=.448 if i%2==0 else .291
        tip=Z*.018+d*n
        left=Z*.042+d*.035-v*.092
        right=Z*.042+d*.035+v*.092
        peak=Z*.101+d*.018
        f.part([tip,left,peak,tip,peak,right],[(0,1,2),(3,4,5)],
               [pure,'fff4bc',bright[1],gold[2],gold[1],gold[0]])
    turn(f,O,[(.062,.157,gold[0]),(.111,.151,sun),(.124,.12,gold[1]),
              (.132,.111,navy[0])],18)
    oval(f,Z*.133,.104,.104,.056,opal,13,7)
    oval(f,pt(-.033,.043,.179),.019,.017,.01,pure,6,4)
    part(f,'Needle',False)
    f=Form()
    oval(f,O,.061,.061,.043,opal,10,6)
    oval(f,pt(-.014,.023,.041),.012,.013,.006,pure,6,4)
    part(f,'Lens',False)


crown()
face()
coat()
train()
joints()
arms()
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'tern.glb'),export_format='GLB',
    export_yup=True, export_vertex_color='ACTIVE',export_materials='EXPORT',
    export_normals=True,export_texcoords=False,export_animations=False,
    export_cameras=False,export_lights=False)

# Assemble the neutral fighting pose around local pivots. The heading is -Y in
# Blender, +Z in the game. Instances share editable mesh data across sides.
used=set()
def place(label,parent,p=O,mirror=1,turn=0,tilt=0,pitch=0):
    name='Tern'+label
    obj=bpy.data.objects[name]
    if name in used:
        obj=obj.copy()
        bpy.context.collection.objects.link(obj)
    used.add(name)
    obj.parent=parent
    obj.location=p
    obj.scale.x=mirror
    obj.rotation_mode='QUATERNION'
    obj.rotation_quaternion=Q(Y,turn) @ Q(Z,tilt) @ Q(X,pitch)
    return obj


def fit(name,a,b):
    obj=place(name,rig,a)
    obj.scale.y=1
    obj.scale.z=(b-a).length
    obj.rotation_quaternion=Y.rotation_difference(b-a)


rig=bpy.data.objects.new('돛새 · 뱃머리 인사',None)
bpy.context.collection.objects.link(rig)
body=place('Coat',rig,pt(0,1.042,0))
head=place('Head',body,pt(0,.993,.028))
place('Bill',head,pt(0,-.109,.445))
place('Crest',head,pt(0,.352,-.226))
place('Plume',head,pt(-.508,.107,-.02))
place('Pouch',body,pt(-.454,-.098,.108),1,-.98,-.149)
place('Key',body,pt(0,.372,-.311),1,pi,.57)
place('Tail',body,pt(0,.132,-.246))
for s in (-1,1):
    place('Eye',head,pt(0,.032,.346),s)
    place('Brow',head,pt(s*.191,.147,.395),s)
    place('Sash',body,pt(-.169,.647,-.398),-1,.94+.082*s,.073,.021+s*.147)
    shoulder=pt(s*.482,1.442,-.015)
    elbow=pt(s*.809,1.173,.107)
    wrist=pt(s*1.113,1.204,.426)
    place('Shoulder',rig,shoulder,s)
    place('Wing',rig,shoulder-Z*.018,s)
    fit('Arm',shoulder,elbow)
    fit('Sleeve',elbow,wrist)
    place('Hand',rig,wrist,s)
    if s<0:
        place('Sabre',rig,wrist,1,-.29,.379,.38)
    else:
        dial=place('Dial',rig,wrist+Z*.234,1,.23)
        place('Needle',dial,Z*.046)
        for j in range(3):
            u=j*tau/3
            place('Lens',dial,pt(sin(u)*.535,cos(u)*.535,.106))
    knee=pt(s*.344,.486,s*.121+.122)
    ankle=pt(s*.421,.141,s*.142-.031)
    fit('Leg',pt(s*.208,.805,0),knee)
    fit('Leg',ankle,knee)
    place('Boot',rig,ankle,1,s*.38)
assert len(names)==len(used) and all(name in used for name in names)
bpy.context.view_layer.update()
rig['webForward']='+Z'
rig['modelStudy']='tern-study.png'
# Front and back review cameras. They do not ship in the GLB.
for x,z,label in [(3.94,7.82,'바람에 맞서기'),(-4.58,-7.81,'태엽과 가방')]:
    cam=bpy.data.objects.new(label,bpy.data.cameras.new(label))
    bpy.context.collection.objects.link(cam)
    cam.location=pt(x,2.51,z)
    cam.rotation_euler=(pt(0,1.412,0)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=60
    if z>0:bpy.context.scene.camera=cam
bpy.context.scene.render.resolution_x=1280
bpy.context.scene.render.resolution_y=916
bpy.context.scene.render.resolution_percentage=100
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        s=area.spaces.active
        s.region_3d.view_distance=5.44
        s.region_3d.view_location=pt(0,1.28,0)
        s.region_3d.view_rotation=bpy.context.scene.camera.rotation_euler.to_quaternion()
        s.shading.color_type='VERTEX'
        s.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(studio/'tern.blend'))
print('Tern',len(used),'web meshes,',sum(len(me.loop_triangles) for me in bpy.data.meshes),'triangles')
