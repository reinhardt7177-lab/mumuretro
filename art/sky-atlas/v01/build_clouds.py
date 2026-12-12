"""Bake Mumu's daytime cloud banks into one transparent panoramic texture."""
from pathlib import Path
import bpy
import math
import random
import sys
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
ART = Path(__file__).resolve().parent
STUDY = "--study" in sys.argv
scene = bpy.context.scene
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version = 0
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 12 if STUDY else 56
scene.cycles.adaptive_threshold = .028
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 3
scene.cycles.volume_bounces = 2
scene.cycles.volume_step_rate = .4 if STUDY else .64
scene.render.film_transparent = True
scene.render.resolution_x = 1536 if STUDY else 4096
scene.render.resolution_y = scene.render.resolution_x // 2
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Standard'
scene.world.use_nodes = True
background = scene.world.node_tree.nodes.get('Background')
background.inputs['Color'].default_value = (.62, .75, .92, 1)
background.inputs['Strength'].default_value = .59

# Each bank is an editable density field built from overlapping ellipsoids.
# Generated coordinates keep the density independent of world position and scale.
mat = bpy.data.materials.new('Cloud • sunlit water droplets')
mat.use_nodes = True
nodes = mat.node_tree.nodes
nodes.clear()
links = mat.node_tree.links
def plug(socket, value):
    if isinstance(value, bpy.types.NodeSocket):
        links.new(value, socket)
    else:
        socket.default_value = value

def math_node(op, a, b, label):
    n = nodes.new('ShaderNodeMath')
    n.operation = op
    n.label = label
    plug(n.inputs[0], a)
    plug(n.inputs[1], b)
    return n.outputs[0]

def vector_node(op, a, b, label):
    n = nodes.new('ShaderNodeVectorMath')
    n.operation = op
    n.label = label
    plug(n.inputs[0], a)
    plug(n.inputs[1], b)
    return n.outputs['Value'] if op == 'DOT_PRODUCT' else n.outputs['Vector']

def noise_at(pos, scale, detail, label):
    n = nodes.new('ShaderNodeTexNoise')
    n.label = label
    plug(n.inputs['Vector'], pos)
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = .60
    return n.outputs['Fac']

pos = nodes.new('ShaderNodeTexCoord').outputs['Generated']
object_random = nodes.new('ShaderNodeObjectInfo').outputs['Random']
noise_pos = vector_node('ADD', pos, object_random, 'A unique edge for each bank')
large = noise_at(noise_pos, 4.8, 3.0, 'Billows')
small = noise_at(noise_pos, 17, 2.0, 'Frayed edges')
warp=nodes.new('ShaderNodeTexNoise')
warp.label='Turbulent uplift'
plug(warp.inputs['Vector'],noise_pos)
warp.inputs['Scale'].default_value=3.65
warp.inputs['Detail'].default_value=3.4
warp.inputs['Roughness'].default_value=.61
offset=vector_node('SUBTRACT',warp.outputs['Color'],(.5,.5,.5),'Centre curl')
offset=vector_node('MULTIPLY',offset,(.43,.36,.52),'Billow displacement')
pos=vector_node('ADD',pos,offset,'Distorted cumulus silhouette')
shape = None
lobes = [
    ((.29,.51,.40),(.25,.36,.24)), ((.49,.49,.42),(.33,.38,.29)),
    ((.67,.48,.41),(.25,.37,.24)), ((.75,.55,.36),(.18,.29,.15)),
    ((.38,.52,.52),(.19,.31,.27)), ((.54,.52,.57),(.17,.25,.24)),
    ((.63,.48,.51),(.18,.30,.19)), ((.19,.49,.35),(.15,.21,.13)),
]
for i, (center, radii) in enumerate(lobes):
    delta = vector_node('SUBTRACT', pos, center, f'Lobe {i+1} center')
    scaled = vector_node('DIVIDE', delta, radii, f'Lobe {i+1} radii')
    squared = vector_node('DOT_PRODUCT', scaled, scaled, 'Ellipsoid distance')
    shape = squared if shape is None else math_node('MINIMUM', shape, squared, 'Join lobes')
density = math_node('SUBTRACT', 1.12, shape, 'Outer shell')
for field, amount in [(large,2.25), (small,.85)]:
    drift = math_node('MULTIPLY', math_node('SUBTRACT', field, .5, 'Centre noise'), amount, 'Edge depth')
    density = math_node('ADD', density, drift, 'Break the silhouette')
