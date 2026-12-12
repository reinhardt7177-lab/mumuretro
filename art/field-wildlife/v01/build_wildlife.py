"""Four original field animals. Mesh coordinates are in game metres, facing -Z."""
from pathlib import Path
import bpy, math, json
from mathutils import Vector

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
GLB=ROOT/'assets/models/adventure/field-wildlife-v01.glb'
BLEND=HERE/'field-wildlife-v01.blend'
tau=math.tau

# Exact resting envelopes measured on each previous runtime box assembly.
ENVELOPE={
    'rabbit':((-.200,0,-.520),(.200,1.044645,.420)),
    'deer':((-.287367,0,-.720),(.287367,1.495811,.510)),
    'chicken':((-.210,0,-.410),(.210,.820,.381308)),
    'boar':((-.270,0,-.922123),(.270,.810,.480)),
}

def rgb(col):
    if isinstance(col,str):return tuple(int(col[i:i+2],16)/255 for i in (0,2,4))
    return col
def mix(a,b,t):
    return tuple(u+(v-u)*max(0,min(1,t)) for u,v in zip(rgb(a),rgb(b)))
def native(p):return (p[0],-p[2],p[1])


class Part:
    """All surfaces on one rigid pivot become a single vertex-coloured draw."""
    def __init__(self,rig,name,pivot=(0,0,0),parent=None):
        self.rig,self.name,self.pivot,self.parent=rig,name,Vector(pivot),parent
        self.points=[];self.faces=[];self.colours=[]
        rig.parts.append(self)
    def surface(self,points,faces,colours):
        offset=len(self.points)
        self.points.extend(Vector(p) for p in points)
        self.faces.extend(tuple(i+offset for i in face) for face in faces)
        self.colours.extend(colours if isinstance(colours,list) else [rgb(colours)]*len(points))
    def rings(self,rings,cols):
        n=len(rings[0]);points=[p for ring in rings for p in ring]
        faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(rings)-1) for i in range(n)]
        faces.extend([tuple(reversed(range(n))),tuple(range(len(points)-n,len(points)))])
        self.surface(points,faces,[c for row in cols for c in row])
    def coat(self,sections,back,belly,flank=None,shift_x=0,n=20):
        # Successive anatomical sections: z, centre y, radius x, radius y.
        rows=[];cols=[]
        # Round the terminal sections into the adjoining joint instead of
        # putting a full-size flat end on muzzles, shoulders and haunches.
        za,ya,xa,ha=sections[0];zb,yb,xb,hb=sections[-1]
        span=zb-za;ea=min(.042,span*.16,xa*.45);eb=min(.046,span*.16,xb*.45)
        sections=[(za-ea,ya,xa*.10,ha*.10),(za-ea*.68,ya,xa*.70,ha*.70),
                  *sections,(zb+eb*.68,yb,xb*.70,hb*.70),(zb+eb,yb,xb*.1,hb*.1)]
        smooth=[]
        for i,(a,b) in enumerate(zip(sections,sections[1:])):
            u=sections[max(0,i-1)];v=sections[min(len(sections)-1,i+2)]
            smooth.append(a)
            smooth.append(tuple((9*(x+y)-(w+z))/16 for w,x,y,z in zip(u,a,b,v)))
        smooth.append(sections[-1])
        for z,y,rx,ry in smooth:
            ring=[];col=[]
            for j in range(n):
                a=j*tau/n;yy=math.sin(a);xx=math.cos(a)
                ring.append((shift_x+rx*xx,y+ry*yy,z))
                t=max(0,min(1,(-yy-.01)*1.65))
                c=mix(back,belly,t*t*(3-2*t))
                if flank:c=mix(c,flank,.30*(1-yy*yy))
                col.append(c)
            rows.append(ring);cols.append(col)
        self.rings(rows,cols)
    def oval(self,center,size,colour,tip=None,n=12,stacks=7):
        x,y,z=center;rx,ry,rz=size;rows=[];cols=[]
        if max(size)<.045:n=min(n,9);stacks=min(stacks,5)
        for j in range(stacks+1):
            lat=-math.pi/2+j*math.pi/stacks
            rr=max(.015,math.cos(lat));d=math.sin(lat)
            rows.append([(x+rx*rr*math.cos(i*tau/n),y+ry*rr*math.sin(i*tau/n),z+rz*d) for i in range(n)])
            cols.append([mix(colour,tip or colour,(d+1)/2)]*n)
        self.rings(rows,cols)
    def stem(self,points,radii,colour,tip=None,n=10):
        pts=list(map(Vector,points));rows=[];cols=[]
        d=(pts[1]-pts[0]).normalized();ref=Vector((1,0,0)) if abs(d.x)<.88 else Vector((0,0,1))
        u=(ref-d*ref.dot(d)).normalized()
        for j,p in enumerate(pts):
            axis=(pts[min(j+1,len(pts)-1)]-pts[max(0,j-1)]).normalized()
            u=d.rotation_difference(axis)@u;v=axis.cross(u);d=axis
            r=radii[j];rx,rz=r if isinstance(r,tuple) else (r,r)
            rows.append([p+rx*math.cos(i*tau/n)*u+rz*math.sin(i*tau/n)*v for i in range(n)])
            cols.append([mix(colour,tip or colour,j/(len(pts)-1))]*n)
        self.rings(rows,cols)
    def leaf(self,start,end,width,thickness,across,colour,tip=None,bend=(0,0,0)):
        a,b=Vector(start),Vector(end)
        pts=[];rx=[]
        # Ears retain their full rounded section. Small locks and individual
        # feathers are thin at playing distance and use fewer silhouette rings.
        spans,sides=(8,10) if width>=.040 else (6,8) if (b-a).length>.19 else (4,6)
        for j in range(spans+1):
            t=j/spans;pts.append(a.lerp(b,t)+Vector(bend)*math.sin(t*math.pi))
            rx.append(max(.027,math.sin(t*math.pi)**.68))
        axis=(b-a).normalized()
        u=Vector(across);u=(u-axis*u.dot(axis)).normalized();v=axis.cross(u)
        rows=[];cols=[]
        for j,p in enumerate(pts):
            rows.append([p+rx[j]*(u*width*math.cos(i*tau/sides)+v*thickness*math.sin(i*tau/sides)) for i in range(sides)])
            cols.append([mix(colour,tip or colour,j/spans)]*sides)
        self.rings(rows,cols)


