"""Rebuild the third edition from the preserved, editable v02 Starsail."""
from pathlib import Path
import bpy, math, random, sys
from mathutils import Vector
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.path.insert(0,str(HERE))
sys.dont_write_bytecode=True
from loft import box, finish, part, save_objects, tube, empty, vertex

bpy.ops.wm.open_mainfile(filepath=str(HERE.parent/'starsail-v02.blend'))
rng=random.Random(32411)
tau=math.tau
teak=finish('Oiled quarter sawn deck','ffffff',rough=.80,texture=HERE/'quarter-sawn-timber.jpg')
canvas=finish('Woven ivory sail','ffffff',rough=.92,texture=HERE/'sailmakers-mark.jpg')
blue=finish('Deep marine enamel','244957',.16,.51)
verdigris=finish('Verdigris roof and canvas','457e7f',.19,.62)
gold=finish('Satin chartroom bronze','b88e54',.64,.37)
red=finish('Oxide red leather','925344',.07,.76)
flax=finish('Flax cloth and paper','c6b48d',0,.84)
pitch=finish('Pitch bed','795d48',0,.94)
chart=finish('Folded coastal survey','ffffff',rough=.88,texture=HERE/'survey-chart.jpg')
light=finish('Frosted cabin glazing','e0bb7b',.1,.36,.26)
lamp_glass=finish('Honey Fresnel lantern','f4c384',.04,.31,.82)
iron=bpy.data.materials['Forged iron'];wood=bpy.data.materials['Walnut hull']

# Only replace the original deck planks, their pins, and the sail's own threads.
# The v02 hull, the existing deck equipment and all original files are retained.
for o in list(bpy.context.scene.objects):
    if o.name.startswith(('Deck timber','Deck countersunk','Billowing ivory','Sail contrasting','Sail vertical','Sail stitched','Sail compass','Lantern glass')):
        bpy.data.objects.remove(o,do_unlink=True)
    elif o.type=='MESH' and (o.name.startswith('Curved cabin roof') or o.name.startswith('Cabin inset')):
        o.data.materials[0]=verdigris
    elif o.type=='MESH' and o.name.startswith('Hull strake'):
        band=int(o.name.split()[-1].split('.')[0])
        if band in [2,3,4,5]:o.data.materials[0]=blue

profile=[(-14,4.8),(-12.5,6.25),(-8,6.6),(-3.5,6.35),(2.5,5.85),(7,5.4),(10.5,4.95),(13,2.8),(15,.15)]
def width(z):
    for (a,wa),(b,wb) in zip(profile,profile[1:]):
        if z<=b:return wa+(wb-wa)*(z-a)/(b-a)
    return profile[-1][1]

def deck_finish(x,z):
    # Baked ambient contact at fixed footprints. The player and rig cast live shadows.
    edge=math.exp(-max(0,width(z)-abs(x))**2/.48)
    contact=0
    for cx,cz,rx,rz in [(-3,2.8,.67,.67),(-4.05,-10.5,2.2,2.45),(0,-5.8,2.45,.85),
                        (.4,0,1.40,.93),(4.3,4,.88,.83),(-4.5,6,.74,.76),(-4.7,-4,.71,.75),
                        (5.25,-2.4,.70,.69),(-4.7,-.8,.67,.7),(4.7,-10,.66,.68),(5.25,-.2,.60,1.55),(0,-9.4,1.26,1.24)]:
        contact=max(contact,math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2)*1.35))
    base=1-.19*edge-.31*contact
    return (base,base*.99,base*.97,1)

# Back the existing outer strakes and close the transom, keel and stem.
# All these fitted pieces are below the real deck and outside its walkable volume.
def section(z,depth):
    return ((width(z)-.035)*(1-.79*depth*depth),-.125-3.40*depth)
for side in [-1,1]:
    vs=[];fs=[]
    for iz,(z,w) in enumerate(profile):
        for j in range(9):
            hw,y=section(z,j/8)
            vs.append((side*hw,y,z))
            if iz and j:
                i=iz*9+j;face=(i-10,i-9,i,i-1)
                fs.append(face if side==-1 else tuple(reversed(face)))
    part('Inner carvel skin',vs,fs,blue,smooth=True)
