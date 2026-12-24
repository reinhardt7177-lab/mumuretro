"""우주 범선 v04. v03 GLB의 갑판 배치(충돌·손 닿는 자리)는 그대로 두고 윤곽과 장식을 새로 짓는다.
게임 좌표(x 오른쪽, y 위, z 뱃머리)로 적는다. 재질은 색·그늘·종류를 꼭짓점에 담아 한 벌로 그린다(src/v2/shipPaint.js).
blender --background --factory-startup --python tools/blender/build_starsail_v04.py
"""
import bpy, bmesh, math, os, json, struct
import numpy as np
from mathutils import Vector, Matrix
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'))
SRC=ROOT+'/assets/models/starsail-v03.glb'; OUT=ROOT+'/assets/models/starsail-v04.glb'; BLEND=ROOT+'/art/starsail/starsail-v04.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
V=lambda x,y,z:Vector((x,-z,y))
# 종류: 셰이더가 읽는 값. 0 무광, 1 나무, 2 갑판, 3 쇠붙이, 4 옻칠, 5 등불, 6 별돌
MATTE,WOOD,DECK,METAL,LACQUER,LAMP,STAR=range(7)
def srgb(h): return tuple(((h>>s)&255)/255 for s in (16,8,0))
PAINT={'walnut':(0x9a5128,WOOD),'honey':(0xcf8d47,WOOD),'pale':(0xe6b574,WOOD),'deck':(0xd29a5c,DECK),'gold':(0xe9a93a,METAL),'iron':(0x4b5a72,METAL),
 'navy':(0x173f6b,LACQUER),'teal':(0x1f7f8a,LACQUER),'jade':(0x3a9d8e,LACQUER),'rope':(0xcaa566,MATTE),'paper':(0xf7e6c0,MATTE),'red':(0xc8452c,MATTE),
 'lamp':(0xffd07a,LAMP),'star':(0x8ff0ff,STAR),'tar':(0x5a3a28,MATTE)}
OLD={'Aged brass':'gold','Amber lantern glass':'lamp','Deep marine enamel':'teal','Flax cloth and paper':'paper','Folded coastal survey':'paper','Forged iron':'iron',
 'Frosted cabin glazing':'lamp','Hemp rigging':'rope','Honey Fresnel lantern':'lamp','Midnight hull panels':'navy','Oxide red leather':'red','Pitch bed':'tar',
 'Satin chartroom bronze':'gold','Tar seams':'tar','Verdigris roof and canvas':'jade','Walnut hull':'walnut'}
mats={}
for k in PAINT:
    m=bpy.data.materials.new('P '+k);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*srgb(PAINT[k][0]),1);mats[k]=m

# --- v03에서 살릴 것 -------------------------------------------------
P=[(-14,4.8),(-12.5,6.25),(-8,6.6),(-3.5,6.35),(2.5,5.85),(7,5.4),(10.5,4.95),(13,2.8),(15,.15)]
def flat(z):
    if z<=P[0][0]:return P[0][1]
    for (a,u),(b,v) in zip(P,P[1:]):
        if z<=b:return u+(v-u)*(z-a)/(b-a)
    return P[-1][1]
def width(z): # 꺾인 뱃전을 둥글린다. 갑판에서 걷는 자리보다 안으로 들어오지는 않는다.
    return max(sum(flat(z+d*.35)*w for d,w in ((-3,1),(-2,3),(-1,5),(0,6),(1,5),(2,3),(3,1)))/24,flat(z)-.16) if -13.4<z<14.4 else flat(z)
loose=[]
for o in [o for o in bpy.data.objects if o.type=='MESH']:
    root=o
    while root.parent and root.name.split(' ')[0].split('.')[0] not in ('MailCase','MailLid','RecoveryDrum'):root=root.parent
    o['part']=next((k for k in ('MailCase','MailLid','RecoveryDrum') if o.name.startswith(k)),'')
