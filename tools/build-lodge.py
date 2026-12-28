"""The three winter sorting houses. A window shared by the north and south
walls, an arched triptych under the eaves, a carved front door and belfry.
The working drawing is lodge-study.png. Space is Y up until pt().

blender -b --factory-startup --python-exit-code 1 -P tools/build-lodge.py
"""
import bpy, pathlib, sys
from math import sin, cos, pi, tau, sqrt
root=pathlib.Path(__file__).resolve().parent.parent
atelier=root/'art'/'wind-post'
sys.path.insert(0,str(atelier))
sys.dont_write_bytecode=True
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
from joinery import Form, O, X, Y, Z, pt, oval, turn, cord, grid, plume, shell, block, hoop
from random import Random
rng=Random(24)

brass=['7a2f22','d4782a','ffc96e']
gold=['b45421','ffb03e','ffec92']
enamel=['6d1928','af2934','f04b39']
wine=['431525','871c32','9a2034']
trunk=['311622','632d2a','92533d']
oak=['532724','94422c','ce7642']
maple=['622830','b85134','e28647']
umber=['150e21','361521','6d3229']
cream=['9f6358','e7ad86','fff0ca']
paper=['99462a','ffc374','fff2b1']
teal=['0c263c','165366','399ca0']
brick=['522333','a5493a','dc7650']
slate=['271b32','454059','857081']
ice=['7a89bc','c7ddff','fffdfd']
glass=['d3520c','ff961d','ffe25d']
objects={}

def piece(name,f,smooth=True):
    obj=f.finish('Lodge'+name)
    objects[name]=obj
    for p in obj.data.polygons:
        p.use_smooth=smooth


def box(f,x,y,z,w,h,d,colors):
    # End grain on the hidden corners. Keep structural beams square.
    a=X*(w*.5)
    b=Y*(h*.5)
    c=Z*(d*.5)
    o=pt(x,y,z)
    f.part([o+u*a+v*b+q*c for q in [-1,1] for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],
           [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],
           [colors[0],colors[0],colors[1],colors[1],colors[1],colors[1],colors[2],colors[2]])


def tile(f,x,y,z,w,h,d,ink,bevel=.04):
    # Four bevels around a flat face; width stays constant on a wide panel.
    rim=min(w*.34,h*.34,bevel)
    a,b=w*.5,h*.5
    rings=[]
    for k,c,shade in [(rim,-.5,ink[0]),(0,-.24,ink[0]),(0,.33,ink[1]),(rim*.64,.5,ink[2])]:
        ring=[]
        c0=a-k
        c1=b-k
        cut=rim*.52
        for u,v in [(cut-c0,-c1),(c0-cut,-c1),(c0,cut-c1),(c0,c1-cut),
                    (c0-cut,c1),(cut-c0,c1),(-c0,c1-cut),(-c0,cut-c1)]:
            ring.append((pt(x+u,y+v,z+c*d),shade))
        rings.append(ring)
    grid(f,rings,True,True)


def board(f,a,b,w,d,col):
    v=(b-a).normalized()
    u=v.cross(Z)
    f.part([p+u*(s*w/2)+Z*z*d/2 for z in [-1,1] for p,s in [(a,-1),(a,1),(b,1),(b,-1)]],
           [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],
           [col[0]]*4+[col[2],col[1],col[1],col[2]])


def arch(f,x,y,z,w,r,d,col,n=14):
    # Raised, barrel-vaulted perimeter. The side posts are part of the arch.
    rings=[]
    for i in range(n+1):
        a=pi*i/n
        rings.append([(pt(x+(w+t)*cos(a),y+(r+t)*sin(a),z+k*d),shade)
            for t,k,shade in [(.012,-.51,col[0]),(.041,-.36,col[1]),(.046,.28,col[1]),
                               (.022,.5,col[2]),(-.026,.5,col[1]),(-.054,.29,col[0]),(-.054,-.45,col[0])]])
    grid(f,rings,True,True)


def round_top(f,x,y,z,w,r,col,n=16):
    points=[pt(x,y,z)]
    for j in range(n+1):
        a=pi*j/n
        points.append(pt(x+w*cos(a),y+r*sin(a),z))
    f.part(points,[(0,j,j+1) for j in range(1,n+1)],[col[2]]+[col[1]]*(n+1))


