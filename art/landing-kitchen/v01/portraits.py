"""Render all six notebook meals from the editable kitchen source, in one Blender process."""
from pathlib import Path
import json
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
SCRATCH = ROOT / 'tmp/graphics-20261203/kitchen/portraits'
REPORT = ROOT / 'reports/2026-12-03/kitchen'
SCRATCH.mkdir(parents=True,exist_ok=True)
REPORT.mkdir(parents=True,exist_ok=True)
source=bpy.context.scene
collections={c.name:c for c in source.collection.children}
editable={name:sum(o.type=='MESH' for o in c.objects) for name,c in collections.items()}
assert len(editable)==19 and min(editable.values())>0
assert all(o.data.color_attributes.get('Pigment')
           for c in collections.values() for o in c.objects if o.type=='MESH')
stage=bpy.data.scenes.new('Notebook meal portraits')
bpy.context.window.scene=stage
stage.render.engine='CYCLES'
stage.cycles.device='CPU'
stage.cycles.samples=20
stage.cycles.use_denoising=False
stage.render.threads_mode='FIXED'
stage.render.threads=2
stage.render.film_transparent=True
stage.render.resolution_x=stage.render.resolution_y=384
stage.render.resolution_percentage=100
stage.render.image_settings.file_format='PNG'
stage.render.image_settings.color_mode='RGBA'
stage.view_settings.view_transform='AgX'
world=bpy.data.worlds.new('Neutral daylight')
stage.world=world
world.use_nodes=True
sky=world.node_tree.nodes['Background']
sky.inputs['Color'].default_value=(.81,.86,.94,1)
sky.inputs['Strength'].default_value=.52
target=Vector((0,0,.12))
def point_at(obj):
    obj.rotation_euler=(target-obj.location).to_track_quat('-Z','Y').to_euler()
def area(name,at,power,size,color):
    light=bpy.data.lights.new(name,'AREA');light.energy=power;light.shape='DISK';light.size=size;light.color=color
    ob=bpy.data.objects.new(name,light);stage.collection.objects.link(ob);ob.location=at;point_at(ob)
area('Window at left',(-1.55,-2.35,3.1),120,2,(1,.88,.71))
area('Sky from right',(2.65,-.38,2.08),58,2.5,(.72,.84,1))
area('Rim on slip glaze',(-.11,2.4,2.15),65,1.5,(1,.94,.81))
camera_data=bpy.data.cameras.new('Meal camera')
camera=bpy.data.objects.new('Meal camera',camera_data)
stage.collection.objects.link(camera)
stage.camera=camera
camera.location=(.48,-1.82,2.10)
point_at(camera)
camera_data.type='ORTHO';camera_data.ortho_scale=.96

def display(source_name,offset):
    objects=[]
    for o in collections[source_name].objects:
        if o.type!='MESH':continue
        item=bpy.data.objects.new(o.name+' portrait',o.data)
        stage.collection.objects.link(item)
        item.location=(0,0,offset)
        objects.append(item)
    return objects

display('IngredientPlate',0)
recipes=['stew_rabbit','roast_deer','porridge_chicken','braise_boar','soup_forest','legend']
for key in recipes:
    food=display(key,.106)
    stage.render.filepath=str(SCRATCH/(key+'.png'))
    bpy.ops.render.render(write_still=True,scene=stage.name)
    for o in food:bpy.data.objects.remove(o,do_unlink=True)
(REPORT/'blender-audit.json').write_text(json.dumps({'pass':True,'version':bpy.app.version_string,
    'source':Path(bpy.data.filepath).name,'parts':editable,'meshCount':sum(editable.values()),
    'portraits':recipes,'renderer':'Cycles CPU / 2 threads / 384 x 384'},indent=2),encoding='utf8')
