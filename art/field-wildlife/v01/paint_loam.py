"""Neutral mineral grain for the vertex-painted soil. No source photography."""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw

dest=Path(__file__).resolve().parent/'field-loam-grain.jpg'
rng=np.random.default_rng(491)
n=640
def grain(scale):
    # Interpolate a periodic random lattice to make seamless metre-scale data.
    field=rng.normal(0,1,(scale,scale))
    x=np.arange(n)*scale/n;i=x.astype(int);frac=x-i;t=frac*frac*(3-2*frac)
    a=field[i[:,None],i];b=field[i[:,None],(i+1)%scale]
    c=field[(i[:,None]+1)%scale,i];d=field[(i[:,None]+1)%scale,(i+1)%scale]
    return ((1-t[None,:])*a+t[None,:]*b)*(1-t[:,None])+((1-t[None,:])*c+t[None,:]*d)*t[:,None]
bright=236+4.5*grain(5)+3.9*grain(20)+5.0*grain(55)+3.5*grain(160)+rng.normal(0,2.3,(n,n))
pixels=np.uint8(np.clip(bright[...,None]*np.array([1.005,1.0,.982]),0,255))
img=Image.fromarray(pixels);draw=ImageDraw.Draw(img,'RGBA')
for i in range(4100):
    x,y=rng.integers(0,n,2)
    rad=.65+rng.power(.57)*2.6
    ang=rng.uniform(0,2*math.pi)
    line=(x,y,x+math.cos(ang)*rad,y+math.sin(ang)*rad)
    draw.line(line,fill=(107,103,89,int(rng.uniform(18,74))),width=1 if rad<2.4 else 2)
    if rad>1.7:draw.point((round(x+1),round(y-1)),fill=(255,254,247,95))
for i in range(133):
    x,y=rng.integers(9,n-9,2);r=rng.uniform(3,9);a=rng.uniform(-2,2)
    draw.line((x,y,x+r*.47*math.cos(a+.23),y+r*.47*math.sin(a+.23),x+r*math.cos(a),y+r*math.sin(a)),
              fill=(144,127,98,int(rng.uniform(30,70))),width=1)
draw.rectangle((0,0,12,12),fill=(255,255,255,255))
img.save(dest,quality=92,subsampling=0,optimize=True)