vs=[]
for z,w in profile:
    hw,y=section(z,1);vs.extend([(-hw,y,z),(hw,y,z)])
part('Hollow hull closing garboard',vs,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(profile)-1)],blue)
for side in [-1,1]:
    tube('Keel rub runner',[(side*section(z,1)[0]*.62,-3.54,z) for z,w in profile],.067,gold,8)
for z,sign in [(-14,-1),(15,1)]:
    verts=[];faces=[]
    for i in range(9):
        hw,y=section(z,i/8);verts.extend([(-hw,y,z),(hw,y,z)])
        if i:
            k=2*i
            faces.append((k-2,k-1,k+1,k) if sign<0 else (k-2,k,k+1,k-1))
    part('Watertight transom' if z<0 else 'Fitted stem',verts,faces,blue)
for j in [-1,1]:
    # The stern cheeks follow the hull tumblehome.
    tube('Counter escutcheon edge',[(j*section(-14,q/8)[0],section(-14,q/8)[1],-14.035) for q in range(9)],.063,gold,9)
for yy,hw in [(-.23,4.71),(-1.65,3.99)]:
    tube('Transom sheer moulding',[(-hw,yy,-14.022),(-hw*.48,yy-.065,-14.055),(0,yy-.09,-14.075),(hw*.48,yy-.065,-14.055),(hw,yy,-14.022)],.062,gold,10)
for x in [-2.90,-1.60,1.60,2.90]:
    tube('Quarter gallery surround',[(x,-.92,-14.005),(x,-.92,-14.095)],.315,gold,32)
    tube('Observation port',[(x,-.92,-14.096),(x,-.92,-14.101)],.237,light,32)
    for s in [-1,1]:
        tube('Window lead',[(x-.148,-.92+s*.148,-14.106),(x+.148,-.92-s*.148,-14.106)],.018,blue,7)
rose=[(0,-.91,-14.16)]
for k in range(16):
    a=k*tau/16;r=.56 if not k%4 else .40 if not k%2 else .16
    rose.append((r*math.sin(a),-.91+r*math.cos(a),-14.085))
part('Stern compass casting',rose,[(0,i+1,(i+1)%16+1) for i in range(16)],gold)
# The balanced rudder has real thickness and two pintles seated in the stern.
contour=[(-14.06,-1.78),(-14.49,-1.78),(-14.65,-2.35),(-15.10,-3.22),(-15.03,-3.61),(-14.05,-3.49)]
rv=[(x,y,z) for x in [-.094,.094] for z,y in contour]
rf=[tuple(range(5,-1,-1)),tuple(range(6,12))]+[(i,(i+1)%6,6+(i+1)%6,6+i) for i in range(6)]
part('Forged directional rudder',rv,rf,verdigris)
for y in [-2,-2.83]:
    tube('Stern rudder pintle',[(0,y-.16,-14.10),(0,y+.16,-14.10)],.10,gold,14)
    box('Rudder fastening blade',(0,y,-14.28),(.215,.092,.43),gold)
tube('Stemband',[(0,-3.51,15.01),(0,-2.3,15.17),(0,-1.2,15.20),(0,.07,15.05)],.086,gold,10)
tube('Bowsprit bobstay',[(0,-1.25,15.18),(0,1.27,17.99)],.027,wood,8)
for z in [15.7,16.65,17.55]:
    y=.1+(z-12)*(1.10/6)
    tube('Bowsprit gammon collar',[(0,y-.008,z-.048),(0,y+.008,z+.048)],.190,gold,12)

