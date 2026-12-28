"""Fit the painted navigator garments to the coast's existing 24 joints.

Coordinates here are Blender world metres, front towards -Y. The face is
bound separately. Keep the existing wrist loops to mate with the game's
articulated glove replacement. No runtime retargeting or additional bones.
"""

from math import pi, cos, sin
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np
import bpy
import bmesh
from navigator_arms import forearms


def ramp(a, b, x):
    t = min(1., max(0., (x-a)/(b-a)))
    return t*t*(3.-2.*t)


def interpolate(z, samples):
    a = samples[0]
    for b in samples[1:]:
        if z < b[0]:
            s = max(0., (z-a[0])/(b[0]-a[0]))
            return tuple(x+(y-x)*s for x,y in zip(a[1:],b[1:]))
        a = b
    return a[1:]


# At each height, correct the illustration's shoe spread and bend. Match
# the old ball, ankle, knee and hip. Fold the sides of the coat less than
# the legs, so that the watch and telescope still hang outside the waist.
leg_offsets = [
    (.0,.080,.023), (.124,.074,.021), (.214,.068,.023), (.32,.053,.033),
    (.429,.044,.036), (.5,.024,.026), (.6,.017,.012), (.72,.006,.004),
    (.82,0.,0.)]
arm_offsets = [
    (.801,.037,.024), (.866,.036,.020), (.920,.031,.022),
    (.966,.027,.023), (1.045,.016,.021), (1.126,.005,.018),
    (1.186,.002,.006)]


def tailor(p, part):
    # Small horizontal bias of the illustration relative to its 501 px origin.
    x,y,z = .744*p.x + .0053, .744*p.y, .744*p.z
    side = 1 if x >= 0 else -1
    a = abs(x)
    if part in ('boot','sole','leg','turnup'):
        dx,dy = interpolate(z,leg_offsets)
        t = ramp(.0001,.052,a)
        x -= side*dx*t
        y -= dy
        if z<.32:
            # A slight out-turn is retained. The toe stays on the ball joint.
            t = ramp(.31,.095,z)
            x += side*(y-.018)*.11*t
            y -= (abs(x)-.115)*.12*t
        if part=='turnup':
            y += .003
    elif part in ('sleeve','fold'):
        dx,dy = interpolate(z,arm_offsets)
        x += side*dx
        y -= dy
        if part=='fold':
            # Shape the cuff about the elbow-to-wrist line, not a horizontal
            # cylinder. The lower rim surrounds the old forearm in all poses.
            x += (x-side*.31)*.075
            y += (y-.012)*.08
    elif part=='cape':
        t = ramp(.095,.225,a)
        dx,dy = interpolate(z,arm_offsets)
        x += side*dx*t*.92
        y = y*(1.06+.18*t)-dy*t*.93
        if y>0:
            y += .004*ramp(.0,.14,y)
    elif part=='bandana':
        f = ramp(1.13,1.184,z)
        x *= 1.04 + .035*f
        y = y*1.14-.003
        z -= .007*f
        if y<-.026:
            y -= .011*ramp(1.18,1.03,z)
    elif part=='belt':
        y = y*1.12-.001
        x *= 1.072
    elif part=='jacket':
        y = y*1.025+.003*ramp(.89,1.12,z)
    return Vector((x,y,z))


def weights(p, part):
    x,y,z = p
    side = 'Left' if x>=0 else 'Right'
    a = abs(x)
    def spine():
        if z>=1.06:
            w=ramp(1.059,1.143,z)
            return {'Spine':w, 'Spine01':1-w}
        if z>=.957:
            w=ramp(.957,1.06,z)
            return {'Spine01':w, 'Spine02':1-w}
        w=ramp(.849,.957,z)
        return {'Spine02':w, 'Hips':1-w}
    def limb(j1,j2,f):
        return {side+j1:1-f,side+j2:f}
    def mix(a,b,t):
        return {**{k:(1-t)*v for k,v in a.items()}, **{k:t*v for k,v in b.items()}}
    if part in ('boot','sole','turnup','leg'):
        if z<.21:
            if z<.082:
                return limb('Foot','ToeBase',ramp(-.032,-.115,y)*ramp(.085,.036,z))
            return limb('Foot','Leg',ramp(.082,.19,z))
        if z<.555:
            return limb('Leg','UpLeg',ramp(.341,.542,z))
        return {'Hips':ramp(.65,.788,z),side+'UpLeg':ramp(.788,.65,z)}
    if part in ('sleeve','fold'):
        # Project along the arm axis. A horizontal split would detach a cuff
        # when levering the sword above the shoulder.
        d=(a-.263)*.63+(.969-z)*.774
        if d>-.075:
            return limb('Arm','ForeArm',ramp(-.075,.057,d))
        return limb('Shoulder','Arm',ramp(-.26,-.128,d))
    if part in ('cape','jacket'):
        torso=spine()
        if part=='cape':
            # Ease the shoulder rotation across the collar and stay on
            # the upper arm past the elbow. The front panel is free to fold.
            t=ramp(.099,.236,a)*ramp(.895,1.014,z)
            w=ramp(.107,.198,a)
            return mix(torso,limb('Shoulder','Arm',w),t)
        t=.56*ramp(.059,.144,a)*ramp(1.052,1.156,z)
        return mix(torso,{side+'Shoulder':1},t)
    if part=='bandana':
        return spine()
    if part=='belt':
        return {'Spine02':.67, 'Hips':.33}
    raise AssertionError(part)


