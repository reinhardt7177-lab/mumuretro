"""Build Mumu's windbrushed field, field desk and folded survey sail in Blender."""

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector


SOURCE = Path(__file__).resolve().parent
PROJECT = SOURCE.parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0,str(SOURCE))
from studio_mesh import Form, board, material
TAU = math.tau
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0


plant_material = material("Field foliage | leaf and stem pigment", .87)
kit_material = material("Survey kit | dyed linen and rubbed oak", .78)
metal_material = material("Foundry | beaten bronze", .37, .53)


def blade(form, root, direction, width, reach, rise, lean, colors):
    start = Vector(root)
    outward = Vector((math.cos(direction), math.sin(direction), 0))
    side = Vector((-outward.y, outward.x, 0))
    up = Vector((0, 0, 1))
    root_index = form.vert(start, colors[0])
    sections = []
    for t, spread in ((.24, .82), (.65, 1.0)):
        c = start + outward*reach*t**1.55 + up*(rise*math.sin(t*math.pi*.59))
        c += side*(lean*t*t)
        sections.append([form.vert(c-side*width*spread,colors[1]),
                         form.vert(c+up*width*.42,colors[2]),
                         form.vert(c+side*width*spread,colors[1])])
    tip = form.vert(start+outward*reach+up*(rise*.91)+side*lean,colors[3])
    l,m,r = sections[0]
    form.tri(root_index,m,l)
    form.tri(root_index,r,m)
    n,o,p = sections[1]
    form.quad(l,m,o,n)
    form.quad(m,r,p,o)
    form.tri(n,o,tip)
    form.tri(o,p,tip)


def floret(form, center, radius, rotation):
    center = Vector(center)
    up = Vector((0,0,1))
    for j in range(5):
        ang = rotation + j*TAU/5
        out = Vector((math.cos(ang),math.sin(ang),0))
        side = Vector((-out.y,out.x,0))
        root = form.vert(center, "D6A343")
        l = form.vert(center+out*radius*.65-side*radius*.34+up*radius*.24, "EEE9C3")
        tip = form.vert(center+out*radius+up*radius*.36, "FFFADE")
        r = form.vert(center+out*radius*.65+side*radius*.34+up*radius*.24, "FFF7CE")
        form.quad(root,l,tip,r)


def meadow():
    blades = [("536137","748844","91A651","B1B562"),
              ("465D39","67834E","88A05F","A6B36E"),
              ("5C6637","829346","A0AB5D","C4BC78")]
    rng = random.Random(1203)
    for kind in range(4):
        grass = Form()
        count = (10, 12, 5, 6)[kind]
        for i in range(count):
            angle = rng.random()*TAU
            length = rng.uniform(.115,.29) if kind == 0 else rng.uniform(.13,.33)
            x,y = rng.uniform(-.10,.10),rng.uniform(-.065,.065)
            reach = rng.uniform(.07,.19)
            if kind == 1:
                angle = .8 + rng.uniform(-1.5,1.5)
            blade(grass,(x,y,0),angle,rng.uniform(.010,.022),reach,length,
                  rng.uniform(-.035,.065),blades[i%len(blades)])
        if kind == 2:
            for x,y,h,rx in ((-.05,.02,.29,.065),(.04,-.02,.23,-.05)):
                base = (x,y,0)
                joint = (x+rx*.28,y,h*.58)
                end = (x+rx,y+.022,h)
                grass.tube(base,joint,.008,.006,"5F7846",4)
                grass.tube(joint,end,.006,.004,"839356",4)
                floret(grass,end,.049,rng.random()*TAU)
        if kind == 3:
            for x,y,h in ((-.045,0,.37),(.05,.02,.30)):
                elbow = Vector((x+.04,y,h*.68))
                end = Vector((x+.13,y+.015,h))
                grass.tube((x,y,0), elbow,.006,.004,"83904D",4)
                grass.tube(elbow,end,.004,.002,"B69E58",4)
                for j in range(7):
                    pos = elbow.lerp(end,(j+.3)/7)
                    side = (-1 if j%2 else 1)
                    v = grass.vert(pos,"AF8947")
                    w = grass.vert(pos+Vector((-.004,side*.016,.010)),"D5AE5A")
                    p = grass.vert(pos+Vector((.018,side*.031,.042)),"E6C36E")
                    q = grass.vert(pos+Vector((.016,side*.012,.021)),"CF9947")
                    grass.quad(v,w,p,q)
        grass.export(("Windgrass","Bents","Chamomile","Oat")[kind],plant_material,(kind*.64,0,0))


