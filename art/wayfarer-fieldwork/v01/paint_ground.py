"""Paint a repeatable, non-color detail atlas for soil, grass litter and rock."""
from pathlib import Path
import math
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


SIZE = 512
rng = np.random.default_rng(741103)
brush = random.Random(1203)
y, x = np.mgrid[0:SIZE, 0:SIZE]


def lattice(nx, ny, shear=0):
    grid = rng.uniform(-1, 1, (ny,nx))
    u, v = x/SIZE*nx + y/SIZE*shear, y/SIZE*ny
    iu, iv = np.floor(u).astype(int), np.floor(v).astype(int)
    a, b = u-iu, v-iv
    a, b = a*a*(3-2*a), b*b*(3-2*b)
    top = grid[iv%ny,iu%nx]*(1-a) + grid[iv%ny,(iu+1)%nx]*a
    bottom = grid[(iv+1)%ny,iu%nx]*(1-a) + grid[(iv+1)%ny,(iu+1)%nx]*a
    return top*(1-b) + bottom*b


def wrap_polygon(draw, shape, tone):
    left = min(p[0] for p in shape)
    top = min(p[1] for p in shape)
    right = max(p[0] for p in shape)
    bottom = max(p[1] for p in shape)
    dx = [0] + ([SIZE] if left < 0 else []) + ([-SIZE] if right >= SIZE else [])
    dy = [0] + ([SIZE] if top < 0 else []) + ([-SIZE] if bottom >= SIZE else [])
    for a in dx:
        for b in dy:
            draw.polygon([(p+a,q+b) for p,q in shape],fill=tone)


grain = 128 + 32*lattice(4,5) + 27*lattice(13,16,3) + 14*lattice(42,55,4) + 8*lattice(103,120,20)
gravel = Image.new('L',(SIZE,SIZE),128)
litter = Image.new('L',(SIZE,SIZE),128)
g,b = ImageDraw.Draw(gravel), ImageDraw.Draw(litter)
for _ in range(680):
    px,py = brush.uniform(0,SIZE), brush.uniform(0,SIZE)
    rw,rh = brush.uniform(1.3,5.6),brush.uniform(.85,3.2)
    a = brush.uniform(0,math.tau)
    axis, cross = np.array([math.cos(a),math.sin(a)]),np.array([-math.sin(a),math.cos(a)])
    shape = []
    for j in range(6):
        u=j*math.pi/3
        shape.append(np.array([px,py])+axis*(math.cos(u)*rw*brush.uniform(.75,1.15))+cross*(math.sin(u)*rh))
    wrap_polygon(g,[p+np.array([.7,1.1]) for p in shape],brush.randint(55,91))
    wrap_polygon(g,shape,brush.randint(149,193))
    wrap_polygon(g,[shape[0],shape[1],shape[2],np.array([px+.2,py])],brush.randint(182,226))
for _ in range(1300):
    px,py = brush.uniform(0,SIZE),brush.uniform(0,SIZE)
    a=.45+brush.uniform(-1.05,1.05)
    axis=np.array([math.cos(a),math.sin(a)])
    base=np.array([px,py])
    width,size=brush.uniform(.5,1.3),brush.uniform(2,12)
    side=np.array([-axis[1],axis[0]])*width
    wrap_polygon(b,[base,base+axis*size*.6+side,base+axis*size,base+axis*size*.43-side*.15],brush.randint(50,218))
red=Image.fromarray(np.clip(grain,0,255).astype('uint8'))
tile=Image.merge('RGB',(red,gravel.filter(ImageFilter.GaussianBlur(.35)),litter.filter(ImageFilter.GaussianBlur(.28))))
root=Path(__file__).resolve().parents[3]
dest=root/'assets/textures/fieldwork-ground-v01.png'
dest.parent.mkdir(parents=True,exist_ok=True)
tile.save(dest,optimize=True)

# Vertical fissures fork around slow-growing islands of paler bark. All the
# underlying lattices use periodic coordinates, including their distortions.
warp = 10*lattice(4,4)+6*lattice(10,6)+1.8*lattice(30,14)
xb = (x+warp)/SIZE
barkgrain=.5+.5*np.sin(2*math.pi*(xb*22 + .43*lattice(7,4)))
open_fissures=np.clip((barkgrain-.74)/.24,0,1)**1.7 * np.clip(.53+.88*lattice(13,6),0,1)
scales = lattice(17,8)+.42*lattice(53,17)+.24*lattice(38,86)
fissure_lip = np.roll(open_fissures,-2,1)*(1-open_fissures)
marks= 19*scales + 11*lattice(5,6) + 10*fissure_lip - 60*open_fissures
lichen = np.clip((lattice(22,27)+.45*lattice(67,73)-.60)/.45,0,1)
bark=np.stack([166+marks+lichen*11,141+marks*.88+lichen*18,113+marks*.75+lichen*16],axis=2)
bark=np.clip(bark,0,255).astype('uint8')
Image.fromarray(bark).save(root/'assets/textures/fieldwork-bark-v01.jpg',quality=89,subsampling=0)
