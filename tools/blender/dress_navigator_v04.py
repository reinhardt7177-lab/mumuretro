"""Model the pilot's tailored hat, goggles and insignia on the measured figure.

Run in the fitting directory with Blender after fit.py. The generated model.json
retains every landmark and group. Only the fitted copy in dressed.blend changes.
Coordinates are in front and left reference pixels, with Z increasing upwards.
"""
import json
from math import sin, cos, pi, sqrt, tau
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector

root = Path.cwd()
bpy.ops.wm.open_mainfile(filepath=str(root / 'base.blend'), load_ui=False, use_scripts=False)
bpy.context.preferences.filepaths.save_version = 0
model_path = root / 'model.json'
model = json.loads(model_path.read_text(encoding='utf-8-sig'))
marks = json.loads((root / 'marks.json').read_text(encoding='utf-8-sig'))
cx, cy = marks['origin']
sole = marks['views']['front']['points']['sole'][1]
unit = 2 / (sole - marks['views']['front']['points']['crown'][1])
groups = model['groups']
for group in ('cap', 'visor', 'keep'):
    groups[group] = []


def point(x, depth, row):
    return Vector((x - cx, depth - cy, sole - row))


def anchor(name):
    return Vector(model['points'][name]) / unit


def srgb(hexcode):
    def linear(x):
        return x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4
    return tuple(linear(v / 255) for v in bytes.fromhex(hexcode)) + (1.0,)


def finish(name, color, metallic=0, rough=.55):
    m = bpy.data.materials.new('Pilot • ' + name)
    m.use_nodes = True
    m.diffuse_color = srgb(color)
    node = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    node.inputs['Base Color'].default_value = m.diffuse_color
    node.inputs['Metallic'].default_value = metallic
    node.inputs['Roughness'].default_value = rough
    return m


navy = finish('Midnight wool', '26334B', 0, .86)
welt = finish('Marine purl', '161D32')
brass = finish('Hammered brass', 'DF9D4C', .55, .34)
glint = finish('Polished bevel', 'FFD885', .5, .23)
bronze = finish('Aged shoulder', '9C5029', .42, .49)
strap = finish('Saddle leather', '713D28', 0, .61)
edge = finish('Leather binding', '3E221B')
blue = finish('Blue smoke glass', '283447', .21, .16)
thread = finish('Ochre thread', 'DFB170')


def mesh(name, mat, verts, faces, group='keep', smooth=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(v * unit) for v in verts], [], faces)
    data.update()
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    for p in data.polygons:
        p.use_smooth = smooth
    data.materials.append(mat)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    groups[group].append(obj.name)
    return obj


def loft(name, mat, rows, group='keep', loop=False, smooth=True):
    count = len(rows[0])
    faces = []
    for j in range(len(rows) if loop else len(rows) - 1):
        a, b = count * j, count * ((j + 1) % len(rows))
        for i in range(count):
            k = (i + 1) % count
            faces.append((a+i, a+k, b+k, b+i))
    if not loop:
        faces += [tuple(reversed(range(count))), tuple(range(b, b+count))]
    return mesh(name, mat, [p for row in rows for p in row], faces, group, smooth)


def axes(normal):
    n = Vector(normal).normalized()
    a = Vector((1, 0, 0)) if abs(n.x) < .92 else Vector((0, 1, 0))
    u = (a - n * n.dot(a)).normalized()
    return n, u, n.cross(u)


def turn(name, mat, center, normal, profile, sides=48, loop=False, stretch=1):
    n, u, v = axes(normal)
    wheel = [u * cos(tau*i/sides) + v * (sin(tau*i/sides) * stretch) for i in range(sides)]
    rings = [[center + n * z + r * vec for vec in wheel] for z, r in profile]
    return loft(name, mat, rings, loop=loop)


def cord(name, mat, path, radius, loop=False, sides=6):
    rows = []
    last = None
    for i, p in enumerate(path):
        prev = path[i-1] if loop or i else p
        nxt = path[(i+1) % len(path)] if loop or i+1 < len(path) else p
        n, x, y = axes(nxt-prev)
        if last is not None:
            x = (last-n * last.dot(n)).normalized()
            y = n.cross(x)
        last = x
        rows.append([p + radius * (x*cos(k*tau/sides) + y*sin(k*tau/sides)) for k in range(sides)])
    return loft(name, mat, rows, loop=loop)


