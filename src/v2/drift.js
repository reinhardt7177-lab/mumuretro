import * as T from 'three';
import {noise,palette} from './paint.js';
import {smooth} from './ground.js';
import {pillar,sheets,SNOW,TOP} from './gale.js';

// 눈발·얼음벽·기둥·종이. 규칙은 gale.js에만 있고, 눈발도 그 바람을 그대로 물어서 흐른다.
export function drift(parent,gale){
 const rng=noise(733),fixed=palette(parent);
 // 좁고 높은 얼음 기둥. 위는 발이 닿는 높이 그대로 평평하다.
 const {x,z,h}=pillar;
 fixed.put('pole',0x4fa9d8,x,(SNOW+h)/2,z,1.9,h-SNOW,1.9,0,.3,0);
 for(let i=0;i<16;i++){
   const a=i*2.4,y=SNOW+(h-SNOW)*(i/16)*.86;
   fixed.put('rock',[0x5cb6e2,0x9fe4fb,0x3f8fc4][i%3],x+.72*Math.cos(a),y+.35,z+.72*Math.sin(a),.95,1.5,.95,.12*Math.sin(i),a,.1);
 }
 for(let i=0;i<9;i++)fixed.put('cone',0xb9efff,x+.95*Math.cos(i*.7),h-.42,z+.95*Math.sin(i*.7),.2,.5+.4*rng(),.2,Math.PI);
 fixed.put('pole',0xf2fbff,x,h-.09,z,2.2,.18,2.2,0,.3,0);
 for(let i=0;i<9;i++)fixed.put('rock',0xffffff,x+1.25*Math.cos(i*.7),SNOW+.05,z+1.25*Math.sin(i*.7),1,.5,1,0,i);
 fixed.finish();

 function wall(){
   const g=new T.Group(),{put,finishLandmark}=palette(g),H=TOP-SNOW;
   put('box',0x66c3ea,0,H/2-.1,0,2.56,H+.12,.66);
   put('box',0xf0fcff,0,H-.03,0,2.62,.09,.78);
   for(let i=0;i<14;i++){
     const u=-1.2+i*.185,s=i%2?1:-1;
     put('rock',[0x57b6e6,0xa9ecff,0x78d2f5][i%3],u,.3+.5*rng(),s*.3,.5,.7+.5*rng(),.34,.1*s,i,.2*(rng()-.5));
   }
   for(let i=0;i<8;i++)put('rock',0xffffff,-1.3+i*.37,.02,(i%2?1:-1)*.42,.62,.34,.5,0,i);
   finishLandmark();parent.add(g);g.visible=false;
   return {g,grow:0,w:null};
 }
 // 벽 다섯에 녹는 중인 두 장까지.
 const pool=Array.from({length:7},wall);

 const paper=new T.MeshBasicMaterial({color:0xfff6dc,side:T.DoubleSide}),wax=new T.MeshBasicMaterial({color:0xd9432c});
 const pages=sheets.map((q,i)=>{
   const g=new T.Group(),leaf=new T.Mesh(new T.PlaneGeometry(.78,1,5,7),paper),seal=new T.Mesh(new T.CircleGeometry(.09,10),wax);
   leaf.position.y=.5;seal.position.set(.2,.2,.03);g.add(leaf,seal);parent.add(g);
   return {g,leaf,rest:leaf.geometry.attributes.position.array.slice(),i};
 });

 const COUNT=190,lines=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.72,depthWrite:false}),COUNT);
 lines.frustumCulled=false;parent.add(lines);
 let thick=.028;
 const seeds=Array.from({length:COUNT},()=>({x:0,y:0,z:99,show:0})),dummy=new T.Object3D();
 return (t,dt,p,waiting,film,eye)=>{
   for(const w of gale.walls)if(!pool.some(s=>s.w===w)){
     const s=pool.find(s=>!s.w);
     if(s){s.w=w;s.grow=0;s.g.position.set(w.x,SNOW,w.z);s.g.rotation.y=w.x*7%1>.5?Math.PI:0}
   }
   for(const s of pool){
     if(!s.w)continue;
     const on=gale.walls.includes(s.w);
     s.grow=Math.max(0,Math.min(1,s.grow+(on?dt*4:-dt*4)));
     const e=smooth(0,1,s.grow);
     s.g.visible=s.grow>0;s.g.scale.set(.6+.4*e,Math.max(.01,e+.14*Math.sin(Math.PI*s.grow)),.6+.4*e);
     if(!on&&s.grow===0)s.w=null;
   }
   for(const {g,leaf,rest,i} of pages){
     const q=sheets[i],home=sheets[0];
     g.visible=waiting&&!gale.found[i];
     if(!g.visible)continue;
     const fly=film?.id==='burst'&&i?smooth(2.3+i*.35,4.9+i*.35,film.t):1;
     g.position.set(home.x+(q.x-home.x)*fly,home.h+(q.h-home.h)*fly+5.5*Math.sin(Math.PI*fly),home.z+(q.z-home.z)*fly+(q.box?.55:0));
     g.rotation.set(0,fly<1?t*7:.35*Math.sin(t*1.3+i),fly<1?t*5:.12*Math.sin(t*2.1));
     g.scale.setScalar(q.box?.6:1);
     const pos=leaf.geometry.attributes.position,k=.05+.12*gale.level;
     for(let n=0;n<pos.count;n++)pos.setZ(n,k*(rest[n*3+1]+.5)*Math.sin(t*13+rest[n*3+1]*6+rest[n*3]*3));
     pos.needsUpdate=true;
   }
   const level=gale.level;
   lines.visible=gale.power>.01;
   thick+=((gale.steady?.storm?.05:.028)-thick)*(1-Math.exp(-dt*3));
   if(!lines.visible)return;
   seeds.forEach((s,i)=>{
     const at=gale.at(s.x,s.z,s.y),hidden=gale.lee(s.x,s.z,s.y);
     s.z+=(3+23*level)*(at.lift>.02?.12:1)*dt;s.y+=at.lift*13*dt;
     s.show+=((hidden?0:1)-s.show)*(1-Math.exp(-dt*(hidden?22:7)));
     if(s.z>4||s.y>13||Math.abs(s.x-p.x)>19){
       // 앞쪽 가까이를 짙게, 나머지는 벌판 전체에 흩는다.
       const near=i%3>0;
       s.x=Math.max(-21,Math.min(21,near?p.x+(rng()-.5)*17:(rng()-.5)*42));s.y=SNOW+.12+3.4*rng()**2;
       s.z=-23.5+27*rng()*(s.z>90?1:.25);s.show=0;
     }
     // 눈앞을 스치는 눈발은 막대처럼 커 보이므로 감춘다.
     const long=(.25+1.5*level)*s.show*smooth(1.6,4.2,Math.hypot(s.x-eye.x,s.y-eye.y,s.z-eye.z));
     dummy.position.set(s.x,s.y,s.z);
     dummy.rotation.x=at.lift>.02?-1.25:0;
     // 나비춤에서는 눈발이 굵고 길어진다.
     dummy.scale.set(thick,thick,Math.max(.001,long*thick/.028));dummy.updateMatrix();lines.setMatrixAt(i,dummy.matrix);
   });
   lines.instanceMatrix.needsUpdate=true;
 };
}