def bind_garment(obj, rig, base, old_mw, weights_list, ready):
    assert len(weights_list)==len(obj.data.vertices)
    obj.vertex_groups.clear()
    groups={}
    for i,values in enumerate(weights_list):
        slots=[(b,v) for b,v in values.items() if v>.001]
        assert 0<len(slots)<=4
        s=sum(v for b,v in slots)
        for b,v in slots:
            if b not in groups:
                assert b in rig.data.bones
                groups[b]=obj.vertex_groups.new(name=b)
            groups[b].add([i],v/s,'REPLACE')
    obj.data.transform(old_mw.inverted())
    obj.parent=base.parent
    obj.matrix_world=old_mw
    obj.modifiers.new('Armature','ARMATURE').object=rig
    ready.append(obj)
    print('Fitted',obj.name,len(obj.data.vertices),'vertices',flush=True)


def identify(ob,group):
    """Classify the fitter's closed patterns before decimation."""
    if group in ('trousers','cape','sole'):
        part={'trousers':'leg','cape':'cape','sole':'sole'}[group]
        return [part]*len(ob.data.vertices)
    vs=ob.data.vertices
    ids=[None]*len(vs)
    adj=[[] for _ in vs]
    for e in ob.data.edges:
        i,j=e.vertices
        adj[i].append(j)
        adj[j].append(i)
    for i in range(len(ids)):
        if ids[i] is not None:
            continue
        group_ids=[i]
        ids[i]='-'
        for q in group_ids:
            for j in adj[q]:
                if ids[j] is None:
                    ids[j]='-'
                    group_ids.append(j)
        xyz=np.array([tuple(vs[k].co) for k in group_ids])
        x,y,z=xyz.mean(0)
        if group=='coat':
            piece='jacket' if abs(x)<.105 else 'sleeve'
        elif group=='leather':
            piece='boot' if z<.62 else 'belt' if abs(x)<.18 else 'discard'
        elif group=='scarf':
            piece='turnup' if z<.695 else 'bandana' if abs(x)<.195 else 'fold'
        else:
            raise ValueError(group)
        for k in group_ids:
            ids[k]=piece
    return ids


def painted(name,img,rough=.73):
    mat=bpy.data.materials.new(name)
    tree=mat.node_tree
    shader=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
    shader.inputs['Roughness'].default_value=rough
    shader.inputs['Specular IOR Level'].default_value=.12
    tex=tree.nodes.new('ShaderNodeTexImage')
    tex.image=img
    tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    return mat


def open_mantle(cape):
    """Leave the turned hem, release the planar closures of the static fit.

    The underside used for texturing is a single disk joining both arms.
    Keep its narrow return at the edge of the cloth, as well as the collar.
    """
    bm=bmesh.new()
    bm.from_mesh(cape.data)
    levels={}
    for face in bm.faces:
        heights=[p.co.z for p in face.verts]
        if max(heights)-min(heights)<.000001 and abs(face.normal.z)>.999:
            levels.setdefault(round(heights[0],5),[]).append(face)
    caps=[f for level in levels.values() if sum(q.calc_area() for q in level)>.01 for f in level]
    assert caps, 'no horizontal mantle closures found'
    print('Released mantle',len(caps),'triangles')
    bmesh.ops.delete(bm,geom=caps,context='FACES')
    bm.to_mesh(cape.data)
    bm.free()
    cape.data.update()


