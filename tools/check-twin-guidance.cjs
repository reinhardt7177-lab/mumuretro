// Isolated second-room contracts. Never calls historical capture tools.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),run=process.argv[2];
assert(run&&/^[a-z0-9-]+$/.test(run),'Supply a fresh simple run name');
const parent=path.join(root,'reports','2026-11-01','evidence','twin-guidance');
const out=path.join(parent,run);
assert(path.dirname(out)===parent&&!fs.existsSync(out),'Refuse existing or escaped output');
fs.mkdirSync(parent,{recursive:true});fs.mkdirSync(out);
const temp=path.join(root,'tmp','browser-validation','twin-guidance');fs.mkdirSync(temp,{recursive:true});
process.env.TEMP=temp;process.env.TMP=temp;
const {chromium}=require(path.join(require('node:os').homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
 const report={checks:[],errors:[],scope:'Prepared first-room completion; second-room contracts and controller actions in isolated Edge. No student, LAN or full-game claim.'};
report.diskAssets=process.argv.includes('--disk-assets');
report.sourceHashes=Object.fromEntries(['src/ui/QuestGuide.js','src/shrine/BalanceTrials.js'].map(f=>[f,createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')]));
report.assetHashes={};
function check(name,pass,details){report.checks.push({name,pass:!!pass,details});console.log(`${pass?'PASS':'FAIL'} ${name}`);}
(async()=>{let browser,p;try{
 browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const context=await browser.newContext(process.argv.includes('--ui-only')?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
 await installAssetRoute(context);
 p=await context.newPage();p.on('pageerror',e=>report.errors.push(e.message));
 report.network=[];p.on('requestfailed',r=>report.network.push({url:r.url(),failure:r.failure()}));
 const pending=new Set();p.on('request',r=>pending.add(r.url()));p.on('requestfinished',r=>pending.delete(r.url()));p.on('requestfailed',r=>pending.delete(r.url()));
 report.console=[];p.on('console',m=>{if(['error','warning'].includes(m.type()))report.console.push(m.text());});
 p.on('close',()=>{report.pending=[...pending];});
 await p.goto((process.env.AUDIT_URL||'http://127.0.0.1:5516')+'/?q=mid');
 await p.waitForFunction(()=>window.game&&document.querySelector('#load').style.display==='none',null,{timeout:120000});
 await p.evaluate(()=>game.loop.stop());
 const cases=await p.evaluate(async()=>{
  const {currentQuest}=await import('/src/ui/QuestGuide.js'),{Vector3}=await import('three');
  const r=game.roomFor(game.shrines.shrines[0]);await r.ready;
  const order=r.gates[0],twin=r.gates[1],d=twin.gate;
  order.gate.select(3);order.gate.restore({at:[0,1,2,-1,-1],count:3,layout:2,solved:true});order.solved=true;
  const actor={position:new Vector3(0,0,-22)},g={mode:'room',room:r,roomActor:actor,cleared:false};
  const set=at=>{d.restore({at,solved:false});twin.solved=false;};
  const snap=()=>{const q=currentQuest(g);return{id:q.id,text:q.text,hint:q.hint,target:q.target?.toArray()};};
  set([-1,-1,-1,-1]);const before=JSON.stringify(d.state()),empty={q:snap(),prompt:d.prompt(actor.position)};
  const readOnly=before===JSON.stringify(d.state());
  set([-2,-1,-1,-1]);const carry=snap();const nearest=Math.min(...d.cells.map(c=>Math.hypot(c.x-actor.position.x,c.z+1.2-actor.position.z)));
  const distance=Math.hypot(carry.target[0]-actor.position.x,carry.target[2]-actor.position.z);
  set([0,1,2,3]);const wrong={q:snap(),prompt:d.prompt(actor.position)};
  set([0,2,3,1]);d.check();twin.solved=d.solved;const solved={q:snap(),valid:d.valid(d.state()),state:d.state()};
  actor.position.z=-35;const next=snap();
  set([-2,0,2,-1]);actor.position.set(3,0,-24);const partial={q:snap(),prompt:d.prompt(actor.position)};
  const valid=d.valid(d.state()),keys=Object.keys(d.progressCodec.capture()).sort();
  const near=d.cells.find((c,i)=>!d.stock.some(b=>b.at===i));const action=d.prompt(new Vector3(near.x,0,near.z+1.2));
  order.solved=false;order.gate.restart();actor.position.z=3;const first=snap();
  return{empty,carry,nearest,distance,wrong,solved,next,partial,valid,keys,action,readOnly,first};
 });
 check('empty pans explain two slots each; level alone is not completion',/왼쪽 0\/2/.test(cases.empty.prompt)&&/오른쪽 0\/2/.test(cases.empty.prompt)&&!cases.empty.q.id.includes('exit'),cases.empty);
 check('carried box guide reaches nearest empty slot rather than room entry',cases.carry.id==='balance-twin-place'&&Math.abs(cases.distance-cases.nearest)<.001&&cases.carry.target[2]<-24,cases.carry);
 check('four filled unequal slots explain tilt and allow re-picking',cases.wrong.q.id==='balance-twin-retry'&&/다시/.test(cases.wrong.q.hint)&&/오른쪽.*무겁/.test(cases.wrong.prompt),cases.wrong);
 check('solved room points through its open door',cases.solved.q.id==='balance-twin-exit'&&cases.solved.q.target[2]<-32&&cases.solved.valid,cases.solved);
 check('crossing second door resumes final-room guidance',cases.next.id==='balance-final',cases.next);
 check('held box does not count as an occupied slot',/왼쪽 1\/2/.test(cases.partial.q.text)&&/오른쪽 1\/2/.test(cases.partial.q.text),cases.partial);
 check('nearby placement keeps E action prefix and save codec unchanged',/^E\s/.test(cases.action)&&cases.valid&&cases.keys.join(',')==='fields,version'&&cases.readOnly,cases);
 check('first-room comparison guide remains available',cases.first.id==='balance-compare',cases.first);
 if(process.argv.includes('--play')||process.argv.includes('--ui-only'))await play(p,browser,check,out);
 check('no browser exceptions',report.errors.length===0,report.errors);
 }catch(e){report.failure=e.stack;console.error(e.stack);if(p)report.page=await p.evaluate(()=>({ready:!!window.game,load:document.querySelector('#load')?.outerHTML,body:document.body.innerText.slice(0,800)})).catch(()=>null);}finally{
  await browser?.close();report.pass=!report.failure&&report.checks.length>0&&report.checks.every(c=>c.pass);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(!report.pass)process.exitCode=1;
 }
})();
async function installAssetRoute(context){
 if(!report.diskAssets)return;
 await context.route('**/assets/**',async route=>{
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(route.request().url()).pathname));
  assert(file.startsWith(root+path.sep+'assets'+path.sep));
  const types={'.glb':'model/gltf-binary','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.ogg':'audio/ogg','.mp3':'audio/mpeg','.css':'text/css','.webp':'image/webp'};
  try{const body=await fs.promises.readFile(file);report.assetHashes[path.relative(root,file).replaceAll('\\','/')]=createHash('sha256').update(body).digest('hex');await route.fulfill({status:200,contentType:types[path.extname(file)]||'application/octet-stream',body});}catch(e){await route.abort();}
 });
}
async function play(p,browser,check,out){
 async function setup(page,touch){
  if(touch){await page.goto((process.env.AUDIT_URL||'http://127.0.0.1:5516')+'/?q=mid');await page.waitForFunction(()=>window.game&&document.querySelector('#load').style.display==='none',null,{timeout:120000});}
  await page.evaluate(()=>{game.loop.stop();document.querySelector('#title .go').click();});
  await page.evaluate(async()=>{
   // Navigation completion is prepared, not claimed as part of this room journey.
   const {PORTAL_CODE}=await import('/src/world/Lab.js');
   if(!game.lab.importState({...game.lab.exportState(),parcelRecovered:true,dials:PORTAL_CODE,hasNote:true,read:true,open:true}))throw Error('Invalid navigation fixture');game.notebook.setHas(true);
   const r=game.roomFor(game.shrines.shrines[0]);await r.ready;await r.balanceArt?.ready;game.enterShrine(game.shrines.shrines[0]);
   const o=r.gates[0];o.gate.restore({at:[0,1,2,-1,-1],count:3,layout:2,solved:true});o.solved=true;r.dungeon.openDoor('r1');
   r.gates[1].gate.restart();r.gates[1].solved=false;
   game.dialogue.close();game.brief.hide();game.roomActor.setAt(0,-22.5);game.input.setTestIntent(null);game.input.reset();
   for(let i=0;i<240;i++){game.step(1/60);game.brief.hide();}game.engine.render();
  });
 }
 async function walk(page,x,z){return page.evaluate(({x,z})=>{
  const a=game.roomActor;let frames=0;
  for(;frames<420;frames++){
   if(Math.hypot(x-a.position.x,z-a.position.z)<.12)break;
   // Room brief dismissal is fixture automation, not a player comprehension test.
   game.brief.hide();a.camYaw=Math.atan2(-(x-a.position.x),-(z-a.position.z));
   game.input.setTestIntent({y:1,run:false});game.step(1/60);
  }
  game.input.setTestIntent(null);game.input.reset();game.step(1/60);game.engine.render();
  return{frames,position:a.position.toArray(),distance:Math.hypot(x-a.position.x,z-a.position.z)};
 },{x,z});}
 async function action(page,touch){
  await page.evaluate(()=>{game.input.setTestIntent(null);game.input.reset();game.step(1/60);});
  if(touch){await page.locator('#tcAct').tap();await page.evaluate(()=>game.step(1/60));}
  else{await page.keyboard.down('e');await page.evaluate(()=>game.step(1/60));await page.keyboard.up('e');}
  await page.evaluate(()=>{game.input.reset();for(let i=0;i<3;i++)game.step(1/60);game.engine.render();});
 }
 async function journey(page,touch){
  await setup(page,touch);const mode=touch?'touch':'pc';
  const layout=[0,1,2,3],moves=[];
  for(let i=0;i<4;i++){
   const home=await page.evaluate(i=>game.room.gates[1].gate.stock[i].home.toArray(),i);
   moves.push(await walk(page,home[0],-22.5));moves.push(await walk(page,home[0],home[2]-1.2));
   await action(page,touch);
   const held=await page.evaluate(()=>game.room.gates[1].gate.held);
   assert.equal(held,i,`${mode} pickup ${i}`);
   const cell=await page.evaluate(i=>{const c=game.room.gates[1].gate.cells[i];return{x:c.x,z:c.z};},layout[i]);
   moves.push(await walk(page,home[0],-23));moves.push(await walk(page,cell.x,-23));moves.push(await walk(page,cell.x,cell.z+1.2));
   await action(page,touch);
   const placed=await page.evaluate(i=>({held:game.room.gates[1].gate.held,at:game.room.gates[1].gate.stock[i].at}),i);
   assert.equal(placed.held,null,`${mode} place ${i}`);assert.equal(placed.at,layout[i]);
   moves.push(await walk(page,cell.x,-23));
  }
  const wrong=await page.evaluate(()=>({solved:game.room.gates[1].solved,id:game.questGuide.current?.id}));
  check(`${mode} unequal full layout stays closed and offers retry`,!wrong.solved&&wrong.id==='balance-twin-retry',wrong);
  // Retrieve a placed box, return it, move another into its slot, then refill.
  const cells=await page.evaluate(()=>game.room.gates[1].gate.cells.map(c=>({x:c.x,z:c.z})));
  moves.push(await walk(page,cells[1].x,-23));moves.push(await walk(page,cells[1].x,cells[1].z+1.2));await action(page,touch);
  check(`${mode} incorrect placed box can be picked up again`,await page.evaluate(()=>game.room.gates[1].gate.held===1));
  moves.push(await walk(page,cells[1].x,-23));await action(page,touch);
  moves.push(await walk(page,cells[3].x,-23));moves.push(await walk(page,cells[3].x,cells[3].z+1.2));await action(page,touch);
  moves.push(await walk(page,cells[3].x,-23));moves.push(await walk(page,cells[1].x,-23));
  let target=await page.evaluate(()=>game.questGuide.current.target.toArray());moves.push(await walk(page,target[0],target[2]));await action(page,touch);
  moves.push(await walk(page,cells[1].x,-23));const home=await page.evaluate(()=>game.room.gates[1].gate.stock[1].home.toArray());
  moves.push(await walk(page,home[0],-23));moves.push(await walk(page,home[0],home[2]-1.2));await action(page,touch);
  moves.push(await walk(page,home[0],-23));moves.push(await walk(page,cells[3].x,-23));
  target=await page.evaluate(()=>game.questGuide.current.target.toArray());moves.push(await walk(page,target[0],target[2]));await action(page,touch);
  check(`${mode} walks with collision and uses real E/touch pickup and placement`,moves.every(m=>m.distance<.13),moves);
  const done=await page.evaluate(()=>({gate:game.room.gates[1].solved,device:game.room.gates[1].gate.solved,quest:game.questGuide.current?.id}));
  check(`${mode} normal interaction opens the second door`,done.gate&&done.device&&done.quest==='balance-twin-exit',done);
  await page.screenshot({path:path.join(out,mode+'-solved.png')});
  // The scale's central pedestal is a real obstacle, so use the aisle beside it.
  await walk(page,1.15,-23);await walk(page,1.15,-30);await walk(page,0,-30);const exit=await walk(page,0,-35);
  check(`${mode} crosses the actual second doorway`,exit.distance<.13,exit);
  const saved=await page.evaluate(()=>{game.brief.hide();game.save(true);return{at:game.room.gates[1].gate.state(),key:localStorage.getItem('mumuplanet.progress.v1')};});
  await page.reload();await page.waitForFunction(()=>window.game&&document.querySelector('#load').style.display==='none',null,{timeout:120000});
  await page.evaluate(()=>{game.loop.stop();document.querySelector('#title .go').click();game.dialogue.close();game.brief.hide();game.step(1/60);});
  const restored=await page.evaluate(()=>({mode:game.mode,at:game.room?.gates[1].gate.state(),solved:game.room?.gates[1].solved}));
  check(`${mode} isolated save reload keeps balanced boxes and gate`,!!saved.key&&restored.mode==='room'&&restored.solved&&JSON.stringify(saved.at)===JSON.stringify(restored.at),restored);
 }
 let touch;
 if(process.argv.includes('--ui-only')){touch=p;await setup(touch,false);}
 else{
  await journey(p,false);await p.close();
  const touchContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await installAssetRoute(touchContext);
  touch=await touchContext.newPage();touch.on('pageerror',e=>report.errors.push(e.message));await journey(touch,true);
 }
 for(const size of[{width:390,height:844},{width:844,height:390},{width:1024,height:768},{width:1440,height:900},{width:422,height:195}]){
  await touch.setViewportSize(size);await touch.evaluate(()=>{game.roomActor.setAt(0,-22);game.room.gates[1].gate.restart();game.room.gates[1].solved=false;game.brief.hide();game.step(1/60);game.engine.render();});
  await touch.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await Promise.all(document.getAnimations().filter(a=>a.constructor.name==='CSSTransition').map(a=>a.finished.catch(()=>{})));});
  await touch.evaluate(()=>{game.step(1/60);game.engine.render();});
  const bounds=await touch.evaluate(()=>{const e=document.querySelector('#questGuide'),r=e.getBoundingClientRect();return{font:parseFloat(getComputedStyle(e).fontSize),left:r.left,right:r.right,bottom:r.bottom,overflow:document.documentElement.scrollWidth>innerWidth};});
  check(`quest fits ${size.width}x${size.height}`,bounds.font>=18&&bounds.left>=0&&bounds.right<=size.width+1&&bounds.bottom<=size.height&&!bounds.overflow,bounds);
  const prompt=await touch.evaluate(()=>{const r=document.querySelector('#prompt').getBoundingClientRect(),j=document.querySelector('#tcJump').getBoundingClientRect();return{left:r.left,right:r.right,bottom:r.bottom,jumpOverlap:r.left<j.right&&r.right>j.left&&r.top<j.bottom&&r.bottom>j.top};});
  check(`idle feedback remains onscreen ${size.width}x${size.height}`,prompt.left>=0&&prompt.right<=size.width+1&&prompt.bottom<=size.height,prompt);
  check(`idle feedback does not run behind jump ${size.width}x${size.height}`,!prompt.jumpOverlap,prompt);
  await touch.screenshot({path:path.join(out,`touch-${size.width}x${size.height}.png`)});
 }
 await touch.evaluate(()=>{const d=game.room.gates[1].gate;game.roomActor.setAt(d.stock[0].home.x,d.stock[0].home.z-1.2);game.step(1/60);game.engine.render();});
 const hits=await touch.evaluate(()=>['#tcAct','#tcJump','#tcNote'].map(id=>{const e=document.querySelector(id),r=e.getBoundingClientRect();return{id,visible:!e.hidden,w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};}));
 check('active action, jump and notebook remain reachable in short touch viewport',hits.every(h=>h.visible&&h.w>=44&&h.h>=44&&h.hit),hits);
 await action(touch,true);const held=await touch.evaluate(()=>game.room.gates[1].gate.held);
 check('short touch action actually picks up box',held===0,{held});
 await touch.close();
}
