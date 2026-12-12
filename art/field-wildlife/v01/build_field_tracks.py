"""Editable, vertex-painted loam impressions and food evidence for the four fields.

Local +Z is the existing animal's direction of travel towards its bait. The
five pairs share the original metre positions. Rim and hollow are actual faces.
"""
from pathlib import Path
import bpy, math, random, sys
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

here=Path(__file__).resolve().parent
root=here.parents[2]
sys.dont_write_bytecode=True
sys.path.insert(0,str(here))
from build_wildlife import Part, Rig, native, mix, rgb

tau=math.tau
def smooth_loop(ring):
    return [(x*(1-f)+u*f,z*(1-f)+v*f) for (x,z),(u,v) in zip(ring,ring[1:]+ring[:1]) for f in (.20,.80)]

def imprint(id,side):
    def oval(cx,cz,rx,rz,flare=0,slant=0):
        points=[]
        for i in range(22):
            a=tau*i/22;t=math.sin(a)
            points.append((cx+slant*t+rx*math.cos(a)*(1+flare*t),cz+rz*t))
        return points
    if id=='rabbit':
        # Broad, slightly scalloped toes at the front; one joined print with a
        # narrow heel at the back matches the notebook's paired rabbit track.
        paw=oval(0,0,.168,.248,.33,side*.010)
        return [[(x,z+.016*math.cos(46*x)*max(0,z/.25)**1.8) for x,z in paw]]
    if id=='chicken':
        # A single small heel opening into three separate forward-pointing toes.
        toe=[(-.034,-.081),(.033,-.081),(.045,-.021),(.144,.140),(.171,.219),(.142,.205),
             (.032,.060),(.026,.217),(.004,.282),(-.017,.220),(-.021,.062),
             (-.136,.204),(-.162,.219),(-.140,.134),(-.046,-.019)]
        return [smooth_loop(toe)]
    if id=='deer':
        return [oval(s*.079,0,.059,.169,-.34,-s*.022) for s in [-1,1]]
    lobes=[oval(s*.085,0,.073,.169,-.16,-s*.017) for s in [-1,1]]
    return lobes+[oval(s*.154,-.279,.043,.055,-.16,s*.013) for s in [-1,1]]

def inside(x,z,loop):
    yes=False
    for (px,pz),(qx,qz) in zip(loop,loop[1:]+loop[:1]):
        if (pz>z)!=(qz>z) and x<(qx-px)*(z-pz)/(qz-pz)+px:yes=not yes
    return yes

def variation(x,z):
    return .5+.19*math.sin(11*x+4.5*z)+.15*math.sin(8.1*z-4*x)+.11*math.sin(22*x-13*z)

