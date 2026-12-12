"""Original timber, sailcloth and spherical sky paintings for the Starsail ship."""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SKY = ROOT / "assets/textures/starsail"
SKY.mkdir(parents=True, exist_ok=True)


def save_rgb(pixels, name, quality=94):
    Image.fromarray(np.uint8(np.clip(pixels, 0, 255))).save(name, quality=quality, subsampling=0, optimize=True)


def timber():
    # Each UV strip is one cut plank. Localised knots deflect the growth rings.
    rng=np.random.default_rng(71381)
    rows, height, width = 12, 80, 1024
    atlas = np.empty((rows * height, width, 3))
    y, x = np.mgrid[0:height, 0:width]
    u, v = x / width, y / height
    for row in range(rows):
        phase = rng.uniform(0, 6.28)
        grain = v + .07 * np.sin(u * 6 + phase) + .018 * np.sin(u * 24 + phase)
        knots = np.zeros_like(grain)
        for _ in range(2):
            a, b = rng.uniform(.08, .92), rng.uniform(-.22, 1.2)
            d = np.sqrt(((u - a) * 11)**2 + ((v - b) * 2.9)**2)
            grain += np.sign(v-b) * .11 * np.exp(-1.8*d*d)
            knots += np.exp(-d*d*3.5) * (8 + 11*np.maximum(0, np.cos(d*25)))
        broad = 3.8*np.sin(grain*14 + phase) + 2.2*np.sin(grain*33.3 + phase*2)
        pores = np.maximum(0, np.cos(grain*69 + np.sin(u*7+phase)))**13
        fibers = 2*np.sin(grain*138 + np.cos(u*15+phase)) + rng.normal(0,1.6,(height,width))
        value = broad + fibers - 7*pores - knots
        tint = rng.uniform(-7, 7)
        rgb = np.array([147+tint, 105+tint*.83, 71+tint*.7])
        atlas[row*height:(row+1)*height] = rgb + value[...,None]*[1,.85,.68]
    save_rgb(atlas,HERE/'quarter-sawn-timber.jpg',91)


def sailcloth():
    rng=np.random.default_rng(71383)
    n=1024
    y,x=np.mgrid[:n,:n]
    noise=rng.normal(0,1.8,(n,n))
    fabric=(noise + 1.9*np.sin(x*1.9) + 1.8*np.sin(y*1.6) +
            4*np.cos((x/n)*math.tau*5 + .3*np.cos(y/n*math.tau)))
    pixels=np.array([220,208,175])+fabric[...,None]*[1,.94,.78]
    cloth=Image.fromarray(np.uint8(np.clip(pixels,0,255)))
    ink=ImageDraw.Draw(cloth,'RGBA')
    # Normalised drawing in physical sail space; the rig geometry clips to the luff.
    def line(points,fill,w):
        ink.line([(int(a*n),int((1-b)*n)) for a,b in points],fill=fill,width=w,joint='curve')
    def polygon(points,fill):
        ink.polygon([(int(a*n),int((1-b)*n)) for a,b in points],fill)
    for z in [.10,.30,.50,.70,.90]:
        line([(0,z),(1,z)],(116,102,77,64),3)
        for k in range(100):
            line([(k*.012,z+.004),(k*.012+.004,z+.004)],(251,235,190,140),2)
    # Reinforced corners, dark blue foot, and a clipped golden horizon.
    polygon([(0,0),(1,0),(.91,.088),(0,.088)],(31,85,97,255))
    line([(0,.072),(1,.072)],(209,158,84,255),8)
    polygon([(0,.0),(.14,0),(0,.18)],(40,95,102,255))
    polygon([(1,0),(.80,0),(.84,.16)],(41,89,99,255))
    polygon([(0,1),(0,.72),(.10,.83)],(46,102,105,255))
    # Original mark: a golden seed carried by two asymmetrical wind vanes.
    cx,cy,s=.315,.405,.215
    def motif(points):return [(cx+a*s,cy+b*s) for a,b in points]
    blue=(33,88,100,255); sea=(68,128,129,255); ochre=(177,117,55,255)
    for sign in [-1,1]:
        polygon(motif([(sign*.12,.18),(sign*.88,.58),(sign*.54,.02),(sign*.18,-.18)]),blue)
        polygon(motif([(sign*.20,-.24),(sign*.75,.00),(sign*.41,-.38),(sign*.14,-.56)]),sea)
    polygon(motif([(0,1.04),(.16,.06),(0,-.86),(-.16,.06)]),ochre)
    polygon(motif([(0,.55),(.075,.07),(0,-.29),(-.075,.07)]),(246,218,149,255))
    for j in range(3):
        q=.049-j*.011;py=-.96-j*.15
        polygon(motif([(0,py+q),(q,py),(0,py-q),(-q,py)]),blue)
    cloth.save(HERE/'sailmakers-mark.jpg',quality=94,subsampling=0,optimize=True)


