"""Brass optical bench for the second and third moon courts.
Coordinates in metres in the local space of each original puzzle pivot.
"""
from math import cos,sin,pi,tau
import build as stock
from build import slab,shaft,rod,jewel,save,curve,join,part

blue='172343'
navy='101733'
violet='404d80'
gold='e1ae56'
bright='ffe1a1'
copper='8d5636'
opal='78e6f2'
white='c8f8ff'

def annulus(x,y,z,radii,n,c,m=1):
    # Open revolved shade. No disk across the optical axis.
    join([(x+r*cos(i*tau/n),y+r*sin(i*tau/n),z+t)
          for r,t in radii for i in range(n)],n,c,m,False)

def plinth():
    # All five sockets share this one turned piece. Bearing stays below the glass.
    shaft(0,0,[(.008,.706),(.165,.677),(.236,.563)],blue,12)
    for y,r in [(.061,.711),(.182,.678),(.349,.462),(.805,.358),(.927,.432)]:
        shaft(0,0,[(y,r),(y+.042,r-.023)],gold,12,1)
    shaft(0,0,[(.225,.554),(.368,.434),(.799,.314),(.872,.447),(.93,.425)],navy,12)
    for i in range(12):
        a=i*tau/12
        def loc(r,h):return (r*cos(a),h,r*sin(a))
        rod(loc(.448,.36),loc(.328,.834),.021,gold,1,4)
        jewel(*loc(.642,.264),.033,.057,.033,opal if i%3==0 else bright,2 if i%3==0 else 1)
    shaft(0,0,[(.911,.317),(1.028,.253)],copper,10,1)
    save('OpticFoot')

def frame(star):
    # The inner lips sit outside x +/- .85 and y +/- .54 in either orientation.
    for side in (-1,1):
        slab(0,side*.613,0,1.958,.131,.117,blue)
        for dy in (.552,.681):
            slab(0,side*dy,0,1.927,.022,.144,gold,1)
        x=side*.941
        slab(.876*side,0,0,.05,1.11,.069,bright,1)
        shaft(x,0,[(-.692,.075),(-.502,.066),(.516,.066),(.692,.097)],navy,8)
        for y in (-.609,.609):
            shaft(x,0,[(y-.081,.096),(y-.044,.114),(y+.077,.092)],gold,8,1)
            for z in (-.106,.106):
                jewel(x,y,z,.061,.078,.038,opal,2)
        jewel(x,.003,0,.073,.352,.091,gold,1)
        for z in (-.076,.076):jewel(x,0,z,.048,.187,.036,opal,4)
        curve([(.075*side,.779,0),(.201*side,.749,0),(.445*side,.702,0),(.742*side,.692,0),(.891*side,.779,0)],.025,.032,bright)
        jewel(x,.753,0,.051,.098,.051,white,4)
    star(0,.775,0,.139,.151,gold)
    for z in (-.04,.04):jewel(0,.775,z,.047,.083,.036,white,4)
    save('Speculum')

def disc(star):
    # The moving spot strikes the existing .46-radius sensor inside the brass iris.
    annulus(0,0,0,[(.465,-.081),(.606,-.091),(.653,0),(.606,.091),(.465,.081)],24,blue,0)
    for s in (-1,1):
        for r in (.48,.6):annulus(0,0,s*.092,[(r-.013,0),(r,s*.019),(r+.013,0)],24,bright)
    for i in range(16):
        a=i*tau/16
        x=.536*cos(a);y=.536*sin(a)
        for s in (-1,1):jewel(x,y,.1*s,.021,.028,.017,white if i%4==0 else gold,2 if i%4==0 else 1)
        if i%4==0:
            star(.673*cos(a),.673*sin(a),.008,.106,.138,gold)
        elif i%2==0:jewel(.655*cos(a),.655*sin(a),0,.056,.056,.054,opal,4)
    save('Oculus')
    annulus(0,0,0,[(.242,-.007),(.355,-.011),(.377,-.15),(.363,-.482),(.287,-.672),(.019,-.674)],12,blue,0)
    for z,r in [(-.023,.371),(-.148,.393),(-.48,.384),(-.643,.324)]:
        annulus(0,0,z,[(r,-.018),(r,.018)],12,gold)
    for i in range(12):
        a=i*tau/12
        rod((.349*cos(a),.349*sin(a),-.62),(.384*cos(a),.384*sin(a),-.044),.017,gold,1,4)
    annulus(0,0,0,[(.248,.002),(.336,.001),(.348,-.043)],16,bright)
    save('LightCase')

