// Two neighbours, a lead that moves twice, and a hand-placed pin.
// All dialogue selections, quest updates and journal controls are live.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {session,spring,key,classic,trail}=require('../../../tools/journey-fixture.cjs');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-rumours-'));console.log(out);
const report={errors:[],states:[]};
(async()=>{
 const {ground}=await import('../../../src/v2/ground.js');
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 try{
  const p=await session(browser,{seed:{...spring,cleared:[true,true,true]},touch:true,dest:'water',errors:report.errors});
  const wait=(fn,a=null,timeout=28000)=>p.waitForFunction(fn,a,{timeout});
  const shot=async name=>{await p.waitForTimeout(310);await p.screenshot({path:path.join(out,name+'.jpg'),quality:92})};
  const move=async(x,z,word)=>{
    await p.evaluate(({x,z,y})=>{
      Object.assign(preview.p,{x,y,z,grounded:true,vx:0,vy:0,vz:0,swim:false,gliding:false});
      preview.look(0);
    },{x,z,y:ground(x,z)});
    await wait(s=>!document.getElementById('use').hidden&&document.getElementById('use').innerText.includes(s),word);
    await p.locator('#use').tap();
    await wait(()=>document.getElementById('chat').open);
  };
  const answer=text=>p.locator('#answers button').filter({hasText:text}).first().tap({timeout:18000});
  const read=async(label,match)=>{
    const state=await p.evaluate(key=>{
      const data=JSON.parse(localStorage.getItem(key)),q=preview.itinerary;
      return {pin:data.waypoint,lead:data.coast.side?.key,leg:q.leg.name,known:data.coast.fogHarbor?.heard};
    },key);
    report.states.push({label,...state});
    assert.equal(state.pin,'water');
    if(match)assert.match(state.leg,match);
    return state;
  };
  const open=async()=>{
    await p.locator('#journal').tap();await wait(()=>document.getElementById('note').open);
    return p.locator('#leads [data-lead]').count();
  };
  const follow=async id=>{
    const lead=p.locator('#leads [data-lead='+id+']');
    if(!await lead.isVisible())await p.locator('#leads summary').tap();
    await lead.tap();await wait(()=>!document.getElementById('note').open);
  };
  try{
    await p.setViewportSize({width:390,height:844});
    assert.equal(await open(),0);
    assert.equal(await p.locator('#record').innerText(),'“물은 몇 가지 모습인가?”');
    assert.match(await p.locator('#taskBrief').innerText(),/물돌마을 동쪽/);
    await p.keyboard.press('Escape');
    await move(-9.4,3.6,'잔물');
    await answer('두 번씩');await shot('memory');await answer('이야기 마치기');
    assert.equal(await open(),1);assert.match(await p.locator('#leads').innerText(),/청동 우물/);
    const order=await p.evaluate(()=>['taskBrief','record','leads'].map(id=>{
      const {top,bottom}=document.getElementById(id).getBoundingClientRect();return {top,bottom}
    }));
    assert.ok(order[0].bottom<=order[1].top&&order[1].bottom<=order[2].top,'the pinned shrine question must stay above the separate optional clue');
    await p.locator('#leads').scrollIntoViewIfNeeded();await shot('well');await follow('fog');
    assert.equal((await read('from fisher',/청동 우물/)).lead,'fog');
    await p.reload({waitUntil:'domcontentloaded'});
    await wait(()=>window.preview&&!preview.flight&&!preview.film&&document.querySelector('#load').hidden,null,170000);
    await read('restored',/청동 우물/);
    await p.setViewportSize({width:844,height:390});
    await move(-29.8,57.4,'우물');
    await answer('호수 쪽');await answer('소리 적기');
    await read('after well',/반달 가마/);
    await move(-21.2,61.5,'가마');await answer('종이를 대고');await answer('수첩에 끼우기');
    await read('after oven',/돌문/);
    const z=await p.evaluate(()=>preview.blocks.find(b=>b.id==='porter').z);
    await move(-1.1,z,'토리');await answer('토리의 첫 배달');await answer('돌다리에 가 볼게');
    assert.equal(await open(),2);
    await p.locator('#leads summary').tap();
    await p.locator('#leads [data-lead=tori]').scrollIntoViewIfNeeded();
    await shot('both');await follow('tori');
    const chosen=await read('kite',/제비연/);assert.equal(chosen.lead,'tori');
    await open();await follow('tori');
    const back=await read('manual pin');assert.equal(back.lead,null);
    assert.match(back.leg,/세 모습/);
    assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
    assert.deepEqual(report.errors,[]);console.log('PASS · neighbours, first actual clue, both prints, Tori, old pin, save, touch');
  }catch(e){await shot('error').catch(()=>{});throw e}
 }finally{
   fs.writeFileSync(path.join(out,'rumours.json'),JSON.stringify(report,null,2)+'\n');
   await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
