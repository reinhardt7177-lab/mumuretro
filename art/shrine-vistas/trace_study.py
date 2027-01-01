"""Field study only. Open this design in Blender or inject the GLB in the review browser.
Local y = 0 is the existing cut stone's top, aligned to the shadow on the hill.
"""
from pathlib import Path
from math import sin,cos,tau,pi
import sys
import bpy
from mathutils import Vector

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
import build as b
from build import shaft,part,rod,join,mix,save

# Colours are authored in sRGB. One diffuse brush, separate editable relief groups.
b.theme="Meridian"
b.collection=bpy.data.collections.new("The traveller's shadow")
b.scene.collection.children.link(b.collection)
b.OUT=HERE/"studies"
b.OUT.mkdir(exist_ok=True)
b.reset()
coal="17213e"
blue="243661"
jade="1b5963"
plum="4b477b"
top="735a8f"
bronze="8f5532"
gold="d99d4e"
gleam="ffde8e"
salt="fff4cf"
sky="63e4e5"
red="db4933"
rust="952c2d"

def corners(x,z,t):
    return [(-x+t,-z),(x-t,-z),(x,-z+t),(x,z-t),(x-t,z),(-x+t,z),(-x,z-t),(-x,-z+t)]

def frame(rows,col):
    join([(x,y,z) for w,d,f,y in rows for x,z in corners(w,d,f)],8,col)

def rim(w,d,f,r,y,col):
    a=corners(w,d,f)
    h=corners(w-r,d-r,max(.018,f-r*.55))
    join([(x,y,z) for pts in [a,h] for x,z in pts],8,col,0,False)

def plate(points,col,h=.011,depth=.004):
    join([(x,level,z) for level in [h-depth,h] for x,z in points],len(points),col)

def line(A,B,r,c,h=.007):
    rod((A[0],h,A[1]),(B[0],h,B[1]),r,c,0,6)

def sew(path,r,c,h=.008):
    for a,t in zip(path,path[1:]):line(a,t,r,c,h)

def badge(x,z,a,f,c,h=.018):
    plate([(x-a,z),(x,z-f),(x+a,z),(x,z+f)],c,h)

def rose(x,z,a,c,g,h=.016):
    pts=[]
    for i in range(16):
        t=tau*i/16
        r=a*(1 if i%4==0 else .53 if i%2==0 else .215)
        pts.append((x+cos(t)*r,z+sin(t)*r))
    plate(pts,c,h);badge(x,z,.27*a,.27*a,g,h+.003)

def circle(x,z,r,w,y,c,n=60,begin=0,end=tau,d=1):
    p=[(x+(r-j*w)*cos(begin+(end-begin)*i/n),y,z+(r-j*w)*sin(begin+(end-begin)*i/n)*d)
       for j in [0,1] for i in range(n+1)]
    m=n+1
    part(p,[(i,i+m,i+m+1,i+1) for i in range(n)],c)

def dot(x,z,r,c,y=.016,n=12):
    shaft(x,z,[(y-.008,r),(y,r*.86)],c,n)

# The foot is deep enough to meet the slope at the high and low edges.
frame([(.81,1.06,.1,-.892),(.885,1.12,.14,-.48),(.87,1.09,.13,-.335)],coal)
frame([(.88,1.108,.135,-.38),(.89,1.126,.133,-.366),(.89,1.126,.133,-.343),(.85,1.08,.13,-.328)],bronze)
frame([(.856,1.095,.128,-.335),(.849,1.083,.124,-.316),(.86,1.097,.128,-.147)],blue)
for w,u,n in [(.86,1.096,3),(1.097,.86,4)]:
    for side in [-1,1]:
        for i in range(n):
            x=(i-(n-1)*.5)*(w*2-.34)/n
            for f,c in [(.14,bronze),(.094,gleam),(.054,jade)]:
                shape=[(x-f*.75,-.238),(x,-.238-f*.425),(x+f*.75,-.238),(x,-.238+f*.425)]
                v=side*(u+.006+(.14-f)*.07)
                part([(a,y,v) if n==3 else (v,y,a) for a,y in shape],[(0,1,2,3)],c)
frame([(.867,1.096,.13,-.19),(.88,1.113,.131,-.168),(.882,1.117,.133,-.155)],gold)
frame([(.875,1.116,.135,-.158),(.907,1.149,.16,-.122),(.907,1.149,.16,-.064)],plum)
frame([(.906,1.146,.157,-.067),(.92,1.154,.166,-.051),(.92,1.154,.166,-.037),(.897,1.137,.15,-.022)],gold)
frame([(.895,1.134,.148,-.023),(.887,1.127,.144,-.009),(.869,1.108,.139,-.002)],coal)
save("Night_slate")