def rect(name, mat, center, u, v, width, height, radius, thickness):
    pts = []
    for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        a = sx*(.5*width - radius)
        b = sy*(.5*height - radius)
        for k in range(5):
            angle = (i + k*.25)*.5*pi
            pts.append(center + u*(a+cos(angle)*radius) + v*(b+sin(angle)*radius))
    return cord(name, mat, pts, thickness, True, 8)


def ease(a, b, v):
    t = min(1., max(0., (v-a)/(b-a)))
    return (3-2*t)*t*t


# Soft eight-gore cap. The disc tips forward in local Y, and the cockade
# leans very slightly to the wearer's left, as seen in the source sketch.
def hat(x, y, h):
    return point(499+x+.13*h, 513+.943*y-.333*h, 126+.333*y-.943*h+.034*x)


def rounded(theta, radius, h, puff=None):
    # The crown recedes behind the leather goggles. The band has its
    # own circular section and is not indented.
    recessed = 0 if puff is None else .37 * max(0, cos(theta))**1.35 * ease(1, 33, h)
    puff = puff or 0
    r = radius - puff * (0.5+0.5*cos(8*theta))**4
    return hat(r*sin(theta), -r*cos(theta)*(1-recessed), h)


def crown_band(a, r, h):
    # After the crown is blocked the lower binding rests against the curls.
    # Drop it over the temples without dragging down the goggle bridge.
    seat = 1 + 3.4*max(0, -cos(a))**2 + 4.8*sin(a)**2
    return rounded(a, r, h - seat*(1-ease(4, 27, h)))


def cap():
    band = [(-8, 101), (-8, 104), (-7, 106), (-3, 106), (10, 108),
            (20, 109), (24, 109), (28, 105), (28, 100)]
    roll = [(20, 96, 0), (21, 105, 0), (22, 112, .5), (23, 117, .7),
            (25, 121, 1), (29, 123, 1.3), (33, 123.5, 1.3), (41, 122, 1.4),
            (48, 119, 1.5), (55, 114, 1.6), (61, 108, 1.7), (68, 98, 2),
            (77, 84, 2), (84, 71, 1.7), (90, 58, 1.5), (93, 44, 1.1),
            (95, 28, .8), (95.6, 12, .2), (95.7, 5, 0)]
    loft('Cap.Waist', navy, [[crown_band(k*tau/80, r, h) for k in range(80)]
                             for h, r in band], 'cap', True)
    # Fold the padded lining around the inner forehead. The band on the
    # outside is wider than the skull so that the hair fits at the nape.
    lining = []
    sections = [(18, 100), (9, 102), (-4, 103), (-7, 102), (-8, 98),
                (-8.5, 94), (-9, 90), (-8.5, 85), (-7, 82), (-4, 80),
                (2, 81), (8, 84), (15, 90)]
    for h, r in sections:
        row = []
        for k in range(96):
            a = k*tau/96
            forehead = ease(0, .59, cos(a)) * (1-ease(88, 103, r))
            row.append(crown_band(a, r-4*forehead, h-6.5*forehead))
        lining.append(row)
    loft('Cap.Sweatband', welt, lining, loop=True)
    loft('Cap.Gores', navy, [[rounded(k*tau/128, r, h, p) for k in range(128)]
                             for h, r, p in roll], 'cap')
    cord('Cap.Welt', welt, [crown_band(k*tau/96, 105.5, -7.3) for k in range(96)], 1.42, True)
    cord('Cap.Selvedge', thread, [crown_band(k*tau/96, 106.3, -4.6) for k in range(96)], .53, True)
    top = hat(0, 0, 95.7)
    normal = (hat(0, 0, 1)-hat(0, 0, 0)).normalized()
    turn('Cap.Button', navy, top, normal,
         [(-1.8, 9), (-.1, 12), (2, 11.8), (4, 10), (5, 6), (5.6, 1)], 28)
    turn('Cap.ButtonBraid', brass, top, normal, [(0, 11.7), (.8, 12.3), (1.6, 11.9)], 28)
    # Eight gentle grooves in the roll carry the projected seam stitches.
    visor()


