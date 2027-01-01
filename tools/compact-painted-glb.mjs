// Non-interleaved Blender export. UVs and (unless opted in) positions stay byte-identical.
import assert from 'node:assert/strict';
export function compactPaintedGLB(src,{keepGlaze=false,grid=0}={}){
 const end=20+src.readUInt32LE(12);
 const doc=JSON.parse(src.subarray(20,end)),chunks=[];
 let size=0;
 assert.equal(doc.accessors.length,doc.bufferViews.length);
 for(const [i,v] of doc.bufferViews.entries()){
  const a=doc.accessors.find(a=>a.bufferView===i);
  assert.ok(a&&!a.byteOffset&&!v.byteStride);
  const start=end+8+(v.byteOffset||0);
  let data=src.subarray(start,start+v.byteLength);
  if(grid&&a.type==='VEC3'&&a.componentType===5126&&a.min){
    // Sub-millimetre grid for painted scenery only. Preserve authored normals
    // on tiny bevels and round the bounds through the same monotone map.
    assert.ok(a.max&&Number.isInteger(Math.log2(grid)));
    const snap=x=>Math.round(x*grid)/grid||0;
    const positions=Buffer.alloc(data.length);
    for(let j=0;j<data.length;j+=4)positions.writeFloatLE(snap(data.readFloatLE(j)),j);
    data=positions;a.min=a.min.map(snap);a.max=a.max.map(snap);
  }else if(!keepGlaze&&a.type==='VEC4'&&a.componentType===5123&&a.normalized){
    const bytes=Buffer.alloc(4*a.count);
    for(let j=0;j<bytes.length;j++)bytes[j]=Math.round(data.readUInt16LE(j*2)/257);
    data=bytes;a.componentType=5121;
  }else if(a.type==='VEC3'&&a.componentType===5126&&!a.min){
    const bytes=Buffer.alloc(4*a.count);
    for(let j=0;j<a.count;j++)for(let k=0;k<3;k++)
      bytes.writeInt8(Math.round(127*data.readFloatLE(j*12+4*k)),4*j+k);
    data=bytes;v.byteStride=4;a.componentType=5120;a.normalized=true;
  }
  v.byteOffset=size;v.byteLength=data.length;
  const pad=Buffer.alloc((4-data.length%4)%4);
  chunks.push(data,pad);size+=data.length+pad.length;
 }
 doc.extensionsRequired=doc.extensionsUsed=['KHR_mesh_quantization'];
 doc.buffers[0].byteLength=size;
 const json=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((4-json.length%4)%4,32);
 const words=(...xs)=>{const b=Buffer.alloc(xs.length*4);xs.forEach((x,i)=>b.writeUInt32LE(x,i*4));return b};
 const len=json.length+pad.length;
 return Buffer.concat([
  words(0x46546c67,2,28+size+len,len,0x4e4f534a),json,pad,words(size,0x004e4942),...chunks
 ]);
}
