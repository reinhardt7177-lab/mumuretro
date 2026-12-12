from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[3]
for source,name,pixels in [('parcel-letter','parcel-letter',600),('field-notebook','notebook-icon',120)]:
    img=Image.open(root/'tmp/graphics-20261203'/(source+'.png')).convert('RGBA')
    img.thumbnail((pixels,pixels),Image.Resampling.LANCZOS)
    img.save(root/'assets/ui'/(name+'.webp'),'WEBP',quality=94,method=6)