def ray_star(f,x,y,z,r,h,col=gold):
    o=pt(x,y,z)
    for i in range(4):
        a=tau*i/4
        d=X*(r*cos(a))+Y*(h*sin(a))
        s=X*(-r*sin(a))+Y*(h*cos(a))
        f.part([o+Z*.054,o+(d-s)*.191,o+d,o+(d+s)*.191],
               [(0,1,2),(0,2,3)],[col[1],col[0],col[2],col[2]])


def peg(f,x,y,z,r,ink=brass):
    turn(f,pt(x,y,z),[(0,r,ink[0]),(.73*r,.81*r,ink[2])],6)


def trim(f,curve,inks=brass,d=.028):
    cord(f,curve,d,inks,Z,4)


def frame():
    f=Form()
    # Ground level and the ridge are exactly six metres apart. The three
    # copies keep the same roof measured for the high-altitude letter.
    box(f,0,1.755,0,5.94,3.51,4.92,cream)
    for side in [-1,1]:
        z=side*2.466
        f.part([pt(-2.966,3.478,z),pt(2.966,3.478,z),pt(0,5.916,z)],
               [(0,1,2) if side>0 else (2,1,0)],['c78f70','e9b287','874131'])
        for k in range(8):
            x=(k-3.5)*.72
            box(f,x,.218,side*2.461,.705,.403,.252,slate if k%2 else ['32233d','605163','86737b'])
        for k in range(7):
            z=(k-3)*.674
            box(f,side*2.95,.218,z,.244,.403,.655,slate if k%2 else ['32233d','605163','86737b'])
        for x in [-2.854,2.854]:
            box(f,x,1.905,side*2.346,.341,3.323,.364,trunk)
            box(f,x,.273,side*2.346,.474,.546,.476,slate)
            box(f,x,.547,side*2.346,.432,.073,.449,brass)
            box(f,x,.646,side*2.346,.397,.134,.417,oak)
            box(f,x,3.301,side*2.346,.45,.445,.53,oak)
            box(f,x,3.58,side*2.346,.53,.17,.55,brass)
        for x in [-1.018,1.018]:
            box(f,x,1.829,side*2.466,.209,3.31,.206,trunk)
            box(f,x,.425,side*2.475,.271,.635,.251,oak)
            box(f,x,.775,side*2.475,.267,.076,.25,brass)
            box(f,x,3.24,side*2.494,.334,.431,.27,oak)
    for y,w,d,h,c in [(.203,6.12,5.062,.396,slate),(.428,6.072,5.047,.081,oak),
                      (3.447,6.131,5.133,.218,trunk),(3.617,6.223,5.18,.154,oak)]:
        box(f,0,y,0,w,h,d,c)
    piece('Frame',f,False)


def gingerbread(f,x,y,z,s):
    # Quarter-ellipse brace. Flat, deep, with a gold pin below the upper rail.
    rows=[]
    for i in range(8):
        a=i*pi/14
        u=s*.61*(1-cos(a))
        v=.948*sin(a)
        rows.append([(pt(x+u-s*t*cos(a),y+v+t*sin(a),z+l),shade)
                     for t,l,shade in [(-.088,0,trunk[0]),(-.098,.08,trunk[0]),(-.051,.127,oak[1]),
                                       (.068,.127,oak[2]),(.112,.074,trunk[1]),(.112,0,trunk[0])]])
    grid(f,rows,True,True)
    ray_star(f,x,y+.064,z+.133,.111,.149)


def wreath(f,x,y,z,r):
    # A planter is built into the sill. Snow hangs low between the berries.
    for j in range(4):
        u=x+r*(j/2-.73)
        p=pt(u,y,z)
        for k in range(6):
            a=k*pi/3+.381
            v=pt(cos(a),sin(a)*.65-.411,.3)
            f.leaf(p,p+v*(.18+.12*r),.056,v.cross(Z).normalized(),
                   '122c3a','59953f' if k%2 else '258065',Z*.049)
        if j%2==1:
            for i in range(3):
                a=i*tau/3
                oval(f,p+pt(.066*cos(a),.057*sin(a),.111),.055,.055,.055,
                     ['591326','d82828','ff8351'],6,3)
        oval(f,p+pt(.052,.072,-.028),r*.374,.084+.071*cos(j*8.7)**2,.17,ice,8,4)


