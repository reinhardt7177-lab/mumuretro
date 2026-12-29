// A single scene clock drives captions, Foley, the score and recalls.
// Only the first voyage and the last letter need the decoded sound files.
import {MORNING,CARD as END_CARD} from './scenes.js';
const OPENING=9.55,DECK=4.4;

export function signalTime(temple,film){
 if(film?.id==='send'&&film.t<END_CARD)return ['send',film.t];
 if(temple?.distress)return ['flight',temple.voyage.t];
 if(temple?.opening&&temple.film?.id==='wake'&&temple.film.t>=DECK)
   return ['flight',OPENING+temple.film.t-DECK];
 return null;
}
export function farewellLine({t,far}){
 if(t<3.6)return '소포를 놓자, 별고리가 거꾸로 돌기 시작했다.';
 if(t<8.4)return '내가 처음 이 배에 탔던 날로 돌아가고 있어.';
 if(t<11.15)return '시간의 여신　그날 널 구한 건…';
 if(t<MORNING)return '시간의 여신　오늘의 너였어.';
 if(!far&&t<28.5)return null; // Keep the harbour caption if the ship failed to load.
 if(t<18.9)return '별바다에 엔진이 꺼진 범선이 떠 있다.';
 if(t<23.5)return '저 배에서 날아온 소포야.';
 // Leave the player's handwritten question on screen.
 if(t<28.5)return null;
 return t<END_CARD?'시간의 여신　이제 넌, 누군가의 내일이야.':'';
}

const cues={
 flight:[['tides',0,0,14.75,.71],['storm',0,0,14.72,.40],['oracle',1.45,0,7.75,1]],
 send:[['tides',0,0,32.5,.76],['storm',7.43,5.9,3.6,.28],['storm',18.1,9.65,4.9,.45],
       ['oracle',8.08,8.55,5.92,1],['oracle',28.16,15.85,4.34,1]]
};
const dialogue={flight:[[2.35,8.72]],send:[[8.35,13.62],[28.08,32.13]]};
export function signalScore(fx){
 const buffers=new Map(),active=new Map();
 let scene,origin,waiting=false,pending,playing=false;
 function load(){
   if(!pending)pending=decode().finally(()=>{pending=null});
   return pending;
 }
 async function decode(){
   const ctx=fx.device?.ctx;
   if(!ctx)return;
   const names=new Set(Object.values(cues).flat().map(c=>c[0]));
   await Promise.all([...names].map(async name=>{
     if(buffers.has(name))return;
     try{
       const response=await fetch('assets/audio/tomorrow/'+name+'.mp3',{signal:AbortSignal.timeout(12000)});
       if(!response.ok)throw Error(response.status);
       buffers.set(name,await ctx.decodeAudioData(await response.arrayBuffer()));
     }catch(error){console.warn('신호 음원',name,error.message)}
   }));
 }
 function stop(key){
   const pair=active.get(key);if(!pair)return;
   active.delete(key);
   const {source,gain}=pair,now=gain.context.currentTime;
   gain.gain.cancelScheduledValues(now);
   gain.gain.setTargetAtTime(0,now,.009);source.stop(now+.05);
 }
 function pause(){
   for(const key of active.keys())stop(key);
   scene=null;
 }
 function sync(clock,on){
   if(playing&&!clock)buffers.clear();
   playing=!!clock;
   const device=fx.device;
   if(!clock||!device||device.ctx.state!=='running'){
     if(scene)pause();
     return false;
   }
   const [id,t]=clock,{ctx,mix}=device,now=ctx.currentTime;
   // On a real stall seek to the simulation time. Never replay missed cues.
   if(id!==scene||Math.abs(now-origin-t)>.19){
     pause();scene=id;origin=now-t;
   }
   for(const cue of cues[id]){
     const [name,at,offset,duration,level]=cue;
     if(name==='tides'&&!on){stop(cue);continue}
     if(t>=at+duration||active.has(cue)||!buffers.has(name))continue;
     const source=ctx.createBufferSource(),gain=ctx.createGain();
     source.buffer=buffers.get(name);
     const start=Math.max(now,origin+at),elapsed=Math.max(0,t-at);
     const span=Math.min(duration-elapsed,source.buffer.duration-offset-elapsed);
     if(span<=0)continue;
     gain.gain.value=0;
     gain.gain.setTargetAtTime(level,start,.008);
     if(name==='tides'&&buffers.has('oracle')){
       for(const [from,to] of dialogue[id]){
         if(t>=to)continue;
         gain.gain.setTargetAtTime(level*.42,Math.max(start,origin+from),.085);
         gain.gain.setTargetAtTime(level,origin+to,.23);
       }
     }
     gain.gain.setTargetAtTime(0,start+Math.max(.01,span-.14),.032);
     source.connect(gain).connect(mix);
     source.onended=()=>{source.disconnect();gain.disconnect()};
     source.start(start,offset+elapsed,span);active.set(cue,{source,gain});
   }
   return buffers.has('tides');
 }
 function invite(finale,begin){
   const prompt=document.createElement('dialog');
   prompt.id='signalStart';
   prompt.setAttribute('aria-labelledby','signalTitle');
   prompt.innerHTML='<h1 id="signalTitle"></h1><button type="button" autofocus></button>';
   prompt.firstChild.textContent=finale?'내일의 너에게':'내일의 조난 신호';
   prompt.lastChild.textContent=finale?'소포 보내기':'신호 수신하기';
   document.body.append(prompt);waiting=true;
   prompt.onkeydown=e=>e.stopPropagation();
   prompt.oncancel=e=>e.preventDefault();
   prompt.lastChild.onclick=()=>{
     fx.open();prompt.close();prompt.remove();waiting=false;begin();
   };
   prompt.showModal();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 window.addEventListener('pagehide',pause);
 return {load,invite,pause,sync,get waiting(){return waiting}};
}