def peak_row(x):
    # Fit to the lower of the two lines of braid in the
    # 1338 px front drawing. Preserve the rolled-up corner on the left.
    braid = [(431, 360), (436, 364), (450, 372), (472, 375), (490, 373),
             (518, 364), (552, 352), (594, 338), (640, 325), (677, 318),
             (710, 315), (739, 314), (781, 316), (810, 320), (846, 327),
             (878, 337), (900, 345), (944, 366), (963, 378), (984, 394),
             (993, 404), (999, 411), (1003, 418), (1006, 429)]
    # Monotone cubic Hermite interpolation keeps the peak and valley level.
    def slope(i):
        (x0, y0), (x1, y1) = braid[i:i+2]
        return (y1-y0)/(x1-x0)

    def tangent(i):
        if i == 0 or i == len(braid)-1:
            return slope(0 if not i else i-1)
        u, v = slope(i-1), slope(i)
        return 2*u*v/(u+v) if u*v > 0 else 0

    sx = 686.04 + 2.9569*(x-501)
    i = next((i for i, p in enumerate(braid[1:]) if p[0] >= sx), len(braid)-2)
    (x0, y0), (x1, y1) = braid[i:i+2]
    dx = x1-x0
    t = min(1., max(0., (sx-x0)/dx))
    sy = y0 + (y1-y0)*t*t*(3-2*t) + dx*t*(1-t)*((1-t)*tangent(i)-t*tangent(i+1))
    return 1419 + (sy-4197.2747)/2.9569 + .45


def visor():
    # Asymmetric outer edge sweeps back towards a continuous inner seat.
    def panel(u, v, h=0):
        sx = sin(u*pi*.5)
        r = cos(u*pi*.5)
        inside = 507 + 92*sx
        depth = sqrt(103**2 - (inside-499)**2)
        outside = 519.2 + 97*sx - 7.5*sx*sx
        x = (1-v)*outside + v*inside
        y = (1-v)*(365 + 90*(1-r) + 18*sx) + v*(516 - .943*depth)
        z = (1-v)*peak_row(outside) + v*(130 - .333*depth + 3*sx)
        z += 1.4*sin(pi*v) + h + v*(1-v)*2
        return point(x, y, z)
    cross = [(0, -.9), (.03, -1.8), (.1, -2.2), (.25, -2.25),
             (.52, -2.35), (.81, -2.5), (1, -2.2), (1, 2.35),
             (.73, 2.3), (.45, 2.45), (.19, 3), (.04, 3.25), (0, 1.65)]
    us = [i/40 for i in range(-40, 41)]
    loft('Cap.Peak', navy, [[panel(u, v, h) for v, h in cross] for u in us], 'visor')
    cord('Cap.Binding', welt, [panel(u, 0, 1.61) for u in us], 1.64, sides=8)
    cord('Cap.Piping', brass, [panel(u, -.007, -.45) for u in us], .7, sides=8)


def enamel():
    # The lens and its thin concentric bezels take their enamel and the
    # painted studio reflection from the enlarged portrait. The leather
    # backing and the bridge remain separate surfaces on the cap.
    ref = bpy.data.images.load(str(root / 'head_front.png'), check_existing=True)
    if not ref.packed_file:
        ref.pack()
    sx, sy = ref.size
    scale, tx, ty = 2059.4862, 686.0399, 4197.2747
    materials = {}
    for obj in bpy.context.scene.objects:
        part = obj.name.split('.')
        if part[0] != 'Optic' or part[1] not in ('Rim','Lip','Gasket','Sky','Case','CaseLight'):
            continue
        base = obj.active_material
        if base.name not in materials:
            mat = base.copy()
            mat.name = base.name + ' inlay'
            tree = mat.node_tree
            tex = tree.nodes.new('ShaderNodeTexImage')
            tex.image = ref
            tex.location = (-540, 80)
            shader = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
            tree.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
            materials[base.name] = mat
        obj.data.materials[0] = materials[base.name]
        uv = obj.data.uv_layers.new(name='Enamel')
        barrel = part[1] in ('Case','CaseLight')
        for face in obj.data.polygons:
            for loop_id in face.loop_indices:
                v = obj.data.vertices[obj.data.loops[loop_id].vertex_index]
                x, _, z = v.co
                u, t = tx+x*scale, ty-z*scale
                if barrel and face.normal.y > -.37:
                    # Use brass from the lower barrel for the receding
                    # side. This keeps the reflection inside the glass.
                    u,t = (588,279) if x < 0 else (847,283)
                uv.data[loop_id].uv = u/sx, 1-t/sy


