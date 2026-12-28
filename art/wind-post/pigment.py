"""Shared Blender forms. One material, linear tint per vertex, Z up."""
import bpy
from mathutils import Vector as V
from math import sin, cos, pi, tau

mat = bpy.data.materials.new('안료')
mat.use_nodes = True
nodes = mat.node_tree.nodes
tint = nodes.new('ShaderNodeVertexColor')
tint.layer_name = 'Pigment'
mat.node_tree.links.new(tint.outputs['Color'], nodes['Principled BSDF'].inputs['Base Color'])
mat.use_backface_culling = False

def linear(hexcode):
    return tuple(((c / 255 + .055) / 1.055) ** 2.4 if c>10 else c/3294.6
                 for c in bytes.fromhex(hexcode))

def unit(a):
    return V((cos(a),sin(a),0))

UP=V((0,0,1))
ORIGIN=V((0,0,0))
class Form:
    def __init__(self):
        self.v, self.f, self.c = [], [], []

    def part(self,points,faces,shades):
        start=len(self.v)
        self.v.extend(tuple(v) for v in points)
        self.f.extend(tuple(start+i for i in face) for face in faces)
        if isinstance(shades,str): shades=[shades]*len(points)
        self.c.extend(linear(s) for s in shades)

    def shaft(self,a,b,r,R,colors,n=6,cap=True):
        a,b=V(a),V(b)
        axis=(b-a).normalized()
        dx=axis.orthogonal().normalized()
        dy=axis.cross(dx)
        circle=[dx*cos(tau*i/n)+dy*sin(tau*i/n) for i in range(n)]
        pts=[a+v*r for v in circle]+[b+v*R for v in circle]
        faces=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        if cap: faces.extend([tuple(reversed(range(n))),tuple(range(n,2*n))])
        if not isinstance(colors,str): colors=[colors[0]]*n+[colors[1]]*n
        self.part(pts,faces,colors)

    def leaf(self,a,b,w,dx,base,tip,fold):
        a,b=V(a),V(b)
        c=a.lerp(b,.57)
        self.part([a,c-dx*w,c+fold,c+dx*w,b],[(0,1,2),(0,2,3),(1,4,2),(2,4,3)],
                  [base,tip,base,tip,tip])

    def bloom(self,p,r,n,base,outer,heart,slant=.55,phase=0):
        normal=V((.17,-slant,1)).normalized()
        u=V((1,0,-.17)).normalized()
        v=normal.cross(u)
        for i in range(n):
            a=i*tau/n+phase
            d=u*cos(a)+v*sin(a)
            w=(v*cos(a)-u*sin(a))*r*(.33 if n>6 else .48)
            mid=p+d*r*.58+normal*(.05*r)
            end=p+d*r*(.94+.07*sin(i*37))+normal*r*(.22+.12*cos(i*17))
            self.part([p,mid-w,mid+w,end-w*.58,end+normal*.09*r,end+w*.58],
                      [(0,1,2),(1,3,4),(1,4,2),(2,4,5)],
                      [base,outer,base,outer,outer,outer])
        self.shaft(p-normal*r*.06,p+normal*r*.24,r*.38,r*.25,[heart,'ffe590'],6)

    def finish(self,name):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.v,[],self.f)
        mesh.update()
        assert not mesh.validate() and len(self.c)==len(mesh.vertices), name
        color=mesh.color_attributes.new('Pigment','BYTE_COLOR','POINT')
        for k,c in enumerate(self.c): color.data[k].color=(*c,1)
        mesh.materials.append(mat)
        obj=bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        print(name,len(mesh.vertices),len(mesh.loop_triangles))
        return obj
