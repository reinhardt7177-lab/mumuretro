"""Scale the transparent Blender plates to the notebook's display density."""
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parents[3]
source=root/'tmp/graphics-20261203/specimen-renders'
dest=root/'assets/ui/specimens';dest.mkdir(exist_ok=True)
for name in ('fruit','mushroom','herb','salt','meat'):
    img=Image.open(source/(name+'.png')).convert('RGBA')
    img.thumbnail((192,192),Image.Resampling.LANCZOS)
    img.save(dest/(name+'.webp'),'WEBP',quality=94,method=6)
