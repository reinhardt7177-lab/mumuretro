"""Reproject the expressive part of the fitted skin in Blender.

The illustration fitter unwrapped a very dense, static head. Collapsing
triangles at UV splits displaced the smile and retained a second, stationary
eyelash. Work on the game staging mesh only. Its single texture contains
the original side charts plus a continuous frontal patch sampled before
decimation. The free edge of each mobile eyelid carries the dark lash.
"""
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree


def ramp(a,b,x):
    u=np.clip((x-a)/(b-a),0.,1.)
    return u*u*(3.-2.*u)


def trace(skin, xs, zs):
    """Project through the dense cheek and interpolate the source UV per hit."""
    data=skin.data
    data.calc_loop_triangles()
    points=np.empty((len(data.vertices),3),np.float32)
    faces=np.empty((len(data.loop_triangles),3),np.int32)
    loops=np.empty_like(faces)
    data.vertices.foreach_get('co',points.ravel())
    data.loop_triangles.foreach_get('vertices',faces.ravel())
    data.loop_triangles.foreach_get('loops',loops.ravel())
    uv=np.empty((len(data.loops),2),np.float32)
    data.uv_layers.active.data.foreach_get('uv',uv.ravel())
    region=((np.abs(points[:,0])<.122)&(points[:,2]>zs[0]-.01)&
            (points[:,2]<zs[-1]+.01)&(points[:,1]<-.035))
    mask=region[faces].all(axis=1)
    tris=faces[mask]
    tree=BVHTree.FromPolygons(points.tolist(),tris.tolist(),all_triangles=True)
    # Work in the source's X,Z plane. Interpolate only within one triangle
    # so that neighboring islands need not share coordinates.
    p=points[tris][:,:,[0,2]]
    a=p[:,0]
    b=p[:,1]-a
    c=p[:,2]-a
    det=b[:,0]*c[:,1]-b[:,1]*c[:,0]
    uvw=uv[loops[mask]]
    project=np.zeros((len(zs),len(xs),2),np.float32)
    ray=tree.ray_cast
    def hits(start):
        for z in zs[start:start+64].tolist():
            for x in x_values:
                index=ray((x,-.35,z),(0.,1.,0.),.34)[2]
                yield -1 if index is None else index
    x_values=xs.tolist()
    for start in range(0,len(zs),64):
        index=np.fromiter(hits(start),dtype=np.int32).reshape((-1,len(xs)))
        rows,cols=np.nonzero((index>=0)&(np.abs(det[index])>1e-13))
        f=index[rows,cols]
        rows+=start
        dx=xs[cols]-a[f,0]
        dy=zs[rows]-a[f,1]
        u=((dx*c[f,1]-dy*c[f,0])/det[f])[:,None]
        v=((dy*b[f,0]-dx*b[f,1])/det[f])[:,None]
        project[rows,cols]=uvw[f,0]*(1-u-v)+uvw[f,1]*u+uvw[f,2]*v
    return project


def read_surface(img,uv):
    # Bilinear filtering in source texture coordinates. The high-resolution
    # sampler already has dilation around the edges of each UV island.
    w,h=img.size
    src=np.empty((h,w,4),np.float32)
    img.pixels.foreach_get(src.ravel())
    tile=np.empty((*uv.shape[:2],4),np.float32)
    for j in range(0,len(uv),128):
        row=uv[j:j+128]
        xy=np.clip(row*[w,h]-.5,0,[w-1.01,h-1.01])
        ij=xy.astype(np.int32)
        u,v=(xy-ij).transpose(2,0,1)
        x,y=ij.transpose(2,0,1)
        lo=src[y,x]+(src[y,x+1]-src[y,x])*u[...,None]
        hi=src[y+1,x]+(src[y+1,x+1]-src[y+1,x])*u[...,None]
        tile[j:j+128]=lo+(hi-lo)*v[...,None]
    return tile