def curtain(f,x,base,z,w,h,arched):
    y=base+h
    # Amber wells grade toward a shaded outer rim, with hints of a table
    # and parcels set back behind mullions so the window is never flat.
    box(f,x,(base+y)*.5,z-.047,2*w,h+.015,.13,umber)
    rows=[]
    for j,t in enumerate([0,.27,.72,1]):
        rows.append([(pt(x+u*w,base+t*h,z+.029),c)
           for u,c in [(-.96,glass[0]),(-.59,glass[1]),(0,glass[2] if j else glass[1]),
                       (.69,glass[1]),(.96,glass[0])]])
    grid(f,rows)
    round_top(f,x,y,z+.03,w,arched,glass,10)
    arch(f,x,y,z+.052,w,arched,.165,trunk,10)
    for s in [-1,1]:
        box(f,x+s*w,base+h*.5,z+.075,.107,h+.126,.177,trunk)
        f.part([pt(x+s*w*.89,y,z+.048),pt(x+s*w*.885,base+.18,z+.048),
                pt(x+s*w*.65,base+h*.5,z+.063),pt(x+s*w*.14,y+.13,z+.048)],
               [(0,1,2,3)],['ff9642','e55d0d','f99d19','ffed92'])
    for j in range(3):
        u=x+w*(j-1)*.44
        height=[.23,.43,.29][j]
        box(f,u,base+height/2,z+.074,.37*w,height,.036,['923525','ad3315','d36107'])
        box(f,u,base+height/2,z+.096,.028,height,.024,brass)
    for t in [.53,1.]:
        box(f,x,base+t*h,z+.113,w*1.91,.054,.072,oak)
    for u in ([-w*.333,w*.333] if w>.5 else [0]):
        box(f,x+u,base+(h+arched)*.5-.016,z+.133,.046,h+arched-.018,.063,trunk)


def pane():
    f=Form()
    # Front and rear panes are both reused at all three houses.
    curtain(f,0,1.223,.043,.608,1.097,.427)
    arch(f,0,2.317,.127,.72,.535,.184,oak,11)
    tile(f,0,1.096,.123,1.568,.251,.355,trunk)
    box(f,0,1.17,.275,1.53,.068,.149,oak)
    for s in [-1,1]:
        board(f,pt(.522*s,.781,.043),pt(.522*s,1.052,.28),.128,.131,trunk)
    wreath(f,0,1.258,.325,.782)
    piece('Pane',f)


def side_window():
    f=Form()
    for j in [-1,0,1]:
        x=.896*j
        h=1.22-.122*abs(j)
        curtain(f,x,1.218,.03,.426,h,.377)
        arch(f,x,1.216+h,.109,.516,.467,.174,oak,9)
    # A carved lintel with three scallops and a glint on the middle one.
    line=[(-1.523,2.395),(-1.419,2.66),(-1.104,2.928),(-.84,2.958),(-.539,2.841),
          (-.331,3.071),(0,3.186),(.331,3.071),(.539,2.841),(.84,2.958),
          (1.104,2.928),(1.419,2.66),(1.523,2.395)]
    rows=[]
    for x,y in line:
        low=2.601+.17*(1-abs(x)*.62)-.259*max(0.,abs(x)-1.124)
        rows.append([(pt(x,low,.003),trunk[0]),(pt(x,y-.066,.003),trunk[1]),(pt(x,y,.063),oak[2]),
                     (pt(x,y-.035,.106),oak[1]),(pt(x,low,.009),trunk[0])])
    grid(f,rows,True,True)
    trim(f,[pt(x,y-.037,.112) for x,y in line],brass,.021)
    ray_star(f,0,2.982,.118,.171,.185)
    for s in [-1,1]:
        ray_star(f,.913*s,2.855,.158,.113,.107)
        # Heart-cut painted shutters and wraparound hinges.
        tile(f,1.712*s,1.931,.102,.584,1.429,.116,teal)
        for j in [-1,1]:
            box(f,1.712*s+.093*j,1.927,.165,.019,1.293,.024,['0c373c','0f545c','289ca1'])
        p=pt(1.712*s,2.125,.179)
        f.part([p+pt(x,y,0) for x,y in [(0,-.162),(.129,.042),(.112,.116),(.06,.134),
                                       (0,.068),(-.06,.134),(-.112,.116),(-.129,.042)]],
               [(0,1,2,3,4),(0,4,5,6,7)],'371e2c')
        for a in [1.413,2.446]:
            box(f,s*1.692,a,.164,.598,.078,.062,brass)
            peg(f,s*1.895,a,.201,.032,gold)
        gingerbread(f,2.283*s,2.433,.089,-s)
    tile(f,0,1.057,.131,2.967,.287,.343,oak)
    for s in [-1,1]:
        board(f,pt(1.16*s,.705,.046),pt(1.16*s,1.11,.277),.145,.134,oak)
    box(f,0,1.146,.238,2.996,.082,.143,trunk)
    for j in [-1,1]:
        wreath(f,j*.71,1.236,.318,.738)
    piece('Side',f)


