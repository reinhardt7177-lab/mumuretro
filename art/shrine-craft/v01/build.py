"""Build original shrine inlays and three distant landscapes in Blender.

Artwork coordinates are web metres (Y up; front towards +Z).
The .blend keeps each carving, stratum and arch independently editable.
Only the exported render copy combines pieces sharing a finish.
"""
import bpy
import bmesh
import math
import random
import numpy as np
from collections import defaultdict
from pathlib import Path
from mathutils import Vector

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2] / 'assets/models/shrine-craft'
TAU = math.tau
PALETTES = {
    # grout, tile, tile variation, recess, enamel, light inlay, metal
    'balance': ['405453','a89f84','b9af94','294345','3e7771','ddd0ad','ad8b51'],
    'shadow':  ['363c54','505774','636a82','272e49','647d99','bbc9d5','ac9a77'],
    'sift':    ['675349','ab8b68','ba9c77','593f31','956749','dfbd81','9a773e'],
    'water':   ['40595e','7d9c9a','90aba8','22505a','4f979e','cae7da','a69362'],
    'fire':    ['48474a','77706a','82796b','3b3437','a54f39','d09c69','b78753'],
    'strata':  ['525657','89908b','a5a498','414b4d','768d8b','d0bf98','9d8a69'],
}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene['Coordinates'] = 'Metres. Blender Z up. Editable reliefs stand in XY artwork coordinates, with pavement fitted flat at runtime.'
materials = {}
def stone_textures():
    # Periodic, multiscale chisel and mineral patterns. No grain in the distant mesh.
    n=128;rng=np.random.default_rng(3705)
    y,x=np.mgrid[:n,:n]/n
    def noise(cells):
        table=rng.uniform(-1,1,(cells,cells));u=x*cells;v=y*cells
        i=u.astype(int);j=v.astype(int);u=u-i;v=v-j
        u=u*u*(3-2*u);v=v*v*(3-2*v)
        return (table[j,i]*(1-u)+table[j,(i+1)%cells]*u)*(1-v)+(table[(j+1)%cells,i]*(1-u)+table[(j+1)%cells,(i+1)%cells]*u)*v
    grain=noise(4)*.45+noise(12)*.30+noise(32)*.18+noise(64)*.07
    veins=np.maximum(0,1-np.abs(np.sin(TAU*(2*x-y)+grain*3))/.12)
    grit=np.maximum(0,noise(64)-.51)
    height=grain*.52-veins*.12-grit*.15
    value=np.clip(.80+grain*.19-veins*.085-grit*.14,.54,.98)
    gx=np.roll(height,-1,axis=1)-np.roll(height,1,axis=1)
    gy=np.roll(height,-1,axis=0)-np.roll(height,1,axis=0)
    normal=np.stack([-gx,-gy,np.ones_like(gx)],axis=-1);normal/=np.linalg.norm(normal,axis=2)[:,:,None]
    out=[]
    for name,channels,space in [('Cut stone variation',np.stack([value,value,value],axis=-1),'sRGB'),('Cut stone tool marks',normal*.5+.5,'Non-Color')]:
        rgba=np.dstack([channels,np.ones_like(value)]).astype(np.float32)
        im=bpy.data.images.new(name,width=n,height=n,alpha=False)
        im.colorspace_settings.name=space;im.pixels.foreach_set(rgba.ravel());im.update();im.pack()
        out.append(im)
    return out

albedo, tool_marks=stone_textures()
for key, rough, metal in [('Ceramic', .82, .04), ('Metal', .43, .52), ('Distant pigment', 1, 0)]:
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    pigment = m.node_tree.nodes.new('ShaderNodeVertexColor')
    pigment.layer_name = 'Pigment'
    if key=='Ceramic':
        tex=m.node_tree.nodes.new('ShaderNodeTexImage');tex.image=albedo
        mix=m.node_tree.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
        m.node_tree.links.new(pigment.outputs['Color'],mix.inputs[1]);m.node_tree.links.new(tex.outputs['Color'],mix.inputs[2])
        m.node_tree.links.new(mix.outputs[0],bsdf.inputs['Base Color'])
        grain=m.node_tree.nodes.new('ShaderNodeTexImage');grain.image=tool_marks
        nm=m.node_tree.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.48
        m.node_tree.links.new(grain.outputs['Color'],nm.inputs['Color']);m.node_tree.links.new(nm.outputs['Normal'],bsdf.inputs['Normal'])
    else:
        m.node_tree.links.new(pigment.outputs['Color'], bsdf.inputs['Base Color'])
    materials[key] = m

works = {}
def srgb(c):
    return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4

def rgb(code, gain=1):
    return tuple(srgb(int(code[k:k + 2], 16) / 255) * gain for k in (0,2,4)) + (1,)

def web(v):
    return (v[0], -v[2], v[1])

