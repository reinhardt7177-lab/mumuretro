"""Build editable field cookware and prepared dishes for the Mumu Planet landing camp."""
from collections import defaultdict
from math import cos, pi, sin
from pathlib import Path
import random

import bmesh
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = ROOT / 'assets/models/adventure/mumu-landing-kitchen.glb'
OUT.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene['Coordinates'] = 'Metres. Blender Z up, glTF Y up. Individual model origins follow the game anchors.'
TAU = 2*pi
rng = random.Random(81137)
surfaces = {}
for name,rough,metal in [('Field enamel',.69,.10),('Forged metal',.42,.46),('Food and fuel',.80,0)]:
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=rough
    shader.inputs['Metallic'].default_value=metal
    paint = mat.node_tree.nodes.new('ShaderNodeVertexColor')
    paint.layer_name='Pigment'
    mat.node_tree.links.new(paint.outputs['Color'],shader.inputs['Base Color'])
    surfaces[name]=mat

parts={}
def begin(name,display=(0,0,0)):
    global current
    collection=bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    mount=bpy.data.objects.new(name+' editable origin',None)
    collection.objects.link(mount)
    mount.location=display
    mount.empty_display_size=.03
    current={'name':name,'collection':collection,'mount':mount,'batches':defaultdict(list)}
    parts[name]=current

def linear(value):
    return value/12.92 if value<=.04045 else ((value+.055)/1.055)**2.4

def rgba(hexcode,gain=1):
    return tuple(linear(int(hexcode[k:k+2],16)/255)*gain for k in (0,2,4))+(1,)

def mesh(label,points,faces,pigments,finish='Food and fuel'):
    data=bpy.data.meshes.new(label)
    data.from_pydata(points,[],faces)
    data.update()
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(data)
    bm.free()
    data.materials.append(surfaces[finish])
    color=data.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='CORNER')
    for f in data.polygons:
        pigment=pigments[f.index] if isinstance(pigments,list) else pigments
        for i in f.loop_indices:color.data[i].color=pigment
    obj=bpy.data.objects.new(label,data)
    current['collection'].objects.link(obj)
    obj.parent=current['mount']
    current['batches'][finish].append(obj)
    return obj

def lathe(label,profile,colors,n=20,finish='Food and fuel',phase=0,uneven=0):
    # Rings run round Blender Z. A radius pair makes oval cross sections.
    pts=[];faces=[];paint=[]
    scallop=[1+rng.uniform(-uneven,uneven) for _ in range(n)]
    for x,y,z,rx,ry in profile:
        for i in range(n):
            a=TAU*i/n+phase
            pts.append((x+rx*cos(a)*scallop[i],y+ry*sin(a)*scallop[i],z))
    for level in range(len(profile)-1):
        for i in range(n):
            a=level*n+i;b=level*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
            paint.append(rgba(colors[min(level,len(colors)-1)],rng.uniform(.95,1.035)))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
    paint.extend([rgba(colors[0],.88),rgba(colors[-1])])
    return mesh(label,pts,faces,paint,finish)

def ring(label,center,profile,colors,n=24,finish='Food and fuel',scale=(1,1),uneven=0):
    x,y,z=center
    return lathe(label,[(x,y,z+h,r*scale[0],r*scale[1]) for h,r in profile],colors,n,finish,uneven=uneven)

def tube(label,path,radii,colors,sides=8,finish='Food and fuel'):
    points=[Vector(p)for p in path];vertices=[];faces=[];pigments=[]
    side=None
    for i,point in enumerate(points):
        tangent=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
        if side is None:
            side=tangent.cross(Vector((1,0,0)) if abs(tangent.x)<.85 else Vector((0,1,0))).normalized()
        side=(side-tangent*tangent.dot(side)).normalized()
        axis=tangent.cross(side).normalized()
        for j in range(sides):
            a=TAU*j/sides
            vertices.append(tuple(point+radii[i]*(side*cos(a)+axis*sin(a))))
    for level in range(len(path)-1):
        for i in range(sides):
            a=level*sides+i;b=level*sides+(i+1)%sides
            faces.append((a,b,b+sides,a+sides))
            pigments.append(rgba(colors[min(level,len(colors)-1)],.95+.05*(i%3)))
    faces.extend([tuple(reversed(range(sides))),tuple(range(len(vertices)-sides,len(vertices)))])
    pigments.extend([rgba(colors[0]),rgba(colors[-1])])
    return mesh(label,vertices,faces,pigments,finish)

