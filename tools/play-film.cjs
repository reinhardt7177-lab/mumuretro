// Record the actual frames presented by Chrome. Timestamps determine frame duration.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const short=values=>{
 const sorted=values.slice().sort((a,b)=>a-b);
 const at=q=>+(sorted[Math.floor((values.length-1)*q)]||0).toFixed(1);
 return {samples:values.length,fps:+(values.length*1000/values.reduce((v,x)=>v+x,0)).toFixed(1),
   median:at(.5),p95:at(.95),max:at(1),over50:values.filter(x=>x>50.5).length};
};
async function film(cd,out,width,height){
 // Hold encoded frames until input is finished. Writing a JPEG during
 // the 180ms dodge cue can stall CDP on machines under heavy disk load.
 const times=[],frames=[];
 cd.on('Page.screencastFrame',({data,metadata,sessionId})=>{
   cd.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
   if(metadata.timestamp<=times.at(-1))return;
   frames.push(Buffer.from(data,'base64'));
   times.push(metadata.timestamp);
 });
 const quality=Math.min(98,Math.max(67,Number(process.env.CAPTURE_QUALITY)||93));
 const everyNthFrame=process.env.CAPTURE_STRIDE==='2'?2:1;
 await cd.send('Page.startScreencast',{format:'jpeg',quality,maxWidth:width,maxHeight:height,everyNthFrame});
 return async()=>{
   await cd.send('Page.stopScreencast');
   for(let i=0;i<frames.length;i++)fs.writeFileSync(path.join(out,i+'.jpg'),frames[i]);
   frames.length=0;
   const files=times.map((t,i)=>"file '"+i+".jpg'\noption framerate 1000\nduration "+((times[i+1]||t+.034)-t).toFixed(5));
   fs.writeFileSync(path.join(out,'frames.txt'),['ffconcat version 1.0',...files,''].join('\n'));
   fs.writeFileSync(path.join(out,'presented.json'),JSON.stringify(times));
   return short(times.slice(1).map((t,i)=>(t-times[i])*1000));
 };
}
// Record only the game's Web Audio bus in this disposable browser. The page
// never requests a microphone, desktop audio or a stored player preference.
async function effects(page,out){
 await page.addInitScript(()=>{
   localStorage.setItem('mumuplanet.audio.music.v1','off');
   const connect=AudioNode.prototype.connect;
   const capture=window.captureFx={chunks:[],starts:[]};
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
     const duration=this.buffer?.duration;
     if(Math.abs(duration-5.1)<.08||Math.abs(duration-4.9)<.08||Math.abs(duration-6.4)<.08||Math.abs(duration-8.8)<.08)
       capture.starts.push([performance.now(),args[1],duration>8?'moth':duration>6?'steel':duration>5?'arsenal':'rime']);
     return start.apply(this,args);
   };
   AudioNode.prototype.connect=function(...args){
     const result=connect.apply(this,args);
     if(args[0]===this.context.destination&&!capture.stream&&this.context.createMediaStreamDestination){
       const bus=this.context.createMediaStreamDestination();
       connect.call(this,bus);
       capture.stream=bus.stream;capture.ctx=this.context;
     }
     return result;
   };
 });
 return {
   begin:async()=>page.evaluate(()=>{
     const c=window.captureFx;
     if(!c.stream||localStorage.getItem('mumuplanet.audio.music.v1')!=='off')throw Error('Effects bus missing');
     const recorder=c.recorder=new MediaRecorder(c.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000});
     recorder.ondataavailable=e=>{if(e.data.size)c.chunks.push(e.data)};
     const clock=()=>performance.timeOrigin+performance.now();
     const begin=()=>{if(c.at===undefined&&c.ctx.state==='running'){c.at=clock();c.now=c.ctx.currentTime}};
     c.ctx.addEventListener('statechange',begin);begin();
     recorder.start(200);
   }),
   end:async()=>{
     const packet=await page.evaluate(async()=>{
       const c=window.captureFx,record=c.recorder;
       const data=new Promise(resolve=>record.onstop=()=>resolve(new Blob(c.chunks,{type:record.mimeType})));
       const end=performance.timeOrigin+performance.now();
       record.stop();
       const blob=await data;
       const url=await new Promise((resolve,reject)=>{
         const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;
         reader.readAsDataURL(blob);
       });
       return {data:url.split(',')[1],starts:c.starts,at:c.at,end,t:c.ctx.currentTime-c.now};
     });
     const audio=Buffer.from(packet.data,'base64');delete packet.data;
     assert(Number.isFinite(packet.at)&&audio.length>4000,'Missing in-game sound');
     fs.writeFileSync(path.join(out,'fx.webm'),audio);
     fs.writeFileSync(path.join(out,'fx.json'),JSON.stringify(packet));
     return packet;
   }
 };
}
function encode(out,name,audio=false){
   const extra=['-an'];
   if(audio){
     const times=JSON.parse(fs.readFileSync(path.join(out,'presented.json')));
     const fx=JSON.parse(fs.readFileSync(path.join(out,'fx.json')));
     const delay=fx.at/1000-times[0];
     assert(Math.abs(delay)<5,'Audio/video clocks disagree');
     const duration=times.at(-1)-times[0]+.034;
     extra.splice(0,1,'-i','fx.webm','-af',delay>=0?
       'adelay='+Math.round(delay*1000)+':all=1,apad':'atrim=start='+(-delay)+',asetpts=PTS-STARTPTS,apad',
       '-c:a','aac','-b:a','160k','-t',duration.toFixed(3));
     console.log('Web Audio',fx.starts.length,'sample starts, offset',Math.round(delay*1000),'ms');
   }
   const enc=spawnSync('ffmpeg',['-loglevel','error','-f','concat','-safe','0','-i','frames.txt',
     ...extra,'-vf','fps=60,pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p','-c:v','libx264','-threads','3',
     '-preset','fast','-crf','15','-movflags','+faststart',name+'.mp4'],{cwd:out,stdio:'inherit'});
   if(enc.error)throw enc.error;
   assert.equal(enc.status,0);
}
module.exports={short,film,encode,effects};
