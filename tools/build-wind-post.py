"""Blender 5.2 · 모델 좌표는 X 오른쪽, -Y 앞쪽, Z 위. 바닥은 0.
blender -b --factory-startup -t 3 -P tools/build-wind-post.py
"""
import bpy, math, pathlib
from mathutils import Vector as V
from math import sin, cos, pi, tau

ROOT = pathlib.Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
import sys
sys.path.insert(0,str(ROOT/'art'/'wind-post'))
from pigment import Form, ORIGIN, UP, unit

def flower(kind,col):
    f=Form()
    tip=V((.072,.032,1))
    f.shaft(ORIGIN,tip,.018,.011,['295835','b6c347'],4,False)
    for i in range(4):
        a=2.4*i
        f.leaf(tip*(.12+i*.107),unit(a)*(.28-.022*i)+UP*(.25+.13*i),
               .069,unit(a+pi/2),'255d3e','9dbc4a',UP*.026)
    if kind=='Larkspur':
        for i in range(5):
            a=i*2.4
            center=tip*(.54+i*.105)+unit(a)*(.075-i*.011)
            f.bloom(center,.14-.012*i,5,'55367e' if i<4 else 'aa6596',col,'ffbd41',1,a)
    elif kind=='Oats':
        for i in range(7):
            a=i*2.4
            f.leaf(tip*(.67+.046*i),tip*(.81+.04*i)+unit(a)*.094,.034,
                   unit(a+pi/2),'d58535','ffe99a',unit(a)*.028)
    else:
        f.bloom(tip,.234 if kind=='Cosmos' else .216,9 if kind=='Cosmos' else 6,
                'f8ba67' if kind=='Cosmos' else 'ba3026',col,'bf5310',.69)
    f.finish(kind)

flower('Cosmos','fffee2')
flower('Poppy','ff9747')
flower('Larkspur','ceb5ff')
flower('Oats','fff3bd')

# 항해사의 작은 제비. 양쪽 날개는 별도 피벗을 공유한다.
blue='126079'
cream='fff5cc'
gold='ffb636'
brass='ac5522'
ink='12344a'
light='40c8be'
red='d54829'
wood='773f2f'

def bird():
    f=Form()
    f.shaft((0,.35,.01),(0,-.24,.05),.05,.115,[light,ink],7)
    f.shaft((0,-.22,.055),(0,-.38,.066),.121,.057,[ink,blue],7)
    f.shaft((0,-.372,.057),(0,-.493,.052),.056,.006,gold,5)
    for side in [-1,1]:
        f.part([(.02*side,.14,.015),(.19*side,.55,.085),(0,.32,.03),(.08*side,.28,.075)],
               [(0,1,3),(1,2,3),(0,3,2)],[ink,blue,cream,light])
        f.shaft((.104*side,-.268,.084),(.113*side,-.273,.087),.022,.022,cream,7)
    f.part([(-.104,-.23,.01),(0,-.32,-.038),(.104,-.23,.01),(0,.24,-.047),(0,-.14,-.092)],
           [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],[red,gold,red,cream,cream])
    f.finish('TernBody')
    for side in [-1,1]:
        w=Form()
        # Long leading edge and five separate overlapping flight feathers.
        w.part([(.02*side,-.19,.026),(.43*side,-.236,.152),(.83*side,.025,.204),
                (.997*side,.224,.183),(.41*side,.241,.115),(.035*side,.16,.024)],
               [(0,1,4,5),(1,2,3,4)],[cream,light,cream,gold,blue,blue])
        for k in range(5):
            span=.97-.108*k
            shoulder=V((side*.04,-.19+k*.08,.031))
            joint=V((side*.4,-.19+.10*k,.123))
            end=V((side*span,.22+.071*k,.18-.026*k))
            mid=joint.lerp(end,.69)+V((0,.052,.008))
            w.part([shoulder,shoulder+V((0,.125,0)),joint,joint+V((0,.17,0)),mid,end],
                   [(0,1,2),(1,3,2),(2,3,4),(2,4,5),(4,3,5)],
                   [blue,ink,light if k==0 else blue,blue if k<3 else ink,light if k%2 else cream,gold])
        w.part([(.13*side,-.1,.106),(.36*side,-.12,.172),(.45*side,.20,.175),(.275*side,.19,.15)],
               [(0,1,2,3)],[cream,cream,gold,cream])
        w.finish('TernRight' if side>0 else 'TernLeft')
