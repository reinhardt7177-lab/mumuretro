"""A postbox and Amur adonis for the thaw at the twin falls.
blender -b --factory-startup --python-exit-code 1 -P tools/build-thaw.py

Every mesh is exported in joint space. Open the blend to see the assembled
letterbox and one clump ready to bloom. Lengths and colours are in web units.
"""
import bpy, pathlib, sys
from math import sin, cos, pi, tau, sqrt
root=pathlib.Path(__file__).resolve().parent.parent
atelier=root/'art'/'wind-post'
sys.path.insert(0,str(atelier))
sys.dont_write_bytecode=True
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
from joinery import Form, O, X, Y, Z, pt, oval, turn, cord, grid, plume, shell, block, hoop

brass=['70302a','d88734','ffdc7b']
gold=['a04b2c','fbb64d','fff4b4']
enamel=['51182c','af2330','ef4735']
wine=['300f26','721833','a32336']
night=['0b1129','183358','2a5871']
patina=['124456','287887','59d5c5']
ice=['6b87ba','b4dbfc','f8ffff']
paper=['a9532e','ffd082','fff5c5']
glass=['11335e','14c5ce','b9fff6']
objects={}

def piece(key,form):
    if key=='Post' or key.startswith('Fern'):
        # The plinth and stalks stand on the glacier plane, including snow cuffs.
        form.v=[(x,y,max(0,z)) for x,y,z in form.v]
    obj=form.finish('Thaw'+key)
    objects[key]=obj
    for p in obj.data.polygons:
        p.use_smooth=True
    return obj

def panel(f,x,y,z,w,h,d,inks):
    block(f,pt(x,y,z),X*(w/2),Y*(h/2),Z*(d/2),inks)


def stud(f,c,r,inks=gold):
    turn(f,c,[(0,r,inks[0]),(.25*r,r,inks[1]),(.75*r,.72*r,inks[2])],8)


def diamond(f,c,w,h,d,inks):
    # Change facet value around the centre for reflected glints in shade.
    f.part([c+X*w,c+Y*h,c-X*w,c-Y*h,c+Z*d],
           [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],
           [inks[1],inks[2],inks[1],inks[0],inks[2]])


def radial(f,c,rays,length,width,ink):
    for j in range(rays):
        a=tau*j/rays
        v=X*cos(a)+Y*sin(a)
        u=v.cross(Z)
        l=length*(.74 if j%2 else 1)
        f.part([c+v*l*.28,c+v*l*.6+u*width,c+v*l,c+v*l*.6-u*width],
               [(0,1,2,3)],ink)


def base(f):
    foot=[(0,.67,.43,night[0]),(.065,.68,.44,night[1]),(.1,.66,.43,night[2]),
          (.12,.59,.38,brass[1]),(.17,.54,.36,brass[2]),(.195,.44,.31,patina[0]),
          (.245,.42,.3,patina[2]),(.31,.33,.26,night[0]),(.5,.31,.24,night[1]),
          (.585,.42,.3,night[2]),(.62,.56,.34,brass[1]),(.7,.55,.37,brass[2])]
    shell(f,[(y,w,d,0,c) for y,w,d,c in foot],14)
    for i in range(12):
        a=tau*i/12
        f.shaft(pt(.32*sin(a),.29,.25*cos(a)),pt(.34*sin(a),.564,.26*cos(a)),
                .021,.032,['2b5980','4d9ea8'],5)
    for s in [-1,1]:
        a=pt(.281*s,.33,.05)
        b=pt(.64*s,.657,.05)
        cord(f,[a,a+pt(.136*s,.084,0),b-pt(.067*s,.044,0),b],.059,brass,Z,6)
    for i in range(9):
        a=tau*i/9
        oval(f,pt(.62*sin(a),.046,.364*cos(a)),.134+.052*cos(i*7.8),.09+.031*cos(i*4.8),
             .106+.047*sin(i*17.1),ice,8,4)