def goggles():
    # Recessed double rim and convex glass have distinct roughness.
    inner = []
    # Ellipses fitted to 24 radial measurements per lens. Their minor
    # axes set the tilt of the actual glass and its copper housing.
    for key, normal, centre in (('lens_l', (-.157, -.723, .673), (475.1,403,66.6)),
                                ('lens_r', (.397, -.689, .606), (566.8,413,71.4))):
        n, u, v = axes(normal)
        c = point(*centre)
        turn('Optic.Leather', edge, c, n,
             [(-34, 25), (-30, 31), (-25, 35), (-22, 36), (-18, 35.7), (-16, 30)])
        turn('Optic.Socket', bronze, c, n,
             [(-21, 33), (-20, 36.1), (-17, 36.4), (-15, 35), (-6, 34.5), (-4, 32)])
        turn('Optic.Case', brass, c, n,
             [(-19, 35), (-18.3, 36.4), (-17, 36.8), (-9, 36), (-8, 35.8), (-7, 34)])
        turn('Optic.CaseLight', glint, c, n,
             [(-18, 36.6), (-17.3, 37.1), (-16.4, 36.8), (-16, 36.4)], loop=True)
        turn('Optic.Rim', brass, c, n,
             [(-9, 31), (-6, 33), (0, 32.7), (2, 32), (2.6, 30.2), (1.9, 28.7),
              (.1, 28), (-5, 28.1)], loop=True)
        turn('Optic.Lip', glint, c, n,
             [(1.8, 32), (2.6, 31.6), (2.94, 30.6), (2.65, 30.1), (2.3, 30.6)], loop=True)
        turn('Optic.Gasket', edge, c, n, [(-5, 28), (.8, 28.8), (.9, 26.8), (-5, 26)], loop=True)
        turn('Optic.Sky', blue, c, n, [(-6, 27.8), (-.9, 27.8), (.34, 25),
             (1.55, 21), (2.95, 15), (3.94, 7), (4.16, 2)], stretch=.995)
        inner.append(c + n*(-12) + u*(29 if key.endswith('l') else -29))
    path = []
    for i in range(21):
        t = i / 20
        path.append(inner[0].lerp(inner[1], t) + Vector((0, -13, 9))*(4*t*(1-t)))
    cord('Optic.Bridge', brass, path, 3.5, sides=10)
    turn('Optic.Key', glint, path[10], (0, -.45, .9),
         [(0, 2.8), (4, 3.1), (5.5, 4), (7, 4), (8, 3)], 20)
    enamel()
    rigging()