def night_watch(star):
    """The two lenses become the keeper's eyes on the back of the screen."""
    # Front of the panel is at z=0, the stone back at -.19. Relief stays
    # on the far side of the pier, clear of the bridge and the paper.
    ink='111936'
    slate='273770'
    teal='3384a4'
    slab(0,0,-.211,4.25,4.25,.037,blue)
    for s in (-1,1):
        for a,w,c in [(2.097,.047,gold),(1.978,.024,copper)]:
            slab(0,s*a,-.243,4.20,w,.046,c,1)
            slab(s*a,0,-.245,w,4.20,.046,c,1)
        for t in (-1,1):
            curve([(s*1.964,t*1.19,-.256),(s*1.838,t*1.58,-.256),
                   (s*1.58,t*1.838,-.256),(s*1.19,t*1.964,-.256)],.026,.022,gold)
            star(s*1.64,t*1.64,-.266,.104,.206,bright)
            jewel(s*1.64,t*1.64,-.305,.048,.065,.036,opal,4)
            for a,b in [(1.73,.6),(.54,1.733),(1.50,1.084)]:
                jewel(s*a,t*b,-.251,.03,.05,.025,bright,2)
    # Two chapter rings and a field of small enamel hour markers.
    annulus(0,0,-.233,[(.001,0),(1.404,0),(1.495,-.029),(1.567,0)],40,ink,0)
    for r,w,c in [(1.435,.029,gold),(1.595,.017,bright)]:
        annulus(0,0,-.255,[(r-w,.013),(r,-.015),(r+w,.013)],40,c)
    for i in range(32):
        a=i*tau/32
        if i%8==0:star(1.593*cos(a),1.593*sin(a),-.292,.136,.197,opal,4)
        else:jewel(1.521*cos(a),1.521*sin(a),-.269,.018,.033,.021,bright,1)

    def plumage(points,z,color,peak=.035,m=0):
        # Fold a coloured kite along its spine. Each face catches a different light.
        u=sum(x for x,y in points)/len(points)
        v=sum(y for x,y in points)/len(points)
        part([(x,y,z) for x,y in points]+[(u,v,z-peak)],
             [(i,(i+1)%len(points),len(points)) for i in range(len(points))],color,m)

    for s in (-1,1):
        # Mantle and staggered feathers point inward to the breast.
        for i,(top,bottom,c) in enumerate([(.38,-.71,slate),(.162,-1.048,teal),(-.146,-1.249,'42529a')]):
            a=1.291-i*.214
            plumage([(s*a,top),(s*(a+.109),top-.385),(s*(a-.337),bottom),
                     (s*(a-.561),bottom+.378),(s*(a-.497),top-.163)],-.278-i*.009,c,.046)
            curve([(s*(a+.072),top-.312,-.325),(s*(a-.015),top-.613,-.325),
                   (s*(a-.339),bottom,-.324)],.019,.012,gold)
        plumage([(0.,.398),(s*.631,.034),(s*.547,-.747),(0.,-1.367)],-.286,'273061',.044)
        # Bright crescents inlaid over twin lapis eyepieces.
        x=.529*s
        y=.173
        annulus(x,y,-.313,[(.001,-.01),(.348,-.01),(.436,.018),(.526,.005)],24,ink,0)
        for r,w,c in [(.453,.04,gold),(.35,.019,bright)]:
            annulus(x,y,-.339,[(r-w,.032),(r,0),(r+w,.031)],24,c)
        annulus(x,y,-.346,[(.043,-.014),(.183,-.012),(.28,.005),(.303,.012)],20,'59c9ff',11)
        annulus(x,y,-.364,[(.001,-.006),(.149,-.007),(.186,.014)],20,ink,0)
        star(x,y,-.385,.069,.123,white,2)
        jewel(x-.109,y+.127,-.389,.044,.043,.023,white,2)
        # Flame-shaped brass brows, echoed by the guardian beyond this door.
        plumage([(s*.034,.375),(s*.374,.747),(s*1.284,1.098),
                 (s*1.044,.563),(s*.638,.51),(s*.15,.277)],-.356,gold,.051,1)
        curve([(s*.011,.422,-.372),(s*.351,.794,-.361),
               (s*.839,.92,-.361),(s*1.268,1.086,-.358)],.027,.019,bright)
        plumage([(s*1.24,.923),(s*1.392,.394),(s*1.011,.132)],-.311,teal)
        curve([(s*.84,-.202,-.342),(s*.563,-.402,-.345),
               (s*.184,-.318,-.345),(0.,-.614,-.345)],.029,.016,gold)
        for j in range(3):
            x=s*(.41-.084*j);y=-.537-j*.206
            plumage([(x,y+.088),(x+s*.056,y),(x*.796,y-.138),(x-s*.078,y)],-.348,
                    gold if j==2 else opal,.031,1 if j==2 else 4)
    jewel(0,-.065,-.362,.161,.384,.09,bright,1)
    star(0,.923,-.34,.22,.363,gold)
    jewel(0,.923,-.421,.089,.168,.047,white,4)
    star(0,-.876,-.352,.231,.297,opal,4)
    jewel(0,-.878,-.423,.086,.116,.037,bright,2)
    # The last arch has a real pier at x=-2.65. Mount the keeper on
    # its outside, just above the 1.27 m sill. Keep x < -2.25 on that
    # side so even the lower corner skirts the walkable bridge.
    for idx,(x,back,y) in enumerate(stock.verts):
        stock.verts[idx]=(.716*x-.79,.987+.716*back,.716*y+.009)
    for x in (-2.023,.385):
        for y in (-1.332,1.354):
            slab(x,y,-.681,.097,.118,.929,copper,1)
            slab(x,y,-1.078,.126,.168,.071,gold,1)
    for y in (-1.332,1.354):
        slab(-.79,y,-1.062,2.954,.125,.164,blue)
    # Recessed back panel. Its narrow visible strip is inlaid with a
    # two-star path, so that the panel also reads from the side entrance.
    slab(0,0,-.214,4.238,4.239,.041,navy)
    for s in (-1,1):
        for a in (2.077,1.94):
            slab(s*a,0,-.246,.034,4.18,.042,gold,1)
            slab(0,s*a,-.246,4.16,.031,.043,gold,1)
        for r in (1.76,1.885):
            curve([(r*cos(s*k*pi/12),r*sin(s*k*pi/12),-.254) for k in range(13)],.013,.011,copper if r<1.8 else gold)
        for k in range(0 if s==1 else 1,5):
            a=s*k*pi/14
            jewel(1.818*cos(a),1.818*sin(a),-.276,.027,.049,.027,opal,4)
        star(1.297*s,0,-.332,.275,.41,gold)
        jewel(1.297*s,0,-.445,.09,.19,.057,opal,11)
        for y in (-.594,.594):jewel(1.297*s,y,-.272,.041,.072,.033,bright)
    for k in range(9):
        star(-1.6+.4*k,1.731,-.281,.05 if k%2 else .078,.093,gold)
    save('NightWatch')

