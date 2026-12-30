// 실제 duel에 누름과 뗌을 보낸다. 적의 방어 규칙은 화려한 기술로도 건너뛰지 못한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {duel,bladeStep} from '../src/v2/duel.js';
import {flightTime,releaseCue,RECOIL,wheelPosition} from '../src/v2/arsenal.js';
assert.equal(flightTime(14,true),.5);
for(const hz of [30,60,90,144])for(const n of [2,1,0]){
 let t=0,old=wheelPosition(n,RECOIL);
 assert.equal(old,2-n);
 for(;t<RECOIL;t+=1/hz){
   const now=wheelPosition(n,RECOIL-t);
   assert(now>=old,'별총 회전통이 거꾸로 돈다');
   old=now;
 }
 assert.equal(old,3-n);
}
assert.equal(releaseCue(1.9,5,.16),'');
assert.match(releaseCue(.76,4,.49),/지금 떼기/);
assert.match(releaseCue(.28,5,.86),/먼저/);

// Read the MPEG frame count without a decoder or an audio device in CI.
for(const [key,seconds,rate] of [['arsenal',5.1,48000],['rime',4.9,48000],['duelling',6.4,32000],['lumira',8.8,32000]]){
 const bank=readFileSync(new URL('../assets/v2/'+key+'-fx.mp3',import.meta.url));
 const xing=bank.indexOf(rate===32000?'Info':'Xing');
 assert(xing>=21&&xing<1024&&bank.length<96*1024);
 const header=bank.readUInt32BE(xing-21);
 assert.equal(header>>>17,0x7ffd,'MPEG-1 Layer III');
 assert.equal(header>>6&3,3,'mono effects');
 assert.equal([44100,48000,32000][header>>10&3],rate,'sample rate');
 assert.equal(bank.readUInt32BE(xing+4)&3,3);
 assert.equal(bank.readUInt32BE(xing+12),bank.length-(xing-21),'Incomplete effects bank');
 const duration=bank.readUInt32BE(xing+8)*1152/rate;
 assert(duration>=seconds-.02&&duration<=seconds+.08,key+' effects sheet length');
}

