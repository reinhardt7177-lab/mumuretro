"""One quarter of the airborne star-seed wreath. The pivot is the opening."""
from math import sin,cos,pi,tau
from mathutils import Vector as V
from pigment import Form

def radius(a):
    return V((cos(a),0,sin(a)))
front=V((0,-1,0))

def wreath():
    f=Form()
    # Each end meets the next quarter exactly. The reverse side reads
    # from the far shore with the same airy gaps between the branches.
    for strand in (1,-1):
        rows=[]
        for j in range(17):
            a=j*pi/32
            d=radius(a)
            p=d*(1.815+strand*.043*sin(a*8))+front*strand*.043*cos(a*8)
            r=.038 if strand==1 else .022
            rows.append([p+d*r,p+front*r,p-d*r,p-front*r])
        for first,last in zip(rows,rows[1:]):
            for k in range(4):
                t=(k+1)%4
                f.part([first[k],first[t],last[t],last[k]],[(0,1,2,3)],
                       (['ffce40','ffe598','dd7a13','e49920'] if strand==1 else
                        ['519961','96cf4c','225442','63823e'])[k])
    for j in range(2):
        a=(j+.46)*pi/4
        d=radius(a)
        p=d*1.815+front*.045
        for s in (-1,1):
            for l in (0,1,2):
                b=a+s*(.121+.111*l)
                leaf=radius(b)
                stem=leaf*1.814
                end=radius(b+s*.14)*(1.958 if l!=1 else 1.59)
                f.leaf(stem,end,.079,leaf*.85+front*.22,
                       '176045','e6d85d' if l==2 else '87cd47',front*.058)
        # Petals bend up on their centre ridge and have a shallow notch.
        for k in range(7):
            b=k*tau/7+.22+j
            ray=radius(b)
            u=radius(b+pi/2)
            s=(.283+.019*sin(1.37*k))*(1 if j else .81)
            middle=p+ray*s*.49+front*.039
            tip=p+ray*s+front*.067
            c='ffcfb2' if j else 'fff9da'
            edge='fff2da' if j else 'fffce8'
            f.part([p,middle-u*s*.38,middle+front*.045,middle+u*s*.38,
                    tip-u*s*.212,tip-ray*s*.12,tip+u*s*.212],
                    [(0,1,2),(0,2,3),(1,4,5,2),(2,5,6,3)],
                    ['ed691e','ff9979' if j else 'ffda79',c,c,edge,edge,edge])
        f.shaft(p+front*.04,p+front*.117,.102,.068,['bd6909','ffdf49'],8)
        f.shaft(p+front*.117,p+front*.142,.071,.037,['ffe167','fff7c8'],7)
    f.finish('WreathArc')