class Rig:
    def __init__(self,id):self.id=id;self.parts=[]
    def make(self,material):
        pts=[v for p in self.parts for v in p.points]
        lo=Vector([min(v[i] for v in pts) for i in range(3)]);hi=Vector([max(v[i] for v in pts) for i in range(3)])
        low,high=map(Vector,ENVELOPE[self.id])
        scale=Vector([(high[i]-low[i])/(hi[i]-lo[i]) for i in range(3)])
        def fit(p):return Vector([(p[i]-lo[i])*scale[i]+low[i] for i in range(3)])
        self.obj=bpy.data.objects.new('field_'+self.id,None);bpy.context.collection.objects.link(self.obj)
        for part in self.parts:
            pivot=fit(part.pivot);parent=part.parent
            data=bpy.data.meshes.new(self.id+'_'+part.name)
            data.from_pydata([native(fit(p)-pivot) for p in part.points],[],part.faces);data.update()
            data.materials.append(material)
            col=data.color_attributes.new(name='Coat',type='BYTE_COLOR',domain='POINT')
            for i,c in enumerate(part.colours):col.data[i].color_srgb=(*c,1)
            for poly in data.polygons:poly.use_smooth=True
            o=bpy.data.objects.new(self.id+'_'+part.name,data);bpy.context.collection.objects.link(o)
            o.parent=parent.obj if parent else self.obj
            o.location=native(pivot-fit(parent.pivot) if parent else pivot);part.obj=o
        return {'parts':len(self.parts),'vertices':len(pts),'scale':list(scale),'min':list(low),'max':list(high)}


def eyes(part,s,y,z,x,scale):
    # Front/side visible lids, iris and a single small glint.
    q=scale
    part.oval((s*x,y,z),(.013*q,.035*q,.034*q),'47392e',n=12)
    part.oval((s*(x+.009*q),y+.002*q,z-.006*q),(.011*q,.025*q,.026*q),'201f20','352d24')
    part.oval((s*(x+.020*q),y+.012*q,z-.014*q),(.0035*q,.005*q,.005*q),'eaddbc',n=8,stacks=4)