bird()

# 별가루 병. 유리와 마개를 더해도 높이는 정확히 한 단위다.
# 게임은 문제의 분자에 따라 전체 키를 정한다.
f=Form()
for z,h,r,R,lo,hi in [
    (-.5,.06,.128,.145,brass,gold),(-.44,.07,.145,.132,gold,cream),
    (-.37,.45,.132,.134,'d66220','ffda4b'),(.08,.12,.134,.112,'ffda4b','fffbb9'),
    (.20,.07,.112,.071,cream,'94dfda'),(.27,.07,.071,.074,blue,light),
    (.34,.047,.091,.091,brass,gold),(.387,.113,.063,.069,wood,'ee9940')]:
    f.shaft(UP*z,UP*(z+h),r,R,[lo,hi],12,False)
f.shaft(-.5*UP,-.485*UP,.13,.13,brass,10)
f.shaft(.49*UP,.5*UP,.069,.069,'d47d36',10)
for j in range(4):
    aim=unit(j*pi/2)
    f.shaft(aim*.133-UP*.397,aim*.133+UP*.145,.008,.006,brass,5)
for side in (-1,1):
    y=side*.138
    f.part([(0,y,.126),(.057,y,-.066),(0,y,-.288),(-.057,y,-.066),
            (0,side*.157,-.07)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],[cream,gold,cream,gold,'ffffff'])
f.finish('DustFlask')

# Three enamel sockets hold the spare gears clear of the worktop.
f=Form()
for z,h,r,R,c in [(0,.031,.2,.205,brass),(.031,.044,.205,.174,gold),(.075,.072,.174,.147,blue),(.147,.032,.159,.152,gold)]:
    f.shaft(UP*z,UP*(z+h),r,R,c,12,False)
f.shaft(.172*UP,.186*UP,.15,.15,ink,12)
for sign in [-1,1]:
    f.shaft((.095*sign,0,.17),(.145*sign,.028,.264),.029,.012,[gold,cream],6)
f.shaft((0,-.153,.109),(0,-.19,.109),.043,.032,light,8)
f.finish('GearStand')

# The indicator has a dark brass hood, inlaid aqua wings and a finial.
f=Form()
for z,h,r,R,c in [(-.24,.07,.11,.165,blue),(-.18,.057,.18,.145,gold),(.128,.041,.182,.196,brass),
                  (.169,.033,.196,.179,gold),(.202,.112,.179,.037,blue),(.314,.076,.052,.006,gold)]:
    f.shaft(UP*z,UP*(z+h),r,R,c,10)
for side in [-1,1]:
    for i in range(3):
        f.leaf(V((.14*side,0,-.119+i*.074)),V(((.32+i*.072)*side,0,-.125+i*.149)),
               .049,UP,blue,gold if i!=1 else cream,V((0,-.038,0)))
    f.shaft((.131*side,0,-.16),(.169*side,0,.165),.021,.018,gold,6)
f.finish('SignalCrown')

# 높은 곳의 관측경. 단일 색상 버텍스 메시로 구리 띠와 법랑, 별자리를 함께 그린다.
f=Form()
for bottom,height,r,R,c in [
 (-.11,.17,.475,.45,'495f62'),(.06,.09,.455,.414,'e4c592'),(.15,.057,.386,.386,brass),
 (.207,.12,.34,.25,blue),(.327,.045,.25,.237,gold),(.372,.084,.197,.135,ink),(.456,.58,.133,.106,blue),
 (.58,.025,.141,.14,gold),(.928,.042,.131,.128,gold),(1.036,.086,.117,.183,ink),
 (1.122,.06,.21,.211,gold),(1.182,.09,.183,.165,blue),(1.272,.046,.169,.192,brass)]:
    f.shaft((0,0,bottom),(0,0,bottom+height),r,R,c,12)
for j in range(8):
    a=tau*j/8
    d,v=unit(a),unit(a+pi/2)
    f.part([d*.351+UP*.235,d*.264+UP*.32+v*.057,d*.264+UP*.32-v*.057],[(0,1,2)],gold)
    f.shaft(d*.128+UP*.642,d*.111+UP*.883,.009,.009,light,4)
