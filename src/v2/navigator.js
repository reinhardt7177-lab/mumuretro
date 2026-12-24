import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {loadNavigator,buildNavigator} from '../sphere/Navigator.js';
import {actionContract} from '../sphere/ActionPoses.js';
import {V} from './paint.js';
import {slash,span} from './slash.js';

const navigatorLoaded=loadNavigator();

// The GLB has wrist weights but no finger joints. Keep the source geometry
// intact and replace only the hand triangles on this preview instance.
function gloves(actor,nav,motion){
 const body=actor.getObjectByName('Navigator_body')??actor.getObjectByProperty('isSkinnedMesh',true);
 if(!motion||!body?.geometry.index)return null;
 const {index,attributes:{skinWeight,skinIndex}}=body.geometry;
 const hands=['Right','Left'].map(side=>body.skeleton.bones.indexOf(nav.bones[side+'Hand']));
 if(hands.includes(-1))return null;
 const distal=new Uint8Array(skinIndex.count);
 for(let i=0;i<distal.length;++i)for(let k=4*i;k<4*i+4;++k)
   if(skinWeight.array[k]>.5&&hands.includes(skinIndex.array[k]))distal[i]=1;
 const kept=[];
 for(let i=0;i<index.count;i+=3){
   const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
   if(!distal[a]||!distal[b]||!distal[c])kept.push(a,b,c);
 }
 if(kept.length===index.count)return null;
 const geometry=new T.BufferGeometry();
 for(const [name,attribute] of Object.entries(body.geometry.attributes))geometry.setAttribute(name,attribute);
 body.geometry=geometry.setIndex(kept);
 const material=new T.MeshLambertMaterial({vertexColors:true,emissive:0x080506});
 return ['Right','Left'].map((side,i)=>{
   const {geo,update}=motion.glove(i);
   const mesh=new T.Mesh(geo,material);
   mesh.name='Navigator glove '+side;
   mesh.quaternion.copy(nav.poseLayer.grips[side].quaternion);
   mesh.scale.setScalar(100); // armature units are centimetres
   mesh.castShadow=mesh.receiveShadow=true;
   mesh.frustumCulled=false;
   nav.bones[side+'Hand'].add(mesh);
   return {mesh,update};
 });
}

// 허리의 수첩과 망원경은 손톱만 한 조각 열일곱을 재료 여덟으로 따로 그리고 있었다.
// 같이 움직이는 것끼리 하나로 붙인다. 색은 꼭짓점에, 거칠기와 쇠붙이 정도는 작은 표에 적는다.
function bundle(nav){
 const swatches=[],kit=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1});
 const cover=nav.book.getObjectByName('Cover'),hinge=cover?.parent,inverse=new T.Matrix4();
 kit.name='허리 소품';
 function join(group,skip){
   const parts=[];
   group.updateMatrixWorld(true);inverse.copy(group.matrixWorld).invert();
   const collect=o=>{
     if(o===skip)return;
     if(o.isMesh&&o.visible&&!o.material.map&&o.material.isMeshStandardMaterial)parts.push(o);
     o.children.forEach(collect);
   };
   collect(group);
   if(parts.length<2)return;
   const pieces=parts.map(o=>{
     const {color,roughness,metalness}=o.material,from=o.geometry.index?o.geometry.toNonIndexed():o.geometry,geo=new T.BufferGeometry(),n=from.attributes.position.count;
     let i=swatches.findIndex(([r,m])=>r===roughness&&m===metalness);if(i<0)i=swatches.push([roughness,metalness])-1;
     geo.setAttribute('position',from.attributes.position.clone());geo.setAttribute('normal',from.attributes.normal.clone());
     geo.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:n},()=>color.toArray()).flat(),3));
     geo.setAttribute('uv',new T.Float32BufferAttribute(Array.from({length:n},()=>[(i+.5)/16,.5]).flat(),2));
     return geo.applyMatrix4(o.matrixWorld).applyMatrix4(inverse);
   });
   const mesh=new T.Mesh(mergeGeometries(pieces),kit);
   mesh.name=group.name+' 묶음';mesh.receiveShadow=parts[0].receiveShadow;mesh.castShadow=parts[0].castShadow;
   for(const o of parts){o.removeFromParent();for(const child of [...o.children])if(child!==skip&&!parts.includes(child))group.attach(child)}
   group.add(mesh);
 }
 // 표지는 읽을 때 따로 펼쳐지고, 책과 망원경은 손으로 옮겨 간다.
 const bookSlot=nav.book.parent,scopeSlot=nav.scope.parent;
 if(hinge)join(hinge);
 join(nav.book,hinge);join(nav.scope);join(bookSlot,nav.book);join(scopeSlot,nav.scope);
 const table=new Uint8Array(64);swatches.forEach(([r,m],i)=>table.set([0,r*255,m*255,255],i*4));
 kit.roughnessMap=kit.metalnessMap=new T.DataTexture(table,16,1);kit.roughnessMap.needsUpdate=true;
}