def rabbit():
    rig=Rig('rabbit');body=Part(rig,'body')
    body.coat([(-.30,.32,.075,.09),(-.22,.31,.127,.15),(-.09,.315,.157,.174),
               (.056,.32,.189,.199),(.19,.31,.201,.189),(.274,.30,.160,.139),(.310,.32,.064,.074)],
              'aa8c68','e2d4b5','bea786')
    head=Part(rig,'head',(0,.406,-.24),body)
    head.coat([(-.51,.402,.035,.029),(-.46,.408,.084,.071),(-.404,.438,.120,.103),
               (-.34,.466,.133,.124),(-.268,.469,.102,.113),(-.22,.44,.062,.072)],'ae9375','e9dabe','c1ab8d')
    for s,label in [(-1,'L'),(1,'R')]:
        head.oval((s*.043,.397,-.469),(.053,.041,.045),'dfccb0','d7bfa2')
        eyes(head,s,.482,-.405,.103,.85)
        ear=Part(rig,'ear'+label,(s*.067,.531,-.322),head)
        base=(s*.067,.52,-.33);tip=(s*.144,1.037 if s==1 else 1.008,-.232 if s==1 else -.30)
        ear.leaf(base,tip,.054,.029,(1,0,0),'af9779','7a6959',bend=(s*.006,0,-.022))
        ear.leaf((s*.077,.57,-.363),(s*.139,.970 if s==1 else .95,tip[2]-.016),.029,.009,(1,0,0),'c29586','ab887c',bend=(s*.005,0,-.017))
        hind=Part(rig,'hind'+label,(s*.116,.26,.151),body)
        hind.oval((s*.123,.244,.144),(.088,.140,.141),'a58b72','bfa68a')
        hind.coat([(-.036,.050,.029,.033),(.035,.053,.052,.044),(.162,.059,.052,.054),(.202,.065,.039,.045)],'c4ab8c','ddc8aa',shift_x=s*.128,n=12)
        fore=Part(rig,'fore'+label,(s*.095,.255,-.175),body)
        fore.stem([(s*.095,.27,-.175),(s*.106,.148,-.173),(s*.106,.054,-.21)],[(.045,.053),.030,.027],'b59a7c','d4bea1')
        fore.oval((s*.107,.036,-.222),(.039,.035,.074),'d6bfa1')
    head.oval((0,.423,-.520),(.033,.021,.017),'87665c','af8278',n=10)
    tail=Part(rig,'tail',(0,.315,.28),body)
    tail.oval((0,.354,.332),(.074,.083,.083),'ddcfb6','f0dfc1')
    return rig


def hoof_leg(rig,body,name,s,z,is_hind,heavy=False):
    x=s*(.169 if heavy else .130);h=.405 if heavy else .714
    leg=Part(rig,name,(x,h,z),body)
    base='61564a' if heavy else 'a17953';tip='443e39' if heavy else '755d47'
    if heavy:
        coords=[(x*.76,h+.125,z),(x*.93,h+.038,z),(x,.305,z-.018),(x,.227,z+(.035 if is_hind else -.012)),(x,.191,z+(.056 if is_hind else -.015)),(x,.083,z+.019),(x,.064,z+.012)]
        radii=[.028,(.073,.091),(.070,.084),(.054,.058),(.046,.047),(.035,.044),(.030,.038)]
    else:
        coords=[(x*.72,h+.101,z),(x*.94,.708,z),(x,.624,z-.016),(x,.548,z-.031),(x,.392,z+(.100 if is_hind else .012)),(x,.17,z+(.015 if is_hind else -.012)),(x,.064,z-.015)]
        radii=[.028,(.063,.081),(.065,.083),(.056,.073),(.036,.045),(.026,.033),(.024,.033)]
    leg.stem(coords,radii,base,tip,n=12)
    for side in [-1,1]:
        hw=.023 if heavy else .016
        leg.coat([(z-.087,.018,hw*.65,.017),(z-.054,.032,hw,.031),(z+.012,.042,hw,.040),(z+.035,.053,hw*.72,.031)],
                 '4e443c','332e2b',shift_x=x+side*hw*.86,n=10)
        if heavy:leg.oval((x+side*.033,.088,z+.045),(.013,.028,.014),'51463c',n=8,stacks=4)
    return leg


