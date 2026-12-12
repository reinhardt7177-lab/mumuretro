"""Original Blender water, ice and vapour for the three bracelet trials."""
from collections import defaultdict
from math import cos, pi, sin
from pathlib import Path
import random

import bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[3]
HERE=Path(__file__).resolve().parent
OUT=ROOT/'assets/models/adventure/mumu-water-parcel.glb'
TAU=pi*2
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['Local axes']='Editable geometry in metres. Individual pivots coincide with the existing water, ice, vapour, bridge and moving droplet transforms.'
materials={}
for name,rough,metal,alpha in [
    ('Glacial ice',.30,.10,.77),('Air fissures',.68,.02,.63),('Trapped air',.53,.08,.63),
    ('Stream water',.24,.15,.86),('Water glints',.42,.08,.72),
    ('Condensed mist',.82,0,.47),('Mist edging',.75,0,.50),('Travelling drop',.24,.08,.88)]:
    m=bpy.data.materials.new(name);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
    bs.inputs['Alpha'].default_value=alpha
    m.surface_render_method='BLENDED'
    color=m.node_tree.nodes.new('ShaderNodeVertexColor');color.layer_name='Pigment'
    m.node_tree.links.new(color.outputs['Color'],bs.inputs['Base Color'])
    materials[name]=m

def srgb(v):
    return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4

def rgb(s,gain=1):
    return tuple(srgb(int(s[i:i+2],16)/255)*gain for i in (0,2,4))+(1,)

def web(p):
    return p[0],-p[2],p[1]

parts={};current=None
def part(name,center):
    global current
    coll=bpy.data.collections.new(name);scene.collection.children.link(coll)
    mount=bpy.data.objects.new(name+' editable origin',None);mount.empty_display_size=.1;mount.location=web(center);coll.objects.link(mount)
    current={'name':name,'collection':coll,'mount':mount,'batches':defaultdict(list)}
    parts[name]=current

def piece(label,finish,points,faces,paints,smooth=False,waves=None):
    mesh=bpy.data.meshes.new(label)
    mesh.from_pydata([web(p) for p in points],[],faces);mesh.update()
    mesh.materials.append(materials[finish])
    layer=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='CORNER')
    for f,tint in zip(mesh.polygons,paints):
        f.use_smooth=smooth
        for i in f.loop_indices:layer.data[i].color=tint
    obj=bpy.data.objects.new(label,mesh);obj.parent=current['mount'];current['collection'].objects.link(obj)
    if waves:
        obj.shape_key_add(name='Basis')
        for name,motion in [('Flood ripple',waves[0]),('Receding ripple',waves[1])]:
            target=obj.shape_key_add(name=name)
            for v,delta in zip(target.data,motion):v.co+=Vector(web(delta))
    current['batches'][finish].append(obj)
    return obj