origin={k:bpy.data.objects[k].matrix_world.translation.copy() for k in ('MailCase','MailLid','RecoveryDrum')}
gone=0;parts={'':[]}
for o in [o for o in bpy.data.objects if o.type=='MESH']:
    name=o.data.materials[0].name.split('.0')[0];mw=o.matrix_world.copy();me=o.data;me.transform(mw);o.parent=None;o.matrix_world=Matrix()
    if name in ('Oiled quarter sawn deck','Pitch bed') or 'sail' in name:bpy.data.objects.remove(o);continue
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0004)
    if not o['part']:
        seen=set()
        kill=[]
        for v in bm.verts:
            if v.index in seen:continue
            stack=[v];isl=[]
            seen.add(v.index)
            while stack:
                q=stack.pop();isl.append(q)
                for e in q.link_edges:
                    w=e.other_vert(q)
                    if w.index not in seen:seen.add(w.index);stack.append(w)
            xs=[q.co.x for q in isl];ys=[q.co.z for q in isl];zs=[-q.co.y for q in isl]
            mast=max(abs((min(xs)+max(xs))/2+3),abs((min(zs)+max(zs))/2-2.8))<.75 and max(xs)-min(xs)<1.4
            flagged='Verdigris' in name and min(ys)>2.8 and max(zs)>-4
            # 새 뱃전 띠에 반쯤 묻히는 옛 둥근 창과 남색 조각, 옛 이물 장식
            buried=max(ys)<.1 and min(zs)>-13.2 and (OLD.get(name)=='lamp' or 'Midnight' in name or 'rass' in name and max(zs)-min(zs)<1.1)
            prow=max(zs)>14.6 and max(ys)>.6 and max(xs)-min(xs)<3
            if max(ys)>4.9 or mast or flagged or buried or prow:kill+=isl
        gone+=len(kill);bmesh.ops.delete(bm,geom=kill,context='VERTS')
    if 'Verdigris' in name: # 지붕 천은 홑겹이라 뒤에서 뚫려 보인다.
        d=bmesh.ops.duplicate(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:])['geom'];bmesh.ops.reverse_faces(bm,faces=[f for f in d if isinstance(f,bmesh.types.BMFace)])
    bm.to_mesh(me);bm.free();me.materials.clear()
    key=OLD.get(name) or ('pale' if name[-1] in '34' else 'honey');me.materials.append(mats[key])
    n=len(me.polygons)
    if not n:bpy.data.objects.remove(o);continue
    if n>600 and name in ('Aged brass','Satin chartroom bronze','Forged iron','Honey Fresnel lantern','Hemp rigging','Walnut hull') or name=='Hemp rigging':
        d=o.modifiers.new('lighter','DECIMATE');d.ratio={'Aged brass':.42,'Hemp rigging':.34,'Satin chartroom bronze':.5,'Forged iron':.45,'Honey Fresnel lantern':.4,'Walnut hull':.75}[name]
        bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=d.name)
    parts.setdefault(o['part'],[]).append(o)
print('v03에서 뺀 꼭짓점',gone)
for o in parts['']: # 뱃전을 둥글리고, 뱃머리와 고물의 난간을 들어 올린다.
    for v in o.data.vertices:
        x,y,z=v.co.x,v.co.z,-v.co.y;w=flat(z)
        if abs(x)>w*.55:v.co.x=x*(1+(width(z)/w-1)*min(1,(abs(x)/w-.55)/.35))
        if abs(x)>w-.75 and .03<y<2.2 or (z>14.2 or z<-13.2) and .03<y<2.2:
            v.co.z=y+min(1,y/1.1)*(.95*max(0,(z-9.5)/5.5)**1.8+.6*max(0,(-10.5-z)/3.5)**1.6)

# --- 새로 짓는 도구 ---------------------------------------------------
def add(me,key,part='',smooth=38):
    o=bpy.data.objects.new('n',me);bpy.context.collection.objects.link(o)
    if not me.materials:me.materials.append(mats[key])
    for p in me.polygons:p.use_smooth=True
    me.set_sharp_from_angle(angle=math.radians(smooth));o['part']=part;parts.setdefault(part,[]).append(o);return o
def raw(vs,fs,key,part='',smooth=38,both=False):
    me=bpy.data.meshes.new('n');me.from_pydata([V(*v) for v in vs],[],fs);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();return add(me,key,part,smooth)
def box(key,x,y,z,w,h,d,bevel=.03,ry=0,rz=0,rx=0):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts)
    if bevel:bmesh.ops.bevel(bm,geom=bm.edges,offset=min(bevel,w*.3,h*.3,d*.3),segments=1,affect='EDGES')
    bmesh.ops.transform(bm,matrix=Matrix.Translation(V(x,y,z))@Matrix.Rotation(ry,4,'Z')@Matrix.Rotation(-rz,4,'Y')@Matrix.Rotation(rx,4,'X'),verts=bm.verts)
    me=bpy.data.meshes.new('n');bm.to_mesh(me);bm.free();return add(me,key)
def lathe(key,x,y,z,prof,n=14,axis=None,smooth=40): # prof: [(반지름,높이)], axis: 세우는 방향
    vs=[];fs=[];m=Matrix.Translation(V(x,y,z))@(V(*axis).to_track_quat('Z','Y').to_matrix().to_4x4() if axis else Matrix())
    for r,h in prof:
        for i in range(n):a=i*math.tau/n;vs.append(m@Vector((math.cos(a)*r,math.sin(a)*r,h)))
    for j in range(len(prof)-1):
        for i in range(n):k=(i+1)%n;fs.append((j*n+i,j*n+k,j*n+n+k,j*n+n+i))
    if prof[0][0]>.001:fs.append(tuple(range(n))[::-1])
    if prof[-1][0]>.001:fs.append(tuple(range((len(prof)-1)*n,len(prof)*n)))
    me=bpy.data.meshes.new('n');me.from_pydata(vs,[],fs);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0005);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();return add(me,key,'',smooth)