for s in [-1,1]:
    f.shaft((s*.115,0,1.21),(s*.198,0,1.55),.05,.048,blue,8)
    f.shaft((s*.14,0,1.555),(s*.263,0,1.555),.086,.077,gold,10)
    f.shaft((s*.256,0,1.555),(s*.277,0,1.555),.05,.045,ink,10)
    f.shaft((s*.265,0,1.555),(s*.282,0,1.555),.025,.024,light,8)
axis=V((0,1,.135)).normalized()
centre=UP*1.55
for d,length,r,R,c in [
 (-.612,.125,.107,.105,ink),(-.49,.042,.115,.122,gold),(-.45,.159,.107,.127,brass),
 (-.29,.11,.148,.15,blue),(-.186,.03,.16,.16,gold),(-.157,.526,.143,.193,blue),
 (.311,.046,.205,.206,gold),(.366,.15,.195,.227,ink),(.51,.095,.248,.248,gold),
 (.605,.008,.221,.221,ink),(.613,.014,.179,.166,light),(-.62,.012,.082,.082,light)]:
    f.shaft(centre+d*axis,centre+(d+length)*axis,r,R,c,16)
for i in range(6):
    a=i*tau/6
    v=V((cos(a),-.135*sin(a),sin(a)))
    f.shaft(centre+axis*.078+v*.17,centre+axis*.078+v*.188,.029,.014,cream,6)
# A red sunburst and a tiny envelope with a wax seal.
f.shaft((0,-.144,.787),(0,-.166,.787),.176,.174,brass,8)
f.shaft((0,-.166,.787),(0,-.179,.787),.156,.156,red,8)
f.part([(-.122,-.185,.856),(.122,-.185,.856),(.122,-.185,.72),(-.122,-.185,.72),
        (0,-.194,.766)],[(0,1,4),(1,2,4),(2,3,4),(0,4,3)],[cream,cream,'f0c476','f0c476','fff9d6'])
for s in [-1,1]: f.shaft((s*.121,-.193,.855),(0,-.197,.767),.006,.005,brass,4)
f.finish('Spyglass')

# 바닷가의 낮은 식생. 숲 가장자리의 잎은 위를 향하고 물가에는 두 갈래 꽃대가 선다.
def thicket(winter=False):
    f=Form()
    for i in range(12):
        a=i*2.4
        rd=.32+.16*sin(i*3.46)
        size=.71-.42*rd+.08*cos(i*5)
        d,across=unit(a),unit(a+pi/2)
        bottom=d*(rd*.22)
        end=bottom+d*rd+UP*size
        f.shaft(bottom,end,.021,.009,wood if winter else '3b5c27',3,False)
        for j in range(3):
            root=bottom.lerp(end,.25+j*.28)
            side=1 if (i+j)%2==0 else -1
            tip=root+d*(.16+cos(i*4)*.04)+across*(side*(.21-j*.032))+UP*(.13+.045*j)
            base='143f42' if winter else ['235d40','24683b','467631'][i%3]
            blade=(['80bdba','e5faff','b7dbee'][j] if winter else ['539137','8bb643','cad752'][j])
            f.leaf(root,tip,.112,d*.52-across*(.86*side),base,blade,UP*.054)
        f.leaf(end-UP*.12,end+UP*.18-d*.027,.096,across,
               '27605b' if winter else '568632','e1f6ff' if winter else 'b1c73f',d*.047)
        if winter and i%2==0:
            for j in [0,1]:
                b=end+across*(j*.083-.041)+d*.085
                f.shaft(b-UP*.056,b,.022,.058,red,5,False)
                f.shaft(b,b+UP*.055,.058,.016,[red,'ff9054'],5)
    f.finish('Holly' if winter else 'Hazel')
thicket()
thicket(True)

f=Form()
for i in range(5):
    a=i*2.4
    d,side=unit(a),unit(a+pi/2)
    root=d*.135
    end=root+d*.146+UP*(.78+.12*cos(i*5.4))
    for j in range(3):
        tip=end+d*(.21-j*.079)+side*(.27*sin(j*1.6+i))+UP*(.066*j-.09)
        f.leaf(root,tip,.036,unit(a+j*2.54),'366436','d9d664',-d*.13+UP*.17)
    if i%2==0:
        f.shaft(root,end,.01,.009,'b0a644',4,False)
        f.shaft(end,end+UP*.178,.032,.029,['68352a','ba6630'],6)
        f.shaft(end+UP*.18,end+UP*.25,.006,.003,'ffe1a0',4,False)
f.finish('Reeds')

