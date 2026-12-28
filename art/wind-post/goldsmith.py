"""Blender helpers for turned seals and curved pastry. X right, -Y forward."""
from math import sin, cos, pi, tau
from mathutils import Vector as V
from pigment import Form, ORIGIN, UP, unit

FWD=V((0,-1,0))
RIGHT=V((1,0,0))
def gem(f,center,radii,shades,n=10,rows=6,angle=0):
    """Faceted ellipsoid with a belly, coloured top and lower reflected light."""
    a,b,c=radii
    cx=RIGHT*cos(angle)+UP*sin(angle)
    cz=UP*cos(angle)-RIGHT*sin(angle)
    if isinstance(shades,str): shades=[shades]*3
    verts,faces,colors=[],[],[]
    for j in range(1,rows):
        v=(j/rows-.5)*pi
        for i in range(n):
            u=tau*i/n
            verts.append(center+cz*(sin(v)*c)+(cx*(cos(u)*a)-FWD*(sin(u)*b))*cos(v))
            colors.append(shades[(0 if j<rows*.45 else 1 if j<rows*.75 else 2)])
        if j>1:
            k=(j-2)*n
            for i in range(n):
                i1=(i+1)%n
                faces.append((k+i,k+i1,k+n+i1,k+n+i))
    pole=len(verts)
    verts.extend([center-cz*c,center+cz*c])
    colors.extend([shades[0],shades[2]])
    a=(rows-2)*n
    for i in range(n):
        t=(i+1)%n
        faces.append((pole,t,i))
        faces.append((pole+1,a+i,a+t))
    f.part(verts,faces,colors)

def rim(f,c,r,s,pigment,n=22):
    for j in range(n):
        def pt(i): return c+(RIGHT*cos(tau*i/n)+UP*sin(tau*i/n))*r
        f.shaft(pt(j),pt(j+1),s,s,pigment,5,False)

def pip():
    f=Form()
    # A single convex face framed by five rounded lobes. The bevel reflects
    # gold light rather than drawing five overlapping triangular petals.
    # Use a rounded polygon interpolated around a symmetric star.
    seeds=[]
    for j in range(10):
        u=pi/2-tau*j/10
        r=.486 if j%2==0 else .255
        seeds.append(V((r*cos(u),0,r*sin(u))))
    border=[]
    for i,p in enumerate(seeds):
        a=p.lerp(seeds[i-1],.245 if i%2==0 else .19)
        b=p.lerp(seeds[(i+1)%len(seeds)],.245 if i%2==0 else .19)
        for t in [0,.32,.65,1]:
            border.append(a.lerp(p,t).lerp(p.lerp(b,t),t))
    center=UP*(-min(q.z for q in border))
    stack=[(-.16,.42,'d76424'),(-.09,.89,'e67921'),(-.015,1,'f49918'),
      (.056,.968,'ffcf36'),(.111,.847,'ffe557'),(.167,.643,'fff493'),(.20,.48,'fff0a2')]
    n=len(border)
    pts=[]
    for y,size,c in stack:
        pts.extend(center+v*size+FWD*y for v in border)
    faces=[]
    for j in range(len(stack)-1):
        for i in range(n):
            k=(i+1)%n
            faces.append((j*n+k,j*n+i,(j+1)*n+i,(j+1)*n+k))
    faces.append(tuple(range(n)))
    faces.append(tuple(reversed(range(n*(len(stack)-1),n*len(stack)))))
    f.part(pts,faces,[s[2] for s in stack for _ in border])
    gem(f,center+FWD*.126,(.237,.101,.206),['ffba51','ffe58d','fff2a5'],16,8)
    for side in [-1,1]:
        eye=center+FWD*.218+RIGHT*(side*.09)+UP*.035
        gem(f,eye,(.028,.017,.045),'42222a')
        gem(f,eye+FWD*.015+UP*.016-RIGHT*.006,(.009,.006,.011),'fffbe7',7,4)
        gem(f,center+FWD*.202+RIGHT*(side*.147)-UP*.025,(.041,.011,.024),'fa784b',10,5,side*.11)
        for i in range(2):
            gem(f,center+FWD*.215+RIGHT*(side*(.123+i*.031))-UP*.021,(.005,.005,.012),'ffd29a',5,4,-.31)
    smile=center+FWD*.224-UP*.031
    gem(f,smile,(.043,.012,.035),'592332',11,6)
    gem(f,smile+FWD*.011-UP*.018,(.029,.006,.016),'f45940',10,4)
    f.shaft(center+UP*.359,center+UP*.486,.04,.021,['a86611','406d3b'],7)
    stem=center+UP*.462
    for side in [-1,1]:
        tip=stem+V((side*.211,.028,.104+.051*side))
        branch=(tip-stem).normalized()
        wing=V((-branch.z,.055,branch.x)).normalized()
        f.leaf(stem,tip,.069,wing,'158263','a1d849',FWD*.031)
        f.shaft(stem+FWD*.009,stem.lerp(tip,.67)+FWD*.029,.008,.005,'fff59f',5)
        gem(f,center+UP*.21+RIGHT*(.023*side)+FWD*.175,(.017,.009,.024),'ffbc28',6,4)
    f.finish('StarPip')
