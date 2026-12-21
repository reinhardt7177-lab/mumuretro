import {smooth} from './ground.js';
import {V} from './paint.js';

export const duration={meet:5.6,ride:2.65,leak:3.8,wet:2.8,freeze:2.5,fit:2.4,flow:5.3,sail:12};
export function caption({id,t},up){
 switch(id){
   case 'meet':return t<2.7?'여울　손으로 밀면 잘 도는데…':'여울　홈통이 말랐어. 내 물의 팔찌를 써 볼래?';
   case 'ride':return up?'물돌마을  ·  선착장':'물돌마을  ·  갈림 수문';
   case 'leak':return t<1.33?'얼음이 녹았다!':'물이 새고 있어. 저 조각이 자꾸 흔들려!';
   case 'wet':return '물살이 너무 세다. 잠깐 물을 막을 수 있을까?';
   case 'freeze':return '물이 멎었다. 이제 홈통을 끼울 수 있겠어.';
   case 'fit':return '딸깍! 걸쇠가 잠겼다.';
   case 'flow':return t<2.24?'이번엔 틈을 지나서…':'여울　봐! 손을 뗐는데도 돌아가!';
   case 'sail':return t<2.5?'모래 선장　자, 밀린 편지를 보내 볼까?':
     t<7.95?'':t<10?'뎅— 노란 깃발이 올랐다!':'첫 우편배가 높은 물길에 올랐다.';
 }
}
const aim=V(),offset=V();
export function frameShot(camera,{id,t},p){
 const narrow=camera.aspect<.83;
 function shot(x,y,z,dx,dy,dz,extra=1.6){
   aim.set(x,y,z);
   offset.set(dx,dy,dz).multiplyScalar(narrow?extra:1);
   camera.position.copy(aim).add(offset);camera.lookAt(aim);
 }
 switch(id){
   case 'meet':{
     shot(7,2.912,.85,-.95+.103*t,.26,1.61+.074*t,1.42);break;
   }
   case 'ride':shot(3.65,p.y+1.28,-6.25,-2.7,.34,5.25,1.19);break;
   case 'leak':
     if(t<1.33)shot(6.35,13.6,-15.45,-2.81,1.96,2.7,1.21);
     else shot(6.64,11.82,-10.54,5.6,2.34,-2.95,1.31);
     break;
   case 'freeze':shot(6.35,13.6,-15.45,-2.81,1.96,2.7,1.21);break;
   case 'fit':case 'wet':shot(6.74,12.74,-10.6,3.07,1.75,.97,1.31);break;
   case 'flow':
     if(t<2.24)shot(6.72,12.8,-12+3*t,3.54,3,4.7,1.27);
     else shot(10,7.3,-2,-5.7,2.28,13.4+.5*t,1.51);
     break;
   case 'sail':{
     const lift=smooth(2,8,t),sail=smooth(8,12,t);
     if(t<1.94)shot(4.65,2.92,4.1,-.42-.14*t,.19,-1.93-.085*t,1.43);
     else if(t<8)shot(5+13*lift,1.51+6.1*lift,8.5,3.7-7*lift,2.73,9.11-.4*lift,1.41);
     else shot(18+14*sail,7.42,8.5,-3.3+5.14*sail,2.73+1.37*sail,8.71+1.33*sail,1.4);
     break;
   }
 }
}

