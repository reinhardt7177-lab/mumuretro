// Run with play-isolated.cjs. Only the anonymous test profile gets a journey.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {session,key}=require('./journey-fixture.cjs');
const folder=path.resolve('tmp','travel-notes-'+Date.now());
fs.mkdirSync(folder,{recursive:true});console.log(folder);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const errors=[];
 try{
  for(const touch of [false,true]){
   const p=await session(browser,{seed:{landed:true,kit:true,signal:true,arrived:true},touch,errors});
   try{
    const snap=name=>p.screenshot({path:path.join(folder,name+'.jpg'),quality:92});
    const press=async sel=>touch?p.locator(sel).tap({timeout:4500}):p.locator(sel).click({timeout:4500});
    const wait=fn=>p.waitForFunction(fn,null,{timeout:6000});
    const open=async()=>{
     await press('#journal');await p.locator('#note').waitFor({timeout:4500});
     await p.waitForTimeout(330);
    };
    const saved=()=>p.evaluate(k=>localStorage.getItem(k),key);
    if(touch)await p.setViewportSize({width:390,height:844});
    await p.evaluate(()=>{Object.assign(preview.p,{x:-1.1,z:-4.9,y:1.5});preview.look(-1.6)});
    await wait(()=>document.getElementById('use').textContent.includes('토리'));
    await p.waitForTimeout(350);
    const before=await saved();
    await open();await snap(touch?'phone':'notebook');
    assert.match(await p.locator('#nextStop').innerText(),/여울/);
    assert.match(await p.locator('#taskBrief').innerText({timeout:1000}),/물레/);
    assert(await p.locator('#guideAction').evaluate(el=>{const b=el.getBoundingClientRect();return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}));
    await press('#routeHelp summary');assert.match(await p.locator('#routeHelp').innerText(),touch?/나침반/:/F/);
    await press('#close');assert.equal(await saved(),before);
    await press('#quest');await wait(()=>!document.getElementById('targetFlag').hidden);
    await p.waitForTimeout(320);await snap(touch?'phone-target':'target');
    assert.equal(await p.locator('#targetFlag').textContent(),'여울');
    assert.match(await p.locator('#use').innerText(),/토리/);
    await open();assert.equal(await p.locator('#routeHelp').getAttribute('open'),null);
    const sizes=touch?[[390,844],[844,390],[768,1024],[195,422],[422,195]]:[[1280,720],[1024,768],[640,360],[512,384],[384,512]];
    for(const [width,height] of sizes){
     await p.setViewportSize({width,height});
     await p.evaluate(()=>document.getElementById('guideAction').scrollIntoView({block:'center',behavior:'instant'}));
     await p.waitForTimeout(120);
     const overflow=await p.evaluate(()=>['note','pages','leaves','guideStep','guideAction','taskDetail'].filter(id=>{
       const el=document.getElementById(id);return el.scrollWidth>el.clientWidth+1;
     }));
     await snap('view-'+width);
     assert.deepEqual(overflow,[],width+'px '+overflow);
    }
    await p.setViewportSize(touch?{width:390,height:844}:{width:1280,height:720});
    await press('#guideAction');await wait(()=>preview.book.guiding&&preview.walk.aim);
    await p.evaluate(()=>Object.assign(preview.p,{x:5.4,z:.94,y:1.5}));
    await wait(()=>document.getElementById('use').textContent.includes('여울'));
    await press('#use');await wait(()=>preview.film?.id==='meet');await press('#skip');
    await wait(()=>!preview.film&&preview.itinerary.leg.key==='liftUp');
    await open();await snap(touch?'phone-lift':'lift');
    assert.match(await p.locator('#taskBrief').innerText(),/승강기/);
    assert.match(await p.locator('#milestones').innerText(),/여울/);
    await press('#close');await p.reload({waitUntil:'domcontentloaded'});
    await waitLoaded(p);
    assert.equal(await p.evaluate(()=>preview.itinerary.leg.key),'liftUp');
    assert.ok(await p.evaluate(()=>preview.book.guiding));
    await p.evaluate(()=>preview.visit('balance'));
    await wait(()=>preview.temple?.room&&!preview.flight&&!preview.temple.battle);
    await open();await snap(touch?'phone-room':'room');
    assert.equal(await p.locator('#nextStop').innerText(),await p.evaluate(()=>preview.temple.goal||'첫 번째 방 살펴보기'));
    assert(await p.locator('#guideAction').isHidden());
    await press('#retry');await wait(()=>preview.temple?.battle);
    await open();await snap(touch?'phone-boss':'boss');
    assert.match(await p.locator('#nextStop').innerText(),/균형의 여신/);
    assert.match(await p.locator('#taskBrief').innerText(),/검을 세 번/);
    await press('#routeHelp summary');
    assert.match(await p.locator('#wayHelp').innerText(),touch?/스틱/:/WASD/);
    await press('#close');
    console.log('PASS',touch?'touch':'desktop','journal, target, guide, interaction, restore, shrine and battle');
   }catch(e){await p.screenshot({path:path.join(folder,'failure.jpg')});throw e}
   finally{await p.context().close()}
  }
  assert.deepEqual(errors,[]);
 }finally{await require('./end-play.cjs')(browser)}
})().catch(e=>{console.error(e);process.exitCode=1});
async function waitLoaded(p){await p.waitForFunction(()=>window.preview&&!preview.flight&&document.getElementById('load').hidden)}
