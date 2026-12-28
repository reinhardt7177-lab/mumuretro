"""Seat the flying cap and set the resting curve of the breeze rig.

The fitting sheets stay in the illustrator's upright pose. In the field the
pilot wears the cap low, against the wind. Work in fitting coordinates here,
before converting to the original player's neck socket and animation scale.
"""
import math
import bpy
import numpy as np
from mathutils import Matrix, Vector


def _ramp(a, b, x):
    t = min(1., max(0., (x - a)/(b - a)))
    return t*t*(3-2*t)


def sweep_locks(plates, unit):
    """Conform the original hair to the worn cap before binding the wind key."""
    locks=plates['hair']
    verts=locks.data.vertices
    co=np.empty(len(verts)*3,np.float32)
    verts.foreach_get('co',co)
    p=co.reshape(-1,3).astype(float)/unit
    x,y,z=p.T.copy()
    row=1419-z
    # The long side lock lies back along the ear with the root held fixed.
    # Comb the original points so the UV chart and scalp stay intact.
    s=np.clip((row-182.)/60.,0.,1.)
    curl=(_smooth(178.,218.,row)*_smooth(78.,93.,x)
          *_smooth(16.,7.,np.abs(y+5.))*(.42+.58*s))
    p+=np.column_stack((-21*curl,44*curl,27*curl*s))

    # Relax the temple into the fringe as the lower band seats.
    temple=(_smooth(22.,6.,np.abs(x-70.))*_smooth(27.,9.,np.abs(row-154.))
            *_smooth(43.,25.,np.abs(y+32.)))
    part=_smooth(-23.,-43.,y)
    p[:,0]+=(9.5*part-1.65)*temple
    p[:,1]+=(11.*part-7.)*temple

    # Turn the free tip below the left edge of the peak along its curl.
    # A rotation about its root preserves the length of the tip.
    under=(_smooth(18.,7.,np.abs(x+89.))*_smooth(20.,9.,np.abs(y+64.))
           *_smooth(139.,127.,row))
    a=-math.radians(98.)*under
    p[:,0]+=(np.cos(a)-1.)*(x+89.)+np.sin(a)*(z-1277.5)
    p[:,1]+=2.*under
    p[:,2]+=(np.cos(a)-1.)*(z-1277.5)-np.sin(a)*(x+89.)

    # The deep temple roots relax towards the inner edge of the lining.
    loose=(_smooth(36.,65.,np.abs(x))*_smooth(112.,84.,np.abs(x))
           *_smooth(75.,25.,np.abs(y-20.))*_smooth(209.,147.,row)
           *_smooth(101.,129.,row))
    # Keep the near fringe together in front of the left ear. Expanding
    # those roots radially would separate two locks against the dark lining.
    loose*=np.where(x>0.,_smooth(1.,25.,y)*.31,1.)
    p[:,0]+=.188*x*loose
    p[:,2]+=5.*loose

    # Solve the band contact from the fitted lower ring. Leave clearance
    # for the sway peak. Outer locks bend down, roots press inward.
    ring=np.array([v.co[:] for v in plates['cap'].data.vertices[:80]])/unit
    direction=np.arctan2(p[:,0],10.-p[:,1])
    around=np.arctan2(ring[:,0],10.-ring[:,1])
    radius=np.hypot(p[:,0],p[:,1]-10.)
    limit=np.interp(direction,around,np.hypot(ring[:,0],ring[:,1]-10.),period=math.tau)
    vertical=p[:,2]-np.interp(direction,around,ring[:,2],period=math.tau)
    diff=radius-limit
    out=_smooth(-9.,9.,diff)
    dip=out*_smooth(21.,8.,vertical)*np.logaddexp(0.,(vertical+4.4)*.28)/.28
    p[:,2]-=dip
    inset=(_smooth(-16.,0.,vertical)*_smooth(17.,3.,diff)
           *np.logaddexp(0.,(diff+5.)*.3)/.3)
    p[:,0]-=inset*np.sin(direction)
    p[:,1]+=inset*np.cos(direction)
    verts.foreach_set('co',(p*unit).astype('f').ravel())
    locks.data.update()


def _button(fitted,cap,unit):
    # The roll was blocked on a slope. Seat the stud against the fitted
    # pole normal; the vertical of the leather strap leans the other way.
    loop=[v.co for v in cap.data.vertices[-128:]]
    centre=sum(loop,Vector())/len(loop)
    normal=(loop[32]-loop[96]).cross(loop[64]-loop[0]).normalized()
    if normal.z < 0:normal.negate()
    stud=fitted['Cap.Button'].data.vertices
    start=sum([v.co for v in stud[:28]],Vector())/28
    axis=(sum([v.co for v in stud[-28:]],Vector())/28-start).normalized()
    move=(Matrix.Translation(centre-normal*(2.75*unit))
          @ axis.rotation_difference(normal).to_matrix().to_4x4()
          @ Matrix.Translation(-start))
    for k in ['Cap.Button','Cap.ButtonBraid']:
        fitted[k].data.transform(move)


