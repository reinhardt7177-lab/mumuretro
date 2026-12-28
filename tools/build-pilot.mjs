// Rebuild in a fresh folder. Replacing a checked-in model is a separate step.
import {existsSync, mkdirSync, mkdtempSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const standard='C:/Program Files/Blender Foundation/Blender 5.2/blender.exe';
const blender=process.env.BLENDER||(existsSync(standard)?standard:'blender');
const fitting=join(root,'art/sky-navigator/v04/fitting-wip');
for(const name of ['marks.json','model.json','result.blend','haired.blend']){
  if(!existsSync(join(fitting,name)))throw Error('Missing fitting input '+name);
}
const tmp=join(root,'tmp');
mkdirSync(tmp,{recursive:true});
const stage=mkdtempSync(join(tmp,'pilot-v04-'));
const pilot=join(stage,'web.glb'),arms=join(stage,'armory.glb'),poses=join(stage,'poses.json');
console.log('Staging',stage);
function run(cmd,args){
  const child=spawnSync(cmd,args,{stdio:'inherit',cwd:root,windowsHide:true,
    env:{...process.env,PYTHONDONTWRITEBYTECODE:'1',OPENBLAS_NUM_THREADS:'2',OMP_NUM_THREADS:'2'}});
  if(child.error)throw child.error;
  if(child.status!==0)throw Error('Failed '+args.join(' '));
}
function render(script,...args){
  run(blender,['-b','--factory-startup','--disable-autoexec','-t','4','--python-exit-code','1',
    '--python-expr','import sys;sys.dont_write_bytecode=True','-P','tools/'+script,'--',...args]);
}
function node(tool,...args){run(process.execPath,['tools/'+tool,...args])}
render('blender/rig_navigator_v04.py',fitting,stage);
node('pack-navigator.mjs',join(stage,'navigator-v04.glb'),pilot);
node('check-pilot-rig.mjs',pilot);
node('check-pilot-lids.mjs',pilot,'--sweep');
render('build-armory.py',stage);
node('check-pilot-fittings.mjs',pilot,arms);
node('export-pilot-poses.mjs',pilot,arms,poses);
render('blender/navigator_studio.py',stage,poses);
const pictures=process.argv.includes('--render')?[join(stage,'portraits'),'1080','24']:[];
render('blender/check_navigator_studio.py',join(stage,'sky-navigator-studio-v04.blend'),...pictures);
console.log('Verified candidate',stage);
