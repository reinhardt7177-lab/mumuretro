// Responsive field checks. Each pair uses a full-size CSS viewport and the
// equivalent CSS viewport and device scale factor at 200% desktop zoom.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const server=require('../server/app.cjs').createAppServer({allowReview:true});
const sizes=[[1280,720],[1024,768],[768,1024],[390,844],[844,390],[640,360],[512,384],[384,512],[195,422],[422,195]];
const out=path.resolve(__dirname,'../tmp/travel-ui-'+Date.now());
const flags=process.argv.slice(2),report=[],issues=[],errors=[];
const snap=flags.includes('--images');
const chosen=flags.filter(f=>!f.startsWith('--'));
if(flags.includes('--edges'))sizes.splice(0,5,[760,512],[761,512],[800,600],[844,481],[852,512]);
if(flags.includes('--edges'))sizes.length=5;
function examine(){
 const modal=[...document.querySelectorAll('dialog[open]')].at(-1);
 const visible=o=>{
   const r=o.getBoundingClientRect(),css=getComputedStyle(o);
   return r.width&&r.height&&css.visibility==='visible'&&+css.opacity>.1&&
     (o.id!=='hint'||o.textContent.trim())&&(!o.parentElement.hidden);
 };
 const selector='#hud button,#meter,#tech button,#hint,#controls,#use,.turn-page,#stick,#leap,#call,#frost,#cool,#undo,#chapter,#skip,#speech';
 const landing=!document.querySelector('#load').hidden;
 const items=[...(landing?document.querySelectorAll('#load .publisher,#load .logo,#load .by a,#load .by span,#load>b,#load .voyage,#recovery button'):modal?modal.querySelectorAll('button,a,#sight,#lensTips,#aiming,.reticle'):document.querySelectorAll(selector))].filter(visible);
 const by=landing?document.querySelector('#load .by'):modal?.querySelector('.by');
 if(landing||modal?.id==='note'){
   const links=[...by.querySelectorAll('a')];
   if(links.map(a=>a.href).join(' ')!=='https://mumuclass.kr/ https://www.instagram.com/mumuclass/'||
      links.some(a=>!visible(a)||a.target!=='_blank'||!a.relList.contains('noopener')||a.offsetHeight<44)||
      !by.textContent.includes('Made by 불곰코끼리'))problems.push('publisher links or credit');
 }
 const boxes=[],problems=[];
 for(const o of items){
   const r=o.getBoundingClientRect(),id=o.id||o.dataset.page||o.dataset.gate||o.className||o.textContent.slice(0,8);
   if(o.matches('#meter,#tech button')){
     if(o.scrollWidth>o.clientWidth+1||o.scrollHeight>o.clientHeight+1)problems.push('text overflow '+id);
     if(o.matches('button')&&(r.width<43.9||r.height<43.9))problems.push('small fight key '+id);
   }
   if(o.id==='meter'){
     for(const tag of o.querySelectorAll('#hearts,#monster,#tell')){
       if(!tag.offsetWidth)continue;
       const range=document.createRange();range.selectNodeContents(tag);
       const words=range.getBoundingClientRect();
       if(words.left<r.left||words.right>r.right||words.top<r.top||words.bottom>r.bottom)problems.push('meter outside '+tag.id);
       if(tag.id==='hearts'&&range.getClientRects().length>1)problems.push('hearts wrap');
     }
   }
   const free=modal?.id==='note'&&o.closest('#leaves');
   const flow=modal&&getComputedStyle(modal).overflowY==='auto'&&modal.scrollHeight>modal.clientHeight+2;
   if(!free&&(!flow||modal.id==='scope')){
     if(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1)problems.push('outside '+id);
     if(o.matches('button,a')&&!o.disabled){
       const front=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
       if(!o.contains(front))problems.push('covered '+id+' by '+(front?.id||front?.tagName||'edge'));
     }
     for(const b of boxes){
       const width=Math.min(r.right,b.right)-Math.max(r.left,b.left);
       const height=Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top);
       if(width>1.9&&height>1.9)problems.push(id+'/'+b.id+' '+Math.round(width)+'×'+Math.round(height));
     }
     boxes.push({id,left:Math.round(r.left),right:Math.round(r.right),top:Math.round(r.top),bottom:Math.round(r.bottom)});
   }
   if(o.matches('button,a')&&(r.width<42||r.height<42))problems.push('tiny '+id+' '+Math.round(r.width)+'×'+Math.round(r.height));
 }
 if(modal){
   const stamps=[...modal.querySelectorAll('.stamp')].filter(visible);
   for(const [i,o] of stamps.entries()){
     const a=o.getBoundingClientRect();
     for(const other of stamps.slice(i+1)){
       const b=other.getBoundingClientRect();
       if(Math.abs(a.left-b.left)<43.5&&Math.abs(a.top-b.top)<43.5)problems.push('overlapping stamps '+o.dataset.gate+' and '+other.dataset.gate);
     }
   }
   // Check each target after scrolling, even if the page began below the fold.
   // The sticky header or a second panel can otherwise mask a working button.
   const saved=[modal,...modal.querySelectorAll('#leaves,#pages,#chart')].map(e=>[e,e.scrollTop]);
   for(const el of items.filter(o=>o.matches('button,a')&&!o.disabled)){
     el.scrollIntoView({block:'center',behavior:'instant'});
     const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5);
     if(!el.contains(hit))problems.push('blocked after scroll '+(el.id||el.dataset.gate||el.textContent.trim().slice(0,10))+' by '+(hit?.id||hit?.tagName||'edge'));
   }
   for(const [el,y] of saved)el.scrollTop=y;
 }
 for(const el of [document.documentElement,modal,modal?.querySelector('#leaves'),modal?.querySelector('#pages')].filter(Boolean)){
   if(el.scrollWidth>el.clientWidth+2)problems.push('overflow '+(el.id||'window')+' '+(el.scrollWidth-el.clientWidth));
 }
 return {boxes,problems,modal:modal?.id,view:[innerWidth,innerHeight,devicePixelRatio]};
}
async function run(){
 if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 fs.mkdirSync(out,{recursive:true});console.log(out);
 try{
  for(const state of chosen.length?chosen:['load','retry','dock','note','scope','proof','ship','shiplog','combat','boss-ready','boss','ridge','spar','sparring']){
   const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block',reducedMotion:'reduce',hasTouch:!flags.includes('--mouse')});
   p.setDefaultTimeout(40000);
   p.on('pageerror',e=>errors.push(e.message));
   const planned=state==='retry'||state==='missing';
   p.on('console',m=>{
     if(m.type()!=='error'||planned&&/planned startup failure|503/.test(m.text()))return;
     errors.push(m.text().slice(0,310));
   });
   await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
   if(state==='load'||state==='retry')await p.route('**/src/v2/play.js',r=>r.fulfill({
     contentType:'application/javascript',body:state==='load'?'export {}':"throw Error('planned startup failure')"
   }),{times:1});
   if(state==='missing')await p.route('**/src/v2/start.js',r=>r.fulfill({status:503,contentType:'application/javascript',body:''}),{times:1});
   if(state==='ship')await p.addInitScript(()=>{
     window.boardingStops=[];
     new MutationObserver(changes=>{
       for(const change of changes)if(change.target.id==='load')boardingStops.push(change.oldValue);
     }).observe(document,{subtree:true,attributeFilter:['data-stage'],attributeOldValue:true});
   });
   if(state==='shiplog')await p.addInitScript(()=>{
     localStorage.setItem('mumuplanet.journey.v2',JSON.stringify({version:1,coast:{landed:false,deck:{crank:3,book:true,read:true}},expedition:null,waypoint:null,inside:false,door:null}));
   });
   else if(!['ship','boss','boss-ready','combat','spar','sparring'].includes(state))await p.addInitScript(()=>{
     localStorage.setItem('mumuplanet.journey.v2',JSON.stringify({version:1,coast:{kit:true,landed:true},expedition:null,waypoint:null,inside:false,door:null}));
   });
   await p.goto(new URL('/?audit'+(state.startsWith('boss')?'&boss':state==='combat'?'&chapter=2':state.startsWith('spar')?'&spar':''),base).href);
   if(planned)await p.waitForSelector('#recovery button');
   else if(state!=='load')await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.flight);
   if(state==='ship'){
     assert.deepEqual(await p.evaluate(()=>[...boardingStops,document.querySelector('#load').dataset.stage]),['1','2','3','4','5']);
     await p.keyboard.press('e');await p.waitForFunction(()=>!preview.temple.film);
     const positions=await p.evaluate(async()=>{
       const seen=new Set();
       for(let i=0;i<9;i++){
         await new Promise(requestAnimationFrame);
         seen.add(document.querySelector('#hint').getBoundingClientRect().top);
       }
       return [...seen];
     });
     assert.equal(positions.length,1,'Winch hint flickers between frames');
   }
   if(state==='combat'){
     await p.keyboard.down('w');await p.waitForFunction(()=>preview.combat.foe);await p.keyboard.up('w');
   }
   if(state==='boss'){await p.keyboard.press('e');await p.waitForFunction(()=>preview.combat.trial)}
   if(['dock','scope','proof'].includes(state)){
    await p.evaluate(()=>{Object.assign(preview.p,{x:-1.35,y:1.76,z:94.5});preview.look(0)});
    await p.waitForFunction(()=>document.querySelector('#use').textContent.includes('관측경'));
   }
   if(['note','shiplog'].includes(state)){await p.keyboard.press('n');await p.waitForSelector('#note[open]')}
   if(['scope','proof'].includes(state)){
     await p.keyboard.press('e');await p.waitForSelector('#scope[open]');
     if(state==='proof'){
       await p.keyboard.press('f');await p.keyboard.press('e');await p.waitForSelector('#proof[open]');
     }
   }
   const session=await p.context().newCDPSession(p);
   for(const [i,[width,height]] of sizes.entries()){
     if(state==='ridge'){
       await p.evaluate(async()=>{const {ground}=await import('./src/v2/ground.js');
         Object.assign(preview.p,{x:0,y:ground(0,51),z:51,grounded:true,vx:0,vy:0,vz:0,swim:false});preview.look(0)});
     }
     await p.setViewportSize({width,height});
     if(i>=5)await session.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:false});
     if(state==='sparring'){
       await p.keyboard.press('r');
       await p.waitForFunction(()=>document.body.classList.contains('battling')&&preview.combat.hp>0);
     }
     if(flags.includes('--hearts')&&['combat','boss','sparring'].includes(state)){
       // A traveller with twelve seeds can have eight hearts. Alternate
       // the full and damaged glyphs without loading a player's record.
       await p.evaluate(i=>Object.assign(preview.combat,{max:8,hp:i%2?5:8}),i);
       await p.waitForFunction(()=>document.querySelector('#hearts').textContent.length===8);
     }
     await p.waitForTimeout(180);
     const seen=await p.evaluate(examine),name=state+'-'+width;
     assert.deepEqual(seen.view,[width,height,i>=5?2:1]);
     report.push({name,...seen});
     if(seen.problems.length){issues.push(name+': '+seen.problems.join(', '));console.log(issues.at(-1))}
     if(snap||seen.problems.length)await p.screenshot({path:path.join(out,name+'.jpg'),quality:88,scale:'css'});
   }
   await session.detach();
   if(planned){
     await p.locator('#recovery button').click();
     await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
   }
   await p.context().close();
   console.log('checked',state);
  }
 }finally{
   fs.writeFileSync(path.join(out,'layout.json'),JSON.stringify({report,issues,errors},null,2));
   await b.close();
 }
 assert.deepEqual(errors,[]);
 assert.equal(issues.length,0,'Layout issues. See '+out);
 console.log('PASS',report.length,'layouts');
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