def _eyepieces(fitted,peak,unit):
    # Form the leather backs to the upper peak. The brass stays circular
    # and only the padding compresses against the cloth under the frame.
    from mathutils.bvhtree import BVHTree
    surface=BVHTree.FromPolygons([v.co for v in peak.data.vertices],
                                 [p.vertices[:] for p in peak.data.polygons])
    for name,ob in fitted.items():
        if not name.startswith('Optic.'):continue
        for v in ob.data.vertices:
            v.co.z+=4.7*unit
            if not name.startswith('Optic.Leather'):continue
            p=v.co
            hit=surface.ray_cast(Vector((p.x,p.y,2.15)),Vector((0.,0.,-1.)))[0]
            if hit and p.z<hit.z:
                p.z=hit.z-min(.85*unit,.123*(hit.z-p.z))


def optic_profile(name,ob):
    """Resample complete turning rings so a brass highlight cannot zigzag."""
    if not name.startswith('Optic.'):
        return False
    part=name.split('.')[1]
    sides={'Leather':24,'Socket':24,'Case':36,'CaseLight':36,
           'Rim':36,'Lip':36,'Gasket':24,'Sky':40}.get(part)
    if not sides:
        return False
    import bmesh
    src=ob.data
    count=len(src.vertices)//48
    samples=np.array([v.co[:] for v in src.vertices]).reshape(count,48,3)
    phase=np.arange(sides)*48./sides
    first=phase.astype(int)
    k=(phase-first)[None,:,None]
    points=(1-k)*samples[:,first]+k*samples[:,(first+1)%48]
    loop=part in ('CaseLight','Gasket','Lip','Rim')
    faces=[]
    for j in range(count if loop else count-1):
        a,b=j*sides,((j+1)%count)*sides
        for i in range(sides):
            z=(i+1)%sides
            faces.append((a+i,a+z,b+z,b+i))
    if not loop:
        faces.extend([tuple(reversed(range(sides))),tuple(range(b,b+sides))])
    src.clear_geometry()
    src.from_pydata(points.reshape(-1,3).tolist(),[],faces)
    bm=bmesh.new()
    bm.from_mesh(src)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(src)
    bm.free()
    src.update()
    return True


def seat(plates, fitted, extras, unit):
    # Keep lenses, leather and trim on a common transformation. In particular
    # a lens must turn about the hat's centre, not around its own origin.
    _button(fitted,plates['cap'],unit)
    _eyepieces(fitted,plates['visor'],unit)
    centre = Vector((-2, 8, 1293))*unit
    rotate = Matrix.Rotation(math.radians(0.53), 4, 'X') @ Matrix.Rotation(math.radians(-.47), 4, 'Y')
    move = (Matrix.Translation(centre + Vector((1.4, 0., -10.))*unit) @ rotate
            @ Matrix.Translation(-centre))
    for ob in [plates['cap'], plates['visor'], *(fitted[n] for n in extras)]:
        # The inside pad can move under the brim. Fold its lower edge in
        # against the temple so it cannot puncture a lock during wind gusts.
        if ob == fitted['Cap.Sweatband']:
            for v in ob.data.vertices:
                p = ob.matrix_world @ v.co
                angle = _ramp(26., 62., abs(p.x / unit))
                p.z += unit * (6. + 8.*angle)
                p.y -= unit * (1. + 2.*angle)
                v.co = ob.matrix_world.inverted() @ p
        ob.data.transform(ob.matrix_world.inverted() @ move @ ob.matrix_world)
        ob.data.update()


def _smooth(a, b, x):
    t=np.clip((x-a)/(b-a),0.,1.)
    return t*t*(3.-2.*t)


def _falloff(x, width):
    return np.exp(-(x/width)**2)


def _dye(obj, name, blue, embroidery):
    """One joined sRGB map. Anisotropy survives without a texture lookup in the shader."""
    width, height=blue.shape[1], blue.shape[0]
    y,x=np.mgrid[:height,:width]
    # Twill with a small, fixed variation in the dye bath. Low contrast so
    # that it fades to plain wool a few metres away instead of sparkling.
    warp=np.cos((x-.48*y)*2.5)+.56*np.cos((x+.83*y)*1.98)
    nap=1+.078*warp+.048*np.random.default_rng(641).normal(size=blue.shape)
    nap+=.021*np.sin(.167*x+.23*y)*np.cos(.067*x-.047*y)
    wool=(blue*nap)[...,None]*np.array([46.,54.,74.])
    thread=(.965+.035*warp)[...,None]*np.array([229.,172.,107.])
    rgba=np.ones((height,width,4),dtype=np.float32)
    rgba[:,:,:3]=np.clip((wool+(thread-wool)*embroidery[...,None])/255.,0.,1.)
    tex=bpy.data.images.new(name,width,height,alpha=False)
    tex.pixels.foreach_set(rgba.ravel())
    tex.file_format='PNG'
    tex.update()
    tex.pack()
    sample=next(n for n in obj.active_material.node_tree.nodes if n.type=='TEX_IMAGE')
    sample.image=tex
    obj.active_material.node_tree.nodes.active=sample


