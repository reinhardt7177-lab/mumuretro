// Focused M1 contracts. All state preparation is in an isolated test browser.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base=process.env.AUDIT_URL||'http://127.0.0.1:5516';
const out=path.resolve(process.env.M1_OUT||'reports/2026-11-01/evidence/first-ten-minutes/contracts');
assert(!fs.existsSync(path.join(out,'report.json')),'Use a new output directory; preserve previous evidence');
fs.mkdirSync(out,{recursive:true});
const temp=path.join(root,'tmp','browser-validation','first-ten-minutes');fs.mkdirSync(temp,{recursive:true});
process.env.TEMP=temp;process.env.TMP=temp;
const {chromium}=require(path.join(process.env.AUDIT_NODE_MODULES||path.join(require('node:os').homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'),'playwright'));
const physical=process.argv.includes('--touch-controls');
const report={checks:[],errors:[],scope:physical?'actual hasTouch context, prepared winch position, native touch targets at 422x195; not a whole journey':'isolated prepared notebook/balance states and real rendered UI, not a full native-input playthrough'};
function check(name,pass,details){report.checks.push({name,pass:!!pass,details});console.log(`${pass?'PASS':'FAIL'} ${name}`);}
(async()=>{let browser;try{
  browser=await chromium.launch({executablePath:process.env.AUDIT_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
  const p=await browser.newPage({viewport:physical?{width:390,height:844}:{width:1440,height:900},isMobile:physical,hasTouch:physical});p.on('pageerror',e=>report.errors.push(e.message));
  await p.goto(base+'/?q=mid');await p.waitForFunction(()=>window.game&&document.getElementById('load').style.display==='none',null,{timeout:120000});
  await p.evaluate(()=>game.loop.stop());
  if(physical){
    await p.locator('#title .go').tap();await p.evaluate(()=>{game.loop.stop();game.dialogue.close();game.brief.hide();game.notebook.setHas(true);game.roomActor.setAt(3.1,4);game.input.setTestIntent(null);game.input.reset();for(let i=0;i<120;i++)game.step(1/60);});
    await p.setViewportSize({width:422,height:195});await p.evaluate(()=>{game.step(1/60);game.engine.render();});await p.waitForFunction(()=>game.touch.actionVisible);
    const targets=await p.evaluate(()=>{const info=id=>{const el=document.querySelector(id),r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);return{x,y,hit:hit?.id||hit?.tagName,reachable:el.contains(hit)}};return{on:game.touch.visible,jump:info('#tcJump'),action:info('#tcAct')};});
    check('active native touch jump and action targets are unobstructed',targets.on&&targets.jump.reachable&&targets.action.reachable,targets);
    await p.locator('#tcNote').tap();await p.locator('#nbX').tap();await p.evaluate(()=>{game.step(1/60);game.input.reset();});
    const guided=await p.evaluate(()=>game.questGuide.enabled);await p.touchscreen.tap(targets.jump.x,targets.jump.y);
    const jump=await p.evaluate(()=>{let peak=0;for(let i=0;i<100;i++){game.step(1/60);peak=Math.max(peak,game.roomActor.position.y);}return{peak,guideUnchanged:game.questGuide.enabled};});
    check('native jump after closing notebook works without toggling guidance',jump.peak>.3&&jump.guideUnchanged===guided,jump);
    await p.evaluate(()=>{document.querySelector('#questText').textContent='저울에서 상자를 두 개씩 비교하고 표식을 기억한 다음 번호 받침에 가벼운 순서로 놓아라.';});
    const long=await p.evaluate(()=>{const q=document.querySelector('#questGuide').getBoundingClientRect();return['#tcJump','#tcAct','#tcNote'].every(id=>{const b=document.querySelector(id),r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})&&q.right<=innerWidth;});
    check('long Korean objective preserves native touch targets',long);
    await p.touchscreen.tap(targets.action.x,targets.action.y);const recovered=await p.evaluate(()=>{for(let i=0;i<105;i++)game.step(1/60);return game.lab.starsail.recovered;});
    check('native action recovers parcel through the visible button',recovered);
    check('no browser errors',!report.errors.length,report.errors);await p.screenshot({path:path.join(out,'short-touch.png')});return;
  }
  const note=await p.evaluate(()=>{
    const n=game.notebook;n.setHas(true);n.setOpen(true);
    const first={tab:n.tab,clue:document.querySelector('#nb .body').textContent.includes('셋째 자리')};
    n.go('ask');n.setOpen(false);n.setHas(true);n.setOpen(true);const repeated=n.tab==='ask';
    const saved=n.exportState();n.setHas(false);n.setHas(true);n.importState(saved);const restored=n.tab==='ask';n.setOpen(false);
    return{first,repeated,restored};
  });
  check('first acquired notebook opens the actual navigation clue',note.first.tab==='mail'&&note.first.clue,note.first);
  check('reopening and save import preserve the chosen page',note.repeated&&note.restored,note);
  const guide=await p.evaluate(async()=>{
    const {currentQuest}=await import('/src/ui/QuestGuide.js');const {Vector3}=await import('three');
    const r=game.roomFor(game.shrines.shrines[0]);await r.ready;const d=r.gates[0].gate;d.select(3);
    const actor={position:new Vector3(0,0,3.5)},state={mode:'room',room:r,roomActor:actor,cleared:false};
    const before=JSON.stringify(d.state()),first=currentQuest(state),readOnly=before===JSON.stringify(d.state());
    d.stock[0].at=5;d.stock[1].at=6;d.update(.5);const seen=d.comparisonSeen===true;
    d.stock[0].at=-1;d.stock[1].at=-1;d.sync();const after=currentQuest(state);
    const saved=d.state();d.restore(saved);const saveCompatible=d.valid(saved);
    d.select(4);const reset=d.comparisonSeen===false;d.select(3);
    return{first:{id:first.id,z:first.target?.z,text:first.text},after:{id:after.id,z:after.target?.z,text:after.text},readOnly,seen,reset,saveCompatible};
  });
  check('first puzzle guide points to comparing rather than the entry pedestal',guide.first.z<=-.5,guide.first);
  check('observed comparison advances guide to answer area without solving',guide.seen&&guide.after.z<=-7&&guide.after.id!==guide.first.id,guide);
  check('difficulty selection resets observation and existing save shape stays valid',guide.reset&&guide.saveCompatible&&guide.readOnly,guide);
  // Run the actual UI in lab mode. No personal progress or old proof is touched.
  await p.locator('#title .go').click();await p.evaluate(()=>{game.loop.stop();game.dialogue.close();game.input.reset();game.step(1/60);game.engine.render();});
  // The last two CSS viewports also cover desktop 200% zoom reflow sizes.
  for(const touch of[false,true])for(const size of[{width:390,height:844},{width:844,height:390},{width:1024,height:768},{width:1440,height:900},{width:720,height:450},{width:422,height:195}]){
    await p.setViewportSize(size);await p.evaluate(()=>{game.step(1/60);game.engine.render();});
    await p.evaluate(touch=>document.body.classList.toggle('touch-mode',touch),touch);
    const q=await p.evaluate(()=>{const el=document.querySelector('#questGuide'),r=el.getBoundingClientRect(),n=document.querySelector('#tcNote').getBoundingClientRect();return{font:parseFloat(getComputedStyle(el).fontSize),x:r.x,right:r.right,bottom:r.bottom,noteWidth:n.width,noteHeight:n.height,overlapsNote:r.left<n.right&&r.right>n.left&&r.top<n.bottom&&r.bottom>n.top,overflow:document.documentElement.scrollWidth>innerWidth};});
    check(`readable quest and targets ${touch?'touch':'pc'} ${size.width}x${size.height}`,q.font>=18&&q.x>=0&&q.right<=size.width+1&&!q.overflow&&!q.overlapsNote&&q.noteWidth>=44&&q.noteHeight>=44,q);
    await p.locator('#tcNote').click();
    const n=await p.evaluate(()=>{const rect=el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};const page=document.querySelector('#nb .page'),body=document.querySelector('#nb .body');return{close:rect(document.querySelector('#nbX')),page:rect(page),bodyHeight:body.clientHeight,pageOverflow:getComputedStyle(page).overflowY,pageScroll:page.scrollHeight>page.clientHeight,tabs:[...document.querySelectorAll('#nb .tab')].map(rect),font:parseFloat(getComputedStyle(document.querySelector('#nb .said')||document.querySelector('#nb .qa')).fontSize)};});
    check(`notebook close and tabs are touch-sized ${touch?'touch':'pc'} ${size.width}x${size.height}`,n.close.width>=44&&n.close.height>=44&&n.tabs.every(t=>t.width>=44&&t.height>=44)&&n.page.x>=0&&n.page.right<=size.width+1&&n.page.y>=0&&n.page.bottom<=size.height+1,n);
    check(`notebook content remains reachable ${touch?'touch':'pc'} ${size.width}x${size.height}`,n.bodyHeight>=40||n.pageScroll&&['auto','scroll'].includes(n.pageOverflow),n);
    await p.screenshot({path:path.join(out,`notebook-${touch?'touch':'pc'}-${size.width}.png`)});await p.locator('#nbX').click();
  }
  check('no browser errors',!report.errors.length,report.errors);
}catch(e){report.failure=e.stack;console.error(e.message);}finally{
  await browser?.close();report.pass=!report.failure&&report.checks.length===(physical?5:42)&&report.checks.every(c=>c.pass);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(!report.pass)process.exitCode=1;
}})();
