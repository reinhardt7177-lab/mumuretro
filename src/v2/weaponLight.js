import * as T from 'three';
import {BLOOM,RECOIL} from './arsenal.js';
import {SWING} from './duel.js';

// One pair of moving sources shared by the travelling actor, combat partners
// and terrain. All values are linear RGB and world metres. Changing the spell
// or swapping clothes never changes Three's light count or shadow passes.
const muzzle=[1,.328,.043],petal=[.91,.16,1],steel=[.11,.765,1],brine=[.18,1,.685];
const makeLight=()=>({at:{value:new T.Vector4(0,0,0,0)},rgb:{value:new T.Vector3()}});
const hand=makeLight(),hit=makeLight(),seen=new WeakSet();
const fragment=`
 uniform vec4 toolAt,contactAt;
 uniform vec3 toolRGB,contactRGB;
 vec3 reflectedSpark(vec4 point,vec3 tint,vec3 paint,vec3 n,vec3 toEye){
   vec3 L=(viewMatrix*vec4(point.xyz,1.)).xyz+toEye;
   float d2=dot(L,L);
   float fade=max(0.,1.-d2*.145);
   L*=inversesqrt(.008+d2);
   float facing=max(0.,dot(n,L));
   float edge=1.-clamp(dot(n,normalize(toEye)),0.,1.);
   float wrap=.09+facing*(.72+.19*edge)+edge*edge*.24;
   return (paint*.69+vec3(.185))*tint*(wrap*point.w*fade*fade/(.59+d2));
 }
`;

export function receiveGlow(material){
 if(!material||seen.has(material)||material.transparent||
    !(material.isMeshStandardMaterial||material.isMeshLambertMaterial||material.isMeshPhongMaterial))return;
 seen.add(material);
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-tool-bounce';
 material.onBeforeCompile=function(s,r){
   compile.call(this,s,r);
   Object.assign(s.uniforms,{toolAt:hand.at,toolRGB:hand.rgb,contactAt:hit.at,contactRGB:hit.rgb});
   s.fragmentShader=fragment+s.fragmentShader.replace('#include <opaque_fragment>',`
     if(toolAt.w>0.)outgoingLight+=reflectedSpark(toolAt,toolRGB,diffuseColor.rgb,normal,vViewPosition);
     if(contactAt.w>0.)outgoingLight+=reflectedSpark(contactAt,contactRGB,diffuseColor.rgb,normal,vViewPosition);
     #include <opaque_fragment>
   `);
 };
 material.needsUpdate=true;
}
export function lightActor(group){
 group.traverse(o=>{
   if(o.isMesh){
     if(Array.isArray(o.material))o.material.forEach(receiveGlow);
     else receiveGlow(o.material);
   }
 });
}

function place(which,o,tint,power){
 which.at.value.set(o.x,o.y,o.z,power);
 which.rgb.value.fromArray(tint);
}
const curve=(x,start,end)=>T.MathUtils.smoothstep(x,start,end);

// Called after the hand sockets and moving projectiles have been posed.
// The flash belongs to the muzzle, the afterglow to the point of contact.
// A missed shot never lights up the body behind the obstacle.
export function weaponGlow(arms){
 const metal=new T.Vector3();
 let left=0,gain=0;
 const clear=()=>{hand.at.value.w=hit.at.value.w=left=0};
 function impact(e,p,kind,heavy){
   const gem=e.contact?.gem;
   if(gem)metal.copy(gem);
   else{
     const reach=Math.min(.83,(e.tern?.51:e.boss?.93:.41)/Math.max(.2,Math.hypot(p.x-e.x,p.z-e.z)));
     metal.set(e.x+(p.x-e.x)*reach,e.y+(e.up||0)+(e.tern?1.31:e.royal?1.66:e.boss?1.25:.83),e.z+(p.z-e.z)*reach);
   }
   gain=(heavy?1.52:.87)*(kind==='gun'?.86:1);
   place(hit,metal,kind==='spell'?petal:kind==='gun'?muzzle:kind==='bow'?brine:steel,gain);
   left=1;
 }
 function draw(a,spell,dt,active,quiet){
   if(!active||!a.hp){clear();return}
   const arm=a.arm;
   if(left>0)left=Math.max(0,left-dt/.238);
   hit.at.value.w=quiet?0:gain*left*left;
   hand.at.value.w=0;
   if(arms.flower.visible){
     const power=curve(a.shot?.charge??arm.age,.02,BLOOM);
     place(hand,arms.flower.position,petal,(quiet?.32:1)*(.22+1.91*power));
   }else if(a.shot?.art==='spell'&&spell.visible){
     place(hand,spell.position,petal,quiet?.31:1.32);
   }else if(arms.gun.visible&&arm.kick>0&&!quiet){
     const fade=1-curve(RECOIL-arm.kick,.015,.155);
     place(hand,arms.pin,arm.ray?.quick||arm.ray?.wind?steel:muzzle,(arm.ray?.wind?6.32:5.09)*fade);
   }else if(a.swing&&arms.blade?.visible){
     const {long,wind,end}=SWING[a.combo],u=1-a.swing/long;
     const through=curve(u,wind*.58,wind)*(1-curve(u,end,end+.187));
     arms.blade.localToWorld(metal.set(.082,0,.97));
     const accent=a.riposte||a.inTime||a.combo>=4||a.dive;
     place(hand,metal,a.riposte?muzzle:steel,(.065+through*(accent?2.38:1.37))*(quiet?.19:1));
   }
 }
 return {hand,hit,impact,draw,clear};
}
