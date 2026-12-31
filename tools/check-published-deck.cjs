// Run through play-isolated.cjs after a production deployment. Use a clean
// browser and the real counter script, but never send an automated visit.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const host='https://mumuretro.vercel.app',worker='https://mumu-visit-counter.reinhardt7177.workers.dev';
const revision=process.env.EXPECTED_REVISION;
const output=path.resolve('tmp','published-deck-'+Date.now());
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function read(url){
 const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(45000)});
 assert.equal(response.status,200,url);
 return Buffer.from(await response.arrayBuffer());
}
(async()=>{
 assert.match(revision||'',/^[0-9a-f]{40}$/);
 const manifest=JSON.parse(await read(host+'/assets/release.json'));
 assert.equal(manifest.sourceRevision,revision);
 const local=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../dist/assets/release.json')));
 assert.deepEqual(manifest.files,local.files,'Runtime manifest differs from the verified local build');
 const entries=['index.html','classic.html','fire-trial.html'];
 const runtime=[...entries,'src/v2/play.js','src/v2/starship.js','src/v2/engineRoom.js',
   'assets/v2/play.css','src/v2/letters.js','src/v2/windMail.js','src/v2/mailKite.js',
   'src/v2/fogHarbor.js','src/v2/fogHarborView.js',
   'src/v2/arenaFloor.js','src/v2/arenaWeapons.js','src/v2/bellTrail.js','src/v2/courtOmens.js',
   'src/v2/courts.js','src/v2/skyCurrent.js','src/v2/strikeWake.js','src/v2/travelNotes.js',
   'assets/models/sky-current/courts.glb','assets/models/sky-current/omens.glb','assets/models/sky-current/wind.glb',
   'src/v2/battle.js','src/v2/duel.js','src/v2/valley.js','assets/v2/navigator.css',
   'src/v2/start.js','src/v2/prepareDepth.js','src/v2/engine.js','src/v2/last.js','src/v2/chapters.js','src/v2/itinerary.js',
   'src/v2/footpath.js','src/v2/guidance.js','src/v2/returnLetter.js','src/v2/scenes.js','assets/v2/post/letters.bin',
   'src/v2/clothNormals.js','src/v2/breeze.js','src/v2/streamPolicy.js','assets/v2/expedition.css',
   'src/shrine/RoomActor.js','src/sphere/Navigator.js','src/v2/purify.js','src/v2/purificationScene.js',
   'src/v2/relics.js','src/v2/keeperFigures.js','src/v2/temple.js','assets/models/keeper-figures/relics.glb'];
 for(const file of runtime){
   assert.equal(manifest.files[file],local.files[file],file);
   const data=await read(host+'/'+(file==='index.html'?'':file));
   assert.equal(sha(data),manifest.files[file],file);
   if(entries.includes(file)){
     const tags=data.toString().match(/<script\b[^>]*counter\.js[^>]*><\/script>/gi);
     assert.deepEqual(tags,['<script defer src="'+worker+'/counter.js" data-app="mumuretro" data-api="'+worker+'"></script>']);
   }
 }
 console.log('PASS production revision, changed runtime files, three visitor tags',revision);
 fs.mkdirSync(output,{recursive:true});console.log(output);
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 try{
   const page=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   page.setDefaultTimeout(110000);
   const errors=[],visits=[];
   let scripts=0;
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',msg=>{if(msg.type()==='error'&&!msg.text().includes('favicon'))errors.push(msg.text().slice(0,280))});
   await page.route(worker+'/**',async route=>{
     const req=route.request();
     if(req.url()===worker+'/counter.js'&&req.method()==='GET'){scripts++;return route.continue()}
     if(req.method()==='POST'&&req.url()===worker+'/v1/visit?app=mumuretro'){
       const {visitorId,openId}=req.postDataJSON();
       visits.push(!!visitorId&&!!openId);
       return route.fulfill({json:{today:1,total:1},headers:{'access-control-allow-origin':host}});
     }
     errors.push('Unexpected counter request '+req.method());return route.abort();
   });
   await page.goto(host+'/',{waitUntil:'domcontentloaded'});
   await page.locator('#signalStart button').click();
   await page.waitForFunction(()=>document.querySelector('#load').hidden&&document.querySelector('#use').textContent.includes('착륙'));
   await page.keyboard.down('d');await page.waitForTimeout(480);await page.keyboard.up('d');
   await page.screenshot({path:path.join(output,'flight.jpg')});
   await page.keyboard.press('e');
   await page.waitForFunction(()=>!document.body.classList.contains('starship')&&document.body.classList.contains('filming'));
   await page.keyboard.press('e');
   await page.waitForFunction(()=>!document.body.classList.contains('filming')&&document.querySelector('#goal').textContent.includes('바람고개'));
   await page.keyboard.down('w');await page.waitForTimeout(700);
   await page.keyboard.up('w');
   await page.screenshot({path:path.join(output,'walk.jpg')});
   assert.equal(scripts,1);assert.deepEqual(visits,[true]);assert.deepEqual(errors,[]);
   console.log('PASS ordinary public entry, helm, landing, movement and one intercepted visit');
   await page.keyboard.press('n');
   await page.locator('#taskBrief').waitFor({state:'visible'});
   assert.ok((await page.locator('#taskBrief').innerText()).trim().length);
   await page.locator('#coastMap').evaluate(image=>image.decode());
   await page.screenshot({path:path.join(output,'journal.jpg')});
   await page.locator('#close').click();
   await page.locator('#guideAction').waitFor({state:'hidden'});
   assert.equal(scripts,1);assert.deepEqual(visits,[true]);
   // A separate practice URL is a new page view. Continue intercepting
   // every write to the counter, even when it recognises the same visitor.
   const saved=()=>page.evaluate(()=>localStorage.getItem('mumuplanet.journey.v2'));
   const before=await saved();
   await page.goto(host+'/?chapter=4&court=balance',{waitUntil:'domcontentloaded'});
   // The controls render behind the arrival veil before input is enabled.
   await page.waitForFunction(()=>document.querySelector('#load').hidden&&!document.querySelector('#mist.passage')&&
     document.querySelector('#monster').textContent==='저울추'&&document.querySelector('#gun').dataset.rounds==='3');
   assert.equal(await page.locator('#tech .command:visible').count(),4);
   await page.screenshot({path:path.join(output,'court.jpg')});
   await page.keyboard.press('g');
   await page.waitForFunction(()=>document.querySelector('#gun').dataset.rounds==='2',null,{timeout:4500});
   assert.equal(await saved(),before);assert.deepEqual(errors,[]);
   console.log('PASS production journal, four commands, shot and isolated practice save');
 }finally{await require('./end-play.cjs')(browser)}
})().catch(error=>{console.error(error);process.exitCode=1});
