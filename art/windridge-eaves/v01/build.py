"""Build the Windridge swallow eaves. Run with Blender 5.2 in background mode.

Design coordinates below use game X, height and front (+Z), in metres. The
exporter converts Blender's Z-up geometry back to the unscaled Three.js frame.
"""
from pathlib import Path
import json
import math
import struct

import bpy
import bmesh
from mathutils import Vector

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
MODEL = ROOT / "assets/models/adventure/swallow-eaves-v01.glb"
SOURCE = HERE / "swallow-eaves.blend"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"

def to_blender(point):
    x, height, front = point
    return (x, -front, height)

def linear(value):
    srgb = value / 255
    return srgb / 12.92 if srgb <= .04045 else ((srgb + .055) / 1.055) ** 2.4

def pigment(hex_color):
    return tuple(linear(int(hex_color[i:i + 2], 16)) for i in (0, 2, 4)) + (1,)

def material(name, metal, rough, color):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = pigment(color)
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    ink = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    ink.layer_name = "Pigment"
    mat.node_tree.links.new(ink.outputs["Color"], shader.inputs["Base Color"])
    return mat

lacquer = material("Lacquer and braided silk", .025, .48, "75412F")
glaze = material("Sea-glass enamel and ivory slip", .09, .32, "348E87")
bronze = material("Brushed gilt bronze", .61, .36, "DCAA58")
finishes = {lacquer: [], glaze: [], bronze: []}

def collection(name):
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    return col

wood = collection("01. Lacquered joinery")
tiles = collection("02. Hand-laid glazed feather boards")
edges = collection("03. Folded bronze edge and ridge")
badge = collection("04. Ivory swallow cartouche")
drops = collection("05. Vermilion knots and celadon pendants")

def build_mesh(name, vertices, faces, swatches, smooth):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    colors = mesh.color_attributes.new(name="Pigment", type="FLOAT_COLOR", domain="CORNER")
    for face, swatch, rounded in zip(mesh.polygons, swatches, smooth):
        face.use_smooth = rounded
        for corner in face.loop_indices:
            colors.data[corner].color = swatch
    mesh.color_attributes.active_color = colors
    return mesh

def part(name, points, faces, finish, swatches, target, smooth=False):
    verts = [to_blender(p) for p in points]
    if isinstance(swatches, str):
        swatches = [swatches] * len(faces)
    colors = [pigment(s) for s in swatches]
    rounded = [smooth] * len(faces)
    mesh = build_mesh(name, verts, faces, colors, rounded)
    mesh.materials.append(finish)
    obj = bpy.data.objects.new(name, mesh)
    target.objects.link(obj)
    finishes[finish].append((verts, faces, colors, rounded))
    return obj

def loft(name, rings, finish, colors, target, smooth=False):
    n = len(rings[0])
    faces = [tuple(reversed(range(n)))]
    for k in range(len(rings) - 1):
        for j in range(n):
            next_j = (j + 1) % n
            faces.append((k*n+j, k*n+next_j, (k+1)*n+next_j, (k+1)*n+j))
    faces.append(tuple((len(rings)-1)*n+j for j in range(n)))
    return part(name, [p for ring in rings for p in ring], faces, finish, colors, target, smooth)

def molding(name, path, radius, finish, color, target, facets=6):
    path = [Vector(p) for p in path]
    rings = []
    for i, center in enumerate(path):
        tangent = (path[min(i+1, len(path)-1)]-path[max(i-1, 0)]).normalized()
        anchor = Vector((0,0,1)) if abs(tangent.z) < .85 else Vector((1,0,0))
        right = tangent.cross(anchor).normalized()
        up = tangent.cross(right).normalized()
        rings.append([tuple(center + radius * (math.cos(j*math.tau/facets)*right +
                     math.sin(j*math.tau/facets)*up)) for j in range(facets)])
    return loft(name, rings, finish, color, target, smooth=True)

def silhouette(name, outline, front, depth, finish, color, target):
    return loft(name, [[(x,h,front) for x,h in outline],
                       [(x,h,front-depth) for x,h in outline]], finish, color, target)

def profile(x, z):
    return 3.485 + .510*(abs(x)/2.05)**2.20 + .215*(1-abs(z-.025)/.74)