def stage(star):
    # The four-metre receiving paper remains exposed, including the stem projection.
    # The two round lamps for the current workshop sit in a small clockwork crown.
    for s in (-1,1):
        x=2.15*s
        shaft(x,-.004,[(-2.785,.215),(-2.464,.168),(-2.065,.126),(2.062,.126),(2.271,.089)],blue,8)
        for y,r in [(-2.73,.228),(-2.48,.196),(-2.11,.17),(-1.892,.154),(1.89,.154),(2.093,.174),(2.236,.118)]:
            shaft(x,0,[(y-.036,r),(y+.036,r)],gold,8,1)
        for i in (-1,1):
            slab(x+.057*i,0,.115,.022,3.82,.029,gold,1)
            jewel(x,i*2.091,.167,.099,.155,.081,opal,4)
        jewel(x,2.411,0,.094,.193,.105,white,4)
        for y in (-1.866,1.866):
            curve([(s*2.083,y,.156),(s*2.315,y*.958,.133),(s*2.283,y*.885,.113),(s*2.10,y*.754,.069)],.035,.034,gold)
        slab(0,2.129*s,.011,4.266,.221,.22,blue)
        for y in (2.026,2.215):slab(0,y*s,.131,4.256,.036,.053,gold,1)
        curve([(.371*s,2.536,.01),(.635*s,2.469,.014),(1.183*s,2.315,.017),(1.843*s,2.234,.014),(2.097*s,2.289,.017)],.039,.033,gold)
        for i in range(4):
            jewel((.49+.397*i)*s,2.127,.133,.077,.053,.029,opal if i==2 else gold,4 if i==2 else 1)
        for x2 in (.78,1.42):jewel(x2*s,-2.129,.126,.056,.053,.048,gold,1)
    slab(0,2.415,-.081,1.235,.41,.169,navy)
    for y in (2.227,2.606):slab(0,y,.024,1.252,.035,.046,bright,1)
    for s in (-1,1):
        slab(.59*s,2.419,.016,.05,.392,.052,gold,1)
        star(s*.702,2.428,.048,.116,.121,bright)
    star(0,2.693,0,.165,.203,gold)
    jewel(0,2.704,.063,.048,.11,.064,opal,4)
    save('ProjectionFrame')
    annulus(0,0,0,[(.093,-.033),(.145,-.029),(.146,-.005),(.13,.031),(.093,.011)],16,gold)
    save('Witness')

