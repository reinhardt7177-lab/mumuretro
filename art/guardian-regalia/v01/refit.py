"""Re-measure the owl and fox after the first four-angle proof.
Blender -P refit.py -- path/to/blender-character/scripts shadow [sift]
"""
import bpy,sys,runpy,json,shutil,os
from pathlib import Path
import numpy as np
S,*names=sys.argv[sys.argv.index('--')+1:]
sys.path.insert(0,S)
import fit,picture
A=Path(__file__).resolve().parent
for name in names:
    source=A/name
    target=A/'recheck'/name
    target.mkdir(exist_ok=True,parents=True)
    os.chdir(target)
    cfg=json.loads((source/'marks.json').read_text())
    vs=cfg['views']
    for v in vs.values():
        shutil.copyfile(source/v['file'],target/v['file'])
    front=vs['front'];profile=vs['left']
    x0,y0,l0,z0=(46,3,127,1) if name=='shadow' else (506,3,596,2)
    def anchor(key,x,y,depth,sy,right=None):
        front['points'][key]=[x-x0,y-y0]
        cfg['xyz'][key]=[x-x0,depth-l0,y-y0]
        if sy is not None:profile['points'][key]=[depth-l0,sy-z0]
        if right:vs['right']['points'][key]=[right[0]-(97 if name=='shadow' else 521),right[1]-1]
    def tracks(tag,rows,pair=False):
        p=next((p for p in cfg['parts'] if p['name']==tag),None)
        if p is None:
            p=dict(name=tag,group='enamel',pair=pair,snap=2,segments=18,mirror_axis=cfg['origin'][0])
            cfg['parts'].append(p)
        p['rows']=[[h-y0,a-x0,b-x0,c-l0,d-l0] for h,a,b,c,d in rows]
    if name=='shadow':
        # Left eye sits on the near cheek. The beak is the forward extent,
        # not the entire face. Separately constrain each side of the mask.
        anchor('iris_r',307,135,210,141)
        anchor('iris_l',235,135,210,None,(324,138))
        anchor('bill',271,149,174,153,(367,149))
        anchor('disc',272,283,160,279,(376,279))
        anchor('crest_stone',271,77,198,76,(341,79))
        tracks('owl_mask',[(46,260,282,249,259),(54,234,308,220,284),(83,190,352,199,305),
              (116,176,366,198,326),(141,171,371,202,331),(160,174,368,193,343),(176,178,364,195,349),(192,248,294,239,289)])
        tracks('wing',[(170,153,205,229,289),(178,127,213,220,328),(212,93,218,204,353),
              (224,66,214,197,369),(234,77,210,207,362),(242,104,201,213,370),(269,86,196,222,384),
              (302,84,193,231,395),(331,86,191,233,402),(353,111,182,237,407),(393,120,159,265,407),(420,131,138,277,294)],True)
        tracks('gem',[(332,91,96,246,254),(364,87,100,238,258),(385,93,95,243,250)],True)
        tracks('tassel',[(112,177,185,271,284),(137,160,182,265,298),(154,158,166,268,285)],True)
    else:
        anchor('iris_r',801,138,679,130)
        anchor('iris_l',735,138,679,None,(816,130))
        anchor('snout',768,157,629,150,(866,151))
        anchor('sieve',768,282,637,280,(859,277))
        anchor('gem',768,104,658,99,(835,104))
        tracks('fur',[(44,759,777,694,713),(71,698,838,682,762),(93,676,860,670,776),
            (131,682,854,676,777),(158,668,868,650,778),(183,712,824,683,758),
            (215,690,846,668,772),(320,666,870,654,799),(391,667,869,659,796),(418,745,791,694,754)])
        tracks('tail0',[(137,592,620,840,875),(148,576,638,827,900),(164,569,650,806,911),
             (180,602,663,796,887),(214,582,656,783,890),(250,578,666,764,863),(298,613,700,745,822),(360,616,712,713,781)],True)
        tracks('tail1',[(225,539,555,886,921),(240,528,546,868,929),(255,523,570,827,923),(286,519,637,799,931),
             (324,527,670,752,931),(364,557,692,727,901),(385,622,698,735,848)],True)
    front['priority']=1.8
    # Retain all original marks and compare against the same drawings.
    path=target/'marks.json';path.write_text(json.dumps(cfg,indent=1),encoding='utf8')
    fit.run(path,target/'base.blend')
    (target/'masks').mkdir(exist_ok=True)
    sys.argv=['blender','--','marks.json','base.blend','result.blend','1024','masks']
    runpy.run_path(str(Path(S)/'paint.py'),run_name='__main__')
    sys.argv=['blender','--','marks.json','result.glb','proof']
    runpy.run_path(str(Path(S)/'grade.py'),run_name='__main__')
