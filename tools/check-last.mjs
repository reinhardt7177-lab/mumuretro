// 종장 — 순간이동으로 확인하지 않는다. 고개에서 달려 뛰어 실제 이동 함수로 바람 넷을 갈아타고 소포를 놓는다.
import assert from 'node:assert/strict';
import {ground} from '../src/v2/ground.js';
import {explorer,advance} from '../src/v2/travel.js';
import {order} from '../src/v2/stir.js';
import {farewell,spots,gusts,perch,PAGES,LENGTH} from '../src/v2/last.js';
import {restorePower,resume,FIRES} from '../src/v2/engine.js';
import {duel} from '../src/v2/duel.js';
import {pageNotes} from '../src/v2/chapters.js';

const DT=1/90,full={pool:9,sender:true,sent:true,crowned:true,sheets:3,found:new Set(order)};
const make=(saved,tale=full,emit)=>farewell(saved,()=>tale,emit);
const at=id=>spots.find(s=>s.id===id);
const stand=(s,y=s.y)=>({...explorer(),kit:true,x:s.x,z:s.z,y});

// 1. 제5장을 마치기 전과 소포를 보낸 뒤에는 아무 데서도 수첩이 펴지지 않는다.
for(const g of [make(null,{...full,sender:false}),make({pages:order.slice(0,3).map(id=>({at:id,text:'왜?'})),tied:true,sent:true})])
  for(const s of spots){assert(!g.near(stand(s),s.ice));assert.equal(g.blanks(s.ice).length,0)}
// 2. 겪지 않은 자리는 안 열린다. 그래도 빈 장 셋을 채울 자리는 늘 남는다.
{
  const bare=make(null,{...full,pool:0,sheets:0,found:new Set()});
  assert(!bare.near(stand(at('lake')),false));
  assert(!make(null,{...full,pool:4}).near(stand(at('lake')),false));
  assert(!bare.near(stand(at('wind')),true));for(const id of order)assert(!bare.near(stand(at(id)),false),id);
  assert(bare.blanks(true).length+bare.blanks(false).length>=PAGES,'예전 저장이 빈 장을 못 채운다');
}
// 3. 자리마다 한 장. 빈 글과 네 번째 장은 받지 않고, 길면 자른다.
const g=make(null);
assert(!g.near({...stand(at('hill'),2),grounded:false},true),'공중에서 펴졌다');assert(!g.near(stand(at('hill'),6),true),'다른 층에서 펴졌다');assert(!g.near(stand(at('hill')),false),'다른 땅에서 펴졌다');
for(const s of spots)assert.deepEqual(g.near(stand(s),s.ice),{id:'page',at:s.id,label:'새 수첩 펴기'},s.id);
assert(!g.write('hill','  '));assert(!g.write('nowhere','왜?'));
assert(g.write('hill','  가'.repeat(60)));assert.equal(g.pages[0].text.length,LENGTH);assert(!g.write('hill','또'),'한 자리에서 두 장');
assert(!g.bind(),'덜 채웠는데 묶었다');assert(g.write('wheel','왜 도울까?'));assert(!g.near(stand(perch),false));assert(g.write('ridge','왜 뜰까?'));
assert(!g.write('winter','넷째'));assert.equal(g.blanks(true).length+g.blanks(false).length,0);
assert.equal(g.near(stand({x:0,z:50}),false)?.id,'bind');assert(!g.near(stand({x:0,z:50}),true));
// 4. 묶기 전에는 바람이 없다.
const calm=stand({x:0,z:62},20);Object.assign(calm,{grounded:false,lift:0});g.blow(calm,DT);assert.equal(calm.lift,0);assert(!g.ready(calm));
assert(g.bind());

