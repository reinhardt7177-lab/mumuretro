// All offsets are in mill space. Keep the latch in the hinged leaf's
// coordinate system and the fixed keeper on the upstream bank.
import * as T from 'three';
import {fixture,sceneryKit} from './postalArt.js';
import {lensDistance} from './coastDetail.js';

const smooth=T.MathUtils.smoothstep;
function bow(port){
 // The foot of the six sails. Fine mist is raised once per passing blade.
 // Vertex colours include a soft outside edge. A single unlit strip avoids
 // a second translucent particle system or a full-screen pass.
 const points=[],tints=[],indices=[],segments=40;
 const hues=[0x906fff,0x876aff,0x4b94ff,0x31e8e4,0xaaff71,0xffef70,0xffad45,0xff6842,0xff514b];
 const width=hues.length;
 for(let i=0;i<=segments;i++){
   const u=i/segments,a=(.072+.856*u)*Math.PI;
   const strength=Math.min(1,Math.sin(u*Math.PI)*2.1);
   for(let j=0;j<width;j++){
     const k=i*width+j,r=1.633+j*.045,c=new T.Color(hues[j]);
     points.push(r*Math.cos(a),r*Math.sin(a),0);
     tints.push(c.r,c.g,c.b,strength*[0,.55,.84,1,1,1,.88,.58,0][j]);
     if(i&&j)indices.push(k-width-1,k,k-1,k-width-1,k-width,k);
   }
 }
 const geo=new T.BufferGeometry();
 geo.setIndex(indices);
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(tints,4));
 geo.computeBoundingSphere();
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
 const mist=new T.Mesh(geo,mat);
 mist.position.set(9.678,1.303,.006);
 mist.name='여울의 무지개';mist.visible=false;mist.renderOrder=4;port.add(mist);
 return mist;
}

export function millworks({parent,race,hinge,plain,gate,lift}){
 const arch=bow(parent);
 let works,started=false;
 // Prepare on the approach to the village. A fresh game on the ship, a
 // glacier walk or an arena never waits for these purely ornamental pieces.
 function dress(kit){
   const pieces=['TroughLeaf','LatchTongue','LatchPost','FrostGantry','RimeFringe','LiftEnamel','Yoke','PacketBell','BellTongue'];
   if(!pieces.every(k=>kit?.has(k)))return;
   const [leaf,claw,post,frame,rime,deck,yoke,bell,hammer]=pieces.map(k=>fixture(kit,k,false));
   const bracket=new T.Group();
   bracket.name='노란 기 앞의 종';bracket.position.set(18.8,9.278,6.43);bracket.rotation.y=Math.PI;parent.add(bracket);
   bracket.add(yoke,bell,hammer);hammer.position.set(1.08,-.03,0);bell.position.set(1.08,0,0);
   race.add(frame,rime,post);frame.position.z=-4.43;rime.position.set(0,2.22,-4.43);
   hinge.add(leaf,claw);claw.position.set(1.178,.437,-1.84);
   lift.add(deck);
   const distant=parent.getObjectByName('출항종 원경');
   works={leaf,claw,post,frame,rime,deck,bracket,bell,hammer,distant};
   for(const item of [leaf,claw,post,frame,rime,deck,bracket])item.visible=false;
 }
 const centre=new T.Vector3(8.6,7,-5.4);
 return (camera,fit,thaw,water,angle,departure,night,quiet)=>{
   const d=centre.distanceTo(camera.position)*lensDistance(camera);
   if(!started&&d<59){
     started=true;sceneryKit('waterworks').then(dress);
   }
   arch.visible=d<43&&water>2.04&&night<.97&&camera.position.z>.88;
   if(arch.visible){
     const pulse=quiet?.55:.5+.5*Math.cos(6*(angle-.207));
     arch.material.opacity=(.24+.33*pulse)*smooth(water,2.04,2.86)*(1-night)*smooth(camera.position.z,.88,3.81)*(1-smooth(d,35,43));
     arch.scale.setScalar(.96+.075*pulse);
   }
   if(!works)return;
   const {leaf,claw,post,frame,rime,deck,bracket,bell,hammer}=works;
   const near=d<(leaf.visible?43:38);
   plain.visible=gate.visible=!near;
   leaf.visible=claw.visible=post.visible=frame.visible=deck.visible=near;
   rime.visible=near&&thaw<.993;
   bracket.visible=d<(bracket.visible?57:51);
   if(works.distant)works.distant.visible=!bracket.visible;
   if(near){
     claw.rotation.x=1.361*(1-smooth(fit,.771,.987));
     if(rime.visible)rime.scale.y=rime.scale.x*(1-thaw);
   }
   if(bracket.visible){
     // A single strike when the rope reaches the top. The flag stays up.
     const t=departure-8;
     const decay=t>=0&&t<3.66?Math.exp(-1.56*t):0;
     bell.rotation.z=decay*.825*Math.sin(t*8.08);
     hammer.rotation.z=bell.rotation.z-decay*.428*Math.sin(t*12.1);
   }
 };
}
