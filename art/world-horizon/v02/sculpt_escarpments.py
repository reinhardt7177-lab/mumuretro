"""Carve and paint the three circular mountain ranges from the editable Mumu massifs."""
import bpy
import json
import math
import random
from pathlib import Path
from mathutils import Vector
from mathutils.noise import noise_vector, noise

ROOT = Path(__file__).resolve().parents[3]
ART = Path(__file__).resolve().parent
OLD = ART.parent / 'v01'
WEB = ROOT / 'assets/models/adventure'
source = ART / 'mumu-escarpments.blend'
spec = json.loads((OLD/'design-spec.json').read_text(encoding='utf-8'))
contract = json.loads((WEB/'world-horizon-v03.json').read_text(encoding='utf-8'))
bpy.ops.wm.open_mainfile(filepath=str(OLD/'world-horizon-v03.blend'))
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
editable = bpy.data.collections['EDITABLE_MASSIFS']
web = bpy.data.collections['WEB_EXPORT']
editable.hide_viewport = False
for obj in list(web.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
editable.hide_render = False
scene.name = 'Mumu • distant mountain studies'

def smooth(lo, hi, val):
    k=max(0,min(1,(val-lo)/(hi-lo)))
    return k*k*(3-2*k)

def srgb(hex_value):
    channels=[int(hex_value[i:i+2],16)/255 for i in (0,2,4)]
    return Vector(tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in channels))

def lerp(a,b,k):
    return a*(1-k)+b*k