def unwrap(mesh):
    uv=mesh.uv_layers.new(name='Metre grain')
    for face in mesh.polygons:
        # Use the two axes giving the largest projected area on this face.
        major=max(range(3),key=lambda k:abs(face.normal[k]))
        a,b=[k for k in range(3) if k!=major]
        for k in face.loop_indices:
            p=mesh.vertices[mesh.loops[k].vertex_index].co
            uv.data[k].uv=(p[a]*.82,p[b]*.82)

def piece(name, verts, faces, colors, finish='Ceramic'):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([web(v) for v in verts], [], faces)
    mesh.update()
    # Closed carvings may be outlined in either direction in the drawing.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    if finish=='Ceramic':unwrap(mesh)
    mat = materials[finish]
    mesh.materials.append(mat)
    attr = mesh.color_attributes.new(name='Pigment', type='BYTE_COLOR', domain='CORNER')
    for index, face in enumerate(mesh.polygons):
        tint = colors[index] if isinstance(colors, list) else colors
        for k in face.loop_indices:
            attr.data[k].color = tint
    obj = bpy.data.objects.new(name, mesh)
    if part not in part_collections:
        collection=bpy.data.collections.new(theme.title()+' • '+part)
        (horizon_folder if part.startswith('Horizon') else group).children.link(collection)
        part_collections[part]=collection
    part_collections[part].objects.link(obj)
    buckets[part, finish].append(obj)
    return obj

