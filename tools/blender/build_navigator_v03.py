"""하늘의 항해사 v03. 몸과 뼈대는 v02를 그대로 쓰고 깨진 머리만 새로 만든다.

blender --background --factory-startup --python tools/blender/build_navigator_v03.py -- [미리보기 이름]
머리·머리카락·모자·고글·목도리·활공막 두루마리는 여기 숫자로 짓는다. 옷감은 매끈하게 다시 칠한다.
"""
import bpy, math, sys, os
import numpy as np
from mathutils import Vector, Quaternion, Matrix
from mathutils.bvhtree import BVHTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = ROOT + '/assets/characters/sky-navigator/navigator-v02.glb'
OUT = ROOT + '/assets/characters/sky-navigator/navigator-v03.glb'
PREVIEW = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else None

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
body = bpy.data.objects['char1']
for o in list(bpy.data.objects):
    if o not in (arm, body): bpy.data.objects.remove(o)
MW = body.matrix_world.copy(); INV = MW.inverted()


def lin(hexa):
    c = [(hexa >> s & 255) / 255 for s in (16, 8, 0)]
    return np.array([v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c])


# ---------------------------------------------------------------- 옷감 다시 칠하기
def paint(image):
    w, h = image.size
    a = np.empty(w * h * 4, np.float32); image.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[..., :3].astype(np.float64)
    a = (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4  # 1024
    n, r = a.shape[0], 3
    # 쿠와하라: 네 귀퉁이 가운데 가장 고른 쪽의 평균. 자글자글한 결은 없애고 솔기는 남긴다.
    p = np.pad(a, ((r, r), (r, r), (0, 0)), 'edge'); lum = p.mean(2)
    def box(x):
        c = np.pad(x.cumsum(0).cumsum(1), ((1, 0), (1, 0)) + ((0, 0),) * (x.ndim - 2)); k = r + 1
        return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / k ** 2
    mean, var = box(p), box(lum ** 2) - box(lum) ** 2
    best, out = np.full((n, n), 9.), np.zeros_like(a)
    for dy in (0, r):
        for dx in (0, r):
            v = var[dy:dy + n, dx:dx + n]; hit = v < best
            best[hit] = v[hit]; out[hit] = mean[dy:dy + n, dx:dx + n][hit]
    a = out
    R, G, B = a[..., 0], a[..., 1], a[..., 2]; top = a.max(2)
    blue = np.clip((B - R) * 7, 0, 1)[..., None]
    brown = np.clip((R - B) * 5, 0, 1)[..., None] * np.clip((.52 - top) * 6, 0, 1)[..., None]
    warm = np.clip((R - B) * 4, 0, 1)[..., None] * np.clip((top - .55) * 5, 0, 1)[..., None]
    a = a * (1 - blue) + blue * a * np.array([1.0, 1.42, 1.62])
    a = a * (1 - brown) + brown * np.clip(a * np.array([1.75, 1.45, 1.25]) + .012, 0, 1)
    a = a * (1 - warm) + warm * np.clip(a * np.array([1.12, 1.0, .74]), 0, 1)
    a = np.clip(a, 0, 1)
    img = bpy.data.images.new('Navigator v03 cloth', n, n)
    img.pixels.foreach_set(np.concatenate([a, np.ones((n, n, 1))], 2).astype(np.float32).ravel())
    img.file_format = 'JPEG'; img.pack()
    return img, a


mat = body.data.materials[0]
tex = next(n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and n.image.size[0] == 2048)
cloth, pixels = paint(tex.image); tex.image = cloth

# ---------------------------------------------------------------- 몸: 머리를 떼고 손발을 조금 키운다
me = body.data; names = [g.name for g in body.vertex_groups]
weight = np.zeros((len(me.vertices), len(names)))
for v in me.vertices:
    for g in v.groups: weight[v.index, g.group] = g.weight
P = np.array([MW @ v.co for v in me.vertices])
heady = weight[:, [names.index(n) for n in ('Head', 'head_end', 'headfront') if n in names]].sum(1) > .5
heady |= (P[:, 2] > 1.235)


def thicken(p, a, b, k, z0=None):
    a, b = np.array(a), np.array(b); d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0, 1)[:, None]
    q = a + d * t
    return q + (p - q) * k


