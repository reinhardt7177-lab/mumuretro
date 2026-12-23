import * as T from 'three';

// 필살기 넷의 연출. 규칙은 duel.js에 있고 여기서는 보이는 것만 그린다.
// 온 화면을 번쩍이지 않는다. 빛은 칼이 지나간 자리와 닿은 자리에만 남는다.
const TINT={4:0xffc246,6:0xff9a2a,7:0xb98cff};
export function finisher(scene){
 const root=new T.Group();root.name='필살기';scene.add(root);
 const glow=()=>new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
 // 돌며 퍼지는 칼바람. 끝으로 갈수록 가늘어진다.
 function crescent(){
   const pos=[],idx=[],N=40;
   for(let i=0;i<=N;i++){const u=i/N,a=u*Math.PI*1.7,w=.34*Math.sin(Math.PI*u)**.7*u;for(const r of [1-w,1])pos.push(Math.sin(a)*r,.05*Math.sin(a*2),Math.cos(a)*r);if(i<N)idx.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);return g;
 }
 const arc=crescent(),whirl=[0,1,2].map(()=>{const m=new T.Mesh(arc,glow());root.add(m);return m});
 const ice=new T.InstancedMesh(new T.ConeGeometry(.27,1,5).translate(0,.5,0),new T.MeshLambertMaterial({color:0xc9f3ff,emissive:0x2c86b0,transparent:true,opacity:.92}),18);
 const stars=new T.InstancedMesh(new T.OctahedronGeometry(.3),new T.MeshBasicMaterial({color:0xfff0b8}),9);
 const tails=new T.InstancedMesh(new T.ConeGeometry(.13,2.6,5,1,true).translate(0,1.4,0),glow(),9);
 const dart=new T.Mesh(new T.ConeGeometry(.55,1,4,1,true).rotateX(Math.PI/2).translate(0,0,.5),glow());
 for(const m of [ice,stars,tails,dart]){m.frustumCulled=false;root.add(m)}
 for(const m of root.children)m.visible=false;
 const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),at=new T.Vector3(),size=new T.Vector3();
 let combo=0,age=9,from={x:0,y:0,z:0},to={x:0,y:0,z:0},angle=0,cut=null,hero=null,foe=null;
 return {
   start(id,swing,p,target){combo=id;cut=swing;age=0;hero=p;foe=target;angle=Math.atan2(target.x-p.x,target.z-p.z);from={x:p.x,y:p.y,z:p.z}},
   step(dt,floor){
     if(age>2)return;
     age+=dt;const s=age/cut.long,hit=cut.hit*cut.long,after=age-hit;
     if(after<0&&foe)to={x:foe.x,y:foe.y,z:foe.z};
     const on=combo===4&&s>cut.wind*.7&&s<cut.end+.16;
     whirl.forEach((w,i)=>{
       w.visible=on;if(!on)return;
       const u=(s-cut.wind*.7)/(cut.end+.16-cut.wind*.7);
       w.position.set(hero.x,hero.y+.62+.34*i,hero.z);w.rotation.set(.10*(i-1),angle+u*13+i*2.1,.08*(1-i));
       w.scale.setScalar((1.5+1.15*u)*(1-.12*i));w.material.color.setHex(TINT[4]);w.material.opacity=.62*Math.sin(Math.PI*Math.min(1,u))**.6;
     });
     ice.visible=combo===5&&after>0&&after<1.5;
     if(ice.visible){
       // 칼끝에서 상대 쪽으로 얼음이 차례로 솟았다가 가라앉는다.
       for(let i=0;i<18;i++){
         // 앞의 여섯은 칼끝에서 상대까지, 나머지 열둘은 상대를 둘러싼다.
         const path=i<6,big=foe.boss?1.9:1,a=angle+Math.PI+(i-6)*Math.PI/6*((i%2)*2-1),gap=Math.hypot(to.x-hero.x,to.z-hero.z)-big;
         const r=path?.9+(i+.5)/6*Math.max(.3,gap-.9):big*(1+.12*Math.sin(i*5)),x=path?hero.x+Math.sin(angle)*r:to.x+Math.sin(a)*r,z=path?hero.z+Math.cos(angle)*r:to.z+Math.cos(a)*r;
         const late=path?i*.02:.09+(i-6)*.012,up=T.MathUtils.smoothstep(after,late,late+.08)*(1-T.MathUtils.smoothstep(after,.95,1.45)),h=(path?.45+.12*i:(1.15+.45*Math.sin(i*3.7))*(foe.boss?1.5:1))*up+.001;
         ice.setMatrixAt(i,m.compose(at.set(x,floor(x,z)-.05,z),q.setFromEuler(e.set(path?0:.30*Math.cos(a),i,path?0:-.30*Math.sin(a))),size.set(big*.95,h,big*.95)));
       }
       ice.instanceMatrix.needsUpdate=true;
     }
     dart.visible=combo===6&&s>cut.wind*.7&&s<cut.end+.14;
     if(dart.visible){
       const dx=hero.x-from.x,dz=hero.z-from.z,long=Math.max(.8,Math.hypot(dx,dz)+1.1);
       dart.position.set(hero.x+Math.sin(angle)*1.1,hero.y+.95,hero.z+Math.cos(angle)*1.1);dart.rotation.y=angle+Math.PI;dart.scale.set(1,1,long);
       dart.material.color.setHex(TINT[6]);dart.material.opacity=.55*(1-T.MathUtils.smoothstep(s,cut.end-.05,cut.end+.14));
     }
     // 별은 머리 위에서 모였다가 칼을 내지르는 박자에 떨어진다.
     stars.visible=tails.visible=combo===7&&s>cut.wind*.4&&after<.42;
     if(stars.visible){
       for(let i=0;i<9;i++){
         const a=i*2.4,r=.35+.13*i,x=to.x+Math.sin(a)*r,z=to.z+Math.cos(a)*r,base=floor(x,z),lag=i*.022;
         const fall=T.MathUtils.clamp((age-lag-(hit-.20))/.20,0,1),y=base+.2+(6.2+.2*i)*(1-fall*fall),gone=fall>=1?1-T.MathUtils.smoothstep(age-lag-hit,0,.22):1,grow=T.MathUtils.smoothstep(s,cut.wind*.4,cut.wind)*gone+.001;
         stars.setMatrixAt(i,m.compose(at.set(x,y,z),q.setFromEuler(e.set(0,age*7+i,0)),size.setScalar(grow)));
         tails.setMatrixAt(i,m.compose(at.set(x,y,z),q.identity(),size.set(grow,fall*grow*1.2+.001,grow)));
       }
       tails.material.color.setHex(TINT[7]);tails.material.opacity=.62;stars.instanceMatrix.needsUpdate=tails.instanceMatrix.needsUpdate=true;
     }
   }};
}
