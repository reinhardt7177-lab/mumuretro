// Quantify the visible contribution of the pilot during the opening.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const origin=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(origin,/^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const folder=path.resolve('reports/2026-12-29/starlit-post','flight-'+Date.now());
fs.mkdirSync(folder);console.log(folder);
const errors=[];
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text().slice(0,360))});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.goto(origin+'/?chapter=0&audit',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.preview?.temple?.voyage?.intro&&document.querySelector('#signalStart button'));
   const result=await p.evaluate(async()=>{
     const T=await import('three'),{renderer:r,camera:c,temple:t}=preview,s=t.scene;
     const actor=t.actor.mesh,body=actor.children[0],f=t.voyage;
     const dims=[[1280,720],[390,844],[844,390],[1024,768],[768,1024]];
     const original=c.aspect,old=r.getRenderTarget(),shadow=r.shadowMap.autoUpdate,rows=[];
     const paper=s.getObjectByName('FarCabinet'),far=s.getObjectByName('FarNavigator');
     if(!far)throw Error('missing long-lens model');
     const elements=[];
     body.traverseVisible(o=>{if(o.isMesh)elements.push([o.name,o.geometry.index?.count/3||o.geometry.attributes.position.count/3,o.material.name])});
     const pos=new T.Vector3(),actorAt=new T.Vector3();
     const lens=(w,h)=>{
       const target=new T.WebGLRenderTarget(w,h),a=new Uint8Array(w*h*4),b=new Uint8Array(w*h*4);
       target.isXRRenderTarget=true;target.texture.colorSpace=r.outputColorSpace;
       c.aspect=w/h;c.updateProjectionMatrix();
       r.setRenderTarget(target);
       const read=buffer=>{r.render(s,c);r.readRenderTargetPixels(target,0,0,w,h,buffer)};
       try{
         for(const intro of [true,false])for(const [time,x,y,vx,vy=0] of [
           [.1,0,0,0],[1.2,4,2,11],[2.2,7,0,0],[3.7,-5,-2,-11],[5.8,-6,0,3],[7.2,0,6,0],[f.end-.26,3,-2,0],
           [2.6,-15,-6.5,-10,4],[3.5,15,6.5,-9,-5],[5,0,3,0,-8],[4,0,-3,0,8]
         ]){
           Object.assign(f,{t:time,x,y,vx,vy,intro});
           t.step(0,{x:0,y:0});
           if(!t.flying)throw Error('premature arrival');
           const shown=actor.visible,proxy=far.visible;
           actor.visible=true;far.visible=false;read(a);
           const tris=r.info.render.triangles,draws=r.info.render.calls;
           actor.visible=shown;far.visible=proxy;read(b);
           let pixels=0,bright=0,x0=w,y0=h,x1=-1,y1=-1;
           for(let i=0;i<a.length;i+=4){
             const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
             if(d<=6)continue;
             const col=i/4%w,row=h-1-Math.floor(i/4/w);
             pixels++;if(d>32)bright++;
             x0=Math.min(x0,col);y0=Math.min(y0,row);x1=Math.max(x1,col);y1=Math.max(y1,row);
           }
           actor.getWorldPosition(actorAt);
           const p=pos.copy(actorAt).project(c);
           const foot=[Math.round((p.x+1)*w/2),Math.round((1-p.y)*h/2)];
           rows.push({w,h,time,x,y,vx,vy,intro,shown,foot,pixels,bright,rect:pixels?[x0,y0,x1,y1]:null,draws,tris,
             actor:body.name,proxy,cost:tris-r.info.render.triangles,calls:draws-r.info.render.calls});
         }
       }finally{r.setRenderTarget(old);target.dispose()}
     };
     let deck;
     try{
       r.shadowMap.autoUpdate=false;
       for(const [w,h] of dims)lens(w,h);
       c.aspect=original;c.updateProjectionMatrix();
       f.intro=true;t.step(0,{x:0,y:0,action:true});
       const atStern=paper?.visible,boarded=actor.visible&&body.visible&&!far.visible;
       t.actor.setAt(3.9,1.47,-1);
       t.step(0,{x:0,y:0});
       deck={atStern,boarded,near:paper?.visible};
     }finally{
       c.aspect=original;c.updateProjectionMatrix();r.shadowMap.autoUpdate=shadow;r.setRenderTarget(old);
     }
     return {elements,rows,deck};
   });
   fs.writeFileSync(path.join(folder,'report.json'),JSON.stringify(result,null,1));
   for(const w of new Set(result.rows.map(r=>r.w))){
     const grp=result.rows.filter(r=>r.w===w);
     console.log(w,grp.map(r=>r.pixels).join('/'),'max bright',Math.max(...grp.map(r=>r.bright)));
   }
   console.log('deck',result.deck);
   for(const row of result.rows){
     assert.ok(!row.shown&&row.proxy,'only the far navigator should be drawn while flying');
     assert.ok(row.cost>50000&&row.calls>=12,'flight cost');
     assert.ok(row.bright<row.w*row.h*.00024,'check pilot silhouette '+JSON.stringify(row));
   }
   assert.deepEqual(errors,[]);
   assert.deepEqual(result.deck,{atStern:true,boarded:true,near:false});
 }finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