def rigging():
    # Bent leather straps sit flush against the band, then rise towards
    # the hinge of each goggle. All distances follow the eight-panel crown.
    def band(a, r, h):
        return crown_band(a, r, h)
    def basis(a, r, h):
        c = band(a, r, h)
        u = (band(a+.01, r, h)-band(a-.01, r, h)).normalized()
        vertical = band(a, r, h+.01)-band(a, r, h-.01)
        v = (vertical - u*vertical.dot(u)).normalized()
        n = u.cross(v).normalized()
        return c, u, v, n
    def belt(a0, a1, heights, radius, count=32):
        ring = []
        stitch = [[], []]
        for k in range(count + 1):
            f = k/count
            t = a0 + f*(a1-a0)
            h = heights(f)
            r = radius(f)
            e = 1 - .36*max(0, (f-.95)/.05)**2
            ring.append([band(t, r+dr, h+dh*e) for dr, dh in
                        [(-4, -9), (-1, -9), (0, -8), (0, 8), (-1, 9),
                         (-4, 9), (-5, 7), (-5, -7)]])
            for j in range(2):
                stitch[j].append(band(t, r+.01, h+(j-.5)*13*e))
        loft('Harness.Calfskin', strap, ring)
        for path in stitch:
            cord('Harness.Thread', thread, path, .48, sides=5)
    # Leather folds support the rectangular frames on a curved strap.
    def fold(a, r, h, w, ht, depth):
        strip = []
        for x in (-w, 0, w):
            strip.append([band(a+x/r, r+dr, h+dh) for dr, dh in
                         [(-2, -ht), (depth, -ht), (depth+.25, -ht+.5),
                          (depth+.25, ht-.5), (depth, ht), (-2, ht)]])
        loft('Harness.Fold', strap, strip)

    for sign in (-1, 1):
        start = .51 if sign < 0 else .78
        end = pi-.344

        def strap_height(t):
            return 11.3 + 4.6*(1-ease(start, 1.07, t)) - 5.6*ease(1.75, 2.78, t)

        def strap_radius(t):
            return 112.7 + 6.8*(1-ease(start, start+.37, t)) - 2.8*ease(1.8, 2.9, t)

        # Follow the circular seat all the way to the two back keepers.
        # The keeper and the pin face the tangent of the same belt.
        belt(sign*start, sign*end, lambda f: strap_height(start+(end-start)*f),
             lambda f: strap_radius(start+(end-start)*f), 48)
        t = 1.56
        c, u, v, n = basis(sign*t, strap_radius(t)+1.61, strap_height(t))
        fold(sign*t, strap_radius(t), strap_height(t), 10, 9, 1)
        rect('Harness.Buckle', brass, c, u, v, 24, 19, 4, 1.98)
        cord('Harness.Pin', glint, [c-sign*u*13+n, c-sign*u*5+1.5*n], 1.22)
        t = start+.059
        c, u, v, n = basis(sign*t, strap_radius(t)+1.5, strap_height(t))
        rect('Harness.Loop', bronze, c, u, v, 9, 21, 2.7, 1.45)
        t = start+.196
        c, u, v, n = basis(sign*t, strap_radius(t), strap_height(t))
        turn('Harness.Rivet', brass, c, n, [(-2, 4), (0, 4.5), (1.7, 3), (2, 1.5)], 18)
    belt(pi-.42, pi+.42, lambda f: 5.5, lambda f: 111.1)
    c, u, v, n = basis(pi, 114.1, 4.7)
    fold(pi, 111.1, 4.7, 12.5, 9, 2.25)
    rect('Harness.SternBuckle', brass, c, u, v, 27, 20, 4, 2.55)
    cord('Harness.Hook', glint, [c-u*15+n, c-u*6+1.7*n], 1.16)
    for sign in (-1, 1):
        d, w, z, axis = basis(pi+sign*.43, 112.55, 5.5)
        rect('Harness.Keeper', bronze, d, w, z, 6, 19, 2.2, 1.5)
        for k in (.193, .278):
            d, w, z, axis = basis(pi+sign*k, 111.95, 5.5)
            turn('Harness.Eyelet', edge, d, axis, [(-1.35, 1.8), (.3, 1.7)], 10)


def ray(name, center, normal):
    vec = Vector(normal).normalized()
    hit, pos, n, _ = bpy.data.objects[name].ray_cast((center+vec*500)*unit, -vec)
    if not hit:
        raise ValueError(f'Missed {name} at {center}')
    return pos/unit, n if n.dot(vec) > 0 else -n


