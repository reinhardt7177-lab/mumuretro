import * as T from 'three';
import {joint} from './model.js';
import {V} from './paint.js';

// 약점이 몸에 보인다. 돌등이는 앞이 바위고 뒤가 말랑하다. 물렁이는 속이 비친다. 깃털이는 떠 있다.
const eyes=(j,x,y,z,s=1)=>{for(const k of [-1,1]){j.ball(0xfff1ca,k*x,y,z,.13*s,.22*s,.09);j.ball(0x172848,k*x*.96,y-.01,z+.05*s,.075*s,.15*s,.05);j.ball(0xffffe4,k*x*.96+.018,y+.045*s,z+.075*s,.034*s,.04*s,.03)}};
function shell(model,id){
 const j=joint(model),rock=id?0x7c8a86:0x9a8f86,dark=id?0x5a6a68:0x736a66,moss=id?0x4f8f4c:0x86a83e;
 // 말랑한 몸과 꼬리는 뒤쪽에만 드러난다.
 j.ball(0xf7b27a,0,.5,-.2,1.06,.92,.98);j.ball(0xffd9a4,0,.46,-.52,.74,.66,.42);
 j.lock(0xf39a63,[[0,.42,-.62],[0,.5,-.86],[0,.72,-.98]],.12);j.ball(0xffe9bd,0,.76,-1,.2,.2,.2);
 for(const s of [-1,1])for(const z of [-.34,.3])j.ball(0xd97f4f,s*.42,.16,z,.34,.32,.4);
 // 이마에서 등마루까지 덮은 바위
 for(const [x,y,z,w,h,d,r] of [[0,.86,.12,1.16,.74,.86,.1],[-.34,.72,.36,.62,.8,.5,.5],[.36,.7,.34,.6,.78,.5,-.4],[0,.98,.36,.78,.44,.42,.2],[-.2,1.12,-.02,.52,.42,.5,.8],[.26,1.1,.02,.48,.42,.46,-.6]])j.box(r>.3||r<-.3?dark:rock,x,y,z,w*.86,h*.8,d*.8,.18,r*.5,r*.4);
 for(const s of [-1,1])j.box(rock,s*.3,.3,.52,.44,.34,.26,.1,s*.3,s*.12);
 j.box(dark,0,.78,.62,.86,.16,.2,.2);
 j.ball(0x2b2a35,0,.55,.5,.7,.3,.34);eyes(j,.17,.55,.66,.95);
 for(const [x,y,z,r] of [[0,1.26,.08,.66],[-.36,1.06,.2,.4],[.38,1.02,.1,.42]])j.ball(moss,x,y,z,r,.16,r);
 if(id)for(const [x,z,h] of [[-.12,.12,.3],[.16,-.02,.22],[.02,.3,.18]]){j.beam(0xfff0d8,V(x,1.28,z),V(x,1.28+h,z),.07);j.ball(0xe9674f,x,1.3+h,z,.24,.15,.24)}
 else for(const [x,z] of [[-.16,.1],[.18,.2],[.04,-.08]]){j.lock(0x5f9b3c,[[x,1.3,z],[x+.05,1.46,z],[x+.14,1.55,z]],.06,.6);j.ball(0xfff3d4,x+.12,1.58,z,.17,.1,.17);j.ball(0xffb32e,x+.12,1.61,z,.08,.08,.08)}
 return j.finish().children[0];
}
function water(model,id){
 const inner=joint(model);
 eyes(inner,.2,.66,.47,1.15);inner.ball(0x17606d,0,.47,.53,.16,.05,.06);
 inner.ball(0xffd28a,-.16,.42,-.1,.2,.12,.09,0,.6,0);inner.lock(0xffb35c,[[-.24,.42,-.16],[-.33,.45,-.22],[-.36,.52,-.25]],.06,.5);
 for(const [x,y,z,r] of [[.24,.34,.05,.09],[.12,.86,-.12,.07],[-.24,.8,.12,.06],[.3,.6,-.2,.06]])inner.ball(0xe9ffff,x,y,z,r,r,r);
 // 머리에 얹은 연잎
 inner.ball(0x5fa845,0,1.17,0,.68,.06,.62,.1);inner.ball(0x7cc355,.02,1.19,.02,.5,.05,.44,.1);
 if(id)for(let i=0;i<6;i++){const a=i*Math.PI/3;inner.ball(0xffb6c9,Math.cos(a)*.11,1.29,Math.sin(a)*.11,.16,.12,.16)}
 inner.ball(id?0xffd766:0x8ed35c,0,1.31,0,.13,.13,.13);inner.finish();
 const j=joint(model);
 j.lathe(0x58cfe4,0,0,[[.02,.02],[.5,.04],[.64,.2],[.66,.44],[.56,.72],[.36,.96],[.16,1.12],[.01,1.17]]);
 for(const s of [-1,1])j.ball(0x58cfe4,s*.6,.4,.16,.3,.24,.26);
 const mesh=j.finish().children[0];
 mesh.material=new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.6,shininess:90,specular:0xbff4ff});
 return mesh;
}
function wing(model,id){
 const coat=id?0xd9784f:0x4f79c4,pale=id?0xffe0b0:0xe8f2ff,j=joint(model);
 j.ball(coat,0,.66,0,.92,.98,.82);j.ball(pale,0,.58,.2,.72,.78,.56);
 for(const s of [-1,1]){j.ball(0xfffaf0,s*.2,.84,.32,.36,.4,.2);j.lock(coat,[[s*.2,1.06,.08],[s*.34,1.3,.02],[s*.52,1.42,-.06]],.1,.6);
   j.beam(0xf0a23c,V(s*.16,.22,.08),V(s*.16,.02,.1),.07);j.ball(0xf0a23c,s*.16,.02,.18,.18,.07,.24)}
 eyes(j,.19,.84,.4,1.05);j.box(0xf7a531,0,.71,.46,.13,.13,.16,.6,0,.785);
 for(let i=0;i<3;i++)j.lock(i%2?pale:coat,[[(i-1)*.12,.5,-.3],[(i-1)*.24,.44,-.62],[(i-1)*.34,.5,-.86]],.12,.4);
 // 가로지른 편지 가방
 j.beam(0x8a5530,V(-.4,.86,.2),V(.34,.4,.36),.05);j.box(0xf6ead0,.36,.36,.3,.26,.19,.08,0,.5,-.2);j.box(0xd8503a,.38,.36,.35,.06,.06,.05,0,.5,.6);
 const mesh=j.finish().children[0],wings=[-1,1].map(s=>{
   const w=joint(model,V(s*.4,.8,0));
   for(let i=0;i<5;i++)w.lock(i%2?pale:coat,[[s*.4,.8,.04-i*.05],[s*(.86-i*.03),.9-i*.05,.08-i*.1],[s*(1.36-i*.13),.74-i*.09,-.04-i*.16]],.17-i*.012,.28);
   return w.finish();
 });
 return Object.assign(mesh,{wings});
}
const make={shell,water,wing};
// 방울이와 같은 모양으로 돌려준다: 몸통 하나와 겉모습의 재질.
export function beast(kind,id){
 const model=new T.Group(),mesh=make[kind](model,id);
 if(kind!=='water')mesh.material=mesh.material.clone();
 return {model,mat:mesh.material,wings:mesh.wings};
}
const cold=new T.Color(0x9fdcf5),plain=new T.Color(0xffffff);
export function poseBeast({model,mat,wings,footprint},e,t){
 if(e.kind==='shell'){
   const f=e.flip?Math.min(1,(2.4-e.flip)*5,e.flip*4):0;
   model.rotation.z+=Math.PI*f+(f>.9?.16*Math.sin(t*9):0);model.position.y+=1.12*f;
 }else if(e.kind==='water'){
   mat.color.copy(e.ice?cold:plain);mat.opacity=e.ice?.93:.6;mat.shininess=e.ice?160:90;
   if(e.ice){
     // 녹기 직전에는 달그락거린다.
     model.rotation.set(0,0,e.ice<.8?.05*Math.sin(t*40):0);model.position.y=.04;
   }else{const w=.055*Math.sin(t*5.2+e.id);model.scale.x*=1+w;model.scale.z*=1+w;model.scale.y*=1-w}
   mat.emissive.addScalar(e.ice?.16:.03);
 }else{
   const beat=e.up>.2?Math.sin(t*(e.up<2?19:9)):.4;
   wings.forEach((w,i)=>{w.rotation.z=(i?1:-1)*(e.up>.2?.12+.72*beat:-.9)});
   model.position.y+=e.up>.2?.14*Math.sin(t*2.3+e.id):0;
   if(e.stun>0&&e.up<.3)model.rotation.z+=.2*Math.sin(t*7);
 }
 footprint.position.y=-(e.up||0);
}
