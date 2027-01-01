"""Build meadow flowers, the leaf marker and salt without overwriting the original workbench.
Blender 5.2 -b --factory-startup --python-exit-code 1 -P art/planet-craft/meadow.py
Then node tools/pack-fog-lamps.mjs wild and rebuild export_reserve.py.
"""
import sys, bpy
from pathlib import Path
from math import sin,cos,pi,tau
sys.dont_write_bytecode=True
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'fog-harbor'))
from lamps import V,skin,rod,stack,finish,parts,stage,polar

def bead(x,y,z,r,shade,tip):
    skin([[(V((x,y,z+d*r))+polar(tau*k/6,r*w,0),color) for k in range(6)]
          for d,w,color in [(-.81,.34,shade),(.04,1,shade),(.84,.51,tip)]],True)

def blade(a,z,r,h,w,palette,leaf=False,bud=False):
    # A cupped, curved surface with a central fold, a thin underside and a turned tip.
    rings=[]
    for j,(u,c) in enumerate([(0,.08),(.28,.65),(.62,1),(.87,.69),(1,.075)]):
        length=r*(sin(2.25*u) if bud else u)
        rise=h*(u if bud else .66*u+.34*u*u)+(.06 if leaf else .014)*sin(pi*u)
        p=polar(a,length,z+rise)
        rim=w*c
        section=[]
        for across,dy in [(-1,.14),(0,.22 if leaf else -.05),(1,.14),(0,-.16)]:
            q=p+polar(a+pi/2,across*rim,dy*rim)
            color=palette[j]
            if leaf and dy>.2:color='c4e882'
            section.append((q,color))
        rings.append(section)
    skin(rings,True)
def pollen(z,r):
    stack([(z-.021,r*.63,'d0521d'),(z+.009,r,'ee7922'),(z+.052,r*.82,'ffb929'),(z+.072,r*.24,'ffef89')],12,soft=True)
    for k in range(10):
        v=polar(k*tau/10,.77*r,z+.056+.005*(k%2))
        bead(*v,.014,'f59819','fff8b2')
green=['126654','16826a','439953','81ba49','d6ed76']
for i in range(5):
    blade(2.4*i,.08+.081*i,.262-.016*i,.114,.074,green,True)
stack([(-.055,.026,'245943'),(.24,.021,'429765'),(.55,.016,'90bb44'),(.588,.053,'559648'),(.61,.042,'83c441')],8,soft=True)
finish('RunnerStem')
for n,r,h,w,z,offset in [(12,.309,.043,.069,.0,0),(8,.204,.083,.061,.008,.24)]:
    for k in range(n):
        blade(tau*k/n+offset,z,r*(1+.052*sin(k*8)),h+.02*cos(k*3),w,
              ['e06413','ffb428','ffec90','fffadc','fffefe'])
pollen(.042,.082)
finish('RunningDaisy')

def pad():
    # Open radial notch and slightly raised, undulating leaf rim.
    rings=[]
    for k in range(33):
        a=.18+(tau-.36)*k/32
        ripple=sin(a*5)*.017+cos(a*3)*.018
        rings.append([(polar(a,r+f*ripple,z+f*ripple*.39),c) for r,z,c,f in [
          (.035,.034,'206a51',0),(.364,.042,'438e52',.34),(.554,.056,'88c757',1),
          (.578,.054,'c8dc78',1),(.575,.031,'649742',1),(.476,.008,'14564a',.6),(.035,.014,'134e48',0)]])
    skin(rings,True)
    for j in range(10):
        a=.24+j*(tau-.48)/9
        rod(polar(a,.048,.033),polar(a,.526,.054),.009,.003,'afce58','bfe679',4)
    for a,r,b in [(1,.447,.022),(1.14,.426,.011),(3.7,.49,.019)]:
        bead(*polar(a,r,.063),b,'5dbcc6','edffff')
