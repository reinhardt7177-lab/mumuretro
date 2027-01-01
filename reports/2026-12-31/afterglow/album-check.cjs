// Check the local gallery as a file, with no connections to the game.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-album-'));console.log(out);
(async()=>{
 const errors=[],views=[];
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
  try{
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())});
   await p.goto(pathToFileURL(path.join(__dirname,'album.html')).href);
   const photo=p.locator('#photo');
   await p.evaluate(()=>Promise.all([...document.images].map(m=>m.decode())));
   for(let i=0;i<6;i++){
     await p.locator('#places button').nth(i).tap();
     const link=await p.locator('#play').getAttribute('href');
     assert.ok(link.endsWith('&after='+['balance','shadow','sift','water','fire','strata'][i]));
     for(let n=0;n<6;n++){
       await p.locator('#shots button').nth(n).click();
       await photo.evaluate(m=>m.decode());
       const file=await photo.getAttribute('src');
       assert.equal(await p.locator('#open').getAttribute('href'),file);
       assert.ok(fs.statSync(path.resolve(__dirname,file)).size>10000);
     }
   }
   await p.locator('#shots button').nth(1).click();
   await p.locator('#places button').nth(0).focus();
   await p.keyboard.press('ArrowRight');
   assert.ok((await photo.getAttribute('src')).includes('shadow-arrival'));
   const toggle=p.locator('#theatre summary'),film=p.locator('#film');
   await toggle.tap();
   await p.waitForFunction(()=>document.getElementById('film').readyState>=2);
   const starts=JSON.parse(fs.readFileSync(path.join(__dirname,'play','movie.json'),'utf8')).shots.map(s=>s.start);
   assert.equal(starts.length,6);
   assert.ok(Math.abs(await film.evaluate(v=>v.duration)-42.6)<.1);
   for(const [i,t] of starts.entries()){
     assert.equal(await p.locator('#clips button span').nth(i).innerText(),'0:'+t.toFixed(1).padStart(4,'0'));
     await p.locator('#clips button').nth(i).tap();
     await p.waitForFunction(t=>{
       const v=document.getElementById('film');
       return v.currentTime>=t+.04&&v.currentTime<t+4.5&&!v.paused&&v.readyState>=2;
     },t);
     await film.evaluate(v=>v.pause());
     await p.waitForFunction(i=>document.querySelectorAll('#clips button')[i].getAttribute('aria-current')==='true',i);
   }
   await p.locator('#clips button').nth(0).tap();
   await toggle.tap();
   await p.waitForFunction(()=>document.querySelector('#film').paused);
   await toggle.tap();
   for(const [width,height] of [[1280,720],[1024,768],[768,1024],[844,390],[390,844],[640,360],[512,384],[384,512],[422,195],[195,422]]){
     await p.setViewportSize({width,height});
     await p.evaluate(()=>{window.scrollTo(0,0);return document.fonts.ready});
     const row=await p.evaluate(()=>({width:innerWidth,height:innerHeight,extra:document.documentElement.scrollWidth-innerWidth,
       clipped:[...document.querySelectorAll('button,#play,summary')].filter(b=>b.scrollWidth>b.clientWidth+1||b.offsetWidth<44||b.offsetHeight<44).map(b=>b.innerText)}));
     views.push(row);
     await p.screenshot({path:path.join(out,'album-'+width+'.jpg'),fullPage:true,quality:91});
   }
   assert.deepEqual(errors,[]);assert.deepEqual(views.filter(r=>r.extra||r.clipped.length),[]);
   console.log('PASS · 36 local photos, 6 play links, 6 chapter seeks, keyboard, taps and 10 viewports');
  }finally{await p.context().close()}
 }finally{
  fs.writeFileSync(path.join(out,'gallery.json'),JSON.stringify({errors,views},null,2));await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
