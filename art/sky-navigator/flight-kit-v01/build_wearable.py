"""Assemble the editable navigator, graded cloth and cape fixture on the original skin."""
from pathlib import Path
import bpy
from mathutils import Matrix, Vector

here = Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(here.parent / 'sky-navigator-rigged-v01.blend'))
body = bpy.data.objects['char1']
armature = body.find_armature()
surface = body.data.materials[0]
surface.name = 'Navigator indigo wool, leather and brass'
atlas = bpy.data.images.load(str(here / 'navigator-indigo.jpg'), check_existing=True)
atlas.pack()
for node in surface.node_tree.nodes:
    if node.type == 'TEX_IMAGE':
        node.image = atlas
    elif node.type == 'BSDF_PRINCIPLED':
        node.inputs['Roughness'].default_value = .79

# Keep the clasp editable as individual solids. Its position matches the
# Spine02 socket in the game even when the authoring rig has offset bounds.
with bpy.data.libraries.load(str(here / 'navigator-flight-kit-v01.blend'), link=False) as (source, imported):
    components = ('NavigatorClasp', 'Raised compass seat', 'Hammered compass rose',
                  'Short split silk tab', 'Laid gold stitch')
    imported.objects = [name for name in source.objects if name.startswith(components)]
clasp = bpy.data.objects['NavigatorClasp']
wear = bpy.data.collections.new('Wearable cape hardware')
bpy.context.scene.collection.children.link(wear)
for part in [clasp, *clasp.children_recursive]:
    wear.objects.link(part)
corners = [body.matrix_world @ Vector(c) for c in body.bound_box]
cx = (min(p.x for p in corners) + max(p.x for p in corners)) / 2
cy = (min(p.y for p in corners) + max(p.y for p in corners)) / 2
bottom = min(p.z for p in corners)
height = max(p.z for p in corners) - bottom
clasp.parent = armature
clasp.parent_type = 'BONE'
clasp.parent_bone = 'Spine02'
bpy.context.view_layer.update()
clasp.matrix_world = Matrix.Translation((cx, cy + .119*height/1.5, bottom + 1.12*height/1.5))

bpy.context.preferences.filepaths.save_version = 0
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        area.spaces.active.shading.color_type = 'TEXTURE'
bpy.ops.wm.save_as_mainfile(filepath=str(here / 'navigator-wearable-v02.blend'), compress=True)
print('WEARABLE', body.name, len(armature.data.bones), len(clasp.children_recursive), bool(atlas.packed_file))
