import * as T from 'three';
import {DECK} from './duelDeck.js';
import {deckArt,ternArt,dispatchArt} from './wildflowers.js';
import {messenger} from './dispatchView.js';
import {tern} from './tern.js';
import {makeDeck} from './brassDeck.js';
import {lightActor} from './weaponLight.js';

const {sin,cos,PI}=Math;
// A training puppet with the same joints, point and dial if either file
// doesn't arrive. Keep all cues, aiming and reach identical to the full rig.
function puppet(){
 const shell=0xfff4d8,blue=0x246991,ink=0x182943,gold=0xf3b436,red=0xcc4927;
 function part(geometry,color,x=0,y=0,z=0){
   const c=new T.Color(color);
   const n=geometry.getAttribute('position').count;
   const array=new Float32Array(n*3);
   for(let i=0;i<n;i++)c.toArray(array,i*3);
   geometry.setAttribute('color',new T.BufferAttribute(array,3));
   return geometry.translate(x,y,z);
 }
 function oval(color,w,h,d,x=0,y=0,z=0){
   return part(new T.SphereGeometry(1,12,8).scale(w,h,d),color,x,y,z);
 }
 const rod=(color,r)=>part(new T.CylinderGeometry(r,r,1,9),color,0,.5);
 const dial=(color,r)=>part(new T.CylinderGeometry(r,r,.117,32).rotateX(PI/2),color);
 return {
   TernCoat:oval(blue,.5,.55,.42,0,.18),TernHead:oval(shell,.548,.47,.47),
   TernEye:oval(ink,.08,.113,.093,.206,0,.057),TernBrow:oval(ink,.148,.034,.043),
   TernBill:part(new T.ConeGeometry(.114,.435,7).rotateX(PI/2),gold,0,0,.133),
   TernCrest:oval(ink,.536,.162,.45,0,.004,.205),TernPlume:oval(red,.095,.212,.1,0,.13),
   TernPouch:oval(red,.254,.191,.13),TernKey:oval(gold,.15,.185,.094),TernTail:oval(blue,.258,.11,.596,0,0,-.45),
   TernSash:oval(red,.065,.085,.87,0,0,-.817),TernShoulder:oval(gold,.23,.202,.164),
   TernWing:oval(shell,.789,.21,.13,.65,.05,-.23).rotateZ(-.38),
   TernArm:rod(ink,.081),TernSleeve:rod(blue,.152),TernHand:oval(gold,.142,.176,.155),
   TernLeg:rod(ink,.101),TernBoot:oval(red,.145,.152,.287,0,0,.123),
   TernSabre:part(new T.ConeGeometry(.122,1.79,6).translate(0,.895,0).rotateZ(.144),shell),
   TernDial:dial(gold,.687),TernNeedle:oval(blue,.16,.472,.079),
   TernLens:oval(0x167a96,.127,.127,.115)
 };
}

export function postmastersPier(town,e){
 const root=new T.Group();
 root.name='돛새의 대련장';
 town.add(root);
 let loading=null,actor=null,platform=null,mail=null,inbox=null;
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 // Swapping a temporary puppet must not discard the working deck (or
 // vice versa). Its meshes and materials are unique to this one instance.
 function retire(object){
   object.removeFromParent();
   const used=new Set();
   object.traverse(o=>{
     if(o.isMesh){used.add(o.geometry);used.add(o.material)}
   });
   for(const item of used)item.dispose();
 }
 function dress(parts){
   if(actor){
     if(!parts)return;
     retire(actor.unit);
   }
   actor=tern(parts??puppet());lightActor(actor.unit);
   const shade=new T.Mesh(new T.CircleGeometry(.87,34),
     new T.MeshBasicMaterial({color:0x352122,opacity:.37,transparent:true,depthWrite:false}));
   shade.scale.set(1.23,.73,1);shade.rotation.x=-PI/2;shade.position.y=.024;
   actor.unit.add(shade);
   root.add(actor.unit);
   actor.unit.position.set(e.x,e.y+.026,e.z);actor.unit.rotation.y=e.face;
   actor.pose(e,0,.25,quiet.matches);
 }
 function install(wood){
   if(platform){
     if(!wood)return;
     retire(platform.root);
   }
   platform=makeDeck(wood);lightActor(platform.root);
   platform.root.position.set(DECK.x,DECK.y,DECK.z);
   platform.root.traverse(obj=>obj.layers.enable(3));
   root.add(platform.root);
   if(e.active)platform.lower(true,1);
 }
 function deliver(parts){
   if(mail){
     if(!parts)return;
     retire(mail.root);
   }
   mail=messenger(parts);
   mail.root.visible=false;root.add(mail.root);
 }
 function prepareMail(){
   return inbox??=dispatchArt().then(deliver);
 }
 function prepare(){
   // Let the optional assets keep downloading on a slow coast crossing.
   // A direct rehearsal can start on the temporary deck after 3.5 s.
   if(loading)return loading;
   const ready=Promise.all([ternArt().then(dress),deckArt().then(install)]);
   return loading=new Promise(resolve=>{
     const timer=setTimeout(resolve,3500);
     ready.then(()=>{clearTimeout(timer);resolve()});
   });
 }
 function update(p,t,dt,onCoast){
   const close=onCoast&&p.z>43&&p.x<24;
   if(close&&!loading)prepare();
   if(close&&p.z>86&&p.x< -12){
     if(!platform)install(null);
     if(!actor)dress(null);
   }
   root.visible=!!platform&&!!actor&&onCoast;
   if(!root.visible)return;
   platform.lower(e.active,dt);
   const off=Math.hypot(p.x-DECK.x,p.z-DECK.z)>34;
   if(mail)mail.root.visible=false;
   if(e.active&&e.express&&!mail){
     prepareMail();deliver(null);
   }
   actor.mail=mail;
   actor.unit.visible=!off;
   if(off)return;
   if(!e.active){
     if(e.mode==='yield'){
       e.timer=Math.max(0,e.timer-dt);
       if(!e.timer)e.mode='idle';
     }else{
       const dx=DECK.x-e.x,dz=DECK.z+2.42-e.z,d=Math.hypot(dx,dz);
       e.speed=Math.min(2.3,d*5);
       if(d>.004){
         e.x+=dx*dt*e.speed/d;e.z+=dz*dt*e.speed/d;
       }
     }
     if(!quiet.matches){
       const turn=Math.atan2(p.x-e.x,p.z-e.z)-e.face;
       e.face+=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-6*dt));
     }
   }
   actor.unit.position.set(e.x,e.y+.026,e.z);actor.unit.rotation.y=e.face;
   actor.pose(e,t,dt,quiet.matches);
   return actor;
 }
 return {prepare,update,prepareMail};
}