def shrub():
    rng = random.Random(542)
    form = Form()
    distant = Form()
    for i in range(6):
        angle = i*2.39996+.2
        forward = Vector((math.cos(angle),math.sin(angle),0))
        cross = Vector((-forward.y,forward.x,0))
        root = forward*.034
        length, height = rng.uniform(.23,.41),rng.uniform(.23,.42)
        def on_stem(t):
            return root + forward*length*t + Vector((0,0,height*(1.5*t-.55*t*t)))
        # At distance one curved spray carries the span of this twig's six
        # leaves. Both forms follow the identical growth direction and height.
        top=on_stem(1)+forward*.018+Vector((0,0,.025))
        a=distant.vert(root-cross*.011,'746339')
        b=distant.vert(root+cross*.011,'97834E')
        c=distant.vert(top,'B0A263')
        distant.tri(a,b,c)
        for j,t in enumerate((.21,.46,.67)):
            spread=cross*(1 if (i+j)%2 else -1)
            a=distant.vert(on_stem(t),'667C43')
            b=distant.vert(on_stem(t+.26)+spread*.018,'899C50')
            c=distant.vert(on_stem(t+.27)+spread*(.119-.015*t)+Vector((0,0,.045)),'B7B267')
            distant.tri(a,b,c)
        twig=on_stem(1)
        # A twig is usually under a pixel in a planet view. A tapered strip
        # carries its silhouette into the leaf clusters without hidden sides.
        a=form.vert(root-cross*.010,"746339")
        b=form.vert(root+cross*.010,"97834E")
        c=form.vert(twig+cross*.003,"B2A463")
        d=form.vert(twig-cross*.003,"A19458")
        form.quad(a,b,c,d)
        for j in range(1,7):
            s = 1 if j%2 else -1
            t = j/8
            base = on_stem(t)
            orient = (forward*.55 + cross*s*.84).normalized()
            side = Vector((-orient.y,orient.x,0))
            length_leaf = (.12-.036*t)*rng.uniform(.76,1.2)
            mid = base + orient*length_leaf*.48 + Vector((0,0,.045))
            a = form.vert(base, "667C43")
            b = form.vert(mid-side*length_leaf*.23, "779444")
            d = form.vert(mid+side*length_leaf*.23+Vector((0,0,.013)), "A4AD60")
            e = form.vert(base+orient*length_leaf+Vector((0,0,.056)), "B9B46A")
            form.tri(a,b,e)
            form.tri(a,e,d)
    form.export("Waxmyrtle",plant_material,(0,-1,0))
    proxy=distant.export("WaxmyrtleDistance",plant_material,(-.9,-1,0))
    proxy.hide_render=True