def sew_uniform(parts):
    # Bake UV islands into a shared atlas and one draw call. Keep the
    # source paintings packed in the unmodified high resolution .blend.
    atlas=np.ones((2048,2048,4),np.float32)
    tiles={'coat':(0,1024,1024),'cape':(1024,1024,1024),
           'leather':(0,0,1024),'trousers':(1024,0,768),'sole':(1792,0,256)}
    verts,faces,uv,bind=[],[],[],[]
    for role,(obj,clothes) in parts.items():
        x,y,n=tiles[role]
        img=next(v.image for v in obj.active_material.node_tree.nodes if v.type=='TEX_IMAGE')
        img.scale(n-8,n-8)
        tile=np.empty((n-8,n-8,4),np.float32)
        img.pixels.foreach_get(tile.reshape(-1))
        atlas[y:y+n,x:x+n]=np.pad(tile,((4,4),(4,4),(0,0)),mode='edge')
        old=obj.data.uv_layers.active.data
        start=len(verts)
        for v,k in zip(obj.data.vertices,clothes):
            p=tailor(v.co,k)
            verts.append(p)
            bind.append(weights(p,k))
        for poly in obj.data.polygons:
            faces.append([start+i for i in poly.vertices])
            for lid in poly.loop_indices:
                u,v=old[lid].uv
                uv.extend(((x+4+u*(n-8))/2048,(y+4+v*(n-8))/2048))
    texture=bpy.data.images.new('Mariner uniform · linen and hide',2048,2048,alpha=False)
    texture.pixels.foreach_set(atlas.reshape(-1))
    texture.file_format='PNG'
    texture.update()
    texture.pack()
    data=bpy.data.meshes.new('MarinerUniform')
    data.from_pydata(verts,[],faces)
    data.update()
    assert not data.validate(verbose=True)
    data.uv_layers.new(name='UVMap').data.foreach_set('uv',np.array(uv,dtype=np.float32))
    data.polygons.foreach_set('use_smooth',[True]*len(faces))
    data.materials.append(painted('Mariner uniform',texture))
    uniform=bpy.data.objects.new('MarinerUniform',data)
    bpy.context.scene.collection.objects.link(uniform)
    return uniform,bind


def make_garments(objects,rig,base,old_mw,ready,omit,reduce_mesh,vertex_object):
    def attach(obj,group):
        bind_garment(obj,rig,base,old_mw,group,ready)
    def read(obj,kind,limit):
        reduce_mesh(obj,limit)
        tags=identify(obj,kind)
        assert 'discard' not in tags
        print(kind,sorted(set(tags)),flush=True)
        return obj,tags
    # Retain the complete v03 hands for the static model and JS fallback.
    # Mixed triangles spanning the wrist must survive the same as pure hand
    # triangles. The rigged forearm sleeve replaces the old tapered cylinders.
    hand={g.index for g in base.vertex_groups if g.name in ('LeftHand','RightHand')}
    distal={v.index for v in base.data.vertices if any(g.group in hand and g.weight>.5 for g in v.groups)}
    keep={i for f in base.data.polygons if any(i in distal for i in f.vertices) for i in f.vertices}
    omit(base,[v.index for v in base.data.vertices if v.index not in keep])
    attach(*forearms(rig,vertex_object))
    oldtex=next(v.image for v in base.active_material.node_tree.nodes if v.type=='TEX_IMAGE' and v.image)
    if oldtex.size[0]>512:
        oldtex.scale(512,512)
        oldtex.update()
        oldtex.pack()
    parts={}
    for part,budget in [('coat',4900),('cape',3400),('leather',4250),('trousers',4850),('sole',1200)]:
        ob=objects[part]
        if part=='cape':
            open_mantle(ob)
        if part=='leather':
            omit(ob,[i for i,t in enumerate(identify(ob,part)) if t=='discard'])
        parts[part]=read(ob,part,budget)
    uniform,bind=sew_uniform(parts)
    attach(uniform,bind)
    # The original scarf in the drawing is ivory. The coast has warm vermilion
    # cloth and four outfit colours. Separate it so dye never reaches the cuffs.
    scarf=objects['scarf']
    cuffs=scarf.copy()
    cuffs.data=scarf.data.copy()
    bpy.context.scene.collection.objects.link(cuffs)
    tex=next(v.image for v in scarf.active_material.node_tree.nodes if v.type=='TEX_IMAGE')
    tex.scale(1024,1024)
    tex.update()
    tex.pack()
    tex.name='Mariner woven scarf and cuffs'
    ids=identify(scarf,'scarf')
    for o,name,is_scarf,count in ((scarf,'MarinerScarf',True,2600),(cuffs,'MarinerCuffs',False,2900)):
        omit(o,[i for i,v in enumerate(ids) if (v=='bandana')!=is_scarf])
        o,groups=read(o,'scarf',count)
        o.name=o.data.name=name
        vtx=[]
        for v,k in zip(o.data.vertices,groups):
            v.co=tailor(v.co,k)
            vtx.append(weights(v.co,k))
        mat=painted(name+' textile',tex,.79)
        o.data.materials.clear()
        o.data.materials.append(mat)
        if is_scarf:
            dye=mat.node_tree.nodes.new('ShaderNodeMix')
            dye.data_type='RGBA'
            dye.blend_type='MULTIPLY'
            dye.inputs[0].default_value=1
            dye.inputs[7].default_value=(1.,.085,.036,1.)
            root=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
            image=next(n for n in mat.node_tree.nodes if n.type=='TEX_IMAGE')
            mat.node_tree.links.new(image.outputs[0],dye.inputs[6])
            mat.node_tree.links.new(dye.outputs[2],root.inputs['Base Color'])
        attach(o,vtx)
    metal,weights_ = fittings(objects,vertex_object,parts)
    attach(metal,weights_)


