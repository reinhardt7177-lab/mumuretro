import * as T from 'three';
import {noise,palette} from './paint.js';
import {smooth} from './ground.js';
import {snowWind} from './snowWind.js';
import {pillar,sheets,SNOW,TOP} from './gale.js';

function stationery(){
 const sheet=document.createElement('canvas');sheet.width=192;sheet.height=256;
 const c=sheet.getContext('2d'),wash=c.createLinearGradient(12,0,161,236);
 wash.addColorStop(0,'#ffefc7');wash.addColorStop(.54,'#fffde8');wash.addColorStop(1,'#f1c48a');
 c.fillStyle=wash;c.fillRect(0,0,192,256);
 c.lineWidth=4;c.strokeStyle='#945032';c.strokeRect(2,2,188,252);
 c.lineWidth=2;c.strokeStyle='#dc984a';c.strokeRect(9,9,174,238);
 // The twin peaks and a postmark sit on the flexible page, so the seal
 // cannot separate from its paper when a gust reverses it.
 c.beginPath();c.moveTo(47,66);c.lineTo(79,32);c.lineTo(107,66);
 c.moveTo(92,52);c.lineTo(116,26);c.lineTo(146,66);c.moveTo(34,66);c.lineTo(158,66);
 c.strokeStyle='#24888b';c.lineWidth=5;c.stroke();
 c.fillStyle='#825243';
 for(const [i,w] of [132,101,117,129,85,72].entries())c.fillRect(29,87+20*i,w,5);
 c.fillStyle='#923125';c.beginPath();c.arc(136,197,31,0,Math.PI*2);c.fill();
 c.fillStyle='#c03822';c.beginPath();c.arc(136,194,27,0,Math.PI*2);c.fill();
 c.strokeStyle='#ffbb61';c.lineWidth=2;c.beginPath();c.arc(136,194,23,0,Math.PI*2);c.stroke();
 c.fillStyle='#ffe699';c.beginPath();
 for(let i=0;i<16;i++){const a=i*Math.PI/8,r=i%2?8:i%4?13:19;c.lineTo(136+r*Math.cos(a),194+r*Math.sin(a))}
 c.fill();
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}

// 눈발·얼음벽·기둥·종이. 규칙은 gale.js에만 있고, 눈발도 그 바람을 그대로 물어서 흐른다.
export function drift(parent,gale,rime){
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

 const frost=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x122638});
 function carve(g,kit){
   const shelf=new T.Mesh(kit.RimeRampart,frost);
   shelf.castShadow=true;shelf.receiveShadow=true;
   shelf.name='눈벽 · 별 결정';shelf.layers.enable(3);
   g.clear().add(shelf);
 }
 function wall(){
   if(rime?.RimeRampart){
     const g=new T.Group();carve(g,rime);parent.add(g);g.visible=false;
     return {g,grow:0,w:null};
   }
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

 const paper=stationery();
 const pages=sheets.map((q,i)=>{
   const g=new T.Group(),leaf=new T.Mesh(new T.PlaneGeometry(.78,1,7,10),paper);
   leaf.position.y=.5;g.add(leaf);g.name='흰솔의 답장 '+(i+1);parent.add(g);
   return {g,leaf,rest:leaf.geometry.attributes.position.array.slice(),i};
 });

 const wind=snowWind(parent,gale,rng,pool.length);
 function draw(t,dt,p,waiting,film,eye,still=false){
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
     const launch=film?.id==='burst'?film.t-(2.48+i*.28):null;
     g.visible=waiting&&!gale.found[i]&&(launch==null||launch>0);
     if(!g.visible)continue;
     const fly=q.box?0:launch==null?1:smooth(.19,2.55,launch);
     const out=launch==null?1:smooth(0,.36,launch);
     const arc=Math.sin(Math.PI*fly),breeze=still?0:t;
     g.position.set(home.x+(q.x-home.x)*fly,home.h-.361+(q.h-home.h+.361)*fly+5.5*arc,
       home.z+(q.z-home.z)*fly+(.31*out-.17*(1-out))*(1-fly)+1.28*arc);
     g.rotation.set(-.17*(1-fly),still?0:.31*Math.sin(breeze*1.3+i)+arc*Math.sin(t*8)*.88,
       still?0:.115*Math.sin(breeze*2.1)+arc*(i===1?-1:1)*1.1);
     g.scale.setScalar((.66+.34*fly)*(.58+.42*out));
     const pos=leaf.geometry.attributes.position,k=still?.036:.048+.103*gale.level;
     for(let n=0;n<pos.count;n++)pos.setZ(n,k*(rest[n*3+1]+.5)*Math.sin(breeze*10+rest[n*3+1]*6+rest[n*3]*3));
     pos.needsUpdate=true;
   }
   wind(dt,p,eye,pool);
 }
 draw.carve=kit=>{if(kit?.RimeRampart)for(const s of pool)carve(s.g,kit)};
 return draw;
}
