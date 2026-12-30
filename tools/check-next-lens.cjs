// Is the parcel and the reader in view *throughout* the cut? A beam,
// mast or chalkboard can occlude the child between the previous samples.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(base,/^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const folder=path.resolve('reports/2026-12-29/starlit-post','angle-'+Date.now());
fs.mkdirSync(folder);console.log(folder);
const errors=[],report=[];
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text().slice(0,300))});
   p.setDefaultTimeout(120000);
   await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
   await p.goto(base+'/?chapter=6&echo&audit',{waitUntil:'domcontentloaded'});
   await p.locator('#signalStart button').click();
   await p.waitForFunction(()=>window.preview&&preview.faraway&&preview.film?.id==='send');
   await p.evaluate(()=>{preview.film.t=13.95});
   await p.waitForFunction(()=>preview.film.far&&preview.film.t>=14.2);
   for(const [w,h] of [[1280,720],[390,844],[768,1024],[844,390],[1024,768]]){
     // Each audit renders 51 frames synchronously. Keep its next viewport
     // independent of the length of the preceding GPU readback.
     await p.evaluate(()=>{if(preview.film?.id!=='send')throw Error('scene already ended');preview.film.t=14.22});
     await p.setViewportSize({width:w,height:h});
     await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&Math.abs(preview.camera.aspect-w/h)<.0001,[w,h],{timeout:6500}).catch(async error=>{
       console.error('resize',w,h,await p.evaluate(()=>[innerWidth,innerHeight,preview.camera.aspect,preview.film?.id,preview.film?.t]));throw error;
     });
     const result=await p.evaluate(async()=>{
       const T=await import('three');
       const {faraway,renderer:r,camera:c}=preview,s=faraway.scene;
       const root=s.getObjectByName('다음 여행자의 배'),[child,parcel]=root.children;
       const ray=new T.Raycaster(),axis=new T.Vector2();
       const h=240,w=Math.round(c.aspect*h),target=new T.WebGLRenderTarget(w,h),old=r.getRenderTarget();
       const painted=new Uint8Array(w*h*4),removed=new Uint8Array(w*h*4);
       const mat=()=>{s.updateMatrixWorld(true);c.updateMatrixWorld(true)};
       const subjects=[];
       s.traverse(o=>{if(o.isMesh&&o.material&&!o.isInstancedMesh)subjects.push(o)});
       const first=()=>{
         ray.setFromCamera(axis,c);
         for(const a of ray.intersectObjects(subjects,false)){
           const labels=[];
           let visible=true;
           for(let q=a.object;q;q=q.parent){if(!q.visible)visible=false;labels.push(q.name||q.type)}
           if(!visible)continue;
           return [a.distance.toFixed(3),labels.join('/'),a.object.material.name,a.object.id];
         }
       };
       const read=buf=>{r.render(s,c);r.readRenderTargetPixels(target,0,0,w,h,buf)};
       const coverage=o=>{
         o.visible=false;read(removed);o.visible=true;
         let n=0;
         for(let i=0;i<removed.length;i+=4)if(Math.abs(painted[i]-removed[i])+Math.abs(painted[i+1]-removed[i+1])+Math.abs(painted[i+2]-removed[i+2])>12)n++;
         return Math.round(10000*n/w/h)/100;
       };
       // Test the actual surface of each leaf. Coverage alone can miss a
       // hand crossing the rightmost character or a clipped left photograph.
       const clearPaper=(left=false)=>{
         const page=child.getObjectByName('내가 남긴 첫 물음');
         const xyz=page.geometry.attributes.position,start=left?0:4;
         const get=i=>new T.Vector3().fromBufferAttribute(xyz,start+i);
         let off=0,obscured=0;
         for(const x of (left?[.09,.5,.904]:[.133,.5,.84]))for(const y of (left?[.52,.68,.74]:[.26,.39,.51,.64,.75])){
           const ndc=get(0).lerp(get(1),x).lerp(get(3).lerp(get(2),x),y).applyMatrix4(page.matrixWorld).project(c);
           if(Math.abs(ndc.x)>.998||Math.abs(ndc.y)>.998){off++;continue}
           ray.setFromCamera(axis.set(ndc.x,ndc.y),c);
           const hit=ray.intersectObjects(subjects,false).find(a=>{
             for(let q=a.object;q;q=q.parent)if(!q.visible)return false;
             return true;
           });
           if(hit?.object!==page)obscured++;
         }
         axis.set(0,0);return {off,obscured};
       };
       const rows=[];
       try{
         for(const t of [5.01,6.5,8.7,9.45,9.5,9.6,9.9,10.4,11,11.6,12.2,12.8,13.4,14.41,14.53,16.1,17.9]){
           faraway.other(t,0,preview.last.pages[0]);mat();
           r.setRenderTarget(target);read(painted);
           const ch=coverage(child),box=coverage(parcel);
           const leaf=t>=11.52&&t<14.5?coverage(child.getObjectByName('내가 남긴 첫 물음')):0;
           const row={t,ch,box,leaf,hit:first(),eye:c.position.toArray()};
           if(leaf>0){
             row.ink=clearPaper();
             if(t<=12.2)row.left=clearPaper(true);
           }
           if([5.01,9.45,9.5,9.9,11,11.6,12.8,14.41,14.53,16.1].includes(t)||ch<.3){
             r.setRenderTarget(old);r.render(s,c);
             row.data=r.domElement.toDataURL('image/jpeg',.87).split(',')[1];
           }
           rows.push(row);
         }
       }finally{r.setRenderTarget(old);target.dispose()}
       return rows;
     });
     for(const row of result){
       if(row.data)fs.writeFileSync(path.join(folder,w+'-'+row.t+'.jpg'),Buffer.from(row.data,'base64'));
       delete row.data;
     }
     console.log(w,result.map(({t,ch,box})=>t+'s='+ch+'/'+box).join(' '));
     for(const r of result.filter(r=>r.ch<.35).slice(0,2))console.log(w,r.t,r.hit);
     report.push({w,h,result});
   }
   for(const {w,result} of report){
     const covered=result.filter(r=>r.ink&&(r.ink.off||r.ink.obscured||r.left?.off));
     assert.equal(covered.length,0,JSON.stringify([w,covered.map(({t,ink,left})=>[t,ink,left])]));
     assert.ok(result.every(r=>r.ch>.34),w+' reader occluded');
     assert.ok(result.filter(r=>r.t<11.52).every(r=>r.box>.14),w+' parcel occluded');
     assert.ok(result.filter(r=>r.t>=11.52&&r.t<14.5).every(r=>r.leaf>12),w+' handwriting occluded');
   }
   assert.deepEqual(errors,[]);
 }finally{
   fs.writeFileSync(path.join(folder,'coverage.json'),JSON.stringify({report,errors},null,2));
   await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