def polygon(name, outline, color, depth=.032, base=0, finish='Ceramic'):
    n = len(outline)
    pts = [(x,y,z) for z in (base,base+depth) for x,y in outline]
    faces = [tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces += [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    return piece(name,pts,faces,[rgb(color,.82),rgb(color)]+[rgb(color,.80)]*n,finish)

def bevelled_block(name,outline,colour,base,depth,bevel):
    n=len(outline);cx=sum(x for x,y in outline)/n;cy=sum(y for x,y in outline)/n
    vx=[(x,y,base) for x,y in outline]+[(x,y,base+depth-bevel) for x,y in outline]
    vx += [(x+(cx-x)*.11,y+(cy-y)*.11,base+depth) for x,y in outline]
    faces=[tuple(reversed(range(n))),tuple(range(2*n,3*n))]
    tints=[rgb(colour,.68),rgb(colour)]
    for j in range(2):
        for i in range(n):
            k=(i+1)%n;faces.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
            tints.append(rgb(colour,.74 if j==0 else .89+.15*(i%3)))
    return piece(name,vx,faces,tints)

def band(name, a, b, width, color, base=.07, finish='Metal'):
    x,y=a; X,Y=b; length=math.hypot(X-x,Y-y)
    if length < .0001: return
    dx,dy=(y-Y)*width/(length*2),(X-x)*width/(length*2)
    return polygon(name,[(x+dx,y+dy),(X+dx,Y+dy),(X-dx,Y-dy),(x-dx,y-dy)],color,.014,base,finish)

def stroke(name, path, width, color, base=.07, finish='Metal'):
    """Single solid ribbon with joined corners and a flat engraved edge."""
    sides=[]
    for i,(x,y) in enumerate(path):
        a=path[max(i-1,0)]; b=path[min(i+1,len(path)-1)]
        dx,dy=b[0]-a[0],b[1]-a[1]; length=math.hypot(dx,dy)
        sides.append((-dy*width/(length*2),dx*width/(length*2)))
    return polygon(name,[(x+dx,y+dy) for (x,y),(dx,dy) in zip(path,sides)]+
                   [(x-dx,y-dy) for (x,y),(dx,dy) in reversed(list(zip(path,sides)))],color,.016,base,finish)

def arc(name, cx,cy, rx,ry, start,end, width,color,base=.08,finish='Metal',steps=35):
    angles=[start+(end-start)*i/steps for i in range(steps+1)]
    return stroke(name,[(cx+rx*math.cos(a),cy+ry*math.sin(a)) for a in angles],width,color,base,finish)

def lozenge(name,x,y,rx,ry,color,base=.08):
    return polygon(name,[(x-rx,y),(x,y+ry),(x+rx,y),(x,y-ry)],color,.02,base)

def disc(name,x,y,r,color,base=.04,n=28):
    return polygon(name,[(x+r*math.sin(TAU*i/n),y+r*math.cos(TAU*i/n)) for i in range(n)],color,.02,base)

def leaf(name, cx,cy, angle,length,width,color,base=.08):
    # A carved midrib catches light between the two enamel facets.
    dx,dy=math.cos(angle),math.sin(angle); lx,ly=-dy,dx
    pts=[(cx,cy,base),(cx+dx*length*.46+lx*width,cy+dy*length*.46+ly*width,base),
         (cx+dx*length,cy+dy*length,base),(cx+dx*length*.52-lx*width,cy+dy*length*.52-ly*width,base),
         (cx+dx*length*.48,cy+dy*length*.48,base+.028)]
    return piece(name,pts,[(3,2,1,0),(0,1,4),(1,2,4),(2,3,4),(3,0,4)],
                 [rgb(color,.7),rgb(color,1.05),rgb(color,1.05),rgb(color,.81),rgb(color,.81)])

def medallion(theme):
    global part
    part='Crest'
    grout, tile, alt, dark, enamel, ivory, metal = palette
    # A recessed centre and separate radial voussoirs give the seal a stone rim.
    disc('Inset enamel field',0,0,1.16,dark,0,48)
    for i in range(24):
        a,b=TAU*(i+.04)/24,TAU*(i+.96)/24
        pts=[(math.cos(q)*r,math.sin(q)*r) for r,q in [(1.02,a),(1.14,a),(1.14,b),(1.02,b)]]
        polygon('Stone bezel '+str(i+1),pts,alt if i%3==0 else tile,.055,.01)
    for a in range(4):
        arc('Chased rim quadrant',0,0,.99,.99,a*TAU/4+.035,(a+1)*TAU/4-.035,.030,metal,.065,steps=15)
    if theme=='balance':
        # Beam, suspended pans and the supporting foot of a mechanical balance.
        polygon('Balance fulcrum',[(-.28,-.57),(.28,-.57),(.12,-.46),(.035,.42),(-.035,.42),(-.12,-.46)],ivory,.035,.068)
        stroke('Bronze beam',[(-.72,.25),(-.52,.29),(0,.40),(.52,.29),(.72,.25)],.068,metal,.10)
        for s in [-1,1]:
            x=s*.56
            stroke('Suspension chain',[(x-.24,-.18),(x,.28),(x+.24,-.18)],.026,ivory,.085)
            polygon('Hammered balance pan',[(x-.27,-.15),(x+.27,-.15),(x+.18,-.31),(x,-.38),(x-.18,-.31)],enamel,.038,.091)
        lozenge('Pivotal jewel',0,.40,.10,.11,enamel,.12)
        for x in [-.74,.74]:lozenge('Poise stop',x,.26,.05,.08,ivory)
    elif theme=='shadow':
        # A crescent cut from two arcs, framed by the travel of a small star.
        outer=[(.02+.60*math.cos(a),.04+.60*math.sin(a)) for a in [1.11+(TAU-2.22)*i/44 for i in range(45)]]
        x,y=outer[0];X,Y=outer[-1]
        inner=[(X*(1-t)+x*t-.41*math.sin(math.pi*t), Y*(1-t)+y*t) for t in [i/36 for i in range(1,36)]]
        polygon('Carved alabaster crescent',outer+inner,ivory,.045,.074)
        for x,y,r in [(.40,.24,.16),(.62,-.10,.08),(-.29,.72,.055)]:
            lozenge('Pole star',x,y,r*.63,r,metal,.095)
        arc('Celestial measuring arc',0,-.03,.78,.75,3.67,5.91,.023,enamel)
    elif theme=='sift':
        polygon('Winnowing basket',[(-.73,.23),(.68,.43),(.52,-.06),(-.46,-.20)],enamel,.028,.066)
        stroke('Woven rim',[(-.76,.24),(.69,.44)],.074,ivory,.103)
        for i in range(6):
            x=-.47+i*.17
            band('Wicker warp',(x,.20+.14*x),(x+.10,-.10+.12*x),.03,metal,.101)
        for row in range(3):
            for i in range(4-row):
                x=-.30+i*.16+row*.065
                leaf('Falling grain',x,-.26-row*.13,.7,.12,.032,ivory,.085)
        for i in range(4):leaf('Unsorted seed',-.36+i*.19,.36+i*.03,.65,.14,.045,alt,.09)
    elif theme=='water':
        rim=[(0,.80)]
        for s in [1,-1]:
            pts=[(s*x,y) for x,y in [(.12,.46),(.32,.13),(.39,-.06),(.35,-.24),(.20,-.38),(0,-.42)]]
            rim += pts if s==1 else list(reversed(pts[:-1]))
        polygon('Aquamarine teardrop',rim,enamel,.032,.07)
        stroke('Refracted edge',[(-.03,.55),(-.16,.27),(-.28,.05),(-.28,-.10),(-.20,-.22)],.050,ivory,.109)
        for y,w in [(-.43,.72),(-.60,.49)]:
            arc('Concentric water ripple',0,y,w,.115,3.28,6.14,.040,metal,.092)
    elif theme=='fire':
        flames=[(-.54,-.49),(-.63,-.16),(-.53,.13),(-.39,-.03),(-.29,.32),(-.07,.57),(.01,.84),(.14,.56),(.16,.22),(.34,.38),(.39,.18),(.35,-.02),(.54,.13),(.55,-.24),(.36,-.51),(0,-.65)]
        polygon('Forged fire tongue',flames,enamel,.05,.070)
        polygon('Copper flame heart',[(-.26,-.43),(-.24,-.18),(-.12,-.02),(-.04,.25),(.10,.04),(.08,-.17),(.23,-.08),(.25,-.33),(.06,-.48)],ivory,.028,.125)
        stroke('Basalt hearth',[(-.58,-.53),(-.37,-.66),(0,-.72),(.37,-.66),(.58,-.53)],.038,metal,.095)
    else:
        # A logarithmic ammonite with individual septa and a chipped shell mouth.
        pts=[]
        for i in range(201):
            a=TAU*1.95*i/200; r=.063*math.exp(.19*a)
            pts.append((-.040+r*math.cos(a),.01+r*math.sin(a)))
        stroke('Ammonite coil',pts,.064,ivory,.094)
        for i in range(6,25):
            a=i*.50;r=.063*math.exp(.19*a)
            band('Shell septum',(-.04+r*.77*math.cos(a-.06),.01+r*.77*math.sin(a-.06)),
                 (-.04+r*math.cos(a),.01+r*math.sin(a)),.026,metal,.09)
        for i in range(2):
            stroke('Sediment lamina',[(-.65,-.51-i*.11),(-.32,-.57-i*.11),(.04,-.54-i*.11),(.47,-.64-i*.11)],.028,enamel,.085)

def pavement():
    global part
    part='Pavement'
    grout,tile,alt,dark,enamel,ivory,metal=palette
    # Individual pennant-shaped tesserae seat into a gently variegated slab walk.
    for row in range(10):
        y=-4.4+row*.88
        cuts=[-1.98,-.88,.67,1.98] if row%2 else [-1.98,-.36,1.12,1.98]
        for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
            polygon('Paving ashlar',[(a+.012,y+.016),(b-.012,y+.016),(b-.012,y+.866),(a+.012,y+.866)],
                    tile if (row+i)%4 else alt,.022,-.030)
    for s in [-1,1]:
        x=s*1.78
        band('Long marquetry border',(x,-4.27),(x,4.27),.085,dark,.003,'Ceramic')
        for row in range(9):
            y=(row-4)*.91
            lozenge('Border tessera',x,y,.065,.105,metal,.020)
        for y in [-1,1]:
            stroke('Spandrel',[(s*1.72,y*.76),(s*1.48,y*.76),(s*.64,y*1.56),(s*.64,y*1.82)],.037,enamel,.009,'Ceramic')
            leaf('Spandrel leaf',s*1.06,y*1.29,math.atan2(y,s),.41,.077,ivory,.022)
    for s in [-1,1]:
        band('Processional seam',(-1.78,s*3.92),(1.78,s*3.92),.038,dark,.003,'Ceramic')

def halo(theme):
    global part
    part='Retable'
    dark, stone, pale, recess, enamel, ivory, metal=palette
    # The central opening is reserved for the existing guardian and its active eyes.
    if theme=='water':
        for side in [-1,1]:
            for i in range(6):
                x=side*(2.06+i*.49); h=5.34-i*.52
                outline=[(x-side*.19,.10),(x+side*.19,.10),(x+side*.19,h-.3),(x,h+.44),(x-side*.19,h-.3)]
                polygon('Carved wave organ',outline,pale if i%2 else enamel,.20,.06)
                band('Flute inlay',(x,.38),(x,h-.22),.049,ivory,.27)
            for j in range(2):
                pts=[(side*(2.0+i*.07),2.8-j*.26+.39*math.sin(i*.14)-i*.035) for i in range(47)]
                stroke('Folded current',pts,.08,metal,.32)
        for i in range(23):
            a=math.pi*(i+1)/24; cx=3.25*math.cos(a);cy=2.5+3.25*math.sin(a)
            leaf('Shell crown',cx,cy,a,.47+.24*math.sin(a)**4,.108,ivory,.25)
        arc('Basin cornice',0,2.5,3.22,3.22,.05,math.pi-.05,.12,metal,.22)
    elif theme=='balance':
        for side in [-1,1]:
            x=side*4.80
            for j in range(3):
                X=x+side*j*.46;h=6.5-j*.69
                polygon('Fan pilaster',[(X-.21,.2),(X+.21,.2),(X+.19,h-.21),(X,h+.19),(X-.19,h-.21)],
                        enamel if j==1 else stone,.095,.035)
                band('Gold rule',(X,.40),(X,h-.16),.045,metal,.14)
            arc('Counterweight halo',x,4.75,.57,.57,0,TAU-.01,.06,ivory,.19)
            stroke('Hanging poise',[(x,6.18),(x,4.78)],.050,metal,.18)
            lozenge('Lenticular poise',x,4.42,.25,.44,ivory,.18)
    elif theme=='sift':
        polygon('Granary plinth',[(-3.12,0),(3.12,0),(3.12,.25),(2.83,.46),(-2.83,.46),(-3.12,.25)],stone,.26)
        for side in [-1,1]:
            for j in range(4):
                start=(side*(.82+j*.34),.35)
                end=(side*(1.76+j*.52),6.90-j*.52)
                band('Rachis of bronze wheat',start,end,.087,metal,.10)
                for k in range(4):
                    t=.60+k*.095
                    x=start[0]*(1-t)+end[0]*t;y=start[1]*(1-t)+end[1]*t
                    for d in [-1,1]:
                        leaf('Carved spikelet',x,y,math.atan2(1,d*.68+side*.13),.57,.105,ivory if k%2 else stone,.18)
                leaf('Crowned grain',*end,math.atan2(1,side*.21),.42,.082,ivory,.18)
            stroke('Granary sill',[(side*1.26,.34),(side*2.58,1.58),(side*3.43,2.82)],.14,enamel,.17,'Ceramic')

def instruments(theme):
    global part
    grout,tile,alt,dark,enamel,ivory,metal=palette
    if theme=='balance':
        part='BalanceDial'
        start=math.pi*1.27;end=math.pi*1.73
        angles=[start+(end-start)*i/30 for i in range(31)]
        outline=[(r*math.cos(a),r*math.sin(a)) for r,seq in [(.94,angles),(.62,reversed(angles))] for a in seq]
        polygon('Recessed graduated sector',outline,dark,.045)
        for r in [.63,.92]:arc('Dial bezel',0,0,r,r,start,end,.035,metal,.045)
        for i in range(-4,5):
            angle=1.5*math.pi+i*.062
            length=.21 if i%2==0 else .10
            band('Incised graduation',(.89*math.cos(angle),.89*math.sin(angle)),
                 ((.89-length)*math.cos(angle),(.89-length)*math.sin(angle)),.028 if i else .052,ivory,.052)
        part='BalancePointer'
        polygon('Beam index',[(-.041,0),(-.026,-.66),(0,-.79),(.026,-.66),(.041,0)],ivory,.025,.004)
        disc('Index axle',0,0,.078,metal,.030,16)
    if theme=='shadow':
        part='ColumnInlay'
        # Mounted on the existing sixteen straight optical faces. The small
        # offset is normal to each face and none of the decoration reaches an edge.
        radius=.76*math.cos(math.pi/16)+.0012
        for i in range(16):
            a=TAU*(i+.5)/16; s,c=math.sin(a),math.cos(a)
            def face(name,loop,colour,offset):
                pts=[((radius+offset)*s+u*c,y,(radius+offset)*c-u*s) for u,y in loop]
                return piece(name,pts,[tuple(range(len(pts)))],rgb(colour))
            face('Cut limestone lancet',[(-.12,.68),(-.099,2.98),(0,3.19),(.099,2.98),(.12,.68),(0,.59)],enamel if i%4==0 else alt,0)
            face('Incised reed',[(-.019,.74),(-.012,2.87),(0,3.01),(.012,2.87),(.019,.74),(0,.69)],dark,.0006)
            for y in [.55,3.28]:
                face('Moonstone band',[(-.140,y-.065),(-.140,y+.065),(.14,y+.065),(.14,y-.065)],dark,0)
                face('Lozenge stud',[(-.056,y),(0,y+.043),(.056,y),(0,y-.043)],ivory,.0006)
    if theme=='water':
        part='Aqueduct'
        # A faced landing, measured to the original 4.8 m by 1.55 m ledge.
        polygon('Aqueduct mortar',[(-2.37,.03),(2.37,.03),(2.37,1.49),(-2.37,1.49)],dark,.025)
        for side in [-1,1]:
            for i in range(3):
                x=side*(.34+i*.77)
                polygon('Raised blue ashlar',[(x-.35,.10),(x+.35,.10),(x+.35,1.15),(x+.23,1.32),(x-.23,1.32),(x-.35,1.15)],
                        alt if i==1 else tile,.030,.026)
                polygon('Carved watercourse',[(x-.23,.22),(x+.23,.22),(x+.23,.91),(x+.16,1.10),(x,1.19),(x-.16,1.10),(x-.23,.91)],
                        enamel,.02,.059)
                arc('Carved arch',x,.90,.225,.27,0,math.pi,.038,ivory,.089,steps=14)
                for j in [-1,0,1]:
                    band('Openwork grille',(x+j*.1,.26),(x+j*.1,.90),.035,metal,.087)
        for y in [.13,1.38]:
            polygon('Limestone bevelled sill',[(-2.39,y-.07),(2.39,y-.07),(2.34,y+.07),(-2.34,y+.07)],ivory,.062,.067)
    if theme=='fire':
        part='FurnaceLining'
        # The central field receives the room's original working inscription.
        # Separate wedge faces give the kiln its keyed masonry silhouette.
        for i in range(19):
            a,b=math.pi*(i+.025)/19,math.pi*(i+.975)/19
            pts=[(rx*math.cos(t),2.18+ry*math.sin(t)) for rx,ry,t in [(3.75,2.31,a),(4.55,3.02,a),(4.55,3.02,b),(3.75,2.31,b)]]
            colours=['805f52','886957','735747','956f55','7d604e']
            bevelled_block('Salt-fired arch brick',pts,colours[i%5],.009,.25,.045)
        for s in [-1,1]:
            x=s*4.14
            for i in range(4):
                y=.11+i*.52
                bevelled_block('Kiln jamb ashlar',[(x-.38,y),(x+.38,y),(x+.38,y+.49),(x-.38,y+.49)],'806551' if i%2 else '725c51',.01,.24,.049)
            for j in range(3):
                X=s*(4.81+j*.37);H=3.04-j*.36
                polygon('Bronze smoke chase',[(X-.12,.13),(X+.12,.13),(X+.12,H),(X,H+.16),(X-.12,H)],metal,.095,.032,'Metal')
            X=s*2.92
            frame=[(X-.55,.42),(X+.55,.42),(X+.55,1.64),(X+.40,1.81),(X-.40,1.81),(X-.55,1.64)]
            bevelled_block('Kiln air vent frame',frame,'67584d',.014,.105,.02)
            polygon('Vent iron recess',[(X-.40,.55),(X+.40,.55),(X+.40,1.56),(X+.32,1.66),(X-.32,1.66),(X-.40,1.56)],'3b4041',.025,.11)
            for j in range(5):
                y=.66+j*.19
                bevelled_block('Cast vent louvre',[(X-.37,y),(X+.37,y+.025),(X+.37,y+.108),(X-.37,y+.079)],'8a7665',.13,.065,.014)
        arc('Inner kiln bevel',0,2.18,3.71,2.27,0,math.pi,.095,metal,.23)
        arc('Outer ashlar edge',0,2.18,4.57,3.06,0,math.pi,.13,'65574d',.071,'Ceramic')
        lozenge('Keystone enamel',0,4.82,.15,.21,ivory,.265)
    if theme=='strata':
        part='Bedding'
        # The left and right wings have the same broad strata as the lifting
        # wall. Its numbered badges, central sockets and edge keepers are clear.
        for layer,(lo,hi) in enumerate(zip([.04,1.525,2.675,3.825],[1.525,2.675,3.825,4.94])):
            height=hi-lo
            for s in [-1,1]:
                for k in range(3):
                    pts=[]
                    for i in range(16):
                        x=1.42+i*.171
                        y=lo+height*(.25+.20*k)+.095*math.sin(x*1.87+layer)+.053*math.cos(x*3.24+k*.45)
                        pts.append((s*x,y))
                    wide=(.045+.029*math.sin(layer+k)**2)
                    stroke('Sedimentary lamina',pts,wide,[grout,enamel,metal,alt][(layer+k)%4],.012,'Ceramic')
                    if k==1:
                        for j in [0,1,2]:
                            x=s*(2.2+j*.53);y=lo+height*.62
                            leaf('Mineral lens',x,y,.04+s*.065*j,.31,.036,ivory,.011)
        part='KeeperStole'
        # Follow the measured incline of the seated guardian's existing stole.
        def depth(y):
            f=max(0,min(3.999,4*(y-.99)/7))
            levels=[3.84,3.80,2.86,1.92,.99]
            return levels[int(f)]*(1-f%1)+levels[int(f)+1]*(f%1)+.078
        def on_cloth(name, outline, pigment, rise=0):
            pts=[(x,y,depth(y)+rise) for x,y in outline]
            return piece(name,pts,[tuple(range(len(pts)))],rgb(pigment))
        for s in [-1,1]:
            for i in range(13):
                y=1.31+i*.411
                on_cloth('Woven stole edge',[(s*.48,y),(s*.43,y),(s*.43,y+.40),(s*.48,y+.40)],metal)
        for j in range(3):
            y=1.55+j*1.64
            on_cloth('Fossil fern midrib',[(-.022,y),(.025,y+.02),(.022,y+1.27),(-.010,y+1.29)],ivory,.008)
            for i in range(4):
                for s in [-1,1]:
                    Y=y+.11+i*.22;w=.31-i*.045
                    on_cloth('Petrified pinnule',[(0,Y),(s*w,Y+.11),(s*(w+.035),Y+.35),(s*w*.40,Y+.25)],ivory if i%2 else alt,.016)

def far_ridge(theme, sector):
    count=16
    size,height,palette={
        'shadow':((81,105),13,['353f63','485477','546382','677691']),
        'sift':((84,104),11,['a48d80','b89b85','c9ac94','d6bda2']),
        'fire':((116,140),21,['665b69','76636b','87736e','998679']),
    }[theme]
    curve=[];faces=[];cols=[]
    for row,(radius,floor) in enumerate([(1.0,-30),(1.0,-7),(1.045,.13),(1.12,.62),(1.22,1.0)]):
        for j in range(count+1):
            a=TAU*(sector+j/count)/8
            # Integer frequencies make every sector meet, including at 2 pi.
            scallop=math.sin(3*a+.2)+.57*math.sin(9*a-.5)+.27*math.sin(21*a+1.3)
            folds=.045*math.sin(13*a+.5)+.023*math.cos(19*a-.4)
            y=floor if row<2 else height*floor+(2+row)*scallop
            x=size[0]*(radius+folds)*math.cos(a)
            z=-25+size[1]*(radius+folds)*math.sin(a)
            curve.append((x,y,z))
            if row and j:
                k=row*(count+1)+j
                faces.append((k-count-2,k-count-1,k,k-1))
                cols.append(rgb(palette[row-1],.92+.075*math.sin(a*9)))
    return piece('Far continuous ridgeline',curve,faces,cols,'Distant pigment')

def formation(name,x,z,rx,rz,layers,n,seed,colors):
    """An eroded solid with correlated ledges; unlike a stack of coincident discs."""
    rng=random.Random(seed)
    angles=[TAU*(i+rng.uniform(-.17,.17))/n for i in range(n)]
    outline=[rng.uniform(.79,1.18) for _ in angles]
    radius=[rng.uniform(.90,1.04) for _ in angles]
    corr=[rng.uniform(-1,1) for _ in angles]
    vertices=[];faces=[];pigment=[]
    for row,(height,size,drift,zshift,rag) in enumerate(layers):
        for i,a in enumerate(angles):
            rr=size*outline[i]*(radius[i]**row)
            vertices.append((x+drift+rr*rx*math.cos(a),height+corr[i]*rag,z+zshift+rr*rz*math.sin(a)))
        if row:
            for i,a in enumerate(angles):
                k=(i+1)%n;l=(row-1)*n;u=row*n
                faces.append((l+i,l+k,u+k,u+i))
                pigment.append(rgb(colors[(row-1)%len(colors)],.80+.20*math.cos(a+.60)+rng.uniform(-.03,.03)))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(vertices)-n,len(vertices)))])
    pigment.extend([rgb(colors[0]),rgb(colors[-1])])
    return piece(name,vertices,faces,pigment,'Distant pigment')

