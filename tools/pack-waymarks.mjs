// Lossless subset of the authored Blender library. All five non-balance
// shrines share these posts but don't need the complete balance building.
import {BALANCE_TEMPLE as D} from '../src/data/balanceTemple.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';

const source=readFileSync(new URL('../'+D.model,import.meta.url));
const length=source.readUInt32LE(12);
const model=JSON.parse(source.subarray(20,20+length));
const binary=source.subarray(28+length);
const result={asset:{version:'2.0',generator:'무무 행성 · pack-waymarks'},scene:0,scenes:[{nodes:[]}],
 nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]};
const chunks=[],pointers=new Map(),names=['shadow','fire','sift','water','strata'];
const pad=n=>(4-n%4)%4;
function copy(list,id,remap=x=>x){
 const key=list+'/'+id;
 if(pointers.has(key))return pointers.get(key);
 const index=result[list].length;
 pointers.set(key,index);
 result[list].push(null);
 result[list][index]=remap(structuredClone(model[list][id]));
 return index;
}
function accessor(id){
 return copy('accessors',id,a=>{
   assert(!a.sparse);
   a.bufferView=copy('bufferViews',a.bufferView,v=>{
     assert.equal(v.buffer,0);
     const start=v.byteOffset||0,bytes=binary.subarray(start,start+v.byteLength);
     assert.equal(bytes.length,v.byteLength);
     v.byteOffset=result.buffers[0].byteLength;
     chunks.push(bytes,Buffer.alloc(pad(bytes.length)));
     result.buffers[0].byteLength+=bytes.length+pad(bytes.length);
     return v;
   });
   return a;
 });
}
function part(i){
 return copy('nodes',i,node=>{
   if(node.children)node.children=node.children.map(part);
   if(node.mesh!=null)node.mesh=copy('meshes',node.mesh,m=>{
     for(const p of m.primitives){
       assert(!p.targets&&!p.extensions);
       p.indices=accessor(p.indices);
       for(const k of Object.keys(p.attributes))p.attributes[k]=accessor(p.attributes[k]);
       p.material=copy('materials',p.material,mat=>{
         assert(!JSON.stringify(mat).includes('Texture'));return mat;
       });
     }
     return m;
   });
   return node;
 });
}
for(const name of names){
 const i=model.nodes.findIndex(n=>n.name==='waymark_'+name);
 assert(i>=0,name);
 result.scenes[0].nodes.push(part(i));
}
const json=Buffer.from(JSON.stringify(result)),bytes=Buffer.concat(chunks);
const block=(id,buf,fill=0)=>{
 const n=buf.length+pad(buf.length),h=Buffer.alloc(8+n,fill);
 h.writeUInt32LE(n);h.write(id,4,4,'ascii');buf.copy(h,8);return h;
};
const glb=Buffer.concat([source.subarray(0,12),block('JSON',json,32),block('BIN\0',bytes)]);
glb.writeUInt32LE(glb.length,8);
const addr=new URL('../assets/v2/waymarks.glb',import.meta.url);
if(process.argv.includes('--check'))assert(readFileSync(addr).equals(glb),'Rebuild waymarks.glb using node tools/pack-waymarks.mjs');
else writeFileSync(addr,glb);
console.log(names.length,'waymarks,',glb.length,'bytes, full balance library',source.length,'bytes');