# Three shallow saddles sit on the original rail's 0.035-radian incline.
for j, x in enumerate((-1.28, .02, 1.12)):
    h = 3.085 + math.tan(.035)*x
    widths = (.115, .13, .16, .19) if x < -1 else (.155, .15, .25, .29)
    rings = [[(x-w,h+rise,-.12),(x+w,h+rise,-.12),
              (x+w,h+rise,.225),(x-w,h+rise,.225)]
             for w,rise in zip(widths,(0,.068,.13,.20))]
    loft("Vermilion saddle "+str(j+1), rings, lacquer, "71392E", wood)
    # Cantilevered dougong shoulders bridge the saddle to both the glazed
    # canopy and the underside of the outward eave. All start at the saddle.
    full = profile(x,.18)
    eave = profile(x,.65)
    side_profile = [(.10,h+.17),(.225,h+.17),(.31,h+.23),(.48,eave-.15),
                    (.64,eave-.13),(.665,eave-.040),(.49,eave+.018),
                    (.31,full-.020),(.205,full+.006),(.095,full+.006)]
    loft("Carved cantilever arm "+str(j+1),
         [[(x+width,height,z) for z,height in side_profile] for width in (-.091,.091)],
         lacquer,"754536",wood)
    molding("Arm gilt undercut "+str(j+1),
            [(x+.094,h+.215,.22),(x+.094,h+.26,.30),
             (x+.094,eave-.118,.485),(x+.094,eave-.099,.625)],
            .009,bronze,"B48645",edges,6)
    molding("Saddle ferrule "+str(j+1), [(x-.17,h+.095,.228),(x+.17,h+.095,.228)],
            .016, bronze, "DBB76A", edges)

def front_z(x):
    return .655 + .065*(1-min(1,abs(x)/2.05)**2)

xs = [-2.05,-1.88,-1.62,-1.37,-1.13,-.94,-.75,-.49,-.24,0,.24,.49,.75,.94,1.13,1.37,1.62,1.88,2.05]
# Continuous front faces and staggered strips. The rear boards leave an open
# 0.38 m slot around the existing mast at X=-.94. No solid crosses its shaft.
def facing(x):
    z = front_z(x)
    h = profile(x,z)
    return [(x,h+.025,z),(x,h-.077,z+.015),(x,h-.153,z-.028),(x,h-.13,z-.13),(x,h+.006,z-.12)]
loft("Curved mahogany eave fascia",[facing(x) for x in xs],lacquer,"65392E",wood)
for label,h,off,r,col in (("Outer sunlit lip",.026,.003,.022,"C89851"),
                           ("Lower fine wire",-.122,-.001,.012,"F1CB80")):
    molding(label,[(x,profile(x,front_z(x))+h,front_z(x)+off) for x in xs],
            r,bronze,col,edges,8)
for side in (-1,1):
    cheek=[(side*x,h) for x,h in ((.20,3.34),(.56,3.40),(1.26,3.51),(1.81,3.82),
                                   (1.56,3.56),(1.15,3.35),(.63,3.25),(.38,3.24))]
    silhouette("Undercut wing bracket "+str(side),cheek,.3,.12,lacquer,"633729",wood)
    molding("Lacquer bracket bead "+str(side),
            [(side*.39,3.265,.308),(side*.64,3.28,.308),(side*1.15,3.38,.308),(side*1.56,3.59,.308)],
            .013,bronze,"BC914E",edges,6)

front_colors=[("2B746E","3B9186","4AA693"),("286B6B","338680","39978D"),
              ("205D63","307B79","3E938C")]
rear_colors=[("2A746F","399387","479B8A"),("286669","378585","42928B")]
def plank(name, x0, x1, z0, z1, lift, palette):
    # A shallow crown and copper pin give each lap a distinct catching edge.
    xc=(x0+x1)/2
    cross=(x0,xc,x1)
    upper=[(x,profile(x,z0)+lift+(.014 if x==xc else 0),z0) for x in cross]
    lower=[(x,profile(x,z1)+lift+(.019 if x==xc else 0),z1) for x in cross]
    p=upper+lower
    p += [(x,h-.051,z) for x,h,z in p]
    f=[(0,1,4,3),(1,2,5,4),(6,9,10,7),(7,10,11,8),
       (0,6,7,1),(1,7,8,2),(3,4,10,9),(4,5,11,10),(2,8,11,5),(0,3,9,6)]
    c=[palette[1],palette[2],palette[0],palette[0],palette[0],palette[0],
       palette[1],palette[1],palette[0],palette[0]]
    part(name,p,f,glaze,c,tiles)

