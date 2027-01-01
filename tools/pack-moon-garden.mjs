// Run art/shrine-vistas/garden.py first. No other vistas are replaced.
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {compactPaintedGLB} from './compact-painted-glb.mjs';
// Zopfli is an offline encoder only. Browsers still receive a standard gzip
// stream and a byte-identical GLB, including all painted vertex colours.
const encode=`
import sys
sys.path.insert(0, 'tmp/shrine-garden/encoder')
import zopfli.gzip
sys.stdout.buffer.write(zopfli.gzip.compress(sys.stdin.buffer.read(),numiterations=3))
`;
function compress(glb){
  const result=spawnSync(process.env.PYTHON||'python',['-B','-s','-c',encode],
    {input:glb,maxBuffer:8*1024*1024,windowsHide:true});
  if(result.error)throw result.error;
  if(result.status!==0)throw Error('See art/shrine-vistas/README.md for the offline encoder.\n'+result.stderr);
  assert.ok(gunzipSync(result.stdout).equals(glb),'changed GLB payload');
  return result.stdout;
}
const ids=['shadow','sift','water','strata'];
const names=process.argv.slice(2);
const batch=(names.length?names:ids).map(id=>{
  assert.ok(ids.includes(id));
  const stem='vista-'+id;
  const glb=compactPaintedGLB(fs.readFileSync('tmp/shrine-garden/'+stem+'.glb'),{keepGlaze:true,grid:4096});
  const pack=compress(glb);
  console.log(stem,glb.length,pack.length);
  assert.ok(pack.length<800*1024,'scenery transfer budget');
  return {stem,glb,pack};
});
for(const {stem,glb,pack} of batch){
  fs.writeFileSync('assets/models/shrine-vistas/'+stem+'.glb',glb);
  fs.writeFileSync('assets/v2/rooms/'+stem+'.bin',pack);
}
