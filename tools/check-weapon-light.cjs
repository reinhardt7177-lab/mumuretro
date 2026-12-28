// Draw the same live game pose twice on an isolated local page. Toggle only
// the two colour uniforms, restore them immediately and compare pixels.
// Re-rendering for this audit is expensive, so do not use its timings for FPS.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const out=path.resolve(__dirname,'../tmp/light-'+Date.now());
const quiet=process.argv.includes('--reduce');
const pilot=process.argv.includes('--pilot');
async function run(){
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 let context,p;
 const errors=[];
 try{
   context=await b.newContext({viewport:{width:1280,height:720},serviceWorkers:'block',
     reducedMotion:quiet?'reduce':'no-preference'});
   p=await context.newPage();
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,700))}});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.goto(base+'/?spar=arsenal&audit'+(pilot?'&pilot':''));
   await p.waitForFunction(()=>document.querySelector('#load').hidden,null,{timeout:64000});
   await p.waitForTimeout(700);
   await p.evaluate(()=>{
     const {scene,camera,combat:a,renderer,glow}=preview,arm=a.arm;
     const source=glow.hand.at.value,spark=glow.hit.at.value;
     const W=1280,H=720,point=camera.position.clone();
     const make=()=>{
       const c=document.createElement('canvas');c.width=W;c.height=H;
       const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(renderer.domElement,0,0,W,H);
       return {ctx,c};
     };
     const map=p=>{
       point.copy(p).project(camera);
       return [Math.round(W*(point.x+1)/2),Math.round(H*(1-point.y)/2)];
     };
     window.checks={};
     window.capture=(key)=>{
       if(checks[key])return;
       const tool=source.w,contact=spark.w;
       const baseline=renderer.info.render.calls;
       let off,on;
       try{
         source.w=spark.w=0;renderer.render(scene,camera);off=make();
       }finally{
         source.w=tool;spark.w=contact;renderer.render(scene,camera);on=make();
       }
       const {calls}=renderer.info.render;
       const [x,y]=map(source),[u,v]=map(spark);
       checks[key]={off,on,observed:{tool,contact,x,y,u,v,calls,baseline,colour:glow.hand.rgb.value.toArray()}};
     };
     window.proof=()=>{
       const result={};
       for(const [key,{off,on,observed}] of Object.entries(checks)){
         const a=off.ctx.getImageData(0,0,W,H).data,b=on.ctx.getImageData(0,0,W,H).data;
         const rgb=[0,0,0];
         let n=0,peak=0,bright=0;
         for(let j=0;j<a.length;j+=4){
           const d=[b[j]-a[j],b[j+1]-a[j+1],b[j+2]-a[j+2]];
           const e=Math.max(...d);
           if(e<3)continue;
           n++;if(e>20)bright++;
           peak=Math.max(e,peak);
           for(let c=0;c<3;c++)rgb[c]+=d[c];
         }
         result[key]={...observed,n,peak,bright,rgb};
       }
       return result;
     };
     function sample(){
       if(arm.kick>.115)capture('gun');
       if(arm.holding==='spell'&&arm.age>=.77)capture('charge');
       if(a.shot?.art==='spell'&&a.shot.t>a.shot.duration*.25)capture('flight');
       if(a.swing&&a.combo===1&&a.swing<.311)capture('sword');
       if(a.swing&&a.combo===1&&a.swing<.231&&!a.foe?.dead)capture('through');
       if(!checks.through)requestAnimationFrame(sample);
     }
     requestAnimationFrame(sample);
   });
   const ready=()=>p.waitForFunction(()=>!document.querySelector('#fight').hidden&&document.querySelector('#enemy').value===12);
   p.setDefaultTimeout(7800);
   await p.keyboard.press('e');await ready();
   await p.keyboard.down('g');
   await p.waitForFunction(()=>document.querySelector('#fight').classList.contains('marked'));
   await p.keyboard.up('g');
   await p.keyboard.down('i');
   await p.waitForFunction(()=>document.querySelector('#fight').classList.contains('primed'));
   await p.keyboard.up('i');
   await p.waitForFunction(()=>document.querySelector('#goal').textContent.includes('승리'));
   await p.waitForTimeout(320);await p.keyboard.press('e');await ready();
   await p.keyboard.press('j');
   await p.waitForFunction(()=>!!window.checks?.through);
   const results=await p.evaluate(()=>proof());
   fs.writeFileSync(path.join(out,'evidence.json'),JSON.stringify(results,null,2));
   for(const [key,r] of Object.entries(results)){
     console.log(key,r.n,r.peak,r.rgb.join(','),r.tool.toFixed(2),r.contact.toFixed(2));
     for(const flag of ['on','off']){
       const url=await p.evaluate(([key,flag])=>checks[key][flag].c.toDataURL('image/jpeg',.956),[key,flag]);
       fs.writeFileSync(path.join(out,key+'-'+flag+'.jpg'),Buffer.from(url.split(',')[1],'base64'));
     }
   }
   assert.deepEqual(errors,[]);
   const {gun,charge,flight,sword,through}=results;
   assert(gun&&charge&&flight&&sword&&through);
   for(const [pose,r] of Object.entries(results)){
     assert.equal(r.calls,r.baseline,pose+' 조명 전환 뒤 그리기 횟수');
   }
   for(const r of [charge,flight,sword,through]){
     assert(r.tool>0&&r.x>0&&r.y>0&&r.x<1280&&r.y<720);
     assert(r.n>64&&r.peak>6,'빛이 화면에 나타나지 않는다');
   }
   assert(charge.rgb[2]>charge.rgb[1]*1.3&&sword.rgb[2]>sword.rgb[0]*1.26);
   if(quiet){
     assert(!gun.tool&&!gun.contact&&!gun.n);
     assert(charge.tool<.78&&sword.tool<.46);
   }else assert(gun.tool>0&&gun.n>100&&gun.rgb[0]>gun.rgb[2]*1.38);
   console.log('PASS 별총 · 모으는 별꽃 · 날아가는 별꽃 · 달빛검 · 동일 자세의 실제 색 변화');
 }finally{try{await context?.close()}finally{await b.close()}}
}
run().catch(e=>{console.error(e);process.exitCode=1});
