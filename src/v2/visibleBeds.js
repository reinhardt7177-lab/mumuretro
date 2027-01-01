import * as T from 'three';
import {buried} from './pace.js';
import {distantRow,lensDistance} from './coastDetail.js';

// A clump of ferns can cover both sides of a hill. Keep a single draw for
// the species but only submit the instances inside a padded camera frustum.
// Only static non-casters opt in. Snow also refreshes for the mirror lens.
export function visibleBeds(root,{snow=false,budget}={}){
 const view=new T.Frustum(),clip=new T.Matrix4(),matrix=new T.Matrix4(),world=new T.Matrix4();
 const last=new T.Vector3(Infinity,0,0),turn=new T.Quaternion(),lens=new T.Matrix4();
 const beds=[],surfaces=[];
 root.traverse(mesh=>{
   if(mesh.userData.landscapeSurface&&!mesh.castShadow&&!mesh.layers.isEnabled(3))surfaces.push(clusterSurface(mesh));
   if(!mesh.userData.bed||!mesh.isInstancedMesh||mesh.castShadow||(!snow&&mesh.layers.isEnabled(3)))return;
   const n=mesh.count,geometry=mesh.geometry;
   if(n<16&&mesh.userData.bed!=='vista')return;
   mesh.updateWorldMatrix(true,false);
   if(!geometry.boundingSphere)geometry.computeBoundingSphere();
   if(!mesh.boundingSphere)mesh.computeBoundingSphere();
   if(!mesh.boundingBox)mesh.computeBoundingBox();
   const circles=[],boxes=mesh.userData.bed==='vista'?[]:null;
   if(boxes&&!geometry.boundingBox)geometry.computeBoundingBox();
   for(let i=0;i<n;i++){
     mesh.getMatrixAt(i,matrix);
     world.multiplyMatrices(mesh.matrixWorld,matrix);
     const sphere=geometry.boundingSphere.clone().applyMatrix4(world);
     sphere.radius+=.85; // blade flex and the shift caused by passing boots
     circles.push(sphere);
     if(boxes){
       const box=geometry.boundingBox.clone().applyMatrix4(world).expandByScalar(.52);
       boxes.push({center:box.getCenter(new T.Vector3()),half:box.getSize(new T.Vector3()).multiplyScalar(.5)});
     }
   }
   // Group nearby plants for terrain tests rather than marching one
   // ray per grass blade. The padded sphere encloses every member.
   const cells=new Map(),groups=[];
   if(!snow&&root.isGroup)for(const sphere of circles){
     const {x,z}=sphere.center,k=Math.floor(x/4)*1024+Math.floor(z/4);
     if(!cells.has(k))cells.set(k,sphere.clone());
     else cells.get(k).union(sphere);
     groups.push(cells.get(k));
   }
   const matrices=mesh.instanceMatrix,colors=mesh.instanceColor;
   matrices.setUsage(T.DynamicDrawUsage);colors?.setUsage(T.DynamicDrawUsage);
   const ids=new Int32Array(n).fill(-1);
   beds.push({mesh,matrices,colors,ids,circles,groups,boxes,focus:mesh.userData.focusRadius??Infinity,limit:mesh.userData.sightLimit??0,
      pose:matrices.array.slice(),tone:colors?.array.slice()});
 });
 let stamp=0,pressure=-1;
 function place(row,source,i){
   const {matrices,colors,ids,actual}=row;
   if(ids[actual]!==i){
     for(let j=0;j<16;j++)matrices.array[actual*16+j]=source.pose[16*i+j];
     if(colors)for(let j=0;j<3;j++)colors.array[actual*3+j]=source.tone[3*i+j];
     ids[actual]=i;row.changed=true;
   }
   row.actual++;
 }
 function send(row){
   row.mesh.count=row.actual;
   if(row.changed){
     row.matrices.needsUpdate=true;
     if(row.colors)row.colors.needsUpdate=true;
   }
 }
 const update=(camera,land)=>{
   if(!root.visible)return;
   // A change in zoom, aspect or the telescope's bearing matters even
   // when the pilot stands still. A camera roll counts as a turn.
   const eye=camera.position;
   const cost=budget?.pressure??0;
   if(cost===pressure&&eye.distanceToSquared(last)<.64&&Math.abs(turn.dot(camera.quaternion))>.99945&&lens.equals(camera.projectionMatrix))return;
   pressure=cost;
   last.copy(eye);turn.copy(camera.quaternion);lens.copy(camera.projectionMatrix);
   camera.updateMatrixWorld(true);
   view.setFromProjectionMatrix(clip.multiplyMatrices(lens,camera.matrixWorldInverse));
   for(const submit of surfaces)submit(view,eye);
   stamp++;
   const distance=lensDistance(camera);
   // The distant glass, grass and filigree are well below the chamber rim.
   // Stagger their cutoffs to avoid dropping an entire bed on a single frame.
   const fine=distance*(1+.092*cost);
   for(const row of beds){
     const {circles,groups,far}=row;
     row.actual=0;row.changed=false;
     if(far){far.actual=0;far.changed=false}
     for(let i=0;i<circles.length;i++){
       const b=circles[i];
       // Bound the next .8 m of travel plus a .067 radian turn.
       const range=eye.distanceTo(b.center);
       if(row.limit&&(range-b.radius)*fine>row.limit*(.82+.18*((i*2467)%127)/126))continue;
       const pad=.84+range*.071,margin=b.radius+pad;
       let visible=true;
       for(let k=0;k<6;k++)if(view.planes[k].distanceToPoint(b.center)<-margin){visible=false;break}
       if(!visible)continue;
       // Long or tall bridge pieces often sit behind the camera despite
       // their bounding sphere crossing the frustum. Use projected extents.
       if(row.boxes){
         const {center,half}=row.boxes[i];
         for(const plane of view.planes){
           const n=plane.normal;
           const radius=half.x*Math.abs(n.x)+half.y*Math.abs(n.y)+half.z*Math.abs(n.z);
           if(plane.distanceToPoint(center)<-radius-pad){visible=false;break}
         }
         if(!visible)continue;
       }
       if(land&&groups.length){
         const cell=groups[i];
         if(cell.visit!==stamp){
           cell.visit=stamp;
           cell.hidden=buried(eye,cell.center,cell.radius+.9,cell.center.y+cell.radius+.8,land);
         }
         if(cell.hidden)continue;
       }
       if(far){
         // Different offsets keep a whole field from changing on the same frame.
         const switchAt=row.meters*(.975+.05*((i*1031)%73)/72)+(row.distant[i]?-2:2);
         row.distant[i]=Math.max(0,range-Math.min(row.focus,b.radius))*fine>switchAt?1:0;
         if(row.distant[i]){place(far,row,i);continue}
       }
       place(row,row,i);
     }
     send(row);
     if(far){send(far);far.mesh.visible=far.actual>0}
   }
 };
 update.detail=kit=>{
   if(!kit)return;
   for(const row of beds)distantRow(row,kit);
   last.x=Infinity;
 };
 return update;
}

