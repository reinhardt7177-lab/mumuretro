// 빙하의 바람 — 진짜 장면의 충돌 상자 위에서 실제 이동 함수로 걷고, 숨고, 떠오른다.
import assert from 'node:assert/strict';
import {register} from 'node:module';
const vendor=new URL('../vendor/three/',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export const resolve=(s,c,next)=>s==='three'?{url:'${vendor}build/three.module.js',shortCircuit:true}:
  s.startsWith('three/addons/')?{url:'${vendor}examples/jsm/'+s.slice(13),shortCircuit:true}:next(s,c)`));
const T=await import('three');
const {buildGlacier}=await import('../src/v2/glacier.js');
const {explorer,advance,blocked}=await import('../src/v2/travel.js');
const {gale,gust,sheets,pillar,SNOW,TOP}=await import('../src/v2/gale.js');
const {gates}=await import('../src/core/Journey.js');

const scene=buildGlacier(new T.Group()).blocks,gate=gates.find(g=>g.ice);
const extra=[{x:-5,z:-2,w:.6,d:.6,h:3.5},...[-1.26,1.26].map(x=>({x:gate.x+x,z:gate.z,w:.56,d:.56,h:4.3}))];
const HZ=1/90;
function field({saved,limit,time=0,on=true}={}){
  const blocks=[...scene,...extra],g=gale(blocks,saved,limit&&(()=>limit));
  if(on){g.step(true,HZ);g.power=1}
  g.time=time;
  return {blocks,g,on};
}
const walker=(x,z,kit=true)=>({...explorer(),x,z,y:SNOW,kit});
const face=(p,x,z)=>{p.face=Math.atan2(x-p.x,z-p.z)};
// go: 목표 쪽으로 달린다. to가 없으면 가만히 선다. fly면 뛰어서 활공막을 편다.
function move({blocks,g,on},p,{to,seconds=3,fly=false,until,every}={}){
  for(let t=0;t<seconds;t+=HZ){
    const d=to?Math.hypot(to[0]-p.x,to[1]-p.z):0,go=d>.12;
    g.step(on,HZ);g.blow(p,HZ);
    advance(p,{x:go?(to[0]-p.x)/d:0,z:go?(to[1]-p.z)/d:0,run:true,jump:fly&&p.grounded,glide:fly},blocks,HZ,SNOW,true);
    assert(!blocked(p.x,p.z,p.y,blocks,.33),'벽 속에 끼었다 '+[p.x,p.y,p.z]);
    every?.(p);if(until?.(p))return t;
  }
}

// 1. 맨몸으로 달려서는 우체통까지 못 간다. 어느 줄, 어느 순간에 출발해도 같다.
let best=0;
for(let x=-8;x<=9.5;x+=1.25)for(let time=0;time<3.6;time+=.6){
  const f=field({time}),p=walker(x,-3);let north=0;
  move(f,p,{to:[x,-19],seconds:9,every:p=>{north=Math.min(north,p.z)}});
  best=Math.min(best,north);
}
assert(best>-13.5,'벽 없이 바람을 뚫었다 '+best);
// 뛰거나 활공막을 펴도 마찬가지다.
for(let time=0;time<3.6;time+=.6){
  const f=field({time}),p=walker(6,-3);let north=0;
  move(f,p,{to:[6,-19],seconds:9,fly:true,every:p=>{north=Math.min(north,p.z)}});
  assert(north>-13.5,'날아서 바람을 뚫었다 '+north);
}
// 2. 벽 뒤에서는 한 걸음도 안 밀리고, 벽을 녹이거나 옆으로 나서면 밀린다.
{
  const f=field(),p=walker(0,-9);face(p,0,-12);assert.equal(f.g.cast(p),'freeze');
  assert(Math.abs(f.g.walls[0].z+11.2)<1e-9);
  move(f,p,{seconds:4});assert.equal(p.z,-9,'벽 뒤에서 밀렸다');
  face(p,0,-12);assert.equal(f.g.cast(p),'melt');move(f,p,{seconds:4});assert(p.z>-5,'벽이 없는데 버텼다');
  const q=walker(2.2,-9),h=field();q.face=0;h.g.cast({...walker(0,-9),face:Math.PI});move(h,q,{seconds:3});assert(q.z>-6,'벽 옆에서 안 밀렸다');
}
// 사당 돌문 앞에 선 사람은 밀려나지 않는다.
for(const x of [-1,0,1]){const f=field(),p=walker(gate.x+x,gate.z+1.3);move(f,p,{seconds:4});assert.equal(p.z,gate.z+1.3,'돌문 앞에서 밀렸다')}
// 3. 숨고, 잠잠할 때 달리고, 다시 벽을 세우면 우체통에 닿는다. 벽은 셋이면 넉넉하다.
let crossing=0;
for(const x of [-8,-6,-3,0,3,6,9.4])for(let time=0;time<3.6;time+=.9){
  const f=field({time}),p=walker(x,-3);let t=0,cast=0,side=0;
  while(p.z>-18.6&&t<40){
    if(f.g.level>.25){
      if(!f.g.lee(p.x,p.z,p.y)){p.face=Math.PI;if(!f.g.aim(p)?.melt&&f.g.cast(p))cast++}
      move(f,p,{seconds:.1});t+=.1;
    }else{
      // 앞이 막혔으면 사람처럼 우체통 쪽으로 비켜선다.
      const w=f.g.walls.find(w=>w.z<p.z&&p.z-w.z<2.4&&Math.abs(p.x-w.x)<1.8),shut=blocked(p.x,p.z-.15,p.y,f.blocks),turn=w||shut?side||(p.x<3?2.1:-2.1):0,to=turn?[p.x+turn,p.z]:[p.x,-19];side=turn;
      move(f,p,{to,seconds:.1});t+=.1;
    }
    assert(f.g.walls.length<=3);
  }
  assert(p.z<=-18.6,'벽을 써도 못 건넜다 '+[x,time,p.x.toFixed(1),p.z.toFixed(1)]);assert(cast>=1);crossing=Math.max(crossing,t);
}
// 4. 지붕의 종이: 땅에서 뛰거나, 바람 없이 날거나, 집 뒤에서 날아서는 안 되고 집 앞에서 솟아야 한다.
const roof=sheets[1],reach=(f,p,opt)=>move(f,p,{seconds:9,until:p=>f.g.touch(p)>=0,...opt});
{
  for(const [x,z] of [[-15,.4],[-10.9,-4],[-19,-3.4]]){const f=field(),p=walker(x,z);assert.equal(reach(f,p,{to:[-15,-3.1],fly:true}),undefined,'바람을 안 타고 지붕에 올랐다')}
  const calm=field({on:false}),c=walker(-15,-6.4);assert.equal(reach(calm,c,{to:[-15,-3.1],fly:true}),undefined);
  const bare=field(),b=walker(-15,-6.4,false);assert.equal(reach(bare,b,{to:[-15,-3.1],fly:true}),undefined,'활공막 없이 떠올랐다');
  for(let time=0;time<3.6;time+=.6)for(const x of [-17,-15,-13]){
    const f=field({time}),p=walker(x,-6.6);
    assert(reach(f,p,{to:[-15,-3.1],fly:true})!==undefined,'집 앞에서 못 떠올랐다 '+[x,time,p.x,p.y,p.z]);
    assert.equal(f.g.touch(p),1);
  }
}
// 5. 기둥의 종이: 기둥은 좁아서 바람이 비켜 간다. 앞에 벽을 세워야 솟는다.
{
  const f=field(),p=walker(pillar.x,-16.6);
  assert.equal(reach(f,p,{to:[pillar.x,pillar.z],fly:true}),undefined,'벽 없이 기둥에 올랐다 '+p.y);
  let won=0;
  // 눈발이 다시 날리기를 기다렸다가 뛴다.
  for(const time of [0,1.8,2.7])for(const off of [-.8,0,.8]){
    const f=field({time}),p=walker(pillar.x+off,-18.9);face(p,pillar.x+off,pillar.z);
    assert.equal(f.g.cast(p),'freeze');const w=f.g.walls[0];assert(w.z<pillar.z-1);
    move(f,p,{seconds:4,until:()=>f.g.level>.85&&f.g.time%3.6<1});
    if(reach(f,p,{to:[pillar.x,pillar.z],fly:true})!==undefined){won++;assert.equal(f.g.touch(p),2);assert(p.y>4.2)}
  }
  assert.equal(won,9,'벽 앞에서 못 떠올랐다 '+won);
  // 기둥까지 밀린 사람은 바람 쪽을 보고 벽을 세운다. 그 벽으로도 떠오를 수 있어야 한다.
  for(const time of [0,1.8,2.7])for(const off of [-.8,0,.8]){
    const f=field({time}),p=walker(pillar.x+off,-15.4);p.face=Math.PI;
    assert.equal(f.g.cast(p),'freeze');move(f,p,{seconds:3});assert.equal(p.z,-15.4,'벽 뒤에서 밀렸다');
    const q=walker(pillar.x+off,-18.9);move(f,q,{seconds:4,until:()=>f.g.level>.85&&f.g.time%3.6<1});
    assert(reach(f,q,{to:[pillar.x,pillar.z],fly:true})!==undefined,'밀린 자리에서 세운 벽으로는 못 떠올랐다 '+[time,off,q.y,q.z]);
  }
  // 벽 위에서 그냥 뛰는 것으로는 모자란다.
  const h=field({on:false}),q=walker(pillar.x,-18);face(q,pillar.x,pillar.z);h.g.cast(q);
  const w=h.g.walls[0];Object.assign(q,{x:w.x,z:w.z,y:TOP});assert.equal(reach(h,q,{to:[pillar.x,pillar.z],fly:true}),undefined);
}
// 6. 벽은 셋(편지를 다 모으면 다섯). 사람·우체통·부두·내 몸 위에는 안 선다. 지우면 원래대로다.
for(const limit of [3,5]){
  const f=field({limit,on:false}),n=f.blocks.length,p=walker(-6,-4);
  for(let i=0;i<8;i++){Object.assign(p,{x:-6+(i%4)*4,z:i<4?-6:-14,face:Math.PI});assert.equal(f.g.cast(p),'freeze');assert(f.g.walls.length<=limit)}
  assert.equal(f.g.walls.length,limit);f.g.clear();assert.equal(f.blocks.length,n);
}
const place=field({on:false});
for(let x=-21;x<=21;x+=1.5)for(let z=-23;z<=15;z+=1.5)for(let a=0;a<6.28;a+=.785){
  const f=place,p={...walker(x,z),face:a};
  if(blocked(x,z,SNOW,f.blocks)||z>4.6&&(x<.42||x>5.58))continue;
  const spot=f.g.aim(p);if(!spot)continue;
  assert(spot.z<=3.2,'부두를 얼렸다');
  assert(Math.abs(spot.x-x)>=1.35+.34||Math.abs(spot.z-z)>=.45+.34,'내 몸 위에 벽이 섰다');
  for(const b of f.blocks)assert(Math.abs(spot.x-b.x)>=(b.w+2.7)/2||Math.abs(spot.z-b.z)>=(b.d+.9)/2,'다른 것과 겹쳤다');
}
// 7. 어디로 밀려가도 끼지 않고 부두로 돌아갈 수 있다.
const stranded=[];
for(let x=-20;x<=20;x+=2.5){
  const f=field(),p=walker(x,-17.5);if(blocked(x,-17.5,SNOW,f.blocks))continue;
  move(f,p,{seconds:6});
  for(const to of [[p.x<0?-8:8,p.z],[p.x<0?-7:8,3.6],[3,3.6],[3,12]])move(f,p,{to,seconds:7,until:p=>Math.hypot(p.x-to[0],p.z-to[1])<.4});
  if(Math.hypot(p.x-3,p.z-12)>1)stranded.push([x,p.x.toFixed(1),p.z.toFixed(1)]);
}
assert.deepEqual(stranded,[],'부두로 못 돌아갔다');
assert(gust(3)<.2&&gust(1.2)>.95);
// 바람을 안 타고는 손이 안 닿는다. 땅에서 뛰어도(1.45) 어느 자리에서든 두 장은 못 잡는다.
{
  const {g}=field();
  for(const q of sheets.slice(1))for(let x=-2;x<=2;x+=.25)for(let z=-2;z<=2;z+=.25)for(const y of [0,.7,1.45])
    assert.equal(g.touch({x:q.x+x,z:q.z+z,y:SNOW+y}),-1,'땅에서 편지가 잡혔다');
}
// 종이는 얹힌 자리의 꼭대기에 있다. 벽 속에 묻히거나 허공에 뜨지 않는다.
for(const q of sheets.slice(1)){
  const under=Math.max(...[...scene,pillar].filter(b=>Math.abs(q.x-b.x)<b.w/2&&Math.abs(q.z-b.z)<b.d/2).map(b=>b.h));
  assert(q.h>=under&&q.h-under<.3,'편지가 꼭대기에 없다 '+[q.h,under]);
}
// 새 장면의 자막은 혼잣말이다. 장면이 끝날 때까지 빈 줄도, 해요체도 없다.
const {caption,duration}=await import('../src/v2/scenes.js');
for(const id of ['burst','lee','moth','wake'])for(const heard of [false,true])for(let t=0;t<duration[id];t+=.1){const line=caption({id,t,heard});assert(line&&!/요(?=[.!?”"]|$)/.test(line),id+' '+t.toFixed(1)+' '+line)}
console.log(`PASS 맨몸 최북 ${best.toFixed(1)} · 벽으로 건너기 최장 ${crossing.toFixed(1)}초 · 지붕 18 · 기둥 9 · 벽 자리`);
