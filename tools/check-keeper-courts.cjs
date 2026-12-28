// Isolated browser. Use actual entry/exit and input, then move to a known inspection point.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('tmp','keep-play-'+Date.now());fs.mkdirSync(out);console.log(out);
const rows=[],errors=[];
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});try{
const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});p.setDefaultTimeout(120000);
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/error|warning/.test(m.type())&&!/GPU stall|fonts|WebGL warning/.test(m.text())){console.log(m.text().slice(-260));if(m.text().includes('Shader Error'))errors.push(m.text())}});
await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
await p.goto((process.env.AUDIT_URL||'http://127.0.0.1:5512')+'/?chapter=4&audit',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
const spots={shadow:[0,-58.4],sift:[0,-46.5],water:[0,-71.5],balance:[0,-55.1],fire:[0,-48],strata:[0,-63.8]};
for(const key of process.argv.length>2?process.argv.slice(2):Object.keys(spots)){
 await p.waitForFunction(()=>!preview.flight&&!preview.film&&!preview.temple);
 await p.evaluate(k=>preview.visit(k),key);
 await p.waitForFunction(k=>preview.temple?.inside===k&&!preview.flight,key);
 await p.waitForTimeout(650);
 // The first water parcel is directly ahead of the player.
 const keypress=key==='water'?'d':'w',axis=key==='water'?'x':'z';
 const start=await p.evaluate(axis=>preview.temple.actor.position[axis],axis);
 await p.keyboard.down(keypress);
 try{await p.waitForFunction(([axis,from])=>Math.abs(preview.temple.actor.position[axis]-from)>.25,[axis,start],{timeout:15000})}
 catch(e){console.log(key,start,await p.evaluate(()=>[preview.temple.actor.position,preview.temple.talk.active,document.querySelector('dialog[open]')?.id]));throw e}
 finally{await p.keyboard.up(keypress)}
 const seen=await p.evaluate(()=>{
   const {actor,room}=preview.temple;
   const visible=[];
   room.scene.traverseVisible(o=>{if(o.name==='Keeper'&&o.isMesh)visible.push(o)});
   if(visible.length!==1||visible[0].material.name!=='Keeper · fired enamel')throw Error(room.spec.id+' visible guardian');
   return {id:room.spec.id,moved:actor.position.z,art:room.shrineJewels?.root?.getObjectByName('Keeper')?.userData.edition,vista:room.vista?.children.map(o=>o.name).sort(),awake:room.final.eyes?.awake};
 });
 assert.equal(seen.art,(await p.evaluate(async key=>(await import('/src/v2/keeperEditions.js')).approved[key],key)),key+' wrong sculpture');
 assert.match(seen.art,/^[a-f0-9]{64}$/,key+' artwork missing');
 assert.deepEqual(seen.vista,['Court','Range','Vale'].map(layer=>key+'_'+layer));
 await p.screenshot({path:out+'/'+key+'-entry.jpg',quality:90});
 await p.evaluate(([x,z])=>{
   const {room,actor}=preview.temple;
   if(room.spec.id==='balance')room.dungeon.openDoor('shrine');
   if(room.spec.id==='fire')actor.position.y=3.2;
   actor.setAt(x,z,-1);actor._camPlaced=false;
   if(room.spec.id==='fire')actor.position.y=3.2;
 },spots[key]);
 await p.waitForTimeout(650);
 await p.evaluate(()=>{const t=preview.temple.talk;if(t.active)t.close()});
 await p.waitForTimeout(700);
 await p.screenshot({path:out+'/'+key+'-audience.jpg',quality:91});
 if(key==='strata'){
  // Walk the offer/reject/remove/restart API on this isolated puzzle.
  const check=async (count,awake)=>p.waitForFunction(([count,awake])=>{
    const {room}=preview.temple,f=room.final;
    const uniforms=room.shrineJewels.root.getObjectByName('Keeper').material.uniforms;
    return f.lit===count&&uniforms.awakening.value===awake&&f.memorySeals.every((s,i)=>{
      const a=f.altars.find(a=>a.id===s.id);
      return uniforms.lanterns.value[i].getHex()===(a.got?a.color:0x2a2430);
    });
  },[count,awake],{timeout:8000});
  await check(0,0);
  await p.evaluate(()=>{
    const f=preview.temple.room.final,o=f.orbs[0];
    f.interact(o);f.interact(f.altars.find(a=>a.id!==o.id));
    if(f.lit||f.held!==o)throw Error('Wrong offering accepted');
    f.interact(f.altars.find(a=>a.id===o.id));
  });
  await check(1,0);
  await p.evaluate(()=>{
    const f=preview.temple.room.final;
    f.interact(f.altars.find(a=>a.got));
    if(f.lit||!f.held)throw Error('Removing orb');
    f.interact(f.altars.find(a=>a.id===f.held.id));
    for(const o of f.orbs.slice(1)){
      f.interact(o);f.interact(f.altars.find(a=>a.id===o.id));
    }
  });
  await check(5,1);
  await p.screenshot({path:out+'/strata-awake.jpg',quality:92});
  await p.evaluate(()=>preview.temple.room.final.restart());
  await check(0,0);
  console.log('PASS five seals, rejection, retrieval, awakening, restart');
 }
 if(key==='shadow'){
  for(const [width,height] of [[390,844],[844,390],[1280,720]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(400);
   await p.screenshot({path:out+'/moon-'+width+'.jpg',quality:91});
  }
 }
 console.log('PASS entry, movement, art',seen.id);
 rows.push(seen);
 await p.evaluate(()=>preview.temple.leave());
 assert.equal(await p.evaluate(()=>preview.camera.zoom),1,'coast zoom should be restored');
}
assert.deepEqual(errors,[]);
fs.writeFileSync(path.join(out,'visits.json'),JSON.stringify(rows));
}finally{await require('./end-play.cjs')(b)}})().catch(e=>{console.error(e);process.exitCode=1})
