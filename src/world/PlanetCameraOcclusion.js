import * as THREE from 'three';

// Broad phase stores actual model bounds. Selected instance proxies share the
// real geometry and world matrix; they are never added to the rendered scene.
export function buildPlanetCameraOcclusion(roots){
  const entries=[],sources=[],seen=new Set(),matrix=new THREE.Matrix4(),world=new THREE.Matrix4();
  const solid=m=>m?.isMesh&&m.userData.cameraOccluder!==false&&(Array.isArray(m.material)?m.material:[m.material]).some(a=>!a.transparent&&a.depthWrite!==false);
  const ranges=[];
  function collect(root, intoEntries, intoSources){
    root.updateWorldMatrix(true,true);root.traverse(source=>{
      if(!solid(source)||seen.has(source))return;
      if(!source.geometry.boundingSphere)source.geometry.computeBoundingSphere();
      const bounds=source.userData.cameraBounds||source.geometry.boundingSphere;
      // Source entries are contiguous in the original query order. Group them
      // so hidden batches and shared ancestry are checked once per query.
      const sourceEntries=[];
      if(source.isInstancedMesh){
        for(let i=0;i<source.count;i++){source.getMatrixAt(i,matrix);world.multiplyMatrices(source.matrixWorld,matrix);const sphere=bounds.clone().applyMatrix4(world);if(sphere.radius<.25)continue;
          const proxy=new THREE.Mesh(source.geometry,source.material);proxy.matrixAutoUpdate=false;proxy.matrix.copy(world);proxy.matrixWorld.copy(world);proxy.userData.partitionedSolid=true;
          const entry={source,index:i,proxy,sphere};intoEntries.push(entry);sourceEntries.push(entry);
        }
      }else{const sphere=bounds.clone().applyMatrix4(source.matrixWorld);if(sphere.radius>=.25){const entry={source,sphere};intoEntries.push(entry);sourceEntries.push(entry);}}
      if(sourceEntries.length){seen.add(source);intoSources.push({source,entries:sourceEntries});}
    });
  }
  for(const root of roots.filter(Boolean)){
    const e=entries.length,s=sources.length;
    collect(root,entries,sources);
    ranges.push({root,entries:entries.length-e,sources:sources.length-s});
  }
  // An asset arriving or a site regrowing changes one subtree. Preserve the
  // query order and the surrounding static entries, including instance proxies.
  function replaceRoot(previous,root=previous){
    let entryOffset=0,sourceOffset=0;
    for(const range of ranges){
      if(range.root===previous){
        for(let i=0;i<range.sources;i++)seen.delete(sources[sourceOffset+i].source);
        const addedEntries=[],addedSources=[];
        collect(root,addedEntries,addedSources);
        entries.splice(entryOffset,range.entries,...addedEntries);
        sources.splice(sourceOffset,range.sources,...addedSources);
        range.root=root;range.entries=addedEntries.length;range.sources=addedSources.length;
        return;
      }
      entryOffset+=range.entries;sourceOffset+=range.sources;
    }
  }
  const near=[];
  function query(position,distance){
    near.length=0;
    for(const batch of sources){let visible=true;for(let o=batch.source;o;o=o.parent)if(!o.visible){visible=false;break;}
      if(!visible)continue;
      for(const e of batch.entries){
      if(e.index>=e.source.count)continue;
      if(!e.proxy){e.source.updateWorldMatrix(true,false);e.sphere.copy(e.source.geometry.boundingSphere).applyMatrix4(e.source.matrixWorld);}
      if(e.sphere.center.distanceToSquared(position)>Math.pow(distance+e.sphere.radius+2,2))continue;
      if(e.proxy){e.proxy.geometry=e.source.geometry;e.proxy.material=e.source.material;near.push(e.proxy);}else near.push(e.source);
      }
    }
    return near;
  }
  return{query,replaceRoot,entries,get count(){return entries.length;}};
}