def tube(key,pts,r,n=6,part='',r1=None): # 휘는 관. r에서 r1로 가늘어진다.
    vs=[];fs=[];q=[V(*p) for p in pts];up=Vector((.13,.2,1))
    for i,p in enumerate(q):
        d=(q[min(i+1,len(q)-1)]-q[max(i-1,0)]).normalized();a=d.cross(up).normalized();b=d.cross(a);s=r+((r1 if r1 is not None else r)-r)*i/(len(q)-1)
        for k in range(n):t=k*math.tau/n;vs.append(p+(a*math.cos(t)+b*math.sin(t))*s)
    for i in range(len(q)-1):
        for k in range(n):l=(k+1)%n;fs.append((i*n+k,i*n+l,i*n+n+l,i*n+n+k))
    fs+=[tuple(range(n))[::-1],tuple(range(len(vs)-n,len(vs)))]
    me=bpy.data.meshes.new('n');me.from_pydata(vs,[],fs);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();return add(me,key,part,60)
def ball(key,x,y,z,r,sy=1,n=8): return lathe(key,x,y,z,[(r*math.sin(i*math.pi/5),-r*sy*math.cos(i*math.pi/5)) for i in range(6)],n,smooth=70)
def ring(key,x,y,z,r,t,axis,n=16):
    a=V(*axis).normalized();u=a.orthogonal().normalized();w=a.cross(u);c=V(x,y,z);pts=[c+(u*math.cos(i*math.tau/n)+w*math.sin(i*math.tau/n))*r for i in range(n)]
    vs=[];fs=[]
    for i,p in enumerate(pts):
        out=(p-c).normalized()
        for k in range(5):h=k*math.tau/5;vs.append(p+(out*math.cos(h)+a*math.sin(h))*t)
    for i in range(n):
        for k in range(5):j=(i+1)%n;l=(k+1)%5;fs.append((i*5+k,i*5+l,j*5+l,j*5+k))
    me=bpy.data.meshes.new('n');me.from_pydata(vs,[],fs);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();return add(me,key,'',60)
def plate(key,outline,thick,place,part='',bevel=.04): # outline: 2D 점들, place(u,v,d)->게임 좌표
    n=len(outline);vs=[place(u,v,d) for d in (-thick/2,thick/2) for u,v in outline];fs=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    me=bpy.data.meshes.new('n');me.from_pydata([V(*v) for v in vs],[],fs);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bevel:bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.is_manifold and e.calc_face_angle(0)>1],offset=bevel,segments=1,affect='EDGES')
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]);bm.to_mesh(me);bm.free();return add(me,key,part,30)
star=lambda r,k=.42,n=5,t=0:[(math.sin(t+i*math.pi/n)*(r if i%2==0 else r*k),math.cos(t+i*math.pi/n)*(r if i%2==0 else r*k)) for i in range(2*n)]

# 갑판: 그늘을 구울 만큼만 나눈 판
vs=[];fs=[];zs=[-14+i*29/44 for i in range(45)];N=18
for z in zs:
    for i in range(N+1):vs.append(((i/N*2-1)*max(.05,width(z)),0,z))
for j in range(44):
    for i in range(N):a=j*(N+1)+i;fs.append((a,a+N+1,a+N+2,a+1))
d=raw(vs,fs,'deck')
if d.data.polygons[0].normal.z<0:d.data.flip_normals()
# 뱃전 띠와 빛나는 둥근 창
for s in (-1,1):
    for z in (-10.6,-7.4,-4.2,3.6,6.4,9):
        w=width(z)*.965;a=(s,-.18,(width(z-.3)-width(z+.3))/.6)
        ring('gold',s*(w+.03),-.74,z,.34,.075,a);lathe('lamp',s*(w-.05),-.74,z,[(.3,0),(.3,.1),(.2,.15),(0,.17)],12,a,70)
        for k in (-1,1):plate('gold',star(.17,.4,4),.05,lambda u,v,d,z=z,w=w,k=k,s=s:(s*(width(z+k*.85)*.965+.05+d),-.74+v,z+k*.85+u),bevel=0)
    tube('gold',[(s*(width(z)+.05),.13+.95*max(0,(z-9.5)/5.5)**1.8*.12,z) for z in [-14+i*.725 for i in range(41)]],.085,6)
    # 앞머리의 금빛 소용돌이
    sc=[]
    for i in range(26):
        t=i/25;r=.62*(1-t)**.8+.05;ph=-.4+t*math.tau*1.35;zz=11.2+math.cos(ph)*r*1.15-(1-t)*.2;sc.append((s*(width(min(14.6,zz))*.95+.07),-.62+math.sin(ph)*r,zz))
    tube('gold',sc,.075,5,'',.035)
