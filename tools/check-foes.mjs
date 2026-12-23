// 새 적 셋. 연타만으로는 못 이기고, 저마다의 약점을 쓰면 이긴다. 저장 형식은 그대로다.
import assert from 'node:assert/strict';
import {duel} from '../src/v2/duel.js';
import {ground} from '../src/v2/ground.js';
import {land} from '../src/v2/field.js';

const DT=1/60;
function fight(kind,brain,{seconds=45,cold=true}={}){
 const log=[],a=duel({},(ev,e)=>log.push([ev,e?.kind]));a.cold=cold;
 const e=a.foes.find(f=>f.kind===kind&&f.land==='field'),p={x:e.homeX,z:e.homeZ+5,y:.5,face:Math.PI,grounded:true,swim:false};
 a.foes.forEach(f=>{if(f!==e)f.dead=true});
 const mem={};let t=0;
 for(;t<seconds&&!e.dead&&a.hp;t+=DT){
   const mv=brain({a,e,p,t,mem})??[0,0],k=Math.hypot(...mv)||1;
   if(a.dash>0){p.x+=a.dx*DT*13;p.z+=a.dz*DT*13}
   else if(a.swing<=.1){p.x+=mv[0]/k*DT*5*(k>.01?1:0);p.z+=mv[1]/k*DT*5}
   for(const f of a.foes)if(f!==e)f.rested=0;
   a.update(p,'field',DT,()=>.5,()=>false);
 }
 return {won:e.dead,lost:!a.hp,t,log,hp:a.hp,e,a};
}
const toward=({e,p})=>[e.x-p.x,e.z-p.z],near=({e,p})=>Math.hypot(e.x-p.x,e.z-p.z);
const mash=s=>{if(near(s)<3.4){s.a.attack(s.p);return [0,0]}return toward(s)};
// 붉은 원이 뜨면 밖으로 걸어 나간다.
const wary=s=>{const {e,p,a}=s;if(e.mode==='wind'&&!e.ice){if(near(s)>5)return [0,0];if(e.timer<.3&&near(s)<3)a.dodge(p,p.x-e.x,p.z-e.z);return [p.x-e.x,p.z-e.z]}};
const behind=s=>{
 const {e,p,a}=s,fx=Math.sin(e.face),fz=Math.cos(e.face),d=near(s)||1,front=((p.x-e.x)*fx+(p.z-e.z)*fz)/d;
 if((front<-.25||e.flip)&&d<3.5){a.attack(p);return [0,0]}
 if(d>4)return toward(s);
 if(e.mode==='wind'&&e.timer<.35&&a.cool===0)a.dodge(p,-fx+fz*.8,-fz-fx*.8);
 // 옆으로 돌아 등 뒤로
 const side=(p.x-e.x)*fz-(p.z-e.z)*fx>0?1:-1;return [fz*side*2-fx*1.6+(p.x-e.x)*.3,-fx*side*2-fz*1.6+(p.z-e.z)*.3];
};
const chill=s=>{const {a,p,e}=s;if(a.wet&&near(s)<5){a.chill(p);return}if(e.ice)return mash(s);return wary(s)??toward(s)};
const archer=s=>{const {a,p,e}=s;if(e.up>1){if(near(s)<7)a.attack(p,'bow');return wary(s)??(near(s)>6?toward(s):[0,0])}return mash(s)};
const patient=s=>{const {e}=s;return e.up<1&&e.mode!=='wind'?mash(s):wary(s)??(near(s)>3?toward(s):[0,0])};