for side, s in (('Left', 1), ('Right', -1)):
    leg = weight[:, names.index(side + 'Leg')] + weight[:, names.index(side + 'Foot')] + weight[:, names.index(side + 'ToeBase')]
    boot = np.clip((.33 - P[:, 2]) / .12, 0, 1) * np.clip(leg * 1.5, 0, 1)
    P += (thicken(P, (s * .113, .0, .03), (s * .101, -.01, .43), 1.17) - P) * boot[:, None]
    fore = np.clip(weight[:, names.index(side + 'ForeArm')] + weight[:, names.index(side + 'Hand')], 0, 1)
    P += (thicken(P, (s * .265, .014, .969), (s * .381, -.007, .826), 1.14) - P) * fore[:, None]
for v, p in zip(me.vertices, P): v.co = INV @ Vector(p)

uv = me.uv_layers.active.data
tint = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
red, slate, white = lin(0xef4a2b), np.array([.98, .74, .56]), np.ones(3)
n = pixels.shape[0]
for f in me.polygons:
    c = P[list(f.vertices)].mean(0)
    u = np.mean([uv[i].uv[:] for i in f.loop_indices], 0) % 1
    px = pixels[int(u[1] * (n - 1)), int(u[0] * (n - 1))]
    pale = px.min() > .5 and px.max() - px.min() < .24
    k = white
    if pale and c[2] > 1.02 and (c[2] > 1.115 or c[0] > .022 and c[1] < -.05): k = red
    elif c[2] < .73 and c[2] > .2 and px[2] > px[0]: k = slate
    for i in f.loop_indices: tint.data[i].color = (*k, 1)
bvh = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(f.vertices) for f in me.polygons if not heady[list(f.vertices)].any()])
import bmesh
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(heady)[0]], context='VERTS'); bm.to_mesh(me); bm.free()

# ---------------------------------------------------------------- 새 부품을 모으는 그릇
VS, FS, CS, BS, SM = [], [], [], [], []


def add(verts, faces, colour, bone, smooth=True):
    """colour: 한 색이거나 꼭짓점마다의 색."""
    k = len(VS); VS.extend(Vector(v) for v in verts)
    c = lin(colour) if isinstance(colour, int) else colour
    CS.extend([c] * len(verts) if not isinstance(c, list) else c)
    BS.extend([bone] * len(verts)); FS.extend([[k + i for i in f] for f in faces]); SM.extend([smooth] * len(faces))


def grid(fn, m, k, closed_u=False, flip=False):
    """fn(u,v), u in 0..1 (m칸), v in 0..1 (k칸)"""
    vs = [fn(i / m, j / k) for j in range(k + 1) for i in range(m if closed_u else m + 1)]
    w = m if closed_u else m + 1; fs = []
    for j in range(k):
        for i in range(m):
            a, b = j * w + i, j * w + (i + 1) % w
            f = [a, b, b + w, a + w]; fs.append(f[::-1] if flip else f)
    return vs, fs


def blob(c, r, colour, bone, rot=None, m=20, k=12, shape=None, smooth=True):
    c = Vector(c); q = rot or Quaternion()
    def at(u, v):
        t, f = u * 2 * math.pi, (v - .5) * math.pi
        d = Vector((math.cos(t) * math.cos(f), math.sin(t) * math.cos(f), math.sin(f)))
        s = shape(d, t) if shape else 1
        return c + q @ Vector((d.x * r[0], d.y * r[1], d.z * r[2])) * s
    add(*grid(at, m, k, True), colour, bone, smooth)


