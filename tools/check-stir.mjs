// 깨어난 다섯 자리 — 순간이동으로 확인하지 않는다. 실제 이동 함수로 걷고 뛰고 날아서 풀리는지,
// 그리고 배운 것을 건너뛰면 안 풀리는지를 함께 잰다.
import assert from 'node:assert/strict';
import {ground} from '../src/v2/ground.js';
import {explorer,advance,blocked} from '../src/v2/travel.js';
import {frost} from '../src/v2/frost.js';
import {stir,order,sites,lever,marks,dial,lode,bell,iron,shiny,vents,stack,forge,cells,gate,steps,shade,TOP} from '../src/v2/stir.js';
import {gates} from '../src/core/Journey.js';

const DT=1/90;
function world(ids=order,saved){
  const blocks=[],log=[],cleared=[...ids],s=stir(blocks,()=>cleared,saved,(e,id)=>log.push(id?e+':'+id:e)),lake=frost(blocks,[],s.vents);
  s.wake();
  const w={blocks,log,s,lake,cleared,p:null,
    put(x,z,y=ground(x,z)){w.p={...explorer(),kit:true,x,z,y};for(const b of blocks)if(Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2)w.p.y=Math.max(w.p.y,y>=b.h-.7?b.h:w.p.y);return w},
    tick({x=0,z=0,run=true,jump=false,glide=false}={}){
      const p=w.p;s.step(p,DT,lake.floes,lake.melt);
      advance(p,{x,z,run,jump,glide:glide||p.lift>0},blocks,DT,s.floor(p));
    },
    rest(t){for(let i=0;i<t/DT;i++)w.tick();return w},
    // hop: 땅을 밟을 때마다 뛴다. glide: 떨어지기 시작하면 활공막을 편다.
    go(x,z,{hop=false,glide=false,run=true,max=9,near=.15,until}={}){
      for(let t=0;t<max;t+=DT){
        const p=w.p,d=Math.hypot(x-p.x,z-p.z);
        if(until?.(p)||!until&&d<near&&p.grounded)return true;
        const go=d>.1;
        w.tick({x:go?(x-p.x)/d:0,z:go?(z-p.z)/d:0,run,jump:hop&&p.grounded,glide});
      }
      return false;
    },
    face(x,z){w.p.face=Math.atan2(x-w.p.x,z-w.p.z);return w},
    use(){const n=s.near(w.p);assert(n,'손이 닿는 것이 없다 '+[w.p.x,w.p.y,w.p.z].map(v=>v.toFixed(2)));s.use(w.p,n.at);return n.at},
    heard:e=>log.includes(e)};
  return w;
}
const say=(w)=>[w.p.x,w.p.y,w.p.z].map(v=>v.toFixed(2)).join(' ');