def star(name, center, axis, size):
    n, u, v = axes(axis)
    points = []
    faces = []
    for i in range(16):
        a = i*pi/8
        r = size * (.36 if i % 2 else (.76 if i % 4 else 1))
        points.append(center + (u*sin(a) + v*cos(a))*r + n*(0 if i % 2 else 1.6))
        faces.append((i, (i+1) % 16, 16))
        faces.append(((i+1) % 16, i, 17))
    points.extend((center+n*7, center-n*4))
    pin = mesh(name, brass, points, faces, smooth=False)
    # Map facets to the real insignia in the frontal drawing. The clasp
    # still stands proud of the garment and has its own ridges on the back.
    cloth = bpy.data.objects['Optic.Case'].active_material
    sx, sy = next(n.image for n in cloth.node_tree.nodes if n.type=='TEX_IMAGE').size
    pin.data.materials[0] = cloth
    uv = pin.data.uv_layers.new(name='Compass')
    for loop in pin.data.loops:
        i = loop.vertex_index
        a = i*pi/8
        r = 0 if i >= 16 else 51 * (.22 if i % 2 else (.68 if i % 4 else 1))
        uv.data[loop.index].uv = ((980+r*sin(a))/sx, 1-(1107-r*cos(a))/sy)


def drape():
    # Ease the sleeve cap underneath the overhanging shoulder. The measured
    # shirt and cape would otherwise share the same surface at the collar.
    for part in ('Sleeve_l', 'Sleeve_r'):
        ob = bpy.data.objects[part]
        for vert in ob.data.vertices:
            x, y, z = vert.co/unit
            row = sole-z
            f = 1-ease(424, 474, row)
            vert.co.x = (x + (-1 if x > 0 else 1)*f*14)*unit
            vert.co.y = (y + (cy+23-(y+cy))*.46*f)*unit
        ob.data.update()
    ob = bpy.data.objects['Jacket']
    for vert in ob.data.vertices:
        x, y, z = vert.co/unit
        row = sole-z
        f = (1-ease(384, 457, row)) * (1-ease(-48, -28, y))
        inset = (1-ease(324, 369, row)) * (1-ease(-30, 10, y))
        vert.co.y += (inset*(13+7*ease(30, 60, abs(x)))-f*(6-17*ease(64, 95, abs(x))))*unit
        vert.co.z -= (1-ease(310, 363, row))*max(0, 19-.12*abs(x))*unit
    ob.data.update()
    # Bring the rolled front over the collar. The measured back lip sits
    # lower than the outer curls, visible in the two 135 degree views.
    ob = bpy.data.objects['Bandana']
    for vert in ob.data.vertices:
        x, y, z = vert.co/unit
        row = sole-z
        front = 1-ease(-46, 5, y)
        fold = ease(300, 330, row)
        vert.co.y -= front*(2.6+fold*10)*unit
        vert.co.z -= (ease(-5, 44, y)*(1-ease(264, 307, row))*5
                      + front*fold*1.0)*unit
        vert.co.x += ease(274, 317, row)*x*.014*unit
    ob.data.update()
    # The hanging end tucks under the wrap, then clears the jacket down
    # the left lapel. From the front it must not start inside the coat.
    ob = bpy.data.objects['Wrap']
    for vert in ob.data.vertices:
        x, y, z = vert.co/unit
        row = sole-z
        head = 1-ease(334, 386, row)
        vert.co.y -= head*23*unit
        vert.co.x += head*((x-54)*.14-2.6)*unit
    ob.data.update()
    bpy.context.view_layer.update()
    for label, name, direction, size in (('Chest', 'pin', (0, -1, 0), 22),
                                         ('Mantle', 'rearStar', (0, 1, 0), 28)):
        c, n = ray('Cape', anchor(name), direction)
        star('Rose.'+label, c+n*1.6, n, size)
    c, n = ray('Belt', point(501, 410, 564), (0, -1, 0))
    n, u, v = axes(n)
    rect('Waist.Square', brass, c+n*4, u, v, 44, 39, 5, 3.3)
    cord('Waist.Pin', glint, [c-u*23+n*8, c-u*10+n*8], 2.4)


cap()
goggles()
drape()
bpy.context.view_layer.update()
print('Fitted hardware', len(groups['keep']), sum(len(o.data.polygons)
      for o in bpy.context.scene.objects if o.name in groups['keep']), 'faces')
bpy.ops.wm.save_as_mainfile(filepath=str(root / 'dressed.blend'), compress=True)
model_path.write_text(json.dumps(model, ensure_ascii=False, indent=1), encoding='utf8')