def fittings(objects,vertex_object,parts):
    """Round buttons and compass roses on the actual curved cloth surface."""
    vertices,faces,colors,skin=[],[],[],[]
    brass=(1.,.52,.128,1.)
    dark=(.42,.146,.032,1.)
    glint=(1.,.805,.384,1.)
    for name,kind in (('Rose.Chest','cape'),('Rose.Mantle','cape'),
                      ('Waist.Square','belt'),('Waist.Pin','belt')):
        obj=objects[name]
        pts=[tailor(obj.matrix_world@v.co,kind) for v in obj.data.vertices]
        center=sum(pts,Vector())/len(pts)
        off=len(vertices)
        nudge=Vector((0,.003 if name=='Rose.Mantle' else -.002,0))
        for i,p in enumerate(pts):
            coord=p+nudge
            vertices.append(coord)
            skin.append(weights(coord,kind))
            if i==16 and 'Rose' in name:
                colors.append(glint)
            elif name=='Waist.Pin':
                colors.append(glint)
            else:
                colors.append(brass if p.z>=center.z else (.78,.29,.067,1.))
        faces.extend([off+i for i in f.vertices] for f in obj.data.polygons)

    def surface(kind,group):
        ob,names=parts[group]
        vs=[tailor(v.co,k) for v,k in zip(ob.data.vertices,names)]
        ps=[row.vertices[:] for row in ob.data.polygons if names[row.vertices[0]]==kind]
        return BVHTree.FromPolygons(vs,ps)

    def button(surface,kind,x,z,radius):
        p,n,_,_=surface.ray_cast(Vector((x,-.45,z)),Vector((0,1,0)))
        if p is None:
            return
        if n.y>0:
            n.negate()
        u=Vector((0,0,1)).cross(n).normalized()
        v=n.cross(u).normalized()
        count=12
        off=len(vertices)
        for j,(h,r,c) in enumerate(((-.14,.89,dark),(.12,1.,dark),(.25,.91,brass),
                                   (.24,.715,glint),(.31,.60,brass),(.42,.04,glint))):
            for k in range(count):
                a=k*2*pi/count
                point=p+radius*(n*h+r*(u*cos(a)+v*sin(a)))
                vertices.append(point)
                colors.append(c)
                skin.append(weights(point,kind))
                left=off+j*count+k
                right=off+j*count+(k+1)%count
                if j:
                    faces.append((left-count,right-count,right,left))
    coat=surface('jacket','coat')
    cape=surface('cape','cape')
    def fit_button(surface,kind,point):
        x,row,r=point
        # Project the original brass circles through the same deformation
        # as the fabric. A fixed world offset moves when the sleeve is fitted.
        p=tailor(Vector((x-501,0,1419-row))*(2/1393),kind)
        button(surface,kind,p.x,p.z,.00113*r)
    for circle in [(473,500,9),(473,609,9),(526,609,9),(391,636,9),(601,636,9)]:
        fit_button(coat,'jacket',circle)
    for circle in [(385,418,8),(368,455,10),(612,422,8),(629,459,10)]:
        fit_button(cape,'cape',circle)
    metal=vertex_object('MarinerBrass',vertices,faces,colors,.38,.28)
    return metal,skin
