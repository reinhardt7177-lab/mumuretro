import * as T from 'three';

// A clump of ferns can cover both sides of a hill. Keep a single draw for
// the species but only submit the instances inside a padded camera frustum.
// Only static, unreflected and non-shadow-casting batches opt in.
export function visibleBeds(root){
 const view=new T.Frustum(),clip=new T.Matrix4(),matrix=new T.Matrix4(),world=new T.Matrix4();
 const last=new T.Vector3(Infinity,0,0),turn=new T.Quaternion(),lens=new T.Matrix4();
 const beds=[];
 root.traverse(mesh=>{
   if(!mesh.userData.bed||!mesh.isInstancedMesh||mesh.castShadow||mesh.layers.isEnabled(3))return;
   const n=mesh.count,geometry=mesh.geometry;
   if(n<16)return;
   mesh.updateWorldMatrix(true,false);
   if(!geometry.boundingSphere)geometry.computeBoundingSphere();
   if(!mesh.boundingSphere)mesh.computeBoundingSphere();
   if(!mesh.boundingBox)mesh.computeBoundingBox();
   const circles=[];
   for(let i=0;i<n;i++){
     mesh.getMatrixAt(i,matrix);
     world.multiplyMatrices(mesh.matrixWorld,matrix);
     const sphere=geometry.boundingSphere.clone().applyMatrix4(world);
     sphere.radius+=.85; // blade flex and the shift caused by passing boots
     circles.push(sphere);
   }
   const matrices=mesh.instanceMatrix,colors=mesh.instanceColor;
   matrices.setUsage(T.DynamicDrawUsage);colors?.setUsage(T.DynamicDrawUsage);
   const ids=new Int32Array(n).fill(-1);
   beds.push({mesh,matrices,colors,ids,circles,
      pose:matrices.array.slice(),tone:colors?.array.slice()});
 });
 return camera=>{
   if(!root.visible)return;
   // A change in zoom, aspect or the telescope's bearing matters even
   // when the pilot stands still. A camera roll counts as a turn.
   const eye=camera.position;
   if(eye.distanceToSquared(last)<.64&&Math.abs(turn.dot(camera.quaternion))>.99945&&lens.equals(camera.projectionMatrix))return;
   last.copy(eye);turn.copy(camera.quaternion);lens.copy(camera.projectionMatrix);
   camera.updateMatrixWorld(true);
   view.setFromProjectionMatrix(clip.multiplyMatrices(lens,camera.matrixWorldInverse));
   for(const {mesh,matrices,colors,ids,circles,pose,tone} of beds){
     let actual=0,changed=false;
     for(let i=0;i<circles.length;i++){
       const b=circles[i];
       // Bound the next .8 m of travel plus a .067 radian turn.
       const margin=b.radius+.84+eye.distanceTo(b.center)*.071;
       let visible=true;
       for(let k=0;k<6;k++)if(view.planes[k].distanceToPoint(b.center)<-margin){visible=false;break}
       if(!visible)continue;
       if(ids[actual]!==i){
         for(let j=0;j<16;j++)matrices.array[actual*16+j]=pose[16*i+j];
         if(colors)for(let j=0;j<3;j++)colors.array[actual*3+j]=tone[3*i+j];
         ids[actual]=i;changed=true;
       }
       actual++;
     }
     mesh.count=actual;
     if(changed){
       matrices.needsUpdate=true;
       if(colors)colors.needsUpdate=true;
     }
   }
 };
}