# Tarred subdeck closes every butt joint. Each board follows the hull edge.
vs=[(side*w,-.045,z) for z,w in profile for side in (-1,1)]
part('Continuous deck bedding',vs,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(profile)-1)],pitch)
pitch_x=.32
for col in range(-21,21):
    x0=col*pitch_x+.004;x1=(col+1)*pitch_x-.004
    z=-14
    step=0
    while z<15:
        end=min(15,z+rng.uniform(3.15,5.25) * (rng.uniform(.23,.9) if step==0 else 1))
        lo,hi=z+.006,end-.006
        cuts={lo,hi}
        segments=math.ceil((hi-lo)/.55)
        for i in range(1,segments):cuts.add(lo+(hi-lo)*i/segments)
        for (a,wa),(b,wb) in zip(profile,profile[1:]):
            if lo<a<hi:cuts.add(a)
            for wx in (abs(x0)+.045,abs(x1)+.045):
                t=(wx-wa)/(wb-wa)
                where=a+(b-a)*t
                if 0<t<1 and lo<where<hi:cuts.add(where)
        row=rng.randrange(12);u0=rng.uniform(.04,.18);vs=[];uv=[];fs=[]
        ts=sorted(cuts)
        for a,b in zip(ts,ts[1:]):
            if min(x1,width((a+b)/2)-.045)<=max(x0,-width((a+b)/2)+.045):continue
            k=len(vs)
            for zz in (a,b):
                w=width(zz)-.045
                for xx in (max(x0,-w),min(x1,w)):
                    vs.append((xx,-.008,zz))
                    uv.append((u0+(zz-z)/6.9,(row+.035+.93*(xx-x0)/(x1-x0))/12))
            fs.append((k,k+2,k+3,k+1))
        if fs:
            plank=part('Fitted deck timber',vs,fs,teak,uv)
            finish_layer=plank.data.color_attributes.new(name='Ambient contact',type='BYTE_COLOR',domain='POINT')
            for i,(x,y,vz) in enumerate(vs):finish_layer.data[i].color=deck_finish(x,vz)
        z=end;step+=1

# Billowed sail made from shaped gores, including the original rising seed mark.
vs=[];uv=[];fs=[];n=36
def sail(u,v):
    belly=(1-v)*math.sin(math.pi*u)
    return (-3+8.3*u*(1-v),6.4+6.9*v,2.8+1.02*belly*math.sin(math.pi*v)**.74+.07*belly*math.sin(v*math.pi*8))
for j in range(n+1):
    v=j/n
    for i in range(n+1):
        u=i/n;vs.append(sail(u,v));uv.append((u*(1-v),v))
        if i<n and j<n:
            a=j*(n+1)+i;fs.append((a,a+1,a+n+2,a+n+1))
part('Solar sail shaped gores',vs,fs,canvas,uv,smooth=True)
for curve in ([sail(0,j/42) for j in range(43)],[sail(1,j/42) for j in range(43)],[sail(i/42,0) for i in range(43)]):
    tube('Reinforced sail edge',curve,.035,gold,7)

# Reefed pilot flag halfway down the mast, visible from the actual starting deck.
vs=[];fs=[]
for i in range(19):
    t=i/18;x=-2.98+1.68*t
    y=4.35-.33*t+.13*math.sin(6.5*t)
    z=2.84+.34*math.sin(6.1*t)
    for dv in (0,1):
        vs.append((x,y-(.57*(1-t)+.105)*dv,z+.05*dv*math.sin(t*5)))
    if i:fs.append((2*i-2,2*i-1,2*i+1,2*i))
part('Harbour pilot pennant',vs,fs,verdigris,smooth=True)
tube('Pilot flag boltrope',vs[::2],.014,flax,6)
for y in (3.79,4.35):tube('Pilot lash',[(-3.21,y,2.9),(-2.95,y,2.99)],.024,gold,8)

# Rounded sheet copper canopy and a fanlight that fills the open gable.
cx,cz=-4.05,-10.5
front=-8.302
verts=[(cx,2.80,front)]+[(cx+1.64*math.cos(i*math.pi/32),2.80+.68*math.sin(i*math.pi/32),front) for i in range(33)]
part('Gable inlaid fanlight',verts,[(0,i+1,i+2) for i in range(32)],blue)
for i in range(1,8):
    a=math.pi*i/8
    tube('Gable sunburst',[(cx+math.cos(a)*.38,2.80+math.sin(a)*.16,front+.014),(cx+math.cos(a)*1.52,2.80+math.sin(a)*.64,front+.014)],.021,gold,7)