def cabinet(f):
    # Hollow lower cubby with a sunken back. The hinged panel opens to the left.
    panel(f,0,1.368,-.244,1.47,1.391,.36,enamel)
    panel(f,0,1.274,-.043,1.193,.978,.091,['180f21','261224','3d152b'])
    for side in [-1,1]:
        panel(f,side*.671,1.36,.04,.232,1.407,.814,wine)
        corner=pt(side*.685,.745,.382)
        turn(f,corner,[(0,.101,brass[0]),(.1,.1,brass[2]),(.14,.073,brass[1]),
                       (.21,.067,wine[0]),(1.02,.071,enamel[2]),(1.11,.084,brass[0]),
                       (1.17,.105,gold[1]),(1.24,.11,gold[2])],10,Y)
        # Thick inset enamel and white chevrons make it readable from the side.
        a=pt(side*.774,1.325,0)
        block(f,a,Z*.334,Y*.52,X*(side*.046),brass)
        block(f,a+X*(side*.049),Z*.291,Y*.48,X*(side*.035),enamel)
        for j in [-1,0,1]:
            c=a+pt(side*.092,j*.18,0)
            cord(f,[c+pt(0,.102,-.17),c,c+pt(0,.102,.17)],.024,gold,X,5)
        for y in [.842,1.799]:
            stud(f,pt(side*.677,y,.477),.05)
        for k in range(2):
            y=.95+k*.474
            f.shaft(pt(-.578,y-.086,.488),pt(-.578,y+.086,.488),.05,.05,brass[:2],10)
            for q in [-1,1]:
                turn(f,pt(-.578,y+q*.074,.488),[(-.022,.054,brass[0]),(0,.062,gold[1]),(.022,.058,gold[2])],10,Y)
    for y,w,h,d,inks in [(.669,1.69,.146,1.031,night),(.745,1.666,.089,1.014,brass),
                         (.797,1.568,.066,.959,enamel),(1.85,1.59,.397,.854,enamel),
                         (2.024,1.754,.159,.98,brass)]:
        panel(f,0,y,0,w,h,d,inks)
    # A dark slot under a riveted rain guard.
    panel(f,0,1.802,.441,1.212,.253,.092,wine)
    panel(f,0,1.818,.495,1.15,.175,.049,['17091d','210b24','210f2a'])
    panel(f,0,1.726,.522,1.146,.034,.085,brass)
    block(f,pt(0,1.943,.524),X*.68,pt(0,.046,.023),pt(0,-.052,.117),gold)
    for s in [-1,1]:
        stud(f,pt(.565*s,1.902,.631),.041)
    # Reverse, seen when the player lands behind the box.
    panel(f,0,1.305,-.404,1.278,.883,-.115,wine)
    hoop(f,pt(0,1.314,-.471),.261,.022,gold,24)
    radial(f,pt(0,1.314,-.479),12,.229,.025,brass[2])
    oval(f,pt(0,1.314,-.478),.109,.109,.046,patina,12,5)


def letter():
    f=Form()
    center=pt(.578,0,0)
    block(f,center,X*.56,Y*.42,Z*.062,brass)
    block(f,center+.051*Z,X*.536,Y*.39,Z*.038,enamel)
    block(f,center+.082*Z,X*.467,Y*.305,Z*.029,wine)
    # The two folds meet at the wax. No coplanar lines on the paper.
    c=center+Z*.119
    block(f,c,X*.419,Y*.26,Z*.024,paper)
    for s in [-1,1]:
        cord(f,[c+pt(s*.389,-.215,.024),c+pt(s*.055,.036,.03)],.012,brass,Z,4)
    f.part([c+pt(-.4,.22,.031),c+pt(0,-.103,.063),c+pt(.4,.22,.031)],
           [(0,1,2)],['ffe489','ffdb8c','fff9e1'])
    cord(f,[c+pt(-.4,.215,.046),c+pt(0,-.11,.071),c+pt(.4,.215,.046)],.017,brass)
    for s in [-1,1]:
        for t in [-1,1]:
            stud(f,center+pt(s*.46,t*.305,.07),.033)
    # Claret wax, edged with two pressed concentric rings and a sun.
    seal=c+pt(0,-.055,.067)
    turn(f,seal,[(-.04,.107,wine[0]),(0,.131,wine[1]),(.03,.118,enamel[2]),(.041,.09,wine[2])],16)
    hoop(f,seal+Z*.045,.089,.01,brass,18)
    radial(f,seal+Z*.055,8,.074,.015,gold[2])
    diamond(f,seal+Z*.056,.032,.04,.018,gold)
    piece('Hatch',f)


