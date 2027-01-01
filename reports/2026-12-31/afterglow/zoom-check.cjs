// Run with play-isolated.cjs. Playwright owns a brand-new disposable Chrome
// profile. Never use an existing browser or a user-selected profile here.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {session,spring}=require('../../../tools/journey-fixture.cjs');
assert.match(path.basename(os.tmpdir()),/^mumumetro-play-[a-z0-9]+$/i);
const folder=fs.mkdtempSync(path.resolve('tmp','awakening-zoom-'));
console.log(folder);
const errors=[],readings=[];
(async()=>{
 const sizes=[[1280,720],[1024,768],[768,1024],[844,390],[390,844]];
 const context=await chromium.launchPersistentContext('',{channel:'chrome',viewport:{width:1280,height:720},
   serviceWorkers:'block',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{

   const settings=await context.newPage();
   await settings.goto('chrome://settings/appearance');
   const select=settings.locator('select').filter({has:settings.locator('option').filter({hasText:/^\s*200\s*%\s*$/})});
   await settings.waitForTimeout(1700);
   if(await select.count()!==1){
      console.log('Chrome zoom selection:',await settings.locator('select').evaluateAll(els=>els.map(el=>[el.id,el.options?.length,el.innerText.slice(0,170)])));
      throw Error('No visible Chrome zoom menu');
   }
   const opt=await select.evaluate(el=>[...el.options].find(o=>/^\s*200\s*%\s*$/.test(o.innerText)).value);
   await select.selectOption(opt);
   await settings.close();
   const cleared=['balance','shadow','sift'];
   const p=await session(context,{seed:{...spring,stirred:cleared,purified:['balance']},cleared,errors});
   await p.bringToFront();await p.evaluate(()=>document.fonts.ready);
   const until=(f)=>p.waitForFunction(f,null,{timeout:5500});
   const capture=async (name,width,selector,zone)=>{
     await p.locator(selector).first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
     await p.waitForTimeout(220);
     await p.screenshot({path:path.join(folder,name+'-'+width+'.jpg'),quality:93});
     const data=await p.evaluate(({selector,zone})=>{
       const panel=document.querySelector(zone),button=document.querySelector(selector),rect=button.getBoundingClientRect();
       const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
       const b=button.closest('button')||button;
       return {inner:[innerWidth,innerHeight],dpr:devicePixelRatio,visible:[x,y],
         action:[b.offsetWidth,b.offsetHeight],target:b.contains(document.elementFromPoint(x,y)),
         overflow:[panel.scrollWidth-panel.clientWidth,document.getElementById('note').scrollWidth-document.getElementById('note').clientWidth],
         wide:[...panel.querySelectorAll('button')].filter(n=>n.scrollWidth>n.clientWidth+1||n.offsetHeight<44||n.offsetWidth<44).map(n=>n.textContent)};
     },{selector,zone});
     readings.push({name,width,...data});console.log(width,name,data.inner,data.overflow,data.target,data.wide.length);
   };
   for(const [width,height] of sizes){
     await p.setViewportSize({width,height});await p.waitForTimeout(240);
     await until(()=>!preview.film&&!preview.flight&&!document.querySelector('#note').open);
     await p.keyboard.press('m');
     await until(()=>document.querySelector('#note').open&&document.querySelectorAll('#ink .stamp').length>=6);
     await p.evaluate(()=>document.fonts.ready);
     const v=await p.evaluate(()=>{
       const s=document.querySelector('#volume');
       return {clip:!!s.offsetWidth&&s.scrollWidth>s.clientWidth+1,visible:!!s.offsetWidth};
     });if(v.clip)throw Error('Clipped journal volume at '+width);
     await capture('map',width,'#ink [data-gate="shadow"]','#ink');
     await capture('list',width,'#destinations button:nth-child(4)','#destinations');
     await p.keyboard.press('Escape');await until(()=>!document.querySelector('#note').open);
     await p.keyboard.press('n');await until(()=>document.querySelector('#note').open&&document.querySelector('#leads [data-lead]')?.offsetWidth>0);
     await p.locator('#leads summary').click({timeout:5000});
     await until(()=>document.querySelector('#leads details')?.open);
     await capture('trail',width,'#leads [data-lead="shadow"]','#leads');
     await p.keyboard.press('Escape');await until(()=>!document.querySelector('#note').open);
   }
   assert.deepEqual(errors,[]);
   for(const r of readings){
     const [w,h]=sizes.find(s=>s[0]===r.width);
     assert.deepEqual(r.inner,[w/2,h/2]);assert.equal(r.dpr,2);
     assert.ok(r.target&&r.action.every(n=>n>=44)&&!r.wide.length&&r.overflow.every(x=>x===0),JSON.stringify(r));
   }
   console.log('PASS 200% browser zoom, map and trail actions, five windows');
 }finally{
   fs.writeFileSync(path.join(folder,'zoom.json'),JSON.stringify({readings,errors},null,2)+'\n');
   await context.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
