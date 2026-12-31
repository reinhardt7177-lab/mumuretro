// node tools/play-isolated.cjs tools/check-wind-mail-play.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {session,key,classic,ids,story}=require('./journey-fixture.cjs');
const folder=path.resolve('tmp','wind-mail-'+Date.now());
fs.mkdirSync(folder,{recursive:true});console.log(folder);
(async()=>{
 const {ground}=await import('../src/v2/ground.js');
 const {sites}=await import('../src/v2/bellTrail.js');
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const errors=[];
 try{
  for(const touch of [false,true]){
   const route=touch?'cliff':'bridge';
   const seed={landed:true,signal:true,kit:true,arrived:true,windBells:touch?['grove']:[]};
   const p=await session(b,{seed,touch,errors});
   const snap=name=>p.screenshot({path:path.join(folder,route+'-'+name+'.jpg'),quality:90,timeout:12000});
   const press=async el=>touch?el.tap({timeout:6500}):el.click({timeout:6500});
   const use=()=>press(p.locator('#use'));
   const answer=text=>press(p.locator('#answers button').filter({hasText:text}));
   const save=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast,key);
   async function move(x,y,z,yaw,label){
     await p.evaluate(({x,y,z,yaw})=>{Object.assign(preview.p,{x,y,z,vx:0,vy:0,vz:0,grounded:true});preview.look(yaw)},{x,y,z,yaw});
     await p.waitForFunction(s=>{const el=document.getElementById('use');return !el.hidden&&el.textContent.includes(s)},label,{timeout:10000});
     await p.waitForTimeout(300);
   }
   const tori=async()=>{
     const z=await p.evaluate(()=>preview.blocks.find(b=>b.id==='porter').z);
     await move(-1.1,1.5,z,-1.6,'토리');
   };
   const bridge=()=>move(24.65,2.65,32.1,-1.1,'제비연');
   const size=(width,height)=>p.setViewportSize({width,height});
   try{
    if(touch){
      await size(390,844);await tori();await use();await answer('첫 배달');await answer('가 볼게');
    }
    await bridge();await snap('snag');await use();await answer('매듭');await answer('긴 끈');
    assert.match(await p.locator('#words').innerText(),/조인다/);
    await answer('짧은 끈');await answer('챙기기');
    assert.equal((await save()).windMail.free,true);
    if(!touch){
      const {x,y,z}=sites[0];await move(x,y,z,0,'바람종');await use();
      await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).coast.windBells.length===1,key,{timeout:6000});
    }
    await tori();await use();await answer('제비연을 찾았어');
    for(const [w,h] of touch?[[390,844],[844,390],[768,1024],[195,422],[422,195]]:[[1280,720],[1024,768],[640,360],[512,384],[384,512]]){
     await size(w,h);await p.waitForTimeout(180);await snap('choice-'+w);
     const fit=await p.evaluate(()=>{
       const chat=document.querySelector('#answers').closest('dialog');
       const buttons=[...chat.querySelectorAll('#answers button')];
       return [chat.scrollWidth<=chat.clientWidth+1,buttons.length,...buttons.map(el=>{
         el.scrollIntoView({block:'center',behavior:'instant'});
         const r=el.getBoundingClientRect();
         return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
       })];
     });
     assert.deepEqual(fit,[true,3,true,true,true],w+'px '+fit);
    }
    await size(...(touch?[390,844]:[1280,720]));
    await answer(touch?'처음 날아':'걸어서');await answer('제비연 건네기');
    assert.equal((await save()).windMail.route,route);
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.preview&&document.getElementById('load').hidden);
    if(touch)await move(9.25,ground(9.25,51.9),51.9,.32,'연실');
    else await move(24.5,2.65,32.1,-.65,'연실');
    await snap('flight');
    assert(await p.evaluate(()=>preview.scene.getObjectByName('MailSwallow').visible));
    await use();await answer('수첩');assert.equal((await save()).windMail.read,true);
    await press(p.locator('#journal'));
    const entry=p.locator('#story details').filter({hasText:'토리의 첫 배달'});
    await press(entry.locator('summary'));
    assert.match(await entry.innerText(),touch?/날았어/:/뛰어왔어/);
    await snap('journal');
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),classic),'preserve me');
    console.log('PASS',route);
   }catch(e){
     console.error(await p.evaluate(()=>[document.getElementById('use').textContent,document.getElementById('words').textContent,preview.p.x,preview.p.y,preview.p.z,preview.film?.id,preview.p.grounded,preview.p.swim,preview.combat.foe?.id,preview.arrived,preview.up]),errors);
     await snap('failed');throw e;
   }finally{await p.context().close()}
  }
  const seed={...story,letterRead:true,purified:ids,windBells:['cape'],windMail:{route:'bridge',read:true}};
  const p=await session(b,{seed,cleared:ids,errors});
  try{
   const visit=async(x,y,z,yaw,word)=>{
     await p.evaluate(({x,y,z,yaw})=>{Object.assign(preview.p,{x,y,z,vx:0,vy:0,vz:0,grounded:true});preview.look(yaw)},{x,y,z,yaw});
     await p.waitForFunction(s=>document.getElementById('use').textContent.includes(s),word,{timeout:10000});
   };
   const answer=text=>p.locator('#answers button').filter({hasText:text}).click({timeout:6000});
   const z=await p.evaluate(()=>preview.blocks.find(b=>b.id==='porter').z);
   await visit(-1.1,1.5,z,-1.6,'토리');
   await p.keyboard.press('e');await answer('발자국');await answer('금빛 잉크');await answer('접어');
   await visit(24.5,2.65,32.1,-.65,'별 그리기');
   const stars=()=>p.evaluate(()=>preview.scene.getObjectByName('TwentySevenStars').geometry.drawRange.count);
   assert.equal(await stars(),26*12);
   await p.keyboard.press('e');await answer('마지막 별');await answer('별똥별');
   await p.waitForTimeout(420);
   assert.equal(await stars(),Infinity);
   assert(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast.windMail.stars,key));
   await p.screenshot({path:path.join(folder,'epilogue.jpg'),quality:92});
   console.log('PASS epilogue');
  }finally{await p.context().close()}
  assert.deepEqual(errors,[]);
 }finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
