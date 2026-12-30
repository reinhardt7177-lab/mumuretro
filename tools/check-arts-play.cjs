// Exercise all four outfits through ordinary inputs on the opt-in practice route.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {film,effects,encode,short}=require('./play-film.cjs');
const flags=new Set(process.argv.slice(2)),record=flags.has('--record'),touch=flags.has('--touch');
const [width,height]=(process.env.VIEWPORT||'1280x720').split('x').map(Number);
const out=path.resolve(__dirname,'../tmp/arts-'+Date.now());
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
async function run(){
 const {lessons}=await import('../src/v2/lessons.js');
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const errors=[];
 let c,p,finish;
 try{
   c=await b.newContext({viewport:{width,height},hasTouch:touch,deviceScaleFactor:Number(process.env.DPR||1),
     serviceWorkers:'block',reducedMotion:flags.has('--reduce')?'reduce':'no-preference'});
   p=await c.newPage();
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,480))});
   const cd=await c.newCDPSession(p);
   const mix=record?await effects(p,out):null;
   await p.route('**/counter.js',r=>r.fulfill({body:''}));
   if(flags.has('--fallback'))for(const file of ['armory.glb','armory.bin','landscape.wasm'])
     await p.route('**/'+file,r=>r.fulfill({body:'fallback',contentType:'application/octet-stream'}));
   await p.addInitScript(()=>{
     const keys=['mumuplanet.journey.v2','mumuplanet.progress.v1','mumuplanet.progress.v2'];
     for(const key of keys)localStorage.setItem(key,'untouched-'+key);
     window.intact=()=>keys.every(k=>localStorage.getItem(k)==='untouched-'+k);
   });
   p.setDefaultTimeout(70000);
   await p.goto(base+'/?spar=arsenal'+(flags.has('--inspect')?'&audit':''));
   await p.waitForFunction(()=>document.querySelector('#load').hidden);
   await p.waitForTimeout(728);
   p.setDefaultTimeout(5200);
   const el=id=>p.locator('#'+id);
   const snap=tag=>p.screenshot({path:path.join(out,tag+'.jpg'),quality:92,scale:'css'});
   await snap('start');
   await p.evaluate(()=>{
     const el=id=>document.getElementById(id),meter=el('fight');
     const d=window.matchesPlayed={marks:[],actions:[],frames:[],peak:0,invalid:0,active:true};
     const geo=window.preview?.scene.getObjectByName('여울 · 별탄 · 별꽃')?.geometry;
     const state=()=>[location.search,meter.hidden?'off':meter.dataset.timing,meter.className,el('enemy').value,
       el('tell').textContent,el('hearts').textContent,el('hint').textContent,el('use').textContent];
     let old='';
     const tick=t=>{
       if(!d.active)return;
       const row=state(),id=JSON.stringify(row);
       if(id!==old){old=id;d.marks.push([performance.now(),...row])}
       if(geo){
         const vertices=geo.drawRange.count*2/3;
         d.peak=Math.max(d.peak,vertices);
         const a=geo.attributes.position.array;
         for(let j=0;j<vertices*3;j++)if(!Number.isFinite(a[j])){d.invalid++;break}
       }
       d.frames.push(t);requestAnimationFrame(tick);
     };
     requestAnimationFrame(tick);
     for(const name of ['keydown','keyup','pointerdown','pointerup'])addEventListener(name,e=>{
       d.actions.push([performance.now(),name,e.code||e.target.closest('button')?.id]);
     },true);
   });
   if(record)await mix.begin();
   if(record||flags.has('--images'))finish=await film(cd,out,width,height);
   const touched=async id=>{
     const r=await el(id).boundingBox();assert(r&&r.width>=44&&r.height>=44,id);
     return {x:r.x+r.width/2,y:r.y+r.height/2,id:1};
   };
   const tap=async(id,key)=>touch?el(id).tap():p.keyboard.press(key);
   if(record)await p.waitForTimeout(670);
   for(const row of lessons.filter(l=>l.coat)){
     await tap('later',']');
     await p.waitForFunction(id=>new URL(location.href).searchParams.get('spar')===id,row.id);
     await p.waitForTimeout(record?538:190);
     assert((await el('use').textContent()).includes(width<264?row.coat.label:row.title));
     if(!record)await snap(row.id);
     await tap('use','e');
     await p.waitForFunction(hp=>!document.querySelector('#fight').hidden&&document.querySelector('#enemy').value===hp,row.hp);
     assert(await el('later').isHidden()&&await el('art').isEnabled());
     // Read both button centres before pulling the trigger. Playwright's
     // locator.tap waits for stable layout and would add a second delay
     // between the short-lived third hit and the follow-up.
     const point=touch?await touched('gun'):null;
     const finalPoint=touch?await touched('art'):null;
     const hold=type=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:[point]});
     if(record)await p.waitForTimeout(232);
     if(touch)await hold('touchStart');else await p.keyboard.down('g');
     await p.waitForFunction(()=>document.querySelector('#fight').classList.contains('marked'));
     if(touch)await hold('touchEnd');else await p.keyboard.up('g');
     if(touch){
       for(const type of ['touchStart','touchEnd'])
         await cd.send('Input.dispatchTouchEvent',{type,touchPoints:[finalPoint]});
     }else await p.keyboard.press('u');
     await p.waitForFunction(art=>document.querySelector('#goal').textContent.includes('승리')&&document.querySelector('#hint').textContent===art+' 성공!',row.title);
     console.log('PASS',row.title);
     await p.waitForTimeout(record?1470:1164);
   }
   const data=await p.evaluate(()=>{
     const d=window.matchesPlayed;d.active=false;
     return {...d,intact:intact(),preview:!!window.preview};
   });
   if(record){
     const sound=await mix.end();
     assert(sound.starts.filter(s=>s[1]===0&&s[2]==='arsenal').length===12);
   }
   const capture=finish&&await finish();finish=null;
   const pacing=short(data.frames.slice(1).map((x,i)=>x-data.frames[i]));
   fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({...data,errors,capture,pacing}));
   console.log({pacing,capture,peak:data.peak,errors});
   if(data.preview)assert(data.peak>0&&data.peak<=8192);
   assert.equal(data.invalid,0);assert(data.intact);
   assert(!data.marks.some(r=>r[6].includes('♡')),'took damage');
   if(touch)assert(!data.actions.some(s=>s[1].startsWith('key')));
   await tap('later',']');await p.waitForFunction(()=>location.search.includes('spar=coast'));
   await tap('later',']');await p.waitForFunction(()=>location.search.includes('spar=quick'));
   await tap('later',']');await p.waitForFunction(()=>location.search.includes('spar=wind'));
   await tap('later',']');await p.waitForFunction(()=>location.search.includes('spar=tern'));
   await tap('later',']');await p.waitForFunction(()=>location.search.includes('spar=relay'));
   await tap('later',']');await p.waitForFunction(()=>location.search.includes('spar=sword'));
   await tap('earlier','[');await p.waitForFunction(()=>location.search.includes('spar=relay'));
   await tap('earlier','[');await p.waitForFunction(()=>location.search.includes('spar=tern'));
   await tap('earlier','[');await p.waitForFunction(()=>location.search.includes('spar=wind'));
   await tap('earlier','[');await p.waitForFunction(()=>location.search.includes('spar=quick'));
   await tap('earlier','[');await p.waitForFunction(()=>location.search.includes('spar=coast'));
   await tap('earlier','[');await p.waitForFunction(()=>location.search.includes('spar=moth'));
   assert.deepEqual(errors,[]);
 }catch(error){
   console.error(errors,await p?.evaluate(()=>({marks:window.matchesPlayed?.marks.slice(-7),inputs:window.matchesPlayed?.actions.slice(-6)})).catch(()=>{}));
   if(finish)await finish().catch(()=>{});
   await p?.screenshot({path:path.join(out,'failed.jpg'),quality:92}).catch(()=>{});
   throw error;
 }finally{try{await c?.close()}finally{await b.close()}}
 if(record)encode(out,'arts',true);
}
run().catch(e=>{console.error(e);process.exitCode=1});