def tube(points, radius, colour, bone, m=10, flat=1., closed=False, normal=None, caps=True):
    """점을 따라가는 관. radius는 수 또는 t->수. normal(p)를 주면 납작한 면이 그쪽을 본다."""
    pts = [Vector(p) for p in points]; N = len(pts); vs = []
    for i, p in enumerate(pts):
        if closed: d = pts[(i + 1) % N] - pts[i - 1]
        else: d = pts[min(i + 1, N - 1)] - pts[max(i - 1, 0)]
        d.normalize(); up = (normal(p) if normal else Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((0, 1, 0)))
        s = d.cross(up).normalized(); up = s.cross(d)
        r = radius(i / (N - 1)) if callable(radius) else radius
        vs += [p + s * math.cos(a) * r + up * math.sin(a) * r * flat for a in (2 * math.pi * j / m for j in range(m))]
    fs = [[i * m + j, i * m + (j + 1) % m, ((i + 1) % N) * m + (j + 1) % m, ((i + 1) % N) * m + j]
          for i in range(N if closed else N - 1) for j in range(m)]
    if caps and not closed: fs += [list(range(m))[::-1], [(N - 1) * m + j for j in range(m)]]
    c = [colour(i / (N - 1)) for i in range(N) for _ in range(m)] if callable(colour) else colour
    add(vs, fs, c, bone)


def bez(a, b, c, k=9):
    a, b, c = Vector(a), Vector(b), Vector(c)
    return [a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t for t in (i / k for i in range(k + 1))]


# ---------------------------------------------------------------- 얼굴
SK = Vector((0, -.004, 1.348)); RX, RY, RZ = .139, .130, .142
SKIN, SHADE = 0xffd3ab, 0xf3a884


def jaw(z):
    t = max(0, (SK.z - z) / RZ); return 1 - .27 * t * t + .05 * math.sin(math.pi * min(1, t))


def skull(d, _):
    return 1
def head_at(u, v):
    t, f = u * 2 * math.pi, (v - .5) * math.pi
    z = SK.z + RZ * math.sin(f); k = jaw(z) * math.cos(f)
    return Vector((RX * math.cos(t) * k, SK.y + RY * math.sin(t) * k, z))
vs, fs = grid(head_at, 40, 26, True)
add(vs, fs, [lin(SKIN) * (1 - g) + lin(SHADE) * g for g in (max(0, min(1, (1.262 - v.z) / .05)) * .75 for v in vs)], 'Head')
blob((0, .004, 1.215), (.052, .050, .062), SHADE, 'neck')
for s in (-1, 1):
    blob((s * .137, .012, 1.322), (.020, .030, .038), SKIN, 'Head', Quaternion((0, 0, 1), s * .35))
    blob((s * .149, .004, 1.322), (.008, .016, .024), SHADE, 'Head', Quaternion((0, 0, 1), s * .35))


def on_face(x, z, lift):
    k = jaw(z) * math.sqrt(max(1e-4, 1 - ((z - SK.z) / RZ) ** 2))
    y = -RY * k * math.sqrt(max(0, 1 - (x / (RX * k)) ** 2))
    p = Vector((x, SK.y + y, z)); q = Vector((x / RX ** 2, y / RY ** 2, (z - SK.z) / RZ ** 2)).normalized()
    return p + q * lift


def decal(x, z, rx, rz, colour, lift, edge=None, tilt=0, m=28, rings=4):
    vs, cs = [on_face(x, z, lift)], [lin(colour)]
    for j in range(1, rings + 1):
        for i in range(m):
            a = 2 * math.pi * i / m; r = j / rings
            u, w = rx * math.cos(a) * r, rz * math.sin(a) * r
            vs.append(on_face(x + u * math.cos(tilt) - w * math.sin(tilt), z + u * math.sin(tilt) + w * math.cos(tilt), lift))
            cs.append(lin(colour) * (1 - r) + lin(edge) * r if edge else lin(colour))
    fs = [[0, 1 + (i + 1) % m, 1 + i] for i in range(m)]
    fs += [[1 + j * m + i, 1 + j * m + (i + 1) % m, 1 + (j + 1) * m + (i + 1) % m, 1 + (j + 1) * m + i][::-1][::-1] for j in range(rings - 1) for i in range(m)]
    # 얼굴 앞(-Y)을 보도록 감는다
    fixed = []
    for f in fs:
        a, b, c = (vs[f[0]], vs[f[1]], vs[f[2]])
        fixed.append(f if (b - a).cross(c - a).y < 0 else f[::-1])
    add(vs, fixed, cs, 'Head')


