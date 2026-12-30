// node tools/play-isolated.cjs tools/check-tomorrow.cjs
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('tmp','tomorrow-'+Date.now());
fs.mkdirSync(out,{recursive:true});console.log(out);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 const errors=[];
 try{
   const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3,serviceWorkers:'block'});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-330))});
   p.setDefaultTimeout(60000);
   const open=async previewOnly=>{
     await p.goto((process.env.AUDIT_URL||'http://127.0.0.1:5512')+'/?audit'+(previewOnly?'&chapter=0':''),{waitUntil:'domcontentloaded'});
     await p.locator('#signalStart button').tap();
     await p.waitForFunction(()=>window.preview?.temple?.voyage?.intro&&document.querySelector('#load').hidden);
     assert.ok(await p.evaluate(()=>!!preview.temple.distress));
   };
   const snap=name=>p.screenshot({path:path.join(out,name+'.jpg'),scale:'css',quality:91});
   await open(true);
   await p.waitForFunction(()=>preview.temple.voyage.t>.45);
   await snap('distress');
   const client=await p.context().newCDPSession(p);
   const steer=async()=>{
     const box=await p.locator('#stick').boundingBox();
     const x=box.x+box.width/2,y=box.y+box.height/2;
     const touch=(type,points=[])=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points});
     await touch('touchStart',[{x,y}]);
     try{
       await touch('touchMove',[{x:x+box.width*.4,y}]);
       await p.waitForFunction(()=>preview.temple.voyage?.x>1,null,{timeout:2000});
     }finally{await touch('touchEnd')}
   };
   await steer();
   await p.waitForFunction(()=>preview.temple.voyage.t>4.6);
   assert.ok(await p.evaluate(()=>preview.temple.scene.getObjectByName('시간의 여신 · 잔상')?.visible));
   await snap('keeper');
   const views=[[390,844],[844,390],[1024,768],[768,1024],[1280,720],[640,360],[512,384],[384,512],[195,422],[422,195]];
   for(const [width,height] of views){
     await p.setViewportSize({width,height});await p.waitForTimeout(85);
     const fit=await p.evaluate(()=>{
       const boxes=['use','stick','hint'].map(id=>document.getElementById(id).getBoundingClientRect());
       return boxes.every((r,i)=>r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&
         (i===2||Math.min(r.width,r.height)>=44)&&boxes.slice(i+1).every(b=>b.right<=r.x||b.x>=r.right||b.bottom<=r.y||b.y>=r.bottom))||boxes.map(r=>r.toJSON());
     });
     assert.equal(fit,true,JSON.stringify({width,height,fit}));
   }
   await p.setViewportSize({width:390,height:844});
   await p.waitForFunction(()=>preview.temple.film?.id==='wake');
   await p.waitForTimeout(900);await snap('parcel');
   await p.waitForFunction(()=>preview.temple.shortcut);
   assert.ok(await p.evaluate(()=>!document.body.classList.contains('tomorrow')&&preview.temple.scene.getObjectByName('소포').visible&&!localStorage.getItem('mumuplanet.journey.v2')));
   for(const [width,height] of views){
     await p.setViewportSize({width,height});await p.waitForTimeout(120);
     const fit=await p.evaluate(()=>{
       const q=document.getElementById('quest'),m=document.getElementById('metres');
       const a=q.getBoundingClientRect(),b=m.getBoundingClientRect();
       const h=document.getElementById('hint').getBoundingClientRect(),u=document.getElementById('use').getBoundingClientRect();
       return (!b.width||b.height<=parseFloat(getComputedStyle(m).lineHeight)+7&&b.right<=a.right+1&&a.right<=innerWidth+1)
         &&(!h.width||h.top>=a.bottom&&h.bottom<=u.top);
     });
     assert.ok(fit,'Keep distance and unit together at '+width+'x'+height);
     await snap('deck-'+width);
   }
   await p.setViewportSize({width:390,height:844});await p.waitForTimeout(180);
   await snap('deck');
   console.log('PASS real-time steering, 10 sizes, time keeper, parcel, deck, isolated save');
   await open(false);await p.locator('#use').tap();
   await p.waitForFunction(()=>preview.temple.shortcut);
   assert.equal(await p.evaluate(()=>document.body.classList.contains('tomorrow')),false);
   await p.locator('#use').tap();
   await p.waitForFunction(()=>!preview.temple&&localStorage.getItem('mumuplanet.journey.v2'));
   await p.waitForFunction(()=>preview.film?.id==='dawn'&&document.body.innerText.includes('먼저 걷는 이'));
   await p.waitForTimeout(650);await snap('first-reader');
   await p.reload({waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
   assert.equal(await p.locator('#signalStart').count(),0);
   assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/audio/tomorrow/'))),false);
   assert.deepEqual(errors,[]);
   console.log('PASS regular opening, touch skip, landing, saved journey resumes without intro audio');
 }finally{await require('./end-play.cjs')(browser)}
})().catch(e=>{console.error(e);process.exitCode=1});
