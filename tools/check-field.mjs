// 별들판 — 순간이동으로 확인하지 않는다. 나루에서 걸어 나가 모든 자리에 닿고, 고르고, 끓여 본다.
import assert from 'node:assert/strict';
import {explorer,advance} from '../src/v2/travel.js';
import {fieldwork,inherit,land,area,trail,feathers,PORT,FIRE,TREE,BELL} from '../src/v2/field.js';
import {RECIPES} from '../src/data/recipes.js';

const start=()=>({...explorer(),x:PORT.x,z:PORT.z,y:land(PORT.x,PORT.z),kit:true});
function walk(p,f,x,z,near=.12,seconds=40){
  let wet=false,bump=0,side=1;
  for(let t=0;t<seconds;t+=1/60){
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    if(d<near)return {ok:true,wet};
    // 물건에 막히면 사람처럼 옆으로 돌아간다.
    const a=Math.atan2(dx,dz)+(bump>0?1.5*side:0),px=p.x,pz=p.z;
    advance(p,{x:Math.sin(a),z:Math.cos(a),run:d>1.5,jump:false,glide:false},f.blocks,1/60,undefined,false,false,area);
    if(Math.hypot(p.x-px,p.z-pz)<.02){if(bump>0)side=-side;bump=34}else bump--;
    wet||=p.swim;
  }
  return {ok:false,wet,x:p.x,z:p.z};
}
const pick=(f,site,ok)=>site.cands.find(c=>c.ok===ok);
const go=(p,f,x,z,near)=>{const r=walk(p,f,x,z,near);assert(r.ok,`못 닿았다 ${x.toFixed(1)},${z.toFixed(1)} · 멈춘 곳 ${r.x?.toFixed(1)},${r.z?.toFixed(1)}`);return r};