def ribbon(label,finish,path,widths,n,colors,aspect=1,motion=None):
    pts=[Vector(p) for p in path];verts=[];fs=[];pal=[];side=None
    for j,p in enumerate(pts):
        direction=(pts[min(len(pts)-1,j+1)]-pts[max(j-1,0)]).normalized()
        if side is None:
            other=Vector((0,1,0)) if abs(direction.y)<.87 else Vector((1,0,0))
            side=direction.cross(other).normalized()
        side=(side-direction*direction.dot(side)).normalized();normal=direction.cross(side).normalized()
        for i in range(n):
            a=TAU*i/n;verts.append(tuple(p+widths[j]*(cos(a)*side+sin(a)*normal*aspect)))
    for j in range(len(pts)-1):
        for i in range(n):
            s=j*n+i;b=j*n+(i+1)%n;fs.append((s,b,b+n,s+n))
            pal.append(rgb(colors[(j+i//3)%len(colors)]))
    fs.extend([tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))])
    pal.extend([rgb(colors[0]),rgb(colors[-1])])
    waves=[[f(v) for v in verts]for f in motion] if motion else None
    return piece(label,finish,verts,fs,pal,False,waves)

def profile(label,finish,rings,colors,n=14,irregular=.02,smooth=False):
    # Horizontal cross sections with an intentionally offset peak or low point.
    points=[];faces=[];paints=[]
    for row,(x,y,z,rx,rz) in enumerate(rings):
        for i in range(n):
            a=TAU*i/n
            s=1+irregular*sin(i*2.78+row*.24)
            points.append((x+rx*cos(a)*s,y,z+rz*sin(a)*s))
    for j in range(len(rings)-1):
        for i in range(n):
            k=j*n+i;q=j*n+(i+1)%n;faces.append((k,k+n,q+n,q))
            paints.append(rgb(colors[min(j,len(colors)-1)],.95+.038*(i%3)))
    faces.extend([tuple(range(n)),tuple(reversed(range(len(points)-n,len(points))))])
    paints.extend([rgb(colors[0]),rgb(colors[-1])]);return piece(label,finish,points,faces,paints,smooth)

def perimeter(w,d,corner):
    x=w/2;z=d/2;a=corner
    return [(-x+a,-z),(-x*.36,-z),(x*.28,-z),(x-a,-z),(x,-z+a),
            (x,-z*.27),(x,z*.37),(x,z-a),(x-a,z),(x*.27,z),(-x*.38,z),
            (-x+a,z),(-x,z-a),(-x,z*.28),(-x,-z*.3),(-x,-z+a)]

def fracture(label,path,w):
    n=len(path)
    ribbon(label,'Air fissures',path,[w*(.12+sin(pi*i/(n-1))*.82)for i in range(n)],4,
           ['b0e1e5','d9eff0','8bc7d6'],.49)

def ice(name,center,w,d,h,large):
    part(name,center)
    half=h/2;outline=perimeter(w,d,.12 if large else .095);n=len(outline)
    points=[];faces=[];tints=[];rng=random.Random(312 if large else 472)
    levels=[(.94,-half),(.985,-half+.045*h),(1,-half+.24*h),(.994,half-.12*h),(.958,half-.016*h),(.87,half)]
    for j,(s,y)in enumerate(levels):
        for i,(x,z)in enumerate(outline):
            t=rng.uniform(-.011,.011) if j in (1,2,3) else 0
            points.append((x*s,y+t*h,z*s))
    for k in range(len(levels)-1):
        for i in range(n):
            a=k*n+i;b=k*n+(i+1)%n
            faces.append((a,a+n,b+n,b))
            col=['52899d','669dad','8cbaca','aad6dc','c2e4e5'][k]
            tints.append(rgb(col,rng.uniform(.91,1.07)))
    faces.extend([tuple(range(n)),tuple(reversed(range(len(points)-n,len(points))))])
    tints.extend([rgb('537e91'),rgb('a9d6dd')])
    piece('Bevelled glacial face and level walking surface','Glacial ice',points,faces,tints)
    # Fractures meet in three-way joints. Keep the wide stepping surface intact
    # and draw tiny air ribbons just inside the top and front faces.
    networks=[
        [(-.45,-.41),(-.27,-.29),(-.11,-.32),(-.02,-.17),(.14,-.10),(.20,.05),(.42,.12)],
        [(-.02,-.17),(-.10,-.01),(-.21,.025),(-.25,.17),(-.42,.27)],
        [(.2,.05),(.13,.18),(.21,.31),(.16,.45)],
        [(-.25,.17),(-.17,.25),(-.16,.37)],
        [(-.10,-.01),(-.02,.08),(.025,.09)],
        [(.14,-.10),(.24,-.19),(.37,-.17)]]
    for i,path in enumerate(networks):
        pts=[(x*w,half-.012+(i%2)*.001,z*d)for x,z in path]
        fracture('Air trapped in branching roof fracture',pts,(.017 if large else .012)*(1 if i<3 else .58))
    if not large:
        for side in [-1,1]:
            for k in range(2):
                pts=[((-.55+k*.85)*w/2,half-.025,side*(d*.457)),
                     ((-.48+k*.81)*w/2,h*.28,side*(d*.487)),
                     ((-.53+k*.84)*w/2,h*.05,side*(d*.489)),
                     ((-.36+k*.72)*w/2,-h*.32,side*(d*.478))]
                fracture('Fracture bending away from the edge',pts,.014)
            for k in range(2):
                pts=[(side*w*.465,h*.45,(-.28+k*.44)*d),
                     (side*w*.483,h*.25,(-.21+k*.44)*d),
                     (side*w*.489,h*.07,(-.27+k*.44)*d),
                     (side*w*.478,-h*.16,(-.10+k*.39)*d)]
                fracture('Raking crack on an ice flank',pts,.017)
                fracture('Air branch pointing along the flank',[pts[1],(side*w*.485,h*.18,(-.12+k*.41)*d),
                         (side*w*.487,h*.03,(-.06+k*.41)*d)],.011)
    else:
        for j in range(3):
            z0=(-.39+j*.32)*d
            fracture('Transverse pressure check',[(-.46*w,half-.012,z0),(-.31*w,half-.012,z0+.16),(-.23*w,half-.012,z0+.12)],.014)
    for i in range(13 if large else 9):
        x=rng.uniform(-.37,.37)*w;z=rng.uniform(-.38,.38)*d
        y=half-.011 if large else rng.uniform(-h*.16,h*.38)
        sz=rng.uniform(.013,.033)*(1.13 if large else 1)
        profile('Frozen lens of air','Trapped air',[(x,y-sz*.28,z,sz*.44,sz*.28),(x,y,z,sz,sz*.73),
              (x,y+sz*.25,z,sz*.52,sz*.38)],['8fc4d4','e0f0ed'],8)

def water(name,center,w,d,h,large):
    part(name,center)
    # A rounded rectangular skin fits the authored bowl and wets its four sides.
    outline=perimeter(w,d,.14 if large else .21);n=len(outline)
    points=[];fs=[];pal=[];top=h/2;bottom=-h/2
    for s,y in [(.90,bottom),(.976,bottom+.09*h),(.991,top-.12*h),(.98,top-.045*h)]:
        points.extend([(x*s,y,z*s)for x,z in outline])
    for j in range(3):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n;fs.append((a,a+n,b+n,b))
            pal.append(rgb(['256b83','398c9e','5eafba'][j],.96+.035*(i%3)))
    fs.append(tuple(range(n)));pal.append(rgb('296f84'))
    # All rings share their vertices. Shape keys only move surface points.
    for j,s in enumerate([.76,.48,.23]):
        for i,(x,z) in enumerate(outline):
            points.append((x*s,top-.022*h+.008*sin(i*1.38+j*.78),z*s))
        level=3+j
        for i in range(n):
            a=level*n+i;b=level*n+(i+1)%n;fs.append((a,a+n,b+n,b))
            pal.append(rgb(['419eaf','439bad','4ca4b3'][j],.96+.024*(i%4)))
    points.append((0,top+.001,0));c=len(points)-1
    for i in range(n):
        a=6*n+i;b=6*n+(i+1)%n;fs.append((a,c,b));pal.append(rgb('4ba5b4',.96+.02*(i%3)))
    amp=.012 if large else .019
    def drift(p,phase):
        x,y,z=p;above=max(0,min(1,(y-bottom)/h))
        return (0,amp*above*(sin(x*(2.2 if large else 4.1)+z*(1.3 if large else 5.3)+phase)+.35*cos(x*3.4-z*2.1+phase)),0)
    moves=[lambda p:drift(p,0),lambda p:drift(p,pi*.77)]
    piece('Connected moving water skin','Stream water',points,fs,pal,True,[[f(v)for v in points]for f in moves])
    # Partial ripples rather than closed white concentric targets.
    if name=='TankWater':centers=[(-.06,-.03)]
    elif large:centers=[(-.40,-2.19),(.23,-.76),(-.31,.73),(.32,2.16)]
    else:centers=[(-.16,-.045),(.28,.34)]
    for k,(cx,cz) in enumerate(centers):
        for j in range(2 if large or k==0 else 1):
            count=15;r=(.24+j*.14)*(1.8 if large else 1)
            path=[]
            for i in range(count):
                a=-.45+i/(count-1)*(2.62 if j==0 else 1.87)+k*.88
                path.append((cx+r*cos(a),top+.015,cz+r*.72*sin(a)))
            ribbon('Broken light on the ripples','Water glints',path,
                   [(.001+.008*sin(pi*i/(count-1)))*(1.35 if large else 1)for i in range(count)],5,
                   ['9bd8dc','a9dfe2','84c6cc'],.43,moves)
    if name=='TankWater':
        # Irregular light caustics just inside the backlit side of the water column.
        for axis in ('x','z'):
            for side in [-1,1]:
                for j,(mid,span) in enumerate([(-.22,.47),(.30,.32),(.42,.24)]):
                    caustic=[]
                    for i in range(14):
                        t=i/13;v=(t-.5)*span+(.09 if j==1 else -.04)
                        y=mid*h+.032*sin(t*5.6+j*.87)+.010*sin(t*10.1)
                        caustic.append((side*w*.489,y,v*d) if axis=='x' else (v*w,y,side*d*.489))
                    ribbon('Scattered light under the waterline','Water glints',caustic,
                           [.001+.007*sin(pi*i/13)for i in range(14)],4,['6fb9c5','83c6cb','66acb8'],.68,moves)

ice('IceBlock',(0,0,0),1.65,1.65,.78,False)
water('LiquidParcel',(2.55,0,0),1.65,1.65,.56,False)
ice('IceBridge',(0,0,-5.2),3.6,6.85,.14,True)
water('WaterBridge',(4.85,0,-5.2),3.6,6.85,.11,True)
water('TankWater',(7.9,1.28,0),1.0,.80,2.56,False)
part('VapourParcel',(5.05,0,0))
for i,(x,z,w,h)in enumerate([(-.53,-.04,.40,.48),(.04,0,.48,.72),(.54,.08,.37,.49),(-.17,-.32,.35,.57),(.23,.33,.35,.41)]):
    profile('Condenser billow','Condensed mist',[(x-.035,-.40,z,w*.36,w*.31),
        (x,-.25,z,w*.81,w*.7),(x-.035,.01,z,w,w*.84),(x+.02,h*.49,z,w*.78,w*.71),
        (x+.07,h*.78,z-.03,w*.50,w*.41),(x+.115,h*.99,z-.08,w*.08,w*.07)],
        ['a3c7cf','b5d6d9','cae2e3','d7eae7','edf4ec'],12,.043,True)
for k in range(4):
    a=TAU*k/4+.21;path=[];widths=[]
    for j in range(16):
        t=j/15;ang=a+t*1.69
        path.append((cos(ang)*(.59-.18*t),-.42+t*1.15,sin(ang)*(.46-.12*t)))
        widths.append(.003+sin(t*pi)*.020)
    ribbon('Rising wisp','Mist edging',path,widths,6,['b0d4d8','d2e6e5'],.41)
# Billows rise at slightly different rates and curl outwards at their tips.
vapour_keys=['Rising air','Opening billow']
for i,obj in enumerate(o for o in parts['VapourParcel']['collection'].objects if o.type=='MESH'):
    obj.shape_key_add(name='Basis')
    for j,label in enumerate(vapour_keys):
        target=obj.shape_key_add(name=label)
        for v in target.data:
            x,y,z=v.co.x,v.co.z,-v.co.y
            lift=max(0,min(1,(y+.42)/1.15));phase=i*.91+j*2.63+lift*1.8
            v.co+=Vector(web((.091*lift*cos(phase),(.035+.105*lift)*(.55+.42*sin(phase)),.077*lift*sin(phase))))
part('ChannelDrop',(6.38,0,0))
profile('Water bead moving through glass','Travelling drop',[(0,-.041,0,.006,.006),(0,-.031,0,.026,.022),
        (0,-.006,0,.037,.032),(0,.016,0,.028,.023),(0,.039,0,.012,.010),(0,.057,0,.002,.002)],
        ['68b7c9','8ad4de','b7e8e9','d5f0ee','e8f8ef'],9,.025,True)

for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        v=area.spaces.active;v.region_3d.view_location=(2.1,2.3,0)
        v.region_3d.view_distance=12.0
        v.region_3d.view_rotation=Vector((-.36,1,-.89)).to_track_quat('-Z','Y')
        v.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'water-parcel.blend'),compress=True)