def oval(label,c,rx,ry,rz,color,hi=None,angle=0,n=13):
    obj=ring(label,c,[(-rz,.14),(-rz*.66,.74),(0,1),(rz*.72,.70),(rz,.13)],
             [color,color,hi or color,hi or color],n,scale=(rx,ry),uneven=.043)
    if angle:
        cx,cy,_=c
        for v in obj.data.vertices:
            x,y=v.co.x-cx,v.co.y-cy
            v.co.x=cx+x*cos(angle)-y*sin(angle);v.co.y=cy+x*sin(angle)+y*cos(angle)
    return obj

def leaf(label,start,angle,length,width,rise,colors):
    x,y,z=start;dx,dy=cos(angle),sin(angle)
    def point(t,s,h):return (x+dx*length*t-dy*width*s,y+dy*length*t+dx*width*s,z+rise*t+h)
    p=[point(0,0,0),point(.46,1,.007),point(.83,.54,.003),point(1,0,0),
       point(.83,-.56,.006),point(.46,-1,.007),point(.49,0,.025),point(.49,0,-.01)]
    fs=[(i,(i+1)%6,6)for i in range(6)]+[(i,7,(i+1)%6)for i in range(6)]
    return mesh(label,p,fs,[rgba(colors[0 if i<3 else 1])for i in range(6)]+[rgba(colors[1],.73)]*6)

def kettle():
    begin('Range')
    # Rolled lip, compressed base and convex copper belly. The return profile
    # turns into the bowl so the rim retains its thickness from above.
    ring('Hammered copper cauldron',(0,0,0),[(.74,.17),(.77,.27),(.82,.37),(.91,.445),(1.015,.466),
        (1.125,.439),(1.203,.398),(1.22,.41),(1.231,.448),(1.262,.449),(1.282,.428),
        (1.28,.394),(1.253,.382),(1.19,.373),(.95,.31),(.84,.20)],
         ['382e31','513e3b','765449','9b6150','b66e4f','c1825d','75604d','3e5050',
          '778887','d4ac76','8b694e','4c4444','493c39','483935','392f31'],36,'Forged metal')
    for z,r,colour in [(.82,.377,'7b5e43'),(1.095,.455,'e1a764'),(1.115,.447,'436e67')]:
        ring('Copper and enamel turned beads',(0,0,z),[(0,r-.01),(.007,r+.004),(.015,r+.002),(.022,r-.008)],
             [colour,colour,colour],36,'Forged metal')
    for i in range(16):
        a=TAU*i/16
        z=.968+(i%2)*.018
        # Large hammer bites catch the sunlight below the golden belly band.
        a0=a-.093;a1=a+.093;rr=.468
        pts=[(rr*cos(a0),rr*sin(a0),z),(rr*cos(a),rr*sin(a),z+.042),
             (rr*cos(a1),rr*sin(a1),z),(rr*cos(a),rr*sin(a),z-.029),
             ((rr+.003)*cos(a),(rr+.003)*sin(a),z)]
        mesh('Hammered lozenge',pts,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],[
            rgba('99644e'),rgba('ac7051'),rgba('b77d5a'),rgba('95614d')],'Forged metal')
    for sign in [-1,1]:
        x=.432*sign
        path=[(x,0,1.152),(x+sign*.092,0,1.157),(x+sign*.087,0,1.235),(x+sign*.017,0,1.248),(x,0,1.20)]
        tube('Cast bail ear',path,[.029,.031,.025,.027,.023],['876146','cb9760','d8ac78','886649'],8,'Forged metal')
    path=[]
    for i in range(19):
        a=pi*i/18
        path.append((.492*cos(a),.065*sin(a),1.214+.47*sin(a)))
    tube('Black iron swinging bail',path,[.018]*len(path),['4e5252']*len(path),8,'Forged metal')
    for i in range(3):
        a=pi/2+TAU*i/3
        path=[(.67*cos(a),.67*sin(a),-.045),(.66*cos(a),.66*sin(a),.09),
              (.615*cos(a),.615*sin(a),.66),(.552*cos(a),.552*sin(a),1.32),
              (.349*cos(a),.349*sin(a),1.61),
              (.073*cos(a),.073*sin(a),2.00),(-.028*cos(a),-.028*sin(a),2.13+.055*(i%2))]
        tube('Tripod split ash pole',path,[.041,.05,.047,.043,.041,.042,.036],['413b38','70523d','836049','936c4c','946e4f','b99670'],8)
        for h,r,spread in [(1.86,.172,.032),(1.91,.135,.031),(1.96,.101,.03)]:
            c=(r*cos(a),r*sin(a),h)
            ring('Wound tripod cord',c,[(0,.047),(spread*.4,.054),(spread,.047)],
                 ['ab8c61','d0b98c'],8)
    tube('Forged S-hook',[(0,0,1.999),(.041,0,1.985),(.051,0,1.95),(.012,0,1.91),
         (-.009,.009,1.749),(-.041,.028,1.711),(-.023,.055,1.675),(.020,.056,1.685),(.037,.049,1.708)],
         [.018]*9,['464647','c49b67','555254','56585a','424348','545659','9d896a','8f816b'],7,'Forged metal')
    # A strapped ladle shelf stays inside the footprint of the original stones.
    tube('Handle of tasting cup',[(-.38,-.02,.86),(-.50,-.095,.896),(-.596,-.142,.925)],
         [.027,.035,.026],['58635e','af9060'],8,'Forged metal')
    ring('Tasting cup',(-.572,-.134,.81),[(.008,.058),(.018,.081),(.041,.096),(.11,.171),
         (.146,.19),(.16,.186),(.157,.169),(.09,.122),(.043,.062)],
         ['6c493b','b26a4c','a6634f','d9b984','ccc4a7','efe3b6','96afa0','87a594'],24,'Field enamel')