def arch_on_rock(name,x,z,base,radius,thickness,color):
    # Ten keyed stones form an opening the night sky can actually be seen through.
    for i in range(11):
        a=math.pi*i/11+.012;b=math.pi*(i+1)/11-.012
        pts=[(x+r*math.cos(t),base+r*math.sin(t)) for r,t in [(radius,a),(radius+thickness,a),(radius+thickness,b),(radius,b)]]
        polygon(name+' voussoir',pts,color,thickness*.75,z,'Distant pigment')

def scenery(theme):
    global part
    # The high inner edges stay beyond every playable floor, camera and puzzle.
    anchors = {
        'shadow':[(-33,-11,1.00),(36,-24,.88),(-42,-63,1.16),(34,-81,.93),(-10,-112,.95),(48,15,.69),(-37,45,.92),(28,56,.77)],
        'sift':[(-36,-15,.95),(42,-25,1.05),(-37,-58,1.15),(34,-72,.94),(0,-104,1.13),(40,29,.77),(-43,39,.91),(9,67,.83)],
        'fire':[(-82,-18,.92),(82,-27,.94),(-41,-87,1.12),(46,-90,1.02),(-6,-119,1.31),(64,41,.86),(-59,52,.88),(2,93,.82)],
    }
    for i,(x,z,scale) in enumerate(anchors[theme]):
        part='Horizon'+str(i)
        far_ridge(theme,[3,7,4,6,5,0,2,1][i])
        rng=random.Random(703+i*137)
        if theme=='sift':
            h=(7+i%3*3)*scale
            rock=['927763','ad8b72','bd9f83','a8846d','c9ac8c','a58b77','cdb69d']
            formation('Wind cut sandstone mesa',x,z,15*scale,10*scale,
                      [(-34,1.35,0,0,.7),(-12,1.12,-1,0,1.6),(-5,.76,-.7,0,.8),(1,.73,0,.3,.6),
                       (2.1,.84,.3,.35,.5),(h-.65,.57,1.1,.4,.6),(h,.62,1.2,.4,.55),(h+.75,.54,1.4,.4,.55)],19,200+i,rock)
            for j in range(1+(i+1)%3):
                X=x+(j-1)*5.1;Z=z+3.5+(j%2)*1.8
                H=h+2.4+j%2*1.2
                formation('Sandstone hoodoo',X,Z,2.55*scale,2.6*scale,[(h-3,.98,0,0,.3),(h+1,.56,.1,0,.24),
                          (H,.56,.22,0,.16),(H+.22,.98,.22,0,.12),(H+1.02,.83,.23,0,.16)],11,108+i*5+j,rock[2:])
        elif theme=='shadow':
            h=(5.6+i%3*2.8)*scale
            slate=['384866','48597b','3e516d','64738b']
            formation('Blue schist promontory',x,z,10*scale,8*scale,
                      [(-26,1.45,0,0,.6),(-9,1.09,.3,0,1.4),(h*.4,.71,.3,0,.8),(h,.48,.6,0,.55),(h+.2,.45,.6,.1,.3)],15,124+i,slate)
            H=h+(4.3 if i%3==0 else 2.8)
            for side in [-1,1]:
                formation('Ruined observatory pier',x+side*2.55,z,1.08,1.04,[(h-.45,1.5,0,0,.10),(h+.45,1.05,0,0,.05),
                          (H-.25,.78,0,0,.04),(H,.97,0,0,.04)],8,822+i,['62718e','455977','73819a'])
            arch_on_rock('Moon gate',x,z,H,2.42,.62,'8391aa')
            if i%2==0:
                for k in [-1,1]:
                    formation('Needle ridge',x+k*5.7,z-2.0,1.4,2.1,[(h-2,1.3,0,0,.35),(h+2,.67,k*.45,0,.42),
                              (h+5,.09,k*.93,0,.14)],8,551+i+k,slate)
        else:
            rock=['423d44','634744','775247','584847','815e52','6a4f4a']
            H=(8.0+(i%3)*3.6)*scale
            formation('Caldera shoulder',x,z,19*scale,13*scale,[(-58,1.53,0,0,1.5),(-23,1.35,0,0,2.3),(-10,1.17,0,0,2),
                      (-3,.88,1,0,2.4),(H*.6,.62,1.8,0,2),(H,.42,2,0,1.8)],17,321+i,rock)
            # Columnar cooling joints and rust-rich fractures descend into the basin.
            for j in range(8):
                dx=(j-3.5)*1.9; zz=z+4.7+2.1*math.sin(j*.80)
                top=H+rng.uniform(-2.6,3.5)
                formation('Jointed basalt organ',x+dx,zz,1.46,1.6,[(-17,1.38,0,0,.5),(-3,1.05,0,0,.17),
                          (top-.65,.85,.26,0,.2),(top,.75,.32,0,.25)],7,211+i*7+j,
                          ['583f3d','674844' if j%4 else '8e5745','7e6657','8b7566'])
            for j in range(2):
                X=x+(j*4-3)
                pts=[(X,-3),(X-1.1,-7.6),(X-.4,-8.2),(X-2.1,-14),(X-2,-18)]
                stroke('Distant oxidized fissure',pts,.22,'b9663f',z+10,'Distant pigment')

