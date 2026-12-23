// 길가의 별씨. 열둘 모두 실제 걸음·달리기·활공·길동무로 닿는다. 지름길로는 안 된다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spots,seeds,clearing,HEART,HEARTS} from '../src/v2/seeds.js';
import {ground} from '../src/v2/ground.js';
import {land,area,fieldwork} from '../src/v2/field.js';
import {advance,explorer} from '../src/v2/travel.js';
import {frost} from '../src/v2/frost.js';
import {duel} from '../src/v2/duel.js';

const DT=1/60,by=id=>spots.find(s=>s.id===id);
const rock=(x,z,h)=>({x,z,w:1.3,d:1.2,h});
function walker(id,from,{kit=true,riding=false}={}){
 const s=by(id),far=s.field?area:null,floorY=s.field?land:ground,p={...explorer(),x:from[0],z:from[1],y:floorY(...from),kit,riding,vx:0,vz:0};
 const blocks=s.kind==='perch'?[rock(s.x,s.z,s.h)]:[],rules=seeds(),log=[];
 return {s,p,rules,log,blocks,go(to,{run=true,jump=false,glide=false,limit=12,stop=()=>false}={}){
   for(let t=0;t<limit;t+=DT){
     const dx=to.x-p.x,dz=to.z-p.z,d=Math.hypot(dx,dz)||1,over=glide&&d<.8;
     advance(p,{x:over?0:dx/d,z:over?0:dz/d,run,jump:jump&&t<.05,glide:glide&&t>.25&&!over},blocks,DT,undefined,false,false,far);
     const e=rules.step(p,s.field?'field':'coast',DT);if(e)log.push(e.event);
     if(e?.event==='seed'||e?.event==='late'||stop(e)||d<.35&&!glide)return e;
   }
 }};
}
const got=(w,why)=>assert(w.rules.found.has(w.s.id),w.s.id+' '+why+' '+w.log.join());