def door():
    f=Form()
    # Entry recess, lintel and the brass mail slot.
    box(f,0,1.036,.043,1.62,2.064,.126,umber)
    round_top(f,0,2.054,.042,.87,.897,trunk,12)
    round_top(f,0,2.05,.097,.697,.693,enamel,12)
    for j in range(9):
        x=(j-4)*.146
        h=2.055+sqrt(max(0,.655**2-x*x))
        box(f,x,h/2,.081,.143,h,.099,wine if j%4==2 else enamel)
    for radius,z,ink in [(.696,.143,trunk),(.776,.098,oak),(.585,.154,brass)]:
        arch(f,0,2.046,z,radius,radius,.155 if ink!=brass else .056,ink,16)
        for s in [-1,1]:
            box(f,radius*s,1.054,z,.112 if ink!=brass else .042,2.055,.154 if ink!=brass else .06,ink)
    box(f,0,.24,.118,1.231,.055,.119,brass)
    tile(f,0,1.201,.181,.737,.172,.069,brass)
    box(f,0,1.207,.219,.629,.084,.028,umber)
    ray_star(f,0,.727,.168,.393,.393)
    ray_star(f,0,1.958,.157,.183,.187)
    hoop(f,pt(0,1.694,.268),.172,.037,gold,16,Z,X,5)
    oval(f,pt(0,1.871,.203),.074,.074,.114,brass,9,5)
    for y in [.471,2.146]:
        f.shaft(pt(-.691,y-.123,.222),pt(-.691,y+.123,.222),.042,.042,brass[:2],7)
    tile(f,0,3.226,.114,1.912,.322,.193,trunk)
    tile(f,0,3.256,.21,.906,.417,.151,oak)
    tile(f,0,3.262,.283,.59,.281,.079,brass)
    trim(f,[pt(-.27,3.377,.332),pt(0,3.193,.332),pt(.27,3.377,.332)],trunk,.017)
    for s in [-1,1]:
        for j in range(3):
            a=pt(s*(.49+.096*j),3.219,.233)
            f.leaf(a,a+pt(.146*s,.093*(-1)**j,0),.044,Y,'c46229','ffcb70',Z*.015)
        x=.974*s
        trim(f,[pt(x,2.733,.112),pt(x,2.914,.276),pt(x,2.922,.376),pt(x,2.809,.43)],trunk,.049)
        turn(f,pt(x,2.306,.436),[(0,.089,trunk[0]),(.063,.14,brass[1]),(.11,.13,brass[2]),
              (.112,.111,glass[1]),(.346,.158,'fff997'),(.369,.194,brass[2]),(.389,.201,brass[0]),
              (.469,.092,brass[1]),(.5,.063,brass[2])],8,Y)
        for j in range(4):
            v=(X*cos(j*pi/2)+Z*sin(j*pi/2))
            f.shaft(pt(x,2.42,.436)+v*.12,pt(x,2.661,.436)+v*.162,.013,.018,brass,4,False)
    piece('Door',f)


