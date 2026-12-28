"""Meadow and brook sparring partners, with local pivots for the live battle.
blender -b --factory-startup -t 3 --python-exit-code 1 -P tools/build-buds.py
"""
import bpy, pathlib, sys
from math import sin, cos, pi, tau
from mathutils import Vector as V

root = pathlib.Path(__file__).resolve().parent.parent
studio = root/'art'/'wind-post'
sys.path.insert(0, str(studio))
sys.dont_write_bytecode = True
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
from pigment import Form, ORIGIN, UP, unit
from goldsmith import gem, FWD, RIGHT

amber = ['923717','ec7921','ffc449']
tide = ['163c5c','158689','4fe6c8']
night = ['261c44','183050','304762']
ivory = ['ffba54','fff5bd','fffdeb']
gold = ['c04d19','ffb434','ffe480']

def bake(mesh, name):
    obj=mesh.finish(name)
    for p in obj.data.polygons:
        p.use_smooth=True

def feather(f,o,d,m,w,t,palette,curve):
    # Curved folded petal with a bright external lip and raised centre vein.
    pts,cols,faces=[],[],[]
    for j,(u,width) in enumerate([(0,.17),(.26,.65),(.55,1),(.77,.82),(.94,.4),(1,.04)]):
        c=o+d*u+curve*(4*u*(1-u))
        for x in [-1,-.74,-.055,.055,.74,1]:
            pts.append(c+m*w*x*width+t*(width*(1-abs(x))**.77))
            cols.append(palette[0 if j<2 and abs(x)>.08 else 2 if abs(x)<.08 or j>3 else 1])
        if j:
            for i in range(5):
                a=(j-1)*6+i
                faces.append((a,a+1,a+7,a+6))
    # A closed back keeps highlights continuous when the wings fold.
    for j in range(5):
        a=j*6
        faces.append((a+5,a,a+6,a+11))
    f.part(pts,faces,cols)

def visor(f):
    # Build the highlight and the enamel on ONE profile. Two near-tangent
    # ellipsoids leave a serrated seam when an enemy looks into the sun.
    n=36
    point=V((0,-.675,.702))
    for band in (0,1):
        pts=[] if band else [point]
        faces=[]; shades=[] if band else [night[1]]
        rows=[(.22,.668),(.44,.641),(.68,.609),(.83,.565),(.90,.519)] if not band else [
              (.90,.519),(.92,.530),(.96,.501),(.991,.447),(1,.33)]
        for j,(r,y) in enumerate(rows):
            k=len(pts)
            for i in range(n):
                a=i*tau/n
                pts.append(V((.552*r*cos(a),-y,.702+.353*r*sin(a))))
                tint=(0 if sin(a)<-.48 else 2 if sin(a)>.46 else 1)
                shades.append((gold if band else night)[tint])
                ix=k+i; nxt=k+(i+1)%n
                if j: faces.append((ix-n,ix,nxt,nxt-n))
                elif not band: faces.append((0,ix,nxt))
        f.part(pts,faces,shades)

def body(name,dew):
    f=Form()
    shell=tide if dew else amber
    cap=['10636c','37bcc6','87f5da'] if dew else ['b82b23','ee5c23','ffab2e']
    gem(f,UP*.64,(.641,.564,.563),shell,n=26,rows=14)
    # Petals wrap the back in alternating bands, leaving the face clear.
    for i in range(7):
        a=i*.58-.17
        side=unit(a+pi/2)
        feather(f,UP*1.197,unit(a)*.545-UP*.85,side,.212,unit(a)*.08,
                [shell,cap][i%2],unit(a)*.305)
    # Copper piping and a midnight enamel visor.
    visor(f)
    for s in [-1,1]:
        gem(f,V((s*.293,-.619,.62)),(.085,.027,.038),['db4640','ff6f44','ffcb83'],10,5,.26*s)
        for k in range(2):
            gem(f,V((s*(.293+k*.031),-.646+.008*k,.621+.01*k)),(.009,.009,.017),'ffdaa0',6,4,-s*.14)
        # The two front petals wrap toward a small enamel wind rose.
        feather(f,V((0,-.153,1.198)),V((s*.563,-.132,-.456)),V((s*.42,-.55,.38)),.146,
                V((s*.061,-.036,.058)),cap,V((s*.095,-.11,.017)))
    p=V((0,-.449,1.064))
    for i in range(6):
        a=tau*i/6
        gem(f,p+RIGHT*(.095*cos(a))+UP*(.084*sin(a))-FWD*(.065*sin(a)),(.086,.048,.045),ivory,8,5,a)
    gem(f,p+FWD*.04,(.061,.071,.073),gold,10,6)
    # A tiny bronze seed bell under the chin.
    o=V((0,-.487,.299))
    gem(f,o,(.086,.078,.08),gold,10,6)
    gem(f,o+FWD*.076-UP*.017,(.036,.009,.014),'67312c',8,4)
    bake(f,name+'Bud')