for row,(z0,z1,rise) in enumerate(((.425,.733,.004),(.225,.47,.039),(.012,.273,.069),
                                    (-.09,-.42,.012),(.022,-.145,.075))):
    for j,(left,right) in enumerate(zip(xs,xs[1:])):
        # The front rank behind z=.225 and the rear slopes stop at the open notch.
        if row>=2 and left>=-1.13 and right<=-.75:
            continue
        mid=(left+right)/2
        zfront=z1-(.733-front_z(mid)) if row==0 else z1
        pals=front_colors if row<3 else rear_colors
        palette=pals[(j//2+row)%len(pals)]
        plank("Glazed lap %02d.%02d"%(row+1,j+1),left+.006,right-.006,z0,zfront,rise,palette)

for n,xx in enumerate((xs[:5],xs[6:])):
    molding("Folded bronze ridge "+str(n+1),[(x,profile(x,.015)+.1,.015) for x in xx],
            .035,bronze,"DAAF65",edges,8)
# The edges of the carved mast socket are finished like the exterior rake.
for j,x in enumerate((-1.138,-.742)):
    molding("Mast socket coping "+str(j+1),
            [(x,profile(x,z)+rise,z) for z,rise in ((-.405,.013),(-.14,.072),(.015,.085),(.23,.065))],
            .014,bronze,"C69B54",edges,6)
molding("Mast socket front sill",
        [(x,profile(x,.235)+.055,.235) for x in (-1.138,-.94,-.742)],
        .014,bronze,"C69B54",edges,6)
for side in (-1,1):
    x=side*2.015
    molding("Gilt rake at raised wing "+str(side),
            [(x,profile(x,z)+add,z) for z,add in ((-.39,.023),(-.14,.058),(.015,.096),
                                                    (.24,.072),(.46,.052),(front_z(x),.035))],
            .018,bronze,"CFA45F",edges,6)
    # Split last feather; the independent swept point reads against the sky.
    blade=[(side*x,h) for x,h in ((1.56,3.91),(1.76,4.04),(2.045,4.345),
                                  (2.01,4.15),(1.94,4.04),(1.80,3.96))]
    silhouette("Raised jade flight tip "+str(side),blade,.355,.073,glaze,"2D807B",tiles)
    molding("Brush line on flight tip "+str(side),
            [(side*1.65,3.96,.358),(side*1.84,4.065,.358),(side*2.025,4.308,.358)],
            .012,bronze,"E3BB70",edges)

# A swallow in ivory slip, with a narrow forked tail. Modelled on both sides
# of its own edge so the carving casts a thin shadow on the enamel.
def frame(width, height):
    return [(-width,3.386),(-width*.79,3.386+height*.62),(-width*.36,3.386+height),
            (width*.36,3.386+height),(width*.79,3.386+height*.62),(width,3.386),
            (width*.70,3.386-height*.53),(0,3.386-height),( -width*.70,3.386-height*.53)]
silhouette("Antique gilt cartouche rim", frame(.61,.204), .760,.102,bronze,"CDA361",badge)
silhouette("Deep teal cartouche enamel",frame(.563,.173),.774,.028,glaze,"194E55",badge)
swallow=[(-.444,.082),(-.322,.085),(-.187,.055),(-.066,.007),(-.041,.036),(-.018,.044),
         (.012,.033),(.060,.050),(.044,.022),(.178,.079),(.372,.099),(.44,.093),
         (.31,.047),(.214,.006),(.119,-.021),(.032,-.032),(-.016,-.038),
         (-.128,-.119),(-.106,-.051),(-.204,-.074),(-.121,-.009),(-.26,.023)]
silhouette("Swallow in carved ivory slip",[(x,3.411+h) for x,h in swallow],.792,.014,glaze,"FCECB9",badge)
for side in (-1,1):
    molding("Wing quill "+str(side),[(side*.091,3.423,.794),(side*.223,3.456,.794),
                                      (side*.333,3.474,.794)],.005,bronze,"B1844C",badge,5)
    for k in range(4):
        x=side*(.72+k*.27)
        z=front_z(x)+.016;h=profile(x,front_z(x))-.052
        silhouette("Chased feather "+str(side)+"."+str(k),[(x-side*.078,h-.007),(x,h+.019),
                   (x+side*.068,h+.034),(x+side*.022,h-.002),(x-side*.041,h-.022)],
                   z,.014,bronze,"D0A35C",edges)

def pendant(name,x,h,z,sections,sides,finish,color):
    rings=[[(x+rx*math.cos(i*math.tau/sides),h+dy,z+rz*math.sin(i*math.tau/sides))
            for i in range(sides)] for dy,rx,rz in sections]
    return loft(name,rings,finish,color,drops,smooth=True)

for side in (-1,1):
    x=side*1.79;z=front_z(x)-.028;top=profile(x,front_z(x))-.135
    molding("Gilt suspension eye "+str(side),[(x+.057*math.cos(a*math.tau/12),
           top-.042+.065*math.sin(a*math.tau/12),z) for a in range(13)],
           .013,bronze,"E0BC77",drops)
    for cord in (-1,1):
        curve=[]
        for i in range(24):
            t=i/23
            curve.append((x+cord*.051*math.sin(t*2*math.pi),top-.062-.145*t,
                          z+.019*math.cos(t*math.tau)*cord))
        molding("Vermilion double knot "+str(side)+"."+str(cord),curve,.017,lacquer,
                "CC4B33" if cord==1 else "A83D31",drops,6)
    pendant("Gilded silk binding "+str(side),x,top-.208,z,[(0,.031,.026),(-.04,.033,.027)],
            8,bronze,"E2B46B")
    pendant("Carved celadon drop "+str(side),x,top-.25,z,
            [(.005,.018,.017),(-.029,.046,.038),(-.092,.06,.047),(-.153,.038,.030),
             (-.19,.008,.006)],10,glaze,"7FB8A5")
    molding("Pendant vermilion tassel "+str(side),[(x,top-.424,z),(x,top-.45,z),
            (x+side*.025,top-.486,z+.003)],.011,lacquer,"C24F36",drops,6)

# Facings follow the existing splayed hexagonal stone shafts. Measurements
# refer to stations along their local axes. The stone itself stays in Three.
piers = collection("06. Chased and inlaid pier fittings")
def pier_radius(station):
    return .38 - .15 * station / 3.05

def pier_point(side, station, local_x, local_z):
    angle = side * .06
    along = station - 3.05 / 2
    return (side*1.07 + math.cos(angle)*local_x - math.sin(angle)*along,
            1.53 + math.sin(angle)*local_x + math.cos(angle)*along, local_z)

def collar(side, station, section, finish, color, label):
    # An open hexagonal sleeve; the innermost surface sits 2 mm off the stone.
    rings = []
    for dy, rise in section:
        y = station + dy
        r = pier_radius(y) + rise
        rings.append([pier_point(side,y,r*math.sin(k*math.tau/6),r*math.cos(k*math.tau/6))
                      for k in range(6)])
    verts = sum(rings, [])
    faces = [(j*6+k, j*6+(k+1)%6, ((j+1)%len(rings))*6+(k+1)%6,
              ((j+1)%len(rings))*6+k) for j in range(len(rings)) for k in range(6)]
    part(label+str(side), verts, faces, finish, color, piers)

def face_point(side, angle, station, across, relief):
    # A flat face of a six-sided cylinder lies a*cos(30 degrees) from its axis.
    d = pier_radius(station)*math.cos(math.pi/6) + relief
    return pier_point(side,station,d*math.sin(angle)+across*math.cos(angle),
                      d*math.cos(angle)-across*math.sin(angle))

def facet_inlay(side, angle, outline, height, finish, color, label):
    shell = [[face_point(side,angle,station,across,relief) for across,station in outline]
             for relief in (height-.005,height)]
    loft(label+str(side),shell,finish,color,piers)

for side in (-1,1):
    for label,center,width in (("Foot",.68,.068),("Capital",2.51,.090)):
        collar(side,center,[(-width-.017,.003),(-width-.017,.012),(-width+.002,.025),
                            (width-.002,.025),(width+.017,.012),(width+.017,.003)],
               bronze,"B5894F",label+" antique bronze band ")
        collar(side,center,[(-width+.018,.025),(-width+.024,.030),(width-.024,.030),
                            (width-.018,.025)],
               glaze,"368E81",label+" celadon band ")
        for sign in (-1,1):
            at=center+sign*(width-.010)
            collar(side,at,[(-.007,.024),(-.005,.031),(.005,.031),(.007,.024)],
                   bronze,"E6BE79",label+" chased bright wire "+str(sign)+".")
    # Mirrored on the outward face of each front arris so the three bells stay
    # clear. Two slender leaf diamonds read from across the basin.
    theta=side*math.pi/6
    shape=[(0,.96),(-.051,1.24),(-.116,1.51),(-.066,1.70),(0,2.17),
           (.066,1.70),(.116,1.51),(.051,1.24)]
    facet_inlay(side,theta,shape,.012,bronze,"BD8F50","Gilded feather setting ")
    inner=[(0,1.065),(-.042,1.27),(-.094,1.51),(-.05,1.69),(0,2.04),
           (.05,1.69),(.094,1.51),(.042,1.27)]
    facet_inlay(side,theta,inner,.018,glaze,"266D67","Carved evergreen enamel ")
    slit=[(0,1.16),(-.019,1.42),(-.074,1.55),(-.018,1.51),(0,1.89),
          (.018,1.51),(.074,1.55),(.019,1.42)]
    facet_inlay(side,theta,slit,.025,glaze,"BFE0C3","Silver celadon feather vein ")
    # Small lozenges on the side fascia remain visible from the opposite track.
    for angle in (side*math.pi/2,side*5*math.pi/6):
        for level in (1.15,1.99):
            facet_inlay(side,angle,[(0,level+.115),(.049,level),(0,level-.115),(-.049,level)],
                        .012,bronze,"C8A265","Tapered bronze lozenge ")


# Save source first: its individual courses, metalwork and cords stay editable.
source_parts=sum(map(len,finishes.values()))
scene["artwork"]="Windridge swallow eaves"
scene["frame"]="X across; Blender -Y faces the trail; Z is up. Keep root at world zero."
scene["mast_clearance"]="Rear notch centres on X=-0.94m; column and bells belong to the game."
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=="VIEW_3D":
            space=area.spaces.active
            space.region_3d.view_location=(0,0,3.65)
            space.region_3d.view_distance=6.4
            space.shading.color_type="VERTEX"
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE),compress=True)