def stroke(points, width, colour, lift):
    """얼굴 위의 붓자국. points: (x,z)"""
    N = len(points); vs = []
    for i, (x, z) in enumerate(points):
        a, b = points[max(0, i - 1)], points[min(N - 1, i + 1)]
        d = Vector((b[0] - a[0], b[1] - a[1])).normalized(); w = width(i / (N - 1)) / 2
        vs += [on_face(x - d.y * w, z + d.x * w, lift), on_face(x + d.y * w, z - d.x * w, lift)]
    fs = []
    for i in range(N - 1):
        f = [2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2]; a, b, c = (vs[k] for k in f[:3])
        fs.append(f if (b - a).cross(c - a).y < 0 else f[::-1])
    add(vs, fs, colour, 'Head')


INK = 0x3a1d16
for s in (-1, 1):
    ex, ez = s * .053, 1.318
    decal(s * .083, 1.283, .024, .017, 0xff9a86, .0012, SKIN)
    decal(ex, ez, .0275, .0365, 0xfffaf0, .0016)
    decal(ex - s * .002, ez - .001, .0215, .0325, 0x5b2c17, .0028)
    decal(ex - s * .002, ez - .012, .0165, .0185, 0xd98a3c, .0038, 0x8a4a20)
    decal(ex - s * .002, ez + .001, .0105, .0175, 0x1c0f10, .0048)
    decal(ex + .0065, ez + .0135, .0075, .0092, 0xffffff, .0060)
    decal(ex - .0085, ez - .0145, .0042, .0050, 0xffe9c8, .0060)
    lid = [(ex + math.cos(a) * .0305 * s, ez + .004 + math.sin(a) * .0365) for a in (math.pi * (1.02 - i / 14 * 1.06) for i in range(15))]
    stroke(lid, lambda t: .003 + .0088 * math.sin(math.pi * min(1, t * .78 + .12)), INK, .0066)
    stroke([(ex + s * (.024 + .012 * t), ez + .016 + .010 * t) for t in (0, .5, 1)], lambda t: .007 * (1 - t) + .001, INK, .0066)
    brow = [(ex + s * (-.026 + .054 * t), 1.374 + .012 * math.sin(math.pi * (t * .8 + .1)) + .003 * t) for t in (i / 8 for i in range(9))]
    stroke(brow, lambda t: .0035 + .0065 * math.sin(math.pi * (.25 + .7 * t)), 0x6b3318, .0030)
stroke([(-.026 + .052 * t, 1.262 - .0105 * math.sin(math.pi * t)) for t in (i / 10 for i in range(11))], lambda t: .0018 + .0034 * math.sin(math.pi * t), 0xa8412f, .0018)
stroke([(-.004 + .008 * t, 1.2895 - .002 * math.sin(math.pi * t)) for t in (0, .5, 1)], lambda t: .0035, 0xe58d6c, .0016)

# ---------------------------------------------------------------- 머리카락
HAIR, DEEP, TIP = lin(0x9a4c22), lin(0x6a2f16), lin(0xc9732f)
def cap_of_hair(u, v):
    t, f = u * 2 * math.pi, (v - .5) * math.pi
    d = Vector((math.cos(t) * math.cos(f), math.sin(t) * math.cos(f), math.sin(f)))
    front = max(0, -d.y); low = max(0, min(1, (.35 - d.z) / .5))
    k = 1 - .16 * front * low  # 이마 아래 앞쪽은 얼굴 안으로 숨긴다
    return SK + Vector((d.x * .150 * k, .006 + d.y * .143 * k, .010 + d.z * .150 * (1 if d.z > -.45 else .86)))
vs, fs = grid(cap_of_hair, 36, 20, True); add(vs, fs, [DEEP * .55 + HAIR * .45] * len(vs), 'Head')
def lock(a, b, c, w, bright=.0, flat=.42):
    out = lambda p: (p - SK).normalized()
    shade = lambda t: (DEEP * (1 - t) + HAIR * t if t < .45 else HAIR * (1 - (t - .45) / .55 * .8) + TIP * (t - .45) / .55 * .8) * (1 + bright)
    tube(bez(a, b, c, 10), lambda t: max(.0008, w * (.55 + 1.05 * t if t < .38 else .949 * (1 - ((t - .38) / .62) ** 1.9))), shade, 'Head', 10, flat, normal=out)
