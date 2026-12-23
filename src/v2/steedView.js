import * as T from 'three';
import {joint} from './model.js';
import {V} from './paint.js';

// 어린 서리갈기. 어미(battle.js의 서리갈기)와 같은 색과 갈기를 쓰되, 네 발로 달릴 수 있게 다리가 길다.
export const SEAT=1.27;
const COAT=0x4a6bbd,DEEP=0x36519b,PALE=0xb9f5ff,SNOW=0xf2fdff,GOLD=0xffb32e,INK=0x172848,CREAM=0xfff1ca;
export function steedView(parent){
 const root=new T.Group(),lean=new T.Group();root.name='어린 서리갈기';parent.add(root);root.add(lean);
 const trunk=joint(lean,V(0,.92,0));
 trunk.ball(COAT,0,.93,.02,.70,.62,1.34);trunk.ball(COAT,0,1.0,.44,.66,.66,.62);trunk.ball(DEEP,0,.95,-.48,.66,.62,.60);
 trunk.ball(CREAM,0,.72,.12,.46,.30,1.02);
 // 안장 — 별돛나루 돛천으로 만든 덮개
 trunk.box(0xb8402a,0,1.215,-.06,.52,.07,.50);trunk.box(GOLD,0,1.235,.17,.54,.05,.05);trunk.box(GOLD,0,1.235,-.29,.54,.05,.05);
 for(const s of [-1,1])trunk.box(0xb8402a,s*.325,1.06,-.06,.06,.30,.46,0,0,s*.16);
 trunk.finish();
 const neck=joint(lean,V(0,1.10,.50));
 neck.ball(COAT,0,1.30,.66,.46,.62,.46,.45);
 neck.ball(COAT,0,1.60,.88,.56,.54,.60);neck.ball(CREAM,0,1.50,1.10,.40,.30,.30);neck.ball(INK,0,1.56,1.245,.15,.10,.08);
 for(const s of [-1,1]){
   neck.ball(CREAM,s*.185,1.665,1.075,.13,.19,.10);neck.ball(INK,s*.195,1.66,1.115,.085,.14,.06);neck.ball(0xffffff,s*.18,1.70,1.142,.034,.045,.02);
   neck.lock(DEEP,[[s*.17,1.80,.80],[s*.27,1.98,.76],[s*.24,2.13,.66]],.085);
   neck.ball(COAT,s*.30,1.74,.74,.12,.26,.09,0,0,-s*.75);
   for(let i=0;i<4;i++){const y=1.70-i*.17,z=.70-i*.075;neck.lock(i%2?0x8bdde9:SNOW,[[s*.12,y,z],[s*(.31+.02*i),y-.03,z-.05],[s*(.40+.03*i),y-.22,z-.14]],.115)}
 }
 for(let i=0;i<5;i++)neck.lock(i%2?PALE:SNOW,[[0,1.86-i*.13,.82-i*.10],[0,1.98-i*.13,.66-i*.10],[0,1.86-i*.14,.48-i*.09]],.13);
 neck.box(GOLD,0,1.80,1.09,.11,.11,.05,0,0,.785);neck.box(0x168db1,0,1.80,1.12,.06,.06,.03,0,0,.785);
 neck.finish();neck.group.scale.set(.94,.84,.98);
 const legs=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([s,f])=>{
   const at=V(s*.21,.80,f*.42),hip=joint(lean,at);
   hip.ball(f>0?COAT:DEEP,at.x,.76,at.z,.24,.46,.30);hip.beam(COAT,V(at.x,.66,at.z),V(at.x,.42,at.z),.075);hip.finish();
   const knee=joint(hip.group,V(0,0,0));knee.group.position.set(0,-.36,0);
   knee.beam(DEEP,V(0,.03,0),V(0,-.30,0),.062);knee.ball(SNOW,0,-.26,0,.21,.17,.21);knee.ball(INK,0,-.375,.02,.17,.13,.20);knee.finish();
   return {hip:hip.group,knee:knee.group,front:f>0,phase:(s>0?0:.12)+(f>0?.5:0)};
 });
 const tail=joint(lean,V(0,1.04,-.72));
 for(let i=0;i<5;i++)tail.lock(i%2?PALE:SNOW,[[(i-2)*.05,1.04,-.70],[(i-2)*.10,1.12,-.98],[(i-2)*.13,.78-.03*Math.abs(i-2),-1.20]],.12);
 tail.finish();
 const shade=new T.Mesh(new T.CircleGeometry(.62,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x192344,transparent:true,opacity:.24,depthWrite:false}));
 shade.scale.set(.72,1,1.35);root.add(shade);
 const puffs=new T.InstancedMesh(new T.IcosahedronGeometry(.13),new T.MeshLambertMaterial({color:0xf4fbff,transparent:true,opacity:.8}),10);
 puffs.frustumCulled=false;parent.add(puffs);
 const matrix=new T.Matrix4(),dust=Array.from({length:10},()=>({x:0,y:-99,z:0,t:9}));
 let beat=0,pace=0,y=null,slope=0,next=0;
 const view={root,beat:0,rush:0,seat:SEAT,
   // calm: 아직 낯선 아이는 귀를 세우고 두리번거린다.
   update(s,dt,t,ground,shown){
     root.visible=puffs.visible=shown;if(!shown)return;
     pace+=(s.speed-pace)*(1-Math.exp(-dt*7));
     const run=T.MathUtils.smoothstep(pace,5,11),move=Math.min(1,pace/2.4);
     beat=(beat+dt*(pace<.3?0:.9+pace*.155))%1;
     const floor=ground(s.x,s.z),ahead=ground(s.x+Math.sin(s.face)*.6,s.z+Math.cos(s.face)*.6),behind=ground(s.x-Math.sin(s.face)*.6,s.z-Math.cos(s.face)*.6);
     y=y===null||Math.abs(floor-y)>2?floor:y+(floor-y)*(1-Math.exp(-dt*18));
     slope+=(T.MathUtils.clamp(Math.atan2(behind-ahead,1.2),-.5,.5)-slope)*(1-Math.exp(-dt*9));
     root.position.set(s.x,y,s.z);root.rotation.set(slope,s.face,0,'YXZ');
     const wave=Math.sin(beat*Math.PI*2);
     lean.position.y=move*(.02+.11*run)*(1+wave)*.5+.012*Math.sin(t*2.1);lean.rotation.x=.10*run*Math.cos(beat*Math.PI*2);
     for(const {hip,knee,front,phase} of legs){
       // 걸을 때는 대각선 두 발씩, 달릴 때는 앞발과 뒷발이 번갈아 땅을 민다.
       const a=(beat+T.MathUtils.lerp(phase,front?.5:0,run)+(run<.5&&front?phase*.5:0))*Math.PI*2;
       hip.rotation.x=-Math.sin(a)*move*(.42+.42*run);knee.rotation.x=(front?.9:.9)*Math.max(0,Math.cos(a))*move*(.55+.55*run);
     }
     neck.group.rotation.x=.12*run+move*.06*wave+(pace<.3?.05*Math.sin(t*1.3):0);
     neck.group.rotation.y=pace<.3?.22*Math.sin(t*.7)*Math.max(0,Math.sin(t*.31)):0;
     tail.group.rotation.x=.35*run+.06*wave;tail.group.rotation.y=.30*Math.sin(t*(2.2+2*run));
     if(run>.25&&dt>0&&(next-=dt)<0){next=.09;const d=dust.reduce((a,b)=>a.t>b.t?a:b);Object.assign(d,{x:s.x-Math.sin(s.face)*.7,y:floor+.1,z:s.z-Math.cos(s.face)*.7,t:0})}
     dust.forEach((d,i)=>{d.t+=dt;const f=Math.min(1,d.t/.6);puffs.setMatrixAt(i,matrix.makeScale(1.6*f*(1-f)*4+.001,1.6*f*(1-f)*4+.001,1.6*f*(1-f)*4+.001).setPosition(d.x+.2*Math.sin(i*2.4)*f,d.y+.35*f,d.z))});
     puffs.instanceMatrix.needsUpdate=true;
     Object.assign(view,{beat:wave*move,rush:run,seat:SEAT+lean.position.y+y-floor});
   }};
 root.traverse(o=>{if(o.isMesh&&o!==shade)o.castShadow=o.receiveShadow=true});
 return view;
}