def merged(name,objects):
    verts=[];faces=[];colors=[]
    for obj in objects:
        source=obj.data; n=len(verts)
        verts.extend(tuple(v.co) for v in source.vertices)
        attr=source.color_attributes.get('Pigment')
        for p in source.polygons:
            faces.append(tuple(n+i for i in p.vertices))
            colors.append(tuple(attr.data[p.loop_start].color))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces);mesh.update();mesh.materials.append(objects[0].data.materials[0])
    if objects[0].data.uv_layers:unwrap(mesh)
    attr=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='CORNER')
    for face,col in zip(mesh.polygons,colors):
        for k in face.loop_indices:attr.data[k].color=col
    obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
    return obj

for index,(theme,palette) in enumerate(PALETTES.items()):
    group=bpy.data.collections.new(theme.title()+' • carvings and terrain')
    scene.collection.children.link(group)
    buckets=defaultdict(list)
    part_collections={}
    horizon_folder=None
    if theme in ('shadow','sift','fire'):
        horizon_folder=bpy.data.collections.new(theme.title()+' • distant scenery')
        group.children.link(horizon_folder)
        horizon_folder.hide_viewport=True
    medallion(theme);pavement();instruments(theme)
    if theme in ('balance','water','sift'):halo(theme)
    if theme in ('shadow','sift','fire'):scenery(theme)
    works[theme]=(group,buckets)
    # Arrange the editable illustrations in a gallery. Parent transforms carry
    # this arrangement; the children's native coordinates retain their bindings.
    offsets={'Crest':(0,2),'Pavement':(4.4,2),'Retable':(0,8),
             'FurnaceLining':(0,8),'BalanceDial':(-1.1,5),'BalancePointer':(1.1,5),
             'Aqueduct':(0,-1),'ColumnInlay':(-2.9,.3),'Bedding':(0,8),'KeeperStole':(-2.8,0)}
    mounts={}
    for (part,finish),objs in buckets.items():
        if part not in mounts:
            mount=bpy.data.objects.new(theme.title()+' • '+part+' origin',None)
            part_collections[part].objects.link(mount)
            mount.empty_display_size=.1
            if part in offsets:
                x,y=offsets[part]
                mount.location=(x+index*15,0,y)
            mounts[part]=mount
        for o in objs:
            o.parent=mounts[part]

for ar in bpy.context.screen.areas:
    if ar.type=='VIEW_3D':
        sp=ar.spaces.active;sp.region_3d.view_distance=69
        sp.region_3d.view_location=(37,0,6)
        sp.region_3d.view_rotation=Vector((0,1,0)).to_track_quat('-Z','Y')
        sp.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'shrine-craft.blend'),compress=True)
for theme,(group,buckets) in works.items():
    roots={};exports=[]
    for (part,finish),objs in buckets.items():
        if part not in roots:
            root=bpy.data.objects.new(part,None);scene.collection.objects.link(root);roots[part]=root;exports.append(root)
        m=merged(part+' '+finish,objs);m.parent=roots[part];exports.append(m)
    bpy.ops.object.select_all(action='DESELECT')
    for o in exports:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(theme+'.glb')),export_format='GLB',use_selection=True,
                              export_yup=True,export_cameras=False,export_lights=False,
                              export_vertex_color='NAME',export_vertex_color_name='Pigment',export_all_vertex_colors=False)
    for o in reversed(exports):bpy.data.objects.remove(o,do_unlink=True)
