// Against the local game only. Synthetic save and an isolated Chrome profile.
const {session,sunny}=require('./journey-fixture.cjs');
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('tmp','light-'+Date.now());
fs.mkdirSync(out,{recursive:true});console.log(out);
const errors=[],rows=[];
(async()=>{
 const {ground}=await import('../src/v2/ground.js');
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
   const p=await session(b,{seed:{...sunny,rest:'harbour',berth:'dock'},errors,prepare:p=>p.addInitScript(()=>{
     if(location.search==='?audit')history.replaceState(null,'','?audit&art=0');
   })});
   const shot=id=>p.screenshot({path:path.join(out,id+'.jpg'),quality:93});
   const delay=t=>p.waitForTimeout(t);
   await p.waitForSelector('#art-check');
   await p.evaluate(()=>{preview.pace.select('detail')});
   await p.setViewportSize({width:854,height:480});
   const place=async(x,z,yaw,y=ground(x,z))=>{await p.evaluate(({x,z,yaw,y})=>{
     Object.assign(preview.p,{x,z,y,vx:0,vy:0,vz:0,grounded:true,swim:false});preview.look(yaw);
   },{x,z,yaw,y});await delay(620)};
   const change=async(sign,target)=>{
     await p.locator('#art-check button').nth(sign>0?1:0).click();
     const stage=await p.evaluate(()=>preview.artLevel.value);assert.equal(stage,target);
   };
   const measure=async(stage,n)=>{
     const stats=await p.evaluate(async n=>{
       const {renderer:r}=preview;
       let last=0,frames=[];
       for(let i=0;i<n+6;i++){
         const t=await new Promise(requestAnimationFrame);
         if(i>=6)frames.push(t-last);
         last=t;
       }
       frames.sort((a,b)=>a-b);
       const {calls,triangles}=r.info.render,{geometries,textures}=r.info.memory;
       return {n,p50:+frames[Math.floor(n*.5)].toFixed(2),p95:+frames[Math.ceil(.95*n)-1].toFixed(2),
         calls,triangles,geometries,textures,pressure:preview.artBudget.pressure,
         size:[r.domElement.width,r.domElement.height],gl:r.getContext().getError()};
     },n);
     assert.equal(stats.gl,0);assert.equal(stats.pressure,0);assert(stats.calls>10);rows.push({stage,...stats});
   };
   await change(-1,0);
   for(let i=0;i<=10;i++){
     if(i)await change(1,i);
     await place(-25,51,0);
     await measure(i,i===0||i===10?60:14);
     if([0,4,8,10].includes(i))await shot('stage-'+i);
     const from=await p.evaluate(()=>preview.p.z);
     await p.keyboard.down('w');
     try{await p.waitForFunction(z=>preview.p.z<z-.12,from,{timeout:5500})}finally{await p.keyboard.up('w')}
     await p.keyboard.press('Space');
     await p.waitForFunction(()=>preview.p.vy>0||!preview.p.grounded,null,{timeout:3500});
   }
   await change(1,10);
   for(let i=9;i>=0;i--)await change(-1,i);
   await change(-1,0);
   await place(-2.13,92,-.36,1.76);
   await shot('cask-0');
   for(let i=1;i<=10;i++)await change(1,i);
   await delay(450);await shot('cask-10');
   await p.emulateMedia({reducedMotion:'reduce'});await delay(350);
   assert.equal(await p.evaluate(()=>preview.scene.getObjectByName('바람에 실린 꽃잎').visible),false);
   await p.evaluate(()=>preview.pace.select('speed'));await delay(380);
   assert.equal(await p.evaluate(()=>preview.artBudget.pressure),3);
   for(const [width,height] of [[1280,720],[1024,768],[768,1024],[844,390],[390,844],[640,360]]){
      await p.setViewportSize({width,height});await delay(370);
      const rect=await p.locator('#art-check').boundingBox();
      assert(rect.x>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height);
      await shot('panel-'+width);
   }
   assert.deepEqual(errors,[]);console.log('PASS 0–10 and back, walk and jump, low motion, speed, panel sizes');
   console.log(rows[0],rows.at(-1));await p.context().close();
 }finally{
   fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify({rows,errors},null,2));
   await require('./end-play.cjs')(b);
 }
})().catch(error=>{console.error(error,errors);process.exitCode=1});
