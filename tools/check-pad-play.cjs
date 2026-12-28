// Browser validation with a virtual Standard Gamepad. --audit exposes
// observations only. No resetting or teleporting the player between actions.
const {chromium}=require('playwright');
const {virtualPad}=require('./pad-fixture.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve(__dirname,'../tmp/pad-'+Date.now());
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
async function run(){
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const errors=[];
 let p,c;
 const snap=n=>p.screenshot({path:path.join(out,n+'.jpg'),quality:92,scale:'css'});
 try{
   c=await b.newContext({viewport:{width:1280,height:720},serviceWorkers:'block'});
   p=await c.newPage();
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await p.route('**/counter.js',r=>r.fulfill({body:''}));
   const key='mumuplanet.journey.v2';
   await p.addInitScript(k=>{
     const coast={landed:true,kit:false,life:2,cleared:[true,false,false],ternSeal:true,postcards:['mill']};
     if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:1,coast,inside:false,door:null,expedition:null}));
   },key);
   const pad=await virtualPad(p);
   const ready=async url=>{
     p.setDefaultTimeout(65000);
     await p.goto(base+'/?audit'+url);
     await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
     await p.waitForTimeout(526);p.setDefaultTimeout(8600);
   };
   const inPad=()=>p.evaluate(()=>document.body.classList.contains('playing-pad'));
   const held=()=>p.waitForFunction(()=>preview.combat.arm.holding==='spell');
   const unspent=async()=>{
     await p.waitForTimeout(408);
     const v=await p.evaluate(()=>[preview.combat.arm.holding,preview.combat.spell,!!preview.combat.shot,preview.combat.foe?.hp]);
     assert.deepEqual(v,[null,0,false,9]);
   };
   const home=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
   await ready('&spar=arsenal');
   assert(!await inPad());
   const written=await home();
   await pad.tap('l');await p.waitForFunction(()=>location.search.includes('spar=sword'));
   await pad.tap('next');await p.waitForFunction(()=>location.search.includes('spar=arsenal'));
   assert(await inPad());assert.match(await p.innerText('#use'),/Y/);
   await pad.tap('e');
   await p.waitForFunction(()=>!document.querySelector('#fight').hidden);
   assert.match(await p.innerText('#strike'),/X/);assert.match(await p.innerText('#spell'),/RB/);
   await pad.down('aim');
   assert(await p.evaluate(()=>preview.combat.arm.sighting));
   await pad.down('g');await p.waitForFunction(()=>preview.combat.arm.stars===3);
   await pad.up('g');await pad.up('aim');
   await pad.down('i');await held();await pad.tap('n');
   assert(await p.evaluate(()=>document.querySelector('#note').open));
   await pad.up('i');await pad.tap('k');await unspent();
   await pad.down('i');await held();await pad.connect(false);
   await pad.up('i');assert(!await inPad());await unspent();
   await pad.connect(true);await pad.down('i');await held();
   await pad.tap('k');await pad.up('i');await unspent();
   await p.keyboard.press('f');assert(!await inPad());
   await p.waitForFunction(()=>document.querySelector('#gun span').textContent.startsWith('G'));
   await pad.tap('f');assert(await inPad());
   assert.deepEqual(await home(),written);
   console.log('PASS 패드 종목 변경, LT+RT, 마법 모으기 중 수첩·연결 해제·회피, 키보드 전환, 저장 격리');
   await ready('');
   if(await p.evaluate(()=>!!preview.film))await pad.tap('e');
   await p.waitForFunction(()=>!preview.film);
   await pad.tap('m');
   async function reach(selector,limit=90){
     for(let i=0;i<limit;i++){
       if(await p.evaluate(s=>document.activeElement.matches(s),selector))return;
       await pad.tap(13);
     }
     throw Error('초점을 옮기지 못함 '+selector);
   }
   await reach('#ink [data-gate=tern]');await snap('chart');
   await pad.tap('space');
   await p.waitForFunction(()=>preview.scene.getObjectByName('걸어서 가는 금빛 길')?.visible);
   await p.waitForTimeout(312);
   await pad.down('f');await pad.down('w');
   await p.waitForFunction(()=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes('돛새'),null,{timeout:21000});
   await pad.up('w');await pad.up('f');
   await pad.tap('e');await p.waitForSelector('#chat[open]');
   await pad.tap(15);await p.waitForTimeout(210);await snap('chat');
   assert.match(await p.evaluate(()=>document.activeElement.textContent),/역풍/);
   await pad.tap('space');await p.waitForFunction(()=>preview.combat.fencer.express);
   await p.waitForTimeout(360);await snap('play');
   await pad.tap('n');await p.waitForSelector('#note[open]');
   await reach('#retreat');await pad.tap(0);
   await p.waitForFunction(()=>!preview.combat.fencer.active);
   await p.waitForTimeout(162);
   const {coast}=await home();
   assert.equal(coast.life,2);assert(coast.ternSeal&&!coast.expressSeal);
   assert(coast.postcards.includes('mill'));
   console.log('PASS 패드 지도 설정 → 스틱과 RS로 걷기 → 상급 선택 → 기권과 기존 소인 복원');
   const report=await pad.read();
   fs.writeFileSync(path.join(out,'controller.json'),JSON.stringify({report,errors}));
   assert.deepEqual(errors,[]);
 }catch(err){
   console.error(errors,await p?.evaluate(()=>[location.search,document.activeElement?.id,document.body.className,...['use','tell','hint'].map(id=>document.getElementById(id)?.textContent)]).catch(()=>{}));
   await snap('failure').catch(()=>{});throw err;
 }finally{try{await c?.close()}finally{await b.close()}}
}
run().catch(e=>{console.error(e);process.exitCode=1});
