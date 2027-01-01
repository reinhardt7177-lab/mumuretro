import {craftBatch} from './planetCraft.js';
// Six mechanical memories. Assets and pivots are authored in
// art/starlit-post/observatories.py. All movements use the room's own clock.
import * as T from 'three';
import {inMetres} from './coastDetail.js';
import {brokenClasps} from './unseal.js';

function brass(){
 const m=new T.MeshLambertMaterial({vertexColors:true,emissive:0x0b0707});
 m.name='별고리의 법랑과 놋쇠';
 m.onBeforeCompile=source=>{
   source.fragmentShader=source.fragmentShader.replace('#include <opaque_fragment>',`
      float metal=smoothstep(.04,.48,diffuseColor.r-diffuseColor.b);
      vec3 gaze=normalize(vViewPosition);
      float glint=pow(max(0.,dot(normal,normalize(gaze+vec3(-.35,.71,.46)))),18.);
      float rim=pow(1.-clamp(abs(dot(gaze,normal)),0.,1.),2.);
      outgoingLight+=metal*(.17*rim+.36*glint)*vec3(1.,.76,.38);
      outgoingLight+=diffuseColor.rgb*(.08+.33*smoothstep(.39,.91,diffuseColor.g));
      #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=> 'postal-enamel';
 return m;
}
function piece(kit,material,name){
 const geometry=inMetres(kit.get(name));
 if(!geometry)throw Error('Missing instrument '+name);
 const o=new T.Mesh(geometry,material);
 o.name=name;return o;
}
function complete(kit,id){
 return kit?.has('Face_'+id)&&kit.has('Hand_'+id);
}
function instrument(kit,material,id){
 const face=piece(kit,material,'Face_'+id),hand=piece(kit,material,'Hand_'+id);
 face.add(hand);
 return {face,hand};
}
function swing(hand,id,t,released,impulse=0){
 // A repeated instant becomes a continuous motion after the reply arrives.
 const time=released?t:.42*Math.sin(t*1.9);
 const beat=.5+.5*Math.sin(2.78*time);
 switch(id){
   case 'balance':hand.rotation.z=(released?.046:.29)*Math.cos(time*2.7)+impulse*.14;break;
   case 'shadow':hand.position.x=released?-.24-.08*beat:-.05+.07*beat;hand.rotation.z=time*.42;break;
   case 'sift':hand.position.y=.042*Math.sin(time*8)+impulse*.071;hand.position.x=.015*Math.sin(time*17);break;
   case 'water':hand.position.y=.077*beat-.059+impulse*.04;hand.scale.y=.95+.099*(1-beat);break;
   case 'fire':hand.rotation.z=.12*Math.sin(time*6)+impulse*.13;hand.scale.y=.88+.14*Math.sin(time*8)+impulse*.21;break;
   case 'strata':hand.rotation.z=time*(released?-.83:1.26)-impulse*.75;break;
 }
}

// Install the shadow, sift and strata dials directly on the original
// waymark posts. Measured centres leave each carved symbol visible below.
const threshold={
 balance:[3.14,8.46,10.84,0],shadow:[2.22,7.13,10.78,3.50],sift:[2.22,8.13,10.83,3.50],
 water:[3.03,1.76,4.71,0],fire:[3.07,22.55,27,0],strata:[2.22,8.13,10.83,3.50]
};
export function vestibule(room,kit,purified,fittings){
 const id=room.spec.id;
 if(!complete(kit,id)||!kit.has('BellBracket')||!kit.has('StationInlay'))return;
 const [x,z,start,top]=threshold[id];
 const group=new T.Group(),material=brass(),hands=[];
 group.name='여신의 시계 · '+id;
 const wheel=piece(kit,material,'StationInlay');
 wheel.position.set(0,.026,start-.26);group.add(wheel);
 const badge=craftBatch(fittings,[['Mark'+id[0].toUpperCase()+id.slice(1)]]);
 if(badge){
   badge.rotation.x=-Math.PI/2;badge.scale.setScalar(1.26);
   badge.position.set(0,.092,start-.26);group.add(badge);
 }
 for(const side of [-1,1]){
   const column=top?new T.Group():piece(kit,material,'BellBracket');
   column.position.set(side*x,0,z);
   column.rotation.y=-side*.22;
   const {face,hand}=instrument(kit,material,id);
   face.position.set(0,top||2.586,.085);face.scale.setScalar(top?.78:.89);
   if(room.dialBack&&top){
     const reverse=room.dialBack.clone();reverse.raycast=room.dialBack.raycast;
     reverse.position.set(0,top,-.142);reverse.rotation.y=Math.PI;column.add(reverse);
   }
   column.add(face);hands.push(hand);group.add(column);
 }
 room.scene.add(group);
 return (actor,eye)=>{
   group.visible=actor.z>z-10;
   if(!group.visible)return;
   const freed=purified?.has(id);
   const t=room.mood.flow.value;
   for(let i=0;i<2;i++){
     const hand=hands[i];
     // Behind a post the viewer can move again without a hard camera cut.
     const mesh=hand.parent.parent;
     mesh.visible=eye.distanceToSquared(mesh.position)>3.55;
     swing(hand,id,t,freed,i?0:.02);
   }
   material.emissive.setHex(freed?0x123228:0x100812);
 };
}

// Chimes are outside on the carved sill. They appear only after a real
// victory, including when the player comes back from a previous save.
export function chimes(root,kit){
 if(!kit?.has('StarChime'))return;
 const chimes=new T.Group();
 chimes.name='답장이 도착한 풍경';chimes.visible=false;
 const material=brass();
 for(const side of [-1,1]){
   const pendant=piece(kit,material,'StarChime');
   pendant.position.set(side*1.49,2.96,.575);
   pendant.scale.setScalar(.816);pendant.layers.enable(3);
   chimes.add(pendant);
 }
 root.add(chimes);return (visible,t)=>{
   chimes.visible=visible;
   if(visible)for(let i=0;i<2;i++)chimes.children[i].rotation.z=.136*Math.sin(3.25*t+i*.73);
 };
}

export function orrery(scene,kit,thorns){
 if(!kit||!['Orison','OpenClasp','FrozenClasp'].every(k=>kit.has(k)))return;
 const material=brass(),outer=new T.Group(),chains=new T.Group(),dials=[],seals=[];
 outer.name='별고리의 종루';chains.name='세 번의 답장';
 scene.add(outer,chains);
 for(const side of [-1,1]){
   const frame=piece(kit,material,'Orison');
   frame.position.set(8.86*side,3.11,-5.3);frame.rotation.y=-side*.29;
   frame.scale.setScalar(1.04);outer.add(frame);
   const face=new T.Mesh(frame.geometry,material),hand=new T.Mesh(frame.geometry,material);
   face.scale.setScalar(1.98);face.position.set(0,.171,0);
   frame.add(face);face.add(hand);dials.push({face,hand});
 }
 const frozen=inMetres(kit.get('FrozenClasp')),free=inMetres(kit.get('OpenClasp'));
 for(const a of [-.959,.959,0]){
   const m=piece(kit,material,'FrozenClasp');
   m.position.set(3.85*Math.sin(a),3.24+3.85*Math.cos(a),-3.73);
   m.rotation.z=-a;chains.add(m);seals.push(m);
 }
 let opened=-1;
 function equip(id){
   opened=-1;
   outer.visible=chains.visible=complete(kit,id);thorns.visible=!outer.visible;
   if(!outer.visible)return;
   for(const {face,hand} of dials){
     face.geometry=inMetres(kit.get('Face_'+id));face.name='Face_'+id;
     hand.geometry=inMetres(kit.get('Hand_'+id));hand.name='Hand_'+id;
     hand.position.set(0,0,0);hand.rotation.set(0,0,0);hand.scale.setScalar(1);
   }
 }
 // Use two existing clasps in the room's off-screen warm-up. A vertical
 // view can clip both side dials, so submit one of each while warming.
 function prime(){
   if(!outer.visible)return;
   const {face,hand}=dials[0];
   const meshes=[face.parent,face,hand,seals[0],seals[2]];
   const clip=meshes.map(m=>m.frustumCulled);
   for(const m of meshes)m.frustumCulled=false;
   seals[0].geometry=free;
   return ()=>{
     seals[0].geometry=frozen;
     meshes.forEach((m,i)=>{m.frustumCulled=clip[i]});
   };
 }
 return {equip,prime,move(s,u,kick,quiet){
   if(!outer.visible)return;
   const t=quiet?0:s.elapsed,n=brokenClasps(s);
   if(opened!==n){
     opened=n;
     for(let i=0;i<seals.length;i++){
       const released=i<n,m=seals[i];
       m.geometry=released?free:frozen;
       m.name=released?'OpenClasp':'FrozenClasp';
     }
   }
   const warn=quiet||s.phase!=='warn'?0:Math.sin(Math.PI*u);
   for(let i=0;i<3;i++){
     const impact=!quiet&&i===n-1?kick*.15:0;
     seals[i].scale.setScalar(.93+impact+(i===n?.073*warn:0));
     seals[i].rotation.x=impact;
   }
   for(let j=0;j<2;j++){
     const {hand}=dials[j];
     swing(hand,s.id,t,n===3,quiet?0:warn*(j?1:-1));
   }
   material.emissive.setHex(n===3?0x143129:0x110911);
 }};
}