for sign in [-1,1]:
    x=cx+sign*1.594
    for zz in [cz-.9,cz+.9]:
        # Side glazing is on the cabin's outer plane. Leads divide the panes.
        tube('Side window frame',[(x,1.72,zz),(x+sign*.056,1.72,zz)],.47,gold,36)
        tube('Side frosted pane',[(x+sign*.057,1.72,zz),(x+sign*.066,1.72,zz)],.383,light,36)
        for da,db in [(0,1),(1,0)]:
            tube('Lead window bar',[(x+sign*.079,1.72-.377*da,zz-.377*db),(x+sign*.079,1.72+.377*da,zz+.377*db)],.023,blue,7)
    for yy in [.61,.9,1.20,1.51,1.82,2.13]:
        box('Cabin shutter louvre',(cx+sign*1.10,yy,cz+1.976),(.34,.055,.068),verdigris)
    # Tapered cabin eave; slightly lifted corners read against the sky.
    tube('Roof rolled eaves',[(cx+sign*1.73,2.80,z) for z in [cz-2.15,cz+2.15]],.062,gold,10)

# Gimbal yoke and turned foot inside the existing dais obstacle.
cx,cz=0,-9.4
for ya,yb,ra,rb,ma in [(0,.10,.92,.97,blue),(.10,.20,.91,.82,gold),(.20,.34,.70,.60,blue),(.34,.46,.49,.37,gold),(.46,.85,.32,.26,blue),(.85,1.0,.40,.36,gold)]:
    tube('Astrolabe pedestal',[(cx,ya,cz),(cx,yb,cz)],[ra,rb],ma,40)
for sign in [-1,1]:
    tube('Armillary cast yoke',[(sign*.21,.60,cz),(sign*.60,.83,cz),(sign*.98,1.21,cz),(sign*1.19,1.65,cz),(sign*1.27,1.94,cz)],[.10,.11,.089,.077,.068],gold,10)
    tube('Armillary trunnion',[(sign*1.42,1.95,cz),(sign*1.26,1.95,cz)],.125,blue,20)

# A maritime binnacle and three indicator frames, built within the existing console.
cz=-5.8
for dx in [-1.66,-.83,0,.83,1.66]:
    box('Binnacle fitted panels',(dx,.45,cz+.489),(.72,.64,.038),blue)
    for sd in [-1,1]:
        box('Binnacle edge moulding',(dx+sd*.352,.45,cz+.518),(.035,.60,.025),gold)
for yy in [.115,.785]:
    box('Binnacle cross moulding',(0,yy,cz+.525),(4.12,.043,.042),gold)
for dx in [-1.5,0,1.5]:
    for sd in [-1,1]:
        tube('Instrument base pillar',[(dx+sd*.32,1.02,cz+.16),(dx+sd*.28,1.77,cz+.16)],[.066,.043],gold,10)
    tube('Instrument winding drum',[(dx,1.24,cz+.41),(dx,1.24,cz+.46)],.30,blue,32)

# Existing navigation lamps now hang from forged crooks fixed to the gunwale.
lanterns=[(-5.7,1.8,-8),(5.7,1.8,-8),(-4.8,1.8,7),(4.8,1.8,7),(-2.7,2.4,-8.5)]
for i,(x,y,z) in enumerate(lanterns):
    sign=1 if x>0 else -1
    if i<4:
        base=sign*(width(z)-.16)
        path=[(base,1.04,z),(base,2.15,z),(base,2.30,z),(base+(x-.30-base)*.4,2.48,z),(x-.30,y+.70,z)]
        tube('Gunwale lantern crook',path,[.048,.044,.038,.034,.031],blue,9)
        tube('Crook foot collar',[(base,1.04,z),(base,1.24,z)],.073,gold,10)
    else:
        tube('Cabin lantern wall arm',[(x-.30,2.93,z-.12),(x-.30,y+.70,z)],.035,blue,9)
    levels=[(-.204,.083),(-.171,.122),(-.12,.140),(-.06,.142),(.025,.134),(.11,.12),(.19,.095)]
    tube('Wick lit Fresnel glazing',[(x,y+dy,z) for dy,r in levels],[r for dy,r in levels],lamp_glass,20)
    for dy in [-.15,-.094,.10]:
        tube('Pressed glass bead',[(x,y+dy-.008,z),(x,y+dy+.008,z)],.141 if dy<0 else .121,lamp_glass,20)

