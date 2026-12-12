"""Resize the transparent navigation instrument for the start screen."""
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[3]
img=Image.open(root/'tmp/graphics-20261203/navigation-rose.png').convert('RGBA')
img.thumbnail((256,256),Image.Resampling.LANCZOS)
img.save(root/'assets/ui/navigation-rose.webp','WEBP',quality=95,method=6)
