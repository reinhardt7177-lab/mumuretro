// A silent record of the actual return cameras. Render the game at 25 fps
// in an isolated page after precaching the instruments. This is not an FPS test.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const {session,spring,ids,classic,trail}=require('../../../tools/journey-fixture.cjs');
const selected=process.argv.slice(2);
const fps=25, out=fs.mkdtempSync(path.resolve('tmp','awakening-reel-'));
console.log(out);
const errors=[],visits=[],report={errors,fps,width:1280,height:720,sound:false,shots:[]};
const record=()=>fs.writeFileSync(path.join(out,'reel.json'),JSON.stringify(report,null,2)+'\n');
function video(target){
 const child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-n','-f','image2pipe','-framerate',String(fps),
   '-vcodec','mjpeg','-threads','1','-i','pipe:0','-an','-c:v','libx264','-threads','3','-pix_fmt','yuv420p',
   '-vf','scale=out_color_matrix=bt709:out_range=tv','-preset','fast','-colorspace','bt709','-color_trc','bt709',
   '-color_primaries','bt709','-crf','16','-movflags','+faststart',target],
  {stdio:['pipe','ignore','inherit'],windowsHide:true});
 let failure;
 child.stdin.on('error',e=>failure=e);
 const ended=once(child,'close').then(([code])=>code,e=>{failure=e;return -1});
 return {
   async write(frame){
     if(failure)throw failure;
     if(!child.stdin.write(frame))await once(child.stdin,'drain');
   },
   async end(){
     child.stdin.end();
     const code=await ended;if(failure)throw failure;
     assert.equal(code,0);
   }
 };
}
// Only suspend the main game frame callback after the coach, assets and text
// have loaded. The next frame runs the same tick, shaders and scene director.
function install(){
 const raf=window.requestAnimationFrame.bind(window);
 let run=null,held=false,last=0;
 window.requestAnimationFrame=function(fn){
   if(fn.name!=='tick')return raf(fn);
   if(held){run=fn;return -1}
   return raf(ms=>{
     if(held){run=fn;return}
     if(window.preview?.film)preview.film.t=0;
     last=ms;fn(ms);
   });
 };
 window.captureAt=async function(rate){
   if(!held){
     held=true;
     await new Promise(yes=>raf(()=>raf(yes)));
     if(!run||!last||!preview.film)throw Error('Main animation loop unavailable');
     preview.film.t=-.5/rate;
   }
   const next=run;run=null;
   next(last+=1000/rate);
   await new Promise(yes=>raf(yes));
   return [preview.film?.id,preview.film?.t,document.querySelector('#line').textContent];
 };
}
(async()=>{
 const {parts}=await import('../../../src/v2/afterglow.js');
 const {gates}=await import('../../../src/core/Journey.js'),{atGate}=await import('../../../src/v2/ground.js');
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 try{
   for(const id of selected.length?selected:ids){
     assert.ok(ids.includes(id));
     const gate=gates.find(g=>g.id===id),prior=ids.slice(0,ids.indexOf(id)),scene=gate.ice?'heave':'stir';
     const seed={...spring,glacier:gate.ice,stirred:prior,purified:prior,anchor:{...atGate(gate),yaw:id==='water'?-Math.PI/2:0}};
     const file=path.join(out,id+'.mp4');
     const clip={id,frames:0,lines:[]};report.shots.push(clip);
     const p=await session(browser,{seed,cleared:[...prior,id],errors,visits,prepare:async p=>p.addInitScript(install)});
     try{
       const names=parts[id].filter(k=>k!=='Courier').map(k=>id+'_'+k);
       if(id==='water')names.push('shadow_Lake','shadow_Sail');
       await p.waitForFunction(names=>names.every(k=>preview.scene.getObjectByName(k)),names);
       await p.evaluate(()=>document.fonts.ready.then(()=>true));
       const cdp=await p.context().newCDPSession(p);
       const seconds=await p.evaluate(async name=>(await import('/src/v2/scenes.js')).duration[name],scene);
       const count=Math.round(fps*seconds);
       const movie=video(file);
       try{
         for(let i=0;i<count;i++){
           const [mode,time,line]=await p.evaluate(rate=>captureAt(rate),fps);
           assert.equal(mode,scene);assert.ok(Math.abs(time-(i+.5)/fps)<.001,[time,i]);
           if(line!==clip.lines.at(-1)?.line)clip.lines.push({time:Number(time.toFixed(2)),line});
           const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true});
           const frame=Buffer.from(data,'base64');assert.ok(frame.length>32000);
           if(i%fps===0||i===count-1)fs.writeFileSync(path.join(out,id+'-'+i+'.jpg'),frame);
           await movie.write(frame);clip.frames++;
         }
       }finally{await movie.end()}
       assert.deepEqual(errors,[]);
       assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
       const v=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',file],{windowsHide:true})).streams;
       assert.equal(v.length,1);assert.equal(Number(v[0].nb_frames),count);assert.equal(v[0].width,1280);assert.equal(v[0].height,720);
       clip.bytes=fs.statSync(file).size;
       console.log('PASS',id,count,clip.lines.length,clip.bytes);
     }finally{await p.context().close();record()}
   }
 }finally{await require('../../../tools/end-play.cjs')(browser);record()}
})().catch(e=>{console.error(e);process.exitCode=1});
