import * as T from 'three';

// Never swap trees while flying. Replace tall nearby silhouettes once, leave
// the original ten-triangle cedars on the distant ridges.
export function treeLine(parent,native,cedar,light){
 const a=native.attributes.position;
 if(!cedar||a.count%30)return;
 const keep=[],near=[];
 for(let i=0;i<a.count;i+=30){
   const x=a.getX(i+1),z=a.getZ(i+1),y=a.getY(i),h=a.getY(i+16)-y;
   if(a.getX(i+16)!==x||a.getZ(i+16)!==z||h<=0)return;
   if(Math.abs(x)<63&&z>-64&&h>2.12){
     const radius=Math.hypot(x-a.getX(i),z-a.getZ(i));
     const w=Math.max(h*.82,radius*5.4);
     near.push([x,y-.13,z,w,h+.13,w,i*.207]);
   }else for(let j=0;j<30;j++)keep.push(i+j);
 }
 if(!near.length)return;
 native.setIndex(keep);
 const trees=place(parent,'산전나무',near,cedar,light);
 const tint=new T.Color();
 for(let i=0;i<near.length;i++){
   const v=.5+.5*Math.sin(2.21*i+.5);
   trees.setColorAt(i,tint.setRGB(.77+.49*v,.87+.23*v,1.09-.43*v));
 }
}

// Root or hang the Blender models on the actual native grids. No cloned
// textures or collision bodies are needed behind the navigable area.
function place(parent,name,rows,geometry,material){
 const batch=new T.InstancedMesh(geometry,material,rows.length);
 batch.name=name;batch.userData.bed=true;
 const m=new T.Matrix4(),s=new T.Vector3();
 rows.forEach(([x,y,z,w,h,d,a],i)=>batch.setMatrixAt(i,m.makeRotationY(a).scale(s.set(w,h,d)).setPosition(x,y,z)));
 parent.add(batch);
 return batch;
}

export function moraine(parent,lip,bridge,kit,art){
 const icicles=[],ledges=[];
 const p=bridge.attributes.position;
 for(let r=10;r<=52;r++){
   if(r%3===1)continue;
   const i=r*15+6;
   const h=.54+.58*Math.abs(Math.sin(4.93*r))+.55*Math.sin(r*1.09)**8;
   const w=.76+.34*Math.sin(12.87*r);
   icicles.push([p.getX(i),p.getY(i)-h*.78,p.getZ(i)-.17,w,h,w,.39*Math.cos(r*1.69)]);
 }
 for(let j=12;j<264;j+=3){
   const lane=j%2===0?26:17;
   const i=277*lane+j;
   const x=lip.getX(i),y=lip.getY(i),z=lip.getZ(i);
   if(Math.abs(x)>74||Math.abs(x+6)<12.6)continue;
   const k=.95+.67*(.5+.5*Math.sin(j*.947));
   const h=k*(1.73+.57*Math.sin(j*3.118));
   ledges.push([x,y-h*2.31,z-.16,2.19*k,h,1.48*k,.61*Math.sin(j*9.45)]);
 }
 for(const [x,y,z,k] of [[-6.1,35.9,-57.4,1.33],[-5.7,24,-51.8,.83],[-6.5,20.9,-47.7,.92],
   [-6.6,12,-44,.84],[-20.9,34.6,-55.7,1.44],[7.29,34.1,-54.48,1.16],[6.83,30.1,-52.2,.88]]){
   ledges.push([x,y-k*3.69,z+.38,.97*k,k*1.31,1.67*k,x*.05]);
 }
 const rock=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 art.surface(rock,'rock');
 const ledge=place(parent,'물빛이 번진 절리',ledges,kit.MossLedge,rock);
 if(ledge)ledge.userData.horizon=['FarLedge',83];
 const ice=new T.MeshLambertMaterial({vertexColors:true,emissive:0x287390,side:T.DoubleSide});
 place(parent,'구름다리의 고드름',icicles,kit.IceEaves,ice);
}
