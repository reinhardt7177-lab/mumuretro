// Chapter 2 from its own entry point. Use only input events and observable HUD.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {short,film,encode,effects}=require('./play-film.cjs');
const flags=new Set(process.argv.slice(2)),base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const [width,height]=(process.env.VIEWPORT||'1280x720').split('x').map(Number);
const out=path.resolve(__dirname,'../tmp/keeper-'+Date.now());
const record=flags.has('--record'),touch=flags.has('--touch'),audit=flags.has('--inspect');
async function run(){
 console.log(out);fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 let c,p,finish;
 const errors=[],outputs=[];
 try{
   c=await b.newContext({viewport:{width,height},serviceWorkers:'block',hasTouch:touch,
     deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:flags.has('--reduce')?'reduce':'no-preference'});
   p=await c.newPage();
   const cd=await c.newCDPSession(p),mix=record?await effects(p,out):null;
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))});
   p.on('response',r=>{if(r.url().endsWith('.glb')&&r.ok())outputs.push(r.url().split('/').pop())});
   await p.route('**/counter.js',r=>r.fulfill({body:''}));
   await p.addInitScript(()=>{
     const keys=['mumuplanet.journey.v2','mumuplanet.progress.v1','mumuplanet.progress.v2'];
     for(const k of keys)localStorage.setItem(k,'test '+k);
     window.intact=()=>keys.every(k=>localStorage.getItem(k)==='test '+k);
   });
   p.setDefaultTimeout(68000);
   if(flags.has('--fallback'))for(const file of ['rime.glb','rime-fx.mp3'])
     await p.route('**/'+file,r=>r.fulfill({body:'fallback',contentType:'application/octet-stream'}));
   await p.goto(base+'/?chapter=2'+(audit?'&audit':''));
   await p.waitForFunction(()=>document.querySelector('#load').hidden);
   await p.waitForTimeout(550);
   const shot=tag=>p.screenshot({path:path.join(out,tag+'.jpg'),quality:94,scale:'css'});
   const pause=ms=>p.waitForTimeout(ms);
   p.setDefaultTimeout(4600);
   const pos={},held=new Map();
   const action={q:'frost',g:'gun',j:'strike',i:'spell',u:'art',k:'dodge',w:'stick',s:'stick',f:'quest'};
   async function locate(){
     if(!touch)return;
     Object.assign(pos,await p.evaluate(controls=>Object.fromEntries(Object.entries(controls).map(([k,id],index)=>{
       const r=document.getElementById(id).getBoundingClientRect();
       return [k,{id:index+1,x:r.x+r.width*.5,y:r.y+r.height*(k==='w'?.282:k==='s'?.716:.5)}];
     })),action));
   }
   async function key(k,down=true){
     if(!touch)return down?p.keyboard.down(k):p.keyboard.up(k);
     assert(pos[k],k);
     if(down)held.set(k,pos[k]);else held.delete(k);
     // CDP ends the supplied fingers. An empty end would lift the compass too.
     await cd.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',
       touchPoints:down?[...held.values()]:[pos[k]]});
   }
   const up=k=>key(k,false);
   const tap=async k=>{await key(k);await up(k)};
   await p.evaluate(()=>{
     const start=performance.now(),el=id=>document.getElementById(id);
     const d=window.keeperProof={frames:[],events:[],hits:[],active:true};
     const clock=()=>Math.round(performance.now()-start);
     const a=window.preview?.combat,foe=a?.foes[2];
     const cam=window.preview?.camera,v=cam?.position.clone(),pilot=window.preview?.p;
     d.projection=[];
     const point=(obj,height)=>{
       v.set(obj.x,obj.y+height,obj.z).project(cam);
       return [Math.round(innerWidth*(1+v.x)/2),Math.round(innerHeight*(1-v.y)/2)];
     };
     const r=x=>Math.round(x*100)/100;
     const state=()=>{
       const off=el('fight').hidden;
       return [off?'off':el('fight').dataset.timing,el('fight').className,el('enemy').value,el('tell').textContent,
         el('metres').textContent,el('hearts').textContent,el('hint').textContent];
     };
     window.readHud=()=>({mode:el('fight').dataset.timing,off:el('fight').hidden,wall:el('frost').classList.contains('brace'),
       range:parseFloat(el('metres').textContent),health:el('enemy').value,class:el('fight').classList,tell:el('tell').textContent});
     for(const n of ['keydown','keyup','pointerdown','pointerup'])
       addEventListener(n,e=>d.hits.push([clock(),n,e.code||e.target.closest('#quest,button,#stick')?.id,...state(),e.pointerId]),true);
     let last;
     function tick(t){
       if(!d.active)return;
       d.frames.push(t);
       const s=state(),sig=s.join('|');
       if(foe&&a.foe===foe&&!foe.dead){
         if(!d.controls){
           const bounds=id=>{const {left,top,right,bottom}=el(id).getBoundingClientRect();return [left,top,right,bottom]};
           d.controls={tech:bounds('tech'),hud:bounds('meter'),width:innerWidth,height:innerHeight};
         }
         const dx=cam.position.x-pilot.x,dz=cam.position.z-pilot.z,dy=cam.position.y-pilot.y-1.52;
         d.projection.push([clock(),foe.mode,a.art,r(Math.hypot(dx,dz,dy)),r(Math.atan2(dy,Math.hypot(dx,dz))),
           ...point(pilot,0),...point(pilot,1.91),...point(foe,1.46),...point(foe,3.07),
           r(pilot.x),r(pilot.z),r(foe.x),r(foe.z),r(dx),r(dz),r(a.dash),r(a.swing)]);
       }
       if(sig!==last){
         d.events.push([clock(),...s,...(foe?[foe.mode,+foe.timer.toFixed(2),+preview.p.z.toFixed(2),+foe.z.toFixed(2),a.art,a.combo]:[])]);
         last=sig;
       }
       requestAnimationFrame(tick);
     }
     requestAnimationFrame(tick);
   });
   if(record)await mix.begin();
   if(record||flags.has('--images'))finish=await film(cd,out,width,height);
   if(record)await pause(525);
   await locate();await key('w');
   await p.waitForFunction(()=>!readHud().off&&readHud().range<=7,null,{timeout:11200});
   await up('w');await locate();await key('f');
   const done=()=>p.evaluate(()=>readHud().off);
   const rounds=[];
   for(let i=0;i<5&&!await done();i++){
     if(i>0){
       await p.waitForFunction(()=>readHud().mode!=='exposed'||readHud().off);
       if(await done())break;
       const next=await p.evaluate(()=>({wave:readHud().tell.includes('충격파')||readHud().mode==='step',back:!readHud().wall&&readHud().range<5}));
       if(i>=2&&next.wave){
         await p.waitForFunction(()=>readHud().mode!=='wind');
         if(await p.evaluate(()=>readHud().mode==='step'))await tap('k');
       }else if(next.back){
         await key('s');
         await p.waitForFunction(()=>readHud().off||readHud().range>=5);
         await up('s');
       }
     }
     await p.waitForFunction(()=>readHud().wall||readHud().off);
     if(await done())break;
     await pause(touch?189:309);
     await tap('q');
     await p.waitForFunction(()=>readHud().tell.includes('눈벽 완성'));
     // Synchronous image writes here would take time out of the attack window.
     await p.waitForFunction(()=>readHud().mode==='exposed');
     const hp=await p.evaluate(()=>readHud().health);
     rounds.push(hp);console.log('Break',rounds.length,hp);
     if(!touch)await pause(158);
     await key('g');
     await p.waitForFunction(()=>readHud().class.contains('marked')||readHud().off);
     await up('g');
     if(await done())break;
     if(i===1){
       await key('i');
       await p.waitForFunction(()=>readHud().class.contains('primed'));
       await up('i');
       await p.waitForFunction(hp=>readHud().health<hp-3||readHud().off,hp);
       await pause(124);
     }
     if(i===2&&await p.evaluate(()=>!document.getElementById('art').disabled)){
       await tap('u');
       await p.waitForFunction(hp=>readHud().health<hp-3||readHud().off,hp);
       if(await done())break;
       await pause(409);
     }
     // Read the opening on the HUD before committing to the next attack.
     for(let j=0;j<(i===1?2:3);j++){
       const before=await p.evaluate(()=>readHud().off||readHud().mode!=='exposed'||readHud().tell.includes('곧 갑옷')?0:readHud().health);
       if(!before)break;
       await tap('j');
       await p.waitForFunction(hp=>readHud().health<hp||readHud().off||readHud().mode!=='exposed',before);
     }
   }
   await up('f');await pause(1050);
   const data=await p.evaluate(()=>{keeperProof.active=false;return {...keeperProof,won:readHud().off&&keeperProof.events.some(s=>s[7].includes('비켜섰다')),
     intact:intact(),preview:!!window.preview,art:window.preview?.scene.getObjectByName('RimeMask')?.name}});
   if(record){
     const sound=await mix.end();
     const ice=sound.starts.filter(s=>s[2]==='rime').map(s=>s[1]);
     if(flags.has('--fallback'))assert.equal(ice.length,0);
     else for(const offset of [.7,1.85,3,3.65])assert(ice.includes(offset),'missing ice sound at '+offset);
     assert(sound.starts.some(s=>s[2]==='arsenal'));
   }
   const capture=finish&&await finish();finish=null;
   const pacing=short(data.frames.slice(1).map((x,i)=>x-data.frames[i]));
   fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({...data,pacing,capture,rounds,outputs,errors}));
   console.log({won:data.won,rounds,pacing,capture,errors});
   await shot('finish');
   assert.equal(data.preview,audit);
   assert(data.intact&&outputs.includes('rime.glb'));
   if(audit&&!flags.has('--fallback'))assert.equal(data.art,'RimeMask');
   assert.deepEqual(errors,[]);
   if(touch){
     assert(!data.hits.some(q=>q[1].startsWith('key')));
     const press=data.hits.find(q=>q[1]==='pointerdown'&&q[2]==='quest');
     const lift=data.hits.find(q=>q[1]==='pointerup'&&q[2]==='quest');
     const walls=data.hits.filter(q=>q[1]==='pointerdown'&&q[2]==='frost');
     assert(press&&lift&&walls.length>=3&&walls.every(q=>q.at(-1)!==press.at(-1)&&q[0]>press[0]&&q[0]<lift[0]));
   }
   assert(data.won,'Not a victory');
   assert(rounds.length>=3&&rounds.every((v,i)=>!i||rounds[i-1]>v));
   assert(data.events.some(s=>s[2].includes('primed')));
   assert(data.hits.some(s=>s[2]===(touch?'art':'KeyU')),'Did not unleash');
   assert(!data.events.some(s=>s[6].includes('♡')),'Took damage');
   console.log('PASS 눈벽 → 별총 · 검 연격 · 별꽃 만개 → 서리갈기 무피격 승리');
 }catch(e){
   const data=await p?.evaluate(()=>window.keeperProof).catch(()=>{});
   if(data){
     console.error(data.events.slice(-13).map(s=>s.join(' ')).join('\n'),errors);
     fs.writeFileSync(path.join(out,'diagnostic.json'),JSON.stringify(data));
   }
   if(finish)await finish().catch(()=>{});
   await p?.screenshot({path:path.join(out,'failure.jpg'),quality:94}).catch(()=>{});throw e;
 }finally{try{await c?.close()}finally{await b.close()}}
 if(record)encode(out,'keeper',true);
}
run().catch(e=>{console.error(e);process.exitCode=1});