exports=[]
for name,part in parts.items():
    root=bpy.data.objects.new(name,None);scene.collection.objects.link(root);exports.append(root)
    keys=vapour_keys if name=='VapourParcel' else ['Flood ripple','Receding ripple']
    for finish,objects in part['batches'].items():
        pt=[];faces=[];tints=[];smooth=[];morphs=[[],[]]
        shape=any(o.data.shape_keys for o in objects)
        for obj in objects:
            m=obj.data;n=len(pt);pt.extend(tuple(v.co)for v in m.vertices)
            if shape:
                for j,key in enumerate(keys):
                    shaped=m.shape_keys.key_blocks[key].data if m.shape_keys else m.vertices
                    morphs[j].extend(tuple(v.co)for v in shaped)
            for f in m.polygons:
                faces.append(tuple(n+k for k in f.vertices));smooth.append(f.use_smooth)
                tints.append(tuple(m.color_attributes['Pigment'].data[f.loop_start].color))
        data=bpy.data.meshes.new(name+' '+finish)
        data.from_pydata(pt,[],faces);data.update();data.materials.append(materials[finish])
        color=data.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='CORNER')
        for f,tint,rounded in zip(data.polygons,tints,smooth):
            f.use_smooth=rounded
            for loop in f.loop_indices:color.data[loop].color=tint
        mesh=bpy.data.objects.new(data.name,data);mesh.parent=root;scene.collection.objects.link(mesh);exports.append(mesh)
        if shape:
            mesh.shape_key_add(name='Basis')
            for label,positions in zip(keys,morphs):
                key=mesh.shape_key_add(name=label)
                for v,p in zip(key.data,positions):v.co=p
bpy.ops.object.select_all(action='DESELECT')
for obj in exports:obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',use_selection=True,export_yup=True,
    export_cameras=False,export_lights=False,export_vertex_color='NAME',export_vertex_color_name='Pigment',
    export_all_vertex_colors=False,export_morph=True,export_morph_normal=True,export_animations=False)