def lash_beds(tile,xs,zs,grids):
    # Sample skin beside the actual 61-point upper rim. Leave brows and
    # lower lids in the original atlas colours. Project a faint
    # warm fold, and let the moving geometry supply the single dark edge.
    for eye in grids.values():
        x,z=eye[0,:,0],eye[0,:,2]
        columns=np.nonzero((xs>x[0]-.002)&(xs<x[-1]+.002))[0]
        xx=xs[columns]
        edge=np.interp(xx,x,z)
        height=zs[:,None]-edge[None,:]
        around=np.searchsorted(zs,edge)
        step=zs[1]-zs[0]
        sample=around[None,:]+np.rint(np.linspace(.007,.013,23)/step)[:,None].astype(int)
        tissue=tile[sample,columns,:3]
        tint=np.percentile(tissue,76,axis=0)
        padded=np.pad(tint,((13,13),(0,0)),mode='edge')
        smooth=np.mean([padded[i:i+len(columns)] for i in range(27)],axis=0)
        tint=.54*smooth+.46*np.median(tint,axis=0)
        amount=ramp(-.005,-.0005,height)*ramp(.011,.0066,height)
        amount*=ramp(x[0]-.002,x[0]+.0007,xx)*ramp(x[-1]+.002,x[-1]-.0007,xx)
        fold=np.exp(-((height-.0062)/.00105)**2)
        warmth=tint[None,:,:]*(1-(.051+.14*fold[...,None])*[.41,.76,1.])
        area=tile[:,columns,:3]
        tile[:,columns,:3]=area+(warmth-area)*amount[...,None]

        # Extend the surrounding skin through the baked outer lash, including
        # the tapered end beyond the corner. The stylised edge belongs to the
        # moving lid. Sample this side of this face to carry its local shadow.
        outer=0 if x[0]<0 else -1
        sign=-1 if outer==0 else 1
        span=(xs-x[outer])*sign
        halo=np.nonzero((span>-.008)&(span<.014))[0]
        delta=zs[:,None]-z[outer]
        u=span[halo][None,:]
        spread=ramp(-.010,-.004,delta)*ramp(.018,.011,delta)
        mask=spread*ramp(-.008,-.003,u)*ramp(.0135,.009,u)
        strip=tile[:,halo,:3]
        light=np.percentile(strip[(delta[:,0]<.019)&(delta[:,0]>.013)],65,axis=0)
        shade=np.percentile(strip[(delta[:,0]>-.017)&(delta[:,0]<-.009)],64,axis=0)
        fade=ramp(-.010,.012,delta)[...,None]
        template=shade[None,:,:]*(1-fade)+light[None,:,:]*fade
        template=.67*template+.33*tint[outer]
        tile[:,halo,:3]=strip+(template-strip)*mask[...,None]


def lid_pigment(tile,xs,zs,eye):
    # A painted half-tone across the dome. Both edges of the moving mesh
    # use their own border from the newly projected complexion, so shadows
    # under the fringe can be different on the left and right.
    def border(row,sign):
        xx=eye[row,:,0]
        zz=eye[row,:,2]
        i=np.searchsorted(xs,xx)
        j=np.searchsorted(zs,zz[:,None]+sign*np.linspace(.0002,.0019,9))
        edge=np.median(tile[j,i[:,None],:3],axis=1)
        # Reject an occluded texel at the two corners.
        median=np.median(edge,axis=0)
        edge=np.clip(edge,median-[.27,.24,.23],median+[.17,.13,.14])
        pad=np.pad(edge,((2,2),(0,0)),mode='edge')
        return np.mean([pad[k:k+len(xx)] for k in range(5)],axis=0)
    return border(0,1),border(-1,-1)


def project_face(skin,grids,mouth,reduce_mesh):
    node=next(n for n in skin.active_material.node_tree.nodes if n.type=='TEX_IMAGE')
    img=node.image
    size=1024
    width=.228
    x0=mouth.x-width*.5
    z0=mouth.z-.052
    axis=(np.arange(size)+.5)*width/size
    xs=x0+axis
    zs=z0+axis
    result=np.ones((size,size*2,4),np.float32)
    tile=result[:,size:]
    tile[:]=read_surface(img,trace(skin,xs,zs))
    lash_beds(tile,xs,zs,grids)
    img.scale(size-8,size-8)
    old=np.empty((size-8,size-8,4),np.float32)
    img.pixels.foreach_get(old.ravel())
    result[:,:size]=np.pad(old,((4,4),(4,4),(0,0)),mode='edge')
    tex=bpy.data.images.new('Mariner expression surface',size*2,size,alpha=False)
    tex.pixels.foreach_set(result.ravel())
    tex.file_format='PNG'
    tex.update()
    tex.pack()
    node.image=tex
    reduce_mesh(skin,10200)
    data=skin.data
    uv=data.uv_layers.active.data
    painted=0
    for poly in data.polygons:
        patch=[]
        for i in poly.vertices:
            x,y,z=data.vertices[i].co
            if not (abs(x-mouth.x)<.104 and y<-.046 and z0+.009<z<z0+.182):
                break
            patch.append(((1+(x-x0)/width)*.5,(z-z0)/width))
        if len(patch)==len(poly.vertices):
            painted+=1
            for k,st in zip(poly.loop_indices,patch):
                uv[k].uv=st
        else:
            for k in poly.loop_indices:
                u,v=uv[k].uv
                uv[k].uv=((4+u*(size-8))/(2*size),(4+v*(size-8))/size)
    print('Projected expressive surface',painted,'front triangles',flush=True)
    assert painted>120
    borders={side:lid_pigment(tile,xs,zs,g) for side,g in grids.items()}
    print('Lid rim colours',[(key,[np.median(f,axis=0).round(3).tolist() for f in value])
                              for key,value in borders.items()],flush=True)
    return borders
