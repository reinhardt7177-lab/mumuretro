"""Turn the journal poses into editable stills on the real Blender rig.

Run with Blender 5.2, -- <directory with sky-navigator-v04.blend> <capture.json>.
The source rig and game assets are read-only. Frame numbers are pose selectors,
not a motion clip. Only studio copies of the static hands are masked.
"""
from pathlib import Path
import json
import math
import sys
import numpy as np
import bpy
from mathutils import Matrix, Vector

directory, capture = [Path(x).resolve() for x in sys.argv[sys.argv.index('--')+1:][:2]]
data = json.loads(capture.read_text(encoding='utf-8'))
frames = data['frames']
assert len(frames) == 4
output = directory/'sky-navigator-studio-v04.blend'
assert not output.exists(), 'Use an empty staging directory for this studio'
bpy.ops.wm.open_mainfile(filepath=str(directory/'sky-navigator-v04.blend'),
                         load_ui=False, use_scripts=False)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, len(frames)
rig = next(o for o in scene.objects if o.type=='ARMATURE')
rig.animation_data_clear()
rig.data.pose_position = 'POSE'
rig.show_in_front = False
to_z = Matrix.Rotation(math.pi/2, 4, 'X')
to_y = to_z.inverted()
view = bpy.context.view_layer
groups = {}
materials = {}
titles = ['탐험', '달빛검', '별총', '별꽃']


def collection(name):
    if name not in groups:
        groups[name] = bpy.data.collections.new(name)
        scene.collection.children.link(groups[name])
    return groups[name]


def transform(values):
    # Three.js serializes matrices in column-major order.
    return Matrix([values[i:i+4] for i in range(0,16,4)]).transposed()


def axes(values):
    return to_z @ transform(values) @ to_y


def point(p):
    return (p[0], -p[2], p[1])


def motion(o, index):
    for key in ('location', 'rotation_quaternion', 'scale'):
        o.keyframe_insert(data_path=key, frame=index)


def bind_pose(pose, index):
    space = rig.matrix_world
    targets = {}
    for name, sample in pose['joints'].items():
        rest = axes(sample['rest'])
        moved = axes(sample['posed'])
        delta = space.inverted() @ moved @ rest.inverted() @ space
        targets[name] = delta @ rig.data.bones[name].matrix_local
    for name, target in targets.items():
        b = rig.pose.bones[name]
        b.rotation_mode = 'QUATERNION'
        settings = {}
        if b.parent:
            settings = dict(parent_matrix=targets[b.parent.name],
                            parent_matrix_local=b.parent.bone.matrix_local)
        b.matrix_basis = b.bone.convert_local_to_pose(target, b.bone.matrix_local,
                                                     invert=True, **settings)
        motion(b,index)
    for obj in scene.objects:
        if not obj.name.startswith('Mariner') or obj.type!='MESH':
            continue
        keys = obj.data.shape_keys
        if not keys:
            continue
        for name, value in pose['weights'].items():
            if name in keys.key_blocks:
                key = keys.key_blocks[name]
                key.value = value
                key.keyframe_insert('value',frame=index)


def studio_hands():
    # The new sleeves have their own weights. Only the optional legacy
    # hands remain in the old body mesh. Keep them in the studio, hidden.
    assert data['handBase']==0 and bpy.data.objects.get('MarinerForearms')
    original = bpy.data.objects['Navigator body']
    original.hide_viewport = original.hide_render = True


def make_sockets():
    """Record the evaluated Blender bone frames, including each tail offset."""
    anchors = {}
    for name in ('Spine02', 'RightHand', 'LeftHand'):
        mount=bpy.data.objects.new('Pivot · '+name,None)
        collection('Attachments').objects.link(mount)
        mount.empty_display_type='PLAIN_AXES'
        mount.empty_display_size=.01
        mount.parent=rig
        mount.parent_type='BONE'
        mount.parent_bone=name
        anchors[name]=(mount,{})
    for index in range(1,len(frames)+1):
        scene.frame_set(index)
        view.update()
        for mount,relative in anchors.values():
            relative[index]=mount.matrix_world.inverted()
    return anchors