def hearth():
    begin('HearthStone',(2.0,0,0))
    # One irregular wedge repeated on the ground round the existing campfire.
    rs=[(.435,-.35),(.72,-.34),(.77,-.22),(.78,.16),(.73,.34),(.49,.36),(.445,.28),(.424,-.17)]
    centerR=.604
    ringxy=[(r*sin(a),r*cos(a)-centerR)for r,a in rs]
    pts=[]
    for r,z in [(1,-.08),(1,.054),(.93,.157),(.78,.192)]:
        for i,(x,y)in enumerate(ringxy):
            pts.append((x*r,y*r,z+.019*sin(i*3.4)))
    n=len(rs);faces=[];pal=[]
    for k in range(3):
        for i in range(n):
            faces.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
            pal.append(rgba(['6e6258','908071','b0a38e'][k],.9+.07*(i%3)))
    faces.extend([tuple(reversed(range(n))),tuple(range(3*n,4*n))]);pal.extend([rgba('514844'),rgba('b7a58c')])
    mesh('Split hearthstone',pts,faces,pal)
    tube('Rust seam',[(-.112,.062,.190),(-.054,.025,.201),(.032,.014,.201),(.067,-.037,.197)],
         [.005,.007,.005,.002],['978272','997e65','a3917d'],4)
    begin('Firebed',(2.55,0,0))
    ring('Ash and ember bed',(0,0,0),[(-.09,.41),(-.018,.515),(.086,.49),(.11,.35),(.120,.14)],
         ['564c47','675955','5b4b46','4d3934'],16,uneven=.08)
    for i in range(4):
        a=TAU*i/4+.23+i*.17
        axis=Vector((cos(a),sin(a),.07*(i%2)))
        center=Vector((.08*cos(a+1.4),.08*sin(a+1.4),.15+i*.023))
        points=[center+axis*t for t in [-.394,-.36,0,.342,.398]]
        tube('Split log with charcoal bark',points,[.076,.083,.089,.081,.074],['c18b58','533e39','3d3332','865f47'],9)
        for s in [-1,1]:
            end=center+axis*.398*s
            tube('Annual rings in end grain',[end,end+axis*.004*s],[.066,.060],['d4a267'],10)
            tube('Heartwood',[end+axis*.005*s,end+axis*.007*s],[.027,.022],['ae784c'],9)
    for i in range(17):
        a=TAU*i/17;r=.3+.15*sin(8*i)
        oval('Embers in sifted ash',(r*cos(a),r*sin(a),.112+.012*(i%3)),.044,.034,.024,
             ['aa5432','563b34','c46936'][i%3],['eb9041','8b5540','e8924d'][i%3],a,7)

