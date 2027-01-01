// Run immediately after export_reserve.py. Retain all Blender pivots and material colours.
import {compactPaintedGLB} from './compact-painted-glb.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const folder=new URL('../assets/v2/reserve/',import.meta.url);
for(const key of ['coast','wild','hall','voyage','frostmane']){
 const file=new URL(key+'.bin',folder),raw=readFileSync(file);
 const info=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
 if(!info.extensionsUsed?.includes('KHR_mesh_quantization'))writeFileSync(file,compactPaintedGLB(raw));
 if(key==='frostmane')continue;
 const full=readFileSync(new URL('../../models/planet-craft/'+key+'.glb',folder));
 writeFileSync(new URL(key+'.pack',folder),gzipSync(full,{level:9}));
}
const pilot=new URL('../../characters/sky-navigator/',folder);
for(const name of ['action-contract-v01.json','motions-v01.json','actions-v01.glb']){
 const bytes=readFileSync(new URL(name,pilot));
 writeFileSync(new URL(name.split('.')[0]+'.bin',folder),bytes);
}
