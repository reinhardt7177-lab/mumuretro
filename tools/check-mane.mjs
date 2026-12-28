// 서리갈기전 — 진짜 규칙(싸움·눈벽·이동·공격 모양) 위에서 가상 플레이어들이 싸운다.
// 칼만 휘둘러서는 못 이기고, 돌진 앞에 눈벽을 세우면 이긴다.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {duel,LANE} from '../src/v2/duel.js';
import {gale,SNOW} from '../src/v2/gale.js';
import {explorer,advance,blocked} from '../src/v2/travel.js';
import {patternBook} from '../src/v2/patterns.js';

const {instance}=await WebAssembly.instantiate(await readFile(new URL('../assets/v2/landscape.wasm',import.meta.url)));
const patterns=patternBook(instance.exports),HZ=1/90;
function battle({native=true,seed=1}={}){
 let n=seed*7919;
 const rng=()=>(n=(n*48271)%2147483647)/2147483647;
 const log=[],blocks=[{x:3,z:-20.4,w:2,d:.99,h:4.52}],g=gale(blocks),p={...explorer(),kit:true,x:3+rng(),z:-.5,y:SNOW,face:Math.PI};
 const c=duel({},event=>log.push(event),native?patterns:null),e=c.foes[2],w={c,g,p,e,rng,t:0,move:[0,0]};
 c.brace=g.ram;
 return Object.assign(w,{count:name=>log.filter(l=>l===name).length,
   wall(){return g.cast({...p,foe:e,face:Math.atan2(e.x-p.x,e.z-p.z)})},
   step(){
     w.t+=HZ;g.step(false,HZ);const before=c.dash;
     c.update(p,true,HZ,()=>SNOW,(x,z,y)=>blocked(x,z,y,blocks,.58));
     let [x,z]=w.move;if(before>0){x=z=0;p.vx=14.7*c.dx;p.vz=14.7*c.dz}
     g.blow(p,HZ);advance(p,{x,z,run:true},blocks,HZ,SNOW,true,before>0);
   }});
}
function play(brain,opt,max=90){
 const w=battle(opt);let next=0;
 while(!w.e.dead&&w.c.hp&&w.t<max){if(w.t>=next){next=w.t+.12+.08*w.rng();w.move=[0,0];brain(w)}w.step()}
 return {won:w.e.dead,t:w.t,hp:w.c.hp,broke:w.count('crash'),w};
}
const go=(w,x,z,s=1)=>{const dx=x-w.p.x,dz=z-w.p.z,d=Math.hypot(dx,dz)||1;w.move=[s*dx/d,s*dz/d];return d};
const gap=w=>Math.hypot(w.e.x-w.p.x,w.e.z-w.p.z);
const hit=w=>{if(gap(w)>2.6)go(w,w.e.x,w.e.z);if(gap(w)<3.6)w.c.attack(w.p)};
const masher=w=>hit(w);
// 옆으로만 피하며 빈틈마다 때린다. 벽은 모른다.
const dodger=w=>{const {e,p,c}=w;if(e.mode==='rush'||e.mode==='wind'&&e.timer<.3)c.dodge(p,e.z-p.z,p.x-e.x);else if(e.mode==='wind')go(w,e.x,e.z,-1);else hit(w)};
// 돌진을 보면 벽을 세운다. late초 늦고, skill만큼만 성공한다.
const waller=(late,skill)=>w=>{
 const {e,p}=w;
 if(!e.armor){hit(w);return}
 if(e.mode==='wind'&&e.delay-e.timer>late){
   if(w.judged!==e){w.judged=e;w.ok=w.rng()<skill;w.did=false}
   if(!e.lane){if(gap(w)<5.6)go(w,e.x,e.z,-1)}
   else if(gap(w)<4.3)go(w,e.x,e.z,-1);
   else if(w.ok&&!w.did)w.did=w.wall()==='freeze';
   return;
 }
 if(e.mode!=='wind'&&e.mode!=='rush'){w.judged=null;if(gap(w)>6)go(w,e.x,e.z);else if(gap(w)<4.4&&p.z<0)go(w,e.x,e.z,-1)}
};
const runs=(brain,opt={},max)=>Array.from({length:40},(_,i)=>play(brain,{...opt,seed:i+1},max));
const wins=r=>r.filter(q=>q.won).length,mid=r=>{const t=r.filter(q=>q.won).map(q=>q.t).sort((a,b)=>a-b);return t[t.length>>1]};
for(const native of [true,false])for(const brain of [masher,dodger]){
 const r=runs(brain,{native},60);
 assert.equal(wins(r),0,'벽 없이 이겼다');assert(r.every(q=>q.w.e.hp===q.w.e.max),'갑옷이 있는데 칼이 들었다');
}
const good=runs(waller(.35,1)),clumsy=runs(waller(.7,.55));
if(process.argv.includes('-v'))for(const [n,r] of [['익숙',good],['서툶',clumsy]])console.log(n,wins(r)+'/40',mid(r)?.toFixed(1)+'초','벽',(r.reduce((s,q)=>s+q.broke,0)/40).toFixed(1),'남은 하트',(r.reduce((s,q)=>s+q.hp,0)/40).toFixed(1));
assert(wins(good)>=38,'벽을 세워도 못 이긴다 '+wins(good));
assert(mid(good)>12&&mid(good)<40,'너무 짧거나 길다 '+mid(good));
assert(good.filter(q=>q.won).every(q=>q.broke>=3),'세 번 안에 끝났다');
assert(wins(clumsy)>=16,'서툰 아이에게 너무 어렵다 '+wins(clumsy));
{ // 벽은 부서지고, 어지러움이 풀리면 갑옷이 다시 낀다. 쓰러졌다 다시 하면 처음부터다.
 const w=battle();w.e.x=3;w.e.z=-9;Object.assign(w.p,{x:3,z:-3.6});
 while(w.e.mode!=='wind')w.step();
 assert(w.e.lane);
 const spot=w.g.aim({...w.p,foe:w.e,face:Math.PI});
 assert.equal(w.g.guard(w.e,spot,LANE),'ready');
 assert.equal(w.g.guard(w.e,{...spot,x:spot.x+5},LANE),'away');
 assert.equal(w.wall(),'freeze');assert.equal(w.wall(),undefined,'세운 벽을 도로 녹였다');
 assert.equal(w.g.guard(w.e,null,LANE),'set');
 while(w.e.mode!=='rest')w.step();
 assert(!w.e.armor&&!w.g.walls.length&&w.c.hp===5);
 while(!w.e.armor)w.step();
 assert.equal(w.count('regrow'),1);w.c.recover();assert(w.e.armor&&w.e.hp===w.e.max);
 w.e.hp=20;w.e.mode='chase';w.p.z=2;w.step();assert(w.e.mode==='idle'&&w.e.hp===20,'물러났더니 체력이 도로 찼다');
 assert(!w.c.foes[0].armor&&!w.c.queen.armor);
}
// 정면 충돌 시 보스 몸속에 갇히지 않고, 비키면 멈추지 않고 지나간다.
for(const native of [true,false]){
 const w=battle({native}),{e,p}=w;
 Object.assign(p,{x:3,z:-3.12});
 while(e.mode!=='rush'&&w.t<5)w.step();
 assert.equal(e.mode,'rush');
 const before=p.z;
 while(e.mode==='rush'&&w.t<8)w.step();
 assert(w.c.hp===4&&gap(w)>=1.84,'돌진 후 두 몸이 겹쳤다');
 for(let i=0;i<30;i++)w.step();
 assert(p.z>before+.64,'부딪혀도 제자리에 있다');
 assert.equal(w.count('hurt'),1);
 const free=battle({native});
 Object.assign(free.p,{x:3,z:-3.12});
 while(free.e.mode!=='rush'&&free.t<5)free.step();
 free.p.x+=2.42;
 while(free.e.mode==='rush'&&free.t<8)free.step();
 assert(free.e.z>free.p.z&&free.c.hp===5,'비켰는데도 돌진에 맞았다');
}
// 태블릿에는 Q가 없다. 싸우는 동안 얼리기 단추를 숨기면 아무도 못 이긴다.
assert(!/battling[^{}]*#frost[^{}]*\{\s*display:\s*none/.test(await readFile(new URL('../assets/v2/play.css',import.meta.url),'utf8')),'싸움 중에 얼리기 단추를 숨긴다');
console.log('PASS 서리갈기: 연타·피하기만으로 0/160 · 눈벽 '+wins(good)+'/40, 보통 '+mid(good).toFixed(0)+'초 · 서툰 아이 '+wins(clumsy)+'/40');
