// Exercise browser gzip and the unsupported / corrupted response paths.
// Use play-isolated.cjs. The test document has no game, saves or analytics.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs');
const root=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(root,/^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const imports=fs.readFileSync('index.html','utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0];
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
   const p=await b.newPage({serviceWorkers:'block'}),errors=[],calls=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route(root+'/',r=>r.fulfill({body:'<!doctype html>'+imports,contentType:'text/html'}));
   let mode='good';
   await p.route('**/assets/**',route=>{
     const url=new URL(route.request().url()).pathname,packed=url.endsWith('.bin');
     calls.push(url);
     if(mode==='outage'||mode==='transient'&&calls.length<=2)return route.abort('connectionreset');
     if(mode==='ship-missing')return /starsail-v04\.(bin|glb)$/.test(url)?route.fulfill({status:503,body:''}):route.continue();
     if(mode==='fail')return route.fulfill({status:404,body:''});
     if(mode==='bad'&&packed)return route.fulfill({body:'corrupt',contentType:'application/octet-stream'});
     if(mode==='missing'&&packed)return route.fulfill({status:404,body:''});
     if(mode==='cut'&&packed)return route.abort('connectionreset');
     if(mode==='junk'&&packed)return route.fulfill({body:require('node:zlib').gzipSync('not GLB'),contentType:'application/octet-stream'});
     return route.continue();
   });
   const packed='/assets/v2/post/letters.bin',raw='/assets/models/starlit-post/letters.glb';
   const load=disable=>p.evaluate(async disable=>{
     if(disable)window.DecompressionStream=undefined;
     const {postKit}=await import('/src/v2/postalArt.js');
     const [parts,twin]=await Promise.all([postKit('letters'),postKit('letters')]);
     if(twin!==parts)throw Error('catalogue duplication');
     if(!parts)return null;
     return [...parts].map(([id,o])=>{
       const {attributes,index}=o.geometry;
       return [id,attributes.position.count,index.count,o.scale.x,o.geometry.boundingSphere.radius];
     }).sort();
   },disable);
   let baseline;
   for(const [type,expected] of [
     ['good',[packed]],['bad',[packed,raw]],['missing',[packed,raw]],['cut',[packed,raw]],['junk',[packed,raw]],['old',[raw]],['fail',[packed,raw]]
   ]){
     mode=type;calls.length=0;
     await p.goto(root+'/');
     const result=await load(mode==='old');
     assert.deepEqual(calls,expected,mode);
     if(mode==='good'){
       baseline=result;
       assert.equal(baseline.length,8);
       assert.ok(baseline.every(([,n,k,s,r])=>n>0&&k>0&&s===1/4096&&r>0));
     }
     if(mode==='fail'){
       assert.equal(result,null);
       mode='good';calls.length=0;
       assert.deepEqual(await load(false),baseline,'retry after failed fetch');
       assert.deepEqual(calls,[packed]);
     }else assert.deepEqual(result,baseline,type);
     console.log(type,'PASS');
   }
   // Reuse the same failure modes on three entry points. A bad ship
   // must not leave a rejected model in the shared template cache.
   const models=['models/starsail-v04','characters/sky-navigator/navigator-v04','v2/duelling-deck'];
   let snapshots;
   for(const type of ['good','bad','missing','cut','junk','old']){
     mode=type;calls.length=0;await p.goto(root+'/');
     const result=await p.evaluate(async({models,type})=>{
       if(type==='old')window.DecompressionStream=undefined;
       const {shipModel}=await import('/src/v2/shipPaint.js');
       const {deckArt}=await import('/src/v2/wildflowers.js');
       const {voyageModel}=await import('/src/v2/packedModel.js');
       const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
       const vessel=await shipModel();
       if(vessel!==await shipModel())throw Error('duplicate ship');
       const navigator=await voyageModel(new GLTFLoader(),'assets/'+models[1]+'.glb');
       const deck=await deckArt();
       function count({scene}){
         const rows=[];
         scene.traverse(o=>{if(o.isMesh)rows.push([o.name,o.geometry.attributes.position.count,o.skeleton?.bones.length])});
         return rows;
       }
       return [count(vessel),count(navigator),Object.entries(deck).map(([name,g])=>[name,g.attributes.position.count])];
     },{models,type});
     const expected=models.flatMap(id=>{
       const raw='/assets/'+id+'.glb',pack='/assets/v2/voyage/'+id.split('/').at(-1)+'.bin';
       return type==='good'?[pack]:type==='old'?[raw]:[pack,raw];
     });
     assert.deepEqual(calls,expected,'voyage '+type);
     if(!snapshots){snapshots=result;assert.ok(result.every(rows=>rows.length>1));assert.ok(result[1].some(row=>row[2]>0))}
     assert.deepEqual(result,snapshots,'mesh signature '+type);
     console.log('voyage',type,result.map(rows=>rows.length),'PASS');
   }
   for(const mock of ['transient','outage','fail']){
     await p.goto(root+'/');mode=mock;calls.length=0;
     const loaded=await p.evaluate(async()=>{
       const {sceneryKit}=await import('/src/v2/postalArt.js');
       const [first,second]=await Promise.all([sceneryKit('waterworks'),sceneryKit('waterworks')]);
       return [first===second,first?.size??0];
     });
     const binary='/assets/v2/post/waterworks.bin',ordinary='/assets/models/starlit-post/waterworks.glb';
     assert.deepEqual(loaded,[true,mock==='transient'?9:0]);
     assert.deepEqual(calls,mock==='outage'?[binary,ordinary,binary,ordinary]:mock==='transient'?[binary,ordinary,binary]:[binary,ordinary]);
     console.log('PASS | shared scenery delivery',mock);
   }
   // The voyage template groups the ship with the sky and optional art.
   // Two callers must see the same error, and a later request must work.
   mode='ship-missing';calls.length=0;await p.goto(root+'/');
   const fail=await p.evaluate(async()=>{
     const {prefetch}=await import('/src/v2/starship.js');
     const a=prefetch(),b=prefetch();
     const pair=await Promise.allSettled([a,b]);
     return [a===b,...pair.map(q=>q.status)];
   });
   assert.deepEqual(fail,[true,'rejected','rejected']);
   const attempts=()=>calls.filter(url=>/starsail-v04\.(bin|glb)$/.test(url));
   assert.deepEqual(attempts(),['/assets/v2/voyage/starsail-v04.bin','/assets/models/starsail-v04.glb']);
   mode='good';calls.length=0;
   const recovered=await p.evaluate(async()=>{
     const {prefetch}=await import('/src/v2/starship.js');
     const [vessel,paint,letters,tackle]=await prefetch();
     const {shipModel}=await import('/src/v2/shipPaint.js');
     return [vessel===await shipModel(),!!paint.sky,letters.has('RedLoops'),tackle.has('PostWatch')];
   });
   assert.deepEqual(recovered,[true,true,true,true]);
   assert.deepEqual(attempts(),['/assets/v2/voyage/starsail-v04.bin']);
   console.log('PASS | ship lost on both paths, next boarding obtained one model');
   assert.deepEqual(errors,[]);
 }finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
