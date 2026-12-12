"""Original cut-paper-style leaf sprays for the 4×4 woodland card atlas."""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


root=Path(__file__).resolve().parents[3]
dest=root/'assets/textures/fieldwork-canopy-v01.png'
cell=128
supersample=3
atlas=Image.new('RGBA',(cell*4,cell*4))


def spray(seed):
    rng=random.Random(seed)
    resolution=cell*supersample
    img=Image.new('RGBA',(resolution,resolution))
    draw=ImageDraw.Draw(img)
    def pixels(points):
        return [(round(x*resolution),round(y*resolution)) for x,y in points]
    def line(a,b,col,width):
        draw.line(pixels([a,b]),fill=col,width=max(1,round(width*resolution)))
    def polygon(points,col):
        draw.polygon(pixels(points),fill=col)
    direction=rng.choice([-1,1])
    arc=rng.uniform(.053,.14)*direction
    def branch(t):
        return np.array([.50+arc*math.sin(t*2.4)-arc*t*.32,.95-t*.83])
    for j in range(13):
        a,b=branch(j/13),branch((j+1)/13)
        line(a,b,(146,145,116,255),.016*(1-j/17))
    def leaf(base,tip,width,hue):
        axis=tip-base
        side=np.array([-axis[1],axis[0]])/np.linalg.norm(axis)
        bend=rng.uniform(-.21,.21)*width
        mid=[];left=[];right=[]
        for j in range(15):
            t=j/14
            central=base+axis*t+side*bend*math.sin(math.pi*t)
            wide=math.sin(math.pi*t)**.8*(1.05-.21*t)
            serration=.85 if j%2 else 1.
            mid.append(central)
            left.append(central-side*width*wide*serration)
            right.append(central+side*width*wide*(1-.085*(j%2)))
        def tone(d): return tuple(max(0,min(255,round(c+d))) for c in hue)+(255,)
        polygon(left+list(reversed(mid)),tone(-4))
        polygon(mid+list(reversed(right)),tone(9))
        line(mid[1],mid[9],tone(18),.004)
        for j in (5,8):
            line(mid[j-1],(left[j+1]*.75+mid[j+1]*.25),tone(4),.0025)
    for side in [-1,1]:
        n=rng.choice([4,5])
        for j in range(n):
            t=(j+.62)/n*.78 + (0.028 if side==1 else 0)+rng.uniform(-.026,.026)
            stem=branch(t)
            stem_end=stem+np.array([side*(.049+rng.random()*.028),-.025-rng.random()*.03])
            line(stem,stem_end,(154,155,126,255),.009)
            length=rng.uniform(.23,.34)*(1-.14*t)
            angle=rng.uniform(.32,.84)
            tip=stem_end+np.array([side*length*math.cos(angle),-length*math.sin(angle)])
            light=rng.randint(-14,15)
            hue=(203+light,209+light,174+light)
            leaf(stem_end,tip,rng.uniform(.049,.078),hue)
    leaf(branch(.88),np.array([branch(1)[0]+rng.uniform(-.048,.048),.058]),.047,(215,219,183))
    return img.resize((cell,cell),Image.Resampling.LANCZOS)


for row in range(4):
    for col in range(4):
        atlas.paste(spray(1729+row*4+col),(col*cell,row*cell))

# Fill unused RGB close to the alpha edge. Transparent pixels keep zero
# coverage; their pigments prevent black fringes in trilinear mip sampling.
rgba=np.asarray(atlas).copy()
rgb=rgba[:,:,:3].astype(float)
filled=rgba[:,:,3]>0
for _ in range(6):
    cols=np.zeros_like(rgb);weights=np.zeros(filled.shape)
    for ax,off in ((0,1),(0,-1),(1,1),(1,-1)):
        valid=np.roll(filled,off,axis=ax)
        cols+=np.roll(rgb,off,axis=ax)*valid[:,:,None]
        weights+=valid
    add=(~filled)&(weights>0)
    rgb[add]=cols[add]/weights[add,None]
    filled|=add
rgba[:,:,:3]=np.uint8(rgb)
Image.fromarray(rgba).save(dest,optimize=True)
print('Masked leaf coverage',round(float(np.mean(rgba[:,:,3]>114)),4))
