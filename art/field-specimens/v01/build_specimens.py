"""Model the field notebook specimens, fruit tree and the candidate shapes used in Mumu."""
from pathlib import Path
from math import cos, sin, pi
import math
import random
import sys
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT=Path(__file__).resolve().parents[3]
ART=Path(__file__).resolve().parent
WEB=ROOT/'assets/models/adventure'
ILLUSTRATIONS=ROOT/'tmp/graphics-20261203/specimen-renders'
ILLUSTRATIONS.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
parts={}
PALETTE={
    'stem':'c7ae84','rim':'e4cd95','gill':'896b64','gillLight':'bd9282',
    'cap':'b8654b','darkCap':'945140','lightCap':'dd9573','capTop':'e3a47d',
    'shoot':'52633a','leaf':'668b48','leafBright':'80a65c','vein':'b4c88a',
    'wood':'70543a','bark':'514735','barkLight':'97724f','root':'68503b',
    'red':'a63f39','ruby':'bc4f3e','blush':'d26c43','appleGreen':'a0b25a',
    'skinGreen':'869e50','calyx':'766441','rock':'77776b','rockDark':'5d635d',
    'rockLight':'9b9580','salt':'b8c8c3','saltLight':'dce1cb','saltDark':'8fa6aa',
    'canopy':'547a46','sunleaf':'82a259','shadeleaf':'466b46','print':'725c44',
    'spot':'efd6ab','fleck':'d69c67','crease':'b4c4c0'
}
def linear(col):
    channels=[int(col[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in channels)
COL={k:linear(v) for k,v in PALETTE.items()}
material=bpy.data.materials.new('Mumu field pigments')
material.use_nodes=True
nodes=material.node_tree.nodes
shader=nodes.get('Principled BSDF'); shader.inputs['Roughness'].default_value=.76
paint=nodes.new('ShaderNodeVertexColor'); paint.layer_name='Pigment'
material.node_tree.links.new(paint.outputs['Color'],shader.inputs['Base Color'])

class Sculpture:
    def __init__(self,name):
        self.name=name; self.verts=[]; self.faces=[]; self.colors=[]
    def vertex(self,p):
        self.verts.append(tuple(p));return len(self.verts)-1
    def face(self,inds,pigment,mul=1):
        self.faces.append(inds);self.colors.append((pigment,mul))
    def finish(self):
        mesh=bpy.data.meshes.new(self.name);mesh.from_pydata(self.verts,[],self.faces);mesh.update()
        attr=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='CORNER')
        for poly,(pigment,mul) in zip(mesh.polygons,self.colors):
            color=tuple(min(1,c*mul) for c in COL[pigment])+(1.,)
            for loop in poly.loop_indices:attr.data[loop].color=color
        mesh.color_attributes.active_color=attr
        bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
        mesh.materials.append(material);mesh.update()
        obj=bpy.data.objects.new(self.name,mesh);scene.collection.objects.link(obj);parts[self.name]=obj
        return obj
    def rings(self,rows,segments,pigments,wave=0,phase=0,speckle=.04):
        # Rows are centre X/Y, height, and elliptical radius at that height.
        ring=[]
        for j,(x,y,z,rx,ry) in enumerate(rows):
            row=[]
            for i in range(segments):
                a=2*pi*i/segments+phase
                rr=1+wave*(.65*cos(5*a+j*.12)+.35*sin(3*a))
                row.append(self.vertex((x+rx*cos(a)*rr,y+ry*sin(a)*rr,z)))
            ring.append(row)
        self.face(tuple(reversed(ring[0])),pigments[0])
        for j in range(len(rows)-1):
            for i in range(segments):
                h=(i+1)%segments
                self.face((ring[j][i],ring[j][h],ring[j+1][h],ring[j+1][i]),pigments[min(j,len(pigments)-1)],1+speckle*sin(i*8.3+j*.81))
        self.face(tuple(ring[-1]),pigments[-1])
    def tube(self,points,radii,color,n=7,variants=None):
        rings=[]
        for j,p in enumerate(points):
            p=Vector(p)
            direction=(Vector(points[min(j+1,len(points)-1)])-Vector(points[max(0,j-1)])).normalized()
            ref=Vector((0,0,1)) if abs(direction.z)<.8 else Vector((1,0,0))
            xx=direction.cross(ref).normalized(); yy=direction.cross(xx)
            rings.append([self.vertex(p+radii[j]*(cos(i*2*pi/n)*xx+sin(i*2*pi/n)*yy)) for i in range(n)])
        self.face(tuple(reversed(rings[0])),color)
        for j in range(len(rings)-1):
            for i in range(n):
                k=(i+1)%n
                self.face((rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]),variants[i%len(variants)] if variants else color)
        self.face(tuple(rings[-1]),color)

