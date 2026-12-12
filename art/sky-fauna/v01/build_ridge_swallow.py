"""Original one-draw ridge swallow. Game axes: -Z forward, +Y up, metres."""
from pathlib import Path
import math, sys
import bpy
from mathutils import Vector

here=Path(__file__).resolve().parent
root=here.parents[2]
sys.dont_write_bytecode=True
sys.path.insert(0,str(root/'art/field-wildlife/v01'))
from build_wildlife import Part,Rig,native,mix

p=Part(Rig('ridge_swallow'),'bird')
p.coat([(-.205,.027,.014,.014),(-.190,.034,.043,.034),(-.165,.041,.055,.045),
        (-.132,.036,.053,.045),(-.095,.021,.068,.052),(-.041,.006,.075,.056),
        (.011,-.001,.072,.050),(.067,-.008,.060,.040),(.122,-.010,.040,.028),(.163,-.006,.020,.014)],
       '2d4a5d','ded0a6','526973',n=12)
# Paint the clay-red throat into the continuous skin so that its outline wraps
# below the chin. A smaller rust crown is visible from above on the downstroke.
for i,(x,y,z) in enumerate(p.points):
    t=max(0,min(1,(-.095-z)/.035))*max(0,min(1,(.036-y)/.034))
    brow=max(0,min(1,(-.165-z)/.022))*max(0,min(1,(y-.052)/.016))
    p.colours[i]=mix(mix(p.colours[i],'a95d42',t),'a27555',brow)
# Short black bill, warm forehead, bib and glossy flank eyes.
p.coat([(-.241,.021,.002,.002),(-.227,.021,.017,.006),(-.205,.024,.028,.010),(-.190,.025,.022,.007)],
       '373d40','8c7152',n=8)
for side in [-1,1]:
    p.oval((side*.050,.046,-.168),(.010,.012,.014),'162c36',n=8,stacks=4)
    p.oval((side*.058,.050,-.173),(.002,.002,.002),'c7c0a6',n=5,stacks=3)

def feather(base,tip,width,top,bottom,side,bend=0,mark=False):
    """A curved, tapered vane with distinct dorsal/ventral plumage."""
    a,b=Vector(base),Vector(tip);along=b-a;across=Vector((along.z,0,-along.x)).normalized()
    rows=[];cols=[];n=4
    for j in range(6):
        t=j/5
        center=a.lerp(b,t)+Vector((side*bend*math.sin(t*math.pi),.006*math.sin(t*math.pi),0))
        shape=max(.035,math.sin(math.pi*(t**.77))**.70)
        row=[];col=[]
        for i in range(n):
            angle=-i*math.tau/n;val=math.sin(angle)
            row.append(center+across*(width*shape*math.cos(angle))+Vector((0,.0045*shape*val,0)))
            c=mix(bottom,top,(val+1)/2)
            if mark and .47<t<.76:c=mix(c,'c2bbb0',.68)
            col.append(c)
        rows.append(row);cols.append(col)
    p.rings(rows,cols)

# Retrices widen from the short centre pair to long, slender outer streamers.
for side in [-1,1]:
    for i,(endx,endz,width) in enumerate([(.011,.212,.020),(.049,.257,.026),(.080,.312,.021),(.115,.384,.014)]):
        feather((side*(.003+.005*i),-.003+.001*i,.103), (side*endx,-.019+.003*i,endz),
                width,'38565c','777d72',side,bend=side*.003,mark=i in (2,3))

# X station, leading/trailing Z, and the Y of the extended leading edge.
stations=[(.024,-.072,.095,.003),(.088,-.107,.116,.015),(.155,-.149,.126,.028),
          (.220,-.181,.117,.043),(.268,-.188,.100,.056),(.325,-.156,.095,.061),
          (.386,-.098,.112,.058),(.449,-.018,.144,.047),(.503,.069,.184,.030),
          (.541,.145,.212,.017),(.559,.203,.232,.012),(.575,.255,.257,.008)]
def point(x,t,side,upper):
    a,b=stations[-2:]
    for left,right in zip(stations,stations[1:]):
        if x<=right[0]+1e-7:a,b=left,right;break
    f=max(0,min(1,(x-a[0])/(b[0]-a[0])))
    lead=a[1]+(b[1]-a[1])*f;back=a[2]+(b[2]-a[2])*f;h=a[3]+(b[3]-a[3])*f
    s=x/.575
    notch=.007*(1-s*.65)*math.sin(math.pi*(x-.024)/.043)**4
    z=lead+(back-lead-notch)*t
    camber=math.sin(math.pi*t)
    y=h-.016*(1-s)*t+camber*((.011 if upper else -.006)*(1-s**1.5))
    return Vector((x*side,y,z))

