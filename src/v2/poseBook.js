import * as T from 'three';
import {treasures} from './armory.js';
import {equipNavigator} from './navigator.js';
import {BLOOM,CHAMBER} from './arsenal.js';

// A live rig in its own scene. No combat, inventory or journal callbacks.
// The hands use the same wrist correction and finger curves as the coast.
export function poseBook(actor,art,armory){
 let motion;
 try{motion=art?.portraitMotion()}catch(error){
   console.warn('[항해사] 기본 손동작',error);
 }
 equipNavigator(actor,motion);
 const gear=actor.userData.sockets;
 const held=armory?treasures(armory):null;
 const light=new T.PointLight(0xffae76,0,.76,2);
 const pose={hp:1,art:'',combo:0,swing:0,cast:0,shot:null,dash:0,hurt:0,angle:0,dx:0,dz:0,
   foe:null,arm:{holding:null,age:0,kick:0,aim:false,rounds:CHAMBER}};
 const stand={x:0,y:0,z:0,vx:0,vz:0,grounded:true,face:0};
 const order=['','sword','gun','spell'];
 const labels=['탐험','달빛검','별총','별꽃'];
 const angles=[-.21,.08,-.94,-.48];
 const button=document.getElementById('posePilot');
 if(held){
   gear.right.add(held.blade,held.gun);
   actor.add(held.flower,light);
   held.blade.name='달빛검 · 여울';
   // In combat the flare gun has world scale 1. Reproduce the same
   // ratio to the hand even when the portrait is shown at another size.
   held.gun.scale.setScalar(1/(1.17*gear.right.scale.x));
   held.flower.scale.setScalar(.73);
 }
 let choice=0,changed=true;
 function set(i){
   choice=held?(i+order.length)%order.length:0;
   changed=true;
   pose.art=order[choice];
   pose.foe=choice?{x:0,y:0,z:6}:null;
   pose.arm.aim=pose.art==='gun';
   pose.arm.holding=choice>=2?pose.art:null;
   pose.arm.age=pose.art==='spell'?BLOOM:0;
   button.hidden=!held;
   button.querySelector('span').textContent=labels[choice];
   button.setAttribute('aria-label',labels[choice]+' 자세 · 다음은 '+labels[(choice+1)%4]);
   button.dataset.pose=pose.art||'travel';
   if(held){
     held.blade.visible=choice===1;held.gun.visible=choice===2;held.flower.visible=choice===3;
   }
 }
 function draw(t,dt,quiet){
   actor.rotation.set(0,0,0);
   actor.position.set(0,0,0);
   if(changed&&motion){
     motion.motion(0,0,5,0,0,0,0,0,0,0,0,0,0);
     // Settle the grip without moving the shutter or the paused world clock.
     for(let j=0;j<6;j++)motion.motion(t,.07,choice===3?3:choice?1:0,0,0,0,0,0,0,0,0,0,0,
       choice===2?1:choice===3?2:choice===1?3:0,choice===3?1:0,0);
   }
   gear.pose(pose,stand,true,t,dt);
   changed=false;
   if(!held)return;
   const pulse=quiet?0:Math.sin(t*2.5);
   light.intensity=0;
   if(choice===3){
     const p=gear.right.position;
     held.open(.92+.045*pulse,t,quiet);
     held.flower.position.set(p.x-.112,p.y+.305+.015*pulse,p.z+.12);
     held.flower.rotation.set(-.19,.28,.25);
     light.color.setHex(0xff93dd);
     light.position.copy(held.flower.position);
     light.intensity=.082+.015*pulse;
   }else if(choice===1){
     held.blade.material.uniforms.shine.value=.14+.03*pulse;
   }else if(choice===2){
     held.cycle(0,0,0);
   }
 }
 set(0);
 return {set,draw,pose,get choice(){return choice},get angle(){return angles[choice]},held};
}