def deer():
    rig=Rig('deer');body=Part(rig,'body')
    body.coat([(-.395,.805,.099,.122),(-.32,.797,.165,.205),(-.15,.786,.185,.217),
               (.04,.782,.195,.200),(.23,.790,.196,.189),(.36,.802,.168,.161),(.426,.823,.091,.113)],
              '997047','d9bb8e','bc8a55')
    for s in [-1,1]:
        for i,z in enumerate([-.20,-.095,.009,.112,.218,.298]):
            # Thin oval flank flecks follow the deer's taper.
            x=.176-(max(0,abs(z-.04)-.11)*.10)
            body.oval((s*x,.848+.016*math.sin(4*i),z),(.014,.015 if i%2 else .020,.029),'d8b986',n=8,stacks=4)
        hoof_leg(rig,body,'fore'+('L' if s<0 else 'R'),s,-.265,False)
        hoof_leg(rig,body,'hind'+('L' if s<0 else 'R'),s,.276,True)
    head=Part(rig,'head',(0,.84,-.30),body)
    head.stem([(0,.770,-.258),(0,.835,-.292),(0,.902,-.330),(0,.979,-.369),(0,1.065,-.438)],
              [(.095,.095),(.137,.129),(.123,.121),(.093,.100),(.076,.083)],'9e774d','bd986e',n=16)
    head.coat([(-.706,1.021,.048,.042),(-.657,1.039,.071,.058),(-.569,1.099,.091,.097),
               (-.50,1.106,.109,.112),(-.428,1.088,.078,.077)],'a5835e','ddc39e','bc996d')
    head.oval((0,1.027,-.722),(.050,.035,.021),'423c32',n=14)
    for s,label in [(-1,'L'),(1,'R')]:
        eyes(head,s,1.116,-.567,.084,.76)
        ear=Part(rig,'ear'+label,(s*.069,1.158,-.463),head)
        a=(s*.060,1.139,-.461);b=(s*.241,1.280,-.400)
        ear.leaf(a,b,.049,.027,(0,1,0),'ad885f','6c5a47',bend=(0,.012,0))
        ear.leaf((s*.091,1.159,-.483),(s*.218,1.256,-.421),.028,.008,(0,1,0),'cfb498','a38371')
        trunk=[(s*.058,1.174,-.511),(s*.088,1.271,-.493),(s*.157,1.335,-.466),(s*.209,1.429,-.449),(s*.245,1.49,-.417)]
        head.stem(trunk,[.024,.024,.019,.014,.004],'74553a','ceb183',n=9)
        head.stem([trunk[1],(s*.10,1.350,-.564),(s*.137,1.419,-.595)],[.018,.013,.004],'937652','d7bb8d',n=8)
        head.stem([trunk[2],(s*.226,1.372,-.49),(s*.278,1.404,-.513)],[.015,.010,.003],'9e825a','d7be90',n=8)
    tail=Part(rig,'tail',(0,.877,.375),body)
    tail.leaf((0,.880,.368),(0,.760,.496),.067,.033,(1,0,0),'a67c53','e2d2ac')
    return rig


