const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const qa=fs.mkdtempSync(path.resolve('tmp','moon-ui-'));
console.log(qa);
const base=__dirname,errors=[],sizes=[],movies=[],abortedMedia=[];
const {origin}=require('../../../tools/journey-fixture.cjs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},hasTouch:true,serviceWorkers:'block'});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('requestfailed',r=>{
     const why=r.failure()?.errorText,file=new URL(r.url()).pathname.split('/').pop();
     // Chromium may abandon an earlier read when seeking an MP4. Keep the
     // evidence and require a decoded picture past the seek and a clean end.
     const stopped=file==='walk.mp4'&&r.resourceType()==='media'&&why==='net::ERR_ABORTED';
     (stopped?abortedMedia:errors).push({file,why,kind:r.resourceType(),scheme:new URL(r.url()).protocol});
   });
   p.on('response',r=>{if(r.status()>=400)errors.push({status:r.status(),file:new URL(r.url()).pathname.split('/').pop()})});
   p.on('console',m=>{if(m.type()==='error')errors.push([m.text().slice(-180),m.location().url?.split('/').pop()])});
   try{
     await p.goto(pathToFileURL(path.join(base,'index.html')).href);
     const slider=p.locator('#ratio'),select=p.locator('#select');
     assert.equal(await select.locator('option').count(),24);
     async function checkLayout(id){
       await p.evaluate(async()=>{
         await document.getElementById('after').decode();
         if(!document.getElementById('ratio').disabled)await document.getElementById('before').decode();
       });
       const info=await p.evaluate(()=>{
          const a=document.getElementById('after'),b=document.getElementById('before');
          const rect=a.getBoundingClientRect(),split=!document.getElementById('ratio').disabled;
          const buttons=[...document.querySelectorAll('button, a, select')].filter(el=>el.offsetWidth);
          const boxes=buttons.map(el=>el.getBoundingClientRect());
          const outside=buttons.filter((el,i)=>boxes[i].left<-.1||boxes[i].right>innerWidth+.1||boxes[i].height<43.99||boxes[i].width<43.99).map(b=>b.innerText.slice(0,21));
          const overlap=[];
          for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
            const r=boxes[i],s=boxes[j];
            if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>1&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1)overlap.push([i,j]);
          }
          return {w:innerWidth,h:innerHeight,over:document.body.scrollWidth-innerWidth,range:split,
             aligned:(!split||a.naturalWidth===b.naturalWidth&&a.naturalHeight===b.naturalHeight),
             shapeError:Math.abs(rect.width-a.naturalWidth/a.naturalHeight*rect.height),outside,overlap};
       });
       sizes.push({id,...info});assert.ok(info.aligned&&info.shapeError<5.1&&info.over<=0&&!info.outside.length&&!info.overlap.length,id+' '+JSON.stringify(info));
     }
     for(const [width,height] of [[1280,720],[1024,768],[768,1024],[390,844],[844,390],[640,360],[320,568]]){
       await p.setViewportSize({width,height});
       await select.selectOption('0');await p.evaluate(()=>scrollTo(0,0));
       await checkLayout('wide');
       await p.screenshot({path:path.join(qa,width+'.jpg'),quality:92});
       await p.locator('[data-split="100"]').tap();assert.equal(await slider.inputValue(),'100');
       await p.locator('[data-split="0"]').tap();assert.equal(await slider.inputValue(),'0');
       await p.locator('[data-split="50"]').tap();assert.equal(await slider.inputValue(),'50');
       await slider.press('ArrowRight');assert.equal(await slider.inputValue(),'51');
       const rect=await slider.boundingBox();
       await p.mouse.move(rect.x+rect.width*.50,rect.y+rect.height/2);await p.mouse.down();
       await p.mouse.move(rect.x+rect.width*.24,rect.y+rect.height/2,{steps:3});await p.mouse.up();
       assert.ok(Math.abs((+await slider.inputValue())-24)<5);
       await p.locator('#next').tap();await checkLayout('left');
       await p.locator('#prev').tap();
       await p.getByRole('button',{name:'터치 조작 · 휴대폰 세로'}).click();await checkLayout('portrait');
       await p.locator('#next').tap();await checkLayout('touch');
       await select.selectOption('0');await p.locator('[data-split="50"]').tap();
     }
     await p.setViewportSize({width:1440,height:900});
     for(let i=0;i<24;i++){
       await select.selectOption(String(i));await checkLayout('scene-'+i);
     }
     await p.evaluate(async()=>await Promise.all([...document.querySelectorAll('.tiles img')].map(im=>{im.loading='eager';return im.decode()})));
     await p.goto(pathToFileURL(path.join(base,'index.html')).href+'#shadow-paired');
     await p.waitForFunction(()=>document.getElementById('after').src.endsWith('/operate/shadow-paired.jpg'));
     await checkLayout('linked');
     await p.reload({waitUntil:'load'});
     assert.match(await select.locator('option:checked').innerText(),/두 개의 그림자/);
     await p.locator('#prev').click();
     assert.ok(p.url().endsWith('#shadow-paper'));
     for(const mode of ['local','http']){
       if(mode==='http')await p.goto(origin+'/reports/2026-12-31/moon-garden/index.html#shadow-rear');
       const width=mode==='local'?390:1280,height=width===390?844:720;
       await p.setViewportSize({width,height});
       await p.locator('#watch').tap();
       await p.waitForFunction(()=>{
         const el=document.getElementById('movie');
         return el.currentTime>0&&!el.paused&&el.readyState>=2;
       },null,{timeout:14000});
       const sample=await p.evaluate(()=>{
         const movie=document.getElementById('movie');
         const r=document.getElementById('film').getBoundingClientRect();
         movie.currentTime=18;
         return [movie.duration,movie.videoWidth,movie.videoHeight,r.left,r.top,
           innerWidth-r.right,innerHeight-r.bottom];
       });
       movies.push({mode,sample});
       assert.ok(sample[0]>=20.8&&sample[0]<22&&sample[1]===1350&&sample[2]===540);
       assert.ok(sample.slice(3).every(n=>n>=-.5));
       await p.waitForFunction(()=>{
          const v=document.getElementById('movie');
          return v.currentTime>18.05&&!v.seeking&&v.readyState>=2&&!v.error;
       },null,{timeout:20000});
       await p.screenshot({path:path.join(qa,'film-'+mode+'.jpg'),quality:90});
       await p.waitForFunction(()=>document.getElementById('movie').ended,null,{timeout:18000});
       movies.at(-1).ended=await p.evaluate(()=>{
          const v=document.getElementById('movie');
          return v.ended&&!v.error&&v.currentTime>=v.duration-.1;
       });
       assert.ok(movies.at(-1).ended);
       if(mode==='local')await p.locator('#close').tap();else await p.keyboard.press('Escape');
       await p.waitForFunction(()=>!document.getElementById('film').open&&document.getElementById('movie').paused);
       console.log('PASS recording',mode,sample.slice(0,3));
     }
     assert.deepEqual(errors,[]);
     console.log('PASS',sizes.length,'layouts, all pairs, 24 tiles, touch, pointer and keyboard');
   }finally{await p.context().close()}
 }finally{fs.writeFileSync(path.join(qa,'report.json'),JSON.stringify({sizes,movies,errors,abortedMedia},null,2));await require('../../../tools/end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
