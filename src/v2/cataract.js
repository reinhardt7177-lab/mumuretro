import * as T from 'three';
import {planes} from './highlands.js';
import {torrent,filaments,bow} from './spindrift.js';

export function cataract(parent,art){
 const {shaders,pigment,wind,nightfall}=art;
 const material=(key,transparent=false)=>new T.ShaderMaterial({
   uniforms:{pigment:{value:pigment},seconds:wind,nightfall},transparent,depthWrite:!transparent,side:T.DoubleSide,
   vertexShader:shaders[key+'.vert'],fragmentShader:shaders[key+'.frag']
 });
 const water=new T.Mesh(art.geometry(2,'uv'),material('falls'));
 water.name='설원에서 내려오는 물줄기';parent.add(water);
 torrent(water);filaments(parent,water,art);
 planes(parent,art,3,'골짜기 구름과 물안개',material('mist',true)).renderOrder=1;
 bow(parent,art);
 const batch=art.batch(4),data=new T.InstancedInterleavedBuffer(batch.array,6);
 const geo=new T.InstancedBufferGeometry().copy(new T.IcosahedronGeometry(1,0));
 geo.instanceCount=batch.count;
 geo.setAttribute('origin',new T.InterleavedBufferAttribute(data,3,0));
 geo.setAttribute('launch',new T.InterleavedBufferAttribute(data,3,3));
 const spray=new T.Mesh(geo,material('spray',true));spray.frustumCulled=false;
 spray.name='폭포 물보라';parent.add(spray);
}
