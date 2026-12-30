// Use synthetic progress and isolate the browser with tools/play-isolated.cjs.
const {session,sunny,key}=require('./journey-fixture.cjs'),{chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('reports/2026-12-29/starlit-post','postage-'+Date.now());
fs.mkdirSync(out);console.log(out);
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 const errors=[],visits=[],checks=[];
 let p;
 try{
  const open=async extra=>{
   if(p)await p.context().close();
   p=await session(b,{seed:{...sunny,cleared:[true,true,true],...extra},touch:true,errors,visits});
   await p.waitForFunction(()=>preview.scene.getObjectByName('PostSeal'),null,{timeout:17000});
  };
  const shot=id=>p.screenshot({path:path.join(out,id+'.jpg'),quality:90,scale:'css'});
  const move=async(x,y,z)=>p.evaluate(q=>{Object.assign(preview.p,q,{face:Math.PI,grounded:true,vx:0,vy:0,vz:0,gliding:false,swim:false});preview.look(0)},{x,y,z});
  const use=async()=>{await p.locator('#use').tap({timeout:6500})};
  const folio=async i=>{
   await p.waitForFunction(i=>document.querySelector('#chat')?.dataset.letter===String(i)&&preview.scene.getObjectByName('여행자의 편지').visible,i,{timeout:5000});
   for(const [width,height] of i===0||i===5?[[1280,720],[1024,768],[768,1024],[390,844],[844,390],[640,360],[512,384],[384,512],[195,422],[422,195]]:[[1280,720]]){
     await p.setViewportSize({width,height});
     await p.waitForTimeout(355);
     const row=await p.evaluate(async()=>{
       const panel=document.getElementById('chat'),r=panel.getBoundingClientRect(),bad=[];
       const el=preview.scene.getObjectByName('여행자의 편지').children.find(o=>o.visible);
       const points=el.geometry.attributes.position,c=preview.camera,v=el.position.clone();
       const box=[Infinity,Infinity,-Infinity,-Infinity];
       for(let k=0;k<points.count;k++){
         v.fromBufferAttribute(points,k).applyMatrix4(el.matrixWorld).project(c);
         const x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2;
         box[0]=Math.min(x,box[0]);box[1]=Math.min(y,box[1]);box[2]=Math.max(x,box[2]);box[3]=Math.max(y,box[3]);
       }
       if(box[0]<0||box[1]<0||box[2]>innerWidth||box[3]>innerHeight||box[2]>r.left&&box[3]>r.top)bad.push('crop');
       if(getComputedStyle(document.getElementById('quest')).visibility!=='hidden')bad.push('HUD');
       if(panel.scrollWidth>panel.clientWidth+1||r.left<-.1||r.right>innerWidth+.1)bad.push('panel');
       for(const x of panel.querySelectorAll('button')){
         x.scrollIntoView({block:'nearest',behavior:'instant'});
         const q=x.getBoundingClientRect();
         if(q.width<43.999||q.height<43.999||!x.contains(document.elementFromPoint(q.left+q.width/2,q.top+q.height/2)))bad.push(x.id||'option');
       }
       panel.scrollTop=0;return {box,bad,id:el.name};
     });
     checks.push({width,height,...row});
     if(row.bad.length||[1280,390,844,195,422].includes(width))await shot(i+'-'+width);
   }
   await p.setViewportSize({width:1280,height:720});
   await p.locator('#answers button').first().tap();if(await p.locator('#chat').isVisible())await p.locator('#leave').tap();
  };
  await open({glacier:true});
  await move(3,1.5,-17);await p.waitForFunction(()=>document.getElementById('use').innerText.includes('우체통'));await use();await folio(0);
  await move(-15,7.7,-3.1);await folio(1);await move(14.5,4.4,-14);await folio(2);
  await move(3,1.5,-17);await p.waitForFunction(()=>document.getElementById('use').innerText.includes('우체통'));await use();
  await p.locator('#answers button').filter({hasText:'눈꽃 도장 찍기'}).tap();
  await p.waitForFunction(()=>preview.film?.id==='lee'&&preview.film.t>.68);await shot('press');
  await p.waitForFunction(()=>preview.film?.id==='lee'&&preview.film.t>1.93);await shot('stamp');
  await p.locator('#skip').click();
  assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast.stamped,key),true);
  await open({});await move(-9,1,14.8);await p.waitForFunction(()=>document.getElementById('use').innerText.includes('우체통'));await use();await folio(3);
  await move(-21,2.05,24.8);await p.waitForFunction(()=>document.getElementById('use').innerText.includes('우체통'));await use();await folio(4);
  await open({posts:[false,true,true]});await move(-9,1,14.8);await p.waitForFunction(()=>document.getElementById('use').innerText.includes('우체통'));await use();await folio(5);
  await open({replied:true,stamped:true});await move(-3.5,1.5,2.1);
  await p.waitForFunction(()=>preview.scene.getObjectByName('소담이 말리는 세 장').visible);await shot('baker');
  assert.deepEqual(errors,[]);assert.ok(visits.length);assert.equal(new Set(checks.map(r=>r.id)).size,6);
  const bad=checks.filter(r=>r.bad.length);assert.deepEqual(bad,[]);console.log('PASS',checks.length,'letter views, all six leaves, seal, delivery');
 }catch(e){
  if(p){await shot('failed').catch(()=>{});console.error(await p.evaluate(()=>[document.getElementById('use').innerText,document.getElementById('words').innerText]).catch(()=>null))}
  throw e;
 }finally{
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({errors,checks,visits},null,2));await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
