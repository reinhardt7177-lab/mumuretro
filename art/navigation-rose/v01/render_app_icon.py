"""Render the app icons with Blender: blender -b -t 1 -P render_app_icon.py."""
from pathlib import Path
from math import cos, sin, pi
import sys
import bpy
from mathutils import Vector

source = Path(__file__).resolve().parent
output = Path(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else source.parents[2] / 'assets/ui'
output.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(source / 'mumu-navigation-rose.blend'))
scene = bpy.context.scene
objects = bpy.data.objects
materials = bpy.data.materials

def finish(name, color, metal, roughness):
    bsdf = materials[name].node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = roughness

finish('Antique brass', (.65, .313, .067), .70, .35)
finish('Polished brass edge', (.91, .57, .18), .68, .28)
finish('Shell inlay', (.94, .61, .20), .39, .33)
finish('Enamel • tide', (.009, .145, .13), .32, .31)
finish('Blue black enamel', (.0025, .012, .026), .16, .45)
materials['Blue black enamel'].node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = .19
finish('Tempered needle', (.37, .155, .042), .64, .30)

# Face the same wind rose directly toward the reader. The major facets grow
# broader at the hub. North is the longest point and carries the ship's needle.
for i in range(8):
    star = objects['Faceted wind rose ' + str(i + 1)]
    angle = i * pi / 4 + .025
    radial = Vector((sin(angle), cos(angle)))
    tangent = Vector((cos(angle), -sin(angle)))
    for vertex in star.data.vertices:
        xy = vertex.co.xy
        length = xy.dot(radial) * (1.055 if i == 0 else .98 if i % 2 == 0 else 1.07)
        width = xy.dot(tangent) * (1.77 if i % 2 == 0 else 1.40)
        vertex.co.xy = radial * length + tangent * width
        if vertex.co.z > .09:
            vertex.co.z += .036
    if i % 2:
        star.data.polygons[1].material_index = 0
        star.data.polygons[2].material_index = 1

needle = objects['Swallowtail magnetic needle']
direction = Vector((sin(-.34), cos(-.34)))
across = Vector((cos(-.34), -sin(-.34)))
for vertex in needle.data.vertices:
    xy = vertex.co.xy
    vertex.co.xy = direction * (xy.dot(direction) * .958) + across * (xy.dot(across) * .84)
needle.rotation_euler.z = -.365
for ob in scene.objects:
    if ob.name.startswith('Brass pin') or ob.name in ('Lanyard ring', 'Inner ring', 'Inlay border'):
        ob.hide_render = True
objects['Pivot collar'].scale.xy = (1.19, 1.19)
objects['Axle'].scale.xy = (1.37, 1.37)
objects['Axle'].location.z += .009
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=12, radius=1, location=(0, 0, .218))
jewel = bpy.context.object
jewel.name = 'Polished jade pivot'
jewel.scale = (.067, .067, .028)
jewel.data.materials.append(materials['Enamel • tide'])
for face in jewel.data.polygons:
    face.use_smooth = True

# The night background is a lit matte surface with a radial indigo glaze.
# It sits just under the bezel to catch a narrow, directional contact shadow.
bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, -.112))
plane = bpy.context.object
plane.name = 'Night ground beneath the brass instrument'
background = bpy.data.materials.new('Night sky • indigo')
background.use_nodes = True
plane.data.materials.append(background)
nodes = background.node_tree.nodes
links = background.node_tree.links
bsdf = nodes.get('Principled BSDF')
bsdf.inputs['Roughness'].default_value = .90
bsdf.inputs['Specular IOR Level'].default_value = .10
position = nodes.new('ShaderNodeNewGeometry')
distance = nodes.new('ShaderNodeVectorMath')
distance.operation = 'DISTANCE'
distance.inputs[1].default_value = (-.55, .56, -.11)
links.new(position.outputs['Position'], distance.inputs[0])
divide = nodes.new('ShaderNodeMath')
divide.operation = 'MULTIPLY'
divide.inputs[1].default_value = .48
links.new(distance.outputs['Value'], divide.inputs[0])
ramp = nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color = (.004, .012, .032, 1)
ramp.color_ramp.elements[1].color = (.0012, .003, .0105, 1)
links.new(divide.outputs[0], ramp.inputs[0])
links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])

camera = scene.camera
camera.location = (.0, -.33, 4.7)
camera.rotation_euler = (Vector((0, 0, 0)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.use_denoising = True
scene.render.film_transparent = False
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.color_depth = '8'
scene.view_settings.view_transform = 'AgX'
for size in (512, 180, 32):
    # The small icon keeps the large directional marks. Divisions that are
    # much thinner than a pixel would merely soften the surrounding enamel.
    camera.data.ortho_scale = 2.28 if size >= 180 else 2.18
    objects['Etched rim'].hide_render = size == 32
    for i in range(48):
        tick = objects['Dial graduation ' + str(i + 1)]
        tick.hide_render = (i % (12 if size == 32 else 4 if size == 180 else 2)) != 0
    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.cycles.samples = 64 if size >= 180 else 192
    scene.render.filepath = str(output / f'windrose-icon-{size}.png')
    bpy.ops.render.render(write_still=True)