def earth(p,id,rng):
    # Irregular verge with a gently tapered exit leading towards the trap.
    edge=[]
    for i in range(104):
        a=i*tau/104;s=math.sin(a);c=math.cos(a)
        z=-1.10+2.59*math.copysign(abs(s)**.87,s)
        x=.735*math.copysign(abs(c)**.40,c)
        if z>-.24:x*=1-.62*(z+.24)/1.75
        scale=1+.047*math.sin(a*11+1.7)+.035*math.sin(a*23)+.024*math.cos(a*33)
        edge.append((x*scale+.046*math.sin(z*3.5),z))
    loops=[[ (vx+side*.30,vz-3.0+i*.62) for vx,vz in outline]
           for i in range(5) for side in [-1,1] for outline in imprint(id,side)]
    outer=[tuple(v) for v in edge];v2=list(outer);cons=[]
    def loop_edges(start,size):cons.extend((start+i,start+(i+1)%size) for i in range(size))
    loop_edges(0,len(outer))
    for ring in loops:
        i=len(v2);v2.extend(ring);loop_edges(i,len(ring))
    for j in range(390):
        x=rng.uniform(-.74,.74);z=rng.uniform(-3.69,1.48)
        if inside(x,z,outer) and all(not inside(x,z,l) for l in loops):v2.append((x,z))
    points,_,faces,source,_,_=delaunay_2d_cdt([Vector(v) for v in v2],cons,[],0,1e-7)
    xyz=[];colors=[];poly=[]
    for i,vec in enumerate(points):
        x,z=vec
        border=any(j<len(outer) for j in source[i]);v=variation(x,z)
        y=.034+.011*v if not border else .001
        c=mix('756744','988160',v)
        if border:c=mix('68764a','84794f',v)
        xyz.append((x,y,z));colors.append(c)
    for f in faces:
        x=sum(points[j].x for j in f)/len(f);z=sum(points[j].y for j in f)/len(f)
        if inside(x,z,outer) and all(not inside(x,z,l) for l in loops):poly.append(tuple(reversed(f)))
    p.surface(xyz,poly,colors)
    for ring in loops:
        cx=sum(x for x,z in ring)/len(ring);cz=sum(z for x,z in ring)/len(ring)
        # Slender bird toes keep a connected, concave shape on the floor.
        rows=[];cols=[]
        for sc,y in [(1,None),(.95,.048),(.845,.029),(.77,.0105)]:
            row=[];col=[]
            for x,z in ring:
                xx=cx+(x-cx)*sc;zz=cz+(z-cz)*sc;v=variation(x,z)
                row.append((xx,.034+.011*v if y is None else y+.002*v,zz))
                if y is None:c=mix('756744','988160',v)
                elif sc==.95:c=mix('826e4e','a18b65',v)
                elif sc==.845:c=mix('544531','63533c',v)
                else:c=mix('463b2e','544835',v)
                col.append(c)
            rows.append(row);cols.append(col)
        n=len(ring);verts=[v for a in rows for v in a];col=[v for a in cols for v in a]
        walls=[(j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n) for j in range(3) for i in range(n)]
        floor=[Vector((x,z)) for x,y,z in rows[-1]]
        floor_points,_,floor_faces,sources,_,_=delaunay_2d_cdt(floor,[(i,(i+1)%n) for i in range(n)],[],0,1e-7)
        for f in floor_faces:
            x=sum(floor_points[i].x for i in f)/len(f);z=sum(floor_points[i].y for i in f)/len(f)
            if not inside(x,z,[(q.x,q.y) for q in floor]):continue
            idx=[sources[j][0] for j in f]
            walls.append(tuple(3*n+i for i in reversed(idx)))
        p.surface(verts,walls,col)
    # Granules are kept out of the impressions. Their scale differentiates
    # the patch edge from an elevated board without adding an artificial frame.
    for i in range(36):
        x=rng.uniform(-.71,.71);z=rng.uniform(-3.52,1.23)
        if not inside(x,z,outer) or any(inside(x,z,l) for l in loops):continue
        s=rng.uniform(.012,.032)
        p.oval((x,.044,z),(s,s*.44,s*.72),mix('84785b','aa9a77',rng.random()),n=6,stacks=3)
    for i in range(37):
        # Fallen linear grass blades at the verge; none crosses a print.
        start=edge[(i*37)%len(edge)]
        side=1 if start[0]>0 else -1;w=rng.uniform(.052,.115)
        p.leaf((start[0]-side*.020,.012,start[1]),(start[0]+side*w,.008,start[1]+rng.uniform(.055,.13)),
               .011,.0025,(0,0,1),mix('737747','92905c',rng.random()),'929360',bend=(0,.006,0))

def stone(p):
    cx,cz=1.45,-2.50;n=21;v=[];faces=[];cols=[]
    phases=[(1+.09*math.cos(3*i*tau/n)+.09*math.sin(7*i*tau/n)) for i in range(n)]
    for radius,y in [(1,.014),(.95,.072),(.83,.094)]:
        for i,s in enumerate(phases):
            a=-tau*i/n;x=cx+.407*s*radius*math.cos(a);z=cz+.376*s*radius*math.sin(a)
            v.append((x,y+.007*math.cos(3*a),z))
            cols.append(mix('929387','c1b69c',variation(x*2,z*2)))
    for j in range(2):
        for i in range(n):
            u=(i+1)%n;faces.append((j*n+u,(j+1)*n+u,(j+1)*n+i,j*n+i))
    faces.append(tuple(2*n+i for i in range(n)))
    p.surface(v,faces,cols)
    return cx,cz