def mushroom(dome,ring):
    s=Sculpture('mushroom_'+('umbrella' if dome else 'cup')+('_ring' if ring else '_plain'))
    s.rings([(-.02,0,0,.12,.10),(0,0,.12,.105,.095),(.03,0,.35,.078,.068),(.02,0,.57,.08,.069),(0,0,.67,.12,.11)],9,['stem','rim','stem','stem'],.06)
    if ring:
        s.rings([(.025,0,.384,.086,.08),(.025,0,.378,.194,.174),(.025,0,.423,.203,.186),(.025,0,.46,.103,.09)],12,['gillLight','rim','stem'],.075)
    if dome:
        rows=[(0,0,.623,.10,.10),(0,0,.59,.42,.39),(0,0,.64,.46,.425),(.016,0,.74,.36,.345),(.035,.01,.835,.18,.17),(.034,.013,.853,.035,.029)]
    else:
        rows=[(0,0,.604,.09,.09),(0,0,.64,.248,.228),(0,0,.77,.44,.41),(0,0,.812,.46,.432),(0,0,.78,.38,.35),(0,0,.724,.20,.176),(0,0,.704,.051,.045)]
    s.rings(rows,18,['gill','rim','cap','lightCap','capTop'] if dome else ['gill','gillLight','rim','lightCap','cap','darkCap'],.045)
    # Tiny pigment flecks follow the curved cap surface. Ring and ringless
    # candidates share exactly the same pattern.
    rng=random.Random(246 if dome else 918)
    cap_surface=BVHTree.FromPolygons(s.verts,s.faces)
    for k in range(26):
        a=rng.random()*2*pi; r=rng.uniform(.09,.37)
        x,y=r*cos(a),r*sin(a)*.94
        rad=rng.uniform(.010,.022)
        corners=[]
        for side in range(5):
            phi=2*pi*side/5
            point,normal,_,_=cap_surface.ray_cast((x+rad*cos(phi),y+rad*.73*sin(phi),1.2),(0,0,-1))
            if point is not None:corners.append(s.vertex(point+Vector((0,0,.0018))))
        if len(corners)==5:s.face(tuple(corners),'fleck' if k%3 else 'spot')
    for k in range(16):
        a=2*pi*k/16
        if dome:
            s.tube([(cos(a)*r,sin(a)*r*.94,z) for r,z in [(.098,.607),(.25,.577),(.402,.586)]],[.012,.012,.006],'gillLight',3)
        else:
            s.tube([(cos(a)*r,sin(a)*r*.94,z) for r,z in [(.214,.638),(.32,.69),(.42,.747)]],[.009,.008,.003],'gillLight',3)
    return s.finish()

def leaf(s,base,angle,length,width,lift,saw,kind='leaf',high='leafBright',veins=True):
    base=Vector(base); along=Vector((cos(angle),sin(angle),0));side=Vector((-sin(angle),cos(angle),0))
    rows=[]
    for j in range(13):
        t=j/12
        edge=width*(sin(pi*t)**.72)*(.64 if saw and j%2==0 else 1)
        mid=base+along*(t*length)+Vector((0,0,lift*t+.06*sin(pi*t)))
        rows.append([s.vertex(mid+side*edge-Vector((0,0,.034*sin(pi*t)))),s.vertex(mid),s.vertex(mid-side*edge-Vector((0,0,.034*sin(pi*t))))])
    for i in range(12):
        for j,pigment in enumerate([kind,high]):
            s.face((rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]),pigment)
    if veins:
        pts=[base+along*length*t+Vector((0,0,lift*t+.061*sin(pi*t)+.006)) for t in (0,.3,.65,.92)]
        s.tube(pts,[.009,.008,.006,.002],'vein',3)

def herb(opposed,saw):
    s=Sculpture('herb_'+('paired' if opposed else 'alternate')+('_toothed' if saw else '_smooth'))
    s.tube([(0,0,0),(.016,0,.32),(-.01,.012,.59),(.012,.015,.85),(0,0,1.02)],[.055,.044,.034,.026,.009],'shoot')
    for level in range(3):
        z=.27+.25*level
        angles=[.28*level,pi+.28*level] if opposed else [.28*level+(pi if level%2 else 0)]
        for angle in angles:leaf(s,(0,.01,z),angle,.49-.045*level,.145-.011*level,.10+.016*level,saw)
    return s.finish()

