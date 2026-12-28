"""Bind the measured Sky Navigator to the live 24-joint player.

Run in Blender 5.2 with -- <fitting directory> <target directory>. Read only
from sky-navigator-v03.blend, result.blend and haired.blend. The fitted
illustration is 2 m high. The old player's shoes, gloves and sockets define
the live scale and the eye/neck placement, not the height of the cap.
"""
from pathlib import Path
import json
import sys
import math
import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0,str(Path(__file__).resolve().parent))
from navigator_complexion import project_face
from navigator_clothes import make_garments
from navigator_pack import chart_roll
from navigator_headwear import seat, sweep_locks, tailor, optic_profile
args = sys.argv[sys.argv.index('--')+1:]
fit, out = [Path(a).resolve() for a in args[:2]]
out.mkdir(exist_ok=True, parents=True)
marks = json.loads((fit/'marks.json').read_text(encoding='utf-8-sig'))
model = json.loads((fit/'model.json').read_text(encoding='utf-8-sig'))
bp = bpy.ops
bp.wm.open_mainfile(filepath=str(ROOT/'art/sky-navigator/sky-navigator-v03.blend'),
                    load_ui=False, use_scripts=False)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
rig = next(o for o in scene.objects if o.type == 'ARMATURE')
base, kit = [bpy.data.objects[k] for k in ('Navigator body', 'Navigator parts')]
old_mw = base.matrix_world.copy()
to_object = old_mw.inverted()
unit = 2/(marks['xyz']['sole'][2]-marks['views']['front']['points']['crown'][1])
chin = model['points']['chin'][2]
# The scaled-down illustration has its own metres. Convert to the existing
# mesh coordinates before writing the same armature modifier to each piece.
align = (Matrix.Translation((.003,-.012,1.213)) @ Matrix.Diagonal((1.164,1.166,1.133,1.))
         @ Matrix.Translation((0.,0.,-chin)))
ready = [rig, base]
print('Source',fit,'armature',rig.name,len(rig.data.bones),'bones',flush=True)
for bone in ['Head', 'neck', 'RightHand', 'LeftHand', 'Spine01', 'Spine02']:
    assert bone in rig.data.bones, bone


def omit(ob, indices):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in indices], context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.update()


def simple(n):
    return min(1., max(0., n))


def smooth(a, b, x):
    u = simple((x-a)/(b-a))
    return u*u*(3-2*u)


def fall(point, center, rx, rz):
    return math.exp(-((point.x-center.x)/rx)**2-((point.z-center.z)/rz)**2)


def triangle_count(ob):
    return sum(len(p.vertices)-2 for p in ob.data.polygons)


def reduce_mesh(ob, limit):
    before = triangle_count(ob)
    if before <= limit:
        return
    mod = ob.modifiers.new('Web silhouette', 'DECIMATE')
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = limit/before
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = ob
    bp.object.modifier_apply(modifier=mod.name)
    # Collapsing a tight curl can leave a duplicate polygon on the UV seam.
    # Resolve it before assigning any morph indices, never at export time.
    if ob.data.validate(verbose=True):
        print('Validated reduced topology', ob.name, flush=True)
    ob.data.update()


def append_objects(src, accept):
    with bpy.data.libraries.load(str(src),link=False) as (data, dst):
        names = [name for name in data.objects if accept(name)]
        dst.objects = names.copy()
    result = {}
    for key, ob in zip(names, dst.objects):
        assert ob and ob.type == 'MESH', key
        scene.collection.objects.link(ob)
        result[key] = ob
    bpy.context.view_layer.update()
    return result


def point(name):
    return Vector(model['points'][name])


def bind(obj, name, neck=False):
    obj.name = name
    obj.data.name = name
    # Measurements and morphs use the same source, including UV seams.
    obj.data.transform(to_object @ align @ obj.matrix_world, shape_keys=True)
    obj.parent = base.parent
    obj.matrix_world = old_mw
    obj.vertex_groups.clear()
    head = obj.vertex_groups.new(name='Head')
    head.add(list(range(len(obj.data.vertices))), 1., 'REPLACE')
    if neck:
        collar = obj.vertex_groups.new(name='neck')
        for vert in obj.data.vertices:
            v = old_mw @ vert.co
            weight = smooth(1.245, 1.178, v.z) * smooth(-.088, -.052, v.y)
            if weight > 0:
                head.add([vert.index], 1-weight, 'REPLACE')
                collar.add([vert.index], weight, 'REPLACE')
    obj.modifiers.new('Armature', 'ARMATURE').object = rig
    ready.append(obj)
    print(name, len(obj.data.vertices), 'vertices', triangle_count(obj), 'triangles',flush=True)


