// node tools/pack-shrine-models.mjs             build the shipping packs
// node tools/pack-shrine-models.mjs --check     verify decoded payloads
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {roomPacks,packName} from '../src/v2/roomPacks.js';

const input=new URL('../assets/models/',import.meta.url),out=new URL('../assets/v2/rooms/',import.meta.url);
const check=process.argv.includes('--check');
assert.equal(new Set(roomPacks.map(packName)).size,roomPacks.length);
if(!check)mkdirSync(out,{recursive:true});
const pad=n=>(4-n%4)%4;
function parse(raw){
 assert.equal(raw.toString('ascii',0,4),'glTF');assert.equal(raw.readUInt32LE(8),raw.length);
 const n=raw.readUInt32LE(12);
 const model=JSON.parse(raw.subarray(20,20+n));
 return {model,body:raw.subarray(28+n)};
}
function glb(model,bin){
 const json=Buffer.from(JSON.stringify(model));
 const chunk=(type,b,fill=0)=>{
   const n=b.length+pad(b.length),buf=Buffer.alloc(n+8,fill);
   buf.writeUInt32LE(n);buf.write(type,4,4,'ascii');b.copy(buf,8);return buf;
 };
 const raw=Buffer.concat([Buffer.alloc(12),chunk('JSON',json,32),chunk('BIN\0',bin)]);
 raw.write('glTF');raw.writeUInt32LE(2,4);raw.writeUInt32LE(raw.length,8);
 return raw;
}
function coastDeity(original){
 const {model,body}=parse(original);
 // templeLight.js uses the base map and vertex normals. Its Lambert coat
 // never samples the PBR-only normal, occlusion or roughness images.
 {
   const [m]=model.materials;
   assert.equal(model.materials.length,1);
   assert.equal(m.pbrMetallicRoughness.baseColorTexture.index,0);
   assert.equal(model.textures[0].source,0);assert.equal(model.images[0].bufferView,0);
   assert.deepEqual(model.images.slice(1).map(i=>i.bufferView),[1,2]);
   delete m.normalTexture;delete m.occlusionTexture;
   delete m.pbrMetallicRoughness.metallicRoughnessTexture;
   model.textures.length=1;model.images.length=1;
   model.bufferViews.splice(1,2);
   for(const a of model.accessors){assert(a.bufferView>2);a.bufferView-=2}
 }
 const chunks=[],originals=[];
 let total=0;
 for(const v of model.bufferViews){
   assert.equal(v.buffer,0);
   const bytes=body.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
   assert.equal(bytes.length,v.byteLength);
   originals.push(bytes);chunks.push(bytes,Buffer.alloc(pad(bytes.length)));
   v.byteOffset=total;total+=bytes.length+pad(bytes.length);
 }
 model.buffers[0].byteLength=total;
 const raw=glb(model,Buffer.concat(chunks)),decoded=parse(raw);
 // Check positions, indices, UVs, normals and the base image byte for byte.
 for(const [i,v] of decoded.model.bufferViews.entries()){
   const bytes=decoded.body.subarray(v.byteOffset,v.byteOffset+v.byteLength);
   assert(bytes.equals(originals[i]),'Buffer mismatch in view '+i);
 }
 return raw;
}

let before=0,after=0;
for(const id of roomPacks){
 const original=readFileSync(new URL(id+'.glb',input));
 const source=id==='heritage/water-deity'?coastDeity(original):original;
 const target=new URL(packName(id),out);
 let result=check?readFileSync(target):gzipSync(source,{level:8});
 // A hand-packed garden may already have a smaller, lossless gzip. Keep
 // it only when the compressed stream reproduces the current GLB exactly.
 if(!check&&id.startsWith('shrine-vistas/vista-')){
   try{
     const previous=readFileSync(target);
     if(previous.length<result.length&&gunzipSync(previous).equals(source))result=previous;
   }catch{/* A missing or damaged pack is regenerated from source. */}
 }
 assert(gunzipSync(result).equals(source),'Out-of-date '+id);
 assert(result.length<original.length);
 if(!check)writeFileSync(target,result);
 if(!check)console.log(id,original.length,result.length,Math.round(100*result.length/original.length)+'%');
 before+=original.length;after+=result.length;
}
console.log('PASS',roomPacks.length,'coast models, exact geometry and base maps',before,after);
