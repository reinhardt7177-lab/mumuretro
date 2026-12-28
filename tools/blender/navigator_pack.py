"""The wind pilot's chart roll. Build in mm against the v03 Spine02 socket.

The outer sailcloth, two keeper straps and wound paper share one skinned
primitive. The scroll ends have real depth when viewed in the journal.
"""
from math import cos, sin, pi
from mathutils import Vector
from navigator_clothes import bind_garment


def dye(hex_value):
    rgb = ((hex_value >> shift & 255)/255 for shift in (16, 8, 0))
    return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in rgb)


salt, cream, flax, tea = map(dye, (0xffecc4, 0xe7c391, 0xc89b63, 0x8b5535))
shell, hem, edge = map(dye, (0x285058, 0x41747a, 0x18313b))
hide, leather, piping = map(dye, (0x482521, 0x844321, 0xb66b36))
shade, bronze, sun = map(dye, (0x723916, 0xca8b3b, 0xffd282))
ruby, wax = map(dye, (0xc0391d, 0x82281e))


def chart_roll(rig, base, old_mw, ready, vertex_object):
    vertices, faces, colors = [], [], []
    def point(p, color, light=1.):
        vertices.append((p[0]*.001, .129+p[1]*.001, .872+p[2]*.001))
        colors.append(tuple(min(1., max(0., x*light)) for x in color)+(1.,))
        return len(vertices)-1

    def skin(a, b, flip=False):
        for i, j in enumerate(a):
            k=(i+1)%len(a)
            indices=(j, a[k], b[k], b[i])
            faces.append(indices[::-1] if flip else indices)

    def turn(center, axis, profile, n=20, cloth=0):
        # The brass pins and leather keepers use the same rolled profile.
        center=Vector(center)
        e=Vector(axis).normalized()
        u=Vector((0,1,0)) if abs(e.y)<.8 else Vector((0,0,1))
        u=(u-e*u.dot(e)).normalized()
        v=e.cross(u)
        old=None
        for k,(x,r,col) in enumerate(profile):
            row=[]
            for i in range(n):
                a=2*pi*i/n
                ray=u*cos(a)+v*sin(a)
                ripple=cloth*(.65*sin(3*a+.015*x)+.36*cos(6*a-.034*x))
                glint=1+.095*ray.z+.055*ray.y+.075*ripple
                row.append(point(center+e*x+ray*(r+ripple),col,glint))
            if old is not None:
                skin(old,row)
            old=row
        return old

    def rivet(center,axis,r,cap=sun,n=10):
        turn(center,axis,[(-r*.38,r*.96,shade), (0,r,bronze),
                          (r*.25,r*.79,cap),(r*.41,.08*r,cap)],n)

    def bar(a,b,r,metal=True):
        a,b=Vector(a),Vector(b)
        edge_col,side,cap=(shade,bronze,sun) if metal else (hide,leather,piping)
        d=(b-a).length
        turn(a,b-a,[(-r*.5,r*.15,edge_col),(0,r,cap),
                    (d,r,side),(d+r*.54,r*.15,edge_col)],7)

    # Wide, teal, bound canvas carries a removable buff chart. Slight taper
    # and compressed cloth either side of each tie break the perfect cylinder.
    turn((0,0,0),(1,0,0),[
        (-187,45,tea),(-187,51,salt),(-184,54,cream),(-155,52,flax),
        (-154,52,tea),(-153,54,edge),(-150,57,hem),(-146,56,bronze),
        (-143,56,shell),(-125,55,shell),(-113,53,edge),(-92,54,edge),
        (-83,56,shell),(-55,57,hem),(-34,56,shell),(-17,56,edge),
        (-14,57,hem),(-11,56,cream),(58,56,cream),(70,56,flax),
        (72,55,tea),(73,57,hem),(77,56,shell),(94,54,edge),
        (113,53,edge),(126,55,shell),(143,56,shell),(146,57,bronze),
        (150,57,hem),(153,54,edge),(154,52,tea),(155,53,flax),
        (184,54,cream),(187,51,salt),(187,45,tea)],24,.86)
    for side in (-1,1):
        # Spiral of parchment. The inner hole is recessed, not painted black.
        turn((0,0,0),(side,0,0),[
            (187,49,flax),(186,47,tea),(185,44,cream),
            (185,13,flax),(184,11,tea),(162,10,hide),(161,.2,hide)],24)
        last=None
        for j in range(79):
            a=(j/78)*pi*6.8
            r=12.+33*j/78
            nxt=[point((side*x,cos(a)*(r+dr),side*sin(a)*(r+dr)),c)
                 for x,dr,c in ((184,-2,tea),(188,0,salt),(185,2.6,cream))]
            if last:
                for k in range(2):
                    faces.append((last[k],last[k+1],nxt[k+1],nxt[k]))
            last=nxt
        # Two raised lips along each strap, a brass frame with a tongue
        # and a thinner anchor disappearing into the belt under the mantle.
        x=side*103.
        turn((x,0,0),(1,0,0),[
            (-15,52,hide),(-15,58,hide),(-13,61,piping),(-11,61,leather),
            (-9,60,leather),(-8,60,hide),(8,60,leather),(9,60,hide),
            (11,61,leather),(13,61,piping),(15,58,hide),(15,52,hide)],22)
        for dx in (-16,16):
            bar((x+dx,60,-13),(x+dx,60,13),3.2)
        for dz in (-13,13):
            bar((x-16,60,dz),(x+16,60,dz),3.2)
        bar((x,62,-3),(x,62,15),2.4)
        rivet((x,53,-27),(0,.87,-.48),4)
        for dx in (-6,6):
            bar((x+dx,-21,40),(x+dx,-70,33),7.7,False)

    # A pressed wax seal on the folded nautical chart, engraved with the
    # same eight winds as the clasp. It faces slightly upwards.
    centre=Vector((31,55,7))
    normal=Vector((0,.99,.13)).normalized()
    turn(centre,normal,[(-4,18,wax),(1,20,ruby),(4,18,ruby),
                        (4,15,wax),(3,14,ruby),(3,.3,wax)],16)
    outer=Vector((1.,0.,0.))
    up=outer.cross(normal)
    rose=[]
    for k in range(16):
        a=2*pi*k/16
        r=5 if k%2 else (13 if k%4==0 else 9.)
        rose.append(point(centre+normal*4+(outer*cos(a)+up*sin(a))*r,
                          sun if k%2==0 else bronze))
    core=point(centre+normal*7,salt)
    for i in range(16):
        faces.append((rose[i],core,rose[(i+1)%16]))

    obj=vertex_object('Navigator parts',vertices,faces,colors,.63,.08)
    obj.data.name='Navigator v04 · chart of eight winds'
    obj.active_material.name='Navigator v04 · parchment and leather'
    bind_garment(obj,rig,base,old_mw,[{'Spine02':1.}]*len(vertices),ready)
    return obj