// Trigger only from interaction. A muted game still signals departure with the flag.
export function chimes(){
 let ctx,mix,stream,muted=false;
 function prepare(){
   if(!window.AudioContext||muted)return;
   if(!ctx){
     ctx=new AudioContext();mix=ctx.createGain();mix.connect(ctx.destination);
     // Soft band-limited water in the channel. Route all effects through the
     // same gain so the notebook's mute button silences even a ringing bell.
     const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
     const samples=buffer.getChannelData(0);
     for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
     const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
     noise.buffer=buffer;noise.loop=true;
     filter.type='bandpass';filter.frequency.value=1250;filter.Q.value=.54;
     stream=ctx.createGain();stream.gain.value=0;
     noise.connect(filter).connect(stream).connect(mix);noise.start();
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 function tone(hz,len,volume=.061,type='sine',end=hz){
   if(muted||!ctx)return;
   const o=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime;
   o.type=type;o.frequency.value=hz;
   o.frequency.exponentialRampToValueAtTime(end,now+len*.39);
   g.gain.setValueAtTime(.0001,now);
   g.gain.linearRampToValueAtTime(volume,now+.007);
   g.gain.exponentialRampToValueAtTime(.0001,now+len);
   o.connect(g).connect(mix);o.start();o.stop(now+len);
 }
 let lastSplash=0;
 return {get muted(){return muted},toggle(){
     muted=!muted;if(!muted)prepare();
     if(mix)mix.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.018);
   },
   start(id){
     prepare();
     if(id==='meet'||id==='ride'||id==='sail')tone(133,.54,.107,'triangle',86);
     else if(id==='freeze'||id==='leak'||id==='flow'){tone(884,.71);tone(1319,1.19,.027)}
   },
   fight(event,heavy=false){
     if(['swish','dash','bow','spell','awaken'].includes(event))prepare();
     if(event==='awaken'||event==='veil'){
       tone(165,2.4,.07,'triangle',220);tone(330,1.7,.08);tone(494,2.2,.057);
     }
     if(event==='bow')tone(1021,.26,.067,'triangle',461);
     if(event==='spell'){tone(440,.6,.077,'sine',1320);tone(660,.78,.043,'triangle',1760)}
     if(event==='deflect')tone(266,.29,.07,'triangle',114);
     if(event==='fall'||event==='break'){tone(1480,.67,.058);tone(987,.85,.07);tone(494,.54,.052)}
     if(event==='swish')tone(230,.17,.063,'triangle',581);
     if(event==='dash'){tone(381,.21,.048,'triangle',105);tone(710,.115,.023,'sine',1530)}
     if(event==='counter'||event==='victory'){
       tone(659,.84);tone(987,.87,.04);tone(1319,.56,.036);
     }
     if(event==='impact')tone(126,.31,.07,'triangle',53);
     if(event==='hurt'){tone(290,.17,.073,'triangle',85);tone(91,.39,.095,'sine',42)}
     if(event==='hit'||heavy){
       tone(heavy?166:206,heavy?.34:.21,heavy?.136:.093,'sine',58);
       tone(heavy?970:1280,.096,.063,'triangle',285);
       tone(heavy?784:1047,.24,.031,'sine',heavy?659:987);
     }
     if(event==='tell')tone(141,.51,.069,'triangle',308);
     if(event==='aurora'){
       tone(196,1.49,.078,'triangle',392);tone(494,1.38,.044,'sine',988);
       tone(1175,.87,.032,'sine',1568);
     }
     if(event==='bloom'){
       tone(165,.52,.11,'triangle',73);tone(659,1.12,.061,'sine',1319);
       tone(988,.78,.043,'sine',1976);
     }
     if(event==='nova'){
       tone(151,.86,.15,'sine',45);tone(392,1.41,.075,'triangle',196);
       tone(784,1.65,.047);tone(1175,1.11,.046);
     }
   },
   water(t,p,open,powered){
     if(!ctx||muted)return;
     const dist=powered?Math.hypot(p.x-9,p.z+2):Math.hypot(p.x-6,p.z+11);
     const near=open?smooth(26,3,dist):0;
     if(t-lastSplash<.109)return;
     lastSplash=t;
     const pulse=.79+.21*Math.sin(t*2.88);
     stream.gain.setTargetAtTime(.064*pulse*near,ctx.currentTime,.14);
     if(near>.01&&pulse>.955)tone(275+Math.sin(t*5)*50,.139,.022*near,'sine',527);
   },
   update(id,before,t){
     if(id==='sail'&&before<8&&t>=8){
       tone(523.25,3.55,.119);tone(1052,2.79,.059);tone(1391,2.16,.046);tone(2181,1.64,.023);
     }
     if(id==='fit'&&before<.7&&t>=.7){tone(260,.23,.128,'triangle');tone(1245,.128)}
     if(id==='sail'&&t>=2&&t<8){
       const beat=u=>Math.floor(29*smooth(2,8,u));
       if(beat(before)!==beat(t))tone(166,.18,.078,'triangle',81);
     }
     if(id==='ride'&&t<2.42&&Math.floor(t*6)>Math.floor(before*6))tone(184,.17,.053,'triangle',114);
   }
 };
}