def _arc(line):
    lengths=np.linalg.norm(np.diff(line,axis=0),axis=1)
    s=np.r_[0.,np.cumsum(lengths)]
    return s/s[-1]


def _bill(obj):
    # Thirteen sections run from the front edge around the peak's cross
    # section. Keep a regular stitch interval even round the sweeping corners.
    data=obj.data
    assert len(data.vertices)==81*13
    points=np.array([v.co[:] for v in data.vertices]).reshape(81,13,3)
    u=.02+.96*_arc(points[:,0])
    v=np.array([.07,.095,.137,.201,.305,.404,.478,.534,.655,.762,.851,.91,.95])
    uvs=data.uv_layers.active.data
    for poly in data.polygons:
        for j in poly.loop_indices:
            i,k=divmod(data.loops[j].vertex_index,13)
            vertical=v[k]
            if 12 in {p%13 for p in poly.vertices} and k==0:
                vertical=.976
            uvs[j].uv=(u[i],vertical)
    y,x=np.mgrid[:192,:768]
    s,t=(x+.5)/768,(y+.5)/192
    blue=(.95+.19*_falloff(t-.21,.12)-.34*_smooth(.32,.51,t)
          +.12*_smooth(.73,.96,t)-.22*_falloff(t-.07,.015)
          -.16*_falloff(t-.112,.012)+.14*_falloff(t-.14,.023))
    stitch=_smooth(.05,.19,np.abs((s*69)%1-.5))
    gold=.91*stitch*_falloff(t-.114,.0066)
    _dye(obj,'Navy · bound peak',blue,gold)


def _panels(obj):
    data=obj.data
    assert len(data.vertices)==720+19*128
    band=np.array([.024,.035,.049,.064,.115,.16,.18,.19,.205])
    points=np.array([v.co[:] for v in list(data.vertices)[720:]]).reshape(19,128,3)
    arc=_arc(points[:,64])
    atlas=data.uv_layers.active.data
    for poly in data.polygons:
        waist=poly.vertices[0]<720
        n,offset=(80,0) if waist else (128,720)
        verts=[divmod(k-offset,n) for k in poly.vertices]
        wrap=any(i==0 for j,i in verts) and any(i==n-1 for j,i in verts)
        edge=waist and any(j==8 for j,i in verts)
        for link,(j,i) in zip(poly.loop_indices,verts):
            u=1. if wrap and i==0 else i/n
            v=(.21 if edge and not j else band[j]) if waist else .245+.72*arc[j]
            atlas[link].uv=(u,v)
    y,x=np.mgrid[:512,:1024]
    a,v=(x+.5)/1024,(y+.5)/512
    length=np.clip((v-.245)/.72,0,1)
    # Eight gores encircle the cap. The stitches run parallel to a shallow
    # fold down the centre of each pair and disappear under the top button.
    rad=np.interp(length,arc,np.array([
        96.,105.,112.,117.,121.,123.,123.5,122.,119.,114.,108.,98.,84.,71.,58.,44.,28.,12.,5.]))
    shift=(((a*8+.5)%1)-.5)*math.tau*rad/8
    folds=np.abs(shift)
    crown=(.88+.24*_smooth(.04,.3,length)+.05*np.sin(5*length-1)
           -.13*np.cos(8*a*math.tau)*_smooth(.0,.4,length))
    crown*=1-.42*_falloff(shift,1.24)-.11*_falloff(shift,3.9)+.155*_falloff(folds-4.1,1.03)
    # The raised band turns into the lower edge of the cap. Darken where
    # the peak and the eyepieces meet the cloth.
    hot=_smooth(.88,.997,np.cos((a-.01)*math.tau))
    crown*=1-.52*hot*(1-_smooth(.35,.73,length))
    bottom=(.86-.34*_smooth(.06,.17,v)+.125*_falloff(v-.073,.009)
            -.26*_falloff(v-.052,.006))
    blue=np.where(v>.223,crown,bottom)
    strand=.92*_falloff(folds-2.64,.83)*_smooth(.04,.167,np.abs((length*30)%1-.5))
    thread=strand*_smooth(.07,.15,length)*(1-_smooth(.929,.985,length))
    _dye(obj,'Navy · eight panels',blue,thread)


def tailor(plates):
    _bill(plates['visor'])
    _panels(plates['cap'])
