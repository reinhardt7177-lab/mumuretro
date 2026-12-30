// Drop renderer allocations for an inactive scene. Shared geometry, atlases,
// hero equipment and uniforms belonging to a live scene stay resident.
function resources(scene){
  const owned=new Set();
  scene?.traverse(o=>{
    if(o.geometry)owned.add(o.geometry);
    if(o.isInstancedMesh)owned.add(o);
    if(o.shadow?.dispose)owned.add(o.shadow);
    for(const mat of [].concat(o.material??[])){
      if(!mat||owned.has(mat))continue;
      owned.add(mat);
      for(const v of Object.values(mat))if(v?.isTexture)owned.add(v);
      if(mat.uniforms)for(const u of Object.values(mat.uniforms))if(u?.value?.isTexture)owned.add(u.value);
    }
  });
  return owned;
}
export function releaseRoom(room,live){
  room.occlusion?.dispose();
  room.motion?.material.dispose();
  const retired=resources(room.scene);
  for(const scene of live)for(const asset of resources(scene))retired.delete(asset);
  for(const resource of retired)resource.dispose();
}
