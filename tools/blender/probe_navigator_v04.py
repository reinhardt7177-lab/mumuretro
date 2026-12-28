"""Read-only checks of the Navigator fit. Run from a fitting directory.
    blender --background --factory-startup --disable-autoexec -P ... -- path/to/skill/scripts marks2.json
The sampling mesh and the texture masks stay untouched. No change to grading.
"""
from collections import Counter, defaultdict
from pathlib import Path
import sys
import json
import bpy
import numpy as np
from mathutils import Vector


root = Path.cwd()
argv = sys.argv[sys.argv.index('--')+1:]
sys.path.insert(0, str(Path(argv[0]).resolve()))
from paint import View
spec = json.loads((root / argv[1]).read_text(encoding='utf-8-sig'))
body = json.loads((root / 'model.json').read_text(encoding='utf-8-sig'))
world = body['points']
H = body['head']
bpy.ops.wm.open_mainfile(filepath=str(root / 'haired.blend'), load_ui=False, use_scripts=False)
bpy.context.view_layer.update()
scene = bpy.context.scene
graph = bpy.context.evaluated_depsgraph_get()
views = {}
masks = {}
guided = []
for name, entry in spec['views'].items():
    source = bpy.data.images.get('hairmask:' + name)
    if not source:
        continue
    w, h = source.size
    px = np.empty(w*h*4, dtype=np.float32)
    source.pixels.foreach_get(px)
    masks[name] = px.reshape((h, w, 4))[::-1, :, 0] > .5
    views[name] = View(name, entry, world, root, H)
    if entry.get('guided') and not entry.get('pitch'):
        guided.append(name)


def project(point, normal):
    # Closest unoccluded drawing in the direction of the skin.
    for name in sorted(guided, key=lambda k: -normal.dot(views[k].toward())):
        front = views[name].toward()
        if normal.dot(front) < .2:
            break
        if scene.ray_cast(graph, point + front * (.003*H), front)[0]:
            continue
        x, y = (views[name].px(np.array([point]))[0] / 2).astype(int)
        h, w = masks[name].shape
        if 0 <= x < w and 0 <= y < h:
            return name, bool(masks[name][y, x])
    return 'none', False


def check(name):
    m = masks[name][::3, ::3]
    sy, sx = np.nonzero(m)
    samples = np.stack((sx, sy), axis=1)*6+1
    rays = np.stack(views[name].rays(samples), axis=1)
    front = views[name].toward()
    hit = Counter()
    missing = defaultdict(list)
    gaps = Counter()
    # Mark the exact material in front of each wanted root, tip and side lock.
    for xy, ray in zip(samples, rays):
        yes, p, n, _, obj, _ = scene.ray_cast(graph, Vector(ray) + front*20*H, -front)
        label = obj.name if yes else 'background'
        if label == 'hair':
            hit[label] += 1
            continue
        closest, flat = project(p, n) if yes else ('none', False)
        if flat:
            hit['textured'] += 1
            continue
        missing[label].append(xy)
        gaps[closest] += 1
        hit['miss'] += 1
    def info(xy):
        return {
            'count': len(xy),
            'min_10': np.percentile(xy, 10, axis=0).astype(int).tolist(),
            'median': np.median(xy, axis=0).astype(int).tolist(),
            'max_90': np.percentile(xy, 90, axis=0).astype(int).tolist(),
            'locations': Counter('%s,%s' % tuple((q//70)*70) for q in xy).most_common(14),
        }
    print(name, 'rays', len(samples), dict(hit), 'outside closest guide', dict(gaps), flush=True)
    print(name, 'missing by surface', {k:len(v) for k,v in missing.items()}, flush=True)
    return {'samples':len(samples), 'hits':hit, 'sources':gaps, 'misses':{k:info(v) for k,v in missing.items()},
            'xy': {k:np.asarray(v).tolist() for k,v in missing.items()}}


summary = {name:check(name) for name in (argv[2:] or ['head_front'])}
# Keep the knit scarf above both the neckline and the coat. All source
# measurements are expressed in the front drawing's coordinate system.
layers = {}
unit = 2/(spec['xyz']['sole'][2]-spec['views']['front']['points']['crown'][1])
cx, cy = spec['origin']
for row in range(278, 406, 4):
    for x in (425, 447, 465, 497, 537, 557, 570):
        origin = Vector((x-cx, -510, spec['xyz']['sole'][2]-row))*unit
        out = {}
        for name in ('neck', 'skin', 'Jacket', 'Cape', 'Bandana', 'Wrap'):
            ob = bpy.data.objects.get(name)
            if ob is None:
                continue
            hit, pos, _, _ = ob.ray_cast(origin, Vector((0, 1, 0)))
            if hit:
                out[name] = round(pos.y/unit + cy, 2)
        layers['%s/%s'%(x,row)] = out
summary['cloth'] = layers
if (root / 'result.blend').exists():
    bpy.ops.wm.open_mainfile(filepath=str(root / 'result.blend'), load_ui=False, use_scripts=False)
    bpy.context.view_layer.update()
    checked = {}
    for o in bpy.context.scene.objects:
        if o.type != 'MESH' or o.hide_render:
            continue
        mat = o.active_material
        images = []
        if mat and mat.node_tree:
            for node in mat.node_tree.nodes:
                if node.type == 'TEX_IMAGE':
                    tex = node.image
                    assert tex and tex.packed_file and min(tex.size) > 1, (o.name, node.name)
                    images.append([tex.name, list(tex.size)])
        if images:
            checked[o.name] = {'faces': len(o.data.polygons), 'bounds': list(o.dimensions), 'images': images}
    print('embedded', ', '.join('%s %d' % (k, a['faces']) for k, a in checked.items()))
    summary['packed'] = checked
out = root / 'projection.json'
out.write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf8')
print('Projection data',out)