# 용골 지느러미와 별돌
fin=[(-13.2,-2.6),(-11.5,-4.4),(-8,-5.5),(-4,-5.7),(1,-5.1),(6,-4.3),(10.5,-3.3),(13.2,-1.9),(13,-1.2),(8,-2.4),(0,-3.1),(-8,-3.2)]
plate('navy',fin,.42,lambda u,v,d:(d,v,u),bevel=.1)
tube('gold',[(0,v-.05,u) for u,v in fin[:8]],.13,6)
for z,y,r in ((-9,-4.15,.5),(-5,-4.35,.62),(-1,-4.05,.52),(3,-3.65,.44),(6.6,-3.25,.36)):
    for s in (-1,1):
        lathe('star',s*.16,y,z,[(0,0),(r,.1),(r*.55,.3),(0,.42)],6,(s,0,0),10);ring('gold',s*.24,y,z,r*1.12,.06,(1,0,0),12)
# 이물: 굽은 뱃머리 기둥, 초승달과 별
stem=[(0,-3.3,12.2),(0,-2.2,13.9),(0,-.9,14.9),(0,.4,15.3),(0,1.5,15.35),(0,2.3,15.1)]
tube('walnut',stem,.34,8,'',.2);tube('gold',[(x,y,z+.3) for x,y,z in stem],.1,6)
tube('walnut',[(0,1.35,13.9),(0,2.0,15.2),(0,3.1,17.2),(0,4.25,19.2)],.2,8,'',.09);ball('gold',0,4.32,19.3,.17);tube('rope',[(0,4.0,18.8),(0,1.4,17.2),(0,-1.9,14.3)],.035,4)
for z,y in ((16.2,2.55),(17.9,3.5)):ring('gold',0,y,z,.17,.05,(0,.5,.87),10)
# 고물의 마구리와 난간
box('walnut',0,-.02,-14.08,9.6,.26,.36,.05)
for y in (.5,.95):tube('gold',[(-4.75,y,-13.95),(4.75,y,-13.95)],.05,5)
for x in (-3.4,-1.7,0,1.7,3.4):lathe('walnut',x,.05,-13.95,[(.11,0),(.09,.2),(.075,1.6)],8)
C=(3.75,15.75);moon=[]
for i in range(23):a=math.radians(-205+i*250/22);moon.append((C[1]+math.cos(a)*1.55,C[0]+math.sin(a)*1.55))
for i in range(23):a=math.radians(45-i*250/22);moon.append((C[1]+.42*math.cos(math.radians(100))+math.cos(a)*1.17-.02,C[0]+.36+math.sin(a)*1.2))
plate('gold',moon,.36,lambda u,v,d:(d,v,u),bevel=.07)
plate('lamp',star(.62,.45,5),.24,lambda u,v,d:(d,C[0]+.42+v,C[1]+.02+u),bevel=.05)
# 두 다리 돛대, 활대, 밧줄, 줄등
TOP=(0,16.4,1.5);legs=[]
for s in (-1,1):
    A=(s*5.62,.05,2.5);leg=[tuple(A[k]+(TOP[k]-A[k])*t+(s*.35*math.sin(t*math.pi) if k==0 else 0) for k in range(3)) for t in [i/9 for i in range(10)]];legs.append(leg)
    tube('walnut',leg,.24,9,'',.14)
    for t in (.02,.09,.2,.55,.8):
        i=min(8,int(t*9));f=t*9-i;q=[leg[i][k]+(leg[i+1][k]-leg[i][k])*f for k in range(3)];d=[leg[i+1][k]-leg[i][k] for k in range(3)];lathe('gold',*q,[(.27-.1*t,0),(.31-.1*t,.05),(.31-.1*t,.17),(.27-.1*t,.22)],10,d)
box('gold',5.62,.12,2.5,.75,.2,.75,.05);box('gold',-5.62,.12,2.5,.75,.2,.75,.05)
ball('gold',*TOP,.36);lathe('gold',0,16.7,1.5,[(.1,0),(.05,.9),(0,1.0)],8);plate('lamp',star(.42,.4,4),.14,lambda u,v,d:(u,18.05+v,1.5+d),bevel=.03)
def yard(y,half,r,z):
    pts=[(half*k/6,y+.35*(k/6)**2*half/6,z-.3*(k/6)**2) for k in range(-6,7)];tube('walnut',pts,r,8)
    for k in (-1,1):lathe('gold',*pts[6+6*k],[(r*1.3,-.15),(r*1.6,.1),(r*.8,.35),(0,.55)],8,(k,.1,0))
