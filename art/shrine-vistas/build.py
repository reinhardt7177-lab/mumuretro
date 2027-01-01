"""Rebuild the six gatehouses and their valleys with Blender 5.2 in background mode.
Coordinates below are metres in the game (x, up, depth). One mesh per view layer.
"""
import bpy, bmesh, pathlib, random
from math import pi,tau,cos,sin,sqrt
from mathutils import Vector
from functools import lru_cache

ART=pathlib.Path(__file__).resolve().parent
OUT=ART.parents[1]/'assets/models/shrine-vistas'
OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
paint=bpy.data.materials.new('Mineral pigment')
paint.use_nodes=True
v=paint.node_tree.nodes.new('ShaderNodeVertexColor')
v.layer_name='Glaze'
paint.node_tree.links.new(v.outputs['Color'],paint.node_tree.nodes['Principled BSDF'].inputs['Base Color'])

# dark stone, sunlit masonry, tiles, lighter tiles, windows, shale, high rock, leaves, highlights
palettes={
 'balance':'193f46 e8c480 125554 25918a 85ffe0 47676a b3ab7b 507347 b5cb51',
 'shadow':'171633 705985 232654 4557a1 88edff 201e49 70599a 1d3550 57b7c9',
 'sift':'542d2b f1cc91 89332b df632e ffda72 844d40 df905a 897024 ffba28',
 'water':'143459 c1eaf0 145482 329eca 97ffff 255587 a0d4ef 2e777e 9fe9ff',
 'fire':'25162c 925045 5e1826 c33515 ffaf32 271b34 984249 851f1f ff761c',
 'strata':'332340 b79677 40316b 8b569b f4c4ff 653341 cf7553 22475c 65a8a1'}
gold='e5a144'
light='ffe39a'
def reset():
    global verts,faces,colors,finish
    verts=[];faces=[];colors=[];finish=[]
@lru_cache(None)
def linear(c):
    return tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def mix(a,b,k):
    return ''.join('%02x'%round(int(a[i:i+2],16)*(1-k)+int(b[i:i+2],16)*k) for i in (0,2,4))
def part(v,f,c,m=0):
    n=len(verts)
    verts.extend((x,-z,y) for x,y,z in v)
    faces.extend(tuple(n+i for i in face) for face in f)
    colors.extend([linear(c)]*len(v) if isinstance(c,str) else map(linear,c))
    finish.extend([m]*len(v))