def fire(name,warm,heights,display):
    begin(name,display)
    for i,h in enumerate(heights):
        a=TAU*i/len(heights)
        x,y=(.122 if warm else .088)*cos(a),(.122 if warm else .088)*sin(a)
        r=.108 if warm else .081
        lathe('Folded tongues of flame',[(x*.66,y*.66,.0,r*.55,r*.5),(x,y,h*.21,r,r*.83),
               (x+.023,y+.01,h*.50,r*.72,r*.71),(x-.028,y+.015,h*.76,r*.35,r*.29),
               (x+.025*cos(a),y+.054*sin(a),h,.003,.003)],
               ['cf5a2d','f39842','f8ae49','f9c574'] if warm else ['fcc355','ffd888','ffde88','fff2b0'],7)

def plate():
    begin('IngredientPlate',(3.38,0,0))
    ring('Speckled stoneware well',(0,0,0),[(-.045,.273),(.018,.327),(.040,.347),(.07,.392),(.12,.425),
         (.154,.426),(.176,.408),(.16,.377),(.132,.349),(.084,.288),(.066,.206)],
         ['584c43','796c56','9b7653','ab754e','698377','77a297','f2ce8a','bcae8d','ded2b0','e5d9b8'],28,'Field enamel')
    for j in range(20):
        a=TAU*j/20
        tube('Slip-painted rim dashes',[(r*cos(t),r*sin(t),z)for r,t,z in
             [(.409,a-.029,.174),(.398,a,.173),(.389,a+.029,.168)]],
             [.005,.005,.003],['486c66','597c71'],4,'Field enamel')

def cut(k,base,light,fat,angle=0,scale=1):
    coords=[(-.21,-.082),(-.125,-.155),(.014,-.157),(.171,-.086),(.209,.006),(.114,.116),
            (.006,.159),(-.143,.12),(-.206,.048)]
    ca,sa=cos(angle),sin(angle)
    def xy(x,y):return ((x*ca-y*sa)*scale,(x*sa+y*ca)*scale)
    pts=[];n=len(coords)
    for gain,z,offset in [(.68,.003,0),(1,.047,0),(.99,.105,.007),(.84,.143,.01)]:
        for j,(x,y)in enumerate(coords):
            X,Y=xy(x*gain+offset,y*gain)
            pts.append((X,Y,(z+.004*sin(4*j))*scale))
    faces=[];pig=[]
    for j in range(3):
        for i in range(n):
            faces.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
            pig.append(rgba([base,light if i%4==0 else base,fat if i<3 else light][j]))
    faces.extend([tuple(reversed(range(n))),tuple(range(3*n,4*n))]);pig.extend([rgba(base),rgba(light)])
    mesh(k,pts,faces,pig)
    for j in range(2):
        path=[(*xy(x,y+j*.059),.148*scale) for x,y in [(-.12,-.055),(-.059,-.023),(.009,-.05),(.075,-.021),(.113,-.036)]]
        tube('Meat grain',path,[r*scale for r in [.002,.006,.009,.005,.002]],[fat]*4,4)

def garlic(x,y,z,s=.034):
    oval('Ivory grain',(x,y,z),s*.47,s,s*.36,'dfca9a','f5e2b3',x*8+y*5,8)

