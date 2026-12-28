import * as T from 'three';
import {coarseGrid,detailLevel} from './streamPolicy.js';

// The three index sets share vertex buffers. A far tile can therefore switch
// to full detail in the same frame as a teleport or a telescope zoom.
export function terrainDetail(root){
 const patches=[];
 root.traverse(mesh=>{
   const bounds=mesh.userData.groundTile;
   if(bounds)patches.push({mesh,bounds,level:0,levels:[mesh.geometry]});
 });
 const update=camera=>{
   const eye=camera.position,zoom=Math.max(1,camera.projectionMatrix.elements[5]/2);
   for(const patch of patches){
     const {mesh,bounds,levels}=patch;
     const distance=bounds.box.distanceToPoint(eye)/zoom;
     const level=detailLevel(distance,patch.level);
     if(level===patch.level)continue;
     if(!levels[level]){
       const full=levels[0],g=new T.BufferGeometry(),{position,dirt}=full.attributes;
       for(const key in full.attributes)g.setAttribute(key,full.attributes[key]);
       g.setIndex(coarseGrid(bounds.first,bounds.stride,bounds.width,bounds.height,
         i=>position.getY(i),i=>dirt.getX(i),level===1?.047:.105));
       g.boundingSphere=full.boundingSphere;g.boundingBox=full.boundingBox;
       levels[level]=g;
     }
     mesh.geometry=levels[level];patch.level=level;
   }
 };
 update.dispose=()=>{
   for(const patch of patches)for(const g of patch.levels)if(g&&g!==patch.mesh.geometry)g.dispose();
 };
 return update;
}

// Cull the moving 38 m grass lattice in world space, before the expensive
// bending shader. Evaluate only on cell boundaries or sizeable camera moves.
// Four map texels bound the bilinear height. Do not reject a planted corner.
export function rollingGrass(geometry,map,pick){
 const {data,width,height}=map.image,attr=geometry.attributes.cell;
 const source=attr.array.slice(),dest=attr.array;
 attr.setUsage(T.DynamicDrawUsage);
 const view=new T.Frustum(),vp=new T.Matrix4(),last=new T.Vector3(Infinity,0,0);
 const turn=new T.Quaternion(),lens=new T.Matrix4();
 let cx,cz,prior;
 return (camera,p,count)=>{
   if(!camera){geometry.instanceCount=count;return}
   const x=Math.floor(p.x),z=Math.floor(p.z),eye=camera.position;
   if(x===cx&&z===cz&&count===prior&&eye.distanceToSquared(last)<.16&&
       Math.abs(turn.dot(camera.quaternion))>.9998&&lens.equals(camera.projectionMatrix))return;
   cx=x;cz=z;prior=count;last.copy(eye);turn.copy(camera.quaternion);lens.copy(camera.projectionMatrix);
   camera.updateMatrixWorld();
   view.setFromProjectionMatrix(vp.multiplyMatrices(lens,camera.matrixWorldInverse));
   let n=0;
   outer:for(let i=0;i<count*4;i+=4){
     const rx=source[i]-38*Math.floor((source[i]-x+19)/38);
     const rz=source[i+1]-38*Math.floor((source[i+1]-z+19)/38);
     // The walker can move one unit in either direction within the cell.
     if((rx-x-.5)**2+(rz-z-.5)**2>18.3**2)continue;
     const u=Math.floor((rx*pick.x+pick.z)*width-.5),v=Math.floor((rz*pick.y+pick.w)*height-.5);
     const a=Math.max(0,Math.min(width-1,u)),b=Math.max(0,Math.min(width-1,u+1));
     const j=Math.max(0,Math.min(height-1,v))*width,k=Math.max(0,Math.min(height-1,v+1))*width;
     let mask=0,low=65535,high=0;
     for(let q=0;q<4;q++){
       const t=4*((q<2?j:k)+(q%2?b:a)),h=data[t]*256+data[t+1];
       mask=Math.max(mask,data[t+2]);low=Math.min(low,h);high=Math.max(high,h);
     }
     if(mask/255+.19*source[i+2]<.377)continue;
     const y=(low+high)/4096-4;
     const pad=2.2+(high-low)/4096+.042*Math.hypot(rx-eye.x,y-eye.y,rz-eye.z);
     for(const plane of view.planes){
       const d=plane.normal;
       if(d.x*rx+d.y*y+d.z*rz+plane.constant < -pad)continue outer;
     }
     for(let t=0;t<4;t++)dest[n++]=source[i+t];
   }
   geometry.instanceCount=n/4;
   if(n)attr.needsUpdate=true;
 };
}
