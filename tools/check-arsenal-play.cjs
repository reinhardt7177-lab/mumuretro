// Local Chrome only. Drive the ordinary training URL with real controls.
// The assertions observe the same HUD as a player and never inject combat state.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {short,film,encode,effects}=require('./play-film.cjs');
const flags=new Set(process.argv.slice(2)),quick=flags.has('--quick');
const [width,height]=(process.env.VIEWPORT||'1280x720').split('x').map(Number);
const touch=flags.has('--touch'),mouse=flags.has('--mouse'),record=flags.has('--record');
const out=path.resolve(__dirname,'../tmp/arsenal-'+Date.now());
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const keys={use:'e',gun:'g',spell:'i',strike:'j',dodge:'k',bow:'l',quest:'f'};
async function run(){
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 let context,p,finish;
 const errors=[];
 try{
   context=await b.newContext({viewport:{width,height},hasTouch:touch,deviceScaleFactor:Number(process.env.DPR||1),
     reducedMotion:flags.has('--reduce')?'reduce':'no-preference',serviceWorkers:'block'});
   p=await context.newPage();
   const mix=record?await effects(p,out):null;
   const cd=await context.newCDPSession(p);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   if(flags.has('--fallback'))for(const f of ['landscape.wasm','armory.glb','armory.bin','arsenal-fx.mp3'])await p.route('**/'+f,r=>r.fulfill({body:'fallback',contentType:'application/octet-stream'}));
   await p.addInitScript(()=>{
     const saves=['mumuplanet.journey.v2','mumuplanet.progress.v1','mumuplanet.progress.v2'];
     for(const k of saves)localStorage.setItem(k,JSON.stringify({untouched:k}));
     window.intact=()=>saves.every(k=>localStorage.getItem(k)===JSON.stringify({untouched:k}));
   });
   const shot=tag=>p.screenshot({path:path.join(out,tag+'.jpg'),quality:94,scale:'css'});
   const ready=()=>p.waitForFunction(hp=>!document.querySelector('#fight').hidden&&document.querySelector('#enemy').value===hp,quick?7:12,{timeout:5400});
   const waitClass=name=>p.waitForFunction(name=>document.querySelector('#fight').classList.contains(name),name,{timeout:4300});
   const win=()=>p.waitForFunction(()=>document.querySelector('#goal').textContent.includes('승리'),null,{timeout:6500});
   const points=new Map(),positions=new Map();
   async function position(id){
     const box=await p.locator('#'+id).boundingBox();assert(box,'missing '+id);
     positions.set(id,{x:box.x+box.width/2,y:box.y+box.height/2,id:Object.keys(keys).indexOf(id)+1});
   }
   async function down(id){
     if(mouse&&id==='gun'){
       await p.mouse.move(width*.53,height*.4);await p.mouse.down({button:'right'});await p.mouse.down({button:'left'});return;
     }
     if(!touch)return p.keyboard.down(keys[id]);
     if(!positions.has(id))await position(id);
     points.set(id,positions.get(id));
     await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...points.values()]});
   }
   async function up(id){
     if(mouse&&id==='gun'){
       await p.mouse.up({button:'left'});await p.mouse.up({button:'right'});return;
     }
     if(!touch)return p.keyboard.up(keys[id]);
     points.delete(id);
     await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[positions.get(id)]});
   }
   const tap=async id=>{await down(id);await up(id)};
   const start=async()=>{
     if(touch)await position('use');
     await tap('use');await ready();
     if(touch)await Promise.all(['gun','strike','spell','dodge','bow'].map(position));
   };
   p.setDefaultTimeout(72000);
   await p.goto(base+'/?spar='+(quick?'quick':'arsenal')+(flags.has('--pilot')?'&pilot':'')+(flags.has('--inspect')?'&audit':''));
   await p.waitForFunction(()=>document.querySelector('#load').hidden);
   await p.waitForTimeout(700);
   assert.match(await p.innerText('#use'),quick?/빠른 장전 시작/:/무기 연습 시작/);
   await shot('ready');
   await p.evaluate(()=>{
     const d=window.recordFight={frames:[],states:[],inputs:[],petals:[],flight:[],active:true};
     const flower=window.preview?.scene.getObjectByName('여섯잎 별꽃');
     const el=id=>document.getElementById(id);
     const state=()=>{
       const m=el('fight');
       return [m.hidden?'off':m.dataset.timing,m.className,el('gun').dataset.rounds,el('enemy').value,
         el('tell').textContent,el('hearts').textContent,el('goal').textContent];
     };
     let last;
     for(const n of ['pointerdown','pointerup','click','keydown','keyup','mousedown','mouseup'])
       addEventListener(n,e=>d.inputs.push([performance.now(),n,e.code||e.target.id,...state()]),true);
     const tick=t=>{
       if(!d.active)return;
       const s=state(),str=s.join('|');
       if(flower?.visible){
         const a=preview.combat;
         if(a.shot||a.barrier)d.flight.push([t,a.shot?.t,a.shot?.last?.toArray?.(),a.foe?.x,a.foe?.y,a.foe?.z,!!a.barrier]);
         d.petals.push([t,a.shot?.t??-1,a.shot?.duration??0,flower.uuid,...flower.position.toArray(),
           flower.scale.x,flower.children[0].rotation.x,flower.children[0].rotation.z,
           a.shot?.last?flower.position.distanceTo(a.shot.last):-1]);
       }
       if(last!==str){d.states.push([performance.now(),...s]);last=str}
       d.frames.push([t,el('view').width,el('view').height]);requestAnimationFrame(tick);
     };
     requestAnimationFrame(tick);
   });
   if(record)await mix.begin();
   if(record||flags.has('--images'))finish=await film(cd,out,width,height);
   if(record)await p.waitForTimeout(950);
   await start();
   if(flags.has('--study')){
     await p.waitForTimeout(3200);
     assert.equal(await p.innerText('#hearts'),'♥♥♥♥♥');
     assert.equal(await p.locator('#fight').getAttribute('data-timing'),'idle');
     await shot('stance');
   }else await p.waitForTimeout(record?384:143);
   await down('gun');await waitClass('marked');await up('gun');
   if(quick){
     await waitClass('quick');
     await down('gun');await win();await up('gun');
     await p.waitForTimeout(record?1287:540);
     assert((await p.innerText('#hint')).includes('빠른 장전 성공!'));
   }else{
     assert.equal(await p.evaluate(()=>document.getElementById('enemy').value),9);
     await p.waitForTimeout(75);
     await down('spell');await waitClass('primed');await up('spell');await win();
     await p.waitForTimeout(record?1300:470);
   }
   if(flags.has('--again')){
     await start();await p.waitForTimeout(214);
     await down('gun');await waitClass('marked');await up('gun');
     await p.waitForTimeout(84);await tap('strike');
     const beat=hp=>p.waitForFunction(hp=>document.querySelector('#fight').classList.contains('accent')
       &&hp.includes(document.querySelector('#enemy').value),hp,{timeout:3200});
     // Read the struck target's health too. The previous accent can still be
     // painted on screen until the next frame after the input was queued.
     await beat([6]);await tap('strike');
     await beat([2,3]);await tap('strike');await win();
     await p.waitForTimeout(record?1350:470);
   }
   const data=await p.evaluate(()=>{recordFight.active=false;return {...recordFight,intact:intact(),preview:!!window.preview}});
   if(record){
     const sound=await mix.end();
     if(!flags.has('--fallback'))assert(sound.starts.length>=4,'Missing weapon samples');
   }
   const capture=finish&&await finish();finish=null;
   await shot('won');
   const summary={width,height,touch,mouse,capture,actions:data.states.map(([at,tag,kind,rounds,hp,hint])=>[Math.round(at-data.states[0][0]),tag,kind,rounds,hp,hint]).slice(0,35),
     pacing:short(data.frames.slice(1).map(([t],i)=>t-data.frames[i][0]).filter(x=>x>0))};
   fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({summary,...data}));
   console.log(JSON.stringify(summary));
   if(touch){
     // The last touch must not land on a different control after a win.
     const clicks=data.inputs.filter(s=>s[1]==='click'&&s[2]==='use');
     assert.equal(clicks.length,flags.has('--again')?2:1,'연습 시작 단추가 중복으로 눌렸다');
     assert((await p.innerText('#goal')).includes('승리'));
   }
   assert(data.intact);assert.equal(data.preview,flags.has('--inspect'));assert.deepEqual(errors,[]);
   if(data.preview&&!quick){
     const flight=data.petals.filter(s=>s[1]>=0);
     assert.equal(new Set(data.petals.map(s=>s[3])).size,1,'발사 직전에 별꽃을 바꿨다');
     assert(flight.length>=3,'별꽃이 날아가는 모습이 없다');
     const gaps=flight.filter(s=>s[1]>0).map(s=>s[10]);
     assert(gaps.length&&gaps.every(gap=>gap>=0&&gap<.001),'별꽃이 판정에서 벗어났다 '+JSON.stringify(gaps));
     console.log('별꽃 궤적과 판정 최대 간격',Math.max(...gaps));
     const tilt=flight.map(s=>s[8]);
     assert(Math.min(...tilt)<-.75&&tilt.at(-1)>-.45,'꽃잎이 닫혔다가 열려야 한다');
     for(const row of data.petals)assert(row.slice(4).every(Number.isFinite));
     console.log('PASS 별꽃 경첩',data.petals.length,'중 비행',flight.length);
   }
   if(quick){
     assert(data.states.some(([,t,c,r,hp])=>t!=='off'&&c.includes('quick')&&hp===4));
     assert(data.states.some(([,t,c,r,hp])=>t!=='off'&&r==='2'&&hp===2),'두 배 위력');
     assert(!data.states.some(([,t,c,r,hp])=>t!=='off'&&hp===3),'느린 장전');
   }else assert(data.states.some(([,t,c,r,hp])=>t!=='off'&&c.includes('primed')&&hp===9));
   // The warm-up HUD contains eight sample hearts before the first fight.
   const live=data.states.filter(s=>s[1]!=='off');
   assert(live.length>0&&live.every(s=>s[6]==='♥♥♥♥♥')&&data.states.at(-1)[6]==='♥♥♥♥♥','took damage during combo');
   if(flags.has('--again'))assert(data.states.some(([,t,c,r,hp,hint])=>hint==='별무늬 폭발!'));
   if(flags.has('--reload')){
     await start();await down('gun');await waitClass('marked');await up('gun');
     await p.waitForTimeout(590);await shot('reload');
     await p.waitForFunction(()=>document.querySelector('#gun').dataset.rounds==='3');
     assert.equal(await p.evaluate(()=>document.getElementById('enemy').value),9);
     await p.keyboard.press('r');await ready();
   }
   if(flags.has('--interrupt')){
     // Retrying a reload drill is already a new bout. E would swing the blade.
     if(!flags.has('--reload'))await start();
     await down('spell');await waitClass('gathering');
     await p.keyboard.press('n');await up('spell');
     await p.locator('#note').waitFor({state:'visible'});
     await p.keyboard.press('n');await p.waitForTimeout(650);
     assert(await p.locator('#spell').isEnabled());
     assert.equal(await p.locator('#enemy').evaluate(e=>e.value),12);
     await p.keyboard.press('r');await ready();
     await tap('gun');await p.waitForTimeout(705);
     assert.equal(await p.locator('#enemy').evaluate(e=>e.value),11);
     await down('spell');await waitClass('gathering');await tap('dodge');await up('spell');
     await p.waitForTimeout(562);
     assert(await p.locator('#spell').isEnabled());
     assert.equal(await p.locator('#enemy').evaluate(e=>e.value),11);
     assert(await p.evaluate(()=>intact()));assert.deepEqual(errors,[]);
   }
   console.log(quick?'PASS 별총 3발 → 속사 → 타격 2 + 1 + 1':'PASS 별총 3발 → 별꽃 만개 · 훈련 저장 격리'+(flags.has('--again')?' · 검 연격':'')+(flags.has('--interrupt')?' · 수첩/회피 취소':''));
 }catch(e){
   const failure=await p?.evaluate(()=>window.recordFight).catch(()=>{});
   if(failure)fs.writeFileSync(path.join(out,'diagnostic.json'),JSON.stringify(failure));
   console.error(errors,await p?.evaluate(()=>({states:window.recordFight?.states.slice(-12),inputs:window.recordFight?.inputs.slice(-7)})).catch(()=>{}));
   if(finish)await finish().catch(()=>{});
   await p?.screenshot({path:path.join(out,'failure.jpg'),quality:90}).catch(()=>{});throw e;
 }finally{try{await context?.close()}finally{await b.close()}}
 if(record)encode(out,'arsenal',true);
}
run().catch(e=>{console.error(e);process.exitCode=1});
