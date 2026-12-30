import * as T from 'three';

// One dynamic batch. Shards start on the contact surface, even when the
// target moves or falls away. Blue motes travel back only on a refund.
export function strikeWake(scene){
 const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),
   new T.MeshBasicMaterial({toneMapped:false}),3*24);
 mesh.name='StrikeWake';mesh.visible=false;mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 scene.add(mesh);
 const slots=Array.from({length:3},()=>({age:1,life:0})),d=new T.Object3D();
 const white=new T.Color(0xfff6cd),cool=new T.Color(0x61fff0);
 const colors={sword:new T.Color(0xffb243),gun:new T.Color(0x86eaff),spell:new T.Color(0xf29cff)};
 let cursor=0;
 function hit(e,p,art,heavy,combo){
   if(!Object.hasOwn(colors,art))return;
   const {gem,refund,timed,linked}=e.contact??{};
   const a=slots[cursor++%slots.length];
   const dx=e.x-p.x,dz=e.z-p.z,r=Math.hypot(dx,dz)||1;
   const reach=Math.min(.85,(e.boss?.9:.53)/r);
   a.x=gem?.x??e.x-dx*reach;a.z=gem?.z??e.z-dz*reach;
   a.y=gem?.y??e.y+(e.up||0)+(e.tern?1.31:e.royal?1.66:e.boss?1.27:.87);
   a.s=dx/r;a.c=dz/r;a.art=art;a.refund=refund>0;
   a.size=heavy?1.37:timed?1.12:.85;
   a.age=0;a.life=a.refund?.51:art==='gun'?.19:heavy?.41:.28;
   a.count=art==='gun'&&!heavy?7:heavy?19:12;
   a.lean=combo===2?-1:1;a.accent=linked||timed;
 }
 function step(dt,p){
   let count=0;
   for(const a of slots){
     if(a.age>=a.life)continue;
     const u=a.age/a.life,fade=1-u,theta=1-fade*fade;
     a.age+=dt;
     for(let i=0;i<a.count;i++){
       const t=i*2.4,side=Math.cos(t),rise=Math.sin(t);
       let x,y,z,w=.025*a.size*fade,len=w*4;
       if(a.art==='gun'){
         // A low cone of metal sparks travels back along the shot normal.
         x=side*.61;y=rise*.61+.32;z=-.35-(i%4)*.17;
       }else if(a.art==='spell'){
         x=Math.cos(t+u*2.4);z=Math.sin(t+u*2.4);y=rise*.78+.27;
         w*=1.72;len=w*2;
       }else{
         // The two crossing cuts spray along opposite diagonals.
         x=side;y=.28+side*.61*a.lean+rise*.46;z=rise*.61;
       }
       let vx=x*a.c+z*a.s,vz=z*a.c-x*a.s;
       const radius=(.19+theta*(.8+(i%5)*.23))*a.size;
       d.position.set(a.x+vx*radius,a.y+y*radius-.67*u*u,a.z+vz*radius);
       if(a.refund&&i<5){
         const f=u*u;
         d.position.x+=(p.x-d.position.x)*f;
         d.position.y+=(p.y+1-d.position.y)*f+Math.sin(u*Math.PI)*.47;
         d.position.z+=(p.z-d.position.z)*f;
         w=.046*(1-f);len=w*1.7;
       }
       d.rotation.set(-Math.atan2(y,Math.hypot(vx,vz)),Math.atan2(vx,vz),t,'YXZ');
       d.scale.set(w,w,len);d.updateMatrix();
       mesh.setMatrixAt(count,d.matrix);
       mesh.setColorAt(count++,a.refund&&i<5||a.accent&&i%2?cool:i%3?colors[a.art]:white);
     }
   }
   mesh.visible=count>0;mesh.count=count;
   if(count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
 function clear(){for(const a of slots)a.age=a.life;mesh.visible=false}
 return {hit,step,clear};
}