def port(part):
    if part['group'] in ('Silk','Travel kit'):
        return 'Spine02'
    if part['group']=='Gloves' and part['name'].endswith('Left'):
        return 'LeftHand'
    return 'RightHand'


def ribbon_material(tree,shader):
    """Woven thread and star in ribbon UV space. Matches src/v2/breeze.js."""
    width,height=144,896
    v,u=np.mgrid[:height,:width].astype('f')
    u=(u+.5)/width
    v=(v+.5)/height
    def smooth(a,b,x):
        t=np.clip((x-a)/(b-a),0.,1.)
        return t*t*(3-2*t)
    def line(x,half,softness):
        return 1-smooth(half-softness,half+softness,np.abs(x))
    edge=np.abs(u-.5)
    fold=.8+.11*np.cos(10.4*u+2.5*v)+.065*np.sin(22*u-3*v)
    fold+=.1*smooth(.31,.44,edge)-.08*smooth(.45,.5,edge)
    field=np.array([.7084,.0382,.0116],dtype='f')*(fold*(.66+.34*smooth(0,.27,v)))[:,:,None]
    gold=np.array([.66,.29,.058]) + fold[:,:,None]*np.array([.34,.44,.227])
    dash=line(edge-.39,.01,.004)*smooth(.1,.48,np.abs((v*32)%1-.5))
    selvage=line(edge-.4555,.0235,.0038)
    rose=4.4*np.abs(v-.766)
    diamond=line(edge+rose-.278,.025,.006)
    compass=np.minimum(edge,rose)+.29*np.maximum(edge,rose)
    symbol=line(compass,.055,.005)
    trim=np.maximum.reduce([.62*dash,selvage,line(v-.9,.009,.0015),diamond,symbol])
    rgba=np.ones((height,width,4),dtype='f')
    rgba[:,:,:3]=field+(gold-field)*trim[:,:,None]
    image=bpy.data.images.new('Silk · compass and hem',width,height,alpha=False)
    image.pixels.foreach_set(rgba.ravel())
    image.update()
    image.pack()
    sample=tree.nodes.new('ShaderNodeTexImage')
    sample.image=image
    sample.location=(-450,-165)
    tree.nodes.active=sample
    tree.links.new(sample.outputs[0],shader.inputs['Base Color'])
    shader.inputs['Sheen Weight'].default_value=.18
    shader.inputs['Metallic'].default_value=.0


def coating(group):
    if group not in materials:
        mat = bpy.data.materials.new('Studio · '+group)
        mat.use_nodes = True
        tree = mat.node_tree
        node = tree.nodes.get('Principled BSDF')
        color = tree.nodes.new('ShaderNodeVertexColor')
        color.layer_name='Pigment'
        color.location=(-485,150)
        tree.links.new(color.outputs['Color'],node.inputs['Base Color'])
        node.inputs['Roughness'].default_value=.66
        node.inputs['Metallic'].default_value=.045
        if group in ('Sabre','Pistol','Bloom'):
            # Opaque vertex alpha stores the metal / stone finish in armory.js.
            def finish(target,y,lo,hi,start,end):
                ramp=tree.nodes.new('ShaderNodeMapRange')
                ramp.interpolation_type='SMOOTHSTEP'
                ramp.location=(-265,y)
                ramp.label=target
                for key,value in zip(('From Min','From Max','To Min','To Max'),(lo,hi,start,end)):
                    ramp.inputs[key].default_value=value
                tree.links.new(color.outputs['Alpha'],ramp.inputs['Value'])
                tree.links.new(ramp.outputs[0],node.inputs[target])
            finish('Metallic',-40,.82,.97,.09,.65)
            finish('Roughness',-365,.19,.78,.69,.26)
            tree.links.new(color.outputs['Color'],node.inputs['Emission Color'])
            node.inputs['Emission Strength'].default_value=.27 if group=='Bloom' else .074
        if group=='Silk':
            ribbon_material(tree,node)
        materials[group] = mat
    return materials[group]


