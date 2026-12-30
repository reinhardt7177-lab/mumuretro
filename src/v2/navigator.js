import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {voyageModel} from './packedModel.js';
import {loadNavigator,buildNavigator} from '../sphere/Navigator.js';
import {actionContract} from '../sphere/ActionPoses.js';
import {V} from './paint.js';
import {slash,span} from './slash.js';
import {recoil,reloadPose} from './armory.js';
import {canReachCrown,crownPoint} from './crown.js';
import {heartHeight,BLOOM} from './arsenal.js';

const navigatorLoaded=loadNavigator(voyageModel);

// The GLB has wrist weights but no finger joints. Keep the source geometry
// intact and replace only the hands on this preview instance.
function gloves(actor,nav,motion){
 const body=actor.getObjectByName('Navigator_body')??actor.getObjectByProperty('isSkinnedMesh',true);
 if(!motion||!body?.geometry.index)return null;
 if(actor.getObjectByName('MarinerForearms')){
   // On the fitted pilot the entire legacy mesh is two fallback hands.
   // Keeping their wrist rings pinches through the new gloves during recoil.
   body.visible=false;
 }else{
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
 }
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
export async function navigatorPreview(glider,art,prepareFlight){
 if(!await navigatorLoaded||!actionContract())return null;
 return equipNavigator(buildNavigator(glider,prepareFlight),art?.effects);
}

export function equipNavigator(actor,motion){
 const {navigator:nav,glider}=actor.userData;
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
 // Use the same weapon mounts, IK and follow-through even on the JS path.
 // Only the base stance comes from here when the motion module is unavailable.
 function stance(a,ready){
   const v=joints;
   v.fill(0);v[34]=actor.rotation.y;
   if(!ready)return;
   v[1]=v[27]=1;
   if(a.art==='sword'){
     v[6]=-.32;v[7]=.855;v[8]=.23;v[20]=-.52;
   }else{
     v[6]=-.21;v[7]=1.055;v[8]=a.art==='spell'?.51:.19+.23*a.cast;
   }
   v[9]=.28;v[10]=1.08;v[11]=.52;
 }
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
 // Arms are solved at the centres of the curled gloves. The old sockets
 // sit on the palm's far edge, in joint centimetres. Translate back once.
 const gripSurface=[V(0,-.032,.071),V(0,-.031,.074)];
 const socketDelta=digits?.map(({mesh},i)=>nav.poseLayer.grips[i?'Left':'Right']
   .position.clone().applyQuaternion(mesh.quaternion.clone().invert()).multiplyScalar(.01).sub(gripSurface[i]));
 const handle=new T.Quaternion().setFromAxisAngle(V(0,-Math.sin(0.22),Math.cos(0.22)),Math.PI/2);
 // The open palm cradles the undercarriage, fingers along the cylinder.
 const reachAxis=V(-.64,.08,.76).normalize();
 const across=V(.45,-.88,.02).cross(reachAxis).normalize();
 const cradle=new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(across,V().crossVectors(reachAxis,across),reachAxis));
 const localGoal=V(),socket=V();
 function palm(i,side,mount,wet,stock,load){
   const v=joints,hold=stock?1:v[28+i];
   wrist.copy(mount.quaternion);
   localGoal.fromArray(v,6+i*3);
   if(stock){
     wrist.copy(right.quaternion).multiply(i?cradle:handle);
     const lift=T.MathUtils.clamp(-joints[20],-.3,.67);
     if(i)localGoal.set(.033+.074*load,-.056+.070*load-.004*lift*(1-load),.114-.028*load)
       .applyQuaternion(right.quaternion).add(right.position);
     localGoal.add(socket.copy(socketDelta[i]).applyQuaternion(wrist));
   }else if(digits&&!wet){
     goal.copy(wrist).multiply(align[i]);
     wrist.setFromAxisAngle(forward,v[30+i]).slerp(goal,hold);
   }
   nav.solvePalm(side,localGoal,wet?1:v[27],wrist);
   if(!digits){grip(side,mount);return}
   const {mesh}=digits[i],hand=mesh.parent;
   mesh.worldToLocal(nav.bones[side+'ForeArm'].getWorldPosition(vector)).negate();
   motion.wrist(vector.x,vector.y,vector.z,hold);
   correction.fromArray(motion.correction);
   hand.quaternion.multiply(mesh.quaternion).multiply(correction)
     .multiply(local.copy(mesh.quaternion).invert());
   grip(side,mount);
   if(hold>.001){
     mesh.localToWorld(i===0||stock?vector.copy(gripSurface[i]):vector.set(0,-.035,.078));
     mount.position.lerp(actor.worldToLocal(vector),hold);
     if(stock)return;
     actor.getWorldQuaternion(basis).invert();
     mesh.getWorldQuaternion(goal).premultiply(basis).multiply(unalign[i]);
     mount.quaternion.slerp(goal,hold);
   }
 }
 // The brass grip is part of Windseed. During a shot the pilot hangs
 // from the left bar and lets the starboard edge catch the updraft.
 // Transform the canopy about the measured grip, not the pilot's feet.
 const bar=V(.48,1.37,.16),pivot=V(),target=V();
 left.name='활공 손잡이 · 왼손';
 let sail=0;
 function carry(a,p,active,dt){
   if(glider.name!=='Windseed')return;
   if(!active||!a.trial||!p.gliding){
     if(sail){sail=0;glider.rotation.set(0,0,0);glider.position.setScalar(0)}
     return;
   }
   const engaged=!!(a.arm.aim||a.arm.holding||a.arm.sighting||a.cast||a.swing);
   const to=engaged?.673:.506;
   sail+=(to-sail)*(1-Math.exp(-11*dt));
   glider.rotation.set(.11*sail,.13*sail,-sail,'YXZ');
   pivot.copy(bar).applyQuaternion(glider.quaternion);
   if(a.art!=='bow')glider.position.copy(left.position).sub(pivot);
   else glider.position.copy(bar).sub(pivot);
 }
 function hang(v){
   if(v[1]<.002){
     // Keep the free wrist off the tilted right bar, ready to draw.
     v[6]=-.54;v[7]=.98;v[8]=.23;
     v[12]=.054;v[15]=-.11;
   }
   v[1]=1;
   v[9]=bar.x;v[10]=bar.y;v[11]=bar.z;v[23]=-.07;
   v[27]=v[29]=1;
   v[16]=.069;v[17]=.28;v[18]=.26;v[19]=.47;
   v[24]=.024;v[25]=.071;
 }
 const cutting=slash(),joints=new Float32Array(40);
 let heading=0,bank=0,rush=0;
 // 온몸으로 벤다. 팔만 움직이던 자세 위에 몸통·다리·손을 덮어쓴다.
 function strike(cut,dive){
   const w=cut.weight,v=joints,to=(i,x)=>{v[i]+=(x-v[i])*w};
   if(w<.001)return;
   to(6,cut.hand.x);to(7,cut.hand.y);to(8,cut.hand.z);
   to(9,.30);to(10,1.02+.10*cut.lean);to(11,-.10-.22*cut.lean);
   to(12,cut.lean);to(13,cut.turn);to(14,cut.roll);to(15,-.72*cut.lean);
   const s=cut.step,bend=.17+.20*Math.abs(s);
   to(16,bend-s*.62);to(17,2*bend);to(18,bend+s*.62);to(19,2*bend);
   to(24,.70*(1-Math.cos(bend)*Math.cos(s*.62))-cut.hop);
   if(dive&&!dive.landed){
     // Lead with the left knee and counterbalance the raised sword.
     // Both boots rejoin the planted pose before the edge reaches the snow.
     const f=dive.progress;
     const tuck=w*(1-T.MathUtils.smoothstep(f,.61,1));
     v[9]+=.229*tuck;v[10]+=.145*tuck;v[11]+=.19*tuck;
     v[12]+=.31*tuck;v[13]-=.14*tuck;v[15]-=.19*tuck;
     v[16]-=.43*tuck;v[17]+=.51*tuck;v[18]+=1.04*tuck;v[19]+=1.28*tuck;
     v[25]+=.19*tuck;
   }
   v[1]=Math.max(v[1],w);v[27]=Math.max(v[27],w);v[28]=Math.max(v[28],w);
 }
 // The feet brace before the wrist recovers. The pistol's slide, shoulder
 // and support hand all follow the same shot clock, including hit stop.
 function brace(a,p,t,gun,lean,follow){
   const v=joints,e=a.foe;
   const height=e&&canReachCrown(e,p)?crownPoint(e,target).y:e?heartHeight(e):0;
   const angle=e?T.MathUtils.clamp(Math.atan2(height-p.y-1.48,
     Math.max(.6,Math.hypot(e.x-p.x,e.z-p.z)-.6)),-.48,.5):0;
   v[1]=v[27]=1;
   if(gun){
     const load=follow;
     // Draw the stock in when sighting uphill. With the elbow locked,
     // the support fingers would otherwise fall behind the leather rest.
     const tuck=.04*T.MathUtils.smoothstep(angle,-.02,.505)*(1-load);
     const reach=.393-.05*lean-.102*load-tuck,rise=1.16+.22*angle+.034*lean-.18*load;
     v[6]=-0.073;v[7]=rise;v[8]=reach;
     v[9]=-.057+.134*load;v[10]=rise-.033+.19*load;v[11]=reach+.077+.038*load;
     v[12]=.14-.126*lean+.061*load;v[13]=-0.453+.092*lean+.24*load;v[14]=-.042*lean;
     v[15]=-.15-angle*.72+.38*load;v[20]=-angle-.19*lean-.69*load;v[21]=.014+.29*load;v[22]=.065+.75*load;
     v[23]=-.63;v[28]=1;v[29]=.64;
   }else{
     // Wind into the rear hip, then lead with the shoulder. Use the shot clock
     // for the follow-through, so the palm never jumps to a second wind-up.
     const travel=a.shot?.t||0,reach=follow;
     const w=1-T.MathUtils.smoothstep(travel,.151,.321);
     const turn=.16+.66*lean,extend=.44*reach+.063*Math.sin(Math.PI*reach);
     const to=(i,n)=>{v[i]+=(n-v[i])*w};
     to(6,-.5+.11*lean+.31*reach);to(7,1.14+lean*.25+.014*Math.sin(t*6)+reach*(angle*.32-.09));
     to(8,.3-.12*lean+extend);
     to(9,.27-.24*lean+.36*reach);to(10,1.13-.12*lean-.13*reach);to(11,.48+.11*lean-.71*reach);
     to(12,.081-.16*lean+reach*(.24+.17*lean));to(13,-turn+reach*(turn+.54));to(14,.097*lean-.24*reach);
     to(15,-.075-reach*(.2+.61*angle));to(20,.34);to(21,.59);to(22,-.58);to(23,.49);
     // Cup the rising bud with both palms, then roll the casting hand
     // away from the core as the petals part.
     to(28,0);to(29,0);
     to(30,2.87+.19*lean-2.16*reach);to(31,-2.12-.39*lean+1.48*reach);
     if(Math.hypot(p.vx,p.vz)<1.6){
       const bend=.27+.087*lean+.075*reach;
       to(16,bend-.24);to(17,2*bend-.13*reach);to(18,bend+.24);to(19,2*bend+.18*reach);
       to(24,.70*(1-Math.cos(bend)*Math.cos(.24)));to(25,.14+.055*lean);
     }
     return;
   }
   if(Math.hypot(p.vx,p.vz)<1.6){
     v[16]=.05;v[17]=.47;v[18]=.46;v[19]=.36;
     v[24]=.039+.024*lean;v[25]=.14;
   }
 }
 function animate(a,p,active,t,dt){
   const wet=p.swim&&active;
   const ready=active&&(p.grounded||a.trial&&(a.swing||a.cast||a.arm.holding||a.arm.sighting||a.arm.aim))&&(a.hurt||a.hp&&(a.foe||a.swing||a.cast||a.dash));
   const mode=!active?5:wet?4:!ready?0:a.art==='bow'?2:a.art==='spell'?3:1;
   const steady=ready&&a.hp&&!wet&&!a.swing&&!a.dash;
   const gun=steady&&a.art==='gun'&&(a.arm.aim||a.arm.sighting||a.arm.reloading);
   const magic=steady&&a.art==='spell'&&(a.arm.holding==='spell'&&!a.cast&&!a.shot||
     a.shot?.art==='spell'&&a.shot.charge>.12&&a.shot.t<.321&&!a.hurt);
   const lean=gun?recoil(a.arm.kick):magic?Math.min(1,(a.shot?.charge??a.arm.age)/BLOOM):0;
   const follow=gun?reloadPose(a.arm):magic?T.MathUtils.smoothstep(a.shot?.t||0,0,.136):0;
   if(motion){
     motion.motion(t,dt,mode,Math.hypot(p.vx,p.vz),Math.min(3,a.combo),a.swing/span(a.combo)*(a.combo>=3?.51:.33),a.cast,a.dash,a.hurt,
       a.shot?a.shot.t/a.shot.duration:0,actor.rotation.y,a.dx,a.dz,
       gun?1:magic?2:mode===1&&a.art==='sword'?3:0,lean,follow);
     joints.set(motion.joints.subarray(0,40));
   }else{
     if(wet){carry(a,p,false,dt);moveBand();return}
     stance(a,ready);
   }
   const v=joints,cut=cutting(a.combo,mode===1?a.swing:0,dt,a.riposte,!!a.dive);
   if(gun||magic)brace(a,p,t,gun,lean,follow);
   else if(!wet)strike(cut,a.dive);
   if(active&&a.trial&&p.gliding&&a.art!=='bow')hang(v);
   actor.rotation.set(wet?v[3]:0,(gun&&!a.arm.reloading)||magic?a.angle:(active?v[34]:actor.rotation.y)+(wet?0:cut.spin),wet?v[5]:0,'YXZ');
   if(digits){digits[0].update();digits[1].update()}
   if(wet){
     // Pivot around the shoulders without changing the travel collider.
     vector.set(0,1.128*actor.scale.y,0).applyQuaternion(actor.quaternion);
     actor.position.set(p.x,v[4],p.z).sub(vector);
   }
   if(wet||v[1]>.002){
     if(!wet){
       actor.position.y=p.y-v[24]*actor.scale.y;
       const push=gun||magic?0:cut.push*cut.weight;
       actor.position.x+=Math.sin(actor.rotation.y)*push;actor.position.z+=Math.cos(actor.rotation.y)*push;
     }
     turn('Spine02',v[12],v[13],v[14]);
     turn('Head',v[15],-v[13]*.78,v[39]);
     leg('Right',16,v[38]-v[25]);leg('Left',18,v[38]+v[25]);
     right.rotation.set(v[20],v[21],v[22],'YXZ');
     if(!wet&&!gun&&!magic&&cut.weight>.001)right.quaternion.slerp(cut.tilt,cut.weight);
     left.rotation.set(0,0,v[23]);
     const stock=gun&&digits;
     if(stock){
       // Match the order of rotations used by the independent muzzle.
       // As the stock rises the fingers stay below the leather fore-end.
       // Roll the raised bore less into the palm on the recoil peak.
       const uphill=Math.max(0,-v[20]-.19*lean-.69*follow);
       right.rotation.set(v[20]+.042*lean*uphill,.014,0,'YXZ');
       right.rotateZ(.082+.11*lean+.75*follow);
       right.rotateY(.29*follow);
     }
     palm(0,'Right',right,wet,stock,follow);
     palm(1,'Left',left,wet,stock&&!(a.trial&&p.gliding),follow);
   }
   else if(!active){
     // Dialogue and camera cuts can hold a single walk sample for many frames.
     // Never add another running lean to that held pose.
     rush=bank=0;
   }else if(dt>0){
     // 속도를 내면 앞으로, 방향을 틀면 안쪽으로 몸을 기울인다.
     const speed=p.grounded?Math.hypot(p.vx,p.vz):0,k=1-Math.exp(-dt*9);
     const spin=Math.atan2(Math.sin(p.face-heading),Math.cos(p.face-heading))/dt;
     rush+=(T.MathUtils.clamp((speed-2.4)/5.3,0,1)-rush)*k;
     bank+=(T.MathUtils.clamp(spin*.035,-.24,.24)*rush-bank)*k;
     if(rush>.01){turn('Hips',.17*rush,0,-bank);turn('Head',-.13*rush,0,bank*.6)}
   }
   carry(a,p,active,dt);
   heading=p.face;
   moveBand();
 }
 actor.userData.sockets={right,left,band,badge,pose:animate,motion,
   // The hands stay on the existing grips. Slipstream drag trails the boots
   // at speed, with slightly different flexion in the lead and trailing leg.
   soar(t,p,quiet){
     const load=T.MathUtils.smoothstep(Math.hypot(p.vx,p.vz),3,9.7);
     const swing=quiet?0:Math.sin(t*3.71+.42)*.053;
     const sink=T.MathUtils.smoothstep(-p.vy,0,3);
     for(const [side,s] of [['Left',1],['Right',-1]]){
       turn(side+'UpLeg',.105*load+s*swing,0,s*(.038+.047*load));
       turn(side+'Leg',(.17+.086*s)*load+.061*sink-s*swing,0,0);
       turn(side+'Foot',-.12*load+s*swing,-s*.09,0);
     }
   },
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
