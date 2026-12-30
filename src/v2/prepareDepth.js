import * as T from 'three';

// Three r160's compile() covers the colour pass only. The first shadow
// draw uses an RGBA depth shader, linear output and no fog. Ask Three to
// link those variants without drawing the hidden coast or moving its actors.
export function prepareDepth(renderer,camera,scene,root){
 const variants=new Map(),batch=new T.Group();
 scene.traverseVisible(light=>{
   if(light.isLight&&light.layers.test(camera.layers))batch.add(light.clone(false));
 });
 root.traverse(o=>{
   if(!o.isMesh||o.customDepthMaterial)return;
   for(const m of [].concat(o.material)){
     if(!m)continue;
     const side=m.shadowSide??[T.BackSide,T.FrontSide,T.DoubleSide][m.side];
     const key=[side,o.isSkinnedMesh,o.isInstancedMesh,!!o.instanceColor,
       o.geometry.morphAttributes.position?.length,!!o.geometry.morphAttributes.normal,
       m.map?.channel,m.alphaMap?.channel,m.alphaTest>0].join('/');
     if(variants.has(key))continue;
     const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side,
       map:m.map??null,alphaMap:m.alphaMap??null,alphaTest:m.alphaTest});
     variants.set(key,depth);
     // compile reads geometry and mesh flags. No new vertex or bone buffers.
     const sample=new T.Mesh(o.geometry,depth);
     sample.isSkinnedMesh=o.isSkinnedMesh;
     sample.isInstancedMesh=o.isInstancedMesh;sample.instanceColor=o.instanceColor;
     batch.add(sample);
   }
 });
 const old=renderer.getRenderTarget(),target=new T.WebGLRenderTarget(1,1);
 try{
   renderer.setRenderTarget(target);
   renderer.compile(batch,camera);
 }finally{
   renderer.setRenderTarget(old);target.dispose();
 }
 // Keep references until the normal shadow pass owns its programs.
 return ()=>{for(const depth of variants.values())depth.dispose()};
}