rim(.869,1.108,.139,.03,.0007,gleam)
rim(.839,1.078,.122,.083,.0003,jade)
rim(.78,1.019,.099,.018,.002,bronze)
rim(.768,1.007,.094,.012,.003,gold)
for s in [-1,1]:
    for t in [-1,1]:
        x=s*.768;z=t*.995
        badge(x,z,.105,.113,bronze,.008)
        badge(x,z,.083,.092,gleam,.012)
        badge(x,z,.065,.07,blue,.016)
        dot(x,z,.04,sky,.023)
        for x2,z2 in [(s*.61,t*1.037),(s*.809,t*.84)]:
            dot(x2,z2,.018,gold,.009,8)
    for j in range(-3,4):
        x=j*.148
        badge(x,s*1.041,.038 if j else .065,.018 if j else .03,gleam if not j else gold,.008)
    for j in range(-5,6):
        badge(.812*s,j*.134,.016,.033,gleam if abs(j)%2==0 else bronze,.008)
    rose(.627*s,0,.09,gold,sky)
    rose(.595*s,.825,.048,gleam,salt)
    rose(.623*s,-.63,.038,gleam,salt)
    for t in [-1,1]:
        sew([(s*.71,t*.63),(s*.71,t*.797),(s*.569,t*.945),(s*.318,t*.945)],.0075,gold)
        sew([(s*.666,t*.74),(s*.663,t*.77),(s*.538,t*.897),(s*.42,t*.897)],.005,top)
save("Lapis_fillet")

# A celestial chart recedes behind the pale inlay.
for n in range(12):
    lo=n*tau/12
    pts=[(0,0)]+[(.698*cos(lo+i*tau/120),.944*sin(lo+i*tau/120)) for i in range(11)]
    plate(pts,"182950" if n%2 else "1d305a",.0015)
circle(0,0,.683,.009,.003,top,d=1.35)
circle(0,-.045,.526,.012,.0035,"5778a1")
circle(0,-.045,.5,.005,.0035,"947681")
for n in range(40):
    t=n*tau/40
    f=.543 if n%5 else .583
    line((.519*cos(t),-.045+.519*sin(t)),(f*cos(t),-.045+f*sin(t)),.005 if n%5 else .009,gold)
for s in [-1,1]:
    rose(s*.403,-.607,.07,gleam,salt)
    rose(s*.406,.579,.047,gleam,salt)
    for x,z in [(.32,-.683),(.456,-.51),(.522,.321),(.49,.452),(.34,.65),(.373,-.463)]:
        dot(s*x,z,.012,gleam,.01,8)
rose(0,.864,.076,gleam,salt)
save("Star_chart")

# Matching beret, curly ends, brass button, field boots, wide cuffs and
# streaming neckerchief. Group the inlays separately for the light response.
for s in [-1,1]:
    def mirrored(points,col=gleam,h=.015):
        plate([(x*s,z) for x,z in points],col,h)
    mirrored([(.014,.176),(.16,.188),(.19,.431),(.163,.465),(.181,.593),
        (.26,.7),(.245,.733),(.094,.729),(.059,.687),(.075,.653),(.046,.474),(.02,.406)],gold)
    mirrored([(.025,.248),(.142,.25),(.167,.391),(.14,.456),(.063,.458)],salt,.018)
    mirrored([(.049,.43),(.193,.407),(.209,.476),(.187,.493),(.198,.613),(.268,.672),(.264,.722),
         (.081,.715),(.078,.67),(.086,.62),(.05,.492),(.033,.481)],gleam,.020)
    mirrored([(.044,.473),(.205,.448),(.208,.473),(.048,.499)],bronze,.022)
    mirrored([(.08,.625),(.21,.607),(.22,.632),(.084,.645)],bronze,.023)
    mirrored([(.084,.715),(.264,.72),(.259,.741),(.08,.731)],"a86e3e",.023)
    mirrored([(.118,-.195),(.204,-.168),(.269,-.097),(.279,-.052),(.461,.096),(.424,.158),(.373,.195),
        (.203,.065),(.184,.027),(.114,.0)],gleam)
    mirrored([(.148,-.161),(.203,-.143),(.259,-.085),(.265,-.037),(.37,.042),(.316,.113),(.215,.036),(.17,-.015)],salt,.019)
    mirrored([(.289,.093),(.36,-.003),(.421,.043),(.337,.145)],gold,.021)
    mirrored([(.302,.096),(.372,.013),(.389,.026),(.319,.117)],bronze,.023)
    mirrored([(.348,.163),(.426,.065),(.512,.138),(.497,.207),(.446,.225),(.404,.204),(.369,.195)],salt,.022)