f=Form()
for i in range(6):
    a=i*2.4
    d,side=unit(a),unit(a+pi/2)
    tip_height=.146+.12*cos(12.6*i+1.2)
    def vein(t):
        return d*(t*(.45+.091*cos(a)))+UP*(tip_height*t+.198*sin(t*2.76))
    for j in range(5):
        t=j*.191
        mid=vein(t);end=vein(t+.19)
        f.shaft(mid,end,.009,.007,'527438',3,False)
        for s in [-1,1]:
            f.leaf(mid,end+side*s*(.118-.045*t),.036,d,'296b49','8dbd48',.021*UP)
    f.leaf(end,end+d*.13,.038,side,'5a8826','b9d454',UP*.02)
f.finish('Fern')

# 바닥 고정형 우편등. 갓, 처마, 눈 층을 분리해 겨울에는 눈만 보탠다.
f=Form()
for z,h,b,t,col in [
 (0,.058,.235,.232,ink),(.058,.055,.234,.191,gold),(.112,.16,.185,.122,blue),
 (.248,.027,.138,.138,gold),(.275,.817,.098,.075,ink),(1.082,.066,.116,.116,brass),
 (1.14,.077,.11,.21,blue),(1.215,.048,.22,.224,gold),
 (1.25,.36,.172,.215,['ff9a29','fff9ba']),(1.608,.046,.251,.245,brass),
 (1.651,.051,.284,.261,ink),(1.7,.14,.247,.093,blue),
 (1.833,.046,.095,.069,brass),(1.879,.058,.061,.018,gold)]:
    f.shaft(UP*z,UP*(z+h),b,t,col,8)
for j in range(4):
    d,ax=unit(j*pi/2+pi/4),unit(j*pi/2+3*pi/4)
    f.shaft(d*.167+UP*1.26,d*.213+UP*1.612,.022,.023,ink,5)
    f.shaft(d*.1+UP*.38,d*.088+UP*1.021,.009,.008,gold,4)
    f.shaft(d*.193+UP*1.668,d*.295+UP*1.754,.02,.013,gold,5)
    for k in [-1,1]:
        f.shaft(d*.175+UP*1.31,d*.2+ax*.076*k+UP*1.43,.009,.008,brass,4)
        f.shaft(d*.2+ax*.076*k+UP*1.43,d*.209+UP*1.569,.008,.009,brass,4)
f.finish('Beacon')
f=Form()
for j in range(10):
    d=unit(j*tau/10)
    r=.066+.027*cos(j*3.31)
    f.shaft(d*.21+UP*(1.677+.032*cos(j*4)),d*.17+UP*1.77,r,r*1.43,['8ac3de','f5ffff'],6)
f.shaft(UP*1.685,UP*1.873,.289,.082,['d8f5fc','ffffff'],10)
f.finish('SnowHood')

artist=ROOT/'art'/'wind-post'
artist.mkdir(parents=True,exist_ok=True)
import runpy
runpy.run_path(str(artist/'reliefs.py'))['reliefs'](Form)
runpy.run_path(str(artist/'wreath.py'))['wreath']()
out=ROOT/'assets'/'v2'/'wind-post.glb'
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
    export_vertex_color='ACTIVE', export_materials='EXPORT', export_normals=True, export_texcoords=False,
    export_animations=False,export_cameras=False,export_lights=False)
# Exploded presentation in Blender. The exported meshes all use their real pivots.
for i,o in enumerate(bpy.context.scene.objects):
    if o.name.startswith('Relief'):o.location=((i-17)*3.8,-5,0)
    elif o.name=='WreathArc':o.location=(7.2,0,0)
    elif o.name.startswith('Tern'):o.location=(1.7,0,2.3)
    elif o.name=='Spyglass':o.location=(3.9,0,0)
    elif o.name in ('Beacon','SnowHood'):o.location=(5.2,0,0)
    elif o.name in ('DustFlask','SignalCrown','GearStand'):o.location=(6.1,0,{'DustFlask':.78,'SignalCrown':1.85,'GearStand':0}[o.name])
    elif o.name in ('Fern','Reeds','Hazel','Holly'):o.location=(1.57*('Fern','Reeds','Hazel','Holly').index(o.name),-2.3,0)
    else:o.location=(i*.87,0,0)
bpy.ops.wm.save_as_mainfile(filepath=str(artist/'wind-post.blend'))