// The original navigator has skinned hands. Keep the prop origins in player
// space, with the palm sockets sampled after locomotion and the action pose.
export async function navigatorPreview(glider,art){
 if(!await navigatorLoaded||!actionContract())return null;
 const actor=buildNavigator(glider),nav=actor.userData.navigator;
 bundle(nav);
 const vector=V();
 const right=new T.Group(),left=new T.Group(),band=new T.Group(),badge=new T.Group();
 actor.add(right,left,band,badge);
 function grip(side,mount){
   const local=actor.worldToLocal(nav.gripWorld(side,vector));
   mount.position.copy(local);
 }
 function moveBand(){
   actor.updateMatrixWorld(true);
   const wrist=actor.worldToLocal(nav.bones.RightHand.getWorldPosition(vector));
   band.position.copy(wrist);
   const elbow=actor.worldToLocal(nav.bones.RightForeArm.getWorldPosition(vector));
   const axis=elbow.sub(band.position).normalize();
   band.quaternion.setFromUnitVectors(up,axis);
   band.position.addScaledVector(axis,.24);
 }
 const up=V(0,1,0);
 right.scale.setScalar(.8);left.scale.setScalar(.8);
 left.rotation.x=-1.32;
 band.scale.setScalar(.84);
 badge.position.set(0,1.052,-.185);
 badge.scale.setScalar(.6);
 actor.updateMatrixWorld(true);nav.bones.Spine01.attach(badge); // 뛰어도 등에 붙어 있다
 function pose(a,p,active){
   const ready=active&&a.foe&&(p.grounded||a.trial&&(a.swing||a.cast))&&a.hp;
   if(ready){
     const f=a.swing?1-a.swing/span(a.combo):0;
     const sweep=Math.sin(Math.PI*f);
     if(a.art==='sword'){
       const side=a.combo===2?-1:1;
       nav.solvePalm('Right',vector.set(-.32+.26*side*Math.sin((f-.5)*Math.PI)*sweep,.855+.23*sweep,.23+.31*sweep),1);
       right.rotation.x=-.52+.59*sweep;
     }else{
       nav.solvePalm('Left',vector.set(.28,1.08,.52),1);
       nav.solvePalm('Right',vector.set(-.21,1.055,a.art==='spell'?.51:.19+.23*a.cast),1);
     }
     grip('Right',right);grip('Left',left);
   }
   moveBand();
 }
 const motion=art?.effects;
 const digits=gloves(actor,nav,motion);
 if(digits)band.scale.setScalar(.69);
 const wrist=new T.Quaternion(),goal=new T.Quaternion();
 const align=[new T.Quaternion().setFromEuler(new T.Euler(0,-Math.PI/2,2.90,'ZYX')),
   new T.Quaternion().setFromAxisAngle(V(0,0,1),-Math.PI/2)];
 const forward=V(0,0,1);
 const unalign=align.map(q=>q.clone().invert());
 const correction=new T.Quaternion();
 const offset=new T.Quaternion(),basis=new T.Quaternion(),local=new T.Quaternion();
 const rotation=new T.Euler(0,0,0,'YXZ');
 // Apply actor-space deltas to the freshly sampled skeleton. The imported
 // bones have different rest axes on the two sides.
 function turn(name,x,y,z){
   const bone=nav.bones[name];
   bone.parent.getWorldQuaternion(basis).invert().multiply(actor.quaternion);
   offset.setFromEuler(rotation.set(x,y,z));
   bone.quaternion.premultiply(local.copy(basis).multiply(offset).multiply(basis.invert()));
 }
 function leg(side,i,spread){
   const v=joints;
   turn(side+'UpLeg',-v[i],0,spread);
   turn(side+'Leg',v[i+1],0,0);
   turn(side+'Foot',v[i]-v[i+1],0,-spread);
 }
 function palm(i,side,mount,wet){
   const v=joints,hold=v[28+i];
   wrist.copy(mount.quaternion);
   if(digits&&!wet){
     goal.copy(wrist).multiply(align[i]);
     wrist.setFromAxisAngle(forward,v[30+i]).slerp(goal,hold);
   }
   nav.solvePalm(side,vector.fromArray(v,6+i*3),wet?1:v[27],wrist);
   if(!digits){grip(side,mount);return}
   const {mesh}=digits[i],hand=mesh.parent;
   mesh.worldToLocal(nav.bones[side+'ForeArm'].getWorldPosition(vector)).negate();
   motion.wrist(vector.x,vector.y,vector.z,hold);
   correction.fromArray(motion.correction);
   hand.quaternion.multiply(mesh.quaternion).multiply(correction)
     .multiply(local.copy(mesh.quaternion).invert());
   grip(side,mount);
   if(hold>.001){
     mesh.localToWorld(vector.set(0,-.035,.078));
     mount.position.lerp(actor.worldToLocal(vector),hold);
     actor.getWorldQuaternion(basis).invert();
     mesh.getWorldQuaternion(goal).premultiply(basis).multiply(unalign[i]);
     mount.quaternion.slerp(goal,hold);
   }
 }
 const cutting=slash(),joints=new Float32Array(40);
 let heading=0,bank=0,rush=0;
 // 온몸으로 벤다. 팔만 움직이던 자세 위에 몸통·다리·손을 덮어쓴다.
 function strike(cut){
   const w=cut.weight,v=joints,to=(i,x)=>{v[i]+=(x-v[i])*w};
   if(w<.001)return;
   to(6,cut.hand.x);to(7,cut.hand.y);to(8,cut.hand.z);
   to(9,.30);to(10,1.02+.10*cut.lean);to(11,-.10-.22*cut.lean);
   to(12,cut.lean);to(13,cut.turn);to(14,cut.roll);to(15,-.72*cut.lean);
   const s=cut.step,bend=.17+.20*Math.abs(s);
   to(16,bend-s*.62);to(17,2*bend);to(18,bend+s*.62);to(19,2*bend);
   to(24,.70*(1-Math.cos(bend)*Math.cos(s*.62))-cut.hop);
   v[1]=Math.max(v[1],w);v[27]=Math.max(v[27],w);v[28]=Math.max(v[28],w);
 }
 function animate(a,p,active,t,dt){
   const wet=p.swim&&active;
   const ready=active&&(p.grounded||a.trial&&(a.swing||a.cast))&&(a.hurt||a.hp&&(a.foe||a.swing||a.cast||a.dash));
   const mode=!active?5:wet?4:!ready?0:a.art==='bow'?2:a.art==='spell'?3:1;
   motion.motion(t,dt,mode,Math.hypot(p.vx,p.vz),Math.min(3,a.combo),a.swing/span(a.combo)*(a.combo>=3?.51:.33),a.cast,a.dash,a.hurt,
     a.shot?a.shot.t/a.shot.duration:0,actor.rotation.y,a.dx,a.dz);
   joints.set(motion.joints.subarray(0,40));
   const v=joints,cut=cutting(a.combo,mode===1?a.swing:0,dt);
   if(!wet)strike(cut);
   actor.rotation.set(wet?v[3]:0,(active?v[34]:actor.rotation.y)+(wet?0:cut.spin),wet?v[5]:0,'YXZ');
   if(digits){digits[0].update();digits[1].update()}
   if(wet){
     // Pivot around the shoulders without changing the travel collider.
     vector.set(0,1.128*actor.scale.y,0).applyQuaternion(actor.quaternion);
     actor.position.set(p.x,v[4],p.z).sub(vector);
   }
   if(wet||v[1]>.002){
     if(!wet){
       actor.position.y=p.y-v[24]*actor.scale.y;
       const push=cut.push*cut.weight;
       actor.position.x+=Math.sin(actor.rotation.y)*push;actor.position.z+=Math.cos(actor.rotation.y)*push;
     }
     turn('Spine02',v[12],v[13],v[14]);
     turn('Head',v[15],-v[13]*.78,v[39]);
     leg('Right',16,v[38]-v[25]);leg('Left',18,v[38]+v[25]);
     right.rotation.set(v[20],v[21],v[22],'YXZ');
     if(!wet&&cut.weight>.001)right.quaternion.slerp(cut.tilt,cut.weight);
     left.rotation.set(0,0,v[23]);
     palm(0,'Right',right,wet);palm(1,'Left',left,wet);
   }
   else if(dt>0){
     // 속도를 내면 앞으로, 방향을 틀면 안쪽으로 몸을 기울인다.
     const speed=p.grounded?Math.hypot(p.vx,p.vz):0,k=1-Math.exp(-dt*9);
     const spin=Math.atan2(Math.sin(p.face-heading),Math.cos(p.face-heading))/dt;
     rush+=(T.MathUtils.clamp((speed-2.4)/5.3,0,1)-rush)*k;
     bank+=(T.MathUtils.clamp(spin*.035,-.24,.24)*rush-bank)*k;
     if(rush>.01){turn('Hips',.17*rush,0,-bank);turn('Head',-.13*rush,0,bank*.6)}
   }
   heading=p.face;
   moveBand();
 }
 actor.userData.sockets={right,left,band,badge,pose:motion?animate:pose,motion,
   // 돌에 걸터앉는다. 엉덩이가 돌에 닿을 만큼 몸을 내리고 무릎을 접는다.
   sit(){
     actor.position.y-=.43*actor.scale.y;
     for(const [side,s] of [['Right',1],['Left',-1]]){turn(side+'UpLeg',-1.42,0,s*.1);turn(side+'Leg',1.36,0,0);turn(side+'Foot',.06,0,0)}
     turn('Spine02',.07,0,0);
   },
   // 등에 올라탄다. 다리를 벌려 감싸고 갈기를 쥔다. beat는 발굽의 박자다.
   ride(seat,beat,rush){
     actor.position.y+=seat-.77*actor.scale.y;
     for(const [side,s] of [['Right',-1],['Left',1]]){
       turn(side+'UpLeg',-1.12-.05*beat,0,s*.62);turn(side+'Leg',1.18+.08*beat,0,0);turn(side+'Foot',-.12,0,-s*.30);
     }
     turn('Spine02',.12+.26*rush+.05*beat,0,0);turn('Head',-.05-.20*rush-.04*beat,0,0);
     nav.solvePalm('Right',vector.set(-.13,.98-.02*beat,.50),1);nav.solvePalm('Left',vector.set(.13,.98-.02*beat,.50),1);
   },
   bones:nav.bones,
   reach(amount){nav.solvePalm('Right',vector.set(-.24,1.22,.51),amount)}};
 return actor;
}
