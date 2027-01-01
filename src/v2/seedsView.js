import {installCraft} from './planetCraft.js';
import * as T from 'three';
import {joint} from './model.js';
import {spots} from './seeds.js';
import {smooth} from './ground.js';
import {garland,petalWake} from './wreath.js';

const FAR=70;
function petals(j,n,r,color,flat=false){
 for(let i=0;i<n;i++){const a=i/n*Math.PI*2,c=Math.cos(a)*r,s=Math.sin(a)*r;
   if(flat)j.ball(color[i%color.length],c,0,s,r*1.15,.07,r*.62,0,-a,0);else j.ball(color[i%color.length],c,s,0,r*1.15,r*.62,.07,0,0,a)}
}
// 물에 뜬 연잎 하나. 가장자리가 살짝 말린 잎에, 셋에 하나는 봉오리, 나머지는 두 겹으로 핀 꽃.
function lily(j,x,z,i){
 const r=.56+.08*Math.sin(i*2.3),turn=i*1.9;
 j.lathe(i%2?0x4f9a48:0x6cb552,x,z,[[r,.0],[r*.98,.075],[r*.9,.045],[r*.3,.03],[.001,.045]],.93);
 for(let k=0;k<7;k++){const a=turn+.5+k*.88;j.box(i%2?0x7cc06a:0x9bd47a,x+Math.cos(a)*r*.45,.04,z+Math.sin(a)*r*.42,r*.7,.012,.018,0,-a,0)}
 if(i%3===2){j.chip(0x6fae45,x,.1,z,.17,.16,.17);j.chip(0xff9dba,x,.24,z,.2,.36,.2);j.chip(0xffd3de,x+.03,.27,z+.05,.13,.3,.13);return}
 for(const [n,out,len,lift,y,c] of [[8,.17,.33,.3,.11,[0xff9dba,0xffb6c9]],[6,.1,.28,.95,.17,[0xffd3de,0xffe6ec]]])
   for(let k=0;k<n;k++){const a=turn+(k+(n===6?.5:0))/n*Math.PI*2;j.chip(c[k%2],x+Math.cos(a)*out,y,z+Math.sin(a)*out,len,.055,len*.48,0,-a,lift)}
 j.ball(0xffd766,x,.18,z,.13,.11,.13);
}
const build={
 // 꼭대기의 바람개비. 멀리서도 도는 것이 보인다.
 perch(g){
   const post=joint(g),fan=new T.Group();post.box(0x8a5a35,0,.5,0,.07,1,.07);post.ball(0x5f9b3c,.1,.5,0,.26,.05,.12,0,0,.5);post.finish();
   const j=joint(fan);for(let i=0;i<4;i++){const a=i*Math.PI/2;j.lock(i%2?0xffc84d:0xf26d4b,[[0,0,0],[Math.cos(a)*.24-Math.sin(a)*.1,Math.sin(a)*.24+Math.cos(a)*.1,.02],[Math.cos(a)*.46,Math.sin(a)*.46,.03]],.13,.35)}
   j.ball(0xfff3cf,0,0,.05,.15,.15,.1);j.finish();installCraft(g,'wild',[['PinStem']],g.children.slice(),27);
   installCraft(fan,'wild',[['Pinwheel']],fan.children.slice(),27);
   fan.position.set(0,1.06,.07);g.add(fan);g.scale.setScalar(1.7);return t=>{g.rotation.y=.5*Math.sin(t*.4);fan.rotation.z=t*3.1};
 },
 ring(g,s){
   const wheel=new T.Group(),j=joint(wheel);
   for(let i=0;i<18;i++){const a=i/18*Math.PI*2,x=Math.cos(a)*1.75,y=Math.sin(a)*1.75;j.ball([0xffb6c9,0xfff3cf,0xffd766][i%3],x,y,0,.74,.36,.16,0,0,a+1.1);if(i%3===0)j.ball(0x7cc355,x*1.1,y*1.1,-.06,.6,.22,.1,0,0,a+2)}
   j.finish();wheel.traverse(o=>o.castShadow=false);g.add(wheel);g.rotation.y=s.face;return t=>{wheel.rotation.z=t*.45;wheel.position.y=.16*Math.sin(t*1.3)};
 },
 pads(g){
   const j=joint(g);for(let i=0;i<8;i++){const a=i/8*Math.PI*2,x=Math.cos(a)*2.1,z=Math.sin(a)*2.1;lily(j,x,z,i)}
   j.finish();
   installCraft(g,'wild',Array.from({length:8},(_,i)=>{
     const a=i*Math.PI/4;return [i%3===2?'LotusBud':'WaterLily',2.1*Math.cos(a),-.019,2.1*Math.sin(a),1.9*i,1+.103*Math.sin(i*2.3)];
   }),g.children.slice(),36);
   return t=>{g.position.y=.05+.02*Math.sin(t*1.7)};
 },
 hop(g){
   const j=joint(g);j.lock(0x6fae45,[[0,0,0],[.03,.3,0],[0,.56,0]],.05);j.ball(0x6fae45,.13,.24,0,.28,.05,.13,0,0,.5);
   const head=new T.Group(),h=joint(head);petals(h,7,.17,[0xffffff,0xfff3cf],true);h.ball(0xffc84d,0,.05,0,.19,.14,.19);h.finish();j.finish();installCraft(g,'wild',[['RunnerStem']],g.children.slice(),26);
   installCraft(head,'wild',[['RunningDaisy']],head.children.slice(),26);
   head.position.y=.6;head.rotation.x=.35;g.add(head);
   return (t,s,q)=>{const m=g.userData;m.at??={...q};if(m.at.x!==q.x&&!m.from)Object.assign(m,{from:m.at,u:0});
     if(m.from){m.u=Math.min(1,m.u+m.dt*1.5);const e=smooth(0,1,m.u);g.position.set(m.from.x+(q.x-m.from.x)*e,m.from.y+(q.y-m.from.y)*e+4.5*Math.sin(Math.PI*e),m.from.z+(q.z-m.from.z)*e);g.rotation.y=e*14;if(m.u>=1){m.at={...q};m.from=null}}
     else{g.position.set(q.x,q.y,q.z);g.rotation.y=0;g.rotation.z=.09*Math.sin(t*2.2)}};
 },
 dash(g){
   const j=joint(g);j.lathe(0x9a6a40,0,0,[[.72,-.3],[.63,.04],[.57,.36],[.52,.42],[.001,.42]]);j.lathe(0xf0cd8e,0,0,[[.5,.41],[.47,.445],[.001,.45]]);
   for(const r of [.36,.22])j.lathe(0xc08d52,0,0,[[r+.02,.45],[r,.457],[r-.02,.45]]);
   j.ball(0x4d9a3c,0,.47,0,.34,.04,.66);j.beam(0x2f6f2b,new T.Vector3(0,.49,-.3),new T.Vector3(0,.49,.3),.03);j.ball(0x6fae45,.5,.16,.3,.4,.2,.3);j.finish();installCraft(g,'wild',[['LeafStump']],g.children.slice(),34);return()=>{};
 }
};
// 별씨는 바람을 타고 옆에서 웃어 보인 다음 씨앗을 건넨다.
function sprite(model){
 if(model){
   const g=new T.Group();
   const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x281004});
   const star=new T.Mesh(model,m);
   star.position.y=-.352;g.add(star);g.visible=false;
   return g;
 }
 const g=new T.Group(),j=joint(g);
 for(let i=0;i<5;i++){const a=i/5*Math.PI*2+Math.PI/2;j.lock(0xffd766,[[0,0,0],[Math.cos(a)*.2,Math.sin(a)*.2,0],[Math.cos(a)*.42,Math.sin(a)*.42,0]],.21,.8)}
 j.ball(0xffe596,0,0,.05,.44,.42,.34);
 for(const s of [-1,1]){j.ball(0x3b2a20,s*.09,.03,.21,.06,.1,.04);j.ball(0xff9c7a,s*.16,-.06,.19,.08,.045,.04)}
 j.ball(0x3b2a20,0,-.06,.22,.09,.04,.03);for(const s of [-1,1])j.ball(0x7cc355,s*.12,.5,0,.26,.05,.13,0,0,s*.6);j.beam(0x5f9b3c,new T.Vector3(0,.3,0),new T.Vector3(0,.48,0),.04);
 j.finish();g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.emissive=new T.Color(0x6b4a10)}});g.visible=false;return g;
}
export function seedsView(scene,rules,arc,model){
 const ring=garland(arc)??build.ring,scatter=petalWake(scene);
 const rows=spots.map(s=>{
   const g=new T.Group();g.name='별씨 '+s.kind;g.position.set(s.x,s.y,s.z);
   const move=(s.kind==='ring'?ring:build[s.kind])(g,s);
   g.visible=false;scene.add(g);return {s,g,move};
 });
 const star=sprite(model);star.name='웃는 별씨';scene.add(star);
 const beam=new T.Mesh(new T.CylinderGeometry(1.5,1.5,9,28,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{left:{value:1}},
   vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying float h;uniform float left;void main(){float a=(1.-h)*.62*step(h,left)+.5*smoothstep(.03,0.,abs(h-left));gl_FragColor=vec4(vec3(1.,.8,.32)*a,a);}'}));
 beam.name='별씨 빛기둥';beam.visible=false;scene.add(beam);
 let shown=null;
 return {
   pop(e){shown={...e,age:0}},
   draw(p,region,t,dt,yaw,quiet,camera){
     for(const {s,g,move} of rows){
       g.visible=region!=='ice'&&!!s.field===(region==='field')&&!rules.found.has(s.id)&&Math.hypot(s.x-p.x,s.z-p.z)<FAR;
       if(g.visible){g.userData.dt=dt;move(t,s,s.trail&&rules.at(s),p,quiet)}
     }
     const r=rules.race;beam.visible=!!r;
     if(r){beam.position.set(r.spot.to.x,r.spot.to.y+4.3,r.spot.to.z);beam.material.uniforms.left.value=r.left/r.spot.time}
     star.visible=!!shown;
     scatter(shown,shown?.age,p,quiet);
     if(shown){
       const a=shown.age+=dt,rise=smooth(0,.31,a),go=smooth(1.31,2.05,a);
       const bob=quiet?0:.086*Math.sin(a*7);
       star.position.set(shown.x+(p.x-shown.x)*go,shown.y+.4+1.5*rise+bob*(1-go)+(p.y+1.2-shown.y-1.9)*go,shown.z+(p.z-shown.z)*go);
       if(shown.spot?.kind==='ring'){
         // Glide alongside the taut canopy, clear the tip before descending.
         // Camera right is (+cos,+sin) in the XZ plane, even on the reverse trip.
         const side=Math.min(1.65,3.84*camera.aspect)*(1-.91*smooth(.38,1,go));
         const depth=.35+.39*go;
         star.position.x+=(p.x+side*Math.cos(yaw)-depth*Math.sin(yaw)-star.position.x)*rise;
         star.position.y+=(p.y+1.17+1.72*(1-smooth(0,.7,go))+bob-star.position.y)*rise;
         star.position.z+=(p.z+side*Math.sin(yaw)+depth*Math.cos(yaw)-star.position.z)*rise;
       }
       star.lookAt(camera.position);
       if(!quiet){star.rotateZ(.207*Math.sin(a*6.9));star.rotateY(.24*Math.cos(a*4.4))}
       star.scale.setScalar(1.1*rise*(1-go));
       if(a>2.05)shown=null;
     }
   }
 };
}