{ // 언덕 바위에는 고개에서 날아 앉고, 나무 상자는 낮은 것을 딛고 뛰어오른다. 그냥 걸어서는 안 된다.
 const w=walker('c1',[-8,56]);w.go(w.s,{jump:true,glide:true});got(w,'꼭대기에 못 내려앉는다');
 const low=walker('c1',[w.s.x+3,w.s.z+3]);low.go(w.s,{limit:3});assert(!low.rules.found.size,'밑에서 그냥 주웠다');
 const box=(x,z,h)=>({x,z,w:1.16,d:1.17,h}),crates=[box(-16,2,3.76),box(-14.75,2,2.63),box(-16,.75,3.76)];
 const climb=walker('c2',[-13,2]);climb.blocks.splice(0,1,...crates);
 const hop=to=>{for(let t=0;t<1.4;t+=DT){const dx=to.x-climb.p.x;advance(climb.p,{x:Math.abs(dx)<.15?0:Math.sign(dx),z:0,run:false,jump:t<.05,glide:false},climb.blocks,DT);climb.rules.step(climb.p,'coast',DT)}};
 hop({x:-16});assert(!climb.rules.found.size,'한 번에 올랐다');hop({x:-14.75});hop({x:-16});got(climb,'상자를 못 오른다 '+climb.p.y);
}
for(const [id,from] of [['c3',[0,47]],['c4',[-5,47]],['f1',[-33,-31]],['f2',[-33,-31]]]){
 const w=walker(id,from),d=Math.hypot(w.s.x-from[0],w.s.z-from[1]);
 w.go({x:from[0]+(w.s.x-from[0])*2,z:from[1]+(w.s.z-from[1])*2},{jump:true,glide:true,limit:d/9.7+2});got(w,'활공으로 고리를 못 지난다');
}
for(const id of ['c5','f3']){
 const w=walker(id,[by(id).x+4,by(id).z+3]);for(const q of w.s.trail)w.go(q,{limit:20});got(w,'꽃을 끝까지 못 따라간다');assert.equal(w.log.filter(e=>e==='hop').length,w.s.trail.length-1);
 for(let i=1;i<w.s.trail.length;i++){const a=w.s.trail[i-1],b=w.s.trail[i],d=Math.hypot(a.x-b.x,a.z-b.z);assert(d>5&&d<16,id+' 다음 꽃이 안 보이거나 너무 가깝다 '+d.toFixed(1))}
}
{ // 연꽃 고리: 헤엄쳐 지나가는 것만으로는 안 된다. 가운데를 얼려야 한다.
 const s=by('c6'),rules=seeds(),thaw=frost([],[]),p={...explorer(),x:s.x,z:s.z+2.5,y:-.48,swim:true,grounded:true,face:Math.PI};
 assert.equal(rules.step({...p,z:s.z},'coast',DT,thaw.floes),undefined);assert.equal(thaw.cast(p),'freeze');
 assert.equal(rules.step(p,'coast',DT,thaw.floes)?.event,'seed','얼려도 안 깨어난다');
}
for(const id of ['c7','f4','f5']){
 const s=by(id),speed=s.steed?{riding:true}:{};
 const w=walker(id,[s.x-3,s.z],speed);w.go(s,{stop:e=>e?.event==='start'});assert(w.rules.race,id+' 밟아도 안 켜진다');w.go(s.to,{stop:()=>false});got(w,'있는 힘껏 달려도 늦다');
 const slow=walker(id,[s.x-3,s.z]);slow.go(s,{stop:e=>e?.event==='start'});const e=slow.go(s.to,{run:!!s.steed});assert.equal(e?.event,'late',id+(s.steed?' 두 발로도 된다':' 걸어도 된다'));
 if(s.steed)assert(e.steed);
 // 밟고 서 있기만 하면 다시 켜지지 않는다.
 const still=walker(id,[s.x,s.z]);let n=0;for(let i=0;i<60*12;i++)if(still.rules.step(still.p,s.field?'field':'coast',DT)?.event==='start')n++;assert.equal(n,1);
}
{ // 별들판의 길에는 나무도 바위도 심지 않는다. 길동무로 달리는 길 한가운데에 나무가 선 적이 있다.
 for(const s of spots.filter(s=>s.field&&s.kind!=='ring'))for(let t=0;t<=1;t+=.05){
   if(s.to)for(const side of [-2,0,2]){const d=Math.hypot(s.to.x-s.x,s.to.z-s.z);assert(clearing(s.x+(s.to.x-s.x)*t-side*(s.to.z-s.z)/d,s.z+(s.to.z-s.z)*t+side*(s.to.x-s.x)/d),s.id+' 길이 막힐 수 있다')}
   else for(const q of s.trail)assert(clearing(q.x,q.z));
 }
 assert(!clearing(-13,58)&&!clearing(0,0),'들판을 다 비웠다');
 const scape=readFileSync(new URL('../src/v2/fieldscape.js',import.meta.url),'utf8');
 assert(/function tree\([^)]*\)\{\s*if\(clearing\(x,z\)\)return;/.test(scape)&&/&&!taken\)blocks\.push/.test(scape),'풍경이 별씨 길을 안 비운다');
}
{ // 자리: 물속·채집 자리·적 한가운데가 아니다. 다른 지역에서는 아무 일도 없다.
 const foes=duel().foes,field=fieldwork({},{});
 for(const s of spots){
   if(s.kind==='pads'){assert(ground(s.x,s.z)<-.9);continue}
   for(const q of s.trail??[s,...(s.to?[s.to]:[])]){
     if(s.kind!=='ring')assert((s.field?land:ground)(q.x,q.z)>.3,s.id+'가 물속에 있다');
     if(s.field&&s.kind!=='ring'){for(const c of field.sites)assert(Math.hypot(c.x-q.x,c.z-q.z)>4,s.id+' 채집 자리와 겹친다');for(const b of field.blocks)assert(Math.hypot(b.x-q.x,b.z-q.z)>1.5,s.id+' 막힌 자리')}
     if(!['ring','perch'].includes(s.kind))for(const e of foes)if(e.land===(s.field?'field':'coast'))assert(Math.hypot(e.homeX-q.x,e.homeZ-q.z)>5,s.id+' 적과 겹친다 '+e.name);
   }
   assert.equal(seeds().step({x:s.x,y:s.y,z:s.z,grounded:true,gliding:true},'ice',DT),undefined);
 }
}
{ // 넷마다 생명 한 칸. 저장하고 다시 열면 그대로, 옛 저장과 이상한 값은 처음부터.
 assert.equal(seeds().hearts,HEARTS);assert.equal(seeds(spots.map(s=>s.id)).hearts,HEARTS+spots.length/HEART);
 const r=seeds(['c1','c1','없음',3]);assert.deepEqual(r.save(),['c1']);for(const bad of [undefined,null,'c1',{},7])assert.equal(seeds(bad).found.size,0);
 const a=duel({hearts:6,life:6});assert.equal(a.hp,6);a.hp=1;a.recover();assert.equal(a.hp,6);assert.equal(duel({life:5}).hp,5);assert.equal(duel({life:7}).hp,5);
 assert.equal(new Set(spots.map(s=>s.id)).size,12);assert.equal(new Set(spots.map(s=>s.kind)).size,5);
}
console.log('PASS 별씨 12 · 다섯 가지 모두 실제 걸음으로 닿음 · 걸어서는 늦고 달리면 됨 · 넷마다 생명 한 칸');
