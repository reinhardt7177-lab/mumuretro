import * as T from 'three';
import {joint} from './model.js';
import {V} from './paint.js';
import {ground} from './ground.js';
import {span,glow} from './slash.js';
import {flightPoint,flightFraction,targetHeight,shotTarget} from './arsenal.js';

const gold=0xffbf3d,light=0xfff5b5,aqua=0x44eaff;
function radiant(group,amount){
 group.children[0].material=group.children[0].material.clone();
 group.children[0].material.emissive.setHex(amount);
 return group;
}
function ornament(art,id,name,parent){
 const mesh=new T.Mesh(art.geometry(id),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.name=name;mesh.visible=false;parent.add(mesh);
 return mesh;
}
function relics(avatar,art,arms){
 const {armR,armL}=avatar.userData;
 const gear=avatar.userData.sockets;
 const hand=gear?.right??armR.userData.lower;
 const pivot=gear?V(0,-.3,0):V();
 let blade;
 if(arms.blade){
   blade=arms.blade;blade.name='달빛검 · 여울';
   blade.castShadow=true;hand.add(blade);
   if(!gear)blade.position.y=-.3;
 }else if(art){
   const mesh=art.geometry(5);mesh.computeVertexNormals();
   blade=new T.Mesh(mesh,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x0b2234}));
   blade.name='달빛검 · 별돛 결정';blade.position.copy(pivot);blade.castShadow=true;hand.add(blade);
 }else{
 const j=joint(hand,pivot);
 j.beam(0x2f3071,V(0,-.3,-.18),V(0,-.3,.22),.096);
 j.box(gold,0,-.3,.18,.55,.079,.096);
 j.box(0x137caa,0,-.3,.79,.183,.078,1.1);
 j.box(aqua,0,-.3,.851,.132,.093,1.218);
 j.box(light,0,-.3,.891,.05,.098,1.252);
 j.box(gold,0,-.3,.23,.22,.15,.22,0,.785);
 j.ball(aqua,0,-.21,.23,.128,.13,.143);
 j.box(aqua,0,-.3,1.438,.133,.064,.133,0,.785);
 blade=radiant(j.finish(),0x163757);
 }
 // The fallback skeleton has shorter fingers. Lift the blade about its
 // guard if the finishing wrist would carry the measured tip through ice.
 const tip=V(),hilt=V(),raise=V(),up=V(0,1,0),axis=new T.Quaternion();
 function clearSnow(p){
   blade.getWorldPosition(hilt);blade.localToWorld(tip.set(.124,0,1.53));
   const floor=p.y+.04;
   if(tip.y>=floor)return;
   tip.sub(hilt);
   const length=tip.length();
   if(length<.001)return;
   const delta=Math.asin(T.MathUtils.clamp((floor-hilt.y)/length,-1,1))-Math.asin(tip.y/length);
   raise.crossVectors(tip,up).normalize().applyQuaternion(hand.getWorldQuaternion(axis).invert());
   blade.quaternion.premultiply(axis.setFromAxisAngle(raise,delta));
 }
 const left=gear?.left??armL.userData.lower;
 let bow;
 if(art){
   bow=ornament(art,9,'별날개 활',left);
   if(!gear?.motion)bow.rotation.set(gear?-left.rotation.x:1.51,0,-.19);
   if(!gear)bow.position.y=-.3;
 }else{
   const b=joint(left,pivot);
   for(const s of [-1,1]){
     b.lock(gold,[[0,-.3,0],[0,-.21,s*.4],[0,.047,s*.83]],.069);
     b.beam(light,V(0,.047,s*.83),V(0,.28,0),.018);
     b.ball(aqua,0,-.18,.45*s,.145,.131,.175);
   }
   bow=radiant(b.finish(),0x5e3603);
   bow.rotation.y=-.92;
 }
 if(gear){blade.position.setScalar(0);bow.position.setScalar(0)}
 const medal=joint(gear?.badge??avatar);
 const y=gear?0:1.778,z=gear?0:-.43;
 medal.box(gold,0,y,z,.18,.18,.036,0,0,.785);
 medal.box(aqua,0,y,z-.026,.106,.106,.02,0,0,.785);
 const badge=radiant(medal.finish(),0x483426);
 return (a,p,active,t,dt,master)=>{
   const ranged=a.arm.holding||a.arm.sighting||a.arm.aim;
   const holding=active&&a.hp&&(a.foe||a.swing||a.cast)&&(p.grounded||a.trial&&(a.swing||a.cast||ranged))&&!p.swim;
   if(holding&&(a.cast||a.swing||ranged))avatar.rotation.y=a.angle;
   gear?.pose(a,p,active,t,dt);
   arms.pose(a,p,t,avatar,active,master);
   badge.visible=a.crowned;
   if(arms.gun.visible||arms.flower.visible||a.cast&&a.art==='spell'){blade.visible=bow.visible=false;return}
   if(gear?.motion){
     const v=gear.motion.joints;
     blade.visible=!!holding&&v[36]>.018;
     bow.visible=!!holding&&v[37]>.018;
     blade.scale.setScalar(v[36]);bow.scale.setScalar(v[37]);
     return;
   }
   blade.visible=!!holding&&a.art==='sword';
   bow.visible=!!holding&&a.art==='bow';
   if(art&&bow.visible)bow.rotation.z=-.19+(a.shot?.art==='bow'?art.effects.pose[8]:0);
   if(!holding)return;
   if(blade.visible){
     const f=a.swing?1-a.swing/span(a.combo):0;
     if(!gear)armR.rotation.z=-.83-.24*Math.sin(f*Math.PI);
     blade.rotation.y=gear&&arms.blade?0:gear?(a.swing?(a.combo===2?-1:1)*(f-.5)*2.69:-.68):-.66+(a.swing?2.55*f-.73:0);
     blade.rotation.x=gear?0:-.16;
     if(gear&&arms.blade){
       blade.rotation.z=0;
       if(a.dive?.landed)clearSnow(p);
     }
   }else{
     if(!gear){
       armL.rotation.x=-1.51;armR.rotation.x=-1.17+a.cast*.8;
       armL.rotation.z=.64;armR.rotation.z=-.39;
     }
     if(a.cast)avatar.rotation.y=a.angle;
   }
 };
}

