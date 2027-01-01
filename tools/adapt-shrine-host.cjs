// 사당 풀이를 2.0 첫 화면에서 돌린다. 입장 전과 퇴장 뒤만 새로 쓰고, 푸는 순서는 기존 여정을 그대로 쓴다.
// 화면 고리를 멈추고 temple.step에 걷기·E·점프를 넣는다. 완료 표시를 대신 켜지 않는다.
const assert=require('node:assert/strict');
const parts={
 balance:['const choice=await','const audience=await'],
 shadow:['const shade=await','const returned=await'],
 sift:['const sieve=await','const returned=await'],
 water:['await p.evaluate(()=>{waterTest.walk(0,game.room.gates[0].gate.braceletPos',"check('deity event awards once"],
 fire:['await p.evaluate(()=>{ft.walk(0,15)','const measurements=await'],
 strata:['await p.evaluate(()=>{st.walk(0,3)','await p.evaluate(()=>{st.walk(0,game.room.prize.pos.z+.7)'],
};
const take={
 balance:'S.walk(6,-52);S.walk(0,-52);S.walk(0,-55.5);S.tick(60,{y:1})',
 shadow:'S.act()',sift:'S.walk(6,-47.9);S.walk(6,-43);S.walk(0,-43);S.act()',
 water:'',fire:'S.act();S.tick(200)',strata:'S.walk(0,game.room.prize.pos.z+.7);S.act()',
};
const setup=async id=>{
 // 안에서 창을 닫았으면 켜자마자 그 사당이 다시 열린다.
 if(preview.book.inside)for(let i=0;i<300&&!preview.temple;i++)await new Promise(r=>setTimeout(r,100));else await preview.visit(id);
 const t=preview.temple;if(!t)throw Error('사당이 열리지 않았다');
 // During a deterministic solve only the adapter advances the room clock.
 // The relay also needs the real display loop for the very next cut.
 const frame=window.requestAnimationFrame,waiting=new Set();
 window.requestAnimationFrame=fn=>waiting.add(fn).size;
 window.resumeDisplay=()=>{
   window.requestAnimationFrame=frame;
   for(const fn of waiting)window.requestAnimationFrame(fn);
   waiting.clear();delete window.resumeDisplay;
 };
 await new Promise(r=>setTimeout(r,60));
 let room=t.room,falls=0;const reach={water:.16,strata:.16,fire:.17}[id]??.085,rest={balance:12,fire:12}[id]??2;
 window.T=await import('three');
 window.game={get mode(){return preview.temple?'room':'planet'},get room(){return room=t.room??room},roomActor:t.actor,input:t.look,save:t.save,get prompt(){return t.prompt||''},
  engine:{render(){preview.renderer.render(t.scene,preview.camera)},renderer:preview.renderer,camera:preview.camera},dialogue:{get active(){return t.talk.active}}};
 const S=window.S={frames:0,litBridges:[],maxExposure:0,positions:[],talks:0,
  tick(n=1,{waterPower,waterTool,...intent}={}){for(let i=0;i<n;i++){
   while(t.talk.active){
    const buttons=[...document.querySelectorAll('#answers button')];
    if(buttons[0]?.textContent==='지금 만나기'){
     const save=JSON.parse(localStorage.getItem('mumuplanet.journey.v2'));
     if(!save.expedition.progress.cleared.includes(id)||save.coast.purified?.includes(id)||t.battle)throw Error('구슬을 받은 뒤 정화 선택 전 저장이 잘못됐다');
     if(buttons[1]?.textContent!=='해안으로 돌아가기')throw Error('정화를 미루는 선택이 없다');
     S.invited=true;
     buttons[S.later?1:0].click();
    }else t.talk.next();
    S.talks++;
   }
   if(!preview.temple)return;
   t.step(1/60,{x:0,y:0,...intent,power:waterPower,recover:waterTool==='recover'});S.frames++;
   if(id==='shadow'&&room.mood?.passage){
     const lights=room.mood.passage.value;
     for(let j=0;j<3;j++){
       const glow=lights.getComponent(j);
       if(!room.gates[j].solved&&glow>0)throw Error('아직 열리지 않은 다리에 불이 켜졌다');
       if(glow===1&&!S.litBridges.includes(j))S.litBridges.push(j);
     }
   }
   S.maxExposure=Math.max(S.maxExposure,room.gates?.[0]?.gate.expose||0)}},
  straight(x,z,jump){const a=t.actor;let n=0;while(Math.hypot(x-a.position.x,z-a.position.z)>reach&&n++<700){a.camYaw=Math.atan2(-(x-a.position.x),-(z-a.position.z));S.tick(1,{y:1,run:true,jump:jump&&a.grounded});if(!preview.temple)return}
   if(n>=700)throw Error('막힘 '+JSON.stringify({target:[x,z],at:a.position.toArray()}));S.tick(rest)},
  walk(x,z,jump=false){for(let side=0;;side++){try{return S.straight(x,z,jump)}catch(error){
   const a=t.actor,dx=x-a.position.x,dz=z-a.position.z;if(Math.hypot(dx,dz)<1.05&&id!=='sift'){S.tick(1);return}
   if(side>=8)throw error;const k=side%2?-1:1;a.camYaw=Math.atan2(-k*dz,k*dx);S.tick(14+10*side,{y:1,run:true});a.camYaw=Math.atan2(-dx,-dz);S.tick(26,{y:1,run:true})}}},
  walkCart(x,z){const g=room.gates[2].gate,round=g.round,a=t.actor;let n=0;while(g.held&&g.round===round&&Math.hypot(a.position.x-x,a.position.z-z)>.045&&n++<1800){a.camYaw=Math.atan2(-(x-a.position.x),-(z-a.position.z));S.tick(1,{y:1})}if(n>=1800)throw Error('수레가 막혔다');S.tick(2)},
  face(x,z){const a=t.actor;a.camYaw=Math.atan2(-(x-a.position.x),-(z-a.position.z));S.tick(16,{y:1});S.tick(1)},
  act(){S.tick(1,{action:true});S.tick()},
  // 구슬 획득 후 자유 전투를 이동 및 무기 입력으로 마친다.
  bout(){let n=0;while(preview.temple?.battle&&n++<4200){const s=t.battle;S.tick(1,window.arenaPilot(s))}if(n>=4200)throw Error('정화가 끝나지 않는다')},action(){S.act()},power(p){S.tick(1,{waterPower:p});S.tick(145)},
  render(){},shot(){},view(){}};
 window.bj=window.sj=window.st=window.waterTest=window.ft=S;
 return {fresh:!room.gates.some(g=>g.solved),name:t.name};
};
function section(id,source){
 const [from,to]=parts[id],a=source.indexOf(from),b=source.indexOf(to,a);assert(a>0&&b>a,'풀이 구간을 못 찾았다: '+id);
 let play=source.slice(a,b).replaceAll("document.querySelector('#prompt').textContent",'game.prompt');
 if(id==='water')play=play.replace("await p.keyboard.press('r');await p.evaluate(()=>{game.input.setTestIntent(null);game.step(1/60);waterTest.tick(80);});","await p.evaluate(()=>waterTest.power('cool'));");
 if(id==='fire'){
  const x=play.indexOf('const guidance='),y=play.indexOf('await p.evaluate(()=>ft.walk(0,-48.8))');assert(x>0&&y>x);play=play.slice(0,x)+play.slice(y);
 }
 return play;
}
// Run the same local route inside a page owned by the campaign test. Skip
// creating a new browser, preloading earned orbs or rewriting the save.
module.exports=function(id,source,seed){
 const play=section(id,source);
 return `const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const OUT=${JSON.stringify(require('node:path').resolve(__dirname,'../tmp/shrine-solves',id))},broken=false,errors=[],report={errors};
const shot=async()=>{},check=(name,pass,details)=>{assert.ok(pass,name+': '+JSON.stringify(details)?.slice(0,900));console.log('PASS '+name)};
(async()=>{const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});p.setDefaultTimeout(125000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text().slice(0,200)));
 await p.route('**/src/shrine/Room.js',async r=>{const w=await r.fetch();await r.fulfill({response:w,body:(await w.text()).replace('seed = Math.floor(Math.random() * 4294967296)','seed = 20261022')})});
 await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await p.addInitScript(c=>{if(!localStorage.getItem('mumuplanet.journey.v2'))localStorage.setItem('mumuplanet.journey.v2',c)},${JSON.stringify(JSON.stringify(seed))});
 await p.addInitScript({path:${JSON.stringify(require.resolve('./arena-pilot.cjs'))}});
 const ready=()=>p.waitForFunction(()=>window.preview&&document.querySelector('#load')?.hidden);
 await p.goto('http://127.0.0.1:${process.env.PORT||5512}/?audit');await ready();
 const entry=await p.evaluate(${setup},${JSON.stringify(id)});check('2.0에서 사당에 들어간다 · '+entry.name,entry.fresh,entry);
 await p.screenshot({path:path.join(OUT,'v2-entry.png')});
 ${play}
 if(${id==='water'}){
  check('세 모습의 구슬도 먼저 저장하고 선택을 보여 준다',await p.evaluate(()=>S.invited));
  await p.evaluate(()=>{S.bout();S.tick(400)});
  check('물의 여신을 만나고 답장이 남는다',await p.evaluate(()=>JSON.parse(localStorage.getItem('mumuplanet.journey.v2')).coast.purified?.includes('water')));
 }
 if(${id==='shadow'}){
  const bridges=await p.evaluate(()=>S.litBridges);
  check('각 관문이 열린 뒤 다리 셋이 순서대로 밝아진다',bridges.join()==='0,1,2',bridges);
 }
 const mark=()=>p.evaluate(()=>{const r=game.room,s=r.exportState?.(game.roomActor);const f=d=>Object.fromEntries(Object.entries(d.fields??d).filter(([k])=>!/^(a|t|pt|expose|eyes)$/.test(k)));// 흔들리는 등불의 각도와 시계는 매 프레임 바뀐다
  return JSON.stringify(s?.trial?{...s.trial,checkpoint:0}:[r.gates.map(g=>g.solved),s?.devices?.map(f),s?.final&&f(s.final)])});
 const before=await mark();await p.evaluate(()=>game.save());await p.reload();await ready();
 if(${id==='water'}){
  // 물의 사당은 신이 깨어나며 구슬을 바로 건넨다. 다시 켜면 이미 해안이어야 한다.
  check('구슬을 얻은 뒤 창을 닫으면 해안에서 이어진다',await p.evaluate(()=>!preview.temple&&!preview.book.inside&&preview.book.cleared.join()==='water'));
  check('브라우저 오류가 없다',!errors.length,errors);console.log('ALL PASS water');return;
 }
 const again=await p.evaluate(${setup},${JSON.stringify(id)}),after=await mark();
 check('창을 닫았다 열어도 풀던 배치 그대로 이어진다',before.length>40&&after===before,{before,after});
 const later=process.env.COAST_LATER==='1';
 await p.evaluate(later=>{S.later=later;${take[id]};S.tick(200);S.bout();S.tick(400)},later);
 check('구슬을 저장한 뒤 정화와 귀환 중 하나를 고른다',await p.evaluate(()=>S.invited));
 const stamped=await p.evaluate(id=>!!JSON.parse(localStorage.getItem('mumuplanet.journey.v2')).coast.purified?.includes(id),${JSON.stringify(id)});
 check(later?'귀환을 고르면 여신은 기다린다':'정화전을 마치고 여신의 답장이 남는다',stamped===!later);
 const end=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('mumuplanet.journey.v2'));return{mode:game.mode,taken:game.room.prize.taken,cleared:s.expedition?.progress?.cleared,inside:s.inside,talks:S.talks,frames:S.frames}});
 check('구슬을 한 번 얻고 해안으로 돌아온다',end.mode==='planet'&&end.taken&&!end.inside&&end.cleared?.filter(x=>x===${JSON.stringify(id)}).length===1,end);
 await p.reload();await ready();
 check('다시 켜도 완료가 남아 있다',await p.evaluate(id=>!preview.temple&&JSON.parse(localStorage.getItem('mumuplanet.journey.v2')).expedition.progress.cleared.includes(id),${JSON.stringify(id)}));
 check('브라우저 오류가 없다',!errors.length,errors);console.log('ALL PASS '+${JSON.stringify(id)}+' '+JSON.stringify(end));
}catch(e){console.log('FAIL '+e.message);process.exitCode=1}finally{await require('./end-play.cjs')(browser)}})().catch(e=>{console.error(e);process.exitCode=1});`;
};
module.exports.relay=(id,source)=>{
 const fs=require('node:fs'),path=require('node:path');
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const route=new AsyncFunction('p','check','shot','errors','report','assert','broken','fs','path','OUT',section(id,source));
 const takeOrb=new Function('later','S.later=later;'+take[id]+';S.tick(200);S.bout();S.tick(400)');
 return async(p,later,errors,folder)=>{
   const out=path.join(folder,id);
   fs.mkdirSync(out);
   const entry=await p.evaluate(setup,id),steps=[];
   try{
     assert.equal(entry.fresh,true,id+' puzzle must start unopened');
     await p.evaluate(later=>{S.later=later},later);
     const check=(label,pass)=>{assert.ok(pass,label);steps.push(label)};
     await route(p,check,async()=>{},errors,{errors},assert,false,fs,path,out);
     if(id==='water')await p.evaluate(()=>{S.bout();S.tick(400)});
     else await p.evaluate(takeOrb,later);
     const result=await p.evaluate(()=>({invited:S.invited,frames:S.frames,bridges:S.litBridges,inside:!!preview.temple}));
     assert.equal(result.invited,true,id+' has a choice');
     assert.equal(result.inside,false,id+' exits to the same coast');
     return {...result,checks:steps};
   }finally{await p.evaluate(()=>window.resumeDisplay?.())}
 };
};
