import * as T from 'three';
import {noise,palette} from './paint.js';
import {smooth} from './ground.js';
import {gates} from '../core/Journey.js';
import {prop} from './postalArt.js';
import {inMetres} from './coastDetail.js';

// 마지막 활공에서만 보이는 높은 하늘. 바람을 하나 갈아탈 때마다 볼 것이 한 겹씩 더 나온다.
// 지나는 길(x -3~12, z 62~89)과 소포가 떠나는 길에는 아무것도 두지 않는다.
const SHRINES=[[-25,27,86],[33,33,90],[-33,41,106],[31,46,112],[-25,55,121],[29,61,128]];
const BANKS=[[-19,21,70],[30,24,74],[-24,34,94],[24,38,99],[-15,35,118],[42,30,108],[-42,48,92],[20,52,120],[-18,64,132],[44,58,118],[-46,30,120],[12,30,126]];
// 나비 별자리. 머리, 몸통, 큰 날개 둘, 작은 날개 둘 순서로 이어진다.
const WINGS=[[0,9],[0,-9],[-9,17],[-25,20],[-29,8],[-12,1],[-20,-12],[-8,-15],[9,17],[25,20],[29,8],[12,1],[20,-12],[8,-15],[-5,17],[5,17]];
const LINKS=[[0,1],[0,14],[0,15],[0,2],[2,3],[3,4],[4,5],[5,0],[0,8],[8,9],[9,10],[10,11],[11,0],[5,6],[6,7],[7,1],[11,12],[12,13],[13,1]];
const FLOCK=18;

