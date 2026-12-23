import * as T from 'three';
import {V,palette} from './paint.js';
import {OUTFITS,RACK} from './wardrobe.js';

// 옷마다의 빛깔. robe: 남색 천이 바뀌는 색, scarf: 스카프, blade: 칼빛
export const LOOKS={
 navy:{robe:null,scarf:0xf55718,blade:0xffffff,glow:0x0b2234},
 frost:{robe:0x5f9fd2,scarf:0xe9fbff,blade:0xb9f1ff,glow:0x1d6f9a},
 swallow:{robe:0x1d3f36,scarf:0xffa326,blade:0xffd08a,glow:0x6b3300},
 moth:{robe:0x4b2a86,scarf:0xffd766,blade:0xd9b4ff,glow:0x4a1f9c}
};
// 옷에 다는 것들. 배우 좌표(앞 +Z, 키 1.5)로 그려서 몸에 붙일 것과 머리에 붙일 것을 나눈다.
const TRIM={
 navy(){},
 frost(body,head){
   // 털깃과 어깨 고드름, 모자에는 갈기를 닮은 작은 뿔
   for(let i=0;i<14;i++){
     const a=i/14*Math.PI*2,back=Math.cos(a)<0;
     body.put('crown',i%2?0xffffff:0xdff4fb,Math.sin(a)*.165,1.135+(back?.03:-.02),-.025+Math.cos(a)*.125,.12,.11,.11,a,i,0);
   }
   for(const s of [-1,1])for(let i=0;i<3;i++)body.put('taper',i%2?0x9fe2fa:0xe4fbff,s*(.185+i*.028),1.12-i*.035,-.04-.02*i,.045,.15-.02*i,.045,-.35,0,-s*(.55+i*.35));
   for(let r=0;r<3;r++)for(let i=-2;i<=2;i++)body.put('crown',(i+r)%2?0xffffff:0xd5eef8,i*.062,1.03-r*.085,-.155-.012*r,.10,.11,.06,0,0,i*.2);
   for(const s of [-1,1]){head.put('taper',0xe4fbff,s*.115,1.505,.0,.05,.13,.05,0,0,-s*.55);head.put('cone',0x9fe2fa,s*.165,1.585,0,.03,.09,.03,0,0,-s*.2)}
 },
 swallow(body,head){
   // 등에서 두 갈래로 갈라지는 제비 꽁지, 어깨에 포갠 깃, 모자깃
   for(const s of [-1,1]){
     for(let i=0;i<4;i++){
       const a=.10+i*.12,len=.62-.07*i;
       body.put('round',[0x1b3f73,0x24528f,0x2f66ad,0xffa03a][i],s*(.045+Math.sin(a)*len*.5+i*.012),1.02-Math.cos(a)*len*.5,-.165-.010*(3-i),.105,len,.028,.10,0,s*a);
     }
     for(let i=0;i<4;i++)body.put('round',i%2?0x2f66ad:0x1b3f73,s*(.165+i*.022),1.085-i*.050,-.045-.012*i,.17,.085,.13,0,s*.25,-s*(.50+i*.10));
     body.put('round',0xfff2d8,s*.05,1.095,.118,.08,.09,.03);
   }
   head.put('round',0x24528f,.150,1.565,-.02,.055,.24,.022,-.55,0,-.42);head.put('round',0xffa03a,.165,1.535,.005,.045,.17,.02,-.45,0,-.62);
 },
 moth(body,head){
   // 접힌 나방 날개와 더듬이, 가슴의 별
   for(const s of [-1,1]){
     body.put('round',0xb48cff,s*.20,1.02,-.19,.34,.50,.025,.12,s*.35,-s*.55);
     body.put('round',0xffe39a,s*.235,1.06,-.206,.15,.20,.02,.12,s*.35,-s*.55);
     body.put('round',0x8a5fe0,s*.15,.76,-.19,.25,.36,.025,.12,s*.3,-s*.25);
     body.put('round',0xfff6d8,s*.16,.75,-.206,.09,.12,.02,.12,s*.3,-s*.25);
     body.put('bud',0xffd766,s*.185,1.115,-.02,.10,.07,.13);
     head.put('pole',0xffd766,s*.075,1.56,.05,.013,.17,.013,.3,0,-s*.5);head.put('bud',0xfff0b0,s*.118,1.635,.076,.045,.045,.045);
   }
   body.put('bud',0xffd766,0,1.04,.135,.06,.06,.03);
 }
};
function dress(id,bodyParent,headParent){
 const body=new T.Group(),head=new T.Group();
 for(const [g,to] of [[body,bodyParent],[head,headParent]]){g.name='옷 '+id;to.add(g)}
 const a=palette(body),b=palette(head);
 TRIM[id](a,b);
 // 장식이 없는 처음 옷은 그릴 것도 없다.
 if(id!=='navy'){a.finishLandmark();b.finishLandmark()}
 return [body,head];
}
// 남색 천만 골라 물들인다. 살빛·머리카락·가죽·놋쇠는 붉은 기가 더 많아 그대로 남는다.
const robe={value:new T.Vector4(0,0,0,0)};
const DYE=x=>`
{float navy=robe.a*smoothstep(.0,.022,${x}.b-${x}.r);
 ${x}.rgb=mix(${x}.rgb,robe.rgb*clamp(.42+pow(dot(${x}.rgb,vec3(.28,.42,.30))/.062,.5)*.5,.45,1.25),navy);}
`;
function dye(mat,mark,name){
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey?.call(mat)??'';
 mat.onBeforeCompile=(s,r)=>{
   before?.call(mat,s,r);s.uniforms.robe=robe;
   s.fragmentShader='uniform vec4 robe;\n'+s.fragmentShader.replace(mark,m=>name==='base'?DYE('base')+m:m+DYE('diffuseColor'));
 };
 mat.customProgramCacheKey=()=>key+'-robe';mat.needsUpdate=true;
}
export function costume(avatar){
 const nav=avatar.userData.navigator,sets={};
 if(!nav)return {wear(){},tint(){}};
 avatar.updateMatrixWorld(true);
 for(const {id} of OUTFITS){
   const groups=dress(id,avatar,avatar);
   nav.bones.Spine02.attach(groups[0]);nav.bones.Head.attach(groups[1]);
   sets[id]=groups;
 }
 avatar.traverse(o=>{
   if(!o.isSkinnedMesh)return;
   if(o.material.map)dye(o.material,'diffuseColor*=base;','base');
   else{o.material=o.material.clone();dye(o.material,'#include <color_fragment>','diffuse')}
 });
 let look=LOOKS.navy,blade=null;
 return {
   wear(id){
     look=LOOKS[id];
     for(const [key,groups] of Object.entries(sets))for(const g of groups)g.visible=key===id;
     if(look.robe===null)robe.value.set(0,0,0,0);
     else{const c=new T.Color(look.robe);robe.value.set(c.r,c.g,c.b,1)}
     avatar.getObjectByName('별돛 스카프')?.material.color.setHex(look.scarf);blade=null;
   },
   // 칼은 첫 싸움 때 만들어진다.
   tint(){
     if(blade)return;
     blade=avatar.getObjectByName('달빛검 · 별돛 결정');if(!blade)return;
     blade.material.color.setHex(look.blade);blade.material.emissive.setHex(look.glow);
   }
 };
}
// 나루 옷걸이. 못 얻은 옷은 빈 걸이로 남고, 입은 옷도 걸이에서 빠진다.
export function rack(scene,ground){
 const root=new T.Group();root.name='옷걸이';scene.add(root);
 const {put,beam,finishLandmark}=palette(root),wood=0x8a5a33,dark=0x5e3b22;
 const tall=RACK.map(r=>ground(r.x,r.z)),a=RACK[0],b=RACK[RACK.length-1];
 for(const [r,s] of [[a,-1],[b,1]]){
   const x=r.x+s*.85,y=ground(x,r.z);
   put('pole',wood,x,y+1.1,r.z,.16,2.5,.16);put('round',0xffc75a,x,y+2.4,r.z,.24,.24,.24);
 }
 const top=Math.max(...tall)+2.02;
 beam(dark,V(a.x-.95,ground(a.x-.85,a.z)+2.05,a.z),V(b.x+.95,ground(b.x+.85,b.z)+2.05,b.z),.09,.09,'pole');
 RACK.forEach((r,i)=>{
   put('box',wood,r.x,tall[i]+.05,r.z+.55,1.2,.10,.62);
   put('box',0xf3e2b8,r.x,tall[i]+.13,r.z+.55,.95,.05,.42);
 });
 finishLandmark();
 const coats=OUTFITS.map((o,i)=>{
   const g=new T.Group(),{put,finishLandmark}=palette(g),robe=LOOKS[o.id].robe??0x1f3a63;
   const r=RACK[i],bar=ground(a.x-.85,a.z)+2.05+(ground(b.x+.85,b.z)-ground(a.x-.85,a.z))*(i*1.7+.85)/(1.7*3+1.7);
   put('taper',robe,0,.86,0,.44,.62,.30);put('taper',robe,0,1.12,0,.40,.14,.26);
   for(const s of [-1,1])put('taper',robe,s*.25,.93,0,.14,.46,.14,0,0,s*.34);
   put('box',0x6b4326,0,.70,.0,.43,.05,.31);put('box',0xffc75a,0,.70,.16,.07,.07,.02);
   put('round',LOOKS[o.id].scarf,0,1.17,.02,.27,.10,.25);put('pole',dark,0,1.29,0,.03,.20,.03);
   finishLandmark();
   const [body]=dress(o.id,g,new T.Group());body.position.set(0,0,0);
   g.scale.setScalar(1.18);g.position.set(r.x,bar-1.39*1.18,r.z);root.add(g);return g;
 });
 root.traverse(o=>o.layers.enable(3));
 return (wardrobe,t)=>{
   const owned=wardrobe.owned;
   coats.forEach((g,i)=>{const o=OUTFITS[i];g.visible=owned.includes(o)&&wardrobe.worn!==o;g.rotation.z=.028*Math.sin(t*1.4+i)});
 };
}
