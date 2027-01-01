// Input is the uncompressed, non-interleaved Blender export from lamps.py.
// Preserve metric floats, compress only the two unit-range attributes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {compactPaintedGLB} from './compact-painted-glb.mjs';
const pack=process.argv[2]||'reed';
assert.ok(['reed','coast','wild','voyage','hall'].includes(pack));
const folder=pack==='reed'?'assets/models/fog-harbor':'assets/models/planet-craft';
const glb=compactPaintedGLB(fs.readFileSync('tmp/fog-foundry/'+pack+'.glb'));
fs.mkdirSync(folder,{recursive:true});
fs.writeFileSync(folder+'/'+pack+'.glb',glb);
console.log(pack+'.glb',glb.length,'bytes');