function island(parent,gate,at,rng){
 const g=new T.Group(),{put,finishLandmark}=palette(g),stone=0xd9cfe6,moss=0x5f9a6a;
 put('pole',moss,0,0,0,8.4,.7,7.4);put('pole',0x79b07a,.5,.3,-.3,6.8,.4,5.9);
 put('cone',0x8a7a96,0,-3.1,0,8,5.8,7,Math.PI);
 for(let i=0;i<9;i++){const a=i*.7,r=2+1.5*rng();put('rock',i%2?0x9d8daa:0x786a86,Math.cos(a)*r,-1.1-1.6*rng(),Math.sin(a)*r,1.9,2.2+rng(),1.9,rng()*3,a)}
 for(const s of [-1,1]){put('taper',stone,s*1.35,2,0,.75,3.6,.75);put('box',0x3d4a72,s*1.35,.5,0,1,.5,1);put('box',gate.color,s*1.35,3,.42,.3,.9,.05)}
 put('box',0x3d4a72,0,4,0,4.4,.6,1.1);put('box',stone,0,4.45,0,3.3,.4,.9);
 for(let i=0;i<4;i++){const a=2.2+i*.95,x=Math.cos(a)*2.9,z=Math.sin(a)*2.5,h=1.5+rng();put('taper',0x6b4636,x,.8,z,.25,1,.25);for(let k=0;k<3;k++)put('cone',k%2?0x3f7f62:0x347057,x,1.3+k*h*.33,z,1.5-k*.36,h*.75,1.5-k*.36)}
 finishLandmark();
 const gem=new T.Mesh(new T.OctahedronGeometry(.62),new T.MeshBasicMaterial({color:new T.Color(gate.color).lerp(new T.Color(0xffffff),.12),fog:false}));
 const halo=new T.Mesh(new T.TorusGeometry(1.02,.07,6,36),new T.MeshBasicMaterial({color:0xffdf8a,fog:false}));
 gem.position.y=halo.position.y=2.3;g.add(gem,halo);
 // 문은 날아오르는 이를 바라본다.
 g.position.set(...at);g.rotation.y=Math.atan2(4-at[0],78-at[2]);parent.add(g);
 return {g,gem,y:at[1],k:0,phase:rng()*6.28};
}
export function heights(parent){
 const root=new T.Group(),rng=noise(6090),quiet=matchMedia('(prefers-reduced-motion: reduce)');
 root.visible=false;parent.add(root);
 const isles=gates.map((gate,i)=>island(root,gate,SHRINES[i],rng));
 const clouds=BANKS.map(at=>{
   const g=new T.Group(),{put,finish}=palette(g);
   for(let i=0;i<9;i++){const u=(i-4)*1.7,w=5.2-Math.abs(i-4)*.75;put('crown',i%3?0xe9e2ff:0xfff3f2,u+rng(),rng()*1.1-(i%2)*.5,rng()*3.2-1.6,w,w*.52,w*.8,0,rng()*3)}
   finish(false);g.position.set(...at);root.add(g);
   g.children.forEach(m=>{m.receiveShadow=false;m.material.emissive=new T.Color(0x7a69a8)});
   return {g,x:at[0],v:.5+rng()};
 });
 // 종이로 접은 새들. 날개 둘이 따로 퍼덕인다.
 const wing=s=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,0,.42,0,0,-.4,s*.95,0,-.16],3));
 const paper=new T.MeshBasicMaterial({color:0xfff6dc,side:T.DoubleSide}),sides=[-1,1].map(s=>{
   const m=new T.InstancedMesh(wing(s),paper,FLOCK);m.frustumCulled=false;root.add(m);return {m,s};
 });
 const birds=Array.from({length:FLOCK},(_,i)=>({a:i*.35+rng()*.25,r:7+rng()*8,h:rng()*7-2,v:8+rng()*3,p:rng()*6.28}));
 const dots=new T.InstancedMesh(new T.OctahedronGeometry(.85),new T.MeshBasicMaterial({color:0xfff1b8,fog:false}),WINGS.length);
 const lines=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(LINKS.flatMap(([a,b])=>[...WINGS[a],0,...WINGS[b],0]),3)),
   new T.LineBasicMaterial({color:0xffe39a,transparent:true,opacity:.6,fog:false,depthWrite:false}));
 const figure=new T.Group();figure.add(dots,lines);figure.position.set(3,96,236);figure.rotation.set(-.3,Math.PI,0);root.add(figure);dots.frustumCulled=false;
 const o=new T.Object3D();let lit=0,flock=0;
 // step: 갈아탄 바람 수. 소포를 놓은 뒤에는 넷이다.
 function dress(kit){
   if(!kit?.has('Eyrie'))return;
   const luminous=new T.MeshBasicMaterial({vertexColors:true,fog:false});
   for(const [i,q] of isles.entries()){
     const gate=gates[i],base=prop(kit,'Eyrie','sky'),medallion=prop(kit,'Echo_'+gate.id,'sky');
     if(!base||!medallion)continue;
     medallion.position.set(0,2.33,.12);
     medallion.material=luminous;
     // Keep the landmark's centre and heading. The lost postage mark
     // rotates with the garden, never across the player's flight path.
     q.g.name='별고리의 기억 · '+gate.name;
     q.g.clear();q.g.add(base,medallion);q.gem=null;
   }
   const wing=inMetres(kit.get('PaperSwallow'));
   if(wing){
     paper.vertexColors=true;paper.needsUpdate=true;
     for(const {m,s} of sides){
       m.name='종이제비';
       m.geometry=s>0?wing:wing.clone().scale(-1,1,1);
     }
   }
 }
 function draw(t,dt,on,step,p,eye,send=-1){
   root.visible=on;
   if(!on){lit=flock=0;for(const q of isles)q.k=0;return}
   const calm=quiet.matches?.2:1;
   figure.visible=send<3.6;
   isles.forEach((q,i)=>{
     q.k+=((step*1.6+1>=i?1:0)-q.k)*(1-Math.exp(-dt*1.3));
     q.g.visible=q.k>.01;q.g.scale.setScalar(Math.max(.01,q.k));q.g.position.y=q.y-5*(1-q.k)+.5*calm*Math.sin(t*.5+q.phase);
     if(q.gem)q.gem.rotation.y=t*.9;
   });
   for(const c of clouds){
     c.g.position.x=c.x+2.4*calm*Math.sin(t*.07*c.v+c.v*9);
     // 보는 이의 코앞을 구름으로 덮지 않는다.
     const k=smooth(15,30,eye.distanceTo(c.g.position));c.g.visible=k>.02;c.g.scale.setScalar(Math.max(.02,k));
   }
   flock+=((step>0?1:0)-flock)*(1-Math.exp(-dt*.9));
   for(const {m,s} of sides){
     m.visible=flock>.02&&send<0;if(!m.visible)continue;
     birds.forEach((b,i)=>{
       const a=b.a+t*b.v/b.r*.55*calm,r=b.r+22*(1-flock);
       o.position.set(p.x+Math.cos(a)*r,p.y+b.h+.8*Math.sin(t*.8+b.p),p.z+Math.sin(a)*r);
       o.rotation.set(0,-a,s*(.25+.62*Math.sin(t*9*calm+b.p))+.2,'YXZ');o.updateMatrix();m.setMatrixAt(i,o.matrix);
     });
     m.instanceMatrix.needsUpdate=true;
   }
   lit+=(Math.min(1,(step+.35)/4)-lit)*(1-Math.exp(-dt*1.1));
   lines.geometry.setDrawRange(0,2*Math.floor(lit*LINKS.length+.05));
   WINGS.forEach(([x,y],i)=>{o.position.set(x,y,0);o.rotation.set(0,0,0);o.scale.setScalar(smooth(i/20-.05,i/20+.12,lit)*(1+.18*Math.sin(t*2+i*1.7)));o.updateMatrix();dots.setMatrixAt(i,o.matrix)});
   o.scale.setScalar(1);dots.instanceMatrix.needsUpdate=true;
 }
 draw.dress=dress;
 return draw;
}