def projectors(ring,star):
    # Each rear aperture lives on its own lamp, so the indicators follow
    # the sources when the second trial changes their separation.
    annulus(0,0,0,[(.178,.316),(.225,.343),(.263,.312),(.255,.283)],20,gold)
    annulus(0,0,0,[(.001,.343),(.136,.338),(.204,.329)],18,blue,0)
    for z in (.036,.263):
        annulus(0,0,z,[(.257,-.021),(.274,-.013),(.274,.012),(.254,.019)],16,gold)
    for i in range(8):
        a=tau*i/8
        x=.25*cos(a);y=.25*sin(a)
        rod((x,y,.049),(x,y,.249),.014,bright,1,4)
        jewel(.216*cos(a),.216*sin(a),.34,.019,.021,.021,white,4)
    ring(0,0,.353,.152,.011,bright,n=20)
    star(0,0,.354,.088,.145,opal,4)
    jewel(0,0,.38,.042,.074,.046,'fff0c2',2)
    save('BeaconCap')

    # The stand and its two graduated slide ends. Stay clear of the axes
    # of both lamp heads at the narrowest and widest separation.
    for y,r,h in [(.132,.604,.031),(.244,.529,.047),(.323,.322,.07),(.39,.26,.077),
                  (.55,.215,.051),(1.561,.157,.046),(1.673,.157,.022),(2.318,.201,.077)]:
        shaft(0,.16,[(y,r),(y+h,r*.936)],gold,12,1)
    shaft(0,.16,[(.201,.5),(.39,.269),(.528,.218),(.72,.181)],navy,12)
    for i in range(8):
        a=i*tau/8
        jewel(.185*cos(a),.576,.16+.185*sin(a),.035,.124,.039,opal,4)
        rod((.165*cos(a),.762,.16+.165*sin(a)),(.13*cos(a),2.338,.16+.13*sin(a)),.012,gold,1,4)
    for y in (2.437,2.541):slab(0,y,.16,2.614,.022,.334,gold,1)
    for s in (-1,1):
        slab(s*1.327,2.49,.16,.088,.224,.377,blue)
        for i in range(5):
            slab(s*(.261+i*.231),2.491,.317,.028,.082,.033,bright,1)
        star(s*1.328,2.497,.357,.079,.106,opal,4)
    for y in (.18,.71,.765):
        slab(1.35,y,.35,.172,.027,.211,gold,1)
    star(1.35,.439,.453,.06,.154,gold)
    save('SurveyStand')

    # Mounted under the carriage's actual front face. The ornaments stay
    # below the panel, along the stem and inside the original cart clearance.
    for y in (.46,.618,1.954,2.269):
        shaft(0,-.03,[(y,.091),(y+.036,.099)],bright,8,1)
    shaft(0,-.03,[(.433,.127),(.614,.094),(.79,.061)],blue,8)
    for x in (-.37,.37):
        for z in (.183,-.422):
            star(x,.351,z,.061,.085,bright)
        for y in (.293,.424):
            slab(x,y,-.12,.093,.023,.685,gold,1)
    for z in (.202,-.442):
        slab(0,.346,z,.894,.109,.049,blue)
        for y in (.283,.413):
            slab(0,y,z,.91,.022,.067,gold,1)
        for x in (0,.21,-.21):
            jewel(x,.344,z,.044,.069,.051,opal,4)
    save('Trolley')

    # An inlay running next to the two steel surfaces at y=.055. The
    # wheels and the original measurement marks remain fully visible.
    for s in (-1,1):
        slab(s*.385,.034,0,.031,.043,9.1,gold,1)
        slab(s*.497,.02,0,.046,.029,9.09,blue)
        for i in range(9):
            z=i-4
            slab(s*.675,.029,z,.143,.048,.087,blue)
            jewel(s*.675,.062,z,.048,.019,.056,bright if i%2 else opal,2 if i%2==0 else 1)
        for z in (-4.49,4.49):slab(s*.38,.092,z,.198,.14,.093,copper,1)
    save('Track')

def instruments(ring,star):
    plinth()
    frame(star)
    disc(star)
    stage(star)
    night_watch(star)
    projectors(ring,star)
    # A small raised scale at the old handwheel. The grip stays on the rim.
    for z in (-.046,.046):ring(0,0,z,.247,.013,bright,n=16)
    for i in range(8):
        a=i*tau/8
        jewel(.255*cos(a),.255*sin(a),.049,.028,.027,.023,opal if i%2==0 else gold,4 if i%2==0 else 1)
    ring(0,0,.031,.073,.015,gold,n=10)
    star(0,0,.056,.066,.083,white,4)
    save('CompassWheel')
