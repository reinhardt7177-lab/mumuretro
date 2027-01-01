"""Blender 5.2 • Frostmane, in metres. X lateral, Y height, Z forward in the game.
Run with blender -b --factory-startup --python-exit-code 1 -P art/frost-mane/build.py
The cut lines at the wrists, hocks and poll are animation pivots, not colour seams.
"""
import bpy, bmesh, gzip
from math import sin,cos,pi,tau
from mathutils import Vector as V
from pathlib import Path
out=Path(__file__).resolve().parent
web=out.parents[1]/'assets/models/frost-mane'
web.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
mat=bpy.data.materials.new('Frost enamel')
mat.use_nodes=True
tree=mat.node_tree
c=tree.nodes.new('ShaderNodeVertexColor');c.layer_name='Tint';c.location=(-420,400)
bs=tree.nodes.get('Principled BSDF')
tree.links.new(c.outputs[0],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.67
ice='95dafa';pearl='fffaf2';snow='e6faff';blue='6484d1';slate='35467e';dusk='212950';ink='12152d'
gold='f5b951';sun='ffe59b';brass='b56727';red='c44027';sea='087080';spruce='123958'
hide='693325';nut='a0592f';dark='351c27';cream='ffe3c7';aqua='2ffcf4'
def rgb(col):
    if not isinstance(col,str):return V(col)
    return V(tuple((int(col[i:i+2],16)/255)**2.2 for i in (0,2,4)))
def cv(p):return V((p[0],-p[2],p[1]))
def begin(name,xyz=(0,0,0),parent=None):
    global verts,faces,colors,ob,pivot
    verts=[];faces=[];colors=[];pivot=V(xyz)
    ob=bpy.data.objects.new(name,bpy.data.meshes.new(name))
    scene.collection.objects.link(ob)
    if parent:ob.parent=parent
    ob.location=cv(pivot)-(parent.matrix_world.translation if parent else V((0,0,0)))
    return ob
def finish():
    m=ob.data;m.from_pydata(verts,[],faces);m.update()
    bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(m);bm.free()
    assert len(m.vertices)==len(colors)
    attr=m.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
    attr.data.foreach_set('color',[x for c in colors for x in (*c,1)])
    for poly in m.polygons:poly.use_smooth=True
    m.materials.append(mat);m.update();bpy.context.view_layer.update()
def pt(p,c):
    verts.append(cv(V(p)-pivot));colors.append(rgb(c));return len(verts)-1
def rings(rows,n,cap=True):
    prev=None
    for center,a,b,col in rows:
        ring=[]
        for i in range(n):
            t=i*tau/n;dv=V(a)*cos(t)+V(b)*sin(t)
            fade=.93+.15*dv.y/max(.001,dv.length)+.045*cos(t*3+.5)
            ring.append(pt(V(center)+dv,rgb(col)*fade))
        if prev:
            for i in range(n):faces.append((prev[i-1],prev[i],ring[i],ring[i-1]))
        elif cap:faces.append(tuple(reversed(ring)))
        prev=ring
    if cap:faces.append(tuple(prev))
def upright(rows,n=16):
    rings([((x,y,z),(w,0,0),(0,0,d),c) for x,y,z,w,d,c in rows],n)
def ell(p,r,c,n=12):
    x,y,z=p;w,h,d=r
    upright([(x,y+h*sin(t),z,w*cos(t),d*cos(t),c) for t in [-1.53,-1.09,-.64,-.28,.21,.66,1.1,1.53]],n)
def beam(path,r,c,n=7,flat=1,axis=(1,0,0)):
    ps=list(map(V,path));rows=[];guide=V(axis)
    for i,p in enumerate(ps):
        f=(ps[min(i+1,len(ps)-1)]-ps[max(0,i-1)]).normalized()
        if abs(f.dot(guide))>.99:guide=f.orthogonal().normalized()
        b=f.cross(guide).normalized();guide=b.cross(f).normalized()
        w=r[i] if type(r)==list else r
        rows.append((p,guide*w,b*w*flat,c[i] if type(c)==list else c))
    rings(rows,n)
def hoop(p,w,h,r,col,side=True):
    x,y,z=p
    beam([(x if side else x+w*cos(t),y+h*sin(t),z+w*cos(t) if side else z) for t in [i*pi/10 for i in range(21)]],r,col,6)
def jewel(p,w,h,side=False):
    x,y,z=p
    for radius,col in [(1,gold),(.69,sea),(.50,aqua)]:
        d=(1-radius)*.052
        xx=x+(1 if x>0 else -1)*d if side else x;zz=z if side else z+d
        upright([(xx,y+t*h*radius,zz,(.016 if side else k*w*radius),(.016 if not side else k*w*radius),col) for t,k in [(-1,.05),(0,1),(1,.05)]],6)
def lock(path,w,light=snow,tip=ice,flat=.72,axis=(1,0,0)):
    # Cubic tapered blade with a second tinted ridge following the bend.
    a,b,c,d=map(V,path)
    curve=[a*(1-t)**3+3*t*(1-t)**2*b+3*t*t*(1-t)*c+d*t**3 for t in (0,.14,.29,.45,.59,.72,.83,.93,1)]
    rad=[w*f for f in (.52,.92,1,.94,.81,.59,.4,.22,.027)]
    beam(curve,rad,[rgb(light).lerp(rgb(tip),i/8) for i in range(9)],9,flat,axis)
body=begin('Barrel')
# back, croup, withers, breast
rings([((0,y,z),(w,0,0),(0,h,0),c) for z,y,w,h,c in [
(-.84,1.21,.055,.09,slate),(-.78,1.24,.226,.22,slate),(-.64,1.23,.339,.337,blue),
(-.49,1.22,.379,.355,blue),(-.33,1.20,.352,.33,blue),(-.15,1.18,.333,.305,blue),
(.06,1.16,.369,.341,blue),(.28,1.17,.389,.36,blue),(.48,1.22,.355,.376,blue),
(.61,1.23,.31,.313,blue),(.73,1.25,.223,.239,blue),(.80,1.29,.07,.118,slate)]],24)
# underpad drapes, contrast piping, compass embroidery
for s in [-1,1]:
    border=[(-.552,1.32),(-.50,1.48),(.282,1.49),(.355,1.32),(.36,1.01),(.13,.92),(-.112,.784),(-.37,.966),(-.55,1.02)]
    def flap(scale,extra,color):
        a=[]
        for z,y in border:
            y=1.24+(y-1.24)*scale;z=-.09+(z+.09)*scale
            a.append((s*(.385+extra+.05*max(0,(-z-.21)/.34)-.064*max(0,(y-1.35)/.16)**2),y,z))
        mid=pt((s*(.395+extra),1.21,-.1),color);ids=[pt(u,color) for u in a]
        for j in range(len(a)):faces.append((mid,ids[j-1],ids[j]))
        beam(a+[a[0]],.012,gold,6)
    flap(1,0,red);flap(.864,.009,sea)
    # Seam that secures the blanket under the roll.
    beam([(s*.255,1.46,-.445),(s*.365,1.398,-.454),(s*.392,1.314,-.472)],.023,hide)
    for j in range(4):
        ell((s*.414,1.282-.056*j,-.46),(.006,.009,.011),sun,6)
    for z,y,rad in [(-.15,1.022,.102),(-.384,1.115,.048),(.185,1.112,.046)]:
        p=pt((s*.43,y,z),sun);vs=[]
        for i in range(8):
            a=i*pi/4;r=rad*(.32 if i%2 else 1)
            vs.append(pt((s*.407,y+r*sin(a),z+r*cos(a)),gold if i%2 else sun))
        for i in range(8):faces.append((p,vs[i-1],vs[i]))
    # leather skirts and buckle
    upright([(s*x,y,z,w,d,c) for x,y,z,w,d,c in [
        (.381,1.18,-.07,.014,.08,dark),(.384,1.2,-.07,.022,.168,hide),(.373,1.27,-.065,.032,.224,nut),(.35,1.39,-.04,.044,.245,hide),(.274,1.53,-.04,.042,.216,hide)]],14)
    beam([(s*.375,1.408,.12),(s*.45,1.31,.106),(s*.497,1.286,.079),(s*.516,1.246,.076)],.032,hide,8,1.3)
    hoop((s*.516,1.146,.079),.112,.13,.018,gold)
    beam([(s*.41,1.025,.079),(s*.603,1.025,.079)],.034,gold,8,2.76,(0,1,0))
    beam([(s*.348,1.468,.235),(s*.394,1.41,.415),(s*.353,1.33,.58),(s*.26,1.25,.74),(0,1.19,.818)],.046,hide,8,.78)
    hoop((s*.398,1.39,.455),.058,.054,.012,gold)
    for j in range(3):ell((s*.398,1.401,.402-.037*j),(.012,.011,.012),sun,6)
jewel((0,1.185,.817),.086,.119)
# saddle with pommel, cantle and stitched leather rim
rings([((0,y,z),(w,0,0),(0,h,0),c) for z,y,w,h,c in [
(-.455,1.695,.19,.021,nut),(-.425,1.638,.293,.069,hide),(-.36,1.566,.324,.096,dark),(-.25,1.514,.316,.097,hide),(-.12,1.489,.297,.093,nut),(.047,1.493,.287,.106,hide),(.177,1.542,.269,.135,dark),(.214,1.614,.188,.109,nut),(.251,1.67,.097,.055,hide)]],18)
for s in [-1,1]:
    beam([(s*.18,1.70,-.451),(s*.29,1.638,-.414),(s*.327,1.552,-.33),(s*.306,1.504,-.125),(s*.29,1.535,.05),(s*.255,1.601,.17),(s*.19,1.674,.213)],.021,nut)
    ell((s*.256,1.568,.17),(.034,.038,.038),gold,8)
# bedroll and tie-downs
beam([(-.355,1.57,-.58),(-.314,1.57,-.58),(.314,1.57,-.58),(.355,1.57,-.58)],[.06,.102,.102,.06],spruce,14,1,(0,1,0))
for s in [-1,1]:
    for x,col in [(.238,hide),(.254,gold),(.327,sea)]:hoop((x*s,1.57,-.58),.094,.097,.013,col)
    hoop((s*.356,1.57,-.58),.044,.044,.008,gold)
    for x0 in [.225,.251]:beam([(s*x0,1.45,-.427),(s*x0,1.48,-.543),(s*x0,1.526,-.658)],.023,hide)
finish()
neck=begin('Crest',(0,1.38,.445),body)
upright([(0,y,z+max(0,y-1.45)*.143,w,d,c) for y,z,w,d,c in [
(1.167,.467,.29,.24,slate),(1.346,.471,.34,.316,blue),(1.495,.469,.316,.331,blue),
(1.646,.484,.266,.302,blue),(1.822,.514,.226,.254,blue),(1.986,.576,.208,.234,blue),
(2.11,.633,.184,.201,blue),(2.22,.677,.134,.121,slate)]],20)
finish()
ruff=begin('Ruff',(0,1.873,.577),neck)
for s in (-1,1):
    # frosted mane falls over both sides of the neckline
    for i in range(5):
        y=1.677+i*.128;z=.49+i*.058;x=s*(.192+.008*(4-i));d=.164+(.13 if i==2 else .045)
        lock([(x*.58,y+.064,z+.11),(x*1.59,y+.125,z-.12),(x*1.21,y-d,z-.244),(x*1.31,y-.083,z-.314-.025*i)],.093+.009*(i%3),pearl if i%2 else snow,ice,.85)
    lock([(s*.14,2.105,.682),(s*.316,1.962,.553),(s*.31,1.725,.284),(s*.36,1.591,.429)],.107,pearl,ice)
for i in range(3):
    lock([(0,2.03+i*.09,.674),(0,2.34+i*.045,.539),(.025,2.10+i*.035,.328),(.023,2.217+i*.061,.205)],.141,snow,'bbd6ff')
for s in [-1,1]:
    lock([(s*.082,2.236,.631),(s*.106,2.45,.39),(s*.24,2.174,.286),(s*.139,2.338,.152)],.083,pearl,'a6d2fe')
    lock([(s*.18,2.05,.418),(s*.26,1.876,.294),(s*.21,1.69,.343),(s*.315,1.688,.207)],.079,pearl,'bfddff')
finish()
head=begin('Poll',(0,2.048,.662),neck)
rings([((0,y,z),(w,0,0),(0,h,d),c) for z,y,w,h,d,c in [
(.485,2.073,.071,.116,0,slate),(.554,2.079,.19,.212,0,blue),(.682,2.066,.244,.262,0,blue),(.802,2.048,.243,.259,.022,blue),
(.89,2.027,.216,.222,.047,blue),(.954,1.984,.177,.185,.073,blue),(1.022,1.91,.143,.145,.094,'95a7dc'),
(1.075,1.867,.146,.127,.094,cream),(1.14,1.839,.151,.111,.089,'ffc9ab'),(1.184,1.814,.121,.09,.076,'f4b99c'),(1.208,1.81,.064,.046,.039,'d18a7f')]],22)
# blaze
beam([(0,2.279,.878),(0,2.153,.989),(0,2.064,1.051),(0,1.978,1.116)],[.072,.066,.032,.056],pearl,10,.25)
for s in (-1,1):
    # ears with rose-coloured inner shells
    beam([(s*.116,2.252,.792),(s*.125,2.36,.789),(s*.127,2.47,.746),(s*.132,2.543,.681),(s*.148,2.578,.631)],[.065,.054,.039,.021,.004],slate,11)
    for y in [2.304,2.337]:
        beam([(s*.124,y,.79),(s*.124,y+.021,.79)],[.068,.067],gold,12)
    # cheek, upper lid, iris, reflected sky
    ell((s*.17,1.991,.76),(.097,.163,.18),blue)
    ell((s*.109,1.891,1.189),(.032,.044,.024),'8d5056',9)
    ell((s*.119,1.895,1.201),(.021,.031,.013),dark,8)
    beam([(s*.143,1.824,1.074),(s*.115,1.775,1.127),(s*.075,1.749,1.152),(0,1.737,1.149)],.007,dark,6)
    # Headstall, noseband and bit ring
    beam([(s*.082,2.25,.74),(s*.218,2.196,.749),(s*.269,2.051,.742),(s*.257,1.948,.731),(s*.139,1.853,.732)],.024,hide)
    beam([(s*.26,2.085,.75),(s*.251,2.007,.85),(s*.189,1.919,.957),(s*.162,1.861,1.029)],.023,nut)
    beam([(s*.159,1.824,1.03),(s*.149,1.916,1.063),(s*.096,1.981,1.105),(0,2.01,1.119)],.022,hide)
    for x,y,z,r in [(.262,2.102,.762,.038),(.177,1.868,1.027,.049)]:hoop((s*x,y,z),r,r,.013,gold)
    lock([(s*.02,2.28,.722),(s*.236,2.396,.862),(s*.211,2.205,.937),(s*.306,2.102,.791)],.088,pearl,snow)
    lock([(s*.16,2.187,.721),(s*.28,2.251,.625),(s*.258,2.117,.425),(s*.331,2.244,.317)],.084)
    beam([(s*.194,2.225,.764),(s*.17,2.204,.926),(0,2.19,1.003)],.023,hide)
jewel((0,2.19,1.005),.105,.139)
finish()
eyes=begin('Eyes',(0,2.075,.937),head)
for s in (-1,1):
    for x,y,z,w,h,d,c in [(.191,2.075,.925,.055,.069,.091,ink),(.201,2.067,.93,.052,.057,.082,cream),(.214,2.074,.95,.047,.057,.063,'ad5725'),(.224,2.079,.959,.042,.048,.054,ink),(.251,2.10,.985,.018,.019,.019,pearl),(.252,2.047,.948,.009,.009,.009,gold)]:
        ell((s*x,y,z),(w,h,d),c,10)
    beam([(s*.23,2.129,.811),(s*.242,2.115,.882),(s*.233,2.128,.944),(s*.201,2.113,.996)],[.003,.015,.014,.002],ink,7)
finish()
for s in (-1,1):
    ear=begin('EarL' if s>0 else 'EarR',(s*.148,2.212,.624),head)
    upright([(s*x,y,z,w,d,c) for x,y,z,w,d,c in [(.148,2.212,.624,.071,.079,slate),(.165,2.336,.581,.093,.062,blue),(.188,2.451,.557,.058,.039,slate),(.227,2.577,.531,.005,.008,ink)]],12)
    beam([(s*.155,2.304,.654),(s*.182,2.365,.642),(s*.211,2.513,.571)],[.027,.063,.003],'bd7379',8,.26)
    finish()
head.location.y-=.099
tail=begin('Plume',(0,1.406,-.722),body)
lock([(0,1.4,-.71),(-.025,1.51,-1.28),(.061,.634,-1.106),(.115,.41,-1.296)],.154,snow,'98dafa',1.06)
for i in range(-3,4):
    x=i*.041;d=abs(i)
    lock([(x*.29,1.399,-.693),(x*1.27,1.737+.04*d,-1.136),(x*1.45,.997,-.978-d*.075),(x*1.35,.691+d*.064,-1.256-d*.028)],.129-d*.009,pearl if i%2 else snow,'accbf5',1.08)
    lock([(x,1.214+d*.016,-1.063-d*.038),(x*1.42,.712,-1.17),(x,.478,-1.546),(x*.66,.352+.077*d,-1.237-.065*d)],.115-d*.008,'c2e5ff','71bce5',1.16)
for s in [-1,1]:
    lock([(s*.05,1.48,-.838),(s*.21,1.43,-1.28),(s*.04,.95,-1.15),(-s*.106,.885,-1.328)],.091,pearl,'a3d4f2')
    lock([(s*.06,1.15,-1.016),(s*.22,.89,-1.234),(s*.13,.662,-1.306),(s*.274,.723,-1.493)],.076,snow,'87d0ff')
finish()
# Armature made of articulated meshes with rest pivots at shoulder, carpus, hock and fetlock.
for s,side in [(-1,'R'),(1,'L')]:
    for front,key in [(True,'Fore'),(False,'Hind')]:
        x=s*.218; tag=key+side; z=.465 if front else -.496
        kneeZ=.428 if front else -.715
        leg=begin(tag,(x,1.174,z),body)
        rows=[(1.395,z,.12,.139,blue),(1.263,z,.167,.213,blue),(1.094,z,.169,.188,blue),(.974,z-.008,.142,.138,blue),(.861,.452,.104,.10,'516bbb'),(.724,.449,.073,.077,slate),(.603,kneeZ,.075,.077,slate),(.542,kneeZ,.085,.083,slate),(.49,kneeZ,.049,.056,dusk)] if front else [
        (1.47,-.53,.103,.138,blue),(1.33,-.54,.163,.234,blue),(1.207,-.53,.184,.261,blue),(1.052,-.52,.176,.251,blue),(.948,-.496,.154,.202,blue),(.859,-.524,.124,.148,blue),(.69,-.642,.085,.109,slate),(.591,-.72,.074,.084,slate),(.547,kneeZ,.071,.084,slate),(.49,kneeZ,.052,.066,dusk)]
        upright([(x,y,zz,w,d,c) for y,zz,w,d,c in rows],14);finish()
        lower=begin(tag+'Shin',(x,.55,kneeZ),leg)
        ankle=.451 if front else -.646
        upright([(x,y,zz,w,d,c) for y,zz,w,d,c in [
            (.621,kneeZ,.041,.045,slate),(.567,kneeZ,.078,.078,slate),(.482,kneeZ,.067,.064,dusk),
            (.406,.5*(kneeZ+ankle),.055,.062,slate),(.367,.5*(kneeZ+ankle),.059,.064,'7485ab'),(.319,ankle,.071,.079,snow),(.19,ankle,.074,.09,ice)]],12)
        finish()
        hoof=begin(tag+'Hoof',(x,.24,ankle),lower)
        upright([(x,y,ankle+t,w,d,c) for y,t,w,d,c in [(.365,-.013,.043,.051,snow),(.256,0,.092,.095,pearl),(.191,.021,.096,.106,snow),(.126,.042,.076,.089,ice)]],12)
        for i in range(7):
            a=i*tau/7;l=.093*sin(a);k=.108*cos(a)
            lock([(x+l*.4,.337,ankle+k*.38),(x+l*.88,.237,ankle+k+.013),(x+l,.186,ankle+k+.031),(x+l*1.19,.117+.03*(i%2),ankle+k*1.29+.05)],.053,pearl,'bcd9fc')
        upright([(x,y,ankle+t,w,d,c) for y,t,w,d,c in [(0,.058,.109,.136,ink),(.012,.058,.114,.136,gold),(.025,.058,.112,.136,gold),(.036,.056,.11,.135,dusk),(.129,.035,.092,.106,slate),(.156,.031,.081,.079,dusk)]],14)
        finish()
# Check the local axes and required parts before writing editable + runtime assets.
assert len(scene.objects)==20
assert all(len(o.data.color_attributes['Tint'].data)==len(o.data.vertices) for o in scene.objects)
assert all(min((o.matrix_world @ v.co).z for v in o.data.vertices)>-.001 for o in scene.objects)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Frostmane.blend'))
bpy.ops.export_scene.gltf(filepath=str(web/'frostmane.glb'),export_format='GLB',export_animations=False,export_yup=True,export_cameras=False,export_lights=False,export_vertex_color='MATERIAL')
(web/'frostmane.glb.gz').write_bytes(gzip.compress((web/'frostmane.glb').read_bytes(),compresslevel=9,mtime=0))
print('Frostmane',sum(len(f.vertices)-2 for ob in scene.objects for f in ob.data.polygons),'triangles')