def gable():
    f=Form()
    # A four-pointed navigational star, carved wings and a bell at the ridge.
    center=pt(0,4.393,.134)
    turn(f,center,[(-.164,.594,umber[0]),(-.02,.639,oak[1]),(.074,.573,oak[2]),
                   (.094,.526,trunk[1]),(.085,.494,trunk[0]),(.084,.471,'ffa936')],24)
    hoop(f,center+Z*.087,.455,.021,gold,24,Z,X,4)
    for j in range(8):
        t=pi*j/4
        u=X*cos(t)+Y*sin(t)
        side=u.cross(Z)
        mid=center+Z*.091+u*.21
        f.part([mid-side*.057,mid+u*.231-side*.161,mid+u*.231+side*.161,mid+side*.057],
               [(0,1,2,3)],['ffe686','af6baf','e8bb82','ffeca0'])
    ray_star(f,0,4.393,.232,.468,.468,brass)
    ray_star(f,0,4.393,.269,.382,.382,gold)
    for s in [-1,1]:
        gingerbread(f,2.786*s,2.45,.112,-s)
        ray_star(f,2.793*s,3.323,.188,.169,.181)
        # Overlapping feathers share an engraved central crease.
        for i in range(6):
            end=pt(s*(1.665-.129*i),4.571-.146*i+.008*i*i,.123+.019*i)
            start=pt(s*(.521-.018*i),4.169-.063*i,.111+.019*i)
            rows=[]
            for t,w in [(0,.067),(.29,.137),(.66,.134),(.91,.083),(1,.011)]:
                p=start.lerp(end,t)-Y*(.169*sin(pi*t))
                rows.append([(p+Y*w*b+Z*h,shade) for b,h,shade in
                            [(-1,0,cream[0]),(-.72,.018,cream[1]),(.119,.054,cream[2]),(1,0,paper[2])]])
            grid(f,rows)
        trim(f,[pt(s*.644,4.691,.135),pt(s*.741,4.797,.135),pt(s*.702,4.875,.135),
                pt(s*.596,4.825,.135),pt(s*.536,4.881,.135),pt(s*.429,5.078,.135)],brass,.022)
        trim(f,[pt(s*1.153,3.772,.136),pt(s*1.513,3.885,.127),pt(s*1.679,4.04,.137),
                pt(s*1.898,3.881,.129),pt(s*2.052,3.828,.127)],brass,.035)
    # Ridge bell sits forward of the soffit.
    tile(f,0,5.592,.566,.131,.402,.168,brass,.024)
    turn(f,pt(0,5.025,.655),[(0,.167,brass[0]),(.042,.195,brass[1]),(.068,.182,gold[2]),(.098,.147,brass[0]),
             (.276,.114,brass[1]),(.336,.094,brass[2]),(.4,.036,brass[0])],12,Y)
    oval(f,pt(0,5.014,.651),.054,.056,.054,gold,8,4)
    piece('Wings',f)


def roof_y(x):
    return 5.957-.734*abs(x)+.229*(abs(x)/3.551)**6


def roof():
    f=Form()
    # One half of the raised-seam copper roof. The baked, broken snow edge
    # gives an uneven silhouette even on machines without texture maps.
    for j in range(11):
        start=-3.012+j*.548
        col=['8c2533','c04a41','df452f','cf3530'][j%4]
        sections=[]
        for i in range(10):
            x=i*3.546/9
            h=roof_y(x)
            sections.append([(pt(x,h+offset,start+u),ink) for u,offset,ink in
                    [(0,-.229,umber[0]),(.558,-.229,trunk[2]),(.548,.015,brass[1]),(.527,.036,brass[2]),
                     (.495,0,brass[0]),(.48,0,col),(.121,0,col),(0,.004,'772331')]])
        grid(f,sections,True,True)
    for s in [-1,1]:
        points=[pt(j*.325,roof_y(j*.325)-.138,s*3.042) for j in range(12)]
        trim(f,points,trunk,.126)
        trim(f,[p+Z*(s*.114) for p in points],brass,.026)
    box(f,3.134,3.314,0,.188,.203,5.977,oak)
    box(f,3.549,roof_y(3.546)-.153,0,.111,.157,6.154,trunk)
    box(f,3.611,roof_y(3.546)-.106,0,.019,.049,6.078,brass)
    for edge in range(4):
        rows=[]
        for j in range(22):
            t=j/21
            angle=(.053+.093*sin(5*t)+.077*sin(23*t+edge))
            v=cos(75*t+edge)
            if edge==0:
                x=.011
                z=(t-.5)*6.133
                dx,dz=.326+.126*sin(18*t)+.064*v,0
            elif edge==1:
                x=3.406
                z=(t-.5)*6.121
                width=.29+.221*cos(11*t)+.045*v
                dx,dz=width,0
            else:
                x=t*3.507
                z=(-1 if edge==2 else 1)*2.965
                dx,dz=0,.216+.083*sin(23*t)+.013*v
            row=[]
            for u,h,c in [(-1,-.076,0),(-1,.034,1),(-.812,.098,2),(-.304,.137,2),
                          (.354,.114,2),(.883,.096,2),(1,.024,1),(.936,-.076,0)]:
                xx=x+u*dx
                if edge==0:
                    xx=max(-.004,dx*(u+1)*.69-.004)
                if edge==1 and u>0:
                    xx=x+.267*u
                off=roof_y(min(3.556,abs(xx)))
                row.append((pt(xx,off+h+angle*.26+.029*v,z+u*dz),ice[c]))
            rows.append(row)
        grid(f,rows,True,True)
    for j in range(11):
        z=-2.917+j*.552+rng.uniform(-.071,.064)
        h=rng.uniform(.194,.64)
        f.shaft(pt(3.558,3.482-h,z),pt(3.558,3.598,z+.021),.003,.073,['68cadd','f2fbff'],5)
    piece('Roof',f)