wing_points=[]
def wing(side):
    begin=len(p.points)
    xs=sorted([r[0] for r in stations]+[.060,.120,.179,.244,.291,.354,.414,.476,.528,.553])
    ts=[0,.21,.42,.62,.80,1];n=len(ts);m=len(xs)
    pts=[];col=[];faces=[]
    for top in (True,False):
        for x in xs:
            s=x/.575
            for t in ts:
                pts.append(point(x,t,side,top))
                quill=(.5+.5*math.cos(2*math.pi*x/.038 + t*3.3))*max(0,(t-.31)/.69)
                if top:
                    c=mix('304a58','476777',.23+.48*math.sin(math.pi*s))
                    c=mix(c,'283a46',max(0,t-.37)*.94+s*.13)
                    c=mix(c,'728081',quill*.30)
                    if s<.45:c=mix(c,'637d82',max(0,1-abs(t-.38)*6.5)*.60)
                else:
                    c=mix('414e55','596263',.20+quill*.35)
                    inner=max(0,min(1,(.72-s)*2.65));cover=max(0,min(1,(.84-t)*2.6))
                    c=mix(c,'d3c6a3',inner*cover*.96)
                    c=mix(c,'968771',max(0,1-abs((s*.50+t)-.78)*5.9)*.37)
                col.append(c)
    for k,top in enumerate((True,False)):
        for i in range(m-1):
            for j in range(n-1):
                a=k*m*n+i*n+j;f=(a,a+1,a+n+1,a+n)
                faces.append(f if (top==(side==1)) else tuple(reversed(f)))
    for j in [0,n-1]:
        for i in range(m-1):
            a=i*n+j;b=(i+1)*n+j
            f=(a,b,b+n*m,a+n*m);faces.append(f if (side==1)==(j==0) else tuple(reversed(f)))
    p.surface(pts,faces,col)
    wing_points.extend(range(begin,len(p.points)))
for side in [-1,1]:wing(side)

bpy.ops.wm.read_factory_settings(use_empty=True)
data=bpy.data.meshes.new('Ridge swallow plumage');data.from_pydata([native(v) for v in p.points],[],p.faces);data.update()
for face in data.polygons:face.use_smooth=True
pig=data.color_attributes.new(name='Plumage',type='BYTE_COLOR',domain='POINT')
for i,c in enumerate(p.colours):pig.data[i].color_srgb=(*c,1)
mat=bpy.data.materials.new('Slate-blue plumage and clay bib');mat.use_nodes=True
shader=mat.node_tree.nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.78
colnode=mat.node_tree.nodes.new('ShaderNodeVertexColor');colnode.layer_name='Plumage'
mat.node_tree.links.new(colnode.outputs['Color'],shader.inputs['Base Color']);data.materials.append(mat)
bird=bpy.data.objects.new('ridge_swallow',data);bpy.context.collection.objects.link(bird)
basis=bird.shape_key_add(name='Basis');down=bird.shape_key_add(name='Downstroke')
for i in wing_points:
    x,y,z=p.points[i];side=1 if x>=0 else -1
    lx=abs(x);u=max(0,(lx-.037)/(.575-.037));q=min(1,u/.25);fade=q*q*(3-2*q)
    angle=-math.radians(24+17*u)*fade
    h=.011;arm=lx-.037;yy=y-h
    xx=.037+arm*math.cos(angle)-yy*math.sin(angle)
    new_y=h+arm*math.sin(angle)+yy*math.cos(angle)
    down.data[i].co=native((side*xx,new_y,z-.026*u*u))
down.slider_min=0;down.slider_max=1;down.value=0
bird['forward']='-Z';bird['wingspanMetres']=1.15;bird['pivot']='thorax'
bpy.context.view_layer.objects.active=bird;bird.select_set(True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'ridge-swallow-v01.blend'),compress=True)
glb=root/'assets/models/adventure/ridge-swallow-v01.glb'
bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_yup=True,export_animations=False,export_extras=True,
                          export_lights=False,export_cameras=False,export_morph=True,export_morph_normal=True,
                          export_vertex_color='NAME',export_vertex_color_name='Plumage',export_all_vertex_colors=False)
print('RIDGE SWALLOW',len(p.points),'vertices',len(wing_points),'morphing vertices',glb.stat().st_size,'bytes')