def equipment():
    rack = Form()
    for x in (-.50,.50):
        for y in (-.17,.17):
            rack.tube((x*1.09,y*1.3,0),(x,y,.46),.038,.047,"6D5141",6,"98764C")
        rack.tube((x,-.28,.22),(x,.28,.22),.027,.027,"8C6B46",6)
    rack.tube((-.52,0,.17),(.52,0,.17),.032,.032,"685542",6)
    for j in range(4):
        y=(j-1.5)*.167
        board(rack,0,y,1.39,.158,.07,.425,"695141",("B39265","BCA077","AC875A","C0A079")[j])
    rack.export("SurveyRack",kit_material,(1.6,-1.1,0))
    sail = Form()
    # The keel runs along X. Five linen gores fold against the bound spars.
    for s in (-1,1):
        for panel in range(5):
            rows = []
            for ix,(xx,width,high) in enumerate(((-.62,.050,.060),(-.38,.12,.14),(.18,.21,.23),(.57,.23,.25))):
                row = []
                for j in range(3):
                    n=(panel+j*.5)/5
                    col=("497E79","719B8D","568A7D","D6AD68","8AA894")[panel]
                    z = .51+high*(1-n*.65)+(.019 if j==1 else -.007)
                    row.append(sail.vert((xx,s*width*n,z),col if j==1 else ("AAA178" if panel==3 else "4A7370")))
                rows.append(row)
            for prev,nxt in zip(rows,rows[1:]):
                sail.quad(prev[0],nxt[0],nxt[1],prev[1])
                sail.quad(prev[1],nxt[1],nxt[2],prev[2])
        sail.tube((-.64,s*.044,.54),(.59,s*.232,.61),.015,.023,"AB925C",7,"E1C286")
    sail.tube((-.64,0,.575),(.62,0,.757),.023,.024,"916C43",8,"D3AE6F")
    for j in range(6):
        xa=-.64+j*.028
        za=.575+(xa+.64)*.144
        sail.tube((xa,0,za),(xa+.023,0,za+.004),.030,.030,"9C473C",8,"BE6955")
    for x,y,z in ((-.26,.127,.67),(.30,.207,.72)):
        strap=[(x,-y,z-.095),(x,-y*.65,z-.030),(x,0,z+.031),(x,y*.65,z-.03),(x,y,z-.095)]
        for a,b in zip(strap,strap[1:]):
            sail.tube(a,b,.014,.014,"BC9765",6)
    sail.export("Stormfold",kit_material,(1.6,-1.1,0))


def bell():
    form = Form()
    # The striking rim turns back inside the mouth. The dark return prevents
    # the bell from looking like a solid copper plug from the path below.
    rings = []
    profile = [(0.018,0,"6C6952"),(.060,-.025,"988258"),(.117,-.070,"B49656"),
               (.139,-.12,"C8A567"),(.125,-.16,"A68C58"),(.135,-.43,"8D8661"),
               (.149,-.51,"9A8A54"),(.179,-.58,"B4995D"),(.200,-.605,"D3AD6A"),
               (.204,-.633,"DBB574"),(.173,-.637,"A1895D"),(.155,-.57,"715F44"),
               (.103,-.32,"665E45"),(.070,-.15,"544D3B")]
    sides = 24
    for radius,z,tone in profile:
        ring=[]
        for i in range(sides):
            a=TAU*i/sides
            patina = "778875" if z<-.17 and z>-.57 and (i*11)%17 in (1,2,4) else tone
            ring.append(form.vert((radius*math.cos(a),radius*math.sin(a),z),patina))
        rings.append(ring)
    for upper,lower in zip(rings,rings[1:]):
        for i in range(sides):
            j=(i+1)%sides
            form.quad(upper[i],lower[i],lower[j],upper[j])
    form.tube((0,0,-.13),(0,0,-.71),.013,.014,"5C5947",6)
    # Flat triangular wind-catcher hung from the clapper.
    a=form.vert((0,0,-.665),"A69B69")
    b=form.vert((-.062,.002,-.75),"91A68F")
    c=form.vert((-.014,.019,-.827),"659588")
    d=form.vert((.075,.001,-.74),"B9BC8C")
    e=form.vert((0,-.03,-.75),"8BB3A2")
    for p,q in ((a,b),(b,c),(c,d),(d,a)):
        form.tri(p,q,e)
    form.export("RidgeBell",metal_material,(3.05,-.86,.91),smooth=True)