# Rock shade, lit faces, high scree and moss resting on the shallower shelves.
palettes = [
    ['74829c','9ba7b5','d9d9cd','9faab1'],
    ['666d87','9499a0','c9be9f','8b9890'],
    ['586d77','9a9588','d2c19e','839783'],
]
materials=[list(map(srgb, row)) for row in palettes]
paint=bpy.data.materials.new('Escarpments • baked mineral and lichen colour')
paint.use_nodes=True
bs=paint.node_tree.nodes.get('Principled BSDF')
bs.inputs['Roughness'].default_value=.94
attr=paint.node_tree.nodes.new('ShaderNodeVertexColor'); attr.layer_name='RockPaint'
paint.node_tree.links.new(attr.outputs['Color'],bs.inputs['Base Color'])
exports=[]
triangles=0
for layer_index,layer in enumerate(spec['backdrop']['layers']):
    parts=[]
    for k in range(layer['count']):
        obj=bpy.data.objects[layer['name']+'_Editable_'+str(k)]
        obj['source']='Reworked original Mumu massif v03'
        rng=random.Random(2026102600+layer_index*101+k)
        centre=math.radians(layer['offsetDegrees']+k*360/layer['count']+rng.uniform(-7,7))
        width=math.radians(rng.uniform(31,48) if layer_index else rng.uniform(27,41))*layer['radius']
        skew=math.radians(rng.choice([-1,1])*rng.uniform(24,61))
        radial=Vector((math.cos(centre),-math.sin(centre),0))
        tangent=Vector((-math.sin(centre),-math.cos(centre),0))
        right=tangent*math.cos(skew)+radial*math.sin(skew)
        deep=radial*math.cos(skew)-tangent*math.sin(skew)
        origin=radial*layer['radius']
        old=obj.data
        peak=max(v.co.z for v in old.vertices)
        verts=[]
        for vertex in old.vertices:
            p=vertex.co.copy()
            if p.z>.001:
                u=(p-origin).dot(right)/(width*.5)
                h=p.z/peak
                v=(p-origin).dot(deep)/layer['depth']
                n=noise(Vector((u*4.7+7*k,v*4.0,layer_index+.723)))
                # Far ridge has angular spurs and cut saddles, middle a compact tor,
                # foreground steep stepped escarpments. Boundaries meet the same foot.
                if layer_index==0:
                    spur=1-abs(math.sin(u*(4+k%3)+.55*k))
                    p.z*=.98+.49*spur**1.3+.14*n
                    p+=right*(h*h*(3.4 if k%2 else -2.9))
                elif layer_index==1:
                    shoulder=math.exp(-((u-(-.25 if k%2 else .24))/.30)**2)
                    p.z*=.96+.22*shoulder+.12*n
                else:
                    p.z=peak*(.80*h+.20*(1-(1-h)**2.4))*(.99+.08*n)
                bedding=p.z/7.4+(p-origin).dot(right)*.021
                wall=math.sin(bedding*2*math.pi)
                p+=deep*(.52*wall+1.15*math.sin(9*u+k)+n*.92)*smooth(.02,.25,h)
                p.z+=.52*wall*smooth(.08,.26,h)
            verts.append(tuple(p))
        # The former dense grid beneath every mountain always lies below the fade.
        # Preserve the full visible slopes and their welded ground perimeter.
        faces=[[i for i in face.vertices] for face in old.polygons
               if any(old.vertices[i].co.z>.001 for i in face.vertices)]
        used=sorted(set(i for face in faces for i in face)); remap={i:j for j,i in enumerate(used)}
        mesh=bpy.data.meshes.new(obj.name+' • carved')
        mesh.from_pydata([verts[i] for i in used],[],[[remap[i] for i in face] for face in faces])
        mesh.materials.append(paint); mesh.update()
        obj.data=mesh; bpy.data.meshes.remove(old)
        color=mesh.color_attributes.new(name='RockPaint',type='BYTE_COLOR',domain='POINT')
        mesh.color_attributes.active_color=color
        dark,face_color,scree,grass=materials[layer_index]
        for vert in mesh.vertices:
            p=vert.co; u=(p-origin).dot(right)/width; h=p.z/peak
            slope=vert.normal.z; n=noise(p*.12+Vector((22*k,7,11)))
            band=math.sin(p.z*1.03+u*8.3+n*.28)*.5+.5
            lit=lerp(dark,face_color,.28+.54*smooth(-.54,.63,n)+.13*band)
            if layer_index==0:
                frost=smooth(.80,1.24,h+n*.18)*(.28+.72*smooth(.08,.75,slope))
                lit=lerp(lit,scree,frost)
            else:
                shelf=smooth(.55,.88,slope)*smooth(.05,.24,h)
                lit=lerp(lit,grass,shelf*(.60 if layer_index==2 else .43))
                lit=lerp(lit,scree,smooth(.65,.94,band)*(.10+.20*smooth(.07,.64,slope)))
            color.data[vert.index].color=(*lit,1)
        # A shared vertex palette makes the exported slope paint continuous.
        for face in mesh.polygons: face.use_smooth=False
        parts.append(obj)
    bpy.ops.object.select_all(action='DESELECT')
    copies=[]
    for obj in parts:
        dup=obj.copy(); dup.data=obj.data.copy(); web.objects.link(dup); dup.select_set(True); copies.append(dup)
    bpy.context.view_layer.objects.active=copies[0]; bpy.ops.object.join()
    merged=bpy.context.object; merged.name=layer['name']; merged.data.calc_loop_triangles(); exports.append(merged)
    z_values=[v.co.z for v in merged.data.vertices]
    metrics=contract['meshes'][layer_index]
    metrics.update(vertices=len(z_values),triangles=len(merged.data.loop_triangles),minimumY=min(z_values),maximumY=max(z_values))
    triangles+=metrics['triangles']
editable.hide_render=True; editable.hide_viewport=True
bpy.ops.object.select_all(action='DESELECT')
for obj in exports: obj.select_set(True)
bpy.context.view_layer.objects.active=exports[0]
dest=WEB/'mumu-escarpments.glb'
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,export_yup=True,
                          export_materials='EXPORT',export_colors=True) if 'export_colors' in bpy.ops.export_scene.gltf.get_rna_type().properties else bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT')
contract.update(revision='escarpments-v01',source=source.name)
(WEB/'mumu-escarpments.json').write_text(json.dumps(contract,indent=2),encoding='utf-8')
scene.render.filepath='//escarpment-study.png'
bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
print('ESCARPMENTS',len(exports),triangles,dest.stat().st_size)