// Authored ridges and distant shrine scenery have one draw per layer.
// Keep the draw and its ordering, but skip contiguous clusters outside the
// lens. Each bound encloses every referenced vertex, including long faces.
function clusterSurface(mesh){
 const g=mesh.geometry,p=g.attributes.position;
 const size=g.index?.count??p.count;
 const src=g.index?g.index.array.slice():Uint32Array.from({length:size},(_,i)=>i);
 const indices=new T.BufferAttribute(src.slice(),1).setUsage(T.DynamicDrawUsage);
 const groups=[],v=new T.Vector3(),box=new T.Box3();
 mesh.updateWorldMatrix(true,false);
 for(let i=0;i<size;i+=96){
   box.makeEmpty();
   const end=Math.min(i+96,size);
   for(let k=i;k<end;k++)box.expandByPoint(v.fromBufferAttribute(p,src[k]));
   const sphere=box.getBoundingSphere(new T.Sphere()).applyMatrix4(mesh.matrixWorld);
   groups.push({i,end,sphere,show:true});
 }
 g.setIndex(indices);
 return (view,eye)=>{
   let changed=false;
   for(const cell of groups){
     const {center,radius}=cell.sphere;
     const edge=-radius-.86-eye.distanceTo(center)*.071;
     let show=true;
     for(const plane of view.planes)if(plane.distanceToPoint(center)<edge){show=false;break}
     if(show!==cell.show){changed=true;cell.show=show}
   }
   if(!changed)return;
   let n=0;
   for(const cell of groups)if(cell.show){
     for(let i=cell.i;i<cell.end;i++)indices.array[n++]=src[i];
   }
   g.setDrawRange(0,n);
   if(n)indices.needsUpdate=true;
 };
}
