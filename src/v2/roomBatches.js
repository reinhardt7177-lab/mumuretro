import * as T from '../../vendor/three/build/three.module.js';

// Only standard unmodified primitives can share a unit shape. Some doors
// have an offset baked into their vertices or a custom ordering of faces.
function sameShape(g,unit,scale){
 if(g.index?.count!==unit.index?.count||g.attributes.position.count!==unit.attributes.position.count)return false;
 if(Object.keys(g.attributes).length!==Object.keys(unit.attributes).length)return false;
 if(g.index)for(let i=0;i<g.index.count;i++)if(g.index.array[i]!==unit.index.array[i])return false;
 for(const k in unit.attributes){
   const src=g.attributes[k],a=unit.attributes[k];
   if(!src||src.isInterleavedBufferAttribute||src.itemSize!==a.itemSize||src.count!==a.count||src.normalized!==a.normalized)return false;
   for(let i=0;i<src.array.length;i++){
     const expect=a.array[i]*(k==='position'?scale.getComponent(i%3):1);
     if(Math.abs(src.array[i]-expect)>1e-6*Math.max(1,Math.abs(expect)))return false;
   }
 }
 return true;
}

function chain(mesh,scene){
 for(let o=mesh;o!==scene;o=o.parent)if(!o?.visible||o.renderOrder||o.isLOD)return false;
 return true;
}

const usable=m=>m?.isMeshLambertMaterial&&!m.transparent&&m.depthWrite&&m.depthTest&&
 !m.displacementMap&&!m.polygonOffset&&m.blending===T.NormalBlending&&
 (m.onBeforeCompile===T.Material.prototype.onBeforeCompile||
   (m.twinOf&&!/^temple-(masonry|cliff)-/.test(m.customProgramCacheKey())));

export function roomBatches(scene){
 const groups=new Map(),dormant=[],draws=[],masked=[],canonical=new Map();
 function shape(g){
   let kind,scale;
   const p=g.parameters;
   if(g.type==='BoxGeometry'&&p.widthSegments===1&&p.heightSegments===1&&p.depthSegments===1){
     kind='cube';scale=new T.Vector3(p.width,p.height,p.depth);
   }else if(g.type==='IcosahedronGeometry'&&!p.detail){
     kind='seed';scale=new T.Vector3().setScalar(p.radius);
   }else return;
   if(Math.min(scale.x,scale.y,scale.z)<=0)return;
   if(!canonical.has(kind))canonical.set(kind,kind==='cube'?new T.BoxGeometry():new T.IcosahedronGeometry());
   const unit=canonical.get(kind);
   if(sameShape(g,unit,scale))return {unit,scale};
 }
 // r160 checks the last program used by each material. An ordinary mesh
 // alternating with an instanced mesh forces a cache lookup for each switch.
 // Keep the two draw modes apart without duplicating a clock or gate state.
 const variants=new Map();
 scene.traverse(o=>{
   const base=o.material;
   if(o.isInstancedMesh&&base?.isShaderMaterial&&base.userData.separateInstances){
     let copy=variants.get(base);
     if(!copy){
       copy=base.clone();
       copy.uniforms=base.uniforms;
       copy.onBeforeCompile=base.onBeforeCompile;
       copy.customProgramCacheKey=base.customProgramCacheKey;
       copy.onBeforeRender=base.onBeforeRender;
       variants.set(base,copy);
     }
     o.material=copy;
   }
   if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.isBatchedMesh||o.morphTargetInfluences||
      o.renderOrder||o.customDepthMaterial||o.customDistanceMaterial||o.layers.mask!==1||
      o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||o.onAfterRender!==T.Object3D.prototype.onAfterRender)return;
   const g=o.geometry,m=o.material;
   if(g.drawRange.count===0){dormant.push(o);return}
   if(g.drawRange.start||isFinite(g.drawRange.count)||!usable(m)||!o.frustumCulled||
     (g.index?.count??g.attributes.position.count)>6500)return;
   const {unit=g,scale}=shape(g)??{};
   const key=[unit.id,m.id,o.castShadow,o.receiveShadow].join(':');
   if(!groups.has(key))groups.set(key,{unit,members:[]});
   groups.get(key).members.push({o,g,scale,version:g.attributes.position.version});
 });
 for(const {unit,members} of groups.values()){
   if(members.length<3)continue;
   const first=members[0].o;
   const draw=new T.InstancedMesh(unit,first.material,members.length);
   draw.name='사당 반복 장식 · '+(first.material.name||unit.type);
   draw.castShadow=first.castShadow;draw.receiveShadow=first.receiveShadow;
   draw.instanceMatrix.setUsage(T.DynamicDrawUsage);
   draw.matrixAutoUpdate=false;draw.visible=false;
   draw.raycast=()=>{}; // the individual puzzle meshes still own hits
   scene.add(draw);
   draws.push({draw,members});
 }
 const frustum=new T.Frustum(),matrix=new T.Matrix4(),local=new T.Matrix4(),inverse=new T.Matrix4(),sphere=new T.Sphere();
 const hide=o=>{masked.push(o);o.layers.disable(0)};
 function end(){
   for(const o of masked)o.layers.enable(0);
   masked.length=0;
   for(const {draw} of draws)draw.visible=false;
 }
 function begin(camera){
   if(masked.length)end();
   if(camera.layers.mask!==1)return;
   for(const o of dormant)if(o.geometry.drawRange.count===0&&o.layers.mask===1)hide(o);
   frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   inverse.copy(scene.matrixWorld).invert();
   for(const {draw,members} of draws){
     const material=draw.material;
     if(!usable(material)||!material.visible)continue;
     let count=0,changed=false;
     for(const {o,g,scale,version} of members){
       if(o.layers.mask!==1||o.material!==material||o.geometry!==g||o.castShadow!==draw.castShadow||
         o.receiveShadow!==draw.receiveShadow||o.renderOrder||!o.frustumCulled||g.drawRange.start||
         isFinite(g.drawRange.count)||(scale&&g.attributes.position.version!==version)||!chain(o,scene))continue;
       if(!draw.castShadow&&!frustum.intersectsObject(o))continue;
       local.multiplyMatrices(inverse,o.matrixWorld);
       if(local.determinant()<=0)continue;
       if(scale)local.scale(scale);
       hide(o);
       if(!changed){
         draw.getMatrixAt(count,matrix);
         for(let j=0;j<16;j++)if(matrix.elements[j]!==Math.fround(local.elements[j])){changed=true;break}
       }
       if(changed)draw.setMatrixAt(count,local);
       count++;
     }
     draw.visible=count>0;
     if(!count)continue;
     if(changed||count!==draw.count||!draw.boundingSphere){
       draw.count=count;draw.instanceMatrix.needsUpdate=true;
       if(!draw.geometry.boundingSphere)draw.geometry.computeBoundingSphere();
       draw.boundingSphere??=new T.Sphere();
       draw.boundingSphere.makeEmpty();
       for(let i=0;i<count;i++){
         draw.getMatrixAt(i,matrix);
         draw.boundingSphere.union(sphere.copy(draw.geometry.boundingSphere).applyMatrix4(matrix));
       }
     }
   }
 }
 return {begin,end};
}