# 앞머리: 가르마에서 왼쪽 이마로 크게 쓸어내린다
for x0, x1, z1, w, b in ((-.055, -.112, 1.345, .030, .02), (-.030, -.078, 1.352, .031, .10), (-.004, -.036, 1.362, .030, 0),
                         (.018, .012, 1.352, .034, .08), (.040, .058, 1.350, .035, -.02), (.062, .100, 1.343, .032, .06)):
    lock((x0, -.098, 1.462), ((x0 + x1) * .5 + .006, -.166, 1.432), (x1, -.137 + abs(x1) * .30, z1), w, b)
for s in (-1, 1):  # 귀 앞·귀 뒤
    lock((s * .098, -.080, 1.440), (s * .162, -.092, 1.360), (s * .136, -.066, 1.258), .027, .05)
    lock((s * .126, -.030, 1.440), (s * .180, -.030, 1.350), (s * .163, -.034, 1.272), .029, -.03)
    lock((s * .132, .030, 1.430), (s * .186, .040, 1.340), (s * .170, .052, 1.250), .036, .03)
    lock((s * .118, .078, 1.420), (s * .168, .100, 1.320), (s * .138, .118, 1.224), .038, -.02)
    lock((s * .070, .116, 1.420), (s * .110, .156, 1.310), (s * .078, .150, 1.206), .040, .05)
lock((0, .128, 1.420), (.010, .176, 1.310), (-.012, .160, 1.196), .042, 0)
for s in (-1, 1):  # 삐친 끝
    lock((s * .128, .050, 1.400), (s * .176, .070, 1.330), (s * .214, .060, 1.292), .024, .08)
    lock((s * .090, .126, 1.380), (s * .124, .172, 1.300), (s * .150, .196, 1.246), .026, .06)

# ---------------------------------------------------------------- 모자와 고글
NAVY, NAVYD, GOLD, LEATHER, CREAM = 0x24508f, 0x17335f, 0xf5b338, 0x7a3f1f, 0xffeccb
hat = Quaternion((1, 0, 0), math.radians(-7)); HC = Vector((0, .010, 1.446))
H = lambda x, y, z: HC + hat @ Vector((x, y, z))
def crown(u, v):
    t = u * 2 * math.pi; f = v * math.pi * .5
    puff = 1 + .022 * math.cos(8 * t) * math.cos(f)
    r = (.156 + .040 * math.sin(min(1, v * 2.6) * math.pi * .5)) * math.cos(f) ** .62 * puff if v < 1 else 0
    return H(r * math.cos(t), r * 1.02 * math.sin(t) + .012 * v, .006 + .094 * math.sin(f) ** .85 + .016 * v * (1 - math.sin(t)) * .5)