def mushroom(x,y,z,r):
    ring('Sliced mushroom',(x,y,z),[(0,r*.43),(.01,r*.48),(.02,r),(.033,r*.98),(.042,r*.80),(.046,r*.44)],
         ['b58d64','f1d6a3','91664a','aa8259','d9b786'],12,scale=(1,.74))

def ingredients():
    begin('meat_rabbit',(0,-2.2,0)); cut('Rabbit cut','ae7669','dba28e','eed6b1',.25,.89)
    begin('meat_deer',(.64,-2.2,0)); cut('Venison medallion','803f3c','ac5b4e','d4a58a',-.31)
    begin('meat_boar',(1.28,-2.2,0)); cut('Boar belly strip','713d39','a35d50','efd4b1',.37,1.05)
    begin('meat_chicken',(1.92,-2.2,0))
    oval('Plump chicken thigh',(-.046,-.017,.084),.15,.12,.081,'bf906c','e3bc91',.42)
    tube('Drumstick neck',[(.043,.014,.077),(.118,.056,.066),(.184,.092,.086)],
         [.071,.042,.026],['d5ac85','e7c698'],9)
    for s in [-1,1]:oval('Drumstick knuckle',(.188+s*.015,.091-s*.014,.087),.026,.025,.022,'e7d2a4','f3e1b7',0,9)
    begin('icebloom',(2.56,-2.2,0))
    for i in range(7):
        a=TAU*i/7
        leaf('Translucent ice corolla',(.01*cos(a),.01*sin(a),.035),a,.174,.047,.146+(.04 if i%2 else 0),['bddfec','77b9cc'])
    ring('Frost flower core',(0,0,.023),[(0,.04),(.093,.07),(.155,.039),(.194,.007)],
         ['a8d0d9','e4f5ec','c0e5e7'],7)
    begin('nightmoss',(3.2,-2.2,0))
    for i in range(11):
        a=TAU*i/11;r=.06+.077*(i%3)/2;x,y=r*cos(a),r*sin(a)
        oval('Velvet moss cushion',(x,y,.052),.073,.055,.045,'54876b','81b190',a,8)
        if i%2==0:
            tube('Nightmoss fruiting stalk',[(x,y,.061),(x+.01,y+.01,.11),(x+.016,y,.148)], [.011,.008,.006],['729c71','8cb885'],6)
            oval('Luminous seed head',(x+.016,y,.151),.022,.017,.019,'b9d196','d9e7a6',a,8)
    begin('starstone',(3.84,-2.2,0))
    crystal=[(-.056,-.015,0,.133,.115),(-.01,.016,.051,.162,.143),(.026,.012,.154,.117,.105),(.077,.024,.235,.016,.012)]
    lathe('Violet meteor shard',crystal,['705e85','ad99be','d9c4df'],7,phase=.28)
    for i in range(5):
        a=TAU*i/5
        tube('Pale mineral inclusions',[(.130*cos(a),.126*sin(a),.068),(.113*cos(a+.2),.107*sin(a+.2),.121),(.092*cos(a+.39),.090*sin(a+.39),.154)],
             [.004,.008,.003],['d9c9a7','eedeb9'],4)