def gable(f):
    # Enamel tongue on the back of the vaulted belfry.
    for s in [-1,1]:
        f.part([pt(-.771,2.049,s*.399),pt(.771,2.049,s*.399),pt(0,2.677,s*.399)],
               [(0,1,2) if s==1 else (2,1,0)],['471c38','511730','111c38'])
    for s in [-1,1]:
        for c in [-.447,.447]:
            start=pt(s*.861,2.029,c)
            end=pt(0,2.652,c)
            cord(f,[start,start+pt(-.214*s,.034,0),end],.069,brass,Z,7)
        # Tapered bent eaves. Rain and snow follow the camber of the metal.
        roof=[]
        for j in range(12):
            u=j/11
            y=2.688-.759*u-.085*sin(u*pi)+.099*u**7
            x=s*1.038*u
            row=[]
            for a,b,col in [(-.71,-.087,brass[1]),(-.657,-.137,brass[0]),(.594,-.137,night[0]),
                            (.695,-.091,brass[1]),(.729,-.034,gold[2]),(.681,.029,brass[1]),
                            (.626,.041,patina[2]),(-.635,.041,patina[1]),(-.705,-.029,gold[2])]:
                row.append((pt(x,y+b,a),col))
            roof.append(row if s>0 else row[::-1])
        grid(f,roof,True,True)
        # Irregular snow cap rolls down the edge. Leave both gold bands exposed.
        rows=[]
        for j in range(13):
            u=j/12
            x=s*1.048*u
            y=2.747-.743*u-.08*sin(u*pi)+.1*u**7
            row=[]
            for z,a in [(-.649,-.051),(-.705,.04),(-.617,.089),(-.383,.119),
                        (.021,.139),(.392,.127),(.601,.094),(.694,.026),(.687,-.018),(.52,-.031)]:
                row.append((pt(x,y+a+.028*cos(u*13.56+z*6.3+s),z+.019*sin(u*9.65+s)),ice[2 if a>.07 else 1]))
            rows.append(row if s<0 else row[::-1])
        grid(f,rows,True,True)
        for j in range(3):
            x=(.759+.122*j)*s
            y=2.111-.022*j
            h=.135+.065*cos(.546+s+j*4.31)
            oval(f,pt(x,y+.007,.596),.064,.067,.069,ice,8,4)
            f.shaft(pt(x,y-h,.603),pt(x,y,.599),.005,.046,['70b5df','efffff'],6)
        for j in range(3):
            x=(.287+.147*j)*s
            y=2.38-.096*j
            p=pt(x,y,.437)
            diamond(f,p,.042,.079,.032,gold if j%2 else glass)
    turn(f,pt(0,2.751,0),[(.014,.114,brass[0]),(.13,.085,brass[2]),(.16,.046,gold[0]),(.196,.049,gold[2])],12,Y)
    oval(f,pt(0,2.974,0),.091,.091,.091,gold,10,4)
    hoop(f,pt(0,2.535,.528),.058,.017,gold,18)


def bell():
    f=Form()
    oval(f,pt(0,-.079,0),.042,.078,.041,brass,10,5)
    turn(f,O,[(-.346,.173,brass[0]),(-.323,.195,gold[1]),(-.293,.189,gold[2]),
              (-.266,.142,brass[0]),(-.181,.124,brass[1]),(-.141,.091,gold[2]),
              (-.108,.05,gold[1]),(-.109,.036,gold[0])],16,Y)
    hoop(f,pt(0,-.256,0),.148,.012,patina,16,Y)
    oval(f,pt(0,-.361,0),.048,.053,.048,gold,10,4)
    diamond(f,pt(0,-.213,.135),.041,.062,.024,glass)
    piece('Bell',f)


