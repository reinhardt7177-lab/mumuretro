"""Build the six recessed shrine entrances as one editable Blender asset."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.dont_write_bytecode=True
sys.path.insert(0,str(HERE))
from studio_mesh import Form, board, material

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
stone=material('Threshold | stone, oxidised metal and reflected light',.86)

PALETTES={
    'balance': ('8A8573','57594F','303F40','B7A075','857044','AB9976'),
    'shadow':  ('777F8C','4C5365','292D48','C1B9A6','667084','8F9AA6'),
    'sift':    ('9C8D75','655B4C','453C34','D3B274','977B51','AE9877'),
    'water':   ('8BA5A7','546E77','294952','BDDCD6','689B9B','8EA9A4'),
    'fire':    ('82766E','504641','3A302F','D79659','986D4B','A7886F'),
    'strata':  ('A49183','695A59','393C47','C3B186','9C7967','AD998A'),
}


def panel(f,coords,colors):
    verts=[f.vert(p,c) for p,c in zip(coords,colors)]
    if len(verts)==4:
        f.quad(*verts)
    else:
        f.faces.append(tuple(verts))


def arch(f, cx, cy, z, r, thickness, near, far, edge, count=12):
    for j in range(count):
        a,b=(j*math.pi/count+.012,(j+1)*math.pi/count-.012)
        def p(t,radius,y):
            return (cx+math.cos(t)*radius,y,z+math.sin(t)*radius)
        panel(f,[p(a,r,cy),p(b,r,cy),p(b,r+thickness,cy),p(a,r+thickness,cy)],
              [edge,edge,near,near])
        panel(f,[p(a,r,cy),p(b,r,cy),p(b,r,cy+.055),p(a,r,cy+.055)],
              [edge,edge,far,far])


def disc(f,cx,cy,cz,rx,rz,top,bottom,n=24):
    center=f.vert((cx,cy,cz),bottom)
    ring=[]
    for i in range(n):
        a=math.tau*i/n
        ring.append(f.vert((cx+rx*math.cos(a),cy,cz+rz*math.sin(a)),
                           top if math.sin(a)>.05 else bottom))
    for i in range(n):
        f.tri(center,ring[i],ring[(i+1)%n])


def dressed_surround(f,pal):
    face,_,_,_,_,floor=pal
    half_width,full_height=1.55,3.58
    spring=2.70
    # Fit the rear bay of the original stone gate. A continuous mortar bed
    # behind the dressed stones closes the joints when viewed against the sky.
    def borders(angle,depth):
        co,si=math.cos(angle),math.sin(angle)
        dx,dz=1.164*co,.77*si
        scale=min(half_width/max(abs(dx),.0001),(full_height-spring)/max(si*.77,.0001))
        return ((dx,depth,spring+dz),(dx*scale,depth,spring+dz*scale))
    corner=math.atan((full_height-spring)*1.164/(half_width*.77))
    angles=sorted(set([j*math.pi/10 for j in range(11)]+[corner,math.pi-corner]))
    tones=('A6A394','B6B2A0','ADA799','B3AC99')
    for i,(a,b) in enumerate(zip(angles,angles[1:])):
        ai,ao=borders(a,-.014)
        bi,bo=borders(b,-.014)
        panel(f,[ai,bi,bo,ao],[floor,floor,face,face])
        ai,ao=borders(a+.003,-.030)
        bi,bo=borders(b-.003,-.030)
        panel(f,[ai,bi,bo,ao],[floor,floor,tones[i%4],tones[i%4]])
    for side in (-1,1):
        near=side*1.164
        far=side*half_width
        panel(f,[(near,-.014,0),(far,-.014,0),(far,-.014,spring),(near,-.014,spring)],
              [floor,face,face,floor])
        for j in range(5):
            lo=spring*j/5+.006
            hi=spring*(j+1)/5-.007
            panel(f,[(near,-.030,lo),(far,-.030,lo),(far,-.030,hi),(near,-.030,hi)],
                  [floor,tones[j%4],tones[j%4],floor])


def arrival(f, pal):
    face,dark,shadow,rim,metal,floor=pal
    dressed_surround(f,pal)
    # The room is physically shallow. The narrowing walls and rising floor
    # carry the eye inward from both sides of the curved planet approach.
    panel(f,[(-1.16,-.02,-.015),(1.16,-.02,-.015),(.64,.78,.25),(-.64,.78,.25)],
          [floor,floor,dark,dark])
    def vault(angle,back):
        radius,base,rise,depth=(.655,1.82,.53,.78) if back else (1.164,2.70,.77,-.018)
        return (radius*math.cos(angle),depth,base+rise*math.sin(angle))
    for j in range(12):
        a,b=math.pi*j/12,math.pi*(j+1)/12
        panel(f,[vault(a,False),vault(b,False),vault(b,True),vault(a,True)],
              [face,floor,shadow,shadow])
    # The crown is part of the same masonry vault as the side returns.
    # Exterior facades differ, so the inner lips stay within the opening.
    arch(f,0,.70,1.77,.51,.105,dark,shadow,metal,13)
    for side in (-1,1):
        for j in range(6):
            lo=j/6
            hi=(j+1)/6-.003
            near,back=side*1.164,side*.653
            panel(f,[(near,-.018,2.70*lo),(back,.79,.245+1.575*lo),
                     (back,.79,.245+1.575*hi),(near,-.018,2.70*hi)],
                  [face if j%3 else floor,dark,shadow,face])
        # The ends of individual fitted blocks catch the light on the reveal.
        for y,w,roof,foot in ((.20,.999,2.51,.065),(.54,.779,2.04,.177)):
            board(f,side*w,y,.085,.08,roof-foot,foot,dark,face)
        f.tube((side*1.14,-.015,.016),(side*.65,.77,.252),.024,.017,rim,5)
    panel(f,[(-.68,.80,.21),(.68,.80,.21),(.68,.80,2.42),(-.68,.80,2.42)],
          [dark,dark,shadow,shadow])
    # Shallow, progressively inset threshold pavers, with no raised gameplay step.
    for j in range(3):
        y=.19+j*.19
        w=1.15-.65*y
        z=.005+.305*y
        panel(f,[(-w,y,z),(w,y,z),(w-.035,y+.043,z+.014),(-w+.035,y+.043,z+.014)],
              [floor,floor,dark,dark])


def instruments(f, kind, p):
    face,dark,shadow,rim,metal,floor=p
    if kind=='balance':
        arch(f,0,.64,1.37,.49,.095,face,shadow,rim,11)
        f.tube((0,.57,.31),(0,.57,1.65),.050,.034,metal,8,rim)
        f.tube((-.45,.57,1.56),(.45,.57,1.69),.033,.033,rim,6)
        for s in (-1,1):
            x=s*.38
            top=1.624+s*.055
            for t in (-1,1):
                f.tube((x,.56,top),(x+t*.132,.55,top-.43),.007,.007,rim,4)
            panel(f,[(x-.14,.53,top-.43),(x+.14,.53,top-.43),
                     (x+.085,.52,top-.53),(x-.075,.52,top-.53)],[rim,rim,metal,metal])
    elif kind=='shadow':
        # A moonlit slot silhouettes the profile of an overlapping stone baffle.
        disc(f,.12,.768,1.42,.38,.54,'C0C8C5','738FAA')
        disc(f,.275,.752,1.38,.37,.51,'444B60','354153')
        for j,(x,h) in enumerate(((-.53,1.20),(-.40,.84),(.48,1.03))):
            board(f,x,.64,.083,.14,h,.23,dark,face)
    elif kind=='sift':
        arch(f,0,.656,1.4,.49,.072,face,shadow,rim,9)
        for j in range(6):
            x=(j-2.5)*.157
            f.tube((x,.63,.37),(x*.88,.63,1.76),.017,.015,metal,4,rim)
        for j in range(6):
            z=.46+j*.213
            f.tube((-.49,.592,z),(.49,.592,z),.020,.017,rim,5,metal)
        for x in (-.48,.48):
            board(f,x,.59,.074,.092,1.45,.34,dark,rim)
    elif kind=='water':
        # Two narrow sluice slots feed a channel recessed along the right wall.
        for x,h,w in ((.13,1.30,.14),(.34,1.54,.09)):
            panel(f,[(x-w/2,.743,.28),(x+w/2,.743,.28),(x+w/2,.743,h),(x-w/2,.743,h)],
                  ['528583','73A9A1','C2D4B8','89B3A8'])
            board(f,x,.695,w+.08,.095,.062,h,dark,face)
        for j in range(4):
            a,b=j/4,(j+1)/4
            def pt(t,offset): return (.20+t*.31+offset,.75*(1-t),.24*(1-t)+.023)
            panel(f,[pt(a,-.09),pt(b,-.12),pt(b,.08),pt(a,.06)],
                  ['749A96','6C9695','8CB3A6','60888B'])
        for x,h in ((-.50,1.34),(-.31,.94)):
            f.tube((x,.63,.24),(x+.06,.66,h),.109,.045,face,5,rim)
    elif kind=='fire':
        arch(f,0,.685,.93,.48,.165,face,shadow,metal,9)
        disc(f,0,.754,.90,.436,.432,'9F654C','DE9B55')
        for j in range(5):
            x=(j-2)*.15
            f.tube((x,.711,.51),(x,.711,1.32-abs(x)*.42),.031,.031,'544640',5,metal)
        board(f,0,.62,.96,.13,.119,.36,dark,face)
        board(f,0,.67,.54,.105,.066,1.60,dark,metal)
    else:
        for j,(lean,span,tone) in enumerate(((.21,.9,metal),(.15,1.01,face),
                    (.23,.82,'B78C73'),(.15,.94,dark),(.10,1.05,rim))):
            z=.40+j*.245
            x=-.54+j*.024
            panel(f,[(x,.694,z),(x+span,.694,z+lean),
                     (x+span-.03,.655,z+lean+.12),(x+.05,.655,z+.16)],
                  [tone,tone,dark,face])
        f.tube((-.28,.63,.54),(-.13,.63,1.61),.013,.018,shadow,5)


def studio(objects):
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new('Sky bounce')
    scene.world.color=(.35,.38,.40)
    target=Vector((0,.30,1.12))
    bpy.ops.object.camera_add(location=(1,-11,3.05))
    camera=bpy.context.object
    camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO'
    camera.data.ortho_scale=20.1
    scene.camera=camera
    for pos,energy,size in (((-3,-5,7),570,6),((6,-2,4),190,4)):
        bpy.ops.object.light_add(type='AREA',location=pos)
        light=bpy.context.object
        light.data.energy=energy
        light.data.size=size
        light.rotation_euler=(target-light.location).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='CYCLES'
    scene.cycles.samples=12
    scene.cycles.use_denoising=True
    scene.render.resolution_x,scene.render.resolution_y=1380,440
    scene.render.resolution_percentage=100
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]


objects=[]
for i,(kind,palette) in enumerate(PALETTES.items()):
    form=Form()
    arrival(form,palette)
    instruments(form,kind,palette)
    objects.append(form.export('Passage_'+kind,stone,((i-2.5)*3.2,0,0)))
studio(objects)
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'shrine-passages.blend'))
bpy.ops.export_scene.gltf(filepath=str(ROOT/'assets/models/adventure/shrine-passages-v01.glb'),
    export_format='GLB',use_selection=True,export_cameras=False,export_lights=False)
bpy.context.scene.render.filepath=str(ROOT/'reports/2026-12-03/landscape/passage-studio.png')
bpy.ops.render.render(write_still=True)