def make_prop(part, states):
    name = part['name']
    mesh = bpy.data.meshes.new(name)
    triangles = part['triangles']
    faces = [triangles[i:i+3] for i in range(0,len(triangles),3)]
    mesh.from_pydata([point(p) for p in part['points']],[],faces)
    mesh.update()
    if 'uv' in part:
        uv=mesh.uv_layers.new(name='Woven hem')
        for loop in mesh.loops:
            uv.data[loop.index].uv=part['uv'][loop.vertex_index]
    if 'normals' in part:
        mesh.normals_split_custom_set_from_vertices([point(v) for v in part['normals']])
    if part['group']!='Gloves':
        for f in mesh.polygons:
            f.use_smooth=True
    mesh.materials.append(coating(part['group']))
    colors = part['colors'] if 'colors' in part else [part['color']]*len(mesh.vertices)
    assert len(colors)==len(mesh.vertices)
    attr = mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    glaze=part.get('finish')
    for i,(entry,c) in enumerate(zip(attr.data, colors)):
        entry.color=tuple(c[:3])+(glaze[i] if glaze else 1.,)
    obj=bpy.data.objects.new(name,mesh)
    collection(part['group']).objects.link(obj)
    pivot,inv=anchors[port(part)]
    obj.parent=pivot
    obj.rotation_mode='QUATERNION'
    glove=part['group']=='Gloves'
    if glove:
        for f in mesh.polygons:
            f.use_smooth=True
        obj.shape_key_add(name='Basis')
        for index,state in states.items():
            if index==1:
                continue
            key=obj.shape_key_add(name=titles[index-1],from_mix=False)
            for q,p in zip(key.data,state['points']):
                q.co=point(p)
            for j in range(1,5):
                key.value=float(j==index)
                key.keyframe_insert('value',frame=j)
    for index in range(1,5):
        state=states.get(index)
        if len(states)<4:
            obj.hide_render=obj.hide_viewport=state is None
            obj.keyframe_insert('hide_render',frame=index)
            obj.keyframe_insert('hide_viewport',frame=index)
        if state:
            obj.matrix_basis=inv[index] @ axes(state['world'])
            motion(obj,index)
    return obj


def witnesses(pose):
    from mathutils.kdtree import KDTree
    from collections import defaultdict
    result=defaultdict(list)
    bindings={}
    for name, x, y, z, *_ in pose['reference']:
        ob=bpy.data.objects[name]
        if name not in bindings:
            tree=KDTree(len(ob.data.vertices))
            for v in ob.data.vertices:
                tree.insert(ob.matrix_world @ v.co,v.index)
            tree.balance()
            bindings[name]=tree
        _,vertex,error=bindings[name].find(Vector((x,-z,y)))
        assert error<.00005, (name,vertex,error)
        result[name].append(vertex)
    return result