def apple(p,cx,cz):
    points=[];cols=[];n=24;h=14
    bite=Vector((.71,.23,-.66)).normalized()
    for j in range(h+1):
        lat=-math.pi/2+j*math.pi/h;yy=math.sin(lat);w=max(.008,math.cos(lat))
        for i in range(n):
            a=tau*i/n;radial=Vector((w*math.cos(a),yy,-w*math.sin(a)))
            dot=radial.dot(bite);cut=max(0,min(1,(dot-.67)/.29))
            radius=.153*(1+.048*math.cos(a*5)*w)*(1-.49*cut)
            x,y,z=radial*radius;points.append((cx+x,.217+y*.93,cz+z))
            colo=mix('a13f32','c36045',(.5+.5*math.sin(2*a))*w)
            if dot>.67:colo=mix('e1c398','edd9ad',cut)
            cols.append(colo)
    faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(h) for i in range(n)]
    p.surface(points,faces,cols)
    p.stem([(cx,.335,cz),(cx+.009,.376,cz+.009),(cx+.029,.398,cz+.010)],[.012,.010,.006],'675137','705439',n=7)
    p.leaf((cx+.007,.361,cz),(cx-.076,.375,cz+.045),.023,.004,(0,0,1),'78894d','576840')

def salt(p,x,z):
    for dx,dz,h,r in [(-.043,.014,.155,.083),(.073,.037,.115,.054),(-.011,-.078,.096,.052)]:
        pts=[];cols=[]
        for j,(s,y) in enumerate([(1,.089),(1.06,.095+h*.78),(.73,.095+h)]):
            for k,(xx,zz) in enumerate([(-1,-.8),(.71,-1.04),(1,.60),(-.65,1.0)]):
                pts.append((x+dx+s*xx*r+j*.006,y+(k%2)*.014,z+dz+s*zz*r))
                cols.append(mix('a1b9bc','efecda',(j*.29+k*.13)%1))
        faces=[(a*4+i,(a+1)*4+i,(a+1)*4+(i+1)%4,a*4+(i+1)%4) for a in range(2) for i in range(4)]
        p.surface(pts,faces+[(11,10,9,8)],cols)

def mushroom(p,x,z):
    first=len(p.points)
    p.stem([(x,.095,z),(x-.008,.153,z),(x+.010,.201,z)],[.050,.041,.044],'bba98b','d8c5a1',n=13)
    # The exposed wedge makes the pale radial gills visible below the cap.
    a0,a1=.42,5.81;n=23;verts=[];colors=[]
    for r,y,col in [(.019,.193,'a39778'),(.143,.185,'d0b791'),(.157,.204,'9f6546'),(.130,.239,'a26a45'),(.075,.257,'b78054'),(.004,.261,'aa764f')]:
        for j in range(n+1):
            a=a0+(a1-a0)*j/n;s=1+.033*math.sin(6*a)+.015*math.cos(9*a)
            verts.append((x+r*s*math.cos(a),y+.005*math.sin(a*3),z-r*s*math.sin(a)))
            colors.append(mix(col,'eee1ba',.24 if r==.143 and j%2 else 0))
    stride=n+1;faces=[(i*stride+j,i*stride+j+1,(i+1)*stride+j+1,(i+1)*stride+j) for i in range(5) for j in range(n)]
    faces+=[tuple(i*stride for i in reversed(range(6))),tuple(i*stride+n for i in range(6))]
    p.surface(verts,faces,colors)
    # The eaten mushroom has toppled. Its pale stalk and cap are distinct
    # from the reddish fruit even from the original overhead puzzle camera.
    tilt=math.radians(49);pivot=Vector((x,.105,z))
    for i in range(first,len(p.points)):
        xx,yy,zz=p.points[i]-pivot
        p.points[i]=pivot+Vector((xx,yy*math.cos(tilt)-zz*math.sin(tilt),yy*math.sin(tilt)+zz*math.cos(tilt)))
    floor=min(v.y for v in p.points[first:])
    for i in range(first,len(p.points)):p.points[i].y+=.098-floor

def herb(p,x,z):
    for j,(dx,dz) in enumerate([(.15,.06),(.11,-.11),(-.12,-.105),(-.16,.08)]):
        start=(x,.099,z);end=(x+dx,.136+j%2*.025,z+dz)
        p.leaf(start,end,.039,.008,(-dz,0,dx),'608348','8b9c5d',bend=(0,.032,0))
        p.stem([start,((x+end[0])*.5,.146,(z+end[2])*.5),end],[.005,.005,.001],'86965d','a7ad71',n=5)
    for j in range(5):
        a=j*tau/5
        p.oval((x+.051*math.cos(a),.118,z+.036*math.sin(a)),(.022,.012,.012),'b4a06c',n=7,stacks=4)