def meals():
    for j,(key,base,surface) in enumerate([('stew_rabbit','a05d3f','bc7752'),('roast_deer','765239','a16d46'),
        ('porridge_chicken','c4b282','e6d8a8'),('braise_boar','815546','a46d49'),('soup_forest','73865b','99a36d'),
        ('legend','8582ad','b0accd')]):
        begin(key,(.88*j,-3.32,0))
        ring('Cooked contents',(0,0,-.02),[(0,.275),(.013,.334),(.029,.346),(.036,.256),(.036,.075)],
             [base,base,surface,surface],28,uneven=.013)
        if key in ('stew_rabbit','braise_boar'):
            for i in range(6):
                a=TAU*i/6+.23;r=.127+.058*(i%2)
                oval('Braised morsel',(r*cos(a),r*sin(a),.042),.083,.055,.035,
                     'a66b45' if key=='stew_rabbit' else '82503b','d49765' if key=='stew_rabbit' else 'bc8152',a,9)
            if key=='stew_rabbit':
                for x,y in [(-.01,-.1),(.16,.12),(-.2,.077)]:
                    oval('Stewed berry',(x,y,.037),.04,.036,.025,'b95e44','de8460',0,10)
            else:
                for x,y in [(0,-.12),(.12,.11),(-.18,.07)]:mushroom(x,y,.04,.062)
        elif key=='roast_deer':
            for i in range(3):
                x=-.141+i*.134;y=-.039+i*.034
                oval('Sliced venison',(x,y,.046),.076,.154,.043,'86573d','cc8c59',-.31)
                for k in [-1,0,1]:
                    tube('Dark sear marks',[(x-.039,y+.042*k,.080),(x+.001,y+.042*k+.014,.089),(x+.039,y+.042*k+.022,.078)],
                         [.004,.009,.003],['81543c','89573c'],5)
        elif key=='porridge_chicken':
            for i in range(40):
                a=i*2.4;r=.293*(i/40)**.5
                garlic(r*cos(a),r*sin(a),.02+.012*(i%3),.032+i%3*.006)
            for x,y in [(-.11,-.10),(.14,.05),(-.12,.12)]:mushroom(x,y,.04,.064)
        elif key=='soup_forest':
            for i in range(7):
                a=TAU*i/7;r=.162+i%2*.049
                mushroom(r*cos(a),r*sin(a),.025,.073)
        else:
            for i in range(7):
                a=TAU*i/7
                leaf('Frost petals on star rice',(0,0,.043),a,.211,.053,.1,['cfdae7','94b3ca'])
            for i in range(12):
                a=i*2.4;r=.17+i%3*.044
                garlic(r*cos(a),r*sin(a),.037,.032)
            oval('Polished star kernel',(0,0,.091),.061,.053,.041,'d4b0c9','eee0cb')
        if key!='legend':
            for i in range(3):
                a=TAU*i/3+.41
                leaf('Fresh torn garnish',(-.02,.035,.088),a,.102,.027,.028,['7ba46f','547b56'])

kettle();hearth();fire('FlameOuter',True,[.42,.34,.45,.38],(3.99,0,0))
fire('FlameInner',False,[.34,.29,.32],(4.39,0,0));plate();ingredients();meals()
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        v=area.spaces.active
        v.region_3d.view_location=(1.9,-1.1,.6)
        v.region_3d.view_distance=6
        v.region_3d.view_rotation=Vector((-.2,1,-.64)).to_track_quat('-Z','Y')
        v.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'landing-kitchen.blend'),compress=True)

# Join by finish only in the export copy. Every stone, coal, handle and morsel
# remains individually editable in the saved Blender file.
exports=[]
for name,part in parts.items():
    root=bpy.data.objects.new(name,None)
    scene.collection.objects.link(root);exports.append(root)
    for finish,objects in part['batches'].items():
        points=[];faces=[];tints=[]
        for obj in objects:
            m=obj.data;base=len(points)
            points.extend(tuple(v.co)for v in m.vertices)
            for f in m.polygons:
                faces.append(tuple(k+base for k in f.vertices))
                tints.append(tuple(m.color_attributes['Pigment'].data[f.loop_start].color))
        merged=bpy.data.meshes.new(name+' '+finish)
        merged.from_pydata(points,[],faces);merged.update();merged.materials.append(surfaces[finish])
        layer=merged.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='CORNER')
        for face,tint in zip(merged.polygons,tints):
            for idx in face.loop_indices:layer.data[idx].color=tint
        obj=bpy.data.objects.new(merged.name,merged)
        scene.collection.objects.link(obj);obj.parent=root;exports.append(obj)
bpy.ops.object.select_all(action='DESELECT')
for obj in exports:obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',use_selection=True,export_yup=True,
                          export_cameras=False,export_lights=False,export_vertex_color='NAME',
                          export_vertex_color_name='Pigment',export_all_vertex_colors=False)