def fruit(ripe):
    s=Sculpture('fruit_'+('ripe' if ripe else 'green'))
    size=1 if ripe else .71
    rows=[(0,0,z*size,rx*size,ry*size) for z,rx,ry in [(-.28,.05,.05),(-.24,.14,.136),(-.12,.244,.232),(.04,.263,.249),(.156,.225,.219),(.195,.145,.14),(.157,.043,.041)]]
    s.rings(rows,15,['red','red','ruby','blush','ruby','red'] if ripe else ['skinGreen','skinGreen','appleGreen','appleGreen','appleGreen','skinGreen'],.068)
    for k in range(5):
        a=2*pi*k/5+.18
        base=Vector((cos(a)*.018,sin(a)*.018,.184))*size
        tip=Vector((cos(a)*.127,sin(a)*.127,.205))*size
        side=Vector((-sin(a)*.023,cos(a)*.023,0))*size
        s.face(tuple(s.vertex(p) for p in [base-side,tip,base+side]),'calyx')
    if ripe:
        s.tube([(.008,0,.162),(.047,.009,.343),(.096,.024,.60),(.045,.01,.96)],[.028,.022,.019,.027],'calyx',6)
        leaf(s,(.055,.007,.39),.08,.22,.074,-.04,False,'leaf','leafBright',False)
    else:
        s.tube([(0,0,-.16),(-.027,.01,-.255),(0,.016,-.388)],[.027,.021,.023],'calyx',6)
    return s.finish()

def orchard():
    s=Sculpture('orchard_crown');rng=random.Random(37022)
    s.tube([(0,0,-.08),(.09,0,.6),(-.11,.035,1.38),(-.07,0,2.15),(.15,.03,2.98)],[.32,.239,.218,.165,.06],'wood',9,['bark','wood','barkLight','wood'])
    for k in range(5):
        a=2*pi*k/5+.3;rad=Vector((sin(a),-cos(a),0))
        def p(d,h):return rad*d+Vector((0,0,h))
        s.tube([p(.06,1.34+.15*(k%2)),p(.64,1.86),p(1.1,2.27),p(1.49,2.36)],[.13,.098,.060,.035],'wood',7,['wood','bark'])
        s.tube([p(.73,1.96),p(.98,2.66),p(.93,3.1)],[.075,.053,.018],'wood',6)
        s.tube([p(.10,.28),p(.37,.07),p(.66,-.045)],[.13,.10,.027],'root',7)
        for j in range(3):
            a2=a+j*.38; d=(.98+.21*j) if j<2 else .50
            x,y=d*sin(a2),-d*cos(a2); z=2.94+j*.36
            r=.72+.11*rng.random()
            rows=[(x,y,z+sh*r,rr*r,rr*r*.80) for sh,rr in [(-.52,.14),(-.39,.63),(-.05,1),(.32,.84),(.52,.38)]]
            s.rings(rows,9,['shadeleaf','canopy','canopy','sunleaf'],.16,a)
            for ii in range(5):
                ang=rng.random()*2*pi
                leaf(s,(x+cos(ang)*r*.70,y+sin(ang)*r*.6,z+r*.14),ang,.28,.089,.03,False,'canopy','sunleaf',False)
    return s.finish()

def rock():
    s=Sculpture('salt_outcrop')
    s.rings([(-.026,0,-.04,.52,.43),(0,0,.16,.77,.66),(.045,0,.57,.72,.62),(.01,.04,.83,.54,.46),(-.12,.07,1.04,.24,.22)],9,['rockDark','rock','rockLight','rock'],.12,.15)
    for k in range(8):
        a=k*2*pi/8+.12
        pts=[(rx*cos(a+shift),ry*sin(a+shift),z) for rx,ry,z,shift in [(.72,.61,.27,0),(.69,.62,.51,.13),(.61,.54,.68,.18)]]
        s.tube(pts,[.022,.029,.01],'saltLight',4)
    return s.finish()