# Join only the export representation. Each finish becomes one glTF primitive.
bpy.ops.object.select_all(action="DESELECT")
for finish, pieces in finishes.items():
    vertices,faces,colors,smooth=[],[],[],[]
    for verts, polys, swatches, flags in pieces:
        offset=len(vertices)
        vertices.extend(verts)
        faces.extend([tuple(i+offset for i in face) for face in polys])
        colors.extend(swatches)
        smooth.extend(flags)
    mesh=build_mesh(finish.name,vertices,faces,colors,smooth)
    mesh.materials.append(finish)
    packet=bpy.data.objects.new(finish.name,mesh)
    scene.collection.objects.link(packet)
    packet.select_set(True)
MODEL.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(MODEL), export_format="GLB", use_selection=True,
    export_yup=True,export_texcoords=False,export_normals=True,export_materials="EXPORT",
    export_vertex_color="NAME",export_vertex_color_name="Pigment",export_all_vertex_colors=False,
    export_animations=False,export_cameras=False,export_lights=False,export_extras=False)
blob=MODEL.read_bytes()
size=struct.unpack_from("<I",blob,12)[0]
gltf=json.loads(blob[20:20+size])
primitives=[p for mesh in gltf["meshes"] for p in mesh["primitives"]]
triangles=sum(gltf["accessors"][p["indices"]]["count"]//3 for p in primitives)
assert len(primitives)==3 and triangles<=8000
assert all("COLOR_0" in p["attributes"] for p in primitives)
assert "images" not in gltf and all("uri" not in b for b in gltf["buffers"])
print(f"SWALLOW_EAVES {source_parts} editable pieces, {len(primitives)} draws, {triangles} triangles, {len(blob)} bytes")
