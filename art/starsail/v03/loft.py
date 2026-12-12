"""Lightweight Blender lofting tools. Dimensions below use the game's Y-up axes."""
import bpy, math
from mathutils import Vector


def linear(channel):
    t=channel/255
    return t/12.92 if t<=.04045 else ((t+.055)/1.055)**2.4


def finish(name,hexcolor,metal=0,rough=.63,emission=0,texture=None):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    rgba=tuple(linear(int(hexcolor[i:i+2],16)) for i in (0,2,4))+(1,)
    m.diffuse_color=rgba
    p.inputs['Base Color'].default_value=rgba
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    if emission:
        p.inputs['Emission Color'].default_value=rgba
        p.inputs['Emission Strength'].default_value=emission
    if texture:
        image=bpy.data.images.load(str(texture),check_existing=True)
        image.pack()
        node=m.node_tree.nodes.new('ShaderNodeTexImage');node.image=image
        m.node_tree.links.new(node.outputs['Color'],p.inputs['Base Color'])
    return m


def vertex(p):return (p[0],-p[2],p[1])


def part(name,verts,faces,mat,uv=None,smooth=False,parent=None):
    data=bpy.data.meshes.new(name);data.from_pydata([vertex(p) for p in verts],[],faces);data.update()
    data.materials.append(mat)
    if uv:
        layer=data.uv_layers.new()
        for i,loop in enumerate(data.loops):layer.data[i].uv=uv[loop.vertex_index]
    if smooth:
        for p in data.polygons:p.use_smooth=True
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);obj.parent=parent
    return obj


def tube(name,points,radius,mat,n=10,parent=None):
    pts=[Vector(p) for p in points];vs=[];fs=[]
    first=(pts[1]-pts[0]).normalized()
    ref=Vector((1,0,0)) if abs(first.x)<.85 else Vector((0,0,1))
    u=(ref-first*ref.dot(first)).normalized()
    prev=first
    for j,pt in enumerate(pts):
        d=(pts[min(j+1,len(pts)-1)]-pts[max(0,j-1)]).normalized()
        u=prev.rotation_difference(d) @ u;v=d.cross(u);prev=d
        r=radius[j] if isinstance(radius,(list,tuple)) else radius
        for i in range(n):
            a=i*math.tau/n;vs.append(pt+r*(u*math.cos(a)+v*math.sin(a)))
            if j:
                k=(j-1)*n;h=(i+1)%n;fs.append((k+i,k+h,k+n+h,k+n+i))
    fs.extend([tuple(range(n-1,-1,-1)),tuple(range(len(vs)-n,len(vs)))])
    return part(name,vs,fs,mat,smooth=True,parent=parent)


def box(name,center,size,mat,parent=None):
    x,y,z=center;a,b,c=(k*.5 for k in size)
    points=[(x+i*a,y+j*b,z+k*c) for k in [-1,1] for j in [-1,1] for i in [-1,1]]
    return part(name,points,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],mat,parent=parent)


def empty(name):
    obj=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(obj);return obj


def save_objects(blend,glb):
    # Editable parts stay in the .blend. Join only export copies by parent and finish.
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.context.scene.objects:
        if o.type in ('MESH','CURVE'):o.select_set(True)
    bpy.context.view_layer.objects.active=bpy.context.selected_objects[0]
    bpy.ops.object.convert(target='MESH')
    groups={}
    for o in bpy.context.scene.objects:
        if o.type=='MESH':groups.setdefault((o.parent,o.data.materials[0]),[]).append(o)
    for (parent,mat),objects in groups.items():
        if len(objects)>1:
            bpy.ops.object.select_all(action='DESELECT')
            for o in objects:o.select_set(True)
            bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join()
        objects[0].name=(parent.name+' ' if parent else '')+mat.name
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_yup=True,
                              export_animations=False,export_lights=False,export_cameras=False)
    print('ART EXPORTED',glb,len(groups),'batches',glb.stat().st_size,'bytes')