yard(11.7,6.5,.15,2.05);yard(15.0,3.7,.11,1.75);yard(12.35,4.7,.09,1.95)
def sag(a,b,d,n=9): return [tuple(a[k]+(b[k]-a[k])*i/n-(d*math.sin(math.pi*i/n) if k==1 else 0) for k in range(3)) for i in range(n+1)]
stays=[sag((0,16,1.6),(0,4.15,19.1),.6,13)]+[sag((0,15.8,1.4),(s*4.5,1.75,-13.6),.9,14) for s in (-1,1)]
for q in stays:
    tube('rope',q,.035,4)
    for i in range(1,len(q)-1):x,y,z=q[i];ball('lamp',x,y-.17,z,.12,1.25,6);lathe('gold',x,y-.08,z,[(.075,0),(.04,.08)],6)
for s in (-1,1):
    for a,b in (((s*6.4,12.05,1.7),(s*6.35,1.15,-1.6)),((s*5.75,6.0,2.9),(s*6.0,1.1,.4)),((0,16,1.5),(s*6.2,12.1,1.8)),((s*5.0,9.0,1.9),(s*6.1,1.1,-3.2))):tube('rope',sag(a,b,.25,4),.032,4)
# 고물의 큰 등 셋과 별 분사구
for x,y,r in ((0,3.0,.42),(-3.4,2.35,.32),(3.4,2.35,.32)):
    tube('gold',[(x,1.62,-13.95),(x,1.7,-14.3),(x,y-.7,-14.35),(x,y-r*1.5,-14.35)],.075,6);ball('lamp',x,y,-14.35,r,1.15,10);lathe('gold',x,y+r*.95,-14.35,[(r*.85,0),(r*.95,.06),(r*.35,.3),(.06,.42),(0,.7)],10);lathe('gold',x,y-r*1.35,-14.35,[(.05,0),(r*.7,.2),(r*.8,.27)],10)
    for k in range(4):a=k*math.pi/2+.4;tube('gold',[(x+math.cos(a)*r*.78*q,y+h*r,-14.35+math.sin(a)*r*.78*q) for h,q in ((-.9,.95),(-.3,1.38),(.4,1.36),(.95,1.0))],.028,4)
for s in (-2.3,2.3):
    lathe('gold',s,-1.1,-14.1,[(.45,0),(.5,.2),(.78,.75),(.82,1.0),(.98,1.45),(1.0,1.6),(.84,1.6),(.6,1.05),(.3,.9)],18,(0,0,-1),30);lathe('star',s,-1.1,-14.95,[(.6,0),(.35,.05),(0,.06)],14,(0,0,-1))
    for k in range(6):a=k*math.tau/6;tube('navy',[(s+math.cos(a)*r,-1.1+math.sin(a)*r,-14.1-h) for h,r in ((.1,.52),(.75,.83),(1.45,1.02))],.07,4)
# 엔진. 창 다섯은 게임이 켜므로 자리만 비워 둔다.
X,Z=0,-9.6
lathe('iron',X,0,Z,[(1.72,0),(1.72,.2),(1.6,.28),(1.6,.55),(1.42,.68)],24)
lathe('teal',X,.6,Z,[(1.33,0),(1.38,.9),(1.38,1.6),(1.3,2.15)],24);lathe('gold',X,2.68,Z,[(1.36,0),(1.44,.06),(1.44,.2),(1.32,.28)],24);lathe('gold',X,.62,Z,[(1.4,0),(1.46,.05),(1.46,.16),(1.4,.2)],24)
lathe('teal',X,2.9,Z,[(1.28,0),(1.16,.36),(.85,.68),(.5,.86),(.42,.9)],24,None,60);lathe('gold',X,3.72,Z,[(.5,0),(.56,.06),(.56,.16),(.42,.22)],16)
lathe('iron',X,3.9,Z,[(.33,0),(.3,.8),(.33,.95)],14);lathe('gold',X,4.72,Z,[(.34,0),(.5,.22),(.62,.5),(.58,.56),(.46,.5),(.3,.2)],14)
for k in range(8):a=k*math.tau/8+math.pi/8;box('gold',X+math.sin(a)*.6,5.32,Z+math.cos(a)*.6,.09,.34,.05,.02,a)
for k in range(12):
    a=k*math.tau/12+math.pi/12
    if math.cos(a)<.35:tube('gold',[(X+math.sin(a)*r,h,Z+math.cos(a)*r) for h,r in ((.8,1.41),(1.5,1.43),(2.2,1.43),(2.7,1.38))],.055,5)
for s in (-1,1):
    tube('gold',[(X+s*x,y,Z-.35) for x,y in ((1.0,3.2),(1.55,3.35),(1.9,3.0),(1.98,2.3),(1.98,1.0),(1.9,.05))],.15,8);lathe('iron',X+s*1.98,1.25,Z-.35,[(.2,0),(.24,.05),(.24,.2),(.2,.25)],10);lathe('gold',X+s*1.9,.02,Z-.35,[(.34,0),(.34,.08),(.2,.16)],10)