// 1. 땅: 봉우리가 가장 높고, 걷는 땅 가운데 이끼 골이 가장 낮고, 별똥돌이 나루에서 가장 멀다.
{
  const f=fieldwork({},{seed:1}),at=k=>f.sites.find(s=>s.kind===k);
  let top=-9,far=0;
  for(let x=-76;x<=76;x+=1)for(let z=-76;z<=76;z+=1){const y=land(x,z);assert(Number.isFinite(y));top=Math.max(top,y);if(y>1.2)far=Math.max(far,Math.hypot(x-PORT.x,z-PORT.z))}
  const height=k=>land(at(k).x,at(k).z);
  assert(height('icebloom')>top-.8,`얼음꽃 ${height('icebloom')} 최고 ${top}`);
  for(const s of f.sites)if(s.kind!=='nightmoss')assert(land(s.x,s.z)>height('nightmoss')+.5);
  const reach=s=>Math.hypot(s.x-PORT.x,s.z-PORT.z);
  assert(f.sites.every(s=>reach(s)<=reach(at('starstone'))),'가장 먼 데가 별똥돌이 아니다');
  for(const s of f.sites)assert(land(s.x,s.z)>.2,'물에 잠긴 자리 '+s.kind);
  for(const s of f.sites)if(!['icebloom','nightmoss','starstone','meat'].includes(s.kind))
    for(const c of s.cands)assert(Math.abs(land(s.x+c.x,s.z+c.z)-s.y)<.05,'후보가 비탈에 섰다 '+s.kind);
  console.log('PASS 땅 · 최고',top.toFixed(1),'· 골',height('nightmoss').toFixed(1),'· 끝까지',reach(at('starstone')).toFixed(0)+'u');
}
// 2. 걸어서 모든 후보에 닿는다. 틀린 것은 아무것도 빼앗지 않고, 맞는 것은 자리마다 하나다.
{
  let seen=0,wetLegs=0;
  for(const seed of [1,22,333]){
    const f=fieldwork({},{seed}),p=start();
    for(const site of f.sites.filter(s=>s.cands)){
      if(go(p,f,site.x+3.2,site.z+1,.6).wet)wetLegs++;
      assert.equal(site.cands.filter(c=>c.ok).length,1);
      for(const c of [...site.cands].sort((a,b)=>a.ok-b.ok)){
        const near=1.05,r=walk(p,f,site.x+c.x,site.z+c.z,near,9);
        assert(r.ok,`후보에 못 닿았다 ${site.kind} ${c.look}`);
        const thing=f.near(p);assert(thing?.id==='pick',`손이 안 닿는다 ${site.kind} ${c.look}`);
        const before=JSON.stringify(f.bag),r2=f.use({...thing,pick:c});seen++;
        if(c.ok)assert.equal(r2.event,'got');else{assert.equal(r2.event,'nope');assert.equal(JSON.stringify(f.bag),before)}
      }
      assert.equal(f.near(p),undefined,'가져간 자리에서 또 고를 수 있다');
    }
  }
  assert.equal(wetLegs,0,'마른 길인데 물에 빠졌다');
  console.log('PASS 후보',seen,'개를 걸어서 만져 봄');
}
// 3. 덫: 맞는 미끼에만 잡히고, 틀리면 빈 상자다. 네 접시 모두 손이 닿는다.
for(const right of [true,false]){
  const f=fieldwork({bag:{fruit:9,mushroom:9,herb:9,salt:9}},{seed:5}),p=start();
  for(const site of f.sites.filter(s=>s.trap)){
    for(const d of site.dishes){go(p,f,d.x,d.z,.5);assert.equal(f.near(p)?.dish,d)}
    const dish=site.dishes.find(d=>(d.key===site.beast.eats)===right);
    go(p,f,dish.x,dish.z,.5);assert.equal(f.use(f.near(p)).event,'set');
    let snap=false;for(let t=0;t<31;t+=.1)snap||=f.step(p,.1)?.event==='snap';
    assert(snap);go(p,f,site.trap.x,site.trap.z,1.6);
    assert.equal(f.use(f.near(p)).event,right?'got':'nope');
    assert.equal(f.bag['meat_'+site.beast.id],right?1:0);
  }
}
console.log('PASS 덫 넷 · 맞는 미끼와 틀린 미끼');
// 4. 부엌: 세 접시와 솥에 걸어서 닿고, 틀리면 안 뺏고, 맞으면 하나씩만 쓴다.
{
  const all={};for(const r of RECIPES)for(const k of r.needs)all[k]=(all[k]||0)+1;
  const f=fieldwork({bag:all},{seed:9}),p=start();
  go(p,f,FIRE.x,FIRE.z+6,.5);
  const fill=needs=>needs.forEach((key,i)=>{
    go(p,f,f.plates[i].x,f.plates[i].z+.3,.4);
    for(let n=0;f.plates[i].key!==key;n++){assert(n<14,'재료를 못 골랐다 '+key);f.use(f.near(p))}
  });
  const cook=()=>{go(p,f,FIRE.x+1.2,FIRE.z-.6,.5);const t=f.near(p);assert.equal(t?.id,'pot');return f.use(t)};
  fill(['fruit','mushroom','salt']);const before=JSON.stringify(f.bag);
  assert.equal(cook().event,'nope');assert.equal(JSON.stringify(f.bag),before);
  for(const r of RECIPES){go(p,f,FIRE.x,FIRE.z+4,.5);fill([...r.needs].reverse());assert.equal(cook().dish?.id,r.id)}
  assert(Object.values(f.bag).every(n=>n===0));
  console.log('PASS 요리',f.made.size,'가지');
}
// 5. 제비깃: 땅에서는 안 닿고, 봉우리에서 활공하면 셋 다 한 번에 모인다. 종은 셋을 모아야 노래한다.
{
  const f=fieldwork({},{seed:3}),p=start();
  for(const q of feathers){Object.assign(p,{x:q.x,z:q.z,y:land(q.x,q.z)});assert.equal(f.step(p,.1),null,'걸어서 깃털을 주웠다');assert(q.y-land(q.x,q.z)>3.4)}
  const peak=f.sites.find(s=>s.kind==='icebloom');
  Object.assign(p,{x:peak.x+1.5,z:peak.z+1.5,y:land(peak.x+1.5,peak.z+1.5),vx:0,vz:0,grounded:true});
  let t=0;
  for(const q of [...feathers,BELL])for(let n=0;n<60*14;n++){
    const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<(q===BELL?1.6:1.2))break;
    advance(p,{x:dx/d,z:dz/d,run:true,jump:p.grounded&&t<.5,glide:true},f.blocks,1/60,undefined,false,false,area);f.step(p,1/60);t+=1/60;
  }
  assert.equal(f.feathers,7,'활공 한 번에 못 모았다 '+f.feathers+' y '+p.y.toFixed(1));
  go(p,f,BELL.x+1,BELL.z+.6,.4);for(let n=0;n<120;n++)advance(p,{x:0,z:0,run:false,jump:false,glide:false},f.blocks,1/60,undefined,false,false,area);
  assert.equal(f.near(p)?.id,'bell');assert.equal(f.use(f.near(p)).first,true);
  assert.equal(fieldwork({},{seed:1}).use({id:'bell'}).event,'bell');
  console.log('PASS 활공 한 번에 깃털 셋,',t.toFixed(0)+'초');
}
// 종을 직접 울린 뒤에만 제비가 남긴 지도를 읽고, 세이브로 이어 간다.
{
  const near={x:TREE.x+.19,z:TREE.z+2.96,grounded:true};
  const f=fieldwork({feathers:7,news:true},{seed:3});
  assert.equal(f.news,false);
  assert.equal(f.near(near),undefined);
  assert.equal(f.use({id:'nest'}).event,'nope');
  assert.equal(f.use({id:'bell'}).first,true);
  assert.equal(f.near({...near,grounded:false}),undefined);
  assert.equal(f.near({...near,z:TREE.z-2.9}),undefined);
  const note=f.near(near);
  assert.equal(note.id,'nest');
  const a=f.use(note);
  assert.equal(a.first,true);assert.match(a.text,/지도/);
  assert.equal(f.use(note).first,false);
  assert.equal(f.news,true);
  assert.equal(fieldwork(f.save()).news,true);
  assert.equal(fieldwork({news:true,feathers:2,song:true}).news,false);
  assert.equal(fieldwork({news:'true',feathers:7,song:true}).news,false);
  for(const k of [0,1,3,5]){
    const before=fieldwork({feathers:k});
    assert.equal(before.use({id:'bell'}).event,'bell');
    assert.equal(before.near(near),undefined);
  }
  console.log('PASS 별나무 둥지는 노래 뒤에만 열리고 편지는 읽은 뒤에만 남는다');
}
// 6. 저장: 그대로 돌아오고, 망가진 값과 1.0 기록도 받아들인다. 전설은 읽기 전에는 만질 수 없다.
{
  const f=fieldwork({bag:{fruit:2,salt:1},found:['fruit'],made:['soup_forest'],plates:['fruit',null,'salt'],feathers:5},{seed:4});
  assert.deepEqual(fieldwork(JSON.parse(JSON.stringify(f.save())),{seed:8}).save(),f.save());
  for(const bad of [null,5,'x',[],{bag:7,found:{},made:3,plates:'a',feathers:99,song:1},{bag:{fruit:-3},plates:['fruit','fruit','fruit']}]){
    const s=fieldwork(bad,{seed:1}).save();assert(Object.values(s.bag).every(n=>n>=0));assert.equal(s.song,false);assert(s.plates.every(k=>k===null));
  }
  const old=fieldwork(inherit({forage:{bag:{herb:3},found:{herb:true}},kitchen:{made:['roast_deer']},expedition:{trail:{windNotes:7,windSong:true}}}),{seed:1}).save();
  assert.equal(old.bag.herb,3);assert.deepEqual(old.found,['herb']);assert.equal(old.song,true);assert.deepEqual(old.made,['roast_deer']);
  const shut=fieldwork({},{seed:1,legends:()=>false}),q=start(),s=shut.sites.find(k=>k.kind==='icebloom');
  Object.assign(q,{x:s.x,z:s.z,y:s.y});assert.equal(shut.near(q),undefined);
  console.log('PASS 저장과 1.0 기록 이어받기');
}
assert(trail(PORT.x,PORT.z)<2&&trail(TREE.x,TREE.z)<8);