function range({rate=60,offset=4.7,blocked=()=>false,id=0,kind}={}){
 let clock=0;
 const log=[],a=duel({},(event,e,art)=>log.push({event,art,t:clock,point:a.barrier}));
 const e=kind?a.foes.find(x=>x.kind===kind&&x.land==='coast'):a.foes[id];
 const floor=()=>1.5,land=id===2;
 a.cold=true;
 const p={x:e.x,z:e.z+offset,y:floor(),grounded:true,swim:false,face:0};
 const step=seconds=>{
   for(let t=0;t<seconds-1e-8;){
     const dt=Math.min(1/rate,seconds-t);clock+=dt;t+=dt;
     bladeStep(a,p,dt,(x,z)=>!blocked(x,z,p.y));
     a.update(p,land,dt,floor,blocked);
   }
 };
 step(.02);assert.equal(a.foe,e);
 e.hp=e.max=60;
 Object.assign(e,{mode:'rest',timer:15});
 return {p,a,e,step,arm:a.arm,hits:name=>log.filter(l=>l.event===name)};
}
for(const rate of [30,60,90,144]){
 const g=range({rate}),{a,p,e,step,arm,hits}=g;
 assert(arm.press(p,'gun'));
 step(.67);
 const shots=hits('pistol');
 assert.equal(shots.length,3);assert.equal(e.hp,57);
 assert(Math.abs(shots[2].t-shots[0].t-.48)<.036,'발사 간격이 프레임에 따라 길어졌다');
 assert(arm.starlit(e));assert.equal(hits('inscribe').length,1);
 assert.equal(arm.rounds,0);assert(!arm.press(p,'gun'));
 step(1.42);
 assert.equal(arm.rounds,3);assert.equal(hits('pistol').length,3,'재장전 후 멋대로 발사했다');
 assert.equal(hits('reload').length,1);
 arm.release(p,'gun');
 assert(arm.press(p,'spell'));step(.85);assert.equal(arm.rank,2);
 assert(!a.shot&&a.spell===0);arm.release(p,'spell');
 assert.equal(a.shot.rank,2);assert(a.spell>4);
 assert(a.shot.charge>=.8&&a.shot.charge<=.91,'발사 순간의 손 자세와 꽃잎 각도를 보존해야 한다');
 assert.equal(arm.age,0);step(.55);
 assert.equal(e.hp,48,'마법 7 + 별무늬 2');
 assert.equal(hits('resonate').length,1);assert(!arm.starlit(e));
 assert(!arm.press(p,'spell'));assert.equal(hits('spell').length,1);
 assert.deepEqual(Object.keys(a.save()).sort(),['cleared','crowned','life'],'일시적인 전투 상태를 저장한다');
}
// The trigger must be released and pressed anew as the wheel lights up.
// Holding from the first burst or tapping outside the notch never fires by itself.
for(const rate of [30,60,90,144]){
 const {a,p,e,step,arm,hits}=range({rate});
 assert(arm.press(p,'gun'));step(.8);
 assert(!arm.quick);assert(!arm.press(p,'gun'));
 step(.34);assert(arm.quick);assert.equal(hits('prime').length,1);
 a.spell=2;
 arm.release(p,'gun');assert(arm.press(p,'gun'));arm.release(p,'gun');step(.25);
 assert.equal(e.hp,55,'번쩍이는 순간의 한 발은 2 피해');
 assert(arm.ray.quick&&!arm.quick);assert.equal(arm.rounds,2);
 assert.equal(e.contact.refund,.8);assert(Math.abs(a.spell-.95)<1e-6);
 assert.equal(hits('pistol').length,4);assert.equal(hits('inscribe').length,1);
 assert(arm.press(p,'gun'));step(.86);
 assert(arm.quick);step(.41);assert(!arm.quick);
 assert(!arm.press(p,'gun'));step(.48);
 assert.equal(arm.rounds,3);assert.equal(hits('pistol').length,6);
}
for(const stop of ['cancel','dodge','spell','blocked']){
 let wall=false;
 const {p,a,e,step,arm}=range({blocked:()=>wall});
 assert(arm.press(p,'gun'));step(1.18);
 assert(arm.quick);
 if(stop==='spell'){
   assert(arm.press(p,'spell'));assert(!arm.quick);
   assert.equal(arm.press(p,'gun'),false);
   arm.cancel();
 }else{
   assert(arm.press(p,'gun'));
   if(stop==='cancel')arm.cancel();
   if(stop==='dodge')a.dodge(p,1,0);
   if(stop==='blocked')wall=true;
 }
 step(.12);assert.equal(e.hp,57);
 assert.equal(arm.rounds,stop==='blocked'?2:0);
 if(wall)assert(arm.ray.quick&&!arm.ray.clear);
}
for(const [hold,power] of [[0,4],[.34,4],[.36,5],[.79,5],[.8,7],[1.65,7]]){
 const {a,p,e,arm,step,hits}=range();
 assert(arm.press(p,'spell'));step(hold);arm.release(p,'spell');step(.6);
 assert.equal(e.hp,60-power);assert.equal(hits('spell').length,1);assert(!arm.holding);
}
{ // 한 프레임 안에 눌렀다 떼도 한 발. 손을 놓고 기다리면 탄창이 찬다.
 const {p,arm,step,hits}=range();
 assert(arm.press(p,'gun'));arm.release(p,'gun');step(.65);
 assert.equal(hits('pistol').length,1);assert.equal(arm.rounds,2);
 assert.equal(arm.stars,1);step(1.6);assert.equal(arm.rounds,3);assert.equal(arm.stars,0);
}
{ // 끝 한 발과 바로 이어 누른 칼. 별무늬가 있으면 거리를 좁히며 터뜨린다.
 const {a,p,e,arm,step,hits}=range({offset:4.96});
 const at=p.z;
 assert(arm.press(p,'gun'));step(.55);assert(arm.starlit(e));
 assert(a.attack(p));step(.4);assert(at-p.z>1);
 assert.equal(hits('resonate').length,1);assert.equal(e.hp,53);
 step(.4);assert(a.attack(p));step(.4);assert.equal(hits('resonate').length,1);
}
{ // 벽에 막힌 총탄은 무늬도 피해도 남기지 않는다.
 const {p,e,arm,step,hits}=range({blocked:(x,z,y)=>z>70&&z<70.18&&y>1.8});
 assert(arm.press(p,'gun'));step(1);
 assert.equal(e.hp,60);assert.equal(arm.stars,0);assert.equal(hits('obstructed').length,3);
 assert(arm.ray.z>=70&&arm.ray.z<70.18);
}
for(const options of [{kind:'water'},{kind:'wing'},{id:2}]){
 const {p,e,arm,step,hits}=range(options);
 if(e.kind==='wing'){e.mode='chase';e.up=2.7}
 assert(arm.press(p,'gun'));step(.59);assert.equal(e.hp,60,JSON.stringify(options));
 assert.equal(arm.stars,0);assert.equal(hits('drop').length,0);
}
for(const stop of ['dash','cancel','recover','lost','hurt','switch']){
 const {a,p,e,arm,step,hits}=range();
 assert(arm.press(p,'spell'));step(.51);
 if(stop==='dash')assert(a.dodge(p,1,0));
 if(stop==='cancel')arm.cancel();
 if(stop==='recover')a.recover();
 if(stop==='lost'){p.x+=16;step(.03)}
 if(stop==='hurt'){Object.assign(e,{mode:'wind',timer:.01,mark:{...p},radius:2});step(.02);assert.equal(a.hp,4)}
 if(stop==='switch')assert(a.attack(p));
 arm.release(p,'spell');step(1.5);
 assert(!arm.holding);assert(!a.shot);assert.equal(hits('spell').length,0,stop);assert.equal(a.spell,0);
}
{ // 갑옷에 튕기거나 표적이 사라지면 별무늬가 다른 적에게 옮겨 가지 않는다.
 const {p,e,a,arm,step}=range();
 assert(arm.press(p,'gun'));step(.34);assert.equal(arm.stars,2);
 e.armor=true;step(.3);assert.equal(arm.stars,0);e.armor=false;
 step(1.4);assert(arm.press(p,'gun'));step(.62);assert(arm.starlit(e));
 p.x+=20;step(.1);assert(!a.foe);assert.equal(arm.stars,0);
}
for(const interrupt of [false,true]){
 const {a,p,e,arm,step,hits}=range({offset:3.6,id:2});
 e.armor=false;a.zeal=1;
 assert(arm.press(p,'gun'));step(.52);
 assert(arm.starlit(e)&&a.cast>0);
 assert(a.unleash(p,4),'별총 셋째 발 직후 필살기를 눌렀다');
 assert(a.queued&&!a.swing);
 if(interrupt)assert(a.dodge(p,1,0));
 step(.7);
 assert.equal(hits('unleash').length,interrupt?0:1);
 assert.equal(hits('resonate').length,interrupt?0:1);
 assert.equal(e.hp,interrupt?57:47);
 assert.equal(a.zeal,interrupt?1:0);
}
// A solid at the shoulder separates both fighters. A low sill still lets
// arcing projectiles pass. The same high wall also stops an instant counter.
for(const rate of [30,60,90,144]){
 const screen=(x,z)=>z>69.34&&z<69.46;
 for(const art of ['sword','bow','spell']){
   const {p,a,e,arm,step,hits}=range({rate,offset:2.8,blocked:screen});
   if(art==='spell'){assert(arm.press(p,'spell'));step(.85);assert(arm.release(p,'spell'))}
   else assert(a.attack(p,art));
   step(.76);
   assert.equal(e.hp,60,art+' passed through the screen');
   assert.equal(hits('obstructed').length,1);
   const [{point}]=hits('obstructed');
   assert(point.z>69.34&&point.z<69.46);
   assert.equal(point.art,art);assert(!a.shot&&!a.barrier);
 }
 for(const counter of [false,true]){
   const {p,a,e,step}=range({rate,offset:2.8,blocked:screen});
   Object.assign(e,{mode:'wind',timer:.13,mark:{...p},radius:1});
   if(counter)assert(a.attack(p));
   step(.4);
   assert.equal(a.hp,5,'enemy hit through a wall');
   assert.equal(e.hp,60,'instant counter through a wall');
 }
 for(const height of [2.73,2.88,2.935])for(const art of ['spell','bow','gun']){
   const {p,a,e,step}=range({rate,offset:2.8,blocked:(x,z,y)=>screen(x,z)&&y<height});
   assert(a.attack(p,art));step(.68);
   if(art==='gun'||art==='bow'&&height>=2.88)assert.equal(e.hp,60);
   else assert(e.hp<60,art+' did not arc over the sill');
 }
}
function double(mode){
 const {a,p,e,step}=range({offset:2});
 a.spell=2;
 assert(a.attack(p));step(mode==='early'?.06:.205);
 assert.equal(a.beat>0,mode==='timed');
 assert(a.attack(p));step(.6);assert.equal(a.combo,2);
 assert.equal(e.contact.refund,mode==='timed'?.65:0);
 return {hp:e.hp,zeal:a.zeal};
}
const early=double('early'),timed=double('timed');
assert.equal(early.hp-timed.hp,1);assert(timed.zeal>early.zeal);
console.log('PASS 별총 30/60/90/144 Hz · 사선/재장전 · 무늬 연계 · 충전 3단계 · 중단/회피 · 박자 베기');
