import * as THREE from 'three';
import {core,borrow,put,zeros,view} from '../sphere/TerrainCore.js';

// Finalization only: authored terrain + colour + per-triangle seam UVs must
// already exist. Exact bytes (including CPU repaint colours) form each key.
export function compactExactTerrain(source,sidecars={}){
  if(source.index||Object.keys(source.morphAttributes).length)throw Error('Expected finalized non-indexed static terrain');
  const count=source.attributes.position?.count;if(!Number.isInteger(count)||count%3)throw Error('Expected static triangle corner list');
  const fields=[];
  for(const[gpu,entries]of[[true,Object.entries(source.attributes)],[false,Object.entries(sidecars)]])for(const[name,attribute]of entries){
    if(attribute.count!==count||attribute.isInterleavedBufferAttribute||attribute.isInstancedBufferAttribute)throw Error('Unsupported terrain field: '+name);
    const array=attribute.array,stride=attribute.itemSize*array.BYTES_PER_ELEMENT;
    fields.push({name,gpu,attribute,array,stride,bytes:new Uint8Array(array.buffer,array.byteOffset,array.byteLength)});
  }
  const started=performance.now();let indices,vertices;
  // 모든 속성을 한 줄로 이어 붙여 줄 전체가 같은 꼭짓점만 묶는다.
  borrow(()=>{
    let stride=0;for(const f of fields){f.at=put(f.bytes);f.offset=stride;stride+=f.stride;}
    stride=(stride+3)&~3;const rows=zeros(count*stride),index=core.alloc(count*4),first=core.alloc(count*4);
    for(const f of fields)core.spread(f.at,f.stride,rows+f.offset,stride,f.stride,count,0);
    vertices=core.weld(rows,stride,count,index,first);
    for(const f of fields){const to=core.alloc(vertices*f.stride);core.spread(f.at,f.stride,to,f.stride,f.stride,vertices,first);f.packed=view(Uint8Array,to,vertices*f.stride).slice();}
    indices=view(Uint32Array,index,count).slice();
  });
  const geometry=new THREE.BufferGeometry(),packedSidecars={};let sourceGpuBytes=0,sourceSidecarBytes=0,packedGpuBytes=0,packedSidecarBytes=0;
  for(const f of fields){
    const array=new f.array.constructor(f.packed.buffer);
    const attribute=new THREE.BufferAttribute(array,f.attribute.itemSize,f.attribute.normalized);attribute.name=f.attribute.name;attribute.usage=f.attribute.usage;attribute.gpuType=f.attribute.gpuType;
    if(f.gpu){geometry.setAttribute(f.name,attribute);sourceGpuBytes+=f.array.byteLength;packedGpuBytes+=array.byteLength;}
    else{packedSidecars[f.name]=attribute;sourceSidecarBytes+=f.array.byteLength;packedSidecarBytes+=array.byteLength;}
  }
  geometry.setIndex(new THREE.BufferAttribute(vertices<=65536?new Uint16Array(indices):indices,1));packedGpuBytes+=geometry.index.array.byteLength;
  for(const g of source.groups)geometry.addGroup(g.start,g.count,g.materialIndex);geometry.setDrawRange(source.drawRange.start,source.drawRange.count);
  geometry.name=source.name;geometry.boundingBox=source.boundingBox?.clone()||null;geometry.boundingSphere=source.boundingSphere?.clone()||null;
  const stats={schema:'mumu.exact-terrain-index.v1',sourceCorners:count,uniqueVertices:vertices,triangles:count/3,sourceGpuBytes,packedGpuBytes,sourceSidecarBytes,packedSidecarBytes,buildMs:performance.now()-started};
  geometry.userData={...source.userData,exactTerrainIndex:stats};return{geometry,sidecars:packedSidecars,stats};
}

export function compactPlanetTerrain(planet,carpet,supportsUint32=true){
  // WebGL1 without OES_element_index_uint retains the original triangle lists.
  if(!supportsUint32)return{schema:'mumu.exact-terrain-finalization.v1',skipped:true,reason:'uint32-indices-unsupported'};
  const sourceSoil=planet.mesh.geometry,sourceCarpet=carpet.mesh.geometry;
  if(sourceSoil.userData.exactTerrainIndex&&sourceCarpet.userData.exactTerrainIndex)return{alreadyFinalized:true,soil:sourceSoil.userData.exactTerrainIndex,carpet:sourceCarpet.userData.exactTerrainIndex};
  const sidecars={};if(planet._unpaintedColors){
    if(planet._unpaintedColors.length!==sourceSoil.attributes.position.count*3)throw Error('Terrain repaint cache is stale before finalization');
    sidecars.unpaintedColors=new THREE.BufferAttribute(planet._unpaintedColors,3);
  }
  // Complete both candidates before changing any live references. Repaint cache
  // is included in equality, even when painted GPU colours happen to coincide.
  const soil=compactExactTerrain(sourceSoil,sidecars);let grass;
  try{grass=compactExactTerrain(sourceCarpet);}catch(error){soil.geometry.dispose();throw error;}
  planet._groundIndex?.dispose();planet._groundIndex=null;
  planet.mesh.geometry=soil.geometry;carpet.mesh.geometry=grass.geometry;
  if(sidecars.unpaintedColors)planet._unpaintedColors=soil.sidecars.unpaintedColors.array;
  // Keep tris/coveredPct as their original triangle-corner based statistics.
  sourceSoil.dispose();sourceCarpet.dispose();
  const ground=planet.meshGroundActive?planet.meshGroundIndex().stats:null;
  return{schema:'mumu.exact-terrain-finalization.v1',soil:soil.stats,carpet:grass.stats,ground};
}
