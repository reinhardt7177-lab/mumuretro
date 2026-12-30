const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('tmp','quest-'+Date.now());fs.mkdirSync(out,{recursive:true});console.log(out);
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 const errors=[];
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
   p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon')){errors.push(e.text().slice(0,500));console.log(errors.at(-1))}});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   const open=async chapter=>{
     await p.goto(base+'/?chapter='+chapter+'&audit',{waitUntil:'domcontentloaded'});
     await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.flight&&!preview.film);
   };
   const snap=async name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:91});
   const args=process.argv.slice(2);
   if(!args.length||args.includes('ship')){
     await open(0);
     await p.locator('#signalStart button').click();
     await p.waitForFunction(()=>preview.temple?.voyage?.intro);
     await snap('flight');
     await p.keyboard.down('d');
     await p.waitForFunction(()=>preview.temple?.voyage?.x>1);
     await p.keyboard.up('d');await p.keyboard.press('e');
     await p.waitForFunction(()=>preview.temple?.shortcut&&!document.querySelector('#use').hidden);
     await snap('deck');await p.keyboard.press('e');
     await p.waitForFunction(()=>!preview.temple&&preview.film?.id==='dawn');
     assert.equal(await p.evaluate(()=>preview.book.coast.landed),true);
     console.log('PASS steer flight, deck, shortcut and landing');
   }
   const ids=['balance','shadow','sift','water','fire','strata'].filter(id=>!args.length||args.includes(id));
   if(ids.length)await open(4);
   for(const id of ids){
     await p.waitForFunction(()=>!preview.temple&&!preview.flight&&!preview.film);
     await p.evaluate(id=>preview.visit(id),id);
     await p.waitForFunction(id=>preview.temple?.inside===id&&!preview.flight,id);
     const before=await p.evaluate(()=>preview.temple.actor.position.toArray());
     if(id==='balance'){
       await p.keyboard.press('n');
       await p.waitForFunction(()=>document.querySelector('#note').open);
       await p.locator('#retry').click({timeout:5000});
     }else assert.ok(await p.evaluate(()=>preview.temple.challenge()));
     await p.waitForFunction(()=>preview.temple?.battle);
     assert.ok(await p.evaluate(key=>{
       const scene=preview.temple.scene;
       return !!scene.getObjectByName('Belfry')&&!!scene.getObjectByName('Windrose')&&!!scene.getObjectByName('Seal_'+key);
     },id),'Missing Blender assembly '+id);
     await snap(id);
     if(id==='balance'){
       await p.keyboard.down('a');await p.waitForFunction(()=>preview.temple.battle.lane===0,null,{timeout:3500});await p.keyboard.up('a');
       await p.waitForFunction(()=>preview.temple.battle.phase==='open');
       await p.keyboard.press('e');await p.waitForFunction(()=>preview.temple.battle.hits===1);
       const impact=await p.evaluate(()=>{
         const {temple:t,camera,renderer}=preview;
         for(let i=0;i<240&&t.battle.phase!=='warn';i++)t.step(1/60,{x:0,y:0});
         const s=t.battle;
         if(s.safe.includes(s.lane))throw Error('expected incoming weight');
         while(s.left>.18)t.step(1/60,{x:0,y:0});
         t.step(1/60,{x:0,y:0,action:true});
         if(!s.focus||s.phase!=='open')throw Error('missed parry');
         for(let i=0;i<8;i++)t.step(1/60,{x:0,y:0});
         t.step(1/60,{x:0,y:0,action:true});
         for(let i=0;i<25&&s.phase==='strike';i++)t.step(1/60,{x:0,y:0});
         if(!s.landed||s.hits!==2)throw Error('missed return');
         renderer.render(t.scene,camera);
         return renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1];
       });
       fs.writeFileSync(path.join(out,'counter.jpg'),Buffer.from(impact,'base64'));
     }
     if(id==='shadow'){
       for(const [width,height] of [[1024,768],[768,1024],[390,844],[844,390],[640,360],[512,384],[384,512],[195,422],[422,195],[1280,720]]){
         await p.setViewportSize({width,height});await p.waitForTimeout(130);
         await snap('view-'+width);
       }
     }
     const done=await p.evaluate(()=>{
       const t=preview.temple;
       for(let i=0;i<4200&&t.battle;i++){
         const s=t.battle;
         t.step(1/60,{x:s.safe.includes(s.lane)?0:Math.sign(s.lane-s.safe[0]),y:0,action:['open','lost'].includes(s.phase)});
       }
       return [!t.battle,t.actor.position.toArray(),t.cleared];
     });
     assert.deepEqual(done,[true,before,false]);
     console.log('PASS',id,'purification, return, no free puzzle credit');
     if(id==='strata'){
       // Finish with the normal interact key, not the practice shortcut.
       await p.evaluate(()=>{const t=preview.temple;t.actor.setAt(0,-63.8,-1);t.actor._camPlaced=false});
       await p.waitForFunction(()=>preview.temple.talk.active,null,{timeout:5000}).catch(async error=>{
         console.log('arrival diagnostics',await p.evaluate(()=>{
           const t=preview.temple,a=t.actor.position;
           return {pos:a.toArray(),segment:t.room.dungeon.segmentAt(a.z)?.id,shrine:t.room.dungeon.rectOf('shrine'),
             cleared:t.cleared,battle:t.battle?.phase,goal:t.goal,active:document.visibilityState,
             menus:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),film:preview.film?.id,flight:!!preview.flight};
         }));
         await snap('arrival-blocked');throw error;
       });
       await p.evaluate(()=>preview.temple.talk.close());
       await p.waitForTimeout(400);
       const started=await p.evaluate(()=>{
         const f=preview.temple.room.final;
         for(const o of f.orbs){f.interact(o);f.interact(f.altars.find(a=>a.id===o.id))}
         return performance.now();
       });
       await p.waitForFunction(()=>preview.temple.room.final.awake===1,null,{timeout:8000});
       console.log('Awake ms',await p.evaluate(t=>performance.now()-t,started));
       await p.waitForFunction(()=>preview.temple.room.prize.drop===1);
       await p.evaluate(()=>{const t=preview.temple,a=t.room.prize.pos;t.actor.setAt(a.x,a.z,-1)});
       await p.waitForFunction(()=>preview.temple.prompt?.includes('줍기'));
       await p.keyboard.press('e');
       await p.waitForFunction(()=>preview.temple.battle&&preview.book.progress.cleared.includes('strata'),null,{timeout:8000});
       await snap('reward');
       await p.evaluate(()=>{
         const t=preview.temple;
         for(let i=0;i<4200&&t.battle;i++){
           const s=t.battle;
           t.step(1/60,{x:s.safe.includes(s.lane)?0:Math.sign(s.lane-s.safe[0]),y:0,action:['open','lost'].includes(s.phase)});
         }
       });
       assert.ok(await p.evaluate(()=>preview.temple.talk.active&&!preview.temple.battle));
       console.log('PASS saved prize, purification and original dialogue');
     }
     await p.evaluate(()=>preview.temple.leave());
   }
   assert.deepEqual(errors,[]);
 }finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
