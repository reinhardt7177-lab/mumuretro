// Continuous mouse & keyboard input. The audit handle is read only for the
// end of the walk, orientation checks and capture diagnostics.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {origin}=require('./journey-fixture.cjs');
const {film,encode,short}=require('./play-film.cjs');
const cpu=process.argv.includes('--cpu4')?4:1;
const inspect=process.argv.includes('--profile');
const measure=inspect||cpu>1||process.argv.includes('--measure');
const width=Number(process.env.MOON_WIDTH)||1550,height=Number(process.env.MOON_HEIGHT)||620;
const turnMs=Number(process.env.MOON_ORBIT)||14600;
assert.ok(width>=1280&&height>384&&turnMs>=8000);
const out=fs.mkdtempSync(path.resolve('tmp','moon-tour-'));
console.log(out);
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
  const errors=[],tour={width,height,turnMs,cpu,errors};
  try{
    const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block'});
    try{
      page.setDefaultTimeout(90000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(-300))});
      await page.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
      await page.goto(origin+'/?chapter=4&shrine=shadow&audit',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.preview?.temple?.inside==='shadow'&&!preview.flight&&
        document.getElementById('load').hidden&&preview.temple.scene.getObjectByName('shadow_Home'));
      // Apply artificial CPU load only after entry. Browser slowdown
      // exercises the game loop and controls, not a physical phone's GPU.
      const limit=cpu>1?await page.context().newCDPSession(page):null;
      if(limit)await limit.send('Emulation.setCPUThrottlingRate',{rate:cpu});
      await page.waitForTimeout(3400);
      const read=()=>page.evaluate(()=>{
        const {temple,camera,renderer}=preview;
        return {position:temple.actor.position.toArray(),camera:camera.position.toArray(),
          yaw:temple.actor.camYaw,pitch:temple.look.camPitch,canvas:[renderer.domElement.width,renderer.domElement.height],
          programs:renderer.info.programs.length,geometries:renderer.info.memory.geometries,
          textures:renderer.info.memory.textures,
          calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
      });
      const x0=Math.round(width/2)+628,y0=Math.round(height*.49);
      await page.mouse.move(x0,y0);
      tour.start=await read();
      const cd=measure?null:await page.context().newCDPSession(page);
      const stop=cd&&await film(cd,out,width,height);
      const profile=inspect?await page.context().newCDPSession(page):null;
      if(profile){
        await profile.send('Profiler.enable');
        await profile.send('Profiler.setSamplingInterval',{interval:1000});
        await profile.send('Profiler.start');
      }
      // Count animation frames separately. A screencast may skip frames or
      // introduce stalls of its own, especially on integrated GPUs.
      await page.evaluate(()=>{
        const log=window.orbitLog={frames:[],phase:'start',last:0};
        const tick=t=>{
          const {temple,renderer,artBudget}=preview;
          if(log.last)log.frames.push([log.phase,+(t-log.last).toFixed(2),
            renderer.info.render.calls,renderer.info.render.triangles,
            +temple.actor.camYaw.toFixed(3),+temple.actor.position.z.toFixed(3),
            renderer.domElement.width,artBudget.pressure]);
          log.last=t;log.id=requestAnimationFrame(tick);
        };
        log.id=requestAnimationFrame(tick);
      });
      const phase=name=>page.evaluate(s=>{orbitLog.phase=s},name);
      await page.waitForTimeout(1550);
      await phase('turn');
      await page.mouse.down();
      try{
        const start=performance.now();
        for(;;){
          const t=Math.min(1,(performance.now()-start)/turnMs);
          // Slow into and out of the panorama without speed changes at its centre.
          const d=.1,u=t<d?t*t/(2*d):t>1-d?1-d-(1-t)*(1-t)/(2*d):t-d/2;
          const v=u/(1-d);
          await page.mouse.move(x0-1257*v,y0-35*Math.sin(v*Math.PI)**2);
          if(t>=1)break;
          await page.waitForTimeout(6);
        }
      }finally{await page.mouse.up()}
      await phase('rest');
      await page.waitForTimeout(780);
      tour.turn=await read();
      assert.ok(Math.abs(Math.cos(tour.turn.yaw-tour.start.yaw)-1)<.01,'The drag must end facing forward');
      await phase('walk');
      await page.keyboard.down('ArrowUp');
      try{
        await page.waitForFunction(()=>preview.temple.actor.position.z<3.78,null,{timeout:6500});
      }finally{await page.keyboard.up('ArrowUp')}
      await phase('end');
      await page.waitForTimeout(2100);
      tour.end=await read();
      const frames=await page.evaluate(()=>{
        cancelAnimationFrame(orbitLog.id);
        return orbitLog.frames;
      });
      if(limit){await limit.send('Emulation.setCPUThrottlingRate',{rate:1});await limit.detach()}
      if(profile){
        const data=await profile.send('Profiler.stop');
        await profile.detach();
        fs.writeFileSync(path.join(out,'chrome.cpuprofile'),JSON.stringify(data.profile));
        tour.profile=true;
      }
      if(stop){tour.capture=await stop();await cd.detach()}
      fs.writeFileSync(path.join(out,'raf.json'),JSON.stringify(frames));
      tour.rates=Object.fromEntries(['all','turn','walk'].map(part=>[
        part,short(frames.filter(f=>part==='all'||f[0]===part).map(f=>f[1]))
      ]));
      assert.ok(tour.end.position[2]>2.8&&tour.start.position[2]-tour.end.position[2]>6);
      assert.deepEqual(errors,[]);
      console.log(tour);
    }finally{
      fs.writeFileSync(path.join(out,'tour.json'),JSON.stringify(tour,null,2));
      await page.context().close();
    }
  }finally{await require('./end-play.cjs')(browser)}
  if(!measure)encode(out,'walk');
})().catch(e=>{console.error(e);process.exitCode=1});