for k in range(-2,3):a=k*.44;ring('gold',X+math.sin(a)*1.37,2.1-abs(k)*.05,Z+math.cos(a)*1.37,.29,.055,(math.sin(a),0,math.cos(a)),16)
lathe('gold',X,3.32,Z+1.02,[(.3,0),(.3,.1),(.24,.14)],16,(0,.75,1));lathe('paper',X,3.38,Z+1.1,[(.23,0),(.23,.06)],16,(0,.75,1))
# 네 장치의 틀. 자리와 크기는 moor.js의 SLOTS, panel과 같아야 한다.
for id,x,z in (('fuel',-2.75,7.4),('gear',2.75,7.4),('rope',-2.8,-1.4),('seal',4.25,-8.5)):
    h,y=(1.75,2.06) if id=='gear' else (1.44,2.1)
    box('walnut',x,.42,z,2.44,.78,.56,.05);box('pale',x,.85,z,2.72,.1,.84,.04);box('walnut',x,.06,z,2.6,.12,.7,.03)
    for s in (-1,1):
        box('teal',x+s*.56,.43,z+.285,1.0,.5,.03,.015);ring('gold',x+s*.56,.43,z+.31,.13,.025,(0,0,1),12);box('gold',x+s*1.19,.43,z+.27,.1,.8,.08,.02);box('teal',x+s*.56,.43,z-.285,1.0,.5,.03,.015)
        lathe('walnut',x+s*1.31,.86,z-.3,[(.1,0),(.1,.15),(.065,.22),(.075,1.0),(.065,h+.45),(.1,h+.52),(.1,h+.62)],10);ball('gold',x+s*1.31,1.6+h,z-.3,.13)
        lathe('gold',x+s*1.31,1.0,z-.3,[(.11,0),(.13,.04),(.11,.09)],10)
    box('walnut',x,y,z-.37,2.56,h+.12,.08,.02);box('paper',x,y,z-.322,2.44,h,.02,0)
    for q in (-1,1):box('gold',x,y+q*(h/2+.05),z-.34,2.56,.07,.12,.02)
    box('navy',x,y,z-.42,2.3,h-.16,.03,.01);plate('gold',star(.42,.42,4),.04,lambda u,v,d,x=x,y=y,z=z:(x+u,y+v,z-.45+d),bevel=0);ring('gold',x,y,z-.445,.55,.028,(0,0,1),20)
    for q in (-1,1):box('gold',x+q*.86,y,z-.44,.05,h-.3,.02,0)
# 항해대, 점화 손잡이 받침, 소포 탁자, 유리병 선반
hx,hz=0,-5.8
box('walnut',hx,.42,hz,4.56,.8,.9,.05);box('pale',hx,.88,hz,4.86,.12,1.16,.05);box('walnut',hx,.06,hz,4.7,.12,1.02,.03)
for k in range(4):
    x=-1.65+k*1.1;box('teal',x,.44,hz+.46,.92,.5,.04,.02);plate('gold',star(.16,.42,4),.03,lambda u,v,d,x=x:(x+u,.44+v,hz+.49+d),bevel=0)
for x in (-2.18,-.725,.725,2.18):box('gold',x,1.2,hz,.13,.62,.62,.03);ball('lamp',x,1.6,hz,.1)
for s in (-1,1):box('gold',s*2.27,.42,hz+.42,.1,.8,.1,.02)
lx,lz=3.35,-5.5
lathe('iron',lx,0,lz,[(.46,0),(.46,.1),(.34,.18),(.3,.72),(.42,.8),(.42,.88)],8);lathe('gold',lx,.86,lz,[(.45,0),(.45,.08),(.2,.14)],16)
box('honey',.4,.86,0,2.14,.09,1.34,.03)
for x in (-.55,1.35):
    for z in (-.55,.55):lathe('walnut',x,.02,z,[(.09,0),(.06,.15),(.09,.4),(.07,.82)],8)
box('walnut',.4,.3,0,1.8,.07,.08,.02)
for y in (1.3,2.2):box('honey',5.24,y,-.2,.52,.07,2.62,.02);box('gold',4.97,y+.06,-.2,.03,.14,2.62,.01)

# 옆돛: 나비 날개처럼 펼치는 별빛 돛. 뼈대 다섯과 그 사이의 천.
SP=[(28,8.0),(6,8.3),(-17,7.6),(-39,6.4),(-60,4.9)];RT=(6.05,-.55,-3.2)
def spar(i,t):
    a,l=SP[i];a=math.radians(a);r=l*t;return (r*math.cos(a),r*.30+1.0*math.sin(t*math.pi*.5)-.75*t*t,r*math.sin(a)+(2.1-i*1.05)*(1-t)*.9)
