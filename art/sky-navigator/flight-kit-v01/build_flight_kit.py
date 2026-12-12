"""Build the wearable cape clasp and the deployed Windseed with fitted hand grips."""
from pathlib import Path
import bpy, math, sys
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.path.insert(0,str(ROOT/'art/starsail/v03'))
sys.dont_write_bytecode=True
from loft import empty, finish, part, save_objects, tube

bpy.ops.wm.read_factory_settings(use_empty=True)
kit=empty('Windseed')
clasp=empty('NavigatorClasp')
cloth=finish('Printed windseed canvas','ffffff',rough=.89,texture=HERE/'windseed-canopy.jpg')
brass=finish('Navigator satin brass','be955a',.66,.39)
wood=finish('Waxed cane ribs','635043',.07,.64)
rope=finish('Waxed linen tension cord','b8a887',0,.85)
navy=finish('Petrol enamel','39616a',.20,.50)
rust=finish('Oxide silk lining','a75a3c',.04,.66)
cream=finish('Flax thread','d5c299',0,.86)
tau=math.tau

def wing(s,t,sign):
    # chord narrows to a little capped tip; the aft hem scallops between battens.
    front=.65-.70*s**1.45
    aft=-.70+.50*s**1.8-.075*(math.sin(s*math.pi*5)**2)*(1-s)
    z=front+(aft-front)*t
    crown=.115*math.sin(math.pi*t)*(1-.58*s)
    fullness=.021*math.sin(s*math.pi*5)**2*math.sin(t*math.pi)
    return (sign*1.22*s,1.90-.235*s**1.4-.05*t+crown+fullness,z)

for sign in [-1,1]:
    verts=[];uv=[];faces=[]
    for j in range(13):
        t=j/12
        for i in range(31):
            s=i/30;verts.append(wing(s,t,sign));uv.append((.5+sign*s*.5,1-t))
            if j<12 and i<30:
                k=j*31+i;face=(k,k+1,k+32,k+31)
                faces.append(face if sign==1 else tuple(reversed(face)))
    part('Shaped wing gores',verts,faces,cloth,uv,True,kit)
    for t in [0,1]:
        tube('Leading cane' if t==0 else 'Trailing bound hem',[wing(i/50,t,sign) for i in range(51)],.016 if t==0 else .008,wood if t==0 else brass,7,kit)
    for s in [.20,.40,.60,.80,1.0]:
        tube('Underwing bent batten',[(x,y-.011,z) for x,y,z in [wing(s,i/20,sign) for i in range(21)]],.010 if s<1 else .016,wood,7,kit)
    # The two palm sockets measured on the existing fully deployed product pose.
    x=sign*.482
    point=(x,1.37,.158)
    tube('Wrapped hand grip',[(x-.062,1.37,.158),(x+.062,1.37,.158)],.020,rust,12,kit)
    for delta in [-.067,.067]:
        tube('Grip ferrule',[(x+delta-.009,1.37,.158),(x+delta+.009,1.37,.158)],.023,brass,10,kit)
    for s,t,edge in [(.58,.12,1),(.50,.84,-1)]:
        tube('Taut flying line',[(x+sign*edge*.058,1.385,.158),wing(s,t,sign)],.006,rope,6,kit)
    tip=wing(.96,.93,sign)
    tube('Tip streaming patch',[tip,(tip[0]+sign*.026,tip[1]-.042,tip[2]-.08),(tip[0]+sign*.063,tip[1]-.04,tip[2]-.13)],[.019,.013,.003],rust,6,kit)
tube('Keel spine',[wing(0,i/24,1) for i in range(25)],.017,wood,9,kit)
for t in [.14,.84]:
    x,y,z=wing(0,t,1)
    tube('Keel pin',[(x-.045,y-.006,z),(x+.045,y-.006,z)],.023,brass,10,kit)

# Raised eight-point compass brooch. The two lining tails follow the back of the cape.
def disk(r,z0,z1,mat):
    tube('Raised compass seat',[(0,0,z0),(0,0,z1)],r,mat,32,clasp)
disk(.050,0,-.008,brass);disk(.041,-.008,-.012,navy)
vertices=[(0,0,-.030)]
for i in range(16):
    a=i*tau/16;r=.060 if i%4==0 else .048 if i%2==0 else .018
    vertices.append((r*math.sin(a),r*math.cos(a),-.014))
part('Hammered compass rose',vertices,[(0,i+1,(i+1)%16+1) for i in range(16)],brass,parent=clasp)
for sign in [-1,1]:
    points=[(sign*.008,-.016,0),(sign*.037,-.031,-.002),(sign*.057,-.146,-.018),(sign*.038,-.129,-.019),(sign*.026,-.142,-.018)]
    part('Short split silk tab',points,[(0,1,2,3,4)],rust,parent=clasp)
    tube('Laid gold stitch',[points[1],points[2]],.0021,cream,6,clasp)

save_objects(HERE/'navigator-flight-kit-v01.blend',ROOT/'assets/characters/sky-navigator/flight-kit-v01.glb')
