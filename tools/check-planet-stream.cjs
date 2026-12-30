// node tools/play-isolated.cjs tools/check-planet-stream.cjs
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('tmp','stream-'+Date.now());fs.mkdirSync(out);console.log(out);
const frames=process.env.LONG_SAMPLE==='1'?180:25;
const rows=[],errors=[],files=new Set(),base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
 p.setDefaultTimeout(90000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(-350))});
 p.on('request',req=>{if(/\.(glb|bin|wasm|gltf)(\?|$)/.test(req.url()))files.add(new URL(req.url()).pathname)});
 await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
 if(process.env.PLANET_BASE)await p.route('**/src/**/*.js',r=>{
   const file=path.join(process.env.PLANET_BASE,new URL(r.request().url()).pathname);
   return fs.existsSync(file)?r.fulfill({path:file,contentType:'application/javascript'}):r.continue();
 });
 async function start(n){
   files.clear();await p.goto(base+'/?chapter='+n+'&audit',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.flight&&!preview.film);
   // Pin the same full-detail settings on both revisions, in this test page only.
   if(process.env.FIX_DETAIL==='1')await p.evaluate(()=>{
     if(preview.pace.light)throw new Error('Adaptive detail already changed before comparison');
     preview.pace.feed=()=>'';
   });
 }
 async function sample(place){
   await p.waitForTimeout(700);
   const data=await p.evaluate(async frames=>{
     const {renderer:r,camera:c,temple:t,p:a,pace}=preview;
     const wait=()=>new Promise(requestAnimationFrame);
     const times=[],eyeSamples=[],draws=[],orig=r.renderBufferDirect;let then=await wait();
     for(let j=0;j<frames;j++){const now=await wait();eyeSamples.push(r.info.render.triangles);times.push(now-then);then=now}
     r.renderBufferDirect=function(camera,scene,g,m,o,group){
       const n=Math.min(g.drawRange.count,group?.count??Infinity,g.index?.count??g.attributes.position?.count??0);
       const instances=o.isInstancedMesh?o.count:g.isInstancedBufferGeometry?g.instanceCount:1;
       draws.push([camera===c?'eye':camera.isOrthographicCamera?'shadow':'mirror',o.name||o.parent?.name||m.name||g.type,Math.floor(n*instances/3),instances,o.id]);
       return orig.apply(this,arguments);
     };
     try{await wait()}finally{r.renderBufferDirect=orig}
     times.sort((a,b)=>a-b);
     return {pos:[a.x,a.y,a.z],camera:c.position.toArray(),size:[r.domElement.width,r.domElement.height],light:pace.light,
       frames,ms:times[frames>>1],p95:times[Math.ceil(frames*.95)-1],max:times.at(-1),slow:times.filter(t=>t>=50).length,calls:draws.length,tris:draws.reduce((s,d)=>s+d[2],0),
       occlusion:t?.room.occlusion?.stats,eye:eyeSamples.sort((a,b)=>a-b)[frames>>1],memory:{...r.info.memory},rooms:t?[...t.rooms.keys()]:[],draws:draws.sort((a,b)=>b[2]-a[2])};
   },frames);
   rows.push({place,...data,files:[...files]});
   console.log(place,data.calls,data.tris,data.eye,data.ms.toFixed(1),data.p95.toFixed(1),data.max.toFixed(1),data.slow,data.size.join('x'),data.rooms.join(','),data.occlusion);
   fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify(rows));
   await p.screenshot({path:path.join(out,place+'.jpg'),quality:93});
 }
 const focus=process.argv.slice(2),want=name=>!focus.length||focus.includes(name);
 if(want('ice')){await start(5);await sample('ice')}
 await start(4);
 if(want('harbour')){
   await sample('harbour');
   if(!process.env.PLANET_BASE)assert.ok(![...files].some(f=>/\/(lodge|lumira|rime|thaw)\.glb|keeper-figures/.test(f)),'distant island fetched');
 }
 if(want('ridge')||want('field')){
   await p.evaluate(async()=>{
     const {ground}=await import('/src/v2/ground.js');
     Object.assign(preview.p,{x:-4.1,z:51,y:ground(-4.1,51),grounded:true,vx:0,vz:0,vy:0});
     preview.look(0);
   });
   await p.waitForFunction(()=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes('제비깃'),null,{timeout:12000});
   if(want('ridge'))await sample('ridge');
   if(want('field')){
     await p.keyboard.press('e');
     await p.waitForFunction(()=>preview.wild&&!preview.flight);
     await sample('field');
     await start(4);
   }
 }
 if(focus.includes('approach')){
   const models=[];
   p.on('request',r=>{if(r.url().includes('/keeper-figures/'))models.push(r.url())});
   await p.evaluate(async()=>{
     const {ground}=await import('/src/v2/ground.js');
     Object.assign(preview.p,{x:-4,z:91,y:ground(-4,91),grounded:true,vx:0,vz:-5,vy:0});
     preview.look(0);
   });
   await p.keyboard.down('w');
   try{await p.waitForFunction(()=>preview.streaming.approach==='balance',null,{timeout:8000})}
   finally{await p.keyboard.up('w')}
   await p.evaluate(()=>preview.visit('balance'));
   await p.waitForFunction(()=>preview.temple?.inside==='balance'&&!preview.flight);
   const requests=models.map(url=>new URL(url).pathname.split('/').at(-1)).sort();
   console.log('approach model requests',requests);
   // The arena has one separate model of the shared attack props. Keep
   // this exact so duplicate transfers of either mesh fail the test.
   assert.deepEqual(requests,['balance.bin','relics.glb']);
   assert.ok(await p.evaluate(()=>preview.temple.room.shrineJewels.root.getObjectByName('Keeper').userData.edition));
   console.log('PASS single transfer during approach and entry');
   await p.evaluate(()=>preview.temple.leave());
   await p.waitForFunction(()=>!preview.temple&&!preview.flight&&!preview.film);
 }
 if(focus.includes('roundtrip')){
   const blocks=await p.evaluate(()=>preview.field.blocks.length);
   let initial;
   for(let pass=0;pass<2;pass++){
     await p.evaluate(async()=>{
       const {ground}=await import('/src/v2/ground.js');
       Object.assign(preview.p,{x:-4.1,z:51,y:ground(-4.1,51),grounded:true,vx:0,vz:0,vy:0});
     });
     await p.waitForFunction(()=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes('제비깃'));
     await p.keyboard.press('e');
     await p.waitForFunction(()=>preview.wild&&!preview.flight);
     const lights=await p.evaluate(()=>{
       const lamps=[];
       preview.scene.traverseVisible(o=>{if(o.isPointLight&&o.name==='채집물 불빛')lamps.push(o.intensity)});
       return [lamps.length,preview.field.sites.filter(s=>s.cands&&!s.cands[1]&&s.kind!=='salt').length];
     });
     assert.ok(lights[1]>0&&lights[0]===lights[1],'one stable light per rare pickup: '+lights);
     const state=await p.evaluate(()=>({blocks:preview.field.blocks.length,items:preview.field.sites.map(s=>[s.kind,s.seed])}));
     if(pass){assert.deepEqual(state,initial);break}
     initial=state;
     await p.evaluate(async()=>{
       const {land,PORT}=await import('/src/v2/field.js'),x=PORT.x+1.04,z=PORT.z-1.6;
       Object.assign(preview.p,{x,z,y:land(x,z),grounded:true,vx:0,vz:0,vy:0});
     });
     await p.waitForFunction(()=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes('별돛나루'));
     await p.keyboard.press('e');
     await p.waitForFunction(()=>!preview.wild&&!preview.film&&!preview.flight);
     await p.evaluate(()=>preview.visit('balance'));
     await p.waitForFunction(()=>preview.temple?.inside==='balance'&&!preview.flight);
     assert.equal(await p.evaluate(()=>preview.streaming.field),false);
     assert.equal(await p.evaluate(()=>preview.field.blocks.length),blocks);
     await p.evaluate(()=>preview.temple.leave());
     await p.waitForFunction(()=>!preview.temple&&!preview.flight);
   }
   console.log('PASS rebuild and collision count',blocks,initial.blocks);
 }
 if(want('rooms')){
   let seed;
   for(const place of ['shadow','water','balance','shadow']){
     await p.waitForFunction(()=>!preview.flight&&!preview.temple&&!preview.film);
     await p.evaluate(id=>preview.visit(id),place);
     await p.waitForFunction(id=>preview.temple?.inside===id&&!preview.flight,place);
     const back=place==='shadow'&&seed!==undefined;
     const state=await p.evaluate(()=>{const t=preview.temple;return {seed:t.room.seed,count:t.rooms.size,edition:t.room.shrineJewels?.root.getObjectByName('Keeper')?.userData.edition}});
     assert.ok(state.edition);
     if(back)assert.equal(state.seed,seed);else if(place==='shadow')seed=state.seed;
     await sample(back?'revisit':place);
     await p.evaluate(()=>preview.temple.leave());
   }
   if(!process.env.PLANET_BASE)for(const r of rows)assert.ok(r.rooms.length<=2,'inactive rooms retained');
 }
 assert.deepEqual(errors,[]);
 }finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