for bud in (False,True):
    pad()
    for n,r,h,w,z,offset in [(9,.342,.113,.114,.046,0),(7,.227,.219,.096,.06,.29),(5,.122,.234,.067,.065,.63)]:
        for j in range(n):
            blade(tau*j/n+offset,z,{9:.121,7:.088,5:.057}[n] if bud else r,(.267+.011*(9-n) if bud else h)+.018*sin(j*4),w*(.46 if bud else 1),
                  ['922e65','dc4073','ff82a4','ffd2cf','fff6e4'] if n==9 else ['db476d','ff8498','ffc3b7','ffebcb','fffbe5'],bud=bud)
    if not bud:pollen(.152,.084)
    finish('LotusBud' if bud else 'WaterLily')
# Carve the quest leaf directly into the top with a continuous surface.
stack([(-.37,.547,'422525'),(-.024,.635,'75402b'),(.317,.527,'8c4930'),(.399,.529,'a86033'),
       (.432,.482,'d68948'),(.434,.456,'f7ba68'),(.435,.428,'b86833'),(.436,.412,'dda360'),
       (.437,.36,'f2ba75'),(.438,.342,'c57b47'),(.439,.334,'efb068'),(.44,.195,'ecad68'),
       (.441,.183,'cb7b40'),(.442,.156,'f6c17b'),(.442,.034,'de9652')],20)
for j in range(12):
    a=j*tau/12
    rod(polar(a,.564,-.083),polar(a,.482,.363+.023*sin(5*a)),.121,.048,
        '5b3228','a36035' if j%2 else '97502d',6)
    if j%4==1:
        for k in range(2):
            r=.581+.015*k
            ang=a-.112+.123*k
            rod(polar(ang,.498,.119),polar(ang,r,.278+.04*sin(k*2)),.014,.01,'468248','91c451',5)
            tip=polar(ang,r,.278+.04*sin(k*2))
            for i in range(5):
                bead(*(tip+polar(tau*i/5,.037,0)),.025,'f8b859','fff6c9')
            bead(*(tip+V((0,0,.008))),.024,'e37b17','ffde56')
skin([[(V((x,y,.451+z)),col) for x,z,col in [(-r,0,'498c4a'),(0,.022,'91bf45'),(r,0,'548838'),(0,-.017,'29563e')]]
      for y,r in [(-.289,.014),(-.13,.132),(.033,.152),(.162,.116),(.307,.009)]],True)
rod((0,-.261,.472),(0,.323,.472),.012,.018,'fff6ae','ffcf59',6)
for j in range(3):
    for side in (-1,1):
        y=.17-.114*j
        rod((0,y,.473),(side*(.079 if j==0 else .109),y-.098,.457),.009,.005,'ffeca0','ffde64',5)
finish('LeafStump')
# Salt for the serving dish only. The three field puzzle shapes stay distinct.
for x,y,h,r,turn in [(0,.01,.203,.092,.3),(-.092,-.044,.098,.056,.63),(.073,-.072,.071,.052,.2),(.051,.088,.117,.054,.68)]:
    rings=[]
    for z,w,c in [(-.114,.69,'38749c'),(-.061,.98,'55adce'),(h-.055,1,'97e4fa'),(h-.024,.92,'caedf6'),(h,.69,'f2ffff')]:
        rings.append([(polar(turn+i*pi/2+d,r*w,0)+V((x+x*z*2,y+y*z*2,z)),c) for i in range(4) for d in [-.137,.137]])
    skin(rings)
finish('SaltCluster')
for o in parts:o['edition']='wild'
with bpy.data.libraries.load(str(here/'workbench.blend')) as (src,dst):
    dst.objects=[name for name in src.objects if name not in {obj.name for obj in parts}]
for o in dst.objects:
    if o.get('edition')=='wild':
        bpy.context.collection.objects.link(o)
        parts.append(o)
assert len(parts)==13
for o in parts:o.location=(0,0,0)
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=str(stage/'wild.glb'),export_format='GLB',export_yup=True,export_animations=False,export_vertex_color='ACTIVE',export_materials='NONE')
for i,o in enumerate(parts):o.location=(2.42*(i%4),-2.48*(i//4),0)
bpy.ops.wm.save_as_mainfile(filepath=str(here/'meadow.blend'),compress=True)