def shard(kind):
    s=Sculpture('shard_'+kind)
    if kind=='cube':
        s.rings([(0,0,-.11,.142,.142),(0,0,-.099,.1555,.1555),(0,0,.099,.1555,.1555),(0,0,.11,.142,.142)],4,['saltDark','salt','saltLight'],0,pi/4,.035)
        # Fine surface cleavage stays inside the cubic silhouette.
        for j in range(3):
            z=-.068+.039*j
            s.tube([(-.109,-.1105,z),(-.041,-.1105,z),(.010,-.1105,z+.014),(.106,-.1105,z+.014)],
                   [.0014,.0015,.0016,.001],'saltLight',3)
    elif kind=='hex':
        s.rings([(0,0,-.16,.128,.128),(0,0,-.141,.14,.14),(0,0,.139,.14,.14),(0,0,.16,.128,.128)],6,['saltDark','salt','saltLight'])
    else:
        s.rings([(-.04,.007,-.145,.049,.071),(.03,.01,-.052,.152,.12),(-.005,.014,.071,.13,.157),(.044,-.015,.142,.026,.051)],5,['saltDark','salt','saltLight'],.17,.43)
    return s.finish()

def track():
    s=Sculpture('track_cast')
    s.rings([(0,0,z,.47*r,.57*r) for z,r in [(0,.86),(.018,.96),(.044,1),(.057,.96)]],19,['rockDark','rock','rockLight'],.089,.14)
    for dx,dy,sx,sy in [(-.14,.04,.12,.31),(.13,.09,.115,.30),(-.16,-.28,.057,.1),(.12,-.25,.06,.09)]:
        s.rings([(dx,dy,z,sx*rx,sy*rx) for z,rx in [(.058,1),(.065,.95),(.069,.80)]],11,['barkLight','print'],.05)
    return s.finish()
for a in [False,True]:
    for b in [False,True]:mushroom(a,b)
for a,b in [(True,True),(False,True),(True,False)]:herb(a,b)
fruit(True);fruit(False);orchard();rock()
for k in ['cube','hex','rough']:shard(k)
track()
# Each web object keeps its local origin. Editable source groups are arranged as a
# specimen drawer after export, making variants easy to compare in the viewport.
bpy.ops.object.select_all(action='DESELECT')
for obj in parts.values():obj.select_set(True)
bpy.context.view_layer.objects.active=next(iter(parts.values()))
bpy.ops.export_scene.gltf(filepath=str(WEB/'mumu-field-specimens.glb'),export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT')
for i,obj in enumerate(parts.values()):
    obj.location=(2.8*((i%4)-1.5),3.2*(i//4),0)
    obj['specimen']=obj.name
    obj['runtime_origin']='Candidate anchor, Blender +Z up'
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=36;scene.cycles.use_denoising=True
scene.render.film_transparent=True;scene.render.resolution_x=480;scene.render.resolution_y=480;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.view_settings.view_transform='AgX'
world=scene.world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs['Color'].default_value=(.81,.86,.94,1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value=.55
def area(name,power,size,offset):
    data=bpy.data.lights.new(name,'AREA');ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob)
    data.energy=power;data.shape='DISK';data.size=size;ob.location=offset;ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
area('Large window',180,3.2,(-2.4,-3,4))
area('Warm rim',110,1.9,(2.2,1.5,2.4))
cam=bpy.data.cameras.new('Specimen portrait');camera=bpy.data.objects.new(cam.name,cam);scene.collection.objects.link(camera);scene.camera=camera;cam.type='ORTHO'
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(ART/'mumu-field-specimens.blend'),compress=True)
if '--no-renders' not in sys.argv:
    for obj in parts.values():obj.hide_render=True
    portraits={'fruit':('fruit_ripe',1.43,.34),'mushroom':('mushroom_umbrella_ring',1.17,.44),'herb':('herb_paired_toothed',1.24,.51),'salt':('shard_cube',.40,0),'meat':('track_cast',1.40,.038)}
    for name,(obj_name,scale,focus_z) in portraits.items():
        ob=parts[obj_name];old=ob.location.copy();ob.location=(0,0,0);ob.hide_render=False
        center=Vector((0,0,focus_z));elevation={'meat':4.3,'herb':2.1,'fruit':1.48}.get(name,1.17)
        v=Vector((1.0,-3.2,elevation))
        camera.location=center+v;camera.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler();cam.ortho_scale=scale
        scene.render.filepath=str(ILLUSTRATIONS/(name+'.png'));bpy.ops.render.render(write_still=True);ob.hide_render=True;ob.location=old
print('FIELD_SCULPTURES',len(parts),'objects',sum(len(ob.data.polygons) for ob in parts.values()),'faces')
