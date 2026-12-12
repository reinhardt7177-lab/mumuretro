"""Shared Blender mesh primitives for the Wayfarer field art."""
import math

import bpy
from mathutils import Vector

TAU=math.tau


def linear(value):
    value = value / 255
    return value / 12.92 if value < .04045 else ((value + .055) / 1.055) ** 2.4


def pigment(hex_value):
    return tuple(linear(int(hex_value[i:i + 2], 16)) for i in (0, 2, 4))


def material(name, roughness, metal=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    color = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Field pigment"
    mat.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mat.use_backface_culling = False
    return mat


class Form:
    def __init__(self):
        self.points, self.colors, self.faces = [], [], []

    def vert(self, p, col):
        self.points.append(Vector(p))
        self.colors.append(pigment(col))
        return len(self.points) - 1

    def tri(self, a, b, c):
        self.faces.append((a, b, c))

    def quad(self, a, b, c, d):
        self.faces.append((a, b, c, d))

    def tube(self, a, b, r1, r2, tone, sides=5, alternate=None):
        a, b = Vector(a), Vector(b)
        axis = (b-a).normalized()
        ref = Vector((0, 0, 1)) if abs(axis.z) < .85 else Vector((0, 1, 0))
        x = axis.cross(ref).normalized()
        y = axis.cross(x)
        rings = []
        for p, radius in ((a, r1), (b, r2)):
            ring = []
            for i in range(sides):
                u = i * TAU / sides
                shade = alternate if alternate and i % 3 == 0 else tone
                ring.append(self.vert(p + (x*math.cos(u) + y*math.sin(u))*radius, shade))
            rings.append(ring)
        for i in range(sides):
            j = (i+1) % sides
            self.quad(rings[0][i], rings[0][j], rings[1][j], rings[1][i])

    def export(self, name, mat, position=(0, 0, 0), smooth=False):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.location = position
        mesh.materials.append(mat)
        color = mesh.color_attributes.new(name="Field pigment", type="FLOAT_COLOR", domain="POINT")
        for slot, rgb in zip(color.data,self.colors):
            slot.color = (*rgb, 1)
        mesh.color_attributes.active_color = color
        uv = mesh.uv_layers.new(name="Survey UV")
        h = max(.001, max(p.z for p in self.points))
        for loop in mesh.loops:
            p = self.points[loop.vertex_index]
            uv.data[loop.index].uv = ((p.x+.8)/1.6, max(0, min(1, p.z/h)))
        for face in mesh.polygons:
            face.use_smooth = smooth
        return obj


def board(form,x,y,width,depth,height,z,dark,light):
    bottom,top = [],[]
    for k,(dx,dy) in enumerate(((-1,-1),(1,-1),(1,1),(-1,1))):
        bottom.append(form.vert((x+dx*width/2,y+dy*depth/2,z),dark))
        top.append(form.vert((x+dx*width/2,y+dy*depth/2,z+height),light))
    for i in range(4):
        j=(i+1)%4
        form.quad(bottom[i],bottom[j],top[j],top[i])
    form.quad(*top)
    form.quad(*reversed(bottom))
