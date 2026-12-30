import * as T from 'three';
import {treasures} from './armory.js';
import {strikeWake} from './strikeWake.js';

export function arenaWeapons(scene,avatar,hero,models){
 const props=treasures(models),{gun,flower}=props;
 const blade=props.blade??new T.Mesh(new T.BoxGeometry(.1,.1,1.7),new T.MeshBasicMaterial({color:0xffe9a3}));
 const wake=strikeWake(scene),contact={x:0,y:1.55,z:0,contact:{}};
 const arm=new T.Group();arm.add(gun,blade,flower);scene.add(arm);
 const swing=new T.Mesh(new T.RingGeometry(1.42,2.54,50,1,-1.18,2.36),
   new T.MeshBasicMaterial({color:0xffe297,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false}));
 const pivot=new T.Group();hero.add(pivot);pivot.add(swing);
 swing.rotation.set(Math.PI/2,0,Math.PI/2);
 const bolts=Array.from({length:4},()=>{
   const b=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial());
   const aura=new T.Mesh(new T.TorusGeometry(1.45,.09,5,16),new T.MeshBasicMaterial({color:0xffc475}));
   b.add(aura);scene.add(b);return b;
 });
 const marks=Array.from({length:3},()=>{
   const m=new T.Mesh(new T.OctahedronGeometry(.155),new T.MeshBasicMaterial({color:0xffe278}));
   scene.add(m);return m;
 });
 function update(s,dt,events,still){
   const angle=s.face,cut=s.art==='sword'&&s.attack>0,progress=cut?1-s.attack/.34:0;
   const spell=s.charging||s.art==='spell'&&s.attack>0;
   const firing=!spell&&(s.art==='gun'||s.firing)&&!cut;
   blade.visible=!spell&&!firing;gun.visible=firing;flower.visible=spell;
   arm.visible=!s.dash&&s.phase!=='free'&&s.phase!=='lost';
   const hand=avatar.userData.sockets?.right;
   if(hand)hand.getWorldPosition(arm.position);
   else arm.position.set(s.x-.34,1.14,s.z);
   const arc=(s.combo===2?-1:1)*(1.34-3.09*progress);
   arm.rotation.set(firing?-.21:-.15,angle+(cut?arc:0),0,'YXZ');
   if(blade.visible){
     blade.rotation.set(cut?-.12:-.45,cut?0:-.48,.36);
     if(blade.material.uniforms?.shine)blade.material.uniforms.shine.value=s.empowered?.84:cut?.6:.15;
   }
   if(firing){gun.rotation.x=-s.attack*1.45;props.cycle(s.attack*5,3-s.rounds,s.reload)}
   if(spell){props.open(s.charge,s.elapsed,still);flower.scale.setScalar(1.36+s.charge*1.95);flower.position.set(0,.18,.54)}
   swing.visible=cut&&progress<.85&&progress>.09;
   if(swing.visible){
     pivot.position.y=1.08;pivot.rotation.z=s.combo===2?-.35:.34;
     pivot.rotation.y=arc*.41;swing.scale.setScalar(s.combo===3?1.25:1);
     swing.material.opacity=Math.sin(progress*Math.PI)*.56;
     swing.material.color.setHex(s.empowered?0x76fff9:0xffe29a);
   }
   for(let i=0;i<bolts.length;i++){
     const b=bolts[i],p=s.shots[i];b.visible=!!p;
     if(!p)continue;
     const f=p.t/p.life,magic=p.art==='spell';
     b.position.set(p.x+(s.bx-p.x)*f,1.34+f*1.27+(magic?Math.sin(Math.PI*f)*1.5:0),p.z+(s.bz-p.z)*f);
     b.lookAt(s.bx,2.61,s.bz);b.children[0].visible=magic;
     b.material.color.setHex(magic?0xff9dfc:0x99fff5);
     if(magic)b.scale.setScalar(.16+p.power*.03);else b.scale.set(.11,.11,.69);
   }
   for(let i=0;i<marks.length;i++){
     const m=marks[i];m.visible=i<s.marks;
     m.position.set(s.bx+(i-1)*.46,1.54,s.bz+1.28);
     m.rotation.y=s.elapsed*3;
   }
   if(!still&&events.includes('hit')){
     contact.x=s.bx;contact.z=s.bz;contact.contact.linked=s.focus;
     wake.hit(contact,s,s.contact,s.focus,s.combo);
   }
   if(still||s.phase==='lost'||s.phase==='free')wake.clear();else wake.step(dt,s);
 }
 function prime(){
   // Upload the three grips, field effects and the first trail before control.
   for(const mesh of [arm,blade,gun,flower,swing,...bolts,...marks])mesh.visible=true;
   for(const b of bolts)b.children[0].visible=true;
   wake.hit({x:0,y:0,z:-1},{x:0,z:1},'sword',true,1);
   wake.step(0,{x:0,y:0,z:1});
 }
 return {update,prime,clear:wake.clear};
}