def adonis(near):
    # Fern-like leaves, a bent purple stalk and two ranks of overlapping
    # sepals and petals. Every blade of this plant fits in a .44 m circle.
    name='' if near else 'Far'
    f=Form()
    joint=.316*Y
    p=pt(.026,.17,-.018)
    if near:
        f.shaft(O,p,.016,.013,['642945','838642'],6,False)
        f.shaft(p,joint,.013,.012,['838642','668d3c'],6,False)
    else:
        f.shaft(O,joint,.018,.013,['5e2642','91af34'],4,False)
    for j in range(5 if near else 4):
        a=2.4*j
        u=X*cos(a)+Z*sin(a)
        v=Y.cross(u)
        root=p*(.18+.195*j) if near else O
        end=root+u*(.192-.014*j)+Y*(.023+.024*j+.019*sin(j*2.65))
        if near:
            f.leaf(root,end,.025,v,'142e2c','b8cf48',Y*.016)
            for s in [-1,1]:
                for k in range(2):
                    base=root.lerp(end,.19+.271*k)
                    top=base+u*(.068-.016*k)+v*(s*(.079-.021*k))+Y*(.029+.027*sin(4*j+2*k))
                    f.leaf(base,top,.024,(v-u*s).normalized(),'315635','83b134' if s>0 else 'a2c848',Y*.017)
        else:
            f.leaf(root,end,.05,v,'143b31','96c53b',Y*.031)
    if near:
        for i in range(4):
            a=tau*i/4+.31
            u=X*cos(a)+Z*sin(a)
            f.leaf(joint-.099*Y,joint+u*.075-Y*.043,.024,Y.cross(u),'362135','5b932e',Y*.015)
    piece('Fern'+name,f)

    f=Form()
    # The petal root is local zero. The web rig folds every petal up toward
    # its own axis as the bud breaks through the ground.
    for rank,n in enumerate([9,7] if near else [8]):
        for j in range(n):
            a=j*tau/n+rank*.47
            u=X*cos(a)+Z*sin(a)
            v=Y.cross(u)
            scale=(1-.27*rank)*(1+.084*sin(14.37*j))
            w=(.054 if near else .062)*scale
            row=[]
            for r,h,b,ink,shine in [(.018,.002,.21,'c84605','d65207'),(.074,.017,.875,'fda005','ffcc13'),
                                    (.119,.043,.83,'ffcd0d','ffe64b'),(.145,.071,.266,'ffe368','fffdbb')]:
                ctr=u*(r*scale)+Y*(h+r*rank*.152+.016*cos(j*7.21)*r/.14)
                row.append([(ctr-v*b*w+Y*.008,ink),(ctr,shine),(ctr+v*b*w+Y*.011,ink)])
            if near:
                grid(f,row[::-1])
            else:
                f.part([row[0][1][0],row[2][0][0],row[2][2][0],row[3][1][0]],
                       [(0,1,2),(1,3,2)],['ea6400','ffbc0a','ffdb1f','fff984'])
    if near:
        turn(f,O,[(.012,.052,'ac3609'),(.039,.059,'f56600'),(.057,.042,'feb20b'),(.066,.022,'ffea62')],12,Y)
        for j in range(10):
            a=tau*j/10
            d=X*cos(a)+Z*sin(a)
            f.shaft(d*.039+Y*.034,d*.052+Y*(.065+.009*cos(j*4.47)),.006,.01,['ed8205','fff99c'],3,False)
    else:
        f.shaft(Y*.013,Y*.054,.054,.042,['d94a00','ff9820'],6)
    piece('Adonis'+name,f)


f=Form()
base(f)
cabinet(f)
gable(f)
piece('Post',f)
letter()
bell()
adonis(True)
adonis(False)
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'v2'/'thaw.glb'),export_format='GLB',
    export_yup=True,export_vertex_color='ACTIVE',export_materials='EXPORT',
    export_normals=True,export_texcoords=False,export_animations=False,
    export_cameras=False,export_lights=False)

scene=bpy.context.scene
objects['Hatch'].location=pt(-.578,1.238,.488)
objects['Bell'].location=pt(0,2.522,.564)
objects['Post']['ground']=0
for k in ['FernFar','AdonisFar']:
    objects[k].hide_render=True
    objects[k].hide_set(True)
for i in range(7):
    x=.83+.327*sin(i*2.6)
    z=1+.284*cos(i*2.6)
    s=.72+.43*sin(i*1.8)
    for k in ['Fern','Adonis']:
        obj=objects[k]
        if i>0:
            obj=obj.copy()
            bpy.context.collection.objects.link(obj)
        obj.location=pt(x,.316*s if k=='Adonis' else 0,z)
        obj.rotation_euler.z=i*1.2
        if k=='Adonis':
            obj.rotation_euler.x=.37*sin(i*5.31)
        obj.scale=(s,s,s)

for name,c,at,d in [('복수초',pt(1.22,1.158,2.98),pt(.83,.216,1),1.49),
                    ('징두리',pt(2.3,2,4),pt(0,1.254,0),3.12),
                    ('눈꽃 우체통',pt(0,1.93,5.3),pt(0,1.47,0),4.13)]:
    cam=bpy.data.objects.new(name,bpy.data.cameras.new(name))
    bpy.context.collection.objects.link(cam)
    cam.location=c
    cam.rotation_euler=(at-c).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'
    cam.data.ortho_scale=d
    scene.camera=cam
scene.render.resolution_x=1200
scene.render.resolution_y=1200
scene.render.resolution_percentage=100
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        s=area.spaces.active
        s.region_3d.view_distance=4.12
        s.region_3d.view_location=pt(0,1.53,0)
        s.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
        s.shading.color_type='VERTEX'
        s.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(atelier/'thaw.blend'))
print('Thaw',sum(len(me.loop_triangles) for me in bpy.data.meshes),'triangles in the library')