vs, fs = grid(crown, 48, 14, True)
add(vs, fs, [lin(NAVY) * (.80 + .30 * min(1, (k // 48) / 9)) for k in range(len(vs))], 'Head')
tube([H(.160 * math.cos(a), .160 * math.sin(a), .004) for a in (2 * math.pi * i / 40 for i in range(40))], .0165, NAVYD, 'Head', 8, 1.15, True)
tube([H(.166 * math.cos(a), .166 * math.sin(a), -.010) for a in (2 * math.pi * i / 40 for i in range(40))], .0050, GOLD, 'Head', 6, 1, True)
def brim(top):
    def at(u, v):
        a = math.radians(-90 + (u - .5) * 156); k = math.cos((u - .5) * math.pi) ** .55
        r = .150 + .088 * k * v
        return H(r * math.cos(a), r * math.sin(a) * 1.02, -.006 - .030 * v * k - .022 * v * v + (.0055 if top else -.0055))
    return at
vs, fs = grid(brim(True), 28, 6); add(vs, fs, NAVY, 'Head'); vs, fs = grid(brim(False), 28, 6, flip=True); add(vs, fs, NAVYD, 'Head')
tube([brim(True)(i / 28, 1) - Vector((0, 0, .0055)) for i in range(29)], .0062, GOLD, 'Head', 6)
blob(H(0, .012, .118), (.017, .017, .010), GOLD, 'Head', m=12, k=8)
tube([H(.186 * math.cos(a), .190 * math.sin(a), .036) for a in (2 * math.pi * i / 44 for i in range(44))], .0135, LEATHER, 'Head', 8, .45, True, normal=lambda p: (p - HC).normalized())
look = Quaternion((1, 0, 0), math.radians(-24))
for s in (-1, 1):
    c = H(s * .056, -.190, .046); q = Quaternion((0, 0, 1), s * .26) @ look
    ring = [c + q @ Vector((.043 * math.cos(a), 0, .040 * math.sin(a))) for a in (2 * math.pi * i / 26 for i in range(26))]
    tube(ring, .0118, GOLD, 'Head', 8, 1, True, normal=lambda p, q=q: q @ Vector((0, -1, 0)))
    tube([p + q @ Vector((0, .013, 0)) for p in ring], .0125, LEATHER, 'Head', 8, 1, True, normal=lambda p, q=q: q @ Vector((0, -1, 0)))
    blob(c + q @ Vector((0, .003, 0)), (.040, .014, .037), 0x2fb7c4, 'Head', q)
    blob(c + q @ Vector((-.012, -.010, .014)), (.013, .004, .008), 0xe6fffb, 'Head', q @ Quaternion((0, 1, 0), .6), 10, 6)
tube([H(-.016, -.205, .050), H(0, -.209, .052), H(.016, -.205, .050)], .0072, GOLD, 'Head', 8)

# ---------------------------------------------------------------- 목도리: 두 번 감고 앞으로 한 가닥
RED, REDD = 0xf0502c, 0xb9301d
for z, R, r, tilt, turn, c in ((1.158, .098, .036, .16, .3, REDD), (1.196, .086, .034, -.10, 1.1, RED)):
    q = Quaternion((1, 0, 0), tilt)
    tube([Vector((0, -.004, z)) + q @ Vector((R * math.cos(a) * 1.06, R * math.sin(a), .006 * math.sin(3 * a + turn))) for a in (2 * math.pi * i / 34 for i in range(34))],
         lambda t, r=r, k=turn: r * (1 + .10 * math.sin(t * 6.283 * 4 + k)), c, 'Spine', 10, .92, True)
blob((.050, -.112, 1.166), (.034, .028, .032), RED, 'Spine', Quaternion((0, 1, 0), .5))
def tail(a, b, c, w, colour):
    band = lambda t: lin(CREAM) if .80 < t < .90 else lin(colour)
    tube(bez(a, b, c, 14), lambda t: w * (.72 + .28 * min(1, t * 3)), band, 'Spine', 10, .30, normal=lambda p: Vector((.15, -1, .1)).normalized())
tail((.052, -.128, 1.150), (.074, -.176, 1.070), (.088, -.158, .965), .034, RED)
tail((.040, -.124, 1.150), (.030, -.166, 1.090), (.034, -.150, 1.030), .027, REDD)

# ---------------------------------------------------------------- 망토 등의 별과 허리 뒤 두루마리
def cape_star(cx, cz, R, colour, lift):
    vs = []
    for i in range(17):
        a = math.pi * i / 8 + math.pi / 2
        r = 0 if i == 16 else R * (1 if i % 4 == 0 else .52 if i % 4 == 2 else .23)
        x, z = cx + r * math.cos(a), cz + r * math.sin(a)
        hit = bvh.ray_cast(Vector((x, .5, z)), Vector((0, -1, 0)))[0]
        vs.append(Vector((x, (hit.y if hit else .10) + (lift + .011 if i == 16 else lift), z)))
    add(vs, [[16, (i + 1) % 16, i] for i in range(16)], colour, 'Spine01', False)
cape_star(0, 1.052, .060, GOLD, .008)
RC = Vector((0, .128, .872)); L = .185
for i, (a, b) in enumerate(((-1, -.62), (-.62, -.22), (-.22, .22), (.22, .62), (.62, 1))):
    tube([RC + Vector((L * (a + (b - a) * t), 0, 0)) for t in (0, .25, .5, .75, 1)], .050 if i % 2 else .0515, CREAM if i % 2 else 0xf58a2e, 'Spine02', 18, normal=lambda p: Vector((0, 0, 1)))
for s in (-1, 1):
    spiral = [RC + Vector((s * (L + .002), math.cos(a) * a * .0033, math.sin(a) * a * .0033)) for a in (i * .42 for i in range(34))]
    tube(spiral, .0042, LEATHER, 'Spine02', 5, normal=lambda p: Vector((1, 0, 0)))
    x = s * L * .62
    tube([RC + Vector((x, .0555 * math.cos(a), .0555 * math.sin(a))) for a in (2 * math.pi * i / 24 for i in range(24))], .012, LEATHER, 'Spine02', 8, .42, True, normal=lambda p, x=x: (p - RC - Vector((x, 0, 0))).normalized())
    blob(RC + Vector((x, .056, .010)), (.013, .006, .013), GOLD, 'Spine02', m=10, k=6)

# 화면에서 주인공은 작다. 머리만 목 관절을 중심으로 키워 표정을 읽히게 한다.
PIVOT = Vector((0, 0, 1.235))
VS = [PIVOT + (v - PIVOT) * 1.13 if b == 'Head' else v for v, b in zip(VS, BS)]

# ---------------------------------------------------------------- 부품을 한 메시로 묶어 뼈에 붙인다
mesh = bpy.data.meshes.new('Navigator v03 parts')
mesh.from_pydata([INV @ v for v in VS], [], FS); mesh.validate()
bm = bmesh.new(); bm.from_mesh(mesh)
bm.to_mesh(mesh); bm.free()
if len(mesh.polygons) == len(SM): mesh.polygons.foreach_set('use_smooth', SM)
else: mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
col = mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
for d, c in zip(col.data, CS): d.color = (*np.clip(c, 0, 1), 1)
paintmat = bpy.data.materials.new('Navigator v03 paint'); paintmat.use_nodes = True
nt = paintmat.node_tree; bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'; nt.links.new(vc.outputs[0], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = .78; bsdf.inputs['Metallic'].default_value = 0
mesh.materials.append(paintmat)
parts = bpy.data.objects.new('Navigator parts', mesh); bpy.context.scene.collection.objects.link(parts)
parts.parent = body.parent; parts.matrix_world = MW
for b in sorted(set(BS)): parts.vertex_groups.new(name=b).add([i for i, x in enumerate(BS) if x == b], 1, 'REPLACE')
mod = parts.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
# 옷감에도 꼭짓점 색을 곱한다
nt = mat.node_tree; bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1
vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'
nt.links.new(tex.outputs[0], mix.inputs[6]); nt.links.new(vc.outputs[0], mix.inputs[7]); nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
for sock in ('Metallic', 'Roughness', 'Normal'):
    for l in list(bsdf.inputs[sock].links): nt.links.remove(l)
bsdf.inputs['Roughness'].default_value = .86; bsdf.inputs['Metallic'].default_value = 0
body.name = 'Navigator body'
print('PARTS verts', len(mesh.vertices), 'faces', len(mesh.polygons), 'BODY', len(me.vertices), len(me.polygons))
top = max((MW @ v.co).z for v in mesh.vertices); print('TOP', round(top, 3))

bpy.ops.object.select_all(action='DESELECT')
for o in (arm, body, parts): o.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=False, export_image_format='JPEG', export_jpeg_quality=90,
                          export_vertex_color='ACTIVE', export_yup=True, export_skins=True)
print('GLB', os.path.getsize(OUT))
bpy.ops.wm.save_as_mainfile(filepath=ROOT + '/art/sky-navigator/sky-navigator-v03.blend', compress=True)

if PREVIEW:
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = 560; sc.render.resolution_y = 700
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.62, .74, .86, 1); bg.inputs[1].default_value = .85
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 2.4; sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam
    for name, a, z, s in (('0', .0, .79, 1.75), ('1', .7, .79, 1.75), ('2', math.pi, .79, 1.75), ('3', math.pi * .75, .79, 1.75),
                          ('4', 0, 1.36, .56), ('5', .65, 1.36, .56), ('6', math.pi * .5, 1.36, .56), ('7', math.pi, 1.2, .85)):
        cam.location = (math.sin(a) * 6, -math.cos(a) * 6, z + (.9 if name in '13' else 0)); d = Vector((0, 0, z)) - cam.location
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.data.ortho_scale = s
        sun.rotation_euler = (.85, 0, a - .6); sc.render.filepath = f'{PREVIEW}-{name}.png'; bpy.ops.render.render(write_still=True)