for(const kind of ['shell','water']){const r=fight(kind,mash);assert(!r.won,kind+' 연타만으로 이긴다 '+r.t.toFixed(1))}
const r1=fight('shell',behind);assert(r1.won,'등 뒤로 돌아도 못 이긴다 '+JSON.stringify([r1.e.hp,r1.hp,r1.t]));assert(r1.log.some(l=>l[0]==='flip'),'뒤집히지 않는다');
const r2=fight('water',chill);assert(r2.won,'얼려도 못 이긴다 '+r2.e.hp);assert(r2.log.some(l=>l[0]==='iced'));
const r3=fight('wing',archer);assert(r3.won,'활로도 못 이긴다 '+r3.e.hp);assert(r3.log.some(l=>l[0]==='drop'),'안 떨어진다');
const r4=fight('wing',patient);assert(r4.won,'활이 없으면 막다른 길이다 '+r4.e.hp);assert(r3.t<r4.t,'활이 더 느리다');
for(const r of [r1,r2,r3,r4])assert(r.t<40);
// 연타는 칼이 닿지 않는 높이의 깃털이를 못 맞힌다.
{const a=duel();const e=a.foes.find(f=>f.kind==='wing');a.foes.forEach(f=>{if(f!==e)f.dead=true});const p={x:e.homeX,z:e.homeZ+2.6,y:.5,face:0,grounded:true};
 for(let i=0;i<10;i++)a.update(p,e.land,DT,()=>.5,()=>false);assert(e.up>2);const hp=e.hp;a.attack(p);for(let i=0;i<30;i++)a.update(p,e.land,DT,()=>.5,()=>false);assert.equal(e.hp,hp)}
{ // 팔찌를 빌리기 전에는 물렁이가 나오지 않는다. 풀 수 없는 적을 세워 두지 않는다.
 const r=fight('water',mash,{cold:false,seconds:4});assert.equal(r.a.foe,null);assert.equal(r.hp,5);
}
{ // 돌등이는 굼뜨게 돌아본다. 돌아 들어갈 틈이 규칙이다.
 const a=duel(),e=a.foes.find(f=>f.kind==='shell');a.foes.forEach(f=>{if(f!==e)f.dead=true});
 const p={x:e.homeX,z:e.homeZ+5,y:.5,face:0,grounded:true},go=t=>{for(let i=0;i<t*60;i++){a.guard=1;a.update(p,'field',DT,()=>.5,()=>false)}};
 go(3);p.x=2*e.x-p.x;p.z=2*e.z-p.z;const was=e.face;go(.5);
 const turned=Math.abs(Math.atan2(Math.sin(e.face-was),Math.cos(e.face-was)));assert(turned<1,'돌등이가 바로 돌아본다 '+turned.toFixed(2));
}
{ // 물이 아닌 것은 얼지 않는다. 언 것은 다시 녹는다.
 const a=duel();a.cold=true;const e=a.foes.find(f=>f.kind==='shell');a.foes.forEach(f=>{if(f!==e)f.dead=true});
 const p={x:e.homeX,z:e.homeZ+3,y:.5,face:0,grounded:true};a.update(p,'field',DT,()=>.5,()=>false);assert(a.foe);assert.equal(a.chill(p),false);
 const w=a.foes.find(f=>f.kind==='water'&&f.land==='field');w.dead=false;e.dead=true;Object.assign(p,{x:w.homeX,z:w.homeZ+3});a.update(p,'field',DT,()=>.5,()=>false);
 assert(a.chill(p));assert(!a.wet);p.z+=2;for(let i=0;i<60*3.7;i++){a.guard=1;a.update(p,'field',DT,()=>.5,()=>false)}assert(!w.ice&&a.wet,'안 녹는다');
}
{ // 쓰러뜨린 뒤 멀리 다녀오면 다시 나온다. 저장은 예전 그대로다.
 const a=duel();assert.deepEqual(a.save(),{life:5,cleared:[false,false,false],crowned:false});
 const e=a.foes.find(f=>f.kind&&f.land==='coast');e.dead=true;const p={x:e.homeX+40,z:e.homeZ,y:1,grounded:true};
 for(let i=0;i<60*31;i++)a.update(p,false,DT,()=>.5,()=>false);assert.equal(e.dead,false);
 for(const f of a.foes.filter(f=>f.kind))assert((f.land==='field'?land:ground)(f.homeX,f.homeZ)>.1,f.name+'가 물속에 있다');
 const names=a.foes.map(f=>f.name);assert.equal(new Set(names).size,names.length);
}
console.log('PASS 새 적 셋 · 연타로는 안 되고 약점으로는 된다: 돌등이 '+r1.t.toFixed(0)+'초 물렁이 '+r2.t.toFixed(0)+'초 깃털이 '+r3.t.toFixed(0)+'초(활 없이 '+r4.t.toFixed(0)+'초)');