// 0. 사당을 풀기 전에는 아무것도 없다. 푼 사당의 자리만 깨어난다.
{
  const w=world([]);assert.equal(w.blocks.length,3,'깨어나기 전인데 돌이 놓였다');
  for(const id of order){const {x,z}=sites[id];w.put(x,z,20).rest(3);assert(!w.s.near(w.p),id)}
  assert.equal(w.log.length,0,'깨어나기 전인데 무슨 일이 났다 '+w.log);
  w.cleared.push('sift');assert.deepEqual(w.s.wake(),['sift']);assert.deepEqual(w.s.wake(),[],'두 번 깨어났다');
  assert.deepEqual(order,gates.slice(0,5).map(g=>g.id),'사당 순서와 어긋났다');
}
// 1. 지렛대. 처음 자리와 먼 자리에서는 어디에 서도 안 들리고, 가까운 자리에서도 끝까지 나가야 들린다.
{
  const north=lever.z-lever.half+.3,pz=w=>w.s.pivotZ();
  const mount=w=>{ // 낮은 쪽(바위 쪽) 옆에서 올라타 북쪽 끝까지 걷는다
    w.put(lever.x-1.6,lever.z+3,lever.y).rest(.2);
    assert(w.go(lever.x,lever.z+3,{max:3}),'돌에 못 올라탔다 '+say(w));
  };
  for(const slot of [1,2]){
    const w=world(['balance']);w.s.state.lever.slot=slot;mount(w);
    w.go(lever.x,north,{run:false,max:4});w.rest(2.5);
    assert(!w.heard('pry'),'받침 '+slot+'에서 바위가 들렸다');assert(w.heard('heavy')||slot===2,'안 들린다는 말이 없다');
  }
  const w=world(['balance']);
  w.put(lever.x+1.2,pz(w)-1.1,lever.y).rest(.2);assert.equal(w.use(),'pivot');
  assert.equal(w.s.state.lever.slot,0,'북쪽에서 밀었는데 바위 쪽으로 안 갔다');
  mount(w);w.go(lever.x,lever.z+1.4,{run:false,max:4});w.rest(2);
  assert(!w.heard('pry'),'받침 바로 옆에 섰는데 들렸다');
  const high=w.p.y;w.go(lever.x,north,{run:false,max:5});w.rest(2);
  assert(w.heard('pry'),'끝까지 나갔는데 안 들렸다 '+say(w));assert(high>lever.y+.5&&w.p.y<lever.y+.4,'돌이 기울지 않았다 '+high+' '+w.p.y);
  w.go(lever.x-1.6,lever.z,{max:3});w.go(lever.x-1.3,lever.z+4.4,{max:4});
  assert.equal(w.use(),'balance');assert(w.heard('page:balance'));
}
// 2. 그림자. 새긴 돌 위에 서면 그림자는 빗나간다. 해 쪽으로 물러서야 맞는다.
{
  const w=world(['shadow']),[a,b,c]=marks,L=w.s.state.marks;
  w.put(a.x+shade.x*.9,a.z+shade.z*.9).rest(1.5);assert(!L[0].lit,'새긴 모습을 밟고 섰는데 맞았다');
  w.go(a.x,a.z,{run:false});w.rest(1);assert(L[0].lit,'해 쪽에 섰는데 안 맞았다 '+say(w));
  // 바위 둘레를 걷고 뛰어서는 안 맞는다.
  const r=b.stone;
  for(const [x,z] of [[r.x+1.3,r.z+1.3],[r.x+1.3,r.z-1.3],[r.x-1.3,r.z-1.3],[r.x-1.3,r.z+1.3]]){w.put(x,z);for(let i=0;i<3;i++)w.go(b.x,b.z,{hop:true,max:1.2,until:p=>p.y>r.h-.1});}
  assert(!L[1].lit,'바위에 안 올랐는데 맞았다');
  w.put(r.x-1.6,r.z+1.2);assert(w.go(r.x,r.z,{hop:true,until:p=>p.grounded&&Math.abs(p.y-r.h)<.02}),'바위에 못 올랐다 '+say(w));
  w.go(r.x,r.z,{run:false});w.rest(1);assert(L[1].lit,'바위 위에 섰는데 안 맞았다 '+say(w));
  // 돌뗏목 위에서 뛰거나 바로 위로 날면 안 맞고, 해 쪽으로 비켜 날아야 맞는다.
  w.put(c.x,c.z,.3);for(let i=0;i<4;i++)w.go(c.x+(i%2?1:-1),c.z,{hop:true,glide:true,max:1});assert(!L[2].lit,'돌뗏목 위에서 뛰었는데 맞았다');
  const fly=(x,z,tx,tz)=>{w.put(x,z,ground(x,z)).rest(.1);w.go(tx,tz,{hop:true,glide:true,max:5,until:p=>p.swim||L[2].lit});return L[2].lit};
  assert(!fly(6.5,47,7,29),'돌뗏목 바로 위로 날았는데 맞았다');
  assert(fly(1,49,.6,30),'해 쪽으로 비켜 날았는데 안 맞았다 '+say(w));
  assert(w.heard('dial'));w.put(dial.x-1.2,dial.z);assert.equal(w.use(),'shadow');
}
// 3. 자석돌. 들지 않으면 안 붙고, 반짝이는 것은 절대 안 붙는다. 수염은 언제나 가장 가까운 쇠로 눕는다.
{
  const w=world(['sift']),m=w.s.state.lode;
  for(const q of iron){w.put(q.x,q.z).rest(.1)}assert(!m.got.some(Boolean),'빈손인데 쇠가 붙었다');
  w.put(lode.x-1.1,lode.z).rest(.1);assert.equal(w.use(),'lode');assert(m.held);
  for(const q of shiny){w.go(q.x,q.z);w.rest(.1)}
  assert(w.heard('copper'));
  w.go(bell.x-1.2,bell.z);assert.notEqual(w.s.near(w.p)?.at,'bell','조각이 모자란데 종을 달 수 있다');
  for(let i=0;i<4&&!m.got.every(Boolean);i++){ // 수염만 보고 걷는다
    for(let t=0;t<14;t+=.1){const q=w.s.pull(w.p);if(!q)break;const n=m.got.filter(Boolean).length;w.go(w.p.x+q.x/Math.hypot(q.x,q.z),w.p.z+q.z/Math.hypot(q.x,q.z),{max:.1,near:0});if(m.got.filter(Boolean).length>n)break}
  }
  assert(m.got.every(Boolean),'수염을 따라갔는데 못 찾았다 '+m.got);
  w.go(bell.x-1,bell.z);assert.equal(w.use(),'bell');assert(!m.held);
  w.go(bell.x+1,bell.z-2.4);w.go(sites.sift.box.x+1,sites.sift.box.z);assert.equal(w.use(),'sift');
  const v=world(['sift']);v.put(lode.x-1.1,lode.z).rest(.1);v.use();v.go(lode.x-40,lode.z+30,{max:12});assert(!v.s.state.lode.held,'멀리 가도 들고 있다');
}
// 4. 얼음 뚜껑. 얼린 구멍 위에 서면 솟고, 그 옆 얼음에서는 안 솟는다. 고개에서 그냥 날아서는 바위기둥에 못 닿는다.
{
  const w=world(['water']),v=vents[0];
  w.put(v.x,v.z-6,-.48);w.p.swim=true;w.go(v.x,v.z-2.4,{max:3});w.face(v.x,v.z);
  assert.equal(w.lake.cast(w.p),'freeze');assert(Math.abs(w.lake.floes[0].x-v.x)<.01,'얼음이 구멍을 안 덮었다');
  assert(w.go(v.x,v.z,{max:1.6}),'얼음에 못 올랐다 '+say(w));let top=0;
  for(let i=0;i<4.4/DT;i++){w.tick();top=Math.max(top,w.p.y)}
  assert(w.heard('burst'));assert(top>stack.h+2&&top<TOP+1.5,'솟은 높이 '+top);
  assert(w.go(stack.x,stack.z,{glide:true,max:5,until:p=>p.grounded&&p.y>stack.h-.1}),'바위기둥에 못 내렸다 '+say(w));
  assert.equal(w.use(),'water');
  const u=world(['water']);u.put(-12,20,-.48);u.p.swim=true;u.face(-12,14);u.lake.cast(u.p);u.go(u.lake.floes[0].x,u.lake.floes[0].z,{max:2});u.rest(5);
  assert(!u.heard('burst')&&u.p.y<.3,'구멍도 아닌데 솟았다');
  let best=0;
  for(let x=-2;x<=14;x+=2)for(let z=44;z<=52;z+=2){u.put(x,z);u.go(stack.x,stack.z,{hop:true,glide:true,max:6,until:p=>p.swim||p.grounded&&p.z<30||Math.hypot(p.x-stack.x,p.z-stack.z)<1.6});if(!u.p.swim)best=Math.max(best,u.p.y)}
  assert(best<stack.h-.4,'고개에서 바로 닿는다 '+best);
}
// 5. 용암. 끊지 않고 식히면 도로 녹고, 끊기만 하고 안 식히면 못 들어간다. 데어도 하트는 줄지 않고 밀려날 뿐이다.
{
  const w=world(['fire']),mid=60,climb=()=>{
    w.put(28,54.6).rest(.1);
    for(const b of steps)assert(w.go(b.x,b.z,{hop:true,max:3,until:p=>p.grounded&&Math.abs(p.y-b.h)<.02}),'디딤 바위에 못 올랐다 '+say(w));
    assert(w.go(33.4,57.9,{hop:true,max:3,until:p=>p.grounded&&Math.abs(p.y-forge.h)<.02}),'꼭대기에 못 올랐다 '+say(w));
    w.go(gate.x,gate.z-.4,{max:2});
  };
  const cool=()=>{for(const c of cells){w.go(c.x-.5,mid,{run:false,max:2.4,near:.25});w.face(c.x+3,mid);w.s.cast(w.p)}};
  w.put(26.9,mid).rest(.1);cool();assert(cells.some(c=>c.cool),'식히지 못했다');w.rest(3);
  assert(cells.every(c=>!c.cool)&&w.heard('remelt'),'흐르는데 굳은 채로 남았다');
  w.go(32,mid,{hop:true,max:4});assert(w.p.x<forge.mouth,'장막을 뚫었다 '+say(w));
  climb();assert.equal(w.use(),'gate');assert(w.heard('shut'));
  // 위에서 굴 위로 걸어도 빠지지 않는다.
  w.go(31.5,mid,{max:3});assert(w.p.y>forge.h-.05,'굴 지붕으로 빠졌다 '+say(w));
  w.put(26.9,mid).rest(.1);w.log.length=0;let got=false;
  w.go(32,mid,{hop:true,max:5,until:p=>(got||=w.s.near(p)?.at==='fire')});w.rest(1);
  assert(w.heard('hot')&&w.p.x<29&&!got,'안 식히고 건넜다 '+say(w));
  w.put(26.9,mid).rest(.1);cool();w.rest(4);assert(cells.every(c=>c.cool===Infinity),'끊었는데 도로 녹았다');
  assert(w.go(31.4,mid,{max:3}),'굳은 길로 못 들어갔다 '+say(w));assert.equal(w.use(),'fire');
}
// 6. 저장. 찾은 종이만 남고, 모르는 값은 버린다. 이미 찾은 자리는 풀린 모습 그대로 다시 열린다.
{
  const w=world(order,['balance','fire','거짓',3]);assert.deepEqual([...w.s.found],['balance','fire']);
  assert(w.s.opened('balance')&&w.s.opened('fire')&&!w.s.opened('sift'));
  for(const id of ['balance','fire']){const b=sites[id].box;w.put(b.x-(id==='fire'?1:0),b.z-(id==='fire'?0:1.2),b.y).rest(.3);assert.notEqual(w.s.near(w.p)?.at,id,'빈 상자가 또 열린다')}
  assert(!w.s.whole);assert(world(order,order).s.whole);
}
console.log('PASS stir: 지렛대·그림자·자석돌·얼음 뚜껑·용암이 배운 대로만 풀리고, 건너뛰면 안 풀린다');
