// Follow the live cue and press each weapon during a real dodge. No changes
// to simulation time, health, target position, aiming, or the player's files.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {short,film,encode,effects}=require('./play-film.cjs');
const {virtualPad}=require('./pad-fixture.cjs');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const flags=new Set(process.argv.slice(2));
const [width,height]=(process.env.VIEWPORT||'1280x720').split('x').map(Number);
const touch=flags.has('--touch'),record=flags.has('--record'),reduce=flags.has('--reduce');
const order=process.argv.find(f=>f.startsWith('--order='))?.slice(8)??'gji';
const out=path.resolve(__dirname,'../tmp/wind-'+Date.now());
const ids={e:'use',f:'quest',j:'strike',k:'dodge',g:'gun',i:'spell'};
async function run(){
 assert.equal([...order].sort().join(''),'gij');
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 let p,finish;
 const errors=[];
 try{
   const c=await b.newContext({viewport:{width,height},hasTouch:touch,deviceScaleFactor:Number(process.env.DPR||1),
     reducedMotion:reduce?'reduce':'no-preference',serviceWorkers:'block'});
   p=await c.newPage();p.setDefaultTimeout(55000);
   const mix=record&&await effects(p,out),pad=flags.has('--pad')&&await virtualPad(p);
   const cd=await c.newCDPSession(p);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   if(flags.has('--fallback'))for(const file of ['landscape.wasm','armory.glb','armory.bin','arsenal-fx.mp3']){
     await p.route('**/'+file,r=>r.fulfill({body:'fallback',contentType:'application/octet-stream'}));
   }
   await p.addInitScript(()=>{
     const saves=['mumuplanet.journey.v2','mumuplanet.progress.v1','mumuplanet.progress.v2'];
     for(const k of saves)localStorage.setItem(k,JSON.stringify({untouched:k}));
     window.intact=()=>saves.every(k=>localStorage.getItem(k)===JSON.stringify({untouched:k}));
   });
   const shot=tag=>p.screenshot({path:path.join(out,tag+'.jpg'),quality:94,scale:'css'});
   const positions={},points=[];
   const find=async key=>{
     const box=await p.locator('#'+ids[key]).boundingBox();assert(box,key);
     positions[key]={x:box.x+box.width/2,y:box.y+box.height/2,id:Object.keys(ids).indexOf(key)+1};
   };
   async function press(key,on){
     const fn=on?'down':'up';
     if(pad)return pad[fn](key);
     if(!touch)return p.keyboard[fn](key);
     const here=positions[key];
     if(on)points.push(here);else points.splice(points.indexOf(here),1);
     await cd.send('Input.dispatchTouchEvent',{type:on?'touchStart':'touchEnd',touchPoints:on?points:[here]});
   }
   const tap=async key=>{await press(key,true);await press(key,false)};
   // Cues have ~180 ms of screen time. Resolve on the observed HUD edge so
   // the Playwright polling round trip never consumes the whole window.
   let stateNow='',wake=null;
   p.on('console',m=>{
     if(m.type()!=='debug'||!m.text().startsWith('wind-test/'))return;
     stateNow=m.text().slice(10);
     wake?.();
   });
   const edge=state=>new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>{wake=null;reject(Error('missed '+state+' at '+stateNow))},8800);
     wake=()=>{
       if(state!==stateNow)return;
       clearTimeout(timer);wake=null;resolve();
     };
     wake();
   });
   const sense=state=>state!=='idle'?edge(state):p.waitForFunction(state=>{
     const fight=document.getElementById('fight');
     return !fight.hidden&&fight.dataset.timing===state;
   },state,{timeout:8800});
   await p.goto(base+'/?spar=wind'+(flags.has('--inspect')?'&audit':'')+(flags.has('--pilot')?'&pilot':''));
   await p.waitForFunction(()=>document.querySelector('#load').hidden);
   await p.waitForTimeout(660);
   await find('e');await shot('ready');
   await p.evaluate(()=>{
     const $=s=>document.getElementById(s);
     const d=window.windTest={frames:[],states:[],inputs:[],contacts:[],petals:[],zones:[],bad:[],tracking:true};
     let prev,previousCue;
     for(const name of ['pointerdown','pointerup','keydown','keyup'])addEventListener(name,e=>d.inputs.push([performance.now(),name,e.code||e.target.id]),true);
     const sample=t=>{
       if(!d.tracking)return;
       const f=$('fight'),active=!f.hidden,frames=d.frames;
       const row=[active?f.dataset.timing:'off',$('tell').textContent,$('monster').textContent,
         $('enemy').value,$('hearts').textContent,$('gun').dataset.rounds,f.className,$('goal').textContent,$('hint').textContent];
       const meter=$('meter');
       const cue=row[0]==='return'&&+meter.style.getPropertyValue('--beat')<.51?'landed':row[0];
       if(cue!==previousCue){previousCue=cue;console.debug('wind-test/'+cue)}
       const key=row.join('|');
       if(prev!==key){
         prev=key;d.states.push([t,...row]);
         if(active&&f.classList.contains('stepZone')){
           const width=parseFloat(getComputedStyle(meter,'::before').width);
           const span=parseFloat(getComputedStyle(meter,'::after').width);
           d.zones.push([t,row[0],width/span,+meter.style.getPropertyValue('--step-zone'),+meter.style.getPropertyValue('--beat')]);
         }
         if(active)for(const id of ['gun','spell','strike','dodge','tell','monster']){
           const el=$(id),r=el.getBoundingClientRect();
           if(r.left<-.6||r.top<-.6||r.right>innerWidth+.6||r.bottom>innerHeight+.6||
              el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2){
             d.bad.push([t,id,el.textContent,r.x,r.y,r.width,r.height,el.scrollWidth,el.scrollHeight]);
           }
         }
       }
       const a=window.preview?.combat,p=window.preview?.p,e=a?.foes[0];
       if(a?.shot?.art==='spell'&&a.shot.t>0){
         const bloom=preview.scene.getObjectByName('여섯잎 별꽃');
         d.petals.push([t,a.shot.t,a.shot.wind,a.shot.rank,bloom?.visible,bloom?.children.length,
           bloom?.children[0]?.rotation.x,a.shot.last?bloom.position.distanceTo(a.shot.last):null]);
       }
       if(e?.contact&&!e.dead&&e.hurt>0){
         const art=preview.scene.getObjectByName('들꽃 씨방');
         if(art){
           const center=art.position.clone().set(0,.723,0).applyMatrix4(art.matrixWorld);
           const dx=center.x-e.x,dz=center.z-e.z;
           d.contacts.push([t,e.contact.art,e.hurt,Math.hypot(dx,dz),dx*e.kx+dz*e.kz,center.y-e.y]);
         }
       }
       frames.push([t,...(a?[a.dash,a.slip,a.arm.wind,a.arm.kick,a.swing,a.shot?.t,e.hp,p.x,p.z,e.x,e.z,a.arm.stars,e.contact?.wind]:[])]);
       requestAnimationFrame(sample);
     };requestAnimationFrame(sample);
   });
   if(record)await mix.begin();
   if(record||flags.has('--images'))finish=await film(cd,out,width,height);
   if(record)await p.waitForTimeout(830);
   await tap('e');await sense('idle');
   await Promise.all(['j','g','k','i','f'].map(find));
   if(!flags.has('--free'))await press('f',true);
   let hp=10;
   for(let i=0;i<3;i++){
     const key=order[i];
     await sense('step');await tap('k');
     // Explicitly test the sword buffer. Waiting for a CDP round-trip
     // at this point can move the press past the end of the step.
     if(key!=='j'||flags.has('--late'))await sense('return');
     if(flags.has('--late'))await sense('landed');
     else if(record&&key!=='j')await p.waitForTimeout(83);
     await tap(key);
     hp-={g:2,i:5,j:3}[key];
     if(hp)await p.waitForFunction(h=>document.getElementById('enemy').value===h,hp,{timeout:2800});
     else await p.waitForFunction(()=>document.getElementById('goal').textContent.includes('승리'),null,{timeout:2800});
   }
   if(!flags.has('--free'))await press('f',false);
   await p.waitForTimeout(record?1370:515);
   const data=await p.evaluate(()=>{windTest.tracking=false;return {...windTest,safe:intact(),audit:!!window.preview}});
   if(pad)data.pad=await pad.read();
   if(record){const sound=await mix.end();assert(sound.starts.length>=6)}
   const capture=finish&&await finish();finish=null;
   await shot('won');
   const actions=data.states.filter(r=>r[1]==='return'||/바람탄|바람꽃|되베기|세 가지/.test(r[2]+r[9]));
   const summary={width,height,order,touch,pad:!!pad,capture,frames:data.frames.length,
     movement:data.contacts.length?[data.contacts.length,Math.max(...data.contacts.map(r=>r[3])),Math.min(...data.contacts.map(r=>r[4]))]:null,
     pacing:short(data.frames.slice(1).map(([t],i)=>t-data.frames[i][0])),fx:data.pad?.effects.length};
   fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({summary,...data}));
   console.log(summary,actions.map(a=>[a[1],a[2],a[3],a[4],a[6]]).slice(-18));
   assert(data.safe&&data.audit===flags.has('--inspect'));
   assert(data.states.every(r=>r[1]==='off'||r[5]==='♥♥♥♥♥'),'took damage');
   assert(data.states.every(r=>r[1]==='off'||r[6]==='3'),'wind used a round');
   assert(actions.some(r=>/세 가지 성공/.test(r[9])),'missed a weapon');
   assert(data.states.some(r=>r[7].includes('windShot')&&r[7].includes('windBud')));
   assert(data.zones.filter(r=>r[1]==='step').length>=3,'missing the dodge interval');
   assert(data.zones.every(([,state,ratio,end,beat])=>Math.abs(ratio-end)<.001&&
     (state==='step'?beat+end>=.999:beat+end<1.001)),'the notch and step diverged');
   if(flags.has('--inspect')){
     assert(data.petals.length>=3,'missing wind blossom');
     assert(data.petals.every(([,t,wind,rank,active,n,angle,gap])=>wind&&rank===1&&active&&n===6&&Number.isFinite(angle)&&gap!=null&&gap<.005),'the tapped flower changed in flight');
     assert(new Set(data.petals.map(row=>row[6])).size>1||reduce,'no hinge travel');
   }
   if(flags.has('--inspect')&&!flags.has('--fallback')){
     assert(data.contacts.length>6,'missing rendered hits');
     assert(summary.movement[1]<.51,'the body left the target');
   }
   if(!flags.has('--late'))assert(data.states.some(r=>r[7].includes('queued')),'the cut did not buffer');
   if(pad)assert(reduce?data.pad.effects.length===0:data.pad.effects.length>=4);
   if(flags.has('--again')){
     await find('e');await tap('e');await sense('idle');
     assert.deepEqual(await p.evaluate(()=>[document.querySelector('#monster').textContent,document.querySelector('#enemy').value,intact()]),['반격 0 / 3',10,true]);
   }
   assert.deepEqual(data.bad.slice(0,3),[]);
   assert.deepEqual(errors,[]);console.log('PASS 검·별총·바람꽃 반격, 피해 없음, 탄약·저장 보존');
 }catch(error){
   const d=await p?.evaluate(()=>window.windTest).catch(()=>null);
   if(d){
     fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify(d));
     console.error(errors,d.states.slice(-9).map(r=>r.slice(0,8)),d.inputs.slice(-6),d.bad.slice(0,2));
   }
   await p?.screenshot({path:path.join(out,'failure.jpg'),timeout:6000}).catch(()=>{});
   if(finish)await finish().catch(()=>{});
   throw error;
 }finally{await require('./end-play.cjs')(b)}
 if(record)encode(out,'wind',true);
}
run().catch(error=>{console.error(error);process.exitCode=1});
