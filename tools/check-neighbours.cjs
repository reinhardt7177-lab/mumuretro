// Exercise conversations through E, then project the animated face, hat
// and held item against the real chat window. No player save or counter.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const origin=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(origin,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const folder=path.resolve('reports/2026-12-29/starlit-post','portraits-'+Date.now());
fs.mkdirSync(folder);console.log(folder);
const fallback=!!process.env.NO_KIT,base=!!process.env.OLD_PORTRAIT,small=!!process.env.QUICK,rows=[],errors=[];
const views=[[1280,720],[1024,768],[768,1024],[390,844],[844,390],[640,360],[512,384],[384,512],[195,422],[422,195]];
const people=[
 ['baker','소담','ChestnutPlate',.87,1.13],['porter','토리','ApprenticeParcel',1.04,.58],
 ['captain','모래 선장','MailBell',-.42,-.91],['fisher','잔물','KingfisherReel',1.07,-.6],
 ['yeoul','여울','FoldingRule',-.99,.17],['keeper','흰솔','WindAlmanac',1.01,1.08]
].filter(([id])=>!process.argv[2]||process.argv.slice(2).includes(id));
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 let p;
 try{
   p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text().slice(0,240))});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   if(process.env.NO_KIT)await p.route(/(?:neighbours|tailoring)\.(bin|glb)$/,route=>route.fulfill({status:200,body:'broken'}));
   if(process.env.NO_COAT)await p.route(/tailoring\.(bin|glb)$/,route=>route.fulfill({status:200,body:'broken'}));
   const snap=id=>p.screenshot({path:path.join(folder,id+'.jpg'),quality:89,scale:'css'});
   const open=async n=>{
     await p.goto(origin+'/?audit&chapter='+n,{waitUntil:'domcontentloaded'});
     await p.waitForFunction(()=>window.preview&&!preview.film&&!preview.flight&&document.querySelector('#load').hidden);
   };
   let region=null;
   for(const [id,name,item,dx,dz] of people){
     const n=id==='keeper'?2:4;
     if(n!==region){region=n;await open(n)}
     await p.evaluate(([name,dx,dz])=>{
       const {position:{x,y,z}}=preview.scene.getObjectByName(name);
       Object.assign(preview.p,{x:x+dx,y:1.5,z:z+dz,grounded:true,vx:0,vy:0,vz:0,swim:false});preview.look(0);
     },[name,dx,dz]);
     try{
       await p.waitForFunction(n=>document.querySelector('#use:not([hidden])')?.textContent.includes(n),name,{timeout:9000});
     }catch(e){
       console.error(name,await p.evaluate(()=>[document.querySelector('#use').textContent,preview.p.x,preview.p.z,preview.arrived]));throw e;
     }
     await p.keyboard.press('e');await p.waitForSelector('#chat[open]');
     await p.waitForTimeout(455);
     assert.match(await p.locator('#who').textContent(),new RegExp(name));
     const cases=small||base?views.filter(([w])=>w===1280||w===844||w===390):views;
     for(const [w,h] of cases){
       await p.setViewportSize({width:w,height:h});
       await p.waitForFunction(([w,h])=>Math.abs(preview.camera.aspect-w/h)<.0001,[w,h]);
       const row=await p.evaluate(async([name,id,item])=>{
         await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
         const {scene,camera}=preview;
         const body=scene.getObjectByName(name),crown=body.getObjectByName('Crown_'+id),hand=body.getObjectByName(item);
         const face=body.getObjectByName('머리').children.at(-1).children[0];
         const uniform=['Coat_','Left_','Right_'].map(part=>body.getObjectByName(part+id));
         if(id==='porter')uniform.push(body.getObjectByName('StepLeft'),body.getObjectByName('StepRight'));
         const rect=document.querySelector('#chat').getBoundingClientRect();
         const q=camera.position.clone(),round=Math.round;
         function measure(o){
           if(!o)return null;
           for(let k=o;k;k=k.parent)if(!k.visible)return null;
           const pos=o.geometry.attributes.position;
           let x0=1e4,y0=1e4,x1=0,y1=0,lost=0;
           for(let i=0;i<pos.count;i++){
             q.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).project(camera);
             const x=(q.x+1)*innerWidth*.5,y=(1-q.y)*innerHeight*.5;
             x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
             if(x<0||y<0||x>innerWidth||y>innerHeight||x>rect.left&&x<rect.right&&y>rect.top&&y<rect.bottom)lost++;
           }
           return [round(x0),round(y0),round(x1),round(y1),round(100*lost/pos.count)];
         }
         const dialog=document.querySelector('#chat');
         const buttons=[...dialog.querySelectorAll('button')].filter(b=>b.getClientRects().length);
         const targets=buttons.map(b=>{
           const a=b.getBoundingClientRect();
           return [round(a.width),round(a.height),a.left>=rect.left-.5&&a.right<=rect.right+.5&&a.top-rect.top+dialog.scrollTop>=0&&a.bottom-rect.top+dialog.scrollTop<=dialog.scrollHeight+2];
         });
         const T=await import('three'),ray=new T.Raycaster(),occluders=[];
         const meshes=[];
         scene.traverseVisible(o=>{if(o.isMesh&&o!==face&&o.layers.test(camera.layers)&&o.material.visible&&(!o.material.transparent||o.material.opacity>.98)&&!o.material.alphaTest)meshes.push(o)});
         for(const side of [-1,1]){
           const eye=new T.Vector3(.18*side,-.014,.466).applyMatrix4(face.matrixWorld);
           const dir=eye.sub(camera.position);
           ray.far=dir.length()-.016;ray.set(camera.position,dir.normalize());
           const collision=ray.intersectObjects(meshes,false)[0];
           if(collision)occluders.push([side,collision.object.name||collision.object.parent.name||collision.object.geometry.type,round(collision.distance*100)]);
         }
         const mark=body.getObjectByName(id==='baker'?'BunStamp':id==='porter'?'ReturnedFlower':'~');
         const suit=uniform.filter(Boolean).length;
         const triangles=uniform.reduce((s,o)=>s+(o?.geometry.index.count||0)/3,0);
         return {suit,triangles,hat:measure(crown),tool:measure(hand),face:measure(face),stamp:measure(mark),occluders,targets,
           dialog:[rect.left,rect.top,rect.right,rect.bottom].map(round),overflow:dialog.scrollWidth-dialog.clientWidth,scroll:dialog.scrollHeight-dialog.clientHeight,
           userCanScroll:['auto','scroll'].includes(getComputedStyle(dialog).overflowY)};
       },[name,id,item]);
       rows.push({id,w,h,...row});
       if(w===1280||w===844||w===390||process.env.ALL_PORTRAITS)await snap(id+'-'+w);
     }
     console.log(id,cases.length,rows.filter(r=>r.id===id).map(r=>r.face?.[4]+'/'+r.hat?.[4]+'/'+r.tool?.[4]).join(' '));
     if(!base&&!fallback&&['baker','porter'].includes(id)){
       const mark=id==='baker'?'BunStamp':'ReturnedFlower';
       assert.equal(await p.evaluate(([name,mark])=>preview.scene.getObjectByName(name).getObjectByName(mark).visible,[name,mark]),true);
       await p.evaluate(()=>{preview.lettersState.replied=false});
       await p.waitForFunction(([name,mark])=>!preview.scene.getObjectByName(name).getObjectByName(mark).visible,[name,mark],{timeout:5000});
       await p.evaluate(()=>{preview.lettersState.replied=true});
     }
     await p.keyboard.press('Escape');await p.waitForSelector('#chat[open]',{state:'detached'});
     assert.equal(await p.evaluate(()=>!!preview.camera.view?.enabled),false);
     await p.setViewportSize({width:1280,height:720});
   }
   assert.deepEqual(errors,[]);
   if(!base){
     for(const row of rows){
       assert.ok(row.face&&(fallback?!row.hat&&!row.tool:row.hat&&row.tool),row.id+' missing portrait prop');
       assert.equal(row.suit,fallback||process.env.NO_COAT?0:row.id==='porter'?5:3,row.id+' uniform');
       const [x,y,r,b]=row.dialog;
       assert.ok(x>=0&&y>=0&&r<=row.w&&b<=row.h&&!row.overflow&&(!row.scroll||row.userCanScroll),'dialog clip '+JSON.stringify(row));
       assert.ok(row.targets.length>=2&&row.targets.every(([w,h,fit])=>w>=44&&h>=44&&fit),'hidden choices '+JSON.stringify(row));
       assert.deepEqual(row.occluders,[],'eye ray '+JSON.stringify(row));
       assert.ok(row.face[4]===0&&(fallback||row.hat[4]===0),'portrait fit '+JSON.stringify(row));
     }
   }
   console.log('PASS portraits',rows.length);
 }catch(error){if(errors.length)console.error(errors);if(p)await p.screenshot({path:path.join(folder,'failed.jpg'),timeout:5000}).catch(()=>{});throw error}
 finally{
   fs.writeFileSync(path.join(folder,'views.json'),JSON.stringify({rows,errors},null,1));
   await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
