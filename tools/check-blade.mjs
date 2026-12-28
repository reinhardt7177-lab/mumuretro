// 3단 칼질: 톡톡톡 누르면 세 번이 순서대로 닿고, 뒤로 갈수록 무겁고, 맞은 적은 밀려나 굳는다.
import assert from 'node:assert/strict';
import {duel,SWING} from '../src/v2/duel.js';
import {ground} from '../src/v2/ground.js';

const dt=1/60;
function arena(wall=()=>false){
 const log=[],a=duel({cleared:[]},(event,e,art)=>log.push([event,a?.combo,+clock.toFixed(3)]));
 let clock=0;
 const e=a.foes[0],p={x:e.homeX+1.9,z:e.homeZ,grounded:true,swim:false,face:0,hp:3};
 p.y=ground(p.x,p.z);
 const step=(seconds,each)=>{for(let t=0;t<seconds;t+=dt){clock+=dt;each?.();a.update(p,false,dt,ground,wall)}};
 step(.1);assert.equal(a.foe,e,'가까운 적을 겨누지 않는다');
 return {a,e,p,log,step,hits:()=>log.filter(l=>l[0]==='hit'||l[0]==='victory')};
}
// 1. 0.1초 간격으로 세 번 톡톡톡 → 세 번 다 벤다.
{
 const g=arena();g.e.hp=20;g.e.mode='rest';g.e.timer=9;
 const at=[];let was=20;
 for(let i=0;i<3;i++){assert(g.a.attack(g.p),`${i+1}번째 누름을 흘렸다`);g.step(.1,()=>{if(g.e.hp!==was){at.push(was-g.e.hp);was=g.e.hp}})}
 g.step(2.4,()=>{g.e.mode='rest';g.e.timer=9;if(g.e.hp!==was){at.push(was-g.e.hp);was=g.e.hp}});
 assert.equal(at.length,3,'세 번 닿아야 한다: '+at);
 assert(at[0]<at[1]&&at[1]<at[2],'뒤로 갈수록 세야 한다: '+at);
}
// 2. 맞으면 밀려나 굳고, 셋째는 더 멀리 민다. 벽 속으로는 밀리지 않는다.
const push=(combo,wall)=>{
 const g=arena(wall);g.e.hp=50;g.e.mode='rest';g.e.timer=9;g.a.combo=combo-1;g.a.chain=combo>1?1:0;
 const from=[g.e.x,g.e.z];assert(g.a.attack(g.p));
 const long=SWING[combo].long;g.step(long*SWING[combo].hit+.02);
 assert(g.e.stun>0,'맞고도 안 굳는다');const stun=g.e.stun;
 const mid=[g.e.x,g.e.z];g.step(.2);
 return {far:Math.hypot(g.e.x-mid[0],g.e.z-mid[1]),stun,from};
};
const light=push(1),heavy=push(3);
assert(light.far>.1&&heavy.far>light.far*2.5,`밀림 ${light.far.toFixed(2)} / ${heavy.far.toFixed(2)}`);
assert(heavy.stun>light.stun,'셋째가 더 오래 굳혀야 한다');
// Place the wall behind the struck opponent. Inside a solid even the blade stops.
const back=arena().e.x;
assert(push(3,x=>x<back).far<1e-6,'벽 속으로 밀렸다');
// 3. 가벼운 칼질은 이미 시작한 공격을 못 끊고, 셋째는 끊는다. 연타가 정답이 되면 안 된다.
for(const combo of [1,3]){
 const g=arena();g.e.hp=50;g.e.mode='wind';g.e.delay=1.4;g.e.timer=1.4;g.e.radius=0;g.e.mark={x:99,z:99};
 g.a.combo=combo-1;g.a.chain=combo>1?1:0;g.a.attack(g.p);g.step(SWING[combo].long*SWING[combo].hit+.03);
 assert(g.e.hp<50,'안 닿았다');
 assert.equal(g.e.mode==='wind',combo===1,combo+'번째 칼과 적의 공격');
}
// 4. 적이 없어도 휘두른다. 활은 적이 있어야 쏜다.
{
 const g=arena();for(const f of g.a.foes)f.dead=true;g.step(.9);
 assert.equal(g.a.foe,null);assert(g.a.attack(g.p),'허공을 못 벤다');assert(!g.a.attack(g.p,'bow'));g.step(1);assert.equal(g.a.swing,0);
}
console.log(`PASS 3단 칼질 · 피해 ${[1,2,3].map(i=>SWING[i].blow).join('/')} · 밀림 ${light.far.toFixed(2)}→${heavy.far.toFixed(2)}m · 굳음 ${light.stun.toFixed(2)}→${heavy.stun.toFixed(2)}초`);
