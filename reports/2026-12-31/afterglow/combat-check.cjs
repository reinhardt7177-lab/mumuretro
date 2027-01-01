// First charge on foot with keyboard. Phase two re-entry uses the real half-life
// checkpoint. Observe live warnings and attack inputs in a phone-size touch view.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {session,sunny,stamped,classic,trail}=require('../../../tools/journey-fixture.cjs');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-combat-'));console.log(out);
(async()=>{
 const errors=[],visits=[],report={errors};
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 const run=async(seed,touch,f)=>{
   const p=await session(browser,{seed:{...seed,glacier:true},errors,visits,touch});
   const snap=async name=>{
     report[name]=await p.evaluate(()=>{
       const {combat:a,p}=preview,e=a.foe,$=id=>document.getElementById(id);
       const box=b=>[b.x,b.y,b.width,b.height].map(n=>Math.round(n));
       return {x:p.x,z:p.z,foe:e?.name,mode:e?.mode,armor:e?.armor,shield:e?.shield,timer:e?.timer,wall:a.wall,hp:a.hp,tell:$('tell').textContent,
         tellBox:box($('tell').getBoundingClientRect()),clipped:$('tell').scrollWidth>$('tell').clientWidth+1,
         marks:[...document.querySelectorAll('.coach')].map(b=>[b.id,b.disabled,...box(b.getBoundingClientRect())])};
     });
     await p.screenshot({path:path.join(out,name+'.jpg'),quality:92});
   };
   try{
     await p.waitForFunction(()=>preview.ice&&!preview.film&&preview.streaming.ice);
     p.setDefaultTimeout(11500);
     await f(p,snap);
     assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
   }catch(e){await snap('failure').catch(()=>{});console.error(report.failure);throw e}
   finally{await p.context().close()}
 };
 try{
   await run(sunny,false,async(p,snap)=>{
     await p.keyboard.down('w');
     await p.waitForFunction(()=>preview.combat.foe?.id===2&&Math.hypot(preview.p.x-preview.combat.foe.x,preview.p.z-preview.combat.foe.z)<=5.6);
     await p.keyboard.up('w');
     await p.waitForSelector('#frost.coach:enabled');
     await snap('charge');
     await p.keyboard.press('q');
     await p.waitForFunction(()=>!preview.combat.foes[2].armor);
     await snap('crash');
     assert.ok(report.charge.marks.some(([b,d])=>b==='frost'&&!d));
     assert.match(report.charge.tell,/Q.*눈벽/);
     assert.ok(!report.charge.clipped);
     assert.equal(report.crash.marks.length,0);
     await p.waitForFunction(()=>preview.combat.foe?.lane&&preview.combat.foe.mode==='wind'&&preview.combat.wall==='ready');
     await snap('repeat');
     assert.equal(report.repeat.marks.length,0);
     console.log('PASS first charge, enabled Q, collision, no repeated lesson');
   });
   await run({...stamped,replied:true},true,async(p,snap)=>{
     await p.setViewportSize({width:390,height:844});await p.waitForTimeout(260);
     assert.ok(await p.evaluate(()=>{
       preview.look(0);
       Object.assign(preview.p,{x:3,y:1.5,z:-5,grounded:true,face:Math.PI});
       return preview.combat.summon(true);
     }));
     await p.waitForSelector('#bow:enabled');
     await p.locator('#bow').tap();
     await p.waitForSelector('#spell.coach:enabled');
     await snap('shield');
     assert.match(report.shield.tell,/막.*마법/);assert.ok(!report.shield.clipped);
     assert.deepEqual(report.shield.marks.map(b=>b.slice(0,2)),[['spell',false]]);
     await p.waitForFunction(()=>preview.combat.queen.mode==='wind');
     await snap('warning');assert.equal(report.warning.marks.length,0);
     await p.waitForSelector('#spell.coach:enabled');
     await p.locator('#spell').tap();
     await p.waitForFunction(()=>!preview.combat.queen.shield);
     await snap('broken');
     assert.ok(!report.broken.marks.some(([b])=>b==='spell'));
     console.log('PASS deflected arrow, magic prompt, uninterrupted danger signal, touch break');
   });
   assert.deepEqual(errors,[]);
 }finally{
   fs.writeFileSync(path.join(out,'combat.json'),JSON.stringify(report,null,2)+'\n');
   await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
