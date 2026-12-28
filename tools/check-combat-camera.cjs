const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const args=process.argv.slice(2),base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const [width,height]=(process.env.VIEWPORT||'195x422').split('x').map(Number);
const out=path.resolve(__dirname,'../tmp/mane-cam-'+Date.now());
async function run(){
 console.log(out);fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 let context;
 try{
   context=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:args.includes('--reduce')?'reduce':'no-preference',hasTouch:true});
   const page=await context.newPage();
   const errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   await page.route('**/counter.js',r=>r.fulfill({body:''}));
   await page.goto(base+'/?audit&chapter=2');
   page.setDefaultTimeout(72000);
   await page.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
   await page.keyboard.down('w');await page.waitForFunction(()=>preview.combat.foe);await page.keyboard.up('w');
   await page.evaluate(async()=>{
     const {Vector3}=await import('three'),v=new Vector3();
     const {combat:a,p,camera:c}=preview;
     const project=(x,y,z)=>{
       v.set(x,y,z).project(c);
       return [Math.round((1+v.x)*innerWidth/2),Math.round((1-v.y)*innerHeight/2)];
     };
     const clock=performance.now(),out=window.maneData={frames:[],snap:0};
     function draw(){
       const t=performance.now()-clock,foe=a.foes[2];
       const h=project(p.x,p.y+.95,p.z),m=project(foe.x,foe.y+1.25,foe.z);
       const eye=q=>c.position.distanceTo(v.set(q.x,q.y+1.1,q.z));
       const gap=Math.hypot(p.x-foe.x,p.z-foe.z);
       const scale=innerHeight/(2*eye(foe)*Math.tan(Math.PI*c.fov/360));
       const separation=Math.hypot(h[0]-m[0],h[1]-m[1])/scale;
       const sample={ms:Math.round(t),hero:h,mane:m,side:Math.round(foe.x-p.x),length:Math.round(foe.z-p.z),health:a.hp,
        mode:foe.mode,playerD:+eye(p).toFixed(2),z:+eye(foe).toFixed(2),gap:+gap.toFixed(2),separation:+separation.toFixed(2),size:Math.round(3.24*scale)};
       out.frames.push(sample);
       if(t<9300&&a.hp)requestAnimationFrame(draw);else out.done=true;
     }
     requestAnimationFrame(draw);
   });
   const seen=new Set();
   let done=false;
   for(let i=0;!done&&i<60;i++){
     const {sample,done:stop}=await page.evaluate(()=>({sample:maneData.frames.at(-1),done:maneData.done}));
     done=stop;
     if(sample){
       const key=sample.mode+'-'+Math.floor(sample.gap);
       if(!seen.has(key)){
         seen.add(key);console.log(i,sample.ms,key,sample.hero,sample.mane,sample.size,sample.playerD,sample.z,sample.separation);
         if(args.includes('--images'))await page.screenshot({path:path.join(out,i+'.jpg'),quality:92});
       }
     }
     await page.waitForTimeout(175);
   }
   const data=await page.evaluate(()=>window.maneData);
   fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify(data));
   const worst=data.frames.slice().sort((a,b)=>a.separation-b.separation)[0];
   console.log('closest',worst);
   assert(data.frames.some(q=>q.health<5),'Missing collision');
   assert(!data.frames.some(q=>q.mode==='idle'&&q.health<5),'Knockback ended battle');
   assert(worst.gap>=1.8&&worst.separation>1.04,'Boss covered pilot');
   assert.deepEqual(errors,[]);
 }finally{try{await context?.close()}finally{await browser.close()}}
}
run().catch(e=>{console.error(e);process.exitCode=1});
