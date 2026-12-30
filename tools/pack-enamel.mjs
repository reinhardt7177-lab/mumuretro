// Lossless texture transport. Keep the reviewed GLBs as the source of truth.
// --pack and --pixels use local ffmpeg, --check needs only Node and the files.
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {approved} from '../src/v2/keeperEditions.js';

const pack=process.argv.includes('--pack'),pixels=pack||process.argv.includes('--pixels');
const src=new URL('../assets/models/keeper-figures/',import.meta.url);
const dest=new URL('../assets/v2/keeper-figures/',import.meta.url);
const log=new URL('./enamel-pixels.json',import.meta.url);
const manifest=pack?{}:JSON.parse(readFileSync(log));
const hash=b=>createHash('sha256').update(b).digest('hex');
const aligned=n=>Math.ceil(n/4)*4;
const ids=Object.keys(approved);
if(pack)mkdirSync(dest,{recursive:true});
function transcode(input,args){
 const opt=['-nostdin','-loglevel','error','-threads','1','-i','pipe:0','-frames:v','1','-threads','1',...args,'pipe:1'];
 const result=spawnSync('ffmpeg',opt,{input,windowsHide:true,maxBuffer:16*1024*1024});
 if(result.error)throw result.error;
 assert.equal(result.status,0,result.stderr.toString());
 return result.stdout;
}
const decode=bytes=>transcode(bytes,['-pix_fmt','rgba','-f','rawvideo']);
function parse(glb){
 assert.equal(glb.toString('ascii',0,4),'glTF');
 assert.equal(glb.readUInt32LE(8),glb.length);
 const n=glb.readUInt32LE(12),model=JSON.parse(glb.subarray(20,20+n)),data=glb.subarray(28+n);
 assert.equal(model.images.length,1);assert.equal(model.textures.length,1);
 assert.equal(model.buffers.length,1);assert.equal(data.length,aligned(model.buffers[0].byteLength));
 const image=model.images[0],view=model.bufferViews[image.bufferView];
 const offset=view.byteOffset||0;
 assert.equal(offset%4,0);
 return {model,data,image,view,offset,bytes:data.subarray(offset,offset+view.byteLength)};
}
function build(glb,webp){
 const {model,data,image,view,offset}=parse(glb);
 assert.equal(image.mimeType,'image/png');
 // Preserve all other buffer bytes including normals, UVs and the vertex
 // order used by the articulated figures and shadow projection tables.
 const rest=offset+aligned(view.byteLength),delta=aligned(webp.length)-aligned(view.byteLength);
 const body=Buffer.concat([data.subarray(0,offset),webp,Buffer.alloc(aligned(webp.length)-webp.length),data.subarray(rest)]);
 for(const other of model.bufferViews){
   if(view===other)continue;
   if((other.byteOffset||0)>=rest)other.byteOffset+=delta;
   else assert.ok((other.byteOffset||0)+other.byteLength<=offset);
 }
 model.buffers[0].byteLength=body.length;
 image.mimeType='image/webp';view.byteLength=webp.length;
 const extension='EXT_texture_webp';
 for(const list of ['extensionsUsed','extensionsRequired'])(model[list]??=[]).push(extension);
 const texture=model.textures[0];assert.equal(texture.source,0);
 delete texture.source;(texture.extensions??={})[extension]={source:0};
 const json=Buffer.from(JSON.stringify(model)),n=aligned(json.length);
 const frame=Buffer.alloc(28+n,32);
 frame.write('glTF');frame.writeUInt32LE(2,4);frame.writeUInt32LE(frame.length+body.length,8);
 frame.writeUInt32LE(n,12);frame.write('JSON',16);json.copy(frame,20);
 frame.writeUInt32LE(body.length,20+n);frame.write('BIN\0',24+n);
 return Buffer.concat([frame,body]);
}
let sum=0,total=0,area=0;
for(const id of ids){
 const raw=readFileSync(new URL(id+'.glb',src));
 assert.equal(hash(raw),approved[id],id+' is not the reviewed edition');
 const target=new URL(id+'.bin',dest);
 const png=parse(raw).bytes,w=png.readUInt32BE(16),h=png.readUInt32BE(20);
 let webp,payload;
 if(pack){
   webp=transcode(png,['-c:v','libwebp','-lossless','1','-compression_level','3','-f','webp']);
   payload=gzipSync(build(raw,webp),{level:7});
 }else{
   payload=readFileSync(target);webp=parse(gunzipSync(payload)).bytes;
 }
 assert.equal(webp.toString('ascii',8,16),'WEBPVP8L',id+' lossless WebP');
 assert.ok(gunzipSync(payload).equals(build(raw,webp)),id+' source mesh and GLB metadata');
 const entry={edition:approved[id],texture:hash(webp),width:w,height:h};
 if(pixels){
   const old=decode(png),fresh=decode(webp);
   assert.equal(old.length,w*h*4);
   assert.ok(old.equals(fresh),id+' exact RGBA');
   entry.rgba=hash(old);
 }else entry.rgba=manifest[id].rgba;
 assert.match(entry.rgba,/^[a-f0-9]{64}$/);
 if(pack){
   writeFileSync(target,payload);
   manifest[id]=entry;
 }else assert.deepEqual(entry,manifest[id],id+' verified pixel record');
 assert.ok(payload.length<raw.length*.9,id+' transfer');
 console.log(id,w,h,raw.length,'->',payload.length,pixels?'identical RGBA':'verified payload');
 total+=raw.length;sum+=payload.length;area+=w*h;
}
assert.ok(sum<total*.8,'figure transfer budget');
if(pack)writeFileSync(log,JSON.stringify(manifest,null,2)+'\n');
assert.deepEqual(Object.keys(manifest).sort(),ids.slice().sort());
assert.deepEqual(readdirSync(dest).filter(n=>n.endsWith('.bin')).sort(),ids.map(k=>k+'.bin').sort());
console.log('PASS |',ids.length,'figures',area,'pixels',total,'->',sum,'bytes');
