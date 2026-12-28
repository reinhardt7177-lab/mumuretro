// Pack the attributes the hero uses on every frame. Standard glTF 2.0
// normalized attributes only, without a worker, network decoder or extension.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

export function readGlb(file){
 const data=readFileSync(file);
 assert.equal(data.toString('ascii',0,4),'glTF');
 assert.equal(data.readUInt32LE(4),2);
 assert.equal(data.readUInt32LE(8),data.length);
 const start=20+data.readUInt32LE(12);
 assert.equal(data.toString('ascii',16,20),'JSON');
 assert.equal(data.toString('ascii',start+4,start+8),'BIN\0');
 const json=JSON.parse(data.toString('utf8',20,start)),bin=data.subarray(start+8);
 assert.equal(data.readUInt32LE(start),bin.length);
 assert.equal(json.buffers.length,1);
 return {json,bin,bytes:data.length};
}
const type={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
export function channel({json,bin},id){
 const a=json.accessors[id],Type=type[a.componentType];
 const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
 assert.ok(Type&&n);
 function read(ref,Storage,width,count){
   const v=json.bufferViews[ref.bufferView],stride=width*Storage.BYTES_PER_ELEMENT;
   assert.ok(v?.buffer===0&&(v.byteStride??stride)===stride,'bad attribute stride');
   assert.ok(count*stride+(ref.byteOffset??0)<=v.byteLength&&(v.byteOffset??0)+v.byteLength<=bin.length,'attribute too long');
   return new Storage(bin.buffer,bin.byteOffset+(v.byteOffset??0)+(ref.byteOffset??0),count*width);
 }
 const base=a.bufferView==null?new Type(a.count*n):read(a,Type,n,a.count);
 if(!a.sparse)return base;
 // Blender writes deltas only for the vertices moved by a smile or glance.
 const data=a.bufferView==null?base:base.slice(),{indices,values,count}=a.sparse;
 assert.ok(count>0&&count<=a.count&&[5121,5123,5125].includes(indices.componentType));
 const keys=read(indices,type[indices.componentType],1,count),deltas=read(values,Type,n,count);
 for(let i=0;i<count;i++){
   assert.ok(keys[i]<a.count&&(!i||keys[i]>keys[i-1]),'invalid morph vertex');
   for(let j=0;j<n;j++)data[keys[i]*n+j]=deltas[i*n+j];
 }
 return data;
}
const pad=n=>(4-n%4)%4;
function compact(glb){
 const {json,bin}=glb,changes=new Map();
 // The original torso includes blended wrists. Preserve their precise
 // weights for the existing, per-vertex glove replacement test.
 for(const node of json.nodes){
   const mesh=json.meshes[node.mesh];
   if(!mesh)continue;
   for(const part of mesh.primitives){
     for(const key of ['COLOR_0','TEXCOORD_0','WEIGHTS_0']){
       const id=part.attributes[key];
       if(id===undefined||key==='WEIGHTS_0'&&node.name==='Navigator body')continue;
       const acc=json.accessors[id],view=json.bufferViews[acc.bufferView];
       if(!view||acc.sparse||changes.has(acc.bufferView))continue;
       const values=channel(glb,id);
       if(values.byteLength!==view.byteLength||view.byteStride||acc.byteOffset)continue;
       if(json.accessors.some(a=>a!==acc&&a.bufferView===acc.bufferView))continue;
       if(acc.min||acc.max)continue;
       let packed;
       if(key==='TEXCOORD_0'&&values instanceof Float32Array&&values.every(v=>v>=0&&v<=1)){
         packed=Uint16Array.from(values,x=>Math.round(x*65535));
       }
       if(key==='COLOR_0'&&acc.normalized&&values instanceof Uint16Array)
         packed=Uint8Array.from(values,x=>Math.round(x/257));
       if(key==='WEIGHTS_0'&&values instanceof Float32Array&&values.every(v=>v===0||v===1))
         packed=Uint8Array.from(values,x=>255*x);
       if(!packed)continue;
       acc.componentType=packed instanceof Uint16Array?5123:5121;
       acc.normalized=true;
       changes.set(acc.bufferView,Buffer.from(packed.buffer));
     }
   }
 }
 let length=0;
 const buffers=[];
 for(const [i,v] of json.bufferViews.entries()){
   const start=v.byteOffset??0;
   const b=changes.get(i)??bin.subarray(start,start+v.byteLength);
   v.byteOffset=length;v.byteLength=b.length;
   const fill=pad(b.length);length+=b.length+fill;
   buffers.push(b,Buffer.alloc(fill));
 }
 json.buffers[0].byteLength=length;
 const info=Buffer.from(JSON.stringify(json)),header=Buffer.alloc(20),chunk=Buffer.alloc(8);
 const n=info.length+pad(info.length);
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+n+length,8);
 header.writeUInt32LE(n,12);header.write('JSON',16);
 chunk.writeUInt32LE(length);chunk.write('BIN\0',4);
 return Buffer.concat([header,info,Buffer.alloc(n-info.length,32),chunk,...buffers]);
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const [, ,src,dst]=process.argv;
 assert.ok(src&&dst&&resolve(src)!==resolve(dst),'Provide separate Blender and web GLB paths');
 const glb=readGlb(src),data=compact(glb);
 assert.ok(data.length<=glb.bytes);
 writeFileSync(dst,data);
 console.log('Navigator GLB',glb.bytes,'→',data.length);
}