def texture(obj, width, name, rough):
    mat = obj.active_material
    mat.name = name
    bs = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Specular IOR Level'].default_value = .1
    tex = next(n.image for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE')
    assert tex.packed_file, 'Missing packed map for '+name
    if tex.size[0] > width:
        tex.scale(width, width)
        tex.update()
        tex.pack()
    tex.name = name+' atlas'


def key(obj, name, delta, signed=False):
    if not obj.data.shape_keys:
        obj.shape_key_add(name='Basis',from_mix=False)
    shape = obj.shape_key_add(name=name,from_mix=False)
    if signed:
        shape.slider_min = -1.
    for i, v in enumerate(obj.data.vertices):
        shape.data[i].co = v.co + delta(v.co,i)


# Preserve the hip socket and travel-kit name for both generations. Only
# the staging copy of the old hat and pack is discarded during export.
kit.name = 'v03 kit reference'


# The source may contain suffixes from Blender's duplicate naming.
def role(n):
    return n.split('.')[0]


extras = {n for n in model['groups']['keep'] if role(n) in ('Cap','Optic','Harness')}
wanted = ['skin','eye','hair','cap','visor']
clothes = {'coat','cape','trousers','sole','leather','scarf','Waist.Square','Waist.Pin','Rose.Mantle','Rose.Chest'}
fitted = append_objects(fit/'result.blend', lambda n: role(n) in wanted or n in extras or n in clothes)
plates = {role(n):o for n,o in fitted.items() if role(n) in wanted}
assert set(plates)==set(wanted) and extras <= set(fitted), (list(fitted),list(extras-set(fitted)))


def corneas():
    # The static artist mesh has a 61 by 27 grid between the measured
    # upper and lower rims. Use the exact same arcs for paint and motion.
    guide=append_objects(fit/'haired.blend',lambda n:n in ('eye_l','eye_r'))
    return {side:np.array([tuple(v.co) for v in part.data.vertices],float).reshape(27,61,3)
            for side,part in guide.items()}


def expressions(samples):
    head = plates['skin']
    # The skin paint atlas includes fingers. Keep the continuous head, ears
    # and neck above the chest, then remove redundant interior faces.
    omit(head,[v.index for v in head.data.vertices if v.co.z<chin-.115])
    border=project_face(head,samples,point('mouth'),reduce_mesh)
    # The illustrated head has a different scale from the travel coat.
    # Blend back to the coat's neck diameter below the jaw, or the bottom
    # of the neck rises through the shirt when the spine turns to aim.
    for v in head.data.vertices:
        t = smooth(chin+.004,chin-.079,v.co.z)
        v.co.x *= 1-.47*t
        v.co.y = (1-.50*t)*v.co.y+.007*t
    head.data.update()
    texture(head,2048,'Mariner complexion',.78)
    smile_corners = [point('mouth_l'),point('mouth_r')]
    cheeks = [point('eye_l'),point('eye_r')]
    brows = [point('brow_l'),point('brow_r')]
    mid = point('mouth')

    def smile(p,_):
        f = smooth(-.014,-.057,p.y)
        corner = max(fall(p,c,.021,.019) for c in smile_corners)
        cheek = max(fall(p,e+Vector((0,0,-.028)),.03,.019) for e in cheeks)
        center = fall(p,mid,.025,.017)
        s = 1 if p.x>0 else -1
        return Vector((.0023*s*corner,-.0018*cheek,.0048*corner-.0005*center+.0018*cheek))*f

    def engage(p,_):
        f = smooth(-.031,-.081,p.y)
        corner = max(fall(p,c,.023,.022) for c in smile_corners)
        inner = max(fall(p,c,.026,.016) for c in (point('brow_l_in'),point('brow_r_in')))
        brow = max(fall(p,c,.032,.016) for c in brows)
        center = fall(p,mid,.027,.014)
        s = 1 if p.x>0 else -1
        return Vector((-s*(.004*inner+.003*corner),-.001*brow,
                       -.008*inner+.0016*brow-.0066*corner+.0015*center))*f

    key(head,'Smile',smile)
    key(head,'Engage',engage)
    bind(head,'MarinerFace',True)

    locks = plates['hair']
    tailor(plates)
    seat(plates,fitted,extras,unit)
    sweep_locks(plates,unit)
    reduce_mesh(locks,18700)
    texture(locks,1536,'Mariner chestnut',.73)

    def draft(p,_):
        reach = smooth(.065,.172,abs(p.x))
        loose = smooth(chin+.205,chin+.045,p.z)
        back = smooth(.012,.135,p.y)
        f = min(1,loose*(.95*reach+.45*back+.11))
        return Vector((p.x*.041, .008+.024*back, .004+.026*reach))*f

    key(locks,'Drift',draft)
    bind(locks,'MarinerHair')
    for piece, name, limit, size in [('cap','MarinerCap',3420,1024),('visor','MarinerPeak',944,768)]:
        panel = plates[piece]
        reduce_mesh(panel,limit)
        texture(panel,size,name+' wool',.88)
        bind(panel,name)
    return border


def vertex_object(name,vertices,faces,colors,rough,metal=0.):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices,[],faces)
    data.update()
    for p in data.polygons:
        p.use_smooth=True
    col = data.color_attributes.new('Color','FLOAT_COLOR','POINT')
    col.data.foreach_set('color',np.array(colors,dtype='f').reshape(-1))
    mat = bpy.data.materials.new(name+' dye')
    mat.use_nodes=True
    tree = mat.node_tree
    shader = next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
    attr=tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name=col.name
    tree.links.new(attr.outputs[0],shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value=rough
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Specular IOR Level'].default_value=.23
    data.materials.append(mat)
    ob = bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    return ob


def linear(c):
    return tuple(((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in c)+(1.,)


def headgear():
    # One draw for brass, hide, thread and the small lenses. Keep a band
    # of sky reflection in the glass even when the area has no cubemap.
    vs,faces,colors,finish=[],[],[],[]
    for name in sorted(extras):
        ob=fitted[name]
        mat=ob.active_material
        c=list(mat.diffuse_color)
        if name.startswith('Cap.Seam'):
            # Already picked up by the wool atlas at gameplay distance.
            continue
        if optic_profile(name,ob):
            pass
        elif name.startswith('Optic.'):
            reduce_mesh(ob,max(72,round(triangle_count(ob)*.4)))
        elif name.startswith('Cap.Sweatband'):
            reduce_mesh(ob,356)
        else:
            reduce_mesh(ob,max(28,round(triangle_count(ob)*.34)))
        off=len(vs)
        glass=name.startswith('Optic.Sky')
        metal=mat.metallic>.3 or any(k in mat.name for k in ('brass','Polished','shoulder'))
        finish.extend([1. if glass else .5 if metal else 0.]*len(ob.data.vertices))
        faces.extend([off+i for i in f.vertices] for f in ob.data.polygons)
        for v in ob.data.vertices:
            vs.append(tuple(ob.matrix_world@v.co))
            n=v.normal
            if glass:
                horizon = smooth(.23,.82,n.z)
                # A smoke-coloured base under the moving sky reflection.
                colors.append(linear((.148+.08*horizon,.175+.14*horizon,
                                      .238+.16*horizon)))
            else:
                light=1.+.13*n.z-.06*n.x
                if metal:
                    light+=.32*math.exp(-((n.z-.69)/.18)**2)-.22*smooth(-.2,-.8,n.z)
                colors.append(tuple(min(1.,x*light) for x in c[:3])+(1.,))
    gear=vertex_object('MarinerHardware',vs,faces,colors,.45,.19)
    # A single draw can carry three distinct finishes. Identical U on
    # every corner of a connected part avoids thresholding colour or light.
    uv=gear.data.uv_layers.new(name='Leather_Brass_Glass')
    for loop in gear.data.loops:
        uv.data[loop.index].uv=(finish[loop.vertex_index],.5)
    bind(gear,'MarinerHardware')


def eyes_and_lids(samples,border):
    lids, shut, faces, colors = [],[],[],[]
    for side,coords in samples.items():
        def surface(i, t, bias):
            a=simple(t)*26
            b=min(25,int(a))
            p=Vector(coords[b,i]*(1-(a-b))+coords[b+1,i]*(a-b))
            p.y-=unit*bias
            return p

        def add_strip(rows, lower=False):
            for j in range(len(rows)-1):
                for k in range(len(rows[j])-1):
                    q=[rows[j][k],rows[j+1][k],rows[j+1][k+1],rows[j][k+1]]
                    faces.append(q[::-1] if lower else q)

        # The liner lives on the edge of the moving upper lid. The
        # expression atlas carries neutral skin directly underneath.
        for lower in (False,True):
            sign=-1 if lower else 1
            rows=[]
            for j in range(10):
                t=j/9
                row=[]
                for i in range(0,61,2):
                    s=i/30-1
                    mid=.66+.068*(1-s*s)
                    edge=1. if lower else 0.
                    v=edge+sign*.019*t
                    w=edge+(mid+sign*.024-edge)*t
                    lean=1-s*s
                    # Wrap behind the last corneal sample in exact profile.
                    cover=.18-.4*max(0,1-lean*6)**2+lean*t*(.89 if lower else 1.48)
                    av=surface(i,v,cover)
                    bv=surface(i,w,cover)
                    av.z+=sign*(1-t)*unit*.83
                    bv.z+=sign*(1-t)*unit*.83
                    offset=(.39 if s>0 else -.39)*s*s*unit
                    av.x+=offset
                    bv.x+=offset
                    row.append(len(lids))
                    lids.append(av)
                    shut.append(bv)
                    brow,cheek=border[side]
                    # Keep the lower lip of the blink slightly warm. A small
                    # pool of light rolls down the lid above the moving crease.
                    dome=(.65*brow[i]+.35*cheek[i])
                    if lower:
                        local=cheek[i]*(1-.78*t)+dome*.78*t
                        local=local*(1-.08*t*t*np.array([.4,.74,1.]))
                    else:
                        k=math.sin(t*math.pi)
                        local=brow[i]*(1-t)+dome*t
                        local=local+k*lean*np.array([.096,.062,.039])
                        local=local*(1-.096*t**6*np.array([.42,.8,1.]))
                    colors.append(linear(np.clip(local,0.,1.)))
                rows.append(row)
            add_strip(rows,lower)
        # A curved, tapered lash rolls from the upper rim to the lower
        # third of the cornea. End the dark strip at the two canthi.
        rows=[]
        for j in (0,1,2):
            row=[]
            for i in range(0,61):
                s=i/30-1
                outer=-s if side=='eye_l' else s
                taper=max(0,1-s*s)**.32
                a=surface(i,.022,.48+1.65*(1-s*s))
                b=surface(i,.664+.068*(1-s*s),.55+1.79*(1-s*s))
                # The outer corner recedes along the side of the face.
                # Carry the line around the fold, clear of its soft margin.
                shift=.52*s**3*unit
                a.x+=shift
                b.x+=shift
                b.y-=.53*s**4*unit
                a.y-=.26*s**4*unit
                a.z+=(1.18-j)*taper*unit*(1.36+.62*outer)
                b.z+=(.95-j)*taper*unit*(.98+.33*outer)
                row.append(len(lids))
                lids.append(a)
                shut.append(b)
                colors.append(linear((.15,.073,.052) if j else (.26,.132,.085)))
            rows.append(row)
        add_strip(rows)
    eyelids=vertex_object('MarinerLids',lids,faces,colors,.82)
    key(eyelids,'Blink',lambda p,i:shut[i]-p)
    bind(eyelids,'MarinerLids')
    eyes=plates['eye']
    reduce_mesh(eyes,2350)
    texture(eyes,512,'Mariner amber',.49)
    def glance(p,_):
        g=samples['eye_l' if p.x<0 else 'eye_r']
        X=g[0,:,0]
        z_hi=np.interp(p.x,X,g[0,:,2])
        z_lo=np.interp(p.x,X,g[-1,:,2])
        f=simple((p.x-X[0])/(X[-1]-X[0]))
        v=simple((p.z-z_lo)/max(1e-6,z_hi-z_lo))
        # Slide the iris along the globe while both corners stay fixed.
        dx=.0068*math.sin(math.pi*f)**1.4*math.sin(math.pi*v)**.7
        row=min(26,round((1-v)*26))
        yy=np.interp(p.x+dx,X,g[row,:,1])-np.interp(p.x,X,g[row,:,1])
        return Vector((dx,yy,0))
    key(eyes,'Glance',glance,True)
    bind(eyes,'MarinerEyes')


eye_grids=corneas()
rim_colors=expressions(eye_grids)
headgear()
eyes_and_lids(eye_grids,rim_colors)
make_garments(fitted,rig,base,old_mw,ready,omit,reduce_mesh,vertex_object)
chart_roll(rig,base,old_mw,ready,vertex_object)
# Only discard the imported staging copies in this new file.
for o in list(scene.objects):
    if o not in ready and o.type=='MESH':
        bpy.data.objects.remove(o,do_unlink=True)
bp.object.select_all(action='DESELECT')
for obj in ready:
    obj.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.context.view_layer.update()
print('Final triangles',sum(triangle_count(o) for o in ready if o.type=='MESH'))
assert all(tex.packed_file for o in ready if o.type=='MESH' for mat in o.data.materials
           for tex in [n.image for n in mat.node_tree.nodes if n.type=='TEX_IMAGE' and n.image])
bp.wm.save_as_mainfile(filepath=str(out/'sky-navigator-v04.blend'),compress=True)
bp.export_scene.gltf(filepath=str(out/'navigator-v04.glb'),export_format='GLB',
                     use_selection=True,export_animations=False,export_apply=False,
                     export_skins=True,export_morph=True,export_morph_normal=False,
                     export_vertex_color='ACTIVE',export_yup=True,
                     export_image_format='JPEG',export_jpeg_quality=91)
print('Web model',out, (out/'navigator-v04.glb').stat().st_size, 'bytes')