def inspect(pose, links, props):
    """Measure evaluated skin, not just the rig's undeformed vertices."""
    from collections import Counter
    graph=bpy.context.evaluated_depsgraph_get()
    max_tip,max_mesh,max_prop=0.,0.,0.
    live=rig.evaluated_get(graph)
    for name,entry in pose['joints'].items():
        tip=live.matrix_world @ live.pose.bones[name].head
        max_tip=max(max_tip,(tip-axes(entry['posed']).translation).length)
    sample=Counter()
    for name,*coords in pose['reference']:
        ob=bpy.data.objects[name].evaluated_get(graph)
        v=ob.data.vertices[links[name][sample[name]]]
        error=(ob.matrix_world @ v.co-Vector(point(coords[-3:]))).length
        sample[name]+=1
        max_mesh=max(max_mesh,error)
    for part in pose['props']:
        obj=props[part['id']].evaluated_get(graph)
        assert not obj.hide_render, obj.name
        src=part.get('points',data['parts'][part['id']]['points'])
        for i in range(0,len(src),max(1,len(src)//28)):
            v=Vector(point(src[i]))
            error=(obj.matrix_world @ obj.data.vertices[i].co-axes(part['world']) @ v).length
            max_prop=max(max_prop,error)
    print(pose['name'],'max joint / surface / gear mm',
          [round(1000*x,5) for x in (max_tip,max_mesh,max_prop)],flush=True)
    assert max_tip<.0003 and max_mesh<.001 and max_prop<.0005, pose['name']


def view_of(index,pose):
    # Frame the deformed character and every visible tip in this pose.
    graph=bpy.context.evaluated_depsgraph_get()
    a=pose['angle']-(.19 if index==4 else 0.)
    n=Vector((-math.sin(a),-math.cos(a),.154)).normalized()
    view_q=(-n).to_track_quat('-Z','Y')
    turns=view_q.inverted().to_matrix().to_4x4()
    points=[]
    for ob in scene.objects:
        if ob.type!='MESH' or ob.hide_render:
            continue
        obj=ob.evaluated_get(graph)
        m=turns @ obj.matrix_world
        points.extend(m @ v.co for v in obj.data.vertices)
    edges=[(min(d),max(d)) for d in zip(*points)]
    (x0,x1),(y0,y1),_=edges
    camera=bpy.data.cameras.new(titles[index-1])
    camera.type='ORTHO'
    camera.ortho_scale=max(x1-x0,y1-y0)*1.145
    camera.show_passepartout=True
    camera.passepartout_alpha=1
    eye=bpy.data.objects.new(camera.name,camera)
    collection('Studio').objects.link(eye)
    eye.location=view_q @ Vector(((x0+x1)*.5,(y0+y1)*.5,5.2))
    eye.rotation_euler=view_q.to_euler()
    marker=scene.timeline_markers.new(titles[index-1],frame=index)
    marker.camera=eye
    return eye


def light(name,at,tint,power,size):
    shape=bpy.data.lights.new(name,'AREA')
    shape.color=tint
    shape.energy=power
    shape.shape='DISK'
    shape.size=size
    obj=bpy.data.objects.new(name,shape)
    collection('Studio').objects.link(obj)
    obj.location=at
    obj.rotation_euler=(Vector((0,0,1.04))-obj.location).to_track_quat('-Z','Y').to_euler()


def display_maps():
    """Solid mode shows images or vertex colours but not both at once.
    Keep the render pigments and add a packed swatch atlas for the viewport.
    One UV per face keeps the tiny brass fittings free of coloured seams.
    """
    batches={}
    for ob in scene.objects:
        if ob.type!='MESH' or ob.name=='Navigator body':
            continue
        mesh=ob.data
        mat=ob.active_material
        if not mat or not mesh.color_attributes or not mat.node_tree:
            continue
        if any(n.type=='TEX_IMAGE' for n in mat.node_tree.nodes):
            continue
        if mesh.color_attributes[0].domain=='POINT':
            batches.setdefault(mat,[]).append(mesh)
    for mat,meshes in batches.items():
        pigments={}
        faces=[]
        for mesh in meshes:
            values=np.array([c.color[:3] for c in mesh.color_attributes[0].data])
            for poly in mesh.polygons:
                c=values[list(poly.vertices)].mean(axis=0)
                srgb=np.where(c<.0031308,c*12.92,1.055*np.maximum(0,c)**(1/2.4)-.055)
                key=tuple(np.clip(np.round(50*srgb),0,50).astype(int))
                faces.append(pigments.setdefault(key,len(pigments)))
        side=math.ceil(math.sqrt(len(pigments)))
        pixels=np.ones((side*side,4),dtype='f')
        pixels[:len(pigments),:3]=np.array(list(pigments))/50
        pixels=pixels.reshape(side,side,4).repeat(4,0).repeat(4,1)
        img=bpy.data.images.new(mat.name+' · viewport',side*4,side*4,alpha=False)
        img.pixels.foreach_set(pixels.ravel())
        img.update()
        img.pack()
        sample=mat.node_tree.nodes.new('ShaderNodeTexImage')
        sample.location=(-790,480)
        sample.image=img
        sample.label='Solid mode · colour reference only'
        sample.interpolation='Closest'
        mat.node_tree.nodes.active=sample
        keys=iter(faces)
        for mesh in meshes:
            uv=mesh.uv_layers.new(name='Studio preview',do_init=False)
            mesh.uv_layers.active=uv
            for poly in mesh.polygons:
                j=next(keys)
                sample_uv=((j%side+.5)/side,(j//side+.5)/side)
                for loop in poly.loop_indices:
                    uv.data[loop].uv=sample_uv


def smoked_glass():
    mat=scene.objects['MarinerHardware'].active_material
    t=mat.node_tree
    shader=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED')
    uv=t.nodes.new('ShaderNodeUVMap')
    uv.uv_map='Leather_Brass_Glass'
    uv.location=(-1050,-350)
    split=t.nodes.new('ShaderNodeSeparateXYZ')
    split.location=(-810,-350)
    t.links.new(uv.outputs[0],split.inputs[0])
    for j,(socket,values) in enumerate([('Metallic',(.02,.64,.25)),('Roughness',(.67,.27,.105))]):
        ramp=t.nodes.new('ShaderNodeValToRGB')
        ramp.location=(-575,-260-j*280)
        ramp.label=socket
        elements=ramp.color_ramp.elements
        elements.new(.5)
        for item,c in zip(elements,values):
            item.color=(c,c,c,1.)
        t.links.new(split.outputs[0],ramp.inputs[0])
        t.links.new(ramp.outputs[0],shader.inputs[socket])
    shader.inputs['Specular IOR Level'].default_value=.48


def night_chart(tree,bg):
    """A screen-space sky for the camera only, leaving light rays neutral."""
    n=1280
    y,x=np.mgrid[:n,:n].astype('f')
    x=(x+.5)/n-.5
    y=(y+.5)/n-.53
    d=np.hypot(x,y)
    luminosity=np.exp(-7.8*d*d)*(1-.48*y)
    field=np.array([6,16,32],dtype='f')+luminosity[...,None]*np.array([24,104,101],dtype='f')
    ring=np.abs(d-.413)
    ticks=np.abs(np.sin(60*np.arctan2(y,x)))
    ink=(.46*np.exp(-np.square(ring*1450))+.26*np.exp(-np.square((d-.395)*2000))
         +.5*(ring<.005)*np.exp(-np.square(ticks*10.)))
    field+=ink[...,None]*np.array([167,128,64],dtype='f')
    rng=np.random.default_rng(852)
    for k in range(590):
        a,b=rng.integers(10,n-10,size=2)
        strength=float(rng.uniform(.08,.83))
        dx,dy=np.mgrid[-8:9,-8:9].astype('f')
        halo=np.exp(-.27*(dx*dx+dy*dy))*18+np.exp(-1.6*(dx*dx+dy*dy))*155
        if k%19==0:
            halo+=122*(np.exp(-.09*dx*dx-2.*dy*dy)+np.exp(-.09*dy*dy-2.*dx*dx))
        field[b-8:b+9,a-8:a+9]+=strength*halo[...,None]
    pixels=np.ones((n,n,4),dtype='f')
    pixels[:,:,:3]=np.clip(field/255.,0.,1.)
    image=bpy.data.images.new('Chart · night at Wind Pass',n,n,alpha=False)
    image.pixels.foreach_set(pixels.ravel())
    image.update()
    image.pack()
    tex=tree.nodes.new('ShaderNodeTexImage')
    tex.image=image
    coords=tree.nodes.new('ShaderNodeTexCoord')
    ray=tree.nodes.new('ShaderNodeLightPath')
    mix=tree.nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value=(.035,.063,.09,1.)
    tree.links.new(coords.outputs['Window'],tex.inputs['Vector'])
    tree.links.new(tex.outputs[0],mix.inputs[2])
    tree.links.new(ray.outputs['Is Camera Ray'],mix.inputs[0])
    tree.links.new(mix.outputs[0],bg.inputs['Color'])
    for node,pos in zip((coords,tex,ray,mix),[(-1020,-280),(-805,-280),(-650,180),(-366,60)]):
        node.location=pos
    bg.inputs['Strength'].default_value=1.45


def dais():
    """Turned brass and enamel compass. The top plane is local zero."""
    verts,faces,finish=[],[],[]
    count=128
    profile=[(.001,0,0),(.298,0,0),(.301,0,1),(.345,0,0),(.351,-.004,1),
             (.352,-.012,1),(.347,-.016,0),(.343,-.024,0),(.345,-.032,1),
             (.341,-.037,1),(.333,-.04,0)]
    for j,(r,z,metal) in enumerate(profile):
        for k in range(count):
            a=k*math.tau/count
            verts.append((math.sin(a)*r,math.cos(a)*r,z))
            if j:
                p=j*count+k
                q=j*count+(k+1)%count
                faces.append((p-count,q-count,q,p))
                finish.append(metal)
    for k in range(80):
        a=k*math.tau/80
        size=.007 if k%10==0 else .0025
        p=len(verts)
        for r,da in [(.314 if k%5==0 else .327,-size),(.314 if k%5==0 else .327,size),(.341,size),(.341,-size)]:
            verts.append((math.sin(a+da)*r,math.cos(a+da)*r,.0003))
        faces.append((p,p+1,p+2,p+3))
        finish.append(1)
    data=bpy.data.meshes.new('Wind rose · turned enamel')
    data.from_pydata(verts,[],faces)
    for name,rgb,metal in [('Lacquer',(.012,.042,.06),.32),('Gilt',(.78,.39,.108),.75)]:
        mat=bpy.data.materials.new(name)
        mat.use_nodes=True
        shader=mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value=(*rgb,1.)
        shader.inputs['Metallic'].default_value=metal
        shader.inputs['Roughness'].default_value=.34
        mat.diffuse_color=(*rgb,1.)
        data.materials.append(mat)
    for poly,i in zip(data.polygons,finish):
        poly.material_index=i
    data.update()
    base=bpy.data.objects.new('Compass · sole contact',data)
    collection('Plinth').objects.link(base)
    return base


def set_floor(base,index):
    graph=bpy.context.evaluated_depsgraph_get()
    uniform=scene.objects['MarinerUniform'].evaluated_get(graph)
    points=[uniform.matrix_world@v.co for v in uniform.data.vertices]
    low=min(v.z for v in points)
    soles=[v for v in points if v.z<low+.085]
    base.location=sum(soles,Vector())/len(soles)
    base.location.z=low+.00035
    base.keyframe_insert('location',frame=index)
    view.update()


def environment():
    scene.world=bpy.data.worlds.new('Harbour studio')
    scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value=(.025,.069,.086,1)
    night_chart(scene.world.node_tree,bg)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=-.32
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=24
    scene.cycles.use_denoising=True
    scene.render.resolution_x=scene.render.resolution_y=1200
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.film_transparent=False
    scene.render.filepath='//portraits/pilot-'
    light('Window',(2.6,-3.,4.1),(1.,.85,.72),380,2.8)
    light('Skylight',(-2.4,-2.,2.35),(.64,.82,1.),165,3.5)
    light('Edge',(-.35,2.2,2.55),(1.,.77,.48),360,1.86)
    light('Sea mist',(2.,1.2,2.1),(.36,.82,1.),143,1.8)
    light('Chart',(0,-2.,.19),(1.,.79,.64),42,2.1)


studio_hands()
for obj in scene.objects:
    if obj.type in ('CAMERA','LIGHT'):
        obj.hide_render=obj.hide_viewport=True
for i,frame in enumerate(frames,1):
    bind_pose(frame,i)
anchors=make_sockets()
props=[]
for k,part in enumerate(data['parts']):
    states={i:entry for i,f in enumerate(frames,1) for entry in f['props'] if entry['id']==k}
    props.append(make_prop(part,states))

view.update()
refs=witnesses(frames[0])
base=dais()
cameras=[]
for i,frame in enumerate(frames,1):
    scene.frame_set(i)
    view.update()
    inspect(frame,refs,props)
    set_floor(base,i)
    cameras.append(view_of(i,frame))
environment()
smoked_glass()
display_maps()
scene.camera=cameras[0]
scene.frame_set(1)
view.update()
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_perspective='CAMERA'
        space.region_3d.view_camera_zoom=16
        space.overlay.show_overlays=False
        space.shading.type='SOLID'
        space.shading.color_type='TEXTURE'
scene['How to pose']='← →  1 탐험   2 달빛검   3 별총   4 별꽃   ·   F12 렌더   ·   Alt+Z 투시'
scene['Source']='tools/export-pilot-poses.mjs · tools/blender/navigator_studio.py'
bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True)
print('Studio',output,flush=True)