def chimney():
    f=Form()
    box(f,0,.828,0,.634,1.654,.635,brick)
    for h,w,d,c in [(1.559,.747,.737,oak),(1.663,.795,.782,brick),(1.99,.806,.773,brick)]:
        box(f,0,h,0,w,.134,d,c)
    for s in [-1,1]:
        for t in [-1,1]:
            box(f,s*.267,1.808,t*.267,.168,.356,.185,brick)
        ray_star(f,0,1.211,s*.321,.137,.179,brass)
    for j in range(6):
        a=tau*j/6
        oval(f,pt(.239*cos(a),2.045,.236*sin(a)),.243,.117+rng.random()*.063,.237,ice,8,4)
    oval(f,pt(0,2.098,0),.382,.143,.38,ice,9,4)
    piece('Chimney',f,False)


frame()
door()
gable()
side_window()
pane()
roof()
chimney()

bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'lodge.glb'),export_format='GLB',
    export_yup=True,export_vertex_color='ACTIVE',export_materials='EXPORT',
    export_normals=True,export_texcoords=False,export_animations=False,
    export_cameras=False,export_lights=False)

scene=bpy.context.scene
work=bpy.data.objects.new('쌍봉우편국 · 능선의 집',None)
bpy.context.collection.objects.link(work)
work['reference']='lodge-study.png'
work['localRidge']=6.0
work['heightDatum']=0
used=set()
def place(name,x=0,y=0,z=0,yaw=0):
    o=objects[name]
    if name in used:
        o=o.copy()
        bpy.context.collection.objects.link(o)
    used.add(name)
    o.location=pt(x,y,z)
    o.rotation_euler.z=yaw
    o.parent=work

place('Frame')
place('Door',0,0,2.471)
place('Pane',0,0,-2.47,pi)
place('Chimney',-1.82,4.45,-.72)
for s in [1,-1]:
    yaw=0 if s==1 else pi
    place('Roof',0,0,0,yaw)
    place('Wings',0,0,s*2.47,yaw)
    place('Side',s*2.97,0,0,pi*.5*s)
    for dx in [-1.875,1.875]:
        place('Pane',dx,0,s*2.47,yaw)

for name,c,at,d in [('옆창',pt(14,3.79,.001),pt(0,3.267,0),8.96),
                    ('방울',pt(0,4.56,9),pt(0,4.425,2.5),3.974),
                    ('배달부의 문',pt(0,4.03,16),pt(0,3.3,0),9.26),
                    ('쌍봉 우편국',pt(7.9,5.93,15),pt(0,3.34,0),10.63)]:
    cam=bpy.data.objects.new(name,bpy.data.cameras.new(name))
    bpy.context.collection.objects.link(cam)
    cam.location=c
    cam.rotation_euler=(at-c).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'
    cam.data.ortho_scale=d
    scene.camera=cam
scene.render.resolution_x=1536
scene.render.resolution_y=1144
scene.render.resolution_percentage=100
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        s=area.spaces.active
        s.region_3d.view_distance=9.76
        s.region_3d.view_location=pt(0,3.36,0)
        s.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
        s.shading.color_type='VERTEX'
        s.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(atelier/'lodge.blend'))
print('Lodge',sum(len(me.loop_triangles) for me in bpy.data.meshes),'triangles in library')
