// Exercise the regular sparring link with browser keys or real touch events.
// Only read the visible HUD. No writes to the world, clock, foe, camera or player.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {short,film,encode}=require('./play-film.cjs');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const flags=new Set(process.argv.slice(2));
const [width,height]=(process.env.VIEWPORT||'1280x720').split('x').map(Number);
const touch=flags.has('--touch'),record=flags.has('--record'),pilot=flags.has('--pilot');
const out=path.resolve(__dirname,'../tmp/spar-'+Date.now());
async function run(){
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const p=await b.newPage({viewport:{width,height},hasTouch:touch,deviceScaleFactor:Number(process.env.DPR||1),
   reducedMotion:flags.has('--reduce')?'reduce':'no-preference',serviceWorkers:'block'});
 const cd=await p.context().newCDPSession(p),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450))});
 await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
 if(flags.has('--trace'))await p.addInitScript(()=>{
   const timings=window.traceFight={slow:[],raf:[],linked:[],frames:[],keys:[]},now=()=>performance.now();
   const raf=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=callback=>raf(t=>{
     const start=now();
     try{return callback(t)}
     finally{if(window.proofData?.keep&&callback.name==='tick')timings.raf.push([t,now()-start,start-t])}
   });
   for(const [proto,methods] of [
     [WebGL2RenderingContext.prototype,['compileShader','linkProgram','getProgramParameter','getUniformLocation','bufferData','texImage2D']],
     [BaseAudioContext.prototype,['createBuffer','createBiquadFilter','createBufferSource','createOscillator']],
   ]){
     for(const key of methods){
       const call=proto[key];
       proto[key]=function(...args){
         if(!window.proofData?.keep)return call.apply(this,args);
         const start=now(),out=call.apply(this,args),duration=now()-start;
         if(key==='linkProgram')timings.linked.push(start);
         if(duration>1)timings.slow.push([start,key,duration]);
         return out;
       };
     }
   }
   for(const key of ['pointerdown','keydown'])addEventListener(key,e=>timings.keys.push([e.code||e.target.id,e.timeStamp,now()-e.timeStamp]),true);
   if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
     new PerformanceObserver(q=>{
       if(!window.proofData?.keep)return;
       for(const f of q.getEntries())timings.frames.push([f.startTime,f.duration,...f.scripts.map(s=>[s.sourceFunctionName,s.duration,s.forcedStyleAndLayoutDuration])]);
     }).observe({type:'long-animation-frame'});
   }
 });
 if(flags.has('--fallback'))await p.route('**/landscape.wasm',r=>r.fulfill({body:'fallback',contentType:'application/wasm'}));
 await p.addInitScript(()=>{
   const saves=['mumuplanet.journey.v2','mumuplanet.progress.v1','mumuplanet.progress.v2'];
   for(const key of saves)localStorage.setItem(key,'{"sentinel":"'+key+'"}');
   window.untouched=()=>saves.every(key=>localStorage.getItem(key)==='{"sentinel":"'+key+'"}');
 });
 p.setDefaultTimeout(65000);
 const shot=async tag=>p.screenshot({path:path.join(out,tag+'.jpg'),quality:94});
 const key={use:'e',strike:'j',dodge:'k',quest:'f',bow:'l',spell:'i'};
 const where=async id=>{const box=await p.locator('#'+id).boundingBox();assert(box,'missing '+id);return {x:box.x+box.width/2,y:box.y+box.height/2}};
 let points=[];
 async function down(id,point){
   if(!touch)return p.keyboard.down(key[id]);
   points.push({...point,id:Object.keys(key).indexOf(id)+1});
   return cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
 }
 async function up(id){
   if(!touch)return p.keyboard.up(key[id]);
   const released=points.find(q=>q.id===Object.keys(key).indexOf(id)+1);
   assert(released,'not held '+id);
   points=points.filter(q=>q!==released);
   return cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[released]});
 }
 const press=async(id,point)=>{await down(id,point);await up(id)};
 const timing=(state,timeout=5500)=>p.waitForFunction(state=>document.querySelector('#fight:not([hidden])')?.dataset.timing===state,state,{timeout});
 const win=()=>p.waitForFunction(()=>document.getElementById('goal').innerText.includes('승리'),null,{timeout:5000});
 try{
   await p.goto(base+'/?spar'+(pilot?'&pilot':''));
   await p.waitForFunction(()=>document.getElementById('load').hidden);
   await p.waitForTimeout(900);
   assert.match(await p.innerText('#use'),/연습 시작/);
   await shot('ready');
   await p.evaluate(()=>{
     const $=s=>document.getElementById(s),read=()=>[$('fight').hidden?'off':$('fight').dataset.timing,$('tell').textContent,$('enemy').value,$('hearts').textContent,$('goal').textContent,$('fight').className];
     window.proofData={frames:[],events:[],inputs:[],keep:true};
     const d=proofData;
     for(const name of ['pointerdown','pointerup','keydown','keyup'])addEventListener(name,e=>d.inputs.push([performance.now(),name,e.code||e.target.id,...read()]),true);
     let last;
     const update=t=>{
       if(!d.keep)return;
       const r=read(),line=r.join('|');
       if(line!==last){d.events.push([performance.now(),...r]);last=line}
       d.frames.push([t,$('view').width,$('view').height,r[0]]);
       requestAnimationFrame(update);
     };
     requestAnimationFrame(update);
   });
   const finish=(record||flags.has('--images'))&&await film(cd,out,width,height);
   await p.waitForTimeout(record?620:120);
   await press('use',await where('use'));
   await timing('idle');
   const [k,j,f]=await Promise.all(['dodge','strike','quest'].map(where));
   if(!flags.has('--free'))await down('quest',f);
   if(record)await p.waitForTimeout(210);
   await timing('wind');
   await timing('step');
   await down('dodge',k);await up('dodge');
   await timing('return',1800);
   await p.waitForTimeout(flags.has('--wait')?320:76);
   await down('strike',j);
   // Keep the finger down until the swing begins. A touch-release implementation would hang.
   await timing('cut',1700);
   await up('strike');
   await p.waitForFunction(()=>document.getElementById('enemy').value===1,null,{timeout:1800});
   if(!flags.has('--free'))await up('quest');
   await p.waitForTimeout(144);
   await press('strike',j);await win();
   await p.waitForTimeout(record?1150:560);
   const capture=finish&&await finish();
   await shot('won');
   const data=await p.evaluate(()=>{proofData.keep=false;return {...proofData,trace:window.traceFight}});
   if(data.trace){
     const {slow,linked,raf,frames,keys}=data.trace;
     console.log('TRACE',JSON.stringify({slow:slow.slice(0,10),links:linked.length,keys,js:raf.sort((a,b)=>b[1]-a[1]).slice(0,4),
       rafLag:raf.sort((a,b)=>b[2]-a[2]).slice(0,4),frames:frames.slice(0,7)}));
   }
   const summary={width,height,touch,pilot,capture,events:data.events.map(([at,tag,s,hp,life,txt,queued])=>[Math.round(at-data.events[0][0]),tag,s,hp,queued]).slice(0,24),
     pacing:short(data.frames.slice(1).map(([t],i)=>t-data.frames[i][0]).filter(x=>x>0))};
   console.log(JSON.stringify(summary));fs.writeFileSync(path.join(out,'spar.json'),JSON.stringify({summary,...data}));
   assert(data.events.some(e=>e[1]==='return'));
   assert(data.events.some(e=>e[1]==='cut'&&e[3]===1));
   assert(!data.events.some(e=>e[4].includes('♡')),'took damage');
   if(!flags.has('--wait'))assert(data.events.some(e=>e[1]==='return'&&e[6]==='queued'),'input was not buffered');
   if(flags.has('--again')){
     await press('use',await where('use'));await timing('idle');
     assert.equal(await p.locator('#enemy').evaluate(el=>el.value),4);
     await timing('wind');await press('dodge',k);
     await p.waitForTimeout(125);
     assert.equal(await p.locator('#fight').getAttribute('data-timing'),'wind','early dodge gained reward');
     await p.keyboard.press('r');await timing('idle');
     await timing('step');await press('strike',j);
     await p.waitForFunction(()=>document.getElementById('enemy').value===2,null,{timeout:1800});
     await p.waitForTimeout(800);assert.equal(await p.locator('#enemy').evaluate(el=>el.value),2,'touch fired twice');
     await p.keyboard.press('n');await p.locator('#practice').waitFor({state:'visible'});
     assert.match(await p.innerText('#practice'),/탐험으로/);
   }
   assert(await p.evaluate(()=>untouched()&&!window.preview));
   assert.deepEqual(errors,[]);
   console.log('PASS 회피 → 되베기 → 연격 · 저장 분리'+(flags.has('--again')?' · 재시작 / 이른 회피 / 검 반격':''));
 }catch(e){
   console.error(errors,await p.evaluate(()=>({events:window.proofData?.events.slice(-14),inputs:window.proofData?.inputs.slice(-8)})).catch(()=>{}));
   await shot('failure').catch(()=>{});throw e;
 }finally{await require('./end-play.cjs')(b)}
 if(record)encode(out,'spar');
}
run().catch(e=>{console.error(e);process.exitCode=1});