def chicken():
    rig=Rig('chicken');body=Part(rig,'body')
    body.coat([(-.191,.348,.066,.097),(-.148,.345,.125,.133),(-.050,.337,.158,.158),
               (.063,.342,.161,.141),(.155,.359,.118,.105),(.214,.394,.058,.064)],
              'a69d7f','e3d3af','cbbc96')
    for s,label in [(-1,'L'),(1,'R')]:
        # Muted buff coverts, long barred flight feathers and dark trailing tips.
        wing=Part(rig,'wing'+label,(s*.12,.418,-.053),body)
        wing.oval((s*.134,.352,.030),(.052,.086,.137),'c2b18b','897c66',n=14)
        for i in range(5):
            y=.381-i*.015
            wing.leaf((s*.158,y,-.064+i*.014),(s*(.184-i*.005),.282+i*.010,.114+i*.022),.015,.006,(0,1,0),'cbb891','766e5e')
        for i in range(3):
            wing.leaf((s*.180,.386,-.036+i*.043),(s*.190,.343,.013+i*.045),.010,.003,(0,1,0),'e9d8af','bbaa86')
        leg=Part(rig,'fore'+label,(s*.071,.238,.011),body)
        leg.stem([(s*.069,.244,0),(s*.073,.158,.039),(s*.077,.043,.017)],[.035,.021,.016],'ba9160','b08a4a')
        for j in [-1,0,1]:
            end=(s*.077+j*.048,.008,-.098+(abs(j)*.035))
            leg.stem([(s*.077,.038,.017),(s*.077+j*.026,.016,-.022),end],[.014,.010,.0035],'be9657','cfb17a',n=7)
        leg.stem([(s*.077,.030,.018),(s*.077,.012,.072)],[.012,.004],'b08b53','cfb887',n=7)
    head=Part(rig,'head',(0,.417,-.104),body)
    head.stem([(0,.396,-.099),(0,.496,-.160),(0,.591,-.177)],[(.103,.109),(.080,.077),(.061,.067)],'be975d','cf9e59',n=16)
    for j in range(13):
        a=j*tau/13;cx=.083*math.cos(a);cz=-.138+.080*math.sin(a)
        head.leaf((cx*.73,.55,-.157+.040*math.sin(a)),(cx*1.24,.388-.025*math.cos(3*a),cz),
                  .018,.004,(-math.sin(a),0,math.cos(a)),'e1bb79','9e774b')
    head.oval((0,.606,-.191),(.093,.098,.098),'c49c62','bc925c',n=16)
    for s in [-1,1]:
        head.oval((s*.078,.604,-.220),(.014,.041,.044),'b75f46','c57c55',n=12)
        eyes(head,s,.626,-.235,.085,.61)
        head.oval((s*.032,.522,-.239),(.022,.046,.035),'ae4838','b8523b',n=10)
    head.stem([(0,.591,-.258),(0,.588,-.314),(0,.572,-.393)],[ (.045,.035),(.039,.030),(.004,.003)],'be8b3e','ecc66c',n=9)
    # Joined lobes of the comb with a lower carrier, lifted toward the back.
    head.oval((0,.693,-.174),(.034,.067,.093),'aa493b','b85443',n=14)
    for i in range(4):
        z=-.241+i*.040;y=.706+i*.007
        head.stem([(0,y-.026,z),(0,y+.040,z+.002),(0,y+.067+.012*(i%2),z+.010)],[.026,.019,.004],'b2503e','bc6150',n=10)
    tail=Part(rig,'tail',(0,.395,.165),body)
    for i in range(7):
        u=(i-3)/3;end=(u*.099,.492+.050*(1-abs(u)),.340+.057*(1-abs(u)))
        tail.leaf((u*.031,.383,.140),end,.038,.009,(1,0,0),'546760','253c3e',bend=(u*.018,.072+.050*(1-abs(u)),0))
        a=(u*.040,.413,.177)
        arch=.06+.04*(1-abs(u))
        mid=Vector((u*.031,.383,.140)).lerp(Vector(end),.50)+Vector((u*.018,arch,0))
        tail.stem([a,mid,end],[.003,.002,.0007],'76846a','3d5853',n=5)
    return rig


