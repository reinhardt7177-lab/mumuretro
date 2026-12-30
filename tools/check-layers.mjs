// 제5장의 눈언덕 — 진짜 빙하의 충돌 상자 위에서 실제 이동 함수로 오르고, 파고, 앉은 자리까지 간다.
import assert from 'node:assert/strict';
import {register} from 'node:module';
const vendor=new URL('../vendor/three/',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export const resolve=(s,c,next)=>s==='three'?{url:'${vendor}build/three.module.js',shortCircuit:true}:
  s.startsWith('three/addons/')?{url:'${vendor}examples/jsm/'+s.slice(13),shortCircuit:true}:next(s,c)`));
const T=await import('three');
const {buildGlacier}=await import('../src/v2/glacier.js');
const {explorer,advance,blocked}=await import('../src/v2/travel.js');
const {gale,SNOW}=await import('../src/v2/gale.js');
const {layers,eras,prints,area,seat,knot,H,W,BASE}=await import('../src/v2/layers.js');
const {gates}=await import('../src/core/Journey.js');

const scene=buildGlacier(new T.Group()).blocks,HZ=1/90;
const calm={x:-4.2,z:-18.9,w:2.1,d:1.9,h:3.8},keeper={x:-5,z:-2,w:.6,d:.6,h:3.5};
function field(saved={}){
  const blocks=[...scene,calm,keeper],wind=gale(blocks,[true,true,true]),hill=layers(blocks,saved);
  hill.show(true);
  return {blocks,wind,hill};
}
const walker=(x,z,y=SNOW)=>({...explorer(),x,z,y,kit:true});
const face=(p,x,z)=>{p.face=Math.atan2(x-p.x,z-p.z)};
function move({blocks,hill},p,to,{seconds=6,hop=false,read}={}){
  for(let t=0;t<seconds;t+=HZ){
    const d=Math.hypot(to[0]-p.x,to[1]-p.z);
    if(d<.12&&p.grounded)return true;
    advance(p,{x:d>.12?(to[0]-p.x)/d:0,z:d>.12?(to[1]-p.z)/d:0,run:false,jump:hop&&p.grounded,glide:false},blocks,HZ,SNOW,true);
    assert(!blocked(p.x,p.z,p.y,blocks,.33),'눈 속에 끼었다 '+[p.x,p.y,p.z]);
    const era=hill.read(p);if(era)read?.push(era);
  }
  return false;
}
// 바라보고 녹인다. 못 녹이면 false.
const melt=(f,p,x,z)=>{face(p,x,z);const b=f.hill.aim(p)?.melt;if(!b||Math.abs(b.x-x)>.01||Math.abs(b.z-z)>.01)return false;f.hill.cast(p);return true};
const col=(f,c,r)=>f.hill.columns.find(b=>b.c===c&&b.r===r);

// 1. 놓인 자리: 집·나무·우체통·서리갈기·흰솔·시간의 문과 겹치지 않고, 둘레를 걸어 돌 수 있다.
for(const b of [...scene,calm,keeper,...gates.filter(g=>g.ice).map(g=>({x:g.x,z:g.z,w:3.2,d:2.8}))])
  assert(Math.abs(b.x-area.x)>(b.w+area.w)/2+.8||Math.abs(b.z-area.z)>(b.d+area.d)/2+.8,'언덕이 겹친다 '+JSON.stringify(b));
{
  const f=field(),p=walker(8,-10.4);
  for(const to of [[8,-16],[-6.6,-16],[-6.6,-10.4],[8,-10.4]])assert(move(f,p,to,{seconds:9}),'언덕을 돌아갈 수 없다 '+to);
}
// 2. 동쪽 끝에서 오르면 오래된 층부터 차례로 읽힌다. 푸른 눈만 아직 없다.
{
  const f=field(),p=walker(6.25,-9.5),read=[];
  for(const to of [[6.25,-11.95],[6.25,-13],[4.75,-13],[4.75,-12.5],[3.25,-12.5],[1.75,-12.5],[1.75,-13.6]])assert(move(f,p,to,{hop:true,read}),'계단이 막혔다 '+to);
  assert.deepEqual(read,['yellow','violet','red','white']);
  assert(move(f,p,[1.8,-12.6]));assert.equal(f.hill.near(p),'string');
  // 틈을 건너 서쪽 꼭대기로. 높이는 같은데 붉은 눈이다. 끈과 나란해도 같은 때가 아니다.
  const y=p.y;assert(move(f,p,[-.4,-12.6]));assert.equal(p.y,y);
  assert.equal(eras[f.hill.top(col(f,4,1))],'white');assert.equal(eras[f.hill.top(col(f,3,1))],'red');
  assert(!f.hill.seen.has('blue'));assert(!f.hill.bare);
}
// 파기 전에는 아무것도 새지 않는다. 자리 바로 위에 서도 붉은 자국만 읽히고, 자리는 안 잡힌다.
for(const b of field().hill.columns.filter(b=>b.c<4)){
  const f=field(),p=walker(b.x,b.z,BASE+4*H),read=[];
  for(let i=0;i<6;i++){const era=f.hill.read(p);if(era)read.push(era)}
  assert(read.every(e=>e==='red'),'묻힌 자국이 읽힌다 '+read);assert.notEqual(f.hill.near(p),'seat','묻힌 자리가 잡힌다');
}
// 3. 위에서부터만 녹는다. 바닥에서는 네 층짜리 꼭대기에 손이 안 닿고, 푸른 눈은 끝내 안 녹는다.
{
  const f=field(),p=walker(-3.25,-11.3);
  assert(!melt(f,p,-3.25,-12.5),'바닥에서 꼭대기를 녹였다');
  for(const b of f.hill.columns){const q={...p,x:b.x,z:b.z+(b.r?1.2:-1.2),y:b.h};face(q,b.x,b.z);let n=0;while(f.hill.aim(q)?.melt===b&&n<9){f.hill.cast(q);n++;q.y=Math.max(SNOW,q.y-H)}
    assert.equal(b.n,b.low?0:1,'층이 덜 녹거나 푸른 눈이 녹았다')}
}
// 4. 끈이 놓인 자리에서 곧장 아래로 파면 노란 눈이 맨 아래다. 앉은 자리는 없다.
{
  // 위에서 두 층, 내려와 바닥에서 나머지 두 층.
  const f=field();let p=walker(1.75,-14,BASE+4*H),last;
  for(let i=0;i<4;i++){if(i===2)p=walker(1.75,-11.2);face(p,1.75,-12.5);last=f.hill.cast(p)}
  assert.equal(last,'bottom');assert.equal(col(f,4,1).n,0);assert(!f.hill.bare);assert(!f.hill.seen.has('blue'));
  assert.equal(f.hill.knotY,SNOW,'눈이 녹으면 끈도 따라 내려와야 한다');
  assert(move(f,p,[1.8,-11.2],{hop:true}));assert(move(f,p,[1.85,-12.2]));assert.equal(f.hill.near(p),'string','바닥에 떨어진 끈을 못 줍는다');
}
// 5. 막다른 길이 없다. 어떻게 파 놓았든 눈벽 하나를 딛고 앉은 자리까지 갈 수 있다.
let digs=0;
for(let front=1;front<=4;front++)for(let back=1;back<=4;back++)for(const rest of [0,1,4]){
  const f=field();
  for(const b of f.hill.columns)b.n=Math.min(b.full,b.low?rest:Math.max(1,rest));
  col(f,1,1).n=front;col(f,1,0).n=back;f.hill.show(false);f.hill.show(true);
  const p=walker(-3.25,-9);face(p,-3.25,-20);
  assert.equal(f.wind.cast(p),'freeze','언덕 앞에 눈벽이 안 선다');
  const wall=f.wind.walls[0];
  assert(move(f,p,[wall.x,wall.z],{hop:true}),'눈벽에 못 오른다');assert(p.y>SNOW+1);
  while(col(f,1,1).n>1){assert(melt(f,p,-3.25,-12.5),'눈벽 위에서 앞 기둥에 손이 안 닿는다');digs++}
  assert(move(f,p,[-3.25,-12.6],{hop:true}),'앞 기둥에 못 오른다');
  while(col(f,1,0).n>1){assert(melt(f,p,-3.25,-14),'앉은 자리 위의 눈에 손이 안 닿는다 '+[front,back]);digs++}
  const read=[];assert(move(f,p,[-3.25,-13.1],{read,seconds:2}));assert.equal(f.hill.near(p),'seat');assert(read.includes('blue'));
}
// 어느 기둥에서도, 어떻게 파여 있어도 바깥으로 걸어 나올 수 있다.
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
for(let i=0;i<40;i++){
  const f=field();for(const b of f.hill.columns)b.n=Math.floor(rnd()*(b.full+1))||(b.low?0:1);f.hill.show(false);f.hill.show(true);
  for(const b of f.hill.columns){const p=walker(b.x,b.z,BASE+b.n*H);assert(move(f,p,[b.x,b.r?-10.6:-16],{seconds:4}),'언덕에 갇혔다 '+[b.x,b.z]);assert.equal(p.y,SNOW)}
}
// 6. 끈 없이는 자리에 닿아도 끝나지 않고, 돌려놓으면 자리 앞이 트인 채로 저장된다.
{
  const f=field();assert.equal(f.hill.done,false);assert.equal(f.hill.string,0);
  f.hill.take();const held=field(f.hill.save());assert.equal(held.hill.string,1);assert.equal(held.hill.near(walker(knot.x,knot.z,BASE+4*H)),undefined,'끈이 두 개가 된다');
  f.hill.give();const g=field(f.hill.save());assert(g.hill.done&&g.hill.bare&&g.hill.seen.has('blue'));
  const p=walker(-3.25,-9.6);assert(move(g,p,[-3.25,-13],{hop:true}),'끝낸 뒤 자리로 가는 길이 막혔다');assert.equal(g.hill.near(p),'seat');
  assert(move(g,p,[seat.x,seat.z],{hop:true}));assert.equal(p.y,g.hill.stone.h,'돌 위에 서지 못한다');
}
// 7. 아직 솟지 않았거나 지난날을 떠올리는 동안에는 벌판이 비어 있다. 부서진 저장도 조용히 읽는다.
{
  const blocks=[],none=layers(blocks,undefined);none.show(true);assert.equal(blocks.length,0);assert.equal(none.save(),undefined);assert.equal(none.aim(walker(-3.25,-11.3)),undefined);
  none.open();none.show(true);assert(blocks.length>=16);none.show(false);assert.equal(blocks.length,0);
  for(const bad of [{},{seen:'x',string:9},{seen:['nope',3],string:'2'}]){const h=layers([],bad);assert.equal(h.string,0);assert.equal(h.seen.size,0)}
}
// 8. 파낸 눈을 저장한다. 녹인 자국은 밤의 해시계 앞에서만 다시 보인다.
{
  const f=field(),p=walker(-3.25,-11.18,BASE+H);
  for(let n=0;n<2;n++)assert(melt(f,p,-3.25,-12.5));
  const saved=f.hill.save();
  const after=field(JSON.parse(JSON.stringify(saved)));
  assert.equal(col(after,1,1).n,2,'다시 들어오자 녹인 두 층이 돌아왔다');
  assert.equal(col(after,1,1).h,BASE+2*H);
  const corrupt={...saved,levels:saved.levels.map((_,i)=>[null,100,-1,0,1.5,'1'][i%6])};
  const checked=field(corrupt).hill;
  for(const b of checked.columns)assert(Number.isInteger(b.n)&&b.n<=b.full&&b.n>=(b.low?0:1));
  const old=field({string:1,seen:['white']});
  assert(old.hill.columns.every(b=>b.n===b.full),'예전 저장은 온전한 언덕에서 시작');
  const {moonprints}=await import('../src/v2/layers.js');
  const q=moonprints[1],step=walker(q.x,q.z,BASE+H);
  assert(!after.hill.traces(true).length,'끈을 돌려놓기 전에는 달빛 자국이 없다');
  after.hill.take();after.hill.give();
  assert.equal(after.hill.read(step,false),undefined);
  const cold=after.hill.save().levels;
  assert.equal(after.hill.traces(true).length,3);
  for(const q of moonprints){
    const a=walker(q.x,q.z,BASE+H);
    assert.equal(after.hill.read(a,true),q.era);
    assert.equal(after.hill.read(a,true),undefined);
  }
  assert.equal(after.hill.traces(true).length,0);
  const done=field(after.hill.save()).hill;
  assert.deepEqual(done.save().levels,cold,'달빛은 발자국만 돌려준다');
  assert.equal(done.seen.size,5);
}
// 모든 눈 자국을 읽으면 돌 왼쪽 끝에 여섯째 종이가 보인다.
// 발을 찍지 않고 덮은 여행자와 예전 여행에서는 내 자국이 없어야 한다.
{
  const {waxLeaf,eras}=await import('../src/v2/layers.js');
  assert.ok(waxLeaf,'눈을 다 읽으면 여섯째 장을 찾는 자리');
  const p=walker(waxLeaf.x,waxLeaf.z,BASE+H);
  for(let mask=0;mask<32;mask++)for(const string of [0,1,2]){
    const h=field({string,seen:eras.filter((e,i)=>mask>>i&1),imprint:true}).hill;
    const ready=string===2&&(mask&14)===14; // 끈을 올려놓은 기록에는 흰 눈과 푸른 눈이 포함된다.
    assert.equal(h.paperReady,ready);
    assert.equal(h.imprint,ready);
    assert.equal(h.near(p)==='paper',ready);
    assert.equal(h.press(),false);
    assert.equal(h.save().imprint,ready);
  }
  for(const imprint of [null,undefined,false,1,'true']){
    const h=field({string:2,seen:eras,imprint}).hill;
    assert(h.paperReady);assert(!h.imprint);
    assert.equal(h.near({...p,grounded:false}),undefined);
    assert.equal(h.near({...p,y:p.y+2}),undefined);
    assert.equal(h.near({...p,x:seat.x,z:seat.z}),'seat');
    assert.equal(h.near({...p,y:BASE,z:p.z+1.18}),'paper');
    h.show(false);assert.equal(h.press(),false);assert.equal(h.near(p),undefined);
    h.show(true);
    assert.equal(h.press(),true);assert.equal(h.press(),false);
    assert.equal(field(h.save()).hill.imprint,true);
  }
}
// 9. 자국: 모두 눈 위에 있고, 앞사람의 발자국은 노란 층에서 멈춰 앉은 자리를 바라본다. 흰 눈에는 장화가 없다.
{
  const f=field(),boots=e=>prints.filter(q=>q.era===e&&q.kind==='boot');
  const crack=prints.filter(q=>!f.hill.columns.some(b=>Math.abs(q.x-b.x)<=W/2&&Math.abs(q.z-b.z)<=W/2&&b.low<=q.era));
  assert(crack.length<=8,'허공에 찍힌 자국 '+crack.length);
  assert.equal(boots(0).length+boots(4).length,0);assert(boots(1).length>12&&boots(2).length>12&&boots(3).length>8);
  const [a,b]=boots(1).slice(-2);assert(Math.hypot((a.x+b.x)/2-seat.x,a.z-seat.z)<1.2&&Math.cos(a.a)<-.99);
  assert(prints.filter(q=>q.kind==='seat').map(q=>eras[q.era]).sort().join()==='blue,white','앉은 자국은 처음과 마지막에만 있다');
}
console.log('PASS 눈언덕: 위에서부터만 녹음 · 높이가 같아도 다른 때 · 어떻게 파도 막히지 않음('+digs+'번 파기) · 자국 '+prints.length);
