"""The six coast doorways, in metres. Mirror each frontal relief around its
upright axis when fitting it to the keystone. No repeated reverse-side data.
The carving faces the local -Y axis. Each model's origin is at the threshold.
"""
from math import pi, tau, sin, cos, hypot, exp

GOLD, PALE, BRONZE, WHITE = 'efac41', 'ffe09a', 'a76029', 'fff0c7'
TOP = 4.98

def reliefs(Form):
    for kind in ('Balance', 'Shadow', 'Sift', 'Water', 'Fire', 'Strata'):
        f = Form()

        def polygon(points, colour, depth=.475):
            # In the x/z drawing plane CCW faces the front of the arch.
            vs=[(p[0], -depth if len(p)==2 else -p[2], TOP+p[1]) for p in points]
            loop=list(range(len(points)))
            if sum(vs[i-1][0]*v[2]-vs[i-1][2]*v[0] for i,v in enumerate(vs))<0:
                loop.reverse()
            f.part(vs,[loop],colour)

        def band(points, width, colour, depth=.486, foot=None):
            # A continuous ribbon with mitred corners, not a chain of boxes.
            n=len(points)
            strip=[]
            for i,(x,y) in enumerate(points):
                a,b=points[max(0,i-1)],points[min(i+1,n-1)]
                dx,dy=b[0]-a[0],b[1]-a[1]
                scale=width*.5/max(.001,hypot(dx,dy))
                strip.append([(x-dy*scale,y+dx*scale,depth),(x+dy*scale,y-dx*scale,depth)])
            for a,b in zip(strip,strip[1:]):
                polygon([*a,*b[::-1]],colour)
                if foot is not None:
                    for v,w in ((a[0],b[0]),(b[1],a[1])):
                        f.part([(v[0],-depth,TOP+v[1]),(w[0],-depth,TOP+w[1]),
                                (w[0],-foot,TOP+w[1]),(v[0],-foot,TOP+v[1])],
                               [(0,1,2,3)],[colour,colour,BRONZE,BRONZE])

        def gem(x,y,w,h,base=GOLD,lit=WHITE,depth=.49,tilt=0):
            points=[(x-w,y,depth),(x+tilt,y+h,depth),(x+w,y,depth),(x-tilt,y-h,depth)]
            for i in range(4):
                polygon([points[i-1],points[i],(x,y,depth+.047)],[base,lit if i==1 else base,lit])

        def arc(x,y,w,h,start,end):
            return [(x+w*cos(start+(end-start)*i/14),y+h*sin(start+(end-start)*i/14)) for i in range(15)]

        if kind=='Balance':
            polygon([(-.21,-.38),(-.08,-.29),(-.032,.26),(.032,.26),(.08,-.29),(.21,-.38)],WHITE)
            band([(-.49,.15),(0,.25),(.49,.15)],.065,GOLD)
            for s in (-1,1):
                x=s*.36
                band([(x-.153,-.094),(x,.16),(x+.153,-.094)],.025,WHITE)
                polygon([(x-.188,-.084),(x+.188,-.084),(x+.097,-.21),(x,-.246),(x-.097,-.21)],PALE,.49)
                band([(s*.53,.18),(s*.92,.2),(s*1.36,.14),(s*1.58,.22)],.091,GOLD,.15,0)
                band([(s*1.34,.12),(s*1.34,-.12)],.032,PALE,.094,0)
                gem(s*1.34,-.22,.126,.18,BRONZE,PALE,.11)
                gem(s*1.56,.215,.084,.144,BRONZE,WHITE,.17)
            gem(0,.25,.084,.122,'269486','b8fff7',.51)
        elif kind=='Shadow':
            outer=arc(.025,0,.411,.411,1.08,tau-1.08)
            inner=arc(.292,0,.365,.372,1.77,tau-1.77)
            for i in range(14):
                polygon([outer[i],outer[i+1],inner[i+1],inner[i]],['b9d5ff',WHITE,WHITE,'e2e4ff'])
            gem(.252,.137,.111,.188)
            gem(.37,-.145,.044,.086,'abbfff',WHITE)
            band(arc(0,.074,1.21,.81,-.42,pi+.42),.052,'e8bd70',.096,0)
            for s in (-1,1):
                gem(1.21*s,.07,.164,.33,'604994','d2c9ff',.15)
                gem(.96*s,.57,.063,.128,GOLD,PALE,.13)
            gem(0,.9,.098,.181,GOLD,WHITE,.148)
        elif kind=='Sift':
            polygon([(-.48,.16),(.46,.29),(.30,-.058),(-.28,-.12)],'da963c')
            for i in range(6):
                x=-.34+i*.133
                band([(x,.16+.12*x),(.85*x,-.093+.087*x)],.023,'835429')
            band([(-.51,.16),(.486,.287)],.076,WHITE,.49)
            for i in range(-1,2):
                gem(i*.153,-.231,.039,.086,PALE,WHITE,.477,.042)
            gem(-.072,-.4,.035,.073,PALE,WHITE,.48,.034)
            for s in (-1,1):
                band([(s*.58,-.19),(s*.88,.026),(s*1.11,.33),(s*1.23,.62)],.052,PALE,.124,0)
                for i in range(4):
                    x=s*(.786+.136*i)
                    y=-.056+i*.14
                    gem(x+s*.121,y,.069,.063,'b76720',PALE,.116,s*.151)
                    gem(x-s*.028,y+.143,.065,.142,'e59c38',WHITE,.147,-s*.034)
                gem(s*1.221,.634,.085,.183,GOLD,WHITE,.141,s*.072)

        elif kind=='Water':
            water='68e5ef'
            outline=[(0,.50),(.16,.221),(.26,.072),(.25,-.093),(.157,-.204),(0,-.239),
                     (-.157,-.204),(-.25,-.093),(-.26,.072),(-.16,.221)]
            for i,v in enumerate(outline):
                polygon([v,outline[i-1],(0,.008)],['74cefb',water,'168bac'])
            band([(-.04,.27),(-.166,.076),(-.153,-.059)],.042,WHITE)
            for y,r in ((-.174,.47),(-.322,.34)):
                band(arc(0,y,r,.137,pi+.19,tau-.19),.039,PALE)
            for s in (-1,1):
                for i in range(3):
                    h,x=.11+i*.325,1.4-.174*i
                    a,b=(s*.615,-.162,.068),(s*x,h,.089)
                    polygon([a,(s*(x-.183),h,.026),b],['004d71','59bed5','ffe49b'])
                    polygon([a,(s*(x+.015),h-.158,.043),b],['225c83','3696ac','b7f3ff'])
                gem(s*1.46,.368,.101,.16,'2773b0','c7ffff',.116,s*.052)
        elif kind=='Fire':
            polygon([(-.459,-.152),(-.23,-.382),(.24,-.382),(.459,-.152)],'c7683d')
            band([(-.47,-.145),(.47,-.145)],.079,WHITE)
            poly=[(-.235,-.095),(-.292,.077),(-.175,.29),(-.126,.122),(.047,.50),
                  (.119,.159),(.241,.244),(.29,.056),(.237,-.095)]
            polygon(poly,'ffae34')
            polygon([(-.13,-.084),(-.062,.125),(.001,.07),(.057,.206),(.143,-.084)],WHITE,.49)
            for s in (-1,1):
                for i in range(3):
                    x,y=s*(.793+.218*i),(.66,.34,.07)[i]
                    base=-.52-.22*i
                    for sign,shade in ((-1,'382f41'),(1,'84423a')):
                        a=x+s*sign*.109
                        polygon([(x,base,.133),(a,base,.086),(a,y-.137,.086),(x,y,.133)],
                                ['513038',shade,'bb5334','ffb13f'])
                    band([(x-.093,y-.26),(x,y-.17),(x+.093,y-.26)],.044,GOLD,.149,0)
                    gem(x,y+.13,.049,.136,'f54018',PALE,.112,s*.019)
        elif kind=='Strata':
            points=[]
            for i in range(38):
                a=i*.29
                r=.058*exp(.193*a)
                x,y=-.016+cos(a)*r,.054+sin(a)*r
                points.append((x,y))
                if i>15 and i%2==0:
                    band([(x,y),(-.016+cos(a-.18)*r*.533,.054+sin(a-.18)*r*.533)],.018,GOLD,.474)
            band(points,.052,WHITE)
            for s in (-1,1):
                for i in range(3):
                    x=s*(1.466-.177*i)
                    y=-.18+i*.23
                    polygon([(s*.548,y-.261,.078),(x,y-.197,.15),(x,y,.12),
                             (x*.785,y+.045,.114),(s*.54,y-.043,.081)],
                            ['653630','a75d2d','dab06a','e2c898','684131'])
                    band([(s*.61,y-.042),(x*.79,y+.042),(x,y)],.047,'c3eff5',.138,0)
                for i in range(3):
                    x=s*(1.023+.133*i)
                    gem(x,-.42-.045*(i%2),.072,.16+.128*(i%2),'4b9cb7','e6fffe',.143)
        f.finish('Relief'+kind)