# A braced rack supports both existing, live specimen shelves and their jars.
for z in [-1.43,1.03]:
    for x in [5.0,5.48]:
        box('Specimen rack foot',(x,1.21,z),(.081,2.42,.081),blue)
        tube('Rack ferrule',[(x,.015,z),(x,.16,z)],.067,gold,10)
    tube('Shelf diagonal brace',[(5.47,.71,z),(4.99,1.33,z)],.037,gold,8)
    tube('Shelf diagonal brace',[(5.47,1.62,z),(4.99,2.22,z)],.037,gold,8)
for tier in range(2):
    for k in range(5):
        y=1.4+tier*.88+.37;z=-1.32+k*.56
        tube('Specimen stopper',[(5.25,y,z),(5.25,y+.037,z)],[.111,.090],wood,12)
        tube('Specimen neck',[(5.25,y-.022,z),(5.25,y,z)],.12,gold,12)

# Art placed around the original work surface; the recovered case still owns the centre.
tx,tz=.40,0
for x in [-.96,.96]:
    for z in [-.57,.57]:
        tube('Chart desk shoe',[(tx+x,.015,z),(tx+x,.21,z)],[.082,.077],gold,10)
    tube('Table knee',[(tx+x,.41,.51),(tx+x*.7,.78,.51)],.045,blue,8)
for z in [-.61,.61]:
    box('Desk apron',(tx,.735,z),(1.97,.17,.075),blue)
    box('Apron brass bead',(tx,.766,z+(1 if z>0 else -1)*.047),(1.89,.025,.022),gold)
xs=[-.98,-.72,-.48,-.24,.02,.26,.49,.72,.93]
zs=[-.54,-.28,-.04,.19,.39,.56]
vs=[];uv=[];fs=[]
for j,z in enumerate(zs):
    for i,x in enumerate(xs):
        y=.917+.013*(i%4==0)+.012*(j==2)+.012*(j==0)*math.cos(i*1.7)
        vs.append((tx+x,y,z+.027*math.sin(i*1.6+j)*int(j in [0,len(zs)-1])))
        uv.append(((x-xs[0])/(xs[-1]-xs[0]),(zs[-1]-z)/(zs[-1]-zs[0])))
        if j<len(zs)-1 and i<len(xs)-1:
            k=j*len(xs)+i;fs.append((k,k+len(xs),k+len(xs)+1,k+1))
part('Creased survey chart',vs,fs,chart,uv)
for x in [-.94,.90]:
    for z in [-.50,.52]:
        tube('Chart bronze weight',[(tx+x,.929,z),(tx+x,.955,z)],[.060,.049],gold,12)
tube('Rolled chart at port edge',[(tx-.85,.987,-.39),(tx-.85,.987,.34)],.065,flax,16)
for z in [-.29,.22]:
    tube('Survey roll keeper',[(tx-.85,.987,z-.013),(tx-.85,.987,z+.013)],.071,red,14)

# Dynamic postage case groups. Runtime mounts the body and lid on the existing
# parcel nodes, so lifting the original lid carries its latches and address tag.
mail=empty('MailCase');lid=empty('MailLid')
mail.location=vertex((8.3,2.2,4));lid.location=vertex((8.3,2.60,4))
box('Postal flight case',(0,.178,0),(1.09,.355,.78),wood,mail)
for side in [-1,1]:
    z=side*.399
    box('Case waxed teal panel',(0,.184,z),(.989,.246,.024),verdigris,mail)
    for dx in [-.388,.388]:
        box('Post case cross strap',(dx,.183,z+side*.018),(.083,.350,.021),red,mail)
    for x in [-.50,.50]:
        box('Leather corner block',(x,.066,z+side*.014),(.105,.122,.027),blue,mail)
        tube('Post rivet',[(x,.070,z+side*.032),(x,.070,z+side*.047)],.019,gold,10,mail)
for x in [-.55,.55]:
    box('Post case end panel',(x,.179,0),(.020,.250,.65),blue,mail)