// 사람처럼 난다. 바람기둥 쪽을 보고 날다가 안에 들면 손을 놓는다. lazy: 바람을 무시하고 별바다로 곧장 난다.
function fly(g,p,{lazy=false,max=90}={}){
  let falls=0,down=false;
  for(let t=0;t<max;t+=DT){
    if(g.ready(p))return {t,falls};
    const c=lazy?{x:0,z:99}:g.gust(),d=Math.hypot(c.x-p.x,c.z-p.z),go=d>1.1;
    p.lift=0;g.blow(p,DT);
    if(p.grounded&&!down&&t>1)falls++;down=p.grounded;
    advance(p,{x:go?(c.x-p.x)/d:0,z:go?(c.z-p.z)/d:0,run:true,jump:p.grounded&&(d<2||p.z<58),glide:true},[],DT);
  }
  return null;
}
// 5. 고개에서 달려 나가면 떨어지지 않고 넷을 갈아탄다. 활공막이 천천히 내리는 힘은 필요 없다.
const steps=[],h=make(g.save(),full,n=>steps.push(n)),p=stand({x:0,z:51},ground(0,51)),flown=fly(h,p);
assert(flown,'별바다까지 못 올랐다 '+[p.x,p.y,p.z,h.step].map(v=>v.toFixed(1)));assert.equal(flown.falls,0,'갈아타다 떨어졌다');assert(flown.t<20,'오르는 데 너무 오래 걸린다 '+flown.t);assert.deepEqual(steps,[1,2,3]);
assert.equal(h.near(p,false)?.id,'release');
assert(!h.near({...p,y:30},false),'덜 올랐는데 놓을 수 있다');assert(!h.near({...p,grounded:true},false));
gusts.forEach((c,i)=>assert(!i||c.top>=gusts[i-1].top+10,'다음 바람이 더 높지 않다 '+i));
// 6. 바람을 안 타면 아무리 날아도 놓을 수 없고, 어디에 떨어져도 그 밑에서 다시 뜰 수 있다.
assert(!fly(make(g.save()),stand({x:0,z:51}),{lazy:true,max:30}),'바람 없이 놓았다');
for(const [x,z] of [[0,94],[14,60],[-14,81],[2,30],[25,50]]){
  const f=fly(make(g.save()),stand({x,z},ground(x,z)));assert(f,'다시 못 떴다 '+[x,z]);
}
for(let i=0;i<gusts.length;i++)assert(ground(gusts[i].x,gusts[i].z)>-.4,'바람이 물 위에서 시작한다 '+i);
// 별바다까지 오르는 동안 땅 위의 들꽃 방울이가 싸움을 걸지 않는다. 땅에 내려오면 여전히 건다.
{
  const c=duel({},()=>{}),e=c.foes.find(e=>!e.boss);
  const meet=y=>{c.update({...explorer(),x:e.homeX,z:e.homeZ+1,y},false,DT,ground,()=>false);return c.foe};
  assert(!meet(ground(e.homeX,e.homeZ)+30),'하늘에서 싸움이 걸렸다');assert(meet(ground(e.homeX,e.homeZ)));
}
// 7. 저장은 그대로 이어지고, 망가진 저장은 버린다.
assert.deepEqual(make(h.save()).save(),h.save());
const power=restorePower({set:[1,0,1,0,1]});
assert(power.book&&power.read&&power.lit.every(lit=>!lit));
assert(!h.release(power));assert(!h.board({...p,grounded:true}));
assert(h.board(p));assert(!h.flying&&!h.sent);assert(!h.release(power));
power.lit[0]=true;power.jars[1]=1;
const loaded=make(h.save()),deck=restorePower(JSON.parse(JSON.stringify(power)));
assert(loaded.powering&&!loaded.sent&&deck.lit[0]&&deck.jars[1]);
assert(!loaded.release(deck));assert(!loaded.release({lit:[]}));
assert(loaded.disembark());assert(loaded.flying&&loaded.ready(p));
assert(loaded.board(p));assert.equal(deck.lit.length,FIRES);
deck.lit.fill(true);assert(loaded.release(deck));assert(!loaded.release(deck));
assert(!loaded.on);assert.equal(make(loaded.save()).sent,true);
assert(resume({set:deck.set},true).lit.every(Boolean),'normal reboarding keeps the travel engine');
for(const bad of [null,3,{pages:'x'},{pages:[null,{at:'hill'},{at:'x',text:'왜?'},{at:'hill',text:7}],tied:true,sent:true}])assert.deepEqual(make(bad).save(),{pages:[],tied:false,sent:false});
const twice=make({pages:[{at:'hill',text:'a'},{at:'hill',text:'b'},{at:'wheel',text:'c'}],tied:true,sent:true});assert.equal(twice.pages.length,2);assert(!twice.tied&&!twice.sent);
// 8. 모든 자리에 겪은 일·물음·답이 있고, 물음만 물음표로 끝나며 한 장에 다 들어간다.
assert.deepEqual(Object.keys(pageNotes).sort(),spots.map(s=>s.id).sort());
for(const [id,{see,ask,tell}] of Object.entries(pageNotes)){
  assert(see&&ask.endsWith('?')&&!tell.includes('?'),id);assert(ask.length<=LENGTH&&tell.length<=LENGTH,id+' 길이');
}
console.log('PASS 종장: 겪은 자리에서만 세 장 · 바람 넷을 '+flown.t.toFixed(0)+'초에 갈아탐 · 떨어져도 다시 뜸 · 저장');
