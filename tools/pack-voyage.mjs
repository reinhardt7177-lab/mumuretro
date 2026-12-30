// node tools/pack-voyage.mjs [--check]
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {voyageModels,voyagePack} from '../src/v2/voyagePacks.js';

const root=new URL('../',import.meta.url),out=new URL('assets/v2/voyage/',root);
const check=process.argv.includes('--check');
const files=voyageModels.map(voyagePack);
assert.equal(new Set(files).size,files.length);
if(!check)mkdirSync(out,{recursive:true});
let before=0,after=0;
for(const file of voyageModels){
 const original=readFileSync(new URL(file,root)),target=new URL(voyagePack(file),root);
 assert.equal(original.toString('ascii',0,4),'glTF',file);
 assert.equal(original.readUInt32LE(8),original.length,file);
 const gltf=JSON.parse(original.toString('utf8',20,20+original.readUInt32LE(12)));
 for(const list of [gltf.images,gltf.buffers])assert(!(list||[]).some(v=>v.uri&&!v.uri.startsWith('data:')),file+' external dependency');
 const stream=check?readFileSync(target):gzipSync(original,{level:8});
 assert(gunzipSync(stream).equals(original),'Mismatch '+file);
 assert(stream.length<original.length*.82,'Too little saved '+file);
 if(!check)writeFileSync(target,stream);
 before+=original.length;after+=stream.length;
}
assert.deepEqual(readdirSync(out).filter(f=>f.endsWith('.bin')).sort(),files.map(f=>f.split('/').pop()).sort());
assert(after<before*.49,'Voyage transfer budget');
console.log('PASS',files.length,'lossless voyage packs',before,'→',after,'bytes');