def field_scene(id):
    p=Part(Rig(id),'clues')
    rng=random.Random(702);earth(p,id,rng);p.soil_point_count=len(p.points);x,z=stone(p)
    make,crumb,tint={
        'rabbit':(apple,'b35b40','c7ab89'),'deer':(salt,'d0dad4','997653'),
        'chicken':(herb,'7c8957','8e8b6b'),'boar':(mushroom,'a97853','6c6253'),
    }[id]
    make(p,x,z)
    p.rigid_end=len(p.points)
    for k in range(3):
        x2=1.45+(.3 if k%2 else -.3);z2=-2.5+(k-1)*.32
        p.oval((x2,.040,z2),(.045,.033,.056),crumb,n=7,stacks=4)
    for k in range(4):
        xx=-1.3-k%2*.2;zz=-2-k*.18
        if id=='chicken':
            p.leaf((xx,.019,zz-.091),(xx+.068,.023,zz+.101),.026,.004,(1,0,0),tint,'535d55')
        else:
            for j in range(3):
                p.stem([(xx+j*.008,.019,zz-.101),(xx+.024+j*.009,.029,zz-.022),(xx+.068+j*.005,.017,zz+.097)],
                       [.004,.005,.001],tint,'a5997c',n=4)
    return p

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat=bpy.data.materials.new('Loam and specimen pigments');mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.95
    color=mat.node_tree.nodes.new('ShaderNodeVertexColor');color.layer_name='Pigment'
    grain=mat.node_tree.nodes.new('ShaderNodeTexImage');grain.image=bpy.data.images.load(str(here/'field-loam-grain.jpg'));grain.image.pack()
    combine=mat.node_tree.nodes.new('ShaderNodeMixRGB');combine.blend_type='MULTIPLY';combine.inputs[0].default_value=1
    mat.node_tree.links.new(grain.outputs['Color'],combine.inputs[1]);mat.node_tree.links.new(color.outputs['Color'],combine.inputs[2])
    mat.node_tree.links.new(combine.outputs['Color'],shader.inputs['Base Color'])
    obs=[]
    for i,id in enumerate(['rabbit','deer','chicken','boar']):
        part=field_scene(id);name='trail_'+id
        data=bpy.data.meshes.new(name);data.from_pydata([native(p) for p in part.points],[],part.faces);data.update();data.materials.append(mat)
        for face in data.polygons:face.use_smooth=True
        data.set_sharp_from_angle(angle=math.radians(63))
        uv=data.uv_layers.new(name='Loam grain in metres')
        for loop in data.loops:
            i=loop.vertex_index;x,y,z=part.points[i]
            uv.data[loop.index].uv=(x/1.45,z/1.45) if i<part.soil_point_count else (.008,.991)
        pigment=data.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
        for q,c in zip(pigment.data,part.colours):q.color_srgb=(*c,1)
        rigid=data.attributes.new(name='_SAMPLE_STONE',type='FLOAT',domain='POINT')
        for vi in range(part.soil_point_count,part.rigid_end):rigid.data[vi].value=1
        obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);obj.location.x=len(obs)*3.7;obs.append(obj)
        obj['pairedStations']=5;obj['stationSpacing']=.62;obj['feetSpacing']=.60;obj['forwardAxis']='+Z'
        obj['sampleOrigin']=[1.45,-2.50]
        obj['foodEvidence']={'rabbit':'fruit','deer':'salt','chicken':'herb','boar':'mushroom'}[id]
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(here/'field-tracks-v01.blend'),compress=True)
    for obj in obs:obj.location.x=0
    glb=root/'assets/models/adventure/field-tracks-v01.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_yup=True,export_animations=False,
                              export_lights=False,export_cameras=False,export_vertex_color='NAME',
                              export_vertex_color_name='Pigment',export_all_vertex_colors=False,export_extras=True,export_attributes=True)
    print('FIELD TRACKS',[(o.name,len(o.data.vertices),len(o.data.polygons)) for o in obs],glb.stat().st_size)

if __name__=='__main__':build()
