"""Frame the flying carp alone using the character workshop's eight-view rig."""
from pathlib import Path
import bpy, runpy, sys
base=Path(__file__).resolve().parent
root=base.parents[2]
out=root/'reports/2026-12-30/sky-current'
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(base/'wind.blend'),use_scripts=False)
bpy.data.objects.remove(bpy.data.objects['WindBell'],do_unlink=True)
solo=out/'carp-proof.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(solo))
sys.argv=['blender','--',str(solo),str(out/'carp-angles.png'),'3.85','0.05','214']
runpy.run_path(str(root/'art/recovered-2026-12-29/character-skill-1227/blender-character/scripts/sheet.py'))