box('Archival lid',(0,0,0),(1.12,.087,.82),wood,lid)
box('Lid waxed cover',(0,.048,0),(1.07,.017,.78),verdigris,lid)
for dx in [-.388,.388]:
    box('Lid cross strap',(dx,.062,0),(.081,.018,.795),red,lid)
    for sign in [-1,1]:
        box('Post brass clasp',(dx,-.028,sign*.420),(.115,.12,.025),gold,lid)
        box('Centre clasp enamel',(dx,-.020,sign*.438),(.071,.052,.010),blue,lid)
tag=[(-.230,.072,-.14),(.222,.072,-.065),(.18,.072,.179),(-.270,.072,.10)]
part('Waxed address label',tag,[(0,3,2,1)],flax,parent=lid)
for a,b in [((-.185,.077,-.06),(.080,.077,-.016)),((-.199,.077,.006),(.056,.077,.047))]:
    tube('Postal address ruling',[a,b],.006,blue,6,lid)
tube('Vermilion postal seal',[(.136,.077,.09),(.136,.089,.09)],.058,red,18,lid)

# Roofed hauler head, ratchet and an amber wheel boss identify the hand crank.
wx,wz=4.3,4
for sign in [-1,1]:
    x=wx+sign*.51
    part('Winch cheek plate',[(x,.42,wz-.33),(x,.42,wz+.33),(x,1.29,wz+.14),(x,1.29,wz-.14)],[(0,1,2,3)],blue)
    tube('Winch oil cap',[(x,1.03,wz),(x+sign*.064,1.03,wz)],.29,blue,32)
    tube('Winch oil boss',[(x+sign*.066,1.03,wz),(x+sign*.099,1.03,wz)],.14,gold,24)
ax=wx-.78
def wheel(a):return (ax,1.03+.38*math.cos(a),wz+.38*math.sin(a))
tube('Recovery handwheel rim',[wheel(tau*i/32) for i in range(33)],.029,red,8)
for i in range(5):
    tube('Winch hand spokes',[(ax,1.03,wz),wheel(tau*i/5)],.024,gold,8)
tube('Davit bracing',[(4.31,1.59,4),(5.36,2.91,4)],[.054,.039],blue,8)
tube('Davit sheave',[(5.46,2.98,3.89),(5.46,2.98,4.11)],.18,blue,24)
for sign in [-1,1]:
    tube('Davit wheel bearing',[(5.46,2.98,4+sign*.11),(5.46,2.98,4+sign*.15)],.095,gold,14)

# Hold-downs and a folded sail bundle give the lash points recognizable silhouettes.
for x,z,m in [(-4.5,6,verdigris),(-4.7,-4,red),(5.25,-2.4,blue)]:
    points=[];faces=[]
    for zi in range(7):
        vz=z-.33+zi*.11
        for xi in range(15):
            a=-math.pi*.13+xi/14*math.pi*1.26
            points.append((x+.38*math.cos(a),1.20+.23*math.sin(a)*(1+.064*math.sin(zi*3)),vz))
        if zi:
            for xi in range(14):
                k=(zi-1)*15+xi;faces.append((k,k+1,k+16,k+15))
    part('Lash wrapped canvas roll',points,faces,m,smooth=True)
    for zoff in [-.22,.22]:
        tube('Cargo sail lashing',[(x+.386*math.cos(a*math.pi/16),1.2+.24*math.sin(a*math.pi/16),z+zoff) for a in range(17)],.018,flax,7)

# Keep the rotating drum and crank editable and give Three a real axle pivot.
drum=empty('RecoveryDrum')
drum.location=vertex((wx,1.03,wz));bpy.context.view_layer.update()
for obj in list(bpy.context.scene.objects):
    if obj.name.startswith(('Cable drum','Coiled rope on drum','Crank axle','Winch crank','Crank grip','Recovery handwheel rim','Winch hand spokes')):
        matrix=obj.matrix_world.copy();obj.parent=drum;obj.matrix_world=matrix

save_objects(HERE/'starsail-v03.blend',ROOT/'assets/models/starsail-v03.glb')