density = math_node('MULTIPLY', math_node('MAXIMUM', 0, density, 'Clip exterior'), .48, 'Optical depth')
volume = nodes.new('ShaderNodeVolumePrincipled')
plug(volume.inputs['Density'], density)
volume.inputs['Color'].default_value = (.97,.985,1,1)
volume.inputs['Anisotropy'].default_value = .41
output = nodes.new('ShaderNodeOutputMaterial')
links.new(volume.outputs['Volume'], output.inputs['Volume'])
# Separate node columns so the editable source can be inspected in Blender.
depths = {}
def layout(node, depth):
    if depths.get(node, -1) >= depth: return
    depths[node] = depth
    for socket in node.inputs:
        for link in socket.links: layout(link.from_node, depth+1)
layout(output, 0)
rows = {}
for n, depth in depths.items():
    row = rows.get(depth,0); rows[depth]=row+1
    n.location = (-depth*210, -row*180)

banks = bpy.data.collections.new('Cloud banks • editable')
scene.collection.children.link(banks)
rng = random.Random(20261203)
def cloud_family(name, offsets):
    family = mat.copy()
    family.name = name
    for node in family.node_tree.nodes:
        if node.label.endswith('center') and node.label.startswith('Lobe'):
            index = int(node.label.split()[1])-1
            node.inputs[1].default_value = Vector(lobes[index][0])+Vector(offsets[index])
    return family

towers = cloud_family('Cloud • rising turrets', [
    (-.04,.01,-.06), (-.08,.02,-.04), (.03,0,.06), (-.04,.02,.12),
    (.06,0,.01), (.09,.02,.18), (.05,0,.13), (-.03,0,-.04)])
shelves = cloud_family('Cloud • sheared cloud shelf', [
    (-.02,.01,-.02), (.08,0,.02), (.02,-.02,.04), (.06,0,.03),
    (-.06,0,.11), (-.17,.02,.05), (-.18,.04,.01), (-.05,0,.05)])
# The arcs intentionally leave open blue over the walking route. Short companions
# overlap the large banks, so a single cloud can grow several unequal turrets.
banks_layout = [
    (5,117,12,100,34,29,0),(22,114,15,50,30,33,1),
    (55,95,38,85,37,46,1),(71,108,29,61,22,36,0),
    (95,122,11,78,33,20,2),(134,114,17,95,35,37,2),
    (160,90,46,90,32,37,0),(184,112,12,116,33,39,1),
    (204,123,16,72,25,33,2),(239,88,31,102,36,63,1),
    (259,104,22,70,30,42,0),(290,138,10,77,26,22,2),
    (325,95,42,96,31,40,2),(346,118,18,58,24,25,0),
    (43,112,20,23,18,11,2),(118,93,45,40,18,11,2),
    (213,83,41,46,19,22,0),(314,91,20,27,16,9,2),
    (74,113,76,101,18,7,2),(91,125,85,52,12,5,2),
    (188,113,69,79,17,8,2),(302,97,61,62,13,6,2),
]
for i, (azimuth,distance,altitude,width,depth,height,family) in enumerate(banks_layout):
    angle = math.radians(azimuth)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(math.cos(angle)*distance, math.sin(angle)*distance, altitude))
    ob = bpy.context.object
    ob.name = ('Low cumulus' if altitude < 25 else 'High cloud') + f' {i+1:02}'
    ob.scale = (width,depth,height)
    ob.rotation_euler.z = angle + math.pi/2 + rng.uniform(-.45,.45)
    for c in list(ob.users_collection): c.objects.unlink(ob)
    banks.objects.link(ob); ob.data.materials.append((mat,towers,shelves)[family])

light = bpy.data.lights.new('Afternoon key','SUN')
light.energy=4.4; light.angle=math.radians(2)
sun = bpy.data.objects.new('Afternoon key',light); scene.collection.objects.link(sun)
sun.rotation_euler = Vector((-.48,.63,-.62)).to_track_quat('-Z','Y').to_euler()
cam = bpy.data.cameras.new('Cloud panorama'); camera = bpy.data.objects.new(cam.name,cam)
scene.collection.objects.link(camera); scene.camera=camera
cam.type='PANO'; cam.panorama_type='EQUIRECTANGULAR'; cam.clip_end=400
camera.rotation_euler.x=math.pi/2
out = ROOT/'tmp/graphics-20261203' / ('cloud-study.png' if STUDY else 'cloud-master.png')
scene.render.filepath=str(out)
if not STUDY:
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/'mumu-afternoon-clouds.blend'), compress=True)
bpy.ops.render.render(write_still=True)
print('CLOUD_PANORAMA', out, len(banks.objects))