def pennon(name,warm,display):
    form=Form()
    grid=[]
    panel_count,row_count=19,6
    for i in range(panel_count+1):
        u=i/panel_count
        strip=[]
        for j in range(row_count+1):
            v=j/row_count
            # A split fly and broad binding at the hoist give each silhouette
            # a readable construction even while reduced motion freezes it.
            notch=(1-abs(v*2-1))*u**7
            x=u-.15*notch
            z=(v-.5)*(.65-.39*u)-.14*u*u
            depth=.065*math.sin(u*5.4+v*.8)*u
            if i==0: tone='B18450'
            elif j==0 or j==row_count: tone='E3C995' if warm else 'A3C2A4'
            elif i<=2: tone='A29766' if warm else 'C5AD76'
            elif abs((u-.43)/.19)+abs((v-.5)/.42)<1:
                tone='F2D299' if warm else 'DECF9F'
            elif abs((u-.43)/.245)+abs((v-.5)/.52)<1:
                tone='B07435' if warm else '54877F'
            else:
                tone=('DCA64D' if j%3 else 'E5B45C') if warm else ('65A99E' if j%3 else '79B7A6')
            strip.append(form.vert((x,depth,z),tone))
        grid.append(strip)
    for a,b in zip(grid,grid[1:]):
        for j in range(row_count):
            form.quad(a[j],b[j],b[j+1],a[j+1])
    obj=form.export(name,kit_material,display,smooth=True)
    for loop in obj.data.loops:
        i,j=divmod(loop.vertex_index,row_count+1)
        obj.data.uv_layers.active.data[loop.index].uv=(i/panel_count,j/row_count)


def prepare_studio():
    # The rendering set is outside the game export, in its own collection.
    specimens=list(bpy.context.scene.objects)
    studio=bpy.data.collections.new("Studio | render only")
    bpy.context.scene.collection.children.link(studio)
    def studio_only(obj):
        for collection in list(obj.users_collection):
            collection.objects.unlink(obj)
        studio.objects.link(obj)
    focus=Vector((1.18,-.55,.21))
    bpy.ops.object.camera_add(location=(3.1,-4.9,2.5))
    camera=bpy.context.object
    camera.rotation_euler=(focus-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO'
    camera.data.ortho_scale=4.15
    studio_only(camera)
    bpy.context.scene.camera=camera
    for pos,energy,size,color in [((1,-1,4),120,4,(1,.91,.78)),
                                  ((-1,2,2),110,3,(.80,.89,1))]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        light=bpy.context.object
        light.data.energy=energy
        light.data.shape='DISK'
        light.data.size=size
        light.data.color=color
        light.rotation_euler=(focus-light.location).to_track_quat('-Z','Y').to_euler()
        studio_only(light)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.014))
    floor=bpy.context.object
    floor.name='Specimen table | studio only'
    background=bpy.data.materials.new('Specimen table | slate')
    background.use_nodes=True
    background.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.17,.215,.192,1)
    background.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.91
    floor.data.materials.append(background)
    studio_only(floor)
    scene=bpy.context.scene
    scene.world.color=(.31,.33,.30)
    scene.render.engine='CYCLES'
    scene.cycles.samples=12
    scene.cycles.use_denoising=True
    scene.render.resolution_x,scene.render.resolution_y=1024,560
    scene.render.resolution_percentage=100
    for obj in bpy.context.selected_objects:
        obj.select_set(False)
    for obj in specimens:
        obj.select_set(True)
    bpy.context.view_layer.objects.active=specimens[0]
    for name in ('fieldwork-bark-v01.jpg','fieldwork-ground-v01.png','fieldwork-canopy-v01.png'):
        image_path=PROJECT/'assets/textures'/name
        if image_path.exists():
            image=bpy.data.images.load(str(image_path))
            image.pack()
            image.filepath="//../../../assets/textures/"+name
            image.use_fake_user=True


meadow()
shrub()
equipment()
bell()
pennon('OchrePennon',True,(.38,.69,.69))
pennon('ReedPennon',False,(1.40,.69,.55))
bpy.context.scene.world = bpy.data.worlds.new("Field daylight")
prepare_studio()
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/"wayfarer-fieldwork.blend"),relative_remap=False)
bpy.ops.export_scene.gltf(filepath=str(PROJECT/"assets/models/adventure/wayfarer-fieldwork-v01.glb"),
    export_format="GLB", use_selection=True, export_yup=True, export_extras=False, export_materials="EXPORT",
    export_cameras=False, export_lights=False)
bpy.context.scene.render.filepath=str(PROJECT/'reports/2026-12-03/landscape/fieldwork-studio.png')
bpy.ops.render.render(write_still=True)