function nativeArts(scene,art,arms){
 const {frame,pose,stream}=art.effects;
 const arrow=ornament(art,10,'별화살',scene),spell=ornament(art,11,'결정화',scene);
 const data=new T.InterleavedBuffer(stream,7).setUsage(T.DynamicDrawUsage);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0));
 geo.setAttribute('color',new T.InterleavedBufferAttribute(data,4,3));
 const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
 material.forceSinglePass=true;
 const light=new T.Mesh(geo,material);
 light.name='별빛 잔상';light.frustumCulled=false;light.renderOrder=8;light.visible=false;scene.add(light);
 const quiet=matchMedia('(prefers-reduced-motion: reduce)'),origin=V(),target=V(),impact=V();
 const base=V(),tip=V();
 let equip,previous,hit=0,age=0,floor=0;
 return {
   spell,
   burst(e,artId){
     hit=artId==='spell'?(e.royal&&e.storm?3:2):1;age=0;floor=e.y;
     if(e.contact?.gem)impact.copy(e.contact.gem);
     else impact.set(e.x,previous?.e===e?target.y:targetHeight(e),e.z);
   },
   draw(a,p,t,dt,avatar,active,yaw,master){
     equip??=relics(avatar,art,arms);equip(a,p,active,t,dt,master);
     arrow.visible=spell.visible=light.visible=false;
     if(!active){hit=0;previous=null;art.effects.contact(0,0,0,0);return}
     const shot=a.hp&&a.shot,kind=shot?(shot.art==='spell'?2:1):0;
     const flight=shot?flightFraction(shot):0;
     if(shot){
       origin.set(shot.x,shot.y,shot.z);
       shotTarget(shot,target);
     }
     previous=shot;
     const hand=a.hp&&a.swing&&(p.grounded||a.trial)&&!p.swim&&avatar.userData.sockets?.right;
     let count=shot||hit?frame(flight?kind:0,flight,origin.x,origin.y,origin.z,
       target.x,target.y,target.z,hit,age,impact.x,impact.y,impact.z,floor,shot?shot.yaw:-yaw,quiet.matches):0;
     if(hand){
       hand.getWorldPosition(base);
       if(arms.blade)arms.blade.localToWorld(tip.set(.124,0,1.53));
       else hand.localToWorld(tip.set(0,0,1.48));
       // The forged blade supplies its own continuous ribbon at normal motion.
       if(!arms.blade||quiet.matches)count=art.effects.sweep(count,glow(a.combo,a.swing),
         base.x,base.y,base.z,tip.x,tip.y,tip.z,quiet.matches);
     }
     count=art.effects.feedbackFrame(count,yaw,p.x,p.y,p.z,a.dash,quiet.matches,
       hand?tip.x:NaN,tip.y,tip.z);
     if(a.hp)count=a.patterns.append(count,a.foe,ground,yaw,quiet.matches,stream);
     age+=dt;
     if(age>.73)hit=0;
     if(!count)return;
     if(shot&&flight){
       const model=kind===2?spell:arrow;
       model.visible=true;model.position.fromArray(pose);model.scale.setScalar(pose[7]);
       if(kind===2){
         model.visible=!arms.ride(shot,model.position,target);
         model.rotation.set(.27,pose[6],.36);model.scale.multiplyScalar(1+shot.rank*.28);
       }
       else model.lookAt(pose[3],pose[4],pose[5]);
     }
     geo.setDrawRange(0,count);
     data.clearUpdateRanges();data.addUpdateRange(0,count*7);data.needsUpdate=true;
     light.visible=true;
   }
 };
}
export function starArts(scene,art,arms){
 if(art)return nativeArts(scene,art,arms);
 const arrowPart=joint(scene);
 arrowPart.box(gold,0,0,-.3,.059,.063,1.27);
 arrowPart.box(light,0,0,.39,.29,.14,.29,0,.785);
 for(const s of [-1,1])arrowPart.box(gold,s*.1,0,-.81,.105,.056,.38,0,-s*.45);
 const arrow=radiant(arrowPart.finish(),0xd77b10);
 const spell=new T.Group();scene.add(spell);
 spell.add(new T.Mesh(new T.OctahedronGeometry(.38),new T.MeshBasicMaterial({color:0xffefff})));
 for(const s of [-1,1]){
   const r=new T.Mesh(new T.TorusGeometry(.56,.055,6,42),new T.MeshBasicMaterial({color:s<0?0xf96dff:0x8c56ff}));
   r.rotation.x=.78*s;spell.add(r);
 }
 const path=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),16);
 path.frustumCulled=false;scene.add(path);
 const m=new T.Matrix4(),v=V();
 const seal=new T.Group();scene.add(seal);
 const band=new T.MeshBasicMaterial({color:0xb63bff,transparent:true,depthWrite:false});
 for(const [s,n] of [[1,64],[.94,3],[.94,3],[.72,64]]){
   const r=new T.Mesh(new T.RingGeometry(s-.029,s,n),band);
   r.material.side=T.DoubleSide;r.rotation.z=seal.children.length*Math.PI/3;
   seal.add(r);
 }
 seal.rotation.x=-Math.PI/2;
 let equip,flash=0;
 return {spell,burst(e){
     flash=.64;
     if(e.contact?.gem)seal.position.copy(e.contact.gem);
     else seal.position.set(e.x,e.y+.09,e.z);
   },
   draw(a,p,t,dt,avatar,active,yaw,master){
     equip??=relics(avatar,art,arms);equip(a,p,active,t,dt,master);
     flash=Math.max(0,flash-dt);
     seal.visible=active&&flash>0;
     if(seal.visible){
       seal.rotation.z=t;seal.scale.setScalar(1.7+(1-flash/.64)*2.6);band.opacity=flash*1.6;
     }
     arrow.visible=spell.visible=path.visible=false;
     const shot=a.shot;
     if(!shot||!active)return;
     const f=flightFraction(shot);
     if(!f)return;
     const magic=shot.art==='spell',model=magic?spell:arrow;
     const point=u=>flightPoint(shot,u,v);
     model.visible=path.visible=true;
     model.position.copy(point(f));
     if(magic){
       model.visible=!arms.ride(shot,model.position,shotTarget(shot,v));
       model.rotation.set(t*5,t*6,t*3);model.scale.setScalar(1+shot.rank*.28);
     }
     else model.lookAt(point(f+.01));
     path.material.color.setHex(magic?0xd580ff:0xffda53);
     for(let i=0;i<16;i++){
       const k=(1-i/16)*(magic?.22:.087);
       m.makeScale(k,k,k).setPosition(point(Math.max(0,f-i*.027)));
       path.setMatrixAt(i,m);
     }
     path.instanceMatrix.needsUpdate=true;
   }};
}