def boar():
    rig=Rig('boar');body=Part(rig,'body')
    body.coat([(-.458,.47,.121,.135),(-.386,.476,.204,.206),(-.225,.471,.247,.225),
               (-.044,.449,.260,.211),(.13,.425,.262,.204),(.30,.433,.229,.179),(.402,.452,.131,.141),(.430,.459,.052,.080)],
              '59554b','a28b70','756b59')
    # The raised withers carry a continuous rough mantle. Locks overlap down
    # along the slope and the short bristle ends follow the same direction.
    mane=[(-.452,.610,.035,.043),(-.365,.660,.090,.089),(-.26,.690,.111,.103),
          (-.115,.698,.105,.106),(.015,.678,.085,.091),(.142,.632,.066,.076),(.254,.598,.039,.043)]
    body.coat(mane,'46443b','685f4e','605b4b',n=18)
    for i in range(16):
        z=-.38+i*.037
        m=min(range(len(mane)-1),key=lambda j:abs((mane[j][0]+mane[j+1][0])/2-z))
        a,b=mane[m:m+2];f=max(0,min(1,(z-a[0])/(b[0]-a[0])))
        y=a[1]+(b[1]-a[1])*f;rx=a[2]+(b[2]-a[2])*f;ry=a[3]+(b[3]-a[3])*f
        for j in [-1,0,1]:
            h=y+ry*(.74 if j else .95)
            body.leaf((j*rx*.57,h-.029,z-.053),(j*rx*.72,h+.014+.006*math.sin(i*2.7+j),z+.045),
                      .024,.010,(1,0,0),'4c493e','5b584a',bend=(0,.009,0))
    for s in [-1,1]:
        for j in range(7):
            z=-.258+j*.075
            body.leaf((s*.210,.551+.018*math.sin(j),z-.040),(s*.249,.480,z+.025),.012,.004,(0,0,1),'716a57','817561')
        hoof_leg(rig,body,'fore'+('L' if s<0 else 'R'),s,-.315,False,True)
        hoof_leg(rig,body,'hind'+('L' if s<0 else 'R'),s,.288,True,True)
    head=Part(rig,'head',(0,.452,-.375),body)
    head.coat([(-.877,.345,.072,.060),(-.797,.367,.085,.080),(-.694,.407,.102,.103),
               (-.595,.450,.136,.130),(-.499,.481,.160,.146),(-.408,.483,.135,.128),(-.353,.473,.079,.092)],
              '61594c','ad9375','857460')
    head.oval((0,.350,-.870),(.084,.058,.050),'ad8673','9c7c69',n=16)
    for s,label in [(-1,'L'),(1,'R')]:
        head.oval((s*.034,.355,-.914),(.014,.014,.007),'4a3d37',n=9)
        eyes(head,s,.497,-.608,.128,.64)
        head.leaf((s*.103,.517,-.653),(s*.145,.535,-.554),.014,.006,(0,1,0),'655e51','786c5b')
        # Ivory canines curve upwards from the jaw, leaving the snout clear.
        head.stem([(s*.088,.320,-.771),(s*.120,.330,-.795),(s*.142,.359,-.810),(s*.140,.406,-.815)],
                  [.025,.023,.016,.003],'bfad86','e6d9ae',n=10)
        ear=Part(rig,'ear'+label,(s*.108,.566,-.492),head)
        ear.leaf((s*.096,.550,-.473),(s*.198,.692,-.477),.059,.028,(0,0,1),'756c59','524a41')
        ear.leaf((s*.113,.570,-.499),(s*.186,.675,-.489),.036,.012,(0,0,1),'a08571','77675b')
    tail=Part(rig,'tail',(0,.533,.373),body)
    tail.stem([(0,.532,.373),(.035,.514,.429),(.046,.448,.464),(.048,.380,.449)],[.017,.014,.012,.009],'6e614f','63584a',n=9)
    tail.leaf((.049,.405,.452),(.054,.330,.455),.021,.017,(1,0,0),'544b40','413c33')
    return rig


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m=bpy.data.materials.new('Mineral and earth pigments');m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.84
    attr=m.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Coat'
    m.node_tree.links.new(attr.outputs['Color'],p.inputs['Base Color'])
    rigs=[rabbit(),deer(),chicken(),boar()]
    report={r.id:r.make(m) for r in rigs}
    for i,r in enumerate(rigs):r.obj.location.x=(i-1.5)*1.35
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND),compress=True)
    for r in rigs:r.obj.location.x=0
    bpy.ops.export_scene.gltf(filepath=str(GLB),export_format='GLB',export_yup=True,export_animations=False,
                              export_lights=False,export_cameras=False,export_all_vertex_colors=True)
    (HERE/'model-metrics.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
    print('FIELD WILDLIFE',report,'GLB bytes',GLB.stat().st_size)


if __name__=='__main__':build()