def save(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free()
    col=mesh.color_attributes.new(name='Glaze',type='BYTE_COLOR',domain='POINT')
    for item,c in zip(col.data,colors):item.color=(*c,1)
    uv=mesh.uv_layers.new(name='Finish')
    for loop in mesh.loops:uv.data[loop.index].uv=(finish[loop.vertex_index],1)
    obj=bpy.data.objects.new(theme+'_'+name,mesh)
    collection.objects.link(obj);mesh.materials.append(paint)
    reset()
    return obj
def export(name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in collection.objects:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',use_selection=True,
        export_extras=True,export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_cameras=False,export_lights=False)
def join(v,n,c,m=0,caps=True):
    f=[(j+i,j+(i+1)%n,j+n+(i+1)%n,j+n+i) for j in range(0,len(v)-n,n) for i in range(n)]
    if caps:f.extend([tuple(range(n)),tuple(range(len(v)-n,len(v)))])
    part(v,f,c,m)
def shaft(x,z,rings,c,n=8,m=0):
    join([(x+r*cos(tau*(i+.5)/n),y,z+r*sin(tau*(i+.5)/n)) for y,r in rings for i in range(n)],n,c,m)
def slab(x,y,z,w,h,d,c,m=0):
    join([(x+i*w*.5,y+j*h*.5,z+k*d*.5) for j in (-1,1) for i,k in [(-1,-1),(1,-1),(1,1),(-1,1)]],4,c,m)
def rod(a,b,r,c,m=1,n=5,tip=None):
    d=(Vector(b)-Vector(a)).normalized()
    u=d.orthogonal().normalized();v=d.cross(u)
    join([Vector(p)+w*(u*cos(tau*i/n)+v*sin(tau*i/n)) for p,w in [(a,r),(b,r if tip is None else tip)] for i in range(n)],n,c,m)
def jewel(x,y,z,w,h,d,c,m=1):
    part([(x-w,y,z),(x,y-h,z),(x+w,y,z),(x,y+h,z),(x,y,z+d),(x,y,z-d)],
        [(i,(i+1)%4,j) for i in range(4) for j in (4,5)],c,m)
def curve(path,w,d,c,m=1):
    v=[]
    for i,(x,y,z) in enumerate(path):
        a=path[max(0,i-1)];b=path[min(len(path)-1,i+1)]
        dx=b[0]-a[0];dy=b[1]-a[1];r=w/sqrt(dx*dx+dy*dy)
        v.extend((x-j*r*dy,y+j*r*dx,z+d*k) for j,k in [(1,1),(-1,1),(-1,-1),(1,-1)])
    join(v,4,c,m)
def roof(x,y,z,w,h,kind,snow=False):
    # Raised corners and a swept tiled hip. Radius and overhang vary by tier.
    n=8 if kind%2 else 6
    def layer(r,t):
        return [(x+w*r*cos(tau*i/n),y+h*t+(.03 if i%2 else .2)*r*r*w,z+w*r*sin(tau*i/n)) for i in range(n)]
    join(layer(.86,-.2)+layer(1,0)+layer(.53,.3)+layer(.21,1),n,
        [ink]*n+[tile]*n+[tile2]*n+[tile]*n)
    join(layer(1,-.06)+layer(1.025,0),n,gold,1)
    if snow:join(layer(.98,.04)+layer(.57,.33)+layer(.22,1.04),n,'eeffff')
    for i in range(0,n,2):
        a,b,d=layer(1,.03)[i],layer(.53,.34)[i],layer(.19,1.05)[i]
        rod(a,b,.024*w,light);rod(b,d,.022*w,gold)
def crest(x,y,z,r,k):
    shaft(x,z,[(y,r*.18),(y+.22*r,r*.24),(y+.38*r,r*.09),(y+.88*r,.016)],gold,8,1)
    if k in (0,1,5):
        curve([(x+r*.33*cos(tau*i/20),y+r*(.75+.33*sin(tau*i/20)),z) for i in range(21)],.045*r,.046*r,light)
        jewel(x,y+.75*r,z,.13*r,.24*r,.11*r,glow,2)
    else:
        for s in (-1,1):
            rod((x,y+.15*r,z),(x+s*r*.34,y+r*.66,z),.107*r,gold,1,5,.012)
        jewel(x,y+.73*r,z,r*.16,r*.46,r*.16,glow,2)
def rock(x,y,z,w,h,d,colors,n=8):
    if w>=8 and theme=='strata':
        colors=[shale,'4a385d','aa6e68','edbe83','9d5349','cd8156','ae5d55','ffc792','854353',leaf2]
    v=[];cs=[];noise=[rng.uniform(.86 if w>=8 else .73,1.15) for _ in range(n)]
    for j,c in enumerate(colors):
        if w>=8 and theme=='strata':
            t,r=[(0,1),(.33,.91),(.52,.82),(.58,.86),(.6,.82),(.71,.73),(.84,.71),(.88,.74),(.96,.69),(1,.67)][j]
        elif w>=8:
            t,r=[(0,1),(.48,.89),(.86,.69),(.94,.8),(1,.75)][j]
        else:
            t=j/(len(colors)-1);r=[1,.85,.63,.39,.07][j]
        for i in range(n):
            a=tau*i/n+.11*t;u=r*noise[i]
            v.append((x+w*(u*cos(a)+.16*t),y+h*(t+rng.uniform(-.075,.075)*(.17 if w>=8 else 1)),z+d*u*sin(a)))
            cs.append(c)
    join(v,n,cs)
def shrine_cornice(k):
    # Ribbon running out from the keystone, repeated in the lintels below.
    # Lowest point of the band remains above the clear span.
    for side in [-1,1]:
        for front in [-1,1]:
            for j in range(3):
                path=[]
                for i in range(11):
                    t=i/10
                    x=.66+1.67*t+j*.037
                    y=5.05+.15*j-.83*t-.56*sin(t*pi)+.24*j*t
                    path.append((side*x,y,front*(.16+j*.086)))
                curve(path,.089-j*.011,.097,tile if j%2 else tile2,0)
                curve([(x,y+.07,z+front*.1) for x,y,z in path],.016,.023,light)
                x,y,z=path[-1]
                jewel(x,y,z,.062,.154,.067,glow,2)
        if k==3:continue
        # Glazed ribs and a hanging copper cage cast below each tower.
        x=side*2.94
        h=[3.18,3.62,2.87,2.68,3.35,3.14][k]
        for j in [-1,1]:
            for t in [-1,1]:
                a=x+t*.275;b=j*.29
                rod((a,.83,b),(a,h-1.02,b),.031,light,1,5)
                jewel(a,1.07,b,.058,.16,.06,gold)
            for t in range(3):
                a=x+side*(.65+t*.138)
                y=h+.06-.2*t
                rod((x+side*.48,h+.13,j*.14),(a,y,j*.32),.037,gold)
                rod((a,y,j*.32),(a,y-.51,j*.32),.014,light)
                jewel(a,y-.47,j*.32,.063,.13,.06,glow,2)
    for j in range(9):
        a=pi*(.05+.9*j/8)
        x=.887*cos(a);y=4.98+.876*sin(a)
        for side in (-1,1):
            rod((x*.8,4.98+(y-4.98)*.81,side*.19),(x,y,side*.24),.048,light,1,5,.019)
            jewel(x,y,side*.24,.052,.092,.049,glow if j%2==0 else gold,2 if j%2==0 else 1)
def outcrops(k):
    # Secondary eroded strata, snow shelves and vents between the two mountains.
    w,end,start=bounds[k]
    rand=random.Random(414+k)
    for side in (-1,1):
        count=9 if k==5 else 13
        for i in range(count):
            z=end-17+(start-end+31)*i/(count-1)
            x=side*(w+rand.uniform(23,37))
            h=rand.uniform(9,20)*(1.37 if k in [3,4] else .92)
            if k==5:h*=.62
            w0=rand.uniform(2.4,5.6)
            lean=side*rand.uniform(-3,3)
            v=[];cs=[];n=7
            crown=['76a05b','8984c4','edc05c','fcffff','ff7139','d2b16d'][k]
            for b,r,c in [(-18,1.52,shale),(h*.49,1.02,shale),(h*.67,.77,high),
                          (h*.71,.96,mix(ink,high,.47)),(h*.82,.79,high),(h*.87,.67,crown),(h,.24,crown)]:
                for j in range(n):
                    a=tau*(j+.23)/n
                    v.append((x+lean*(b/h)+r*w0*cos(a),b+sin(3*a)*.94,z+r*w0*sin(a)))
                    cs.append(c)
            join(v,n,cs)
            if k==4:
                shaft(x+lean,z,[(h-.5,.34*w0),(h+.87,.19*w0),(h+1.7,.02)],glow,6,2)
            if k==3:
                jewel(x+lean,y=h+1,z=z,w=w0*.26,h=4,d=w0*.19,c='e6ffff')
        # Carved corbels and pendants on the rear bridge.
        for j in range(5):
            x=side*(6+j*7)
            y=[7,3.9,2.1,6.5,10,6][k]
            z=end-11
            for t in [-1,1]:
                rod((x+t*.64,y-5.6,z+.71),(x+t*.64,y-2,z+.71),.086,stone,0)
            jewel(x,y-2.17,z+1.21,.47,1.09,.23,gold)
            jewel(x,y-2.17,z+1.47,.27,.76,.11,glow,2)
            shaft(x,z,[(y-5.57,1.09),(y-5.41,1.19),(y-5.27,1.02)],stone,8)
def gate(k):
    dock=theme=='water';snow=theme=='strata'
    cap='f5ffff' if snow else leaf2
    for side in (-1,1):
        # The quay has steps alongside the gate. Cantilever over the existing piers there.
        x=side*(1.51 if dock else 2.94)
        z=-.63 if dock else -.04
        w=.47 if dock else .97
        h=[3.18,3.62,2.87,2.68,3.35,3.14][k]
        if not dock:
            for i in range(16):
                a=i*tau/16;dx=cos(a);dz=sin(a)
                r=rng.uniform(.35,.78)
                rock(x+.65*dx,-1.32,z+.64*dz,r,1.47+r*rng.uniform(.4,1.35),r,
                    [shale,shale,high,leaf if k!=4 else tile,cap],6)
            for i in range(24):
                a=rng.random()*tau
                p=x+cos(a)*1.02,.09,z+sin(a)*1.01
                tip=p[0]+cos(a)*.28,rng.uniform(.37,.94),p[2]+sin(a)*.29
                rod(p,tip,rng.uniform(.055,.14),rng.choice([leaf,cap,glow if k in (1,4) else leaf2]),0,4,.003)
        shaft(x,z,[(-.83 if not dock else .05,.81*w),(.66*w,.69*w),(.84*w,.48*w),(h-.72*w,.4*w)],ink,8)
        for j in range(3):
            y=(.54+j*.24)*w
            shaft(x,z,[(y,.75*w-j*.064*w),(y+.19*w,.7*w-j*.07*w)],stone,8)
        for j in [-1,1]:
            a=z+j*.394*w
            slab(x,h*.5+.09,a,.47*w,h*.32,.095*w,tile)
            jewel(x,h*.5+.09,a+j*.047*w,.189*w,h*.134,.055,gold)
            jewel(x,h*.5+.09,a+j*.071*w,.118*w,h*.089,.059,glow,2)
        for v,r,c in [(-1.03,.47,gold),(-.9,.63,tile),(-.79,.62,light),(-.09,.55,gold)]:
            shaft(x,z,[(h+v*w,w*r),(h+(v+.09)*w,w*(r+.02))],c,8,1)
        shaft(x,z,[(h-.73*w,.37*w),(h,.37*w)],glow,8,2)
        for j in range(8):
            a=tau*j/8
            shaft(x+cos(a)*.424*w,z+sin(a)*.424*w,[(h-.79*w,.065*w),(h,.065*w)],ink,5)
        roof(x,h,z,w,.74*w,k,snow)
        if k in [1,2,5]:roof(x,h+.41*w,z,.67*w,.59*w,k,snow)
        crest(x,h+w*(1 if k in [1,2,5] else .73),z,w*.87,k)
        if not dock:
            for f in [-1,1]:
                # Sloped tiled gallery joins the original arch, above the banner.
                def edge(t):return (side*(1.31+1.69*t),4.07+(h-.22-4.07)*t-.36*sin(pi*t),f*.46)
                curve([edge(j/10) for j in range(11)],.12,.49,tile,0)
                curve([(a,b-.09,c+f*.49) for a,b,c in map(edge,[j/10 for j in range(11)])],.044,.045,light)
                for j in range(9):
                    a,b,c=edge(j/9)
                    rod((a,b+.102,c+f*.5),(a,b+.102,0),.036,tile2,0)
                a,b,c=edge(.64)
                rod((a,b-.1,f*.91),(a,b-.57,f*.91),.023,gold)
                jewel(a,b-.62,f*.91,.105,.2,.105,glow,2)
                rod((a,b-.76,f*.91),(a,b-1,f*.91),.047,tile2,0,5,.018)
        else:
            # Wave finials on the pier brackets
            for j in range(4):
                rod((x,1.4+j*.09,.21),(x+side*(.52+.13*j),2.69+j*.16,.16),.14,tile2,0,6,.028)
        if not dock:
            u=x+side*.38
            if k==0:
                rod((x,h-.07,0),(x+side*1.46,h+.53,0),.055,gold)
                for dx in [-.36,.36]:
                    rod((x+side*1.26,h+.46,0),(x+side*(1.26+dx),h-.72,0),.021,light)
                shaft(x+side*1.26,0,[(h-.91,.16),(h-.74,.46),(h-.66,.46)],gold,10,1)
            if k==1:
                for j in range(2):
                    curve([(u+side*(.32+.72*cos(t)),h-1.34+(.92+.21*j)*sin(t),0)
                           for t in [v*.136-2.16 for v in range(33)]],.064-j*.04,.14,tile2 if j==0 else gold)
                jewel(u+side*.41,h-1.31,0,.164,.38,.16,glow,2)
            if k==2:
                for j in range(3):
                    dx=.63+.34*j
                    a=u+side*dx
                    rod((u,.42,0),(a,h-.15-.19*j,0),.046,gold)
                    for t in range(4):
                        jewel(a-side*.081*t,h-.07-.21*j-.21*t,0,.146,.28,.123,light if j%2 else gold)
            if k==4:
                for j in range(3):
                    a=u+side*(.47+.31*j)
                    rod((u,.26,0),(a,h-.59*j+.24,0),.33,ink,0,5,.012)
                    rod((u,.36,.24),(a,h-.59*j+.09,.02),.118,tile2,2,5,.012)
    shrine_cornice(k)
    save('Gate')

def setup(i):
    global theme,rng,ink,stone,tile,tile2,glow,shale,high,leaf,leaf2
    theme=list(palettes)[i];rng=random.Random(94+i)
    ink,stone,tile,tile2,glow,shale,high,leaf,leaf2=palettes[theme].split()
    reset()
if __name__=="__main__":
    collection=bpy.data.collections.new('Coastal gatehouses')
    scene.collection.children.link(collection)
    for i in range(6):
        setup(i);gate(i)
    export('gatehouses')
    for i,o in enumerate(collection.objects):o.location.x=i*10

# Rough stone needles and terraced hanging valleys surround the playable rectangle.
# Inner edge of the relief is outside the widest corner, including the forge wings.
bounds=[(9,-64,18),(11,-71,18),(8,-58,18),(10,-80,18),(38,-57,34),(10,-82,18)]
def ridge(k):
    w,end,start=bounds[k]
    z=(end+start)*.5
    n=168
    for far in (True,False):
        v=[];cs=[]
        harmonics=[(rng.uniform(0,tau),r) for r in [5,9,17,31,64]]
        for i in range(n):
            a=tau*i/n
            wav=sum(sin(a*r+p)*d for (p,r),d in zip(harmonics,[.32,.24,.19,.09,.045]))
            h=(29 if far else 13)*(1+.67*wav)+rng.uniform(-1.3,1.3)
            if k in [3,4]:h*=1.48
            if k==5:h*=1.12
            r=1+rng.uniform(-.092,.092)
            for j,(t,b) in enumerate([(-32,.72),(-6,.76),(.16*h,.88),(.55*h,.94),(.8*h,.99),(h,1.05)]):
                R=(79 if far else 41)*b*r
                v.append(((w*1.45+R)*sin(a),t,z+((start-end)*.72+R)*cos(a)))
                cap=['ffe3ac','ab99ca','ffd492','f3ffff','ea7c51','f5cba3'][k]
                cs.append([shale,shale,mix(shale,high,.16),mix(shale,high,.51),high,cap][j])
        f=[]
        for i in range(n):
            for j in range(5):
                u=i*6+j;b=(i+1)%n*6+j
                f.extend([(u,u+1,b),(u+1,b+1,b)])
        part(v,f,cs)
    save('Range')
def pine(x,y,z,h,k):
    if k==4:return
    a=rng.uniform(.76,1.19);w=a*h*.245
    if k==2:
        shaft(x,z,[(y,h*.05),(y+h*.88,.03)],ink,4)
        shaft(x,z,[(y+h*.22,w*.16),(y+h*.51,w*.8),(y+h*.82,w*.55),(y+h,.012)],rng.choice([leaf,leaf2,'bd4022']),6)
    else:
        shaft(x,z,[(y,w*.18),(y+.24*h,w),(y+.49*h,w*.59),(y+.45*h,.88*w),
                   (y+.7*h,w*.38),(y+.68*h,w*.54),(y+h,.015)],6*[ink]+12*[leaf]+12*[mix(leaf,leaf2,.3)]+12*[leaf2],6)
def tower(k,x,y,z,s,sleeve=False):
    def tier(j,r,c,m=0):
        shaft(x,z,[(y+s*t,s*r*d) for t,d in j],c,8,m)
    base=[(-.28,.86)] if sleeve else [(-5,1.5),(-1,1.32)]
    tier(base+[(0,1.06),(.86,.84),(1,.94),(1.25,.94),(1.32,.73),(2.8,.61)],1,ink)
    tier([(1.34,.79),(2.12,.79),(2.55,.57)],1,glow,2)
    for j in range(8):
        a=tau*j/8
        shaft(x+s*.79*cos(a),z+s*.79*sin(a),[(y+1.25*s,s*.18),(y+2.51*s,s*.11)],stone,4)
    tier([(2.41,1.11),(2.56,1.27),(2.68,.85)],1,tile2)
    if k==1:
        tier([(2.58,.86),(3.12,1.01),(3.53,.81),(3.86,.38),(4.36,.041)],1,tile)
        tier([(3.1,1.02),(3.19,.99)],1,gold,1)
        crest(x,y+4.12*s,z,s*.89,k)
    elif k==4:
        tier([(2.54,.92),(3.2,.7),(4.56,.77),(4.85,1.02)],1,ink)
        tier([(4.21,.8),(4.32,.8),(4.34,.77)],1,glow,2)
        tier([(4.84,.97),(5.01,.71),(5.21,.22)],1,tile2,2)
    elif k==2:
        tier([(2.56,1.16),(3.09,.76),(3.63,.14)],1,tile)
        # Mill vanes are fixed in the coastal wind.
        for j in range(4):
            a=j*pi*.5+.47
            rod((x,y+2.56*s,z+s*1.39),(x+cos(a)*s*1.67,y+s*(2.56+1.67*sin(a)),z+1.39*s),s*.052,stone,0,4,s*.24)
    else:
        for j in range(2 if k==5 else 1):
            t=j*.82
            tier([(2.49+t,1.44-j*.22),(2.74+t,.77),(3.07+t,.46),(3.81+t,.21)],1,tile)
            tier([(2.49+t,1.46-j*.22),(2.57+t,1.27-j*.22)],1,gold,1)
        tier([(3.75+t,.17),(4.56+t,.017)],1,glow,2)
def terraces(k,setback=0,put_tower=tower):
    w,end,start=bounds[k]
    colors=[shale,shale,mix(shale,high,.57),high,leaf]
    for side in (-1,1):
        for j in range(15):
            z=start-j*(start-end)/13
            x=side*((w+setback if k!=4 or -24<z<26 else 15)+rng.uniform(12,24))
            h=rng.uniform(1.5,13.3)+(7 if k in [3,4,5] else 0)
            if k==4:x+=side*7
            if k==5:h*=.59;x+=side*4
            rock(x,-22,z,10,h+22,10,colors,10)
            for i in range(4):
                u,v=x+1.5+rng.uniform(-2.6,2.6),z+rng.uniform(-2.6,2.6)
                pine(u,h-.93,v,rng.uniform(3,7),k)
            if j%4==0:put_tower(k,x,h-1,z,rng.uniform(1.45,2.45))
        for j in range(8):
            x=side*(j*6.8+3.3);z=end-rng.uniform(17,32)
            h=rng.uniform(1,7)+j*1.24
            if k==5:h*=.64
            rock(x,-26,z,11,h+26,11,colors,11)
            for i in range(6):
                pine(x+1.5+rng.uniform(-3.2,3.2),h-.96,z+rng.uniform(-3.2,3.2),rng.uniform(3,7),k)
        # The viaduct runs behind the court, with a gap framing the keeper.
        z=end-11
        for j in range(5):
            x=side*(6+j*7)
            h=[7,3.9,2.1,6.5,10,6][k]
            shaft(x,z,[(-23,1.78),(h-3,.86),(h-2.8,1.15),(h-2,1.1),(h-.48,1.76),(h+.35,1.8)],ink)
            if j in (0,3):put_tower(k,x,h+.31,z,1.45 if j==0 else 2.25)
            if j==4:continue
            slab(x+side*3.5,h,z,7.02,.92,2.5,stone)
            slab(x+side*3.5,h-.45,z,7.02,.22,2.67,tile)
            curve([(x+side*(3.5+3.48*cos(pi*i/12)),h-4.5+3.96*sin(pi*i/12),z) for i in range(13)],.57,.95,stone,0)
            curve([(x+side*(3.5+3.38*cos(pi*i/12)),h-4.65+3.89*sin(pi*i/12),z+.951) for i in range(13)],.067,.04,glow,2)
            # Stone voussoirs and a central pendant under the parapet.
            for i in range(9):
                a=pi*(i+.5)/9
                b=x+side*(3.5+3.54*cos(a));t=h-4.53+3.95*sin(a)
                rod((b,t,z+.96),(b+.39*side*cos(a),t+.43*sin(a),z+.96),.071,high,0,4)
            jewel(x+side*3.5,h-.47,z+1.29,.26,.56,.14,gold)
            jewel(x+side*3.5,h-.47,z+1.44,.118,.32,.08,glow,2)
            for i in range(6):slab(x+side*(i+.5)*7/6,h+.88,z+.89,.33,1,.34,ink)
            slab(x+3.5*side,h+1.31,z+.89,7,.15,.33,tile2)
            if j in (0,2):
                # Foaming streams exit below the lip of each spillway.
                for i in range(6):
                    a=x+side*(2.39+i*.43)
                    rock(a,-19,z-2,2.3,h+15,1.8,colors,6)
                    points=[(a,h-2.4,z-1.8),(a,h-2.45,z+.06),(a,h-2.83,z+.85),(a,h-3.74,z+1.3),(a,-18,z+2.8)]
                    join([(u+s*.27,y+r*.08,v+r*.15) for u,y,v in points for s,r in [(-1,-1),(1,-1),(1,1),(-1,1)]],
                         4, rng.choice(['ff7923','ffa21f','c32a12'] if k==4 else ['4fc2db','93e6f8','59a5ce']),3)
    outcrops(k)
    save('Vale')

def recess(x,y,z,w,h,k):
    # Recessed lancets. Opaque backing and coloured leadwork, no alpha sorting.
    for j,(r,c) in enumerate([(1,stone),(.92,gold),(.892,ink),(.73,tile),(.65,tile2),(.6,ink)]):
        a=w*.5*r;top=y+h*.74
        def point(i):
            u=i/8
            return ((2*u-1)*a,top+h*.26*(1-abs(2*u-1)**1.42)*r)
        line=[(-a,y+.1)]+[point(i) for i in range(9)]+[(a,y+.1)]
        join([(x+dx,t,z+.044*j+d) for d in (-.06,.04) for dx,t in line],len(line),c,1 if j==1 else 0)
    for j in (-1,0,1):
        v=x+j*w*.19;t=h*(.33 if j==0 else .24)
        jewel(v,y+h*.48,z+.27,w*.082,t,.055,tile2 if j else glow,2 if not j else 1)
        jewel(v,y+h*.48,z+.35,w*.051,t*.72,.026,ink if not j else glow,0 if not j else 2)
        for s in [-1,1]:
            rod((v,y+h*.48+s*t,z+.29),(v,y+h*.48+s*h*.39,z+.29),.02,gold)
    for j in range(3):
        y0=y+h*(.1+.37*j)
        slab(x,y0,z+.38,w*.69,.026,.055,gold,1)
    for j in range(2):
        curve([(x+w*(.21-j*.058)*cos(t),y+h*.48+w*(.21-j*.058)*sin(t),z+.405)
               for t in [i*tau/16 for i in range(17)]],.029,.018,light if not j else gold)
    jewel(x,y+h*.48,z+.456,w*.067,w*.12,.061,glow,2)
    for i in [-1,1]:
        u=x+i*w*.52
        shaft(u,z+.05,[(y,.19),(y+.41,.19),(y+.61,.125),(y+.79*h,.125),(y+.81*h,.21),(y+.86*h,.19)],ink)
        for t in [.13,.75,.83]:
            shaft(u,z+.05,[(y+h*t,.186),(y+h*t+.084,.193)],gold,8,1)
        jewel(u,y+h*.91,z+.05,.16,h*.09,.16,stone)
    slab(x,y+.17,z+.04,w*1.2,.31,.61,ink)
    slab(x,y+.34,z+.07,w*1.24,.087,.63,gold,1)
def gallery(k,custom=False):
    w,end,start=bounds[k]
    y=3.2 if k==4 else 0
    if k in (0,3,4):
        # Paired stained glass niches on the solid wall either side of the altar.
        for side in [-1,1]:
            for x in ([3.6,6.6] if k==0 else [3.94,6.42] if k==3 else [6.3,9,11.7]):
                recess(side*x,y,end+.25,2.34 if k==3 else 2.55,5.95 if k==4 else 5.21,k)
            if k==0:
                for back in [-12,-32]:
                    for x in (4.1,5.89):recess(side*x,.03,back+1.03,1.53,6.3,k)
            if k==4:
                for z in [-56.4]:
                    x=side*4.81
                    for j in [-1,1]:
                        u=x+j*.33
                        shaft(u,z,[(y,.19),(y+.7,.14),(y+4.1,.128),(y+5.51,.24)],tile,6)
                        jewel(u,y+2.5,z+.24,.083,1.17,.072,glow,2)
                    for j in range(3):
                        t=y+4.1+j*.43
                        slab(x,t,z,1.08+j*.21,.27,.8+j*.21,ink)
                        slab(x,t-.18,z,1.11+j*.21,.08,.87+j*.21,gold,1)
        # Keystone canopy above the rear wall.
        for j in range(3):
            slab(0,y+5.55+j*.23,end+.05,(28 if k==4 else 16)+j*.18,.21,.84+j*.34,[ink,gold,tile][j],j%2)
    if k!=0 and not custom:
        for side in (-1,1):
            for j in range(6):
                z=end+(start-end)*(.04+j*.173)
                x=side*((41 if -21<z<19 else 17) if k==4 else w+3.2)
                h=[8,4.5,3.6,6,9,6][k]+(j%2)*1.4
                shaft(x,z,[(-22,2.73),(-5,2.02),(-2,1.47),(.23,1.38),(.38,1.61),(h-.77,1.05),(h,.91)],shale)
                for t in [h-.89,h-.46,h-.22]:
                    shaft(x,z,[(t,1.35),(t+.18,1.43)],stone)
                tower(k,x,h,z,1.05)
            # Suspended lanterns across the shallow side valleys.
            for j in range(5):
                if k==4:continue
                x=side*(w+3.2);z=end+(start-end)*(.04+j*.173)
                def pos(i):
                    t=i/12
                    return (x,[8,4.5,3.6,6,9,6][k]+abs((j%2)-t)*1.4-2.1*sin(pi*t),z+(start-end)*.173*t)
                for i in range(12):rod(pos(i),pos(i+1),.049,gold,1,4)
                for i in (3,6,9):
                    a,b,d=pos(i)
                    rod((a,b,d),(a,b-.57,d),.04,gold)
                    jewel(a,b-.86,d,.246,.456,.246,glow,2)
                    shaft(a,d,[(b-.62,.29),(b-.5,.13)],tile)
    if not custom:save('Court')
if __name__=="__main__":
    for i in range(6):
        setup(i)
        collection=bpy.data.collections.new(theme+' | architecture and landscape')
        scene.collection.children.link(collection)
        ridge(i);terraces(i);gallery(i)
        export('vista-'+theme)
        for o in collection.objects:o.location=(i*365,215,0)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.shading.color_type='VERTEX'
                area.spaces.active.region_3d.view_location=(24,0,1.8)
                area.spaces.active.region_3d.view_distance=41
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/'valleys-ii.blend'),compress=True)
