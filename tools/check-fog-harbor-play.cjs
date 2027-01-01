// node tools/play-isolated.cjs tools/check-fog-harbor-play.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {session,classic,key,sunny}=require('./journey-fixture.cjs');
const folder=path.resolve('tmp','fog-harbor-'+Date.now());
fs.mkdirSync(folder,{recursive:true});console.log(folder);
(async()=>{
 const {ground}=await import('../src/v2/ground.js');
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const errors=[];
 try{
  for(const touch of [false,true]){
   const seed=touch?{...sunny,windMail:{route:'cliff',read:true},windBells:['grove']}:
    {landed:true,arrived:true,kit:true,signal:true};
   const p=await session(b,{seed,touch,errors});
   const snap=name=>p.screenshot({path:path.join(folder,(touch?'touch-':'pc-')+name+'.jpg'),quality:92});
   const save=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast,key);
   const fog=async()=> (await save()).fogHarbor;
   const press=el=>touch?el.tap({timeout:9000}):el.click({timeout:9000});
   const use=()=>press(p.locator('#use'));
   const answer=word=>press(p.locator('#answers button').filter({hasText:word}));
   const wait=async word=>p.waitForFunction(s=>{
     const btn=document.getElementById('use');return !btn.hidden&&btn.textContent.includes(s);
   },word,{timeout:12000});
   async function move(x,z,word,a=0){
     await p.evaluate(({x,y,z,a})=>{
       Object.assign(preview.p,{x,y,z,vy:0,vx:0,vz:0,grounded:true,swim:false,gliding:false});preview.look(a);
     },{x,y:ground(x,z),z,a});
     if(word)await wait(word);
     await p.waitForTimeout(350);
   }
   const size=(width,height)=>p.setViewportSize({width,height});
   const idle=()=>p.waitForTimeout(250);
   const close=()=>p.keyboard.press('Escape');
   async function glade(well){
     if(well)await move(-29.8,57.4,'우물');
     else await move(-21.2,61.5,'가마');
     await use();await idle();
     await snap(well?'well':'oven');
     if(!well){
       for(const [w,h] of touch?[[844,390],[768,1024],[422,195],[195,422],[390,844]]:[[1024,768],[512,384],[384,512],[640,360],[1280,720]]){
         await size(w,h);await idle();await snap('width-'+w);
         const ok=await p.evaluate(()=>{
           const chat=document.querySelector('#answers').closest('dialog');
           const btns=[...document.querySelectorAll('#answers button')];
           return chat.scrollWidth<=chat.clientWidth+1&&btns.length===3&&btns.every(el=>{
             el.scrollIntoView({block:'center',behavior:'instant'});
             const r=el.getBoundingClientRect();
             return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
           });
         });
         assert(ok,'reply overflow at '+w);
       }
     }
     await answer(well?'솔숲 쪽':'가루를 털');
     await answer(well?'호수 쪽':'종이 누르기');
     await idle();await answer(well?'소리 적기':'수첩에 끼우기');
     assert((await fog())[well?'well':'oven']);
   }
   try{
    if(touch)await size(390,844);
    if(!touch){
      await move(-2,.08,'소담',-1.5);await use();await answer('빵 하나');
      await idle();await snap('baker');await answer('이야기 마치기');
    }else{
      await move(-25,45.6,'안개나루');await use();await idle();
      assert.match(await p.locator('#words').textContent(),/획/);await close();
    }
    await glade(touch);await glade(!touch);
    await move(-25,50,'',0);await snap('ruin');
    const lights=async expected=>p.waitForFunction(n=>{
      const mesh=name=>preview.scene.getObjectByName(name);
      const count=name=>mesh(name)?.count+mesh(name+'Far')?.count;
      return count('ReedLantern')===9&&count('HomecomingLights')===n;
    },expected,{timeout:18000});
    await lights(0);
    await move(-22.3,45.7,'반달 종');await use();assert.equal((await fog()).beats,0);
    await move(-27.7,45.7,'물고기 종');await use();await idle();assert.equal((await fog()).beats,1);
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.preview&&document.getElementById('load').hidden);
    await move(-27.7,45.7,'1 / 3');await use();await wait('2 / 3');
    if(!touch){
      await p.keyboard.down('d');
      try{await wait('반달 종')}finally{await p.keyboard.up('d')}
    }else await move(-22.3,45.7,'반달 종');
    await use();await idle();assert((await fog()).lit);
    await lights(10);
    await move(-25,46,'돌문');await snap('lit');await use();await idle();await snap('inscription');
    await answer('더 살펴보기');await answer('이야기 마치기');
    if(!touch){
     await move(-25,44,'돌문',.33);
     await p.keyboard.down('Space');
     try{
      await p.waitForFunction(()=>preview.p.y>11,null,{timeout:12000});
      await snap('flying');
      await p.keyboard.down('w');
      try{await p.waitForFunction(()=>preview.p.z<34,null,{timeout:10000})}finally{await p.keyboard.up('w')}
     }finally{await p.keyboard.up('Space')}
    }
    await move(-9.4,3.6,'잔물',-1.65);await use();await answer('불을 봤어');
    await idle();await snap('fisher');await answer('함께 널판');await answer('불빛 보기');
    await idle();await snap('reply');await answer('나루로 돌아가기');
    const result=await save();
    assert(result.fogHarbor.home);
    assert.equal(result.met,!!seed.met);
    if(touch)assert.equal(result.windMail.route,'cliff');
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),classic),'preserve me');
    await move(-10,4,'잔물',Math.PI);await snap('home');
    if(touch){
      const z=await p.evaluate(()=>preview.blocks.find(b=>b.id==='porter').z);
      await move(-1.1,z,'토리',-1.6);await use();await answer('그날 밤의 뒷이야기');
      await answer('처음엔 어땠어');await answer('지금 이야기로 돌아가기');
      await answer('이야기 마치기');
      await move(9.25,51.9,'연실',.32);await idle();await snap('stamp');
      assert(await p.evaluate(()=>preview.scene.getObjectByName('HarborStamp').visible));
    }
    await press(p.locator('#journal'));
    const box=p.locator('#story details').filter({hasText:'안개나루의 빈자리'});
    await press(box.locator('summary'));await idle();
    assert.match(await box.innerText(),/반달/);await snap('log');
    console.log('PASS',touch?'touch':'desktop');
   }catch(e){
     console.error(errors,await p.evaluate(()=>[document.getElementById('use').textContent,document.getElementById('words').textContent,preview.p.x,preview.p.y,preview.p.z,preview.film?.id]));
     await snap('failed');throw e;
   }finally{await p.context().close()}
  }
  assert.deepEqual(errors,[]);
 }finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