def sprout(name,dew):
    f=Form()
    stalk=['265758','338477','80cf81'] if dew else ['315032','79a332','dbdf51']
    f.shaft(ORIGIN-UP*.067,UP*.177,.048,.036,stalk[:2],7)
    for i,s in enumerate([-1,1]):
        feather(f,UP*.115,V((s*(.46 if dew else .43),.166*s,.23 if i else .08)),
                V((.19,1,-.22)),.141,UP*.084,
                stalk if i else ['2e693d','90b438','cdf358'],UP*.084)
    if dew:
        gem(f,V((-.423,-.16,.149)),(.036,.033,.066),['227ea3','88ebff','ffffff'],9,5)
    else:
        f.bloom(V((.057,-.091,.188)),.089,6,'f4902e','fff5d3','ef941b')
    bake(f,name+'Crest')

def wing(name,dew):
    f=Form()
    petal=['286784','42cddb','b0ffee'] if dew else ['db4a23','ff9831','ffe07b']
    for i in range(3):
        feather(f,V((0,.01*i,-.093+i*.046)),V((.312+.043*i,.146-i*.061,.019+.129*i)),
                UP,.083,FWD*.067,petal if i<2 else ivory,V((0,-.014,-.051)))
    gem(f,ORIGIN,(.142,.172,.182),tide if dew else amber,10,7)
    gem(f,FWD*.136+RIGHT*.042,(.059,.04,.068),gold,9,5)
    bake(f,name+'Wing')

for n,dew in [('Pollen',False),('Brook',True)]:
    body(n,dew)
    wing(n,dew)
    sprout(n,dew)
f=Form()
gem(f,ORIGIN,(.061,.032,.113),['fea63f','ffe78f','ffffeb'],12,8)
gem(f,V((-.014,-.029,.039)),(.026,.012,.04),'fffffa',7,5)
bake(f,'BudEye')

f=Form()
gem(f,V((0,-.045,0)),(.18,.24,.152),night,14,8)
gem(f,V((0,-.11,-.095)),(.154,.172,.052),['451e33','944735','c76126'],12,6)
gem(f,V((0,-.259,.02)),(.048,.027,.037),gold,8,4)
bake(f,'BudFoot')

bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'buds.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_materials='EXPORT',export_normals=True,export_texcoords=False,
    export_animations=False,export_cameras=False,export_lights=False)
# Keep pivots in the web kit local. In the editable scene make two complete actors.
for n,x in [('Pollen',-1.28),('Brook',1.28)]:
    hero=bpy.data.objects[n+'Bud']
    hero.location.x=x
    crest=bpy.data.objects[n+'Crest']
    crest.parent=hero
    crest.location=(0,0,1.162)
    for name,point in [(n+'Wing',(.558,-.081,.636)),('BudFoot',(.304,-.062,.152)),('BudEye',(.192,-.65,.721))]:
        proto=bpy.data.objects[name]
        for s in [1,-1]:
            if s>0 and (x<0 or name.startswith(n)):
                obj=proto
            else:
                obj=proto.copy()
                bpy.context.collection.objects.link(obj)
            obj.parent=hero
            obj.location=(s*point[0],point[1],point[2])
            obj.scale.x=s
bpy.ops.wm.save_as_mainfile(filepath=str(studio/'buds.blend'))