cloth={'Sails':[],'WingR':[],'WingL':[]}
for name,s in (('WingR',1),('WingL',-1)):
    for i in range(5):tube('gold',[(s*x,y,z) for x,y,z in (spar(i,t/7*1.03) for t in range(8))],.115-.01*i,6,name,.035);tip=spar(i,1.05);o=ball('lamp',s*tip[0],tip[1],tip[2],.13);parts[''].remove(o);parts[name].append(o);o['part']=name
    for i in range(4):
        n,m=8,6;g=[]
        for a in range(n+1):
            for b in range(m+1):
                u=b/m;t=.04+a/n*(.95-.17*math.sin(math.pi*u));p,q=spar(i,t),spar(i+1,t);sg=-.42*math.sin(math.pi*u)*t
                g.append(((s*(p[0]+(q[0]-p[0])*u),p[1]+(q[1]-p[1])*u+sg,p[2]+(q[2]-p[2])*u),((i+u)/4*.5,t*.5),math.sin(math.pi*u)*t))
        cloth[name].append((n,m,g))
def sheet(x0,x1,y0,y1,z0,belly,arch,uv,n=12,m=16):
    g=[]
    for a in range(n+1):
        for b in range(m+1):
            v=a/n;u=b/m*2-1;half=x1+(x0-x1)*v;y=y1+(y0-y1)*v+arch*(1-u*u)*(1-v)**2+.35*u*u*half/6*v
            g.append(((u*half,y,z0-.3*u*u*v+belly*math.sin(math.pi*min(1,v*.86+.1))*(1-.55*u*u)),(uv[0]+(u+1)/2*uv[2],uv[1]+v*uv[3]),math.sin(math.pi*v)*(1-u*u*.6)+.35*(1-v)*(1-abs(u))))
    cloth['Sails'].append((n,m,g))
sheet(6.2,5.75,11.55,5.95,2.05,2.3,1.15,(0,.5,1,.5));sheet(3.5,4.55,14.85,12.5,1.75,1.0,.3,(.52,.02,.46,.2),6,10)
g=[]
for a in range(11): # 돛대 끝의 긴 깃발
    for b in range(3):t=a/10;g.append(((.05,17.35+(b-1)*.34*(1-t)-.25*t,1.45-3.6*t),(.55+.4*t,.27+b*.09),t*1.6))
cloth['Sails'].append((10,2,g))