def chart():
    # A folded survey of a fictional coast. There are no course numbers on it.
    rng=np.random.default_rng(71381)
    w,h=768,448
    y,x=np.mgrid[:h,:w]
    grain=rng.normal(0,2.1,(h,w)) + 1.8*np.sin(x*.019+y*.013)
    age=(np.maximum(0,1-np.minimum(x,w-x)/31)+np.maximum(0,1-np.minimum(y,h-y)/24))*5
    paper=Image.fromarray(np.uint8(np.clip(np.array([200,187,149])+(grain-age)[...,None],0,255)))
    ink=ImageDraw.Draw(paper,'RGBA')
    for s in [11,15]:
        ink.rectangle((s,s,w-s-1,h-s-1),outline=(104,100,77,162),width=2)
    ink.line([(w//2,13),(w//2,h-14)],fill=(120,112,86,93),width=3)
    ink.line([(12,h//2),(w-14,h//2)],fill=(114,106,83,60),width=2)
    for cx,cy,rx,ry in [(150,104,92,63),(288,250,52,36),(470,83,110,51),(630,288,84,77)]:
        points=[]
        for i in range(121):
            a=i*math.tau/120;d=1+.17*math.sin(3*a+.8)+.16*math.sin(5*a)+.061*math.cos(12*a+.2)
            points.append((cx+rx*d*math.cos(a),cy+ry*d*math.sin(a)))
        for scale in [1.12,1.07]:
            ink.line([(cx+(px-cx)*scale,cy+(py-cy)*scale) for px,py in points],fill=(85,118,118,120),width=2)
        ink.polygon(points,fill=(159,154,110,202),outline=(86,98,82,255))
        for sc in [.78,.64,.49]:
            ink.line([(cx+(px-cx)*sc,cy+(py-cy)*sc) for px,py in points],fill=(116,115,79,116),width=2)
    for i in range(16):
        a=i*math.pi/8;cx,cy=165,337
        r=35 if i%2==0 else 14
        ink.line((cx,cy,cx+math.sin(a)*r,cy+math.cos(a)*r),fill=(90,100,89,210),width=3)
    ink.ellipse((141,313,189,361),outline=(118,111,84,210),width=2)
    paper.save(HERE/'survey-chart.jpg',quality=91,subsampling=0,optimize=True)


def smooth(t):
    return t*t*(3-2*t)


def field(x,y,z,seed=0):
    a,b,c=(np.floor(v).astype(np.int32) for v in (x,y,z))
    fx,fy,fz=(smooth(v-i) for v,i in ((x,a),(y,b),(z,c)))
    def h(i,j,k):
        # Periodic, deterministic value noise without a pole or meridian seam.
        v=(i*73856093 ^ j*19349663 ^ k*83492791 ^ seed).astype(np.uint32)
        v ^= v >> 16
        v *= np.uint32(0x7feb352d)
        v ^= v >> 15
        return (v & 65535).astype(np.float32)/65535
    def lerp(a,b,t):return a+(b-a)*t
    return lerp(lerp(lerp(h(a,b,c),h(a+1,b,c),fx),lerp(h(a,b+1,c),h(a+1,b+1,c),fx),fy),
                lerp(lerp(h(a,b,c+1),h(a+1,b,c+1),fx),lerp(h(a,b+1,c+1),h(a+1,b+1,c+1),fx),fy),fz)


def turbulence(x,y,z,seed,octaves):
    value=0
    for i in range(octaves):
        value += (field(x,y,z,seed+i*101)-.5)*(.53**i)
        x,y,z=y*2.03+17,z*2.03+31,x*2.03+9
    return value


def spherical(w,h):
    y,x=np.mgrid[:h,:w].astype(np.float32)
    lon=(x+.5)/w*math.tau-math.pi
    lat=math.pi/2-(y+.5)/h*math.pi
    return np.cos(lat)*np.cos(lon),np.sin(lat),np.cos(lat)*np.sin(lon)


def sky():
    rng=np.random.default_rng(71617)
    w,h=2048,1024
    x,y,z=spherical(w,h)
    bend=turbulence(x*2.5,y*2.5,z*2.5,32,4)
    dust=turbulence(x*6+2*bend,y*6+1.3*bend,z*6,14,6)
    detail=turbulence(x*20,y*20,z*20,53,4)
    # A narrow, tilted river of stars splitting around a dark dust lane.
    axis=y+.42*x+.13*z+.22*bend+.10*np.sin(4*z)
    band=np.exp(-((axis+.035)/.24)**2)
    width=np.exp(-(axis/.70)**2)
    lane=np.exp(-((axis+.13*dust+.04)/.057)**2)
    veil=np.maximum(0,.47+.71*dust+.20*detail)**1.6*band
    warmth=np.clip(.5 + .65*x - .24*z,0,1)
    palette=np.array([48,117,127])+(np.array([153,89,68])-np.array([48,117,127]))*warmth[...,None]
    sky=np.array([12,21,39]) + width[...,None]*[7,11,20]
    sky+=veil[...,None]*palette*(1-.60*lane[...,None])
    edge=np.exp(-((np.abs(axis+.14*dust+.048)-.075)/.034)**2)*np.maximum(0, .6+dust)
    sky+=edge[...,None]*(.15+.65*np.maximum(0,detail[...,None]))*palette
    sky+=np.maximum(0,detail+.16)[...,None]*width[...,None]*[9,11,14]
    img=Image.fromarray(np.uint8(np.clip(sky,0,255)))
    specks=ImageDraw.Draw(img,'RGBA')
    for _ in range(19000):
        u=rng.random();v=math.acos(rng.uniform(-1,1))/math.pi
        ix,iy=min(w-1,int(u*w)),min(h-1,int(v*h))
        if rng.random()>.10+.74*band[iy,ix]:continue
        alpha=int(rng.uniform(18,100));specks.point((ix,iy),fill=(186,208,221,alpha))
    img.save(SKY/'pilgrim-nebula.jpg',quality=92,subsampling=0,optimize=True)


def planet():
    # Colour, relief and cloud banks painted in 3-D direction space, then baked.
    # The cloud sheet drifts independently in the game.
    x,y,z=spherical(1536,768)
    broad=turbulence(x*2.2,y*2.7,z*2.2,762,6)
    warp=turbulence(x*3,y*3,z*3,122,3)
    detail=turbulence(x*11+warp*1.6,y*11,z*11,98,5)
    height=broad+.15*detail
    h=np.clip((height+.034)*3,0,1)
    sea=np.array([24,67,96])+np.clip((height+.31)*3,0,1)[...,None]*[14,46,36]
    land=np.array([100,135,101])+h[...,None]*[56,23,0]
    mountain=np.clip(.75-2.4*np.abs(detail),0,1)*np.clip((height-.045)*5,0,1)
    land+=mountain[...,None]*[49,39,37]
    relief=np.clip((height-np.roll(height,2,axis=1))*170,-12,15)
    land+=relief[...,None]*[1,.91,.76]
    beach=np.exp(-((height-.008)/.020)**2)
    land+=beach[...,None]*[44,28,6]
    shore=np.clip((height+.004)/.015,0,1)[...,None]
    terrain=sea*(1-shore)+land*shore
    ice=np.clip((np.abs(y)+.10*height+.06*detail-.87)/.13,0,1)[...,None]
    terrain=terrain*(1-ice)+np.array([203,221,217])*ice
    save_rgb(terrain,SKY/'mumu-orbit.jpg',92)
    # Broad fronts turn around a latitude-dependent flow. Fine breaks retain oceans.
    ang=.67*y+.33*np.sin(4*y)+.33*warp
    cx=x*np.cos(ang)-z*np.sin(ang);cz=x*np.sin(ang)+z*np.cos(ang)
    bands=turbulence(5.2*cx,8.3*y,5.2*cz,331,6)
    cirrus=turbulence(11*cx+2*bands,17*y,11*cz,21,4)
    cloud=np.clip((bands+.27*cirrus-.035)*3.1,0,1)
    Image.fromarray(np.uint8(cloud*255)).save(SKY/'mumu-clouds.jpg',quality=91,optimize=True)


if __name__=='__main__':
    timber()
    sailcloth()
    chart()
    sky()
    planet()
