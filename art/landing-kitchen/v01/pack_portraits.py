"""Downsample the transparent Blender renders for the in-game notebook."""
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parents[3]
source=root/'tmp/graphics-20261203/kitchen/portraits'
assets=root/'assets/ui/meals'
assets.mkdir(parents=True,exist_ok=True)
for key in ('stew_rabbit','roast_deer','porridge_chicken','braise_boar','soup_forest','legend'):
    with Image.open(source/(key+'.png')) as original:
        assert original.mode=='RGBA' and original.size==(384,384)
        icon=original.resize((192,192),Image.Resampling.LANCZOS)
        icon.save(assets/(key+'.webp'),'WEBP',quality=94,method=6)