# --- 그늘 굽기 ---------------------------------------------------------
def join(list_,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in list_:o.select_set(True)
    bpy.context.view_layer.objects.active=list_[0];bpy.ops.object.join();o=list_[0];o.name=name
    o.modifiers.new('t','TRIANGULATE');bpy.ops.object.modifier_apply(modifier='t');return o
done={}
for k,v in parts.items():
    if v:done[k or 'Ship']=join(v,k or 'Ship')
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.device='CPU'
sc.world=bpy.data.worlds.new('w');sc.world.light_settings.distance=2.4
hidden=[]
for k,o in done.items():
    for q in done.values():q.hide_render=q is not o and (k!='Ship')
    if k=='Ship':
        for q in done.values():q.hide_render=q is not o
    at=o.data.color_attributes.new('ao','BYTE_COLOR','CORNER');o.data.color_attributes.active_color=at;o.data.attributes.render_color_index=0
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    sc.render.bake.target='VERTEX_COLORS';bpy.ops.object.bake(type='AO')
bpy.ops.wm.save_as_mainfile(filepath=BLEND,compress=True)

# --- 묶어서 쓰기: 자리 int16(1/1024m), 방향 int8, 색 u8x4(색+그늘), 종류 u8 ---------
blob=bytearray();views=[];acc=[];meshes=[];nodes=[]
def view(a,target,stride=None):
    while len(blob)%4:blob.append(0)
    views.append({'buffer':0,'byteOffset':len(blob),'byteLength':a.nbytes,'target':target,**({'byteStride':stride} if stride else {})});blob.extend(a.tobytes());return len(views)-1
def accessor(v,n,ct,ty,norm=False,**k):acc.append({'bufferView':v,'componentType':ct,'count':n,'type':ty,**({'normalized':True} if norm else {}),**k});return len(acc)-1
def emit(name,pos,nor,extra,idx,shift=(0,0,0)):
    pos=pos-np.array(shift);q=np.round(pos*1024).astype(np.int16);nn=np.round(nor*127).astype(np.int8)
    key=np.concatenate([q.astype(np.int32),nn.astype(np.int32)]+[e.astype(np.int32).reshape(len(q),-1) for _,e,_,_ in extra],1)
    _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1);order=np.argsort(first);rank=np.empty_like(order);rank[order]=np.arange(len(order));first=first[order];idx=rank[inv[idx]]
    pad=lambda a:np.concatenate([a,np.zeros((len(a),-a.shape[1]%4),a.dtype)],1)
    a={};p=q[first];a['POSITION']=accessor(view(pad(p),34962,8),len(p),5122,'VEC3',min=p.min(0).tolist(),max=p.max(0).tolist());a['NORMAL']=accessor(view(pad(nn[first]),34962,4),len(p),5120,'VEC3',True)
    for key_,e,ct,ty in extra:
        e=e[first].reshape(len(p),-1);a[key_]=accessor(view(pad(e) if e.itemsize==1 else e,34962,4),len(p),ct,ty,True)
    it=np.uint16 if len(p)<65536 else np.uint32;i=accessor(view(idx.astype(it).reshape(-1),34963),len(idx),5123 if it is np.uint16 else 5125,'SCALAR')
    meshes.append({'name':name,'primitives':[{'attributes':a,'indices':i}]});nodes.append({'name':name+' 틀','mesh':len(meshes)-1,'scale':[1/1024]*3});nodes.append({'name':name,'children':[len(nodes)-1],'translation':[float(v) for v in shift]})
    print(name,'삼각형',len(idx)//3,'꼭짓점',len(p))
game=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1)
for k,o in done.items():
    me=o.data;n=len(me.loops);co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);vi=np.empty(n,np.int32);me.loops.foreach_get('vertex_index',vi)
    nor=np.empty(n*3,np.float32);me.corner_normals.foreach_get('vector',nor);ao=np.empty(n*4,np.float32);me.color_attributes['ao'].data.foreach_get('color_srgb',ao);ao=ao.reshape(-1,4)[:,0]
    mi=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('material_index',mi);mi=np.repeat(mi,3);table=[PAINT[m.name[2:].split('.')[0]] for m in me.materials]
    col=np.array([[int(c*255+.5) for c in srgb(h)] for h,_ in table],np.uint8)[mi];kind=np.array([kd*32 for _,kd in table],np.uint8)[mi]
    # 모서리마다 다른 그늘은 자리별로 모아 매끈하게 한다.
    s=np.zeros(len(me.vertices));c=np.zeros(len(me.vertices));np.add.at(s,vi,ao);np.add.at(c,vi,1);ao=np.round((s/np.maximum(c,1))[vi]*63)*4
    og=origin[k] if k in origin else (Vector((RT[0]*(1 if k=='WingR' else -1),-RT[2],RT[1])) if k in cloth else Vector())
    if k in ('WingR','WingL'):shift=(0,0,0)
    else:shift=(og.x,og.z,-og.y)
    emit(k,game(co.reshape(-1,3))[vi],game(nor.reshape(-1,3)),[('COLOR_0',np.concatenate([col,ao.astype(np.uint8)[:,None]],1),5121,'VEC4'),('_KIND',kind,5121,'SCALAR')],np.arange(n).reshape(-1,3).reshape(-1),shift)
    if k in cloth:nodes[-1]['translation']=[RT[0]*(1 if k=='WingR' else -1),RT[1],RT[2]]
    if k=='Ship': # 빛이 번질 자리: 등불과 별돌을 가까운 것끼리 묶는다.
        spots=[]
        for kd in (LAMP,STAR):
            q=game(co.reshape(-1,3))[np.unique(vi[kind==kd*32])]
            while len(q):
                near=np.linalg.norm(q-q[0],axis=1)<.75;c=q[near].mean(0);spots.append([*[round(float(v),2) for v in c],round(float(min(.5,max(.12,np.linalg.norm(q[near]-c,axis=1).max()))),2),int(kd==STAR)]);q=q[~near]
        nodes[-1]['extras']={'glow':spots};print('등불',len(spots))
for k,sheets in cloth.items():
    pos=[];uv=[];fl=[];idx=[];nor=[]
    for n,m,g in sheets:
        base=len(pos);p=np.array([q[0] for q in g]).reshape(n+1,m+1,3);du=np.gradient(p,axis=1);dv=np.gradient(p,axis=0);nn=np.cross(du,dv).reshape(-1,3);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-6)
        pos+=[q[0] for q in g];uv+=[q[1] for q in g];fl+=[q[2] for q in g];nor+=nn.tolist()
        for a in range(n):
            for b in range(m):i=base+a*(m+1)+b;idx+=[i,i+1,i+m+2,i,i+m+2,i+m+1]
    name=k+' cloth';emit(name,np.array(pos),np.array(nor),[('TEXCOORD_0',np.round(np.array(uv)*65535).astype(np.uint16),5123,'VEC2'),('_FLUTTER',np.clip(np.array(fl)*150,0,255).astype(np.uint8),5121,'SCALAR')],np.array(idx))
    if k!='Sails':nodes[-1]['translation']=[RT[0]*(1 if k=='WingR' else -1),RT[1],RT[2]]
child={c for n in nodes for c in n.get('children',[])}
g={'asset':{'version':'2.0','generator':'mumu starsail v04'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':[i for i in range(len(nodes)) if i not in child]}],'nodes':nodes,'meshes':meshes,'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
while len(blob)%4:blob.append(0)
j=json.dumps(g,ensure_ascii=False,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
with open(OUT,'wb') as f:f.write(struct.pack('<III',0x46546C67,2,28+len(j)+len(blob))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(blob),0x4E4942)+bytes(blob))
print('쓴 크기',os.path.getsize(OUT))
