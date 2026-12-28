// Verify all gatehouses at their coastal or glacier coordinates on an isolated audit save.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('tmp','vistas-'+Date.now());fs.mkdirSync(out);console.log(out);
const rows=[],errors=[];
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});try{
const p=await b.newPage({viewport:{width:896,height:504},serviceWorkers:'block'});p.setDefaultTimeout(120000);
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/error|warning/.test(m.type())&&!/GPU stall|fonts|WebGL warning/.test(m.text())){console.log(m.text().slice(-260));if(m.text().includes('Shader Error'))errors.push(m.text())}});
await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
for(const chapter of [4,5]){
await p.goto((process.env.AUDIT_URL||'http://127.0.0.1:5512')+'/?chapter='+chapter+'&audit',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);

await p.waitForFunction(()=>!preview.flight&&!preview.film);
const ids=await p.evaluate(async()=> (await import('/src/core/Journey.js')).gates.filter(g=>g.ice===preview.ice).map(g=>g.id));
for(const key of ids){
 const result=await p.evaluate(async key=>{
  const {gates}=await import('/src/core/Journey.js'),{ground}=await import('/src/v2/ground.js');
  const g=gates.find(g=>g.id===key),angle=key==='water'?Math.PI/2:0;
  const x=g.x-Math.sin(angle)*4,z=g.z+Math.cos(angle)*4;
  Object.assign(preview.p,{x,z,y:g.ice?1.5:ground(x,z),vy:0,grounded:true});
  preview.look(angle);
  const root=preview.scene.getObjectByName(g.name);
  const wing=root?.getObjectByName(key+'_Gate');
  const {blocked}=await import('/src/v2/travel.js');
  const steps=Array.from({length:9},(_,j)=>j*.25);
  const clear=g.ice||steps.every(d=>!blocked(g.x-Math.sin(angle)*d,g.z+Math.cos(angle)*d,root.position.y,preview.blocks));
  const prompt=preview.paths.near({x:g.x,z:g.z,grounded:true},g.ice)?.id;
  return {key,wing:!!wing?.geometry?.attributes.color,clear,prompt};
 },key);
 await p.waitForTimeout(700);
 assert.equal(result.prompt,key);
 assert.ok(result.wing&&result.clear,JSON.stringify(result));
 rows.push(result);
 console.log('PASS',key,'gatehouse and interaction');
 await p.screenshot({path:out+'/'+key+'-gate.jpg',quality:92});
 if(key==='shadow'){
   for(const [width,height] of [[1280,720],[1024,768],[768,1024],[390,844],[844,390],[640,360],[896,504]]){
     await p.setViewportSize({width,height});await p.waitForTimeout(350);
     await p.screenshot({path:out+'/gate-'+width+'.jpg',quality:89});
   }
 }
}
}
assert.equal(rows.length,6);
assert.deepEqual(errors,[]);
}finally{await require('./end-play.cjs')(b)}})().catch(e=>{console.error(e);process.exitCode=1})