plate([(-.14,-.209),(-.2,-.14),(-.157,.063),(-.219,.196),(-.14,.245),(0,.2),(.14,.245),(.219,.196),(.157,.063),(.2,-.14),(.14,-.209)],gold,.022)
plate([(-.116,-.193),(-.181,-.132),(-.142,.061),(-.19,.183),(-.123,.211),(0,.176),(.123,.211),(.19,.183),(.142,.061),(.181,-.132),(.116,-.193)],salt,.025)
plate([(-.168,.033),(-.088,.061),(.137,.04),(.175,.018),(.184,.093),(.05,.119),(-.102,.123),(-.18,.104)],bronze,.029)
dot(0,.086,.067,gold,.034)
dot(0,.086,.048,coal,.037)
rose(0,.086,.043,gleam,sky,.04)
for i in range(2):dot(0,-.012-.064*i,.012,bronze,.032,8)
for s in [-1,1]:
    sew([(.135*s,-.147),(.06*s,-.087),(.028*s,-.126)],.011,gold,.033)
    line((.111*s,.123),(.154*s,.204),.008,gold,.03)

for i in range(7):
    a=pi*(.05+.9*i/6)
    dot(.18*cos(a),-.408+.138*sin(a),.05,gleam,.022,10)
plate([(-.186,-.489),(.152,-.477),(.188,-.428),(.154,-.394),(.145,-.31),(.078,-.25),(.072,-.159),
       (-.065,-.159),(-.077,-.242),(-.16,-.287),(-.198,-.346)],salt,.025)
plate([(-.236,-.519),(-.29,-.573),(-.251,-.653),(-.128,-.708),(.022,-.724),(.148,-.675),(.218,-.601),
       (.203,-.53),(.29,-.478),(.22,-.449),(.031,-.463),(-.177,-.44)],gold,.029)
plate([(-.233,-.534),(-.266,-.573),(-.234,-.633),(-.119,-.683),(.022,-.708),(.14,-.66),(.196,-.589),
       (.183,-.535),(.052,-.507)],salt,.031)
plate([(-.219,-.505),(-.07,-.494),(.198,-.53),(.239,-.498),(.028,-.479),(-.188,-.465)],bronze,.034)
dot(.032,-.568,.065,gold,.035)
rose(.032,-.568,.058,blue,sky,.038)
dot(-.034,-.722,.03,gleam,.035)
save("Post_rider")

plate([(-.139,-.249),(.115,-.253),(.148,-.205),(.067,-.135),(-.064,-.149),(-.171,-.203)],rust,.035)
plate([(-.124,-.254),(.137,-.255),(.103,-.205),(.046,-.16),(-.06,-.169),(-.139,-.196)],red,.038)
plate([(-.106,-.232),(-.256,-.257),(-.332,-.324),(-.453,-.359),(-.581,-.315),(-.526,-.272),
       (-.604,-.21),(-.451,-.244),(-.366,-.191),(-.26,-.167),(-.128,-.181)],red,.036)
sew([(-.135,-.208),(-.262,-.191),(-.377,-.218),(-.448,-.264),(-.538,-.249)],.008,gleam,.04)
plate([(-.117,-.201),(-.254,-.155),(-.333,-.09),(-.323,-.166),(-.417,-.128),(-.359,-.234),(-.222,-.241)],rust,.04)
dot(-.143,-.21,.045,gleam,.045)
save("Mail_scarf")

for ob in b.collection.objects:
    ob["purpose"]="Review only - light and shadow at the pass"
    ob.data.calc_loop_triangles()
    print("STUDY",ob.name,len(ob.data.vertices),len(ob.data.loop_triangles))
b.export("traveller")
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.clip_start=.003
        view=area.spaces.active.region_3d
        view.view_distance=3.92
        view.view_location=(0,0,-.08)
        view.view_rotation=Vector((1.1,-2,4)).to_track_quat('Z','Y')
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(b.OUT/'traveller.blend'),compress=True)
