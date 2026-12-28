"""Curved enamel, ribbons and tapered metal profiles. Author in the web coordinates,
convert to Blender (Z up) only in pt(). Exporters use a single Pigment attribute.
"""
from math import sin, cos, tau, pi
from mathutils import Vector as V
from pigment import Form, ORIGIN as O, UP as Y
from goldsmith import gem, FWD as Z, RIGHT as X


def pt(x, y, z):
    return V((x, -z, y))


def oval(f, p, w, h, d, ink, n=12, rows=6, tilt=0):
    gem(f, p, (w, d, h), ink, n, rows, tilt)


def quad(f, points, tint):
    f.part(points, [(0, 1, 2, 3)], tint)


def grid(f, rows, wrap=False, closed=False):
    """Cross sections are sequences of (position, pigment)."""
    verts, colors, quads = [], [], []
    n = len(rows[0])
    for j, row in enumerate(rows):
        assert n == len(row)
        for i, (pos, col) in enumerate(row):
            verts.append(pos)
            colors.append(col)
            if j and (i+1 < n or wrap):
                a = (j-1)*n + i
                b = (j-1)*n + (i+1) % n
                quads.append((a, b, b+n, a+n))
    if closed:
        last = len(verts)-n
        quads.extend([tuple(reversed(range(n))), tuple(range(last, last+n))])
    f.part(verts, quads, colors)


def shell(f, rings, n=24, start=-pi, span=tau, caps=True):
    """Rings: height, half-width, half-depth, centre Z, colour."""
    wrap = span == tau
    rows = []
    for y,w,d,z,c in rings:
        row = []
        for i in range(n if wrap else n+1):
            u = start + span*i/n
            row.append((pt(sin(u)*w,y,z+cos(u)*d), c))
        rows.append(row)
    grid(f, rows, wrap, caps and wrap)


def turn(f, centre, profiles, n=24, axis=Z, side=X, caps=True, spin=0):
    """Revolve a bevelled profile around a joint."""
    axis = axis.normalized()
    other = axis.cross(side).normalized()
    side = other.cross(axis)
    rows = []
    for height,r,col in profiles:
        row = []
        seat = centre+axis*height
        for i in range(n):
            u = i*tau/n+spin
            row.append((seat+(side*cos(u)+other*sin(u))*r, col))
        rows.append(row)
    grid(f, rows, True, caps)


def cord(f, line, radius, col, normal=Z, n=5, loop=False):
    rows = []
    for i,p in enumerate(line):
        before = line[i-1] if loop or i else p
        after = line[(i+1)%len(line)] if loop or i<len(line)-1 else p
        tangent = (after-before).normalized()
        a = tangent.cross(normal).normalized()
        b = tangent.cross(a)
        r = radius if isinstance(radius,(float,int)) else radius[i]
        row = []
        for k in range(n):
            angle = k*tau/n
            c = col if isinstance(col,str) else col[2 if sin(angle)>.35 else 1 if sin(angle)>-.2 else 0]
            row.append((p+(a*cos(angle)+b*sin(angle))*r, c))
        rows.append(row)
    if loop:
        rows.append(rows[0])
    grid(f, rows, True)


def hoop(f, centre, radius, line, colors, n=32, axis=Z, side=X, steps=6):
    other = axis.cross(side).normalized()
    cord(f, [centre+radius*(side*cos(i*tau/n)+other*sin(i*tau/n)) for i in range(n)],
         line, colors, axis, steps, True)


def plume(f, start, end, bend, across, lift, colors, detail=0):
    """Lanceolate convex panels along a quadratic spine, with rolled edges."""
    edges = [(-1,0,0),(-.885,.18,1),(-.105,.91,1),(0,1,2),(.94,.11,1),(1,0,0),
             (.918,-.107,1),(.023,-.64,2),(-.917,-.108,1)]
    rings = [(0,.18),(.22,.81),(.45,1),(.72,.732),(.92,.36),(1,.025)]
    if detail:
        rings = [(0,.15),(.13,.62),(.34,.97),(.55,1),(.78,.74),(.9,.44),(.97,.21),(1,.024)]
    rows = []
    for u,w in rings:
        p = start.lerp(end,u)+bend*(4*u*(1-u))
        rows.append([(p+(across*a+lift*b)*w, colors[k]) for a,b,k in edges])
    grid(f, rows, True)


def block(f, o, a, b, c, tint):
    """Rounded rectangular panel with a raised border and bevelled corners."""
    rings = []
    for depth,w,col in [(-1,.91,tint[0]),(-.73,1,tint[0]),(.76,1,tint[1]),(1,.92,tint[2])]:
        ring = []
        for u,v in [(-.88,-1),(.88,-1),(1,-.81),(1,.81),(.88,1),(-.88,1),(-1,.81),(-1,-.81)]:
            ring.append((o+c*depth+(a*u+b*v)*w,col))
        rings.append(ring)
    grid(f,rings,True,True)
