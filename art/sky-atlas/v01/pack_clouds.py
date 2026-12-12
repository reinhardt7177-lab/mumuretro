"""Pack the equirectangular Blender bake to the elevation band used by the sky dome."""
from pathlib import Path
from PIL import Image
import sys

root = Path(__file__).resolve().parents[3]
source = Path(sys.argv[1]) if len(sys.argv)>1 else root/'tmp/graphics-20261203/cloud-master.png'
image = Image.open(source).convert('RGBA')
w,h=image.size
band=image.crop((0,round(h/6),w,h//2))
out=root/'assets/sky/afternoon-clouds.webp'
out.parent.mkdir(exist_ok=True)
band.save(out,'WEBP',quality=93,method=6,exact=True)
print('Packed',band.size,out.stat().st_size)
