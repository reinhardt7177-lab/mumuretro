import * as T from 'three';

const tau=2*Math.PI;

// Stand at Y=0 in local coordinates. The first of the sixteen bays faces
// the gangplank. All the other bays share one copy of the rope and flags.
export function makeDeck(art){
 const root=new T.Group();
 root.name='나루 서쪽 대련장';
 function add(geometry,mat,x=0,y=0,z=0){
   const m=new T.Mesh(geometry,mat);
   m.name=geometry.name;m.receiveShadow=true;
   m.position.set(x,y,z);root.add(m);return m;
 }
 if(!art){
   const wood=new T.MeshLambertMaterial({color:0x946048});
   const gold=new T.MeshBasicMaterial({color:0xffd677,side:T.DoubleSide});
   add(new T.CylinderGeometry(9.48,9.23,1.73,64),wood,0,-.866);
   add(new T.BoxGeometry(3.49,.239,6.22),wood,0,-.12,-12.207);
   for(const r of [1.27,3.75,8.31])add(new T.RingGeometry(r-.129,r,64),gold,0,.012).rotation.x=-Math.PI/2;
   return {root,lower(){}};
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 add(art.TideFloor,mat);
 add(art.TidePlank,mat);
 const end=add(art.TideEnd,mat);
 end.rotation.y=Math.PI;
 const rail=new T.InstancedMesh(art.TideRail,mat.clone(),15);
 const rotation=new T.Matrix4();
 for(let i=0;i<15;i++)rail.setMatrixAt(i,rotation.makeRotationY(Math.PI+tau*(i+1)/16));
 rail.name='열다섯 칸의 신호기';rail.receiveShadow=true;root.add(rail);
 let lowered=0;
 return {root,lower(duel,dt){
   // Keep ropes out of the sightline as the camera circles the rim.
   const to=duel?1:0;
   if(lowered===to)return;
   lowered=T.MathUtils.damp(lowered,to,6.8,dt);
   if(Math.abs(lowered-to)<.001)lowered=to;
   end.position.y=rail.position.y=-.82*lowered;
 }};
}
