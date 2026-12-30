import * as T from 'three';
import {noise,palette,pennant} from './paint.js';
import {smooth} from './ground.js';
import {fixture} from './postalArt.js';
import {lensDistance} from './coastDetail.js';
import {isles,posts,TOP} from './frost.js';

function mailbox(parent,x,y,z,turn=0){
 const box=new T.Group();box.position.set(x,y,z);box.rotation.y=turn;parent.add(box);
 const {put,finishLandmark}=palette(box);
 put('box',0x8a5a34,0,.32,0,.17,.68,.17);
 put('box',0xd9432c,0,.92,0,.62,.56,.46);put('pole',0xe85c37,0,1.2,0,.46,.62,.62,0,0,Math.PI/2);
 put('box',0x4b211a,0,1.03,.235,.4,.075,.02);put('box',0xffd27a,0,.83,.24,.19,.15,.02);
 put('box',0xffb538,.35,1.2,0,.05,.5,.05);put('box',0xffd27a,.35,1.4,.12,.05,.19,.28);
 finishLandmark();
 return box;
}
// 바위섬과 우체통, 얼음 발판. 규칙은 frost.js에만 있고 여기는 그 상태를 그리기만 한다.
export function floes(parent,frost){
 const rocks=palette(parent),rng=noise(417),flags=[],foam=[];
 const wet=new T.MeshBasicMaterial({color:0xf2ffff,transparent:true,opacity:.55,depthWrite:false});
 for(const {x,z,w,h} of isles){
   const stone=[0x9aa399,0xb3b8a6,0x868f88],R=w*.5;
   rocks.put('crown',stone[2],x,h*.5-1.2,z,w*1.12,h+2.3,w*1.12,0,x,0);
   for(let i=0;i<13;i++){
     const a=i*2.4+x,low=i%3===2,r=R*(low?1.16:1.0),s=w*(.27+.17*rng());
     rocks.put(low?'rock':'boulder',low?0x55696a:stone[i%3],x+Math.cos(a)*r,low?-.02:h*(.18+.5*rng())-.1,z+Math.sin(a)*r,s,low?.52:h*.7+.45,s*.92,.35*rng(),a,.3*rng());
   }
   // 둥근 풀밭과 짧은 풀. 발이 닿는 가운데 높이는 h 그대로다.
   rocks.put('crown',0x6f9a3a,x,h-.2,z,w*1.1,.42,w*1.1,0,x,0);
   rocks.put('crown',0x8db34c,x+.12,h-.14,z-.1,w*.82,.3,w*.84,0,z,0);
   for(let i=0;i<w*46;i++){
     const a=rng()*6.28,r=R*Math.sqrt(rng())*.98,tall=.16+.24*rng();
     rocks.put('blade',[0x9fc455,0x7ea33f,0xb6d168,0x688f36][i%4],x+Math.cos(a)*r,h-.2*(r/R)**2+tall*.42,z+Math.sin(a)*r,.045,tall,.03,.5*(rng()-.5),a,.5*(rng()-.5));
   }
   for(let i=0;i<w*4;i++){
     const a=rng()*6.28,r=R*(.5+.4*rng()),fx=x+Math.cos(a)*r,fz=z+Math.sin(a)*r;
     rocks.put('blade',0x769030,fx,h+.06,fz,.022,.34,.022);
     rocks.put('bud',[0xfff3d0,0xffc24a,0xf08a6a][i%3],fx,h+.24,fz,.1,.085,.1);
   }
   const ring=new T.Mesh(new T.RingGeometry(R*1.2,R*1.2+.13,26),wet);
   ring.rotation.x=-Math.PI/2;ring.position.set(x,.035,z);parent.add(ring);foam.push(ring);
 }
 for(const {x,z,h,sunk} of posts)if(!sunk){
   rocks.put('pole',0x7d5533,x-.62,h+1.05,z-.35,.07,2.2,.07);
   flags.push(pennant(parent,x-.6,h+2.1,z-.35,.95,0xffa213));
 }
 rocks.finish();
 const boxes=posts.map(({x,z,h,sunk},i)=>mailbox(parent,x,sunk?-1.35:h,z,[.5,.9,1.9][i]));
 // Keep the original hull at the scale of the whole valley, even on a slow connection.
 const latches=[];
 function dress(art){
   if(latches.length||!['LakeReceiver','LakePennant','DampEdge'].every(k=>art?.has(k)))return;
   for(const [i,box] of boxes.entries()){
     const body=fixture(art,'LakeReceiver'),flag=fixture(art,'LakePennant'),letter=fixture(art,'DampEdge',false);
     const hull=box.children[0];
     flag.position.set(.367,1.013,.017);box.add(body,flag,letter);
     latches.push({box,body,flag,letter,hull,i,down:frost.found[i]?1:0});
   }
 }
 function slab(){
   const g=new T.Group(),{put,finishLandmark}=palette(g);
   put('pole',0x7fd6f2,0,-.17,0,2.75,.34,2.75,0,.2,0);
   put('pole',0xe9fdff,0,-.012,0,2.6,.05,2.6,0,.2,0);
   for(let i=0;i<9;i++){
     const a=i*.698,r=1.3+.1*Math.sin(i*2.7),h=.2+.15*Math.abs(Math.sin(i*1.9));
     put('rock',[0x52b8ea,0xb4f1ff,0x6bd2ff][i%3],Math.cos(a)*r,-.05,Math.sin(a)*r,.5,h,.42,.2*i,a,.2);
   }
   finishLandmark();parent.add(g);g.visible=false;
   return {g,grow:0,f:null};
 }
 // 발판 다섯에 녹는 중인 두 장까지.
 const pool=Array.from({length:7},slab);
 const beads=[];
 const sunk=posts.findIndex(q=>q.sunk),deep=posts[sunk];
 const bead=new T.MeshBasicMaterial({color:0xe8ffff,transparent:true,opacity:.8}),ball=new T.SphereGeometry(.075,7,5);
 for(let i=0;i<7;i++){const m=new T.Mesh(ball,bead);parent.add(m);beads.push(m)}
 let lift=0;
 const update=(t,dt,camera)=>{
   flags.forEach(f=>f(t));
   foam.forEach((ring,i)=>ring.scale.setScalar(1+.045*Math.sin(t*1.3+i*2)));
   for(const f of frost.floes)if(!pool.some(s=>s.f===f)){
     const s=pool.find(s=>!s.f);
     if(s){s.f=f;s.grow=0;s.g.position.set(f.x,0,f.z);s.g.rotation.y=f.x*2+f.z}
   }
   for(const s of pool){
     if(!s.f)continue;
     const on=frost.floes.includes(s.f);
     s.grow=Math.max(0,Math.min(1,s.grow+(on?dt*3.1:-dt*3.6)));
     const e=smooth(0,1,s.grow),spread=.25+.75*e+.12*Math.sin(Math.PI*s.grow);
     s.g.visible=s.grow>0;s.g.scale.set(spread,.3+.7*e,spread);
     s.g.position.y=TOP-.62*(1-e)+(on?.012*Math.sin(t*1.7+s.f.x):0);
     if(!on&&s.grow===0)s.f=null;
   }
   lift+=((frost.raised()?1:0)-lift)*(1-Math.exp(-dt*6));
   boxes[sunk].position.y=-1.35+(1.35+TOP)*lift;
   boxes[sunk].rotation.z=.24*(1-lift)+.05*Math.sin(t*1.4)*(1-lift);
   for(const latch of latches){
     const {box,hull,flag,letter,body,i}=latch;
     const close=box.position.distanceTo(camera.position)*lensDistance(camera)<53;
     hull.visible=!close;flag.visible=body.visible=close;
     latch.down+=((frost.found[i]?1:0)-latch.down)*(1-Math.exp(-dt*8));
     flag.rotation.x=smooth(0,1,latch.down)*1.56;
     letter.visible=close&&latch.down<.95;
     letter.position.z=.178*latch.down;
     letter.position.y=.094*latch.down;
   }
   for(let i=0;i<beads.length;i++){
     const k=(t*.45+i*.143)%1;
     beads[i].visible=lift<.5;
     beads[i].position.set(deep.x+.55*Math.sin(i*2.6),.02+.05*Math.sin(k*3.1),deep.z+.55*Math.cos(i*3.7));
     beads[i].scale.setScalar(.35+1.5*Math.sin(Math.PI*k));
   }
 };
 function read(i,camera){
   const box=boxes[i],at=box.position,angle=box.rotation.y+.33;
   const d=camera.aspect<.8?2.31:1.91;
   camera.position.set(at.x+d*Math.sin(angle),at.y+1.79,at.z+d*Math.cos(angle));
   camera.lookAt(at.x,at.y+(innerHeight<470?.45:.83),at.z);
 }
 return Object.assign(update,{dress,read});
}
