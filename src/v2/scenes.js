import {course,DECK} from './harbour.js';
import {BERTHS,TOUCH,flown} from './moor.js';
import {smooth} from './ground.js';
import {V} from './paint.js';
import {sites} from './stir.js';
import {BEATS,SPARK} from './nextship.js';
import {stirLines,heaveLines,seatLines,lastLayer,bindLines,sendLines} from './chapters.js';
import {perch,path} from './last.js';
import {seat,area,firstDispatch,throughSnow} from './layers.js';
import {combatSfx} from './combatSfx.js';
import {victoryWords,warped} from './unseal.js';

const SOUND_KEY='mumuplanet.audio.muted.v1'; // core/Audio.js와 같은 칸
const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export const duration={dawn:14.2,touch:9,rise:3.8,cross:4.8,home:4.8,meet:5.6,ride:2.65,leak:3.8,wet:2.8,freeze:2.5,fit:2.4,flow:5.3,sail:12,burst:7.4,lee:7.55,moth:6,wake:12.4,stir:6.8,hours:8.4,orbits:5.6,heave:8.6,seat:18.4,bind:8.4,send:34};
// 소포가 별바다로 사라지고 다음 여행자의 아침이 시작되는 때, 그리고 끝 카드가 뜨는 때.
export const MORNING=14,CARD=32.5;
export function caption({id,t,heard,site,line,at,far,rescued,freed,leaked,remembered},up){
 switch(id){
   case 'stir':return freed?(t<3.4?victoryWords(site):warped[site].trace):stirLines[site][t<3.4?0:1];
   case 'orbits':return t<2.74?'빙하 너머로 여섯 빛이 모인다.':'눈이 하늘로 돌아간다. 얼음 밑에는 무엇이 잠들어 있을까.';
   case 'heave':return remembered&&t<2.6?'봄이 오자, 거꾸로 흐르던 눈 아래서 쩌억 소리가 났다.':heaveLines[t<2.6?0:t<5.2?1:2];
   case 'seat':return t<14.6?'시간의 여신　'+seatLines[t<3.6?0:t<7.2?1:t<11.2?2:3]:lastLayer;
   case 'bind':return bindLines[t<2.8?0:t<5.6?1:2];
   case 'send':return t<3.6?sendLines[0]:t<8.4?sendLines[1]:t<MORNING?'':t<MORNING+BEATS[1]?far?sendLines[t<MORNING+BEATS[0]?4:5]:sendLines[2]:t<MORNING+BEATS[2]?'새 수첩　“'+line+'”':t<CARD?sendLines[3]:'';
   case 'hours':return t<2.8?'다섯 지킴이가 모두 눈을 떴다.':t<5.8?'쌍봉 빙하 서쪽, 잠겨 있던 고리가 천천히 돌기 시작한다.':'시간의 문이 열렸다.';
   case 'cross':return '돛에 별가루가 차자 배가 물을 떠났다. 별나무가 선 섬이 별들판이다.';
   case 'home':return '두 봉우리와 폭포가 다시 보인다. 배가 나루로 내려앉는다.';
   case 'dawn':return t<2.7?(rescued?'수첩 속 별 옆에 작은 글씨. “먼저 걷는 이.”':'구름 아래는 온통 바다다. 저기 내리자.'): t<TOUCH?'':t<6.9?'닿았다. 드디어 이 별이다.':t<9.1?'그런데 조용하다. 폭포만 빼고.':
     t<11.3?'물레가 멈췄다. 종도, 우편배도.':'누가 이 별을 멈춰 세운 걸까.';
   case 'rise':return '돛에 별가루가 차자 범선이 물을 떠난다.';
   case 'touch':return t<2.7?{field:'저 아래가 별들판이다.',ice:'얼음 문과 쌍둥이 폭포가 보인다.'}[at]??'나루가 보인다. 두 봉우리와 폭포도.':t<TOUCH?'':{field:'별들판 바닷가에 내려앉았다.',ice:'빙하 나루 옆에 내려앉았다.'}[at]??'나루 옆에 내려앉았다.';
   case 'burst':return t<2.3?'서리갈기가 비켜서자, 막혀 있던 바람이 쏟아졌다.':t<4.7?'우체통이 벌컥 열리고 흰 종이가 날아올랐다.':
     '저렇게 높은 데까지. 바람이 어디로 불었기에?';
   case 'lee':return t<2.92?'흰솔의 답장에 눈꽃 도장을 찍었다.':t<5.2?'나비가 날개를 펴자 서리갈기가 돌아와 앉았다.':
     '길을 막은 게 아니었다. 등으로 바람을 막고 있었다.';
   case 'moth':return t<2.8?'두 봉우리 사이에 누가 떠 있다. 눈을 꼭 감고 있다.':'깊은 잠 속에서 길게 숨을 내쉰다. 그 숨이 바람이 된다.';
   // heard: 앞사람의 젖은 편지 세 통을 모두 가져왔다.
   case 'wake':return t<3.1?'서리가 녹아내리고, 감긴 눈이 천천히 열린다.':t<6.4?(heard?'루미라　…그 아이 글씨다. 읽어 줄래?':'루미라　내가 잠든 사이에… 답장이 왔니?'):
     t<9.4?(heard?'루미라　“겨울은 건네주는 거야.” 그래, 봄에게 맡길게.':'루미라　아직인가 봐. 그래도 봄까지 기다리게 할 순 없지.'):'눈이 녹은 자리마다 노란 꽃이 고개를 들었다. 별빛 훈장을 받았다.';
   case 'meet':return t<2.7?'여울　손으로 밀면 잘 도는데…':'여울　홈통이 말랐어. 내 물의 팔찌를 써 볼래?';
   case 'ride':return up?'물돌마을  ·  선착장':'물돌마을  ·  갈림 수문';
   case 'leak':return t<1.33?'얼음이 녹았다!':'물이 새고 있어. 저 조각이 자꾸 흔들려!';
   case 'wet':return '물살이 너무 세다. 잠깐 물을 막을 수 있을까?';
   case 'freeze':return '물이 멎었다. 이제 홈통을 끼울 수 있겠어.';
   case 'fit':return t<.7?'':'딸깍! 걸쇠가 잠겼다.';
   case 'flow':return t<2.24?(leaked?'아까 그 틈으로 한 방울도 안 새!':'걸쇠 아래로 물이 흐른다!'):
     leaked?'여울　봐! 손을 뗐는데도 돌아가!':'여울　홈통부터 봤구나! 이젠 혼자서도 돌아가!';
   case 'sail':return t<2.5?'모래 선장　자, 밀린 편지를 보내 볼까?':
     t<8?'':t<10?'뎅— 노란 깃발이 올랐다!':'첫 우편배가 높은 물길에 올랐다.';
 }
}
const aim=V(),offset=V();
export function frameShot(camera,{id,t,site,from,at},p){
 const narrow=camera.aspect<.83;
 function shot(x,y,z,dx,dy,dz,extra=1.6){
   aim.set(x,y,z);
   offset.set(dx,dy,dz).multiplyScalar(narrow?extra:1);
   camera.position.copy(aim).add(offset);camera.lookAt(aim);
 }
 // 범선이 놓인 자리를 기준으로 찍는다. along: 뱃고물 쪽, side: 트인 바다 쪽.
 function hullShot(along,side,y,da,ds,dy,extra){
   const {x,z,back:[a,b],side:[c,d]}=BERTHS[at??'dock'];
   shot(x+a*along+c*side,y,z+b*along+d*side,a*da+c*ds,dy,b*da+d*ds,extra);
 }
 const landing=()=>{
   const [off,lift]=flown({id,t});
   if(t<2.7)hullShot(off-12,3,lift+5.5,45-1.5*t,15-1.2*t,9.5,1.15);
   else{
     // 닿는 순간 화면이 물결처럼 한 번 출렁인다.
     const s=t-TOUCH,jolt=s>0&&!calm?.matches?Math.exp(-3.2*s)*Math.sin(19*s)*.42:0,y=4.6+lift*.75+jolt,a=off*.92-1;hullShot(a,2,y,-6-a,26,3.1-y+jolt*.6,1.12)}
 };
 switch(id){
   case 'touch':landing();break;
   case 'rise':{const [off,lift]=flown({id,t}),y=5+lift*.8;hullShot(off*.8-2,2,y,9,30,3.4-y*.75,1.12);break}
   case 'stir':{
     const {x,y,z,view:[a,b,c]}=sites[site],k=1-.035*t;
     // 그림자의 자리는 고개와 호수 두 곳이다.
     if(site==='balance'){
       const drift=calm?.matches?0:smooth(0,6.8,t);
       if(narrow)shot(x,y+.33,z+.96,1.66+drift*1.4,8.32,8.65-drift,1);
       else shot(x,y+.42,z+.89,7.49-drift*.96,5.32,3.56-drift*1.25,1);
     }
     else if(site==='shadow'&&t<=3.4)
       shot(4.07,13.92,56.78,(narrow?-3.36:-1.62)*k,3.02*k,(narrow?2.93:3.8)*k,1.22);
     else if(site==='shadow')shot(7,.46,29,-5+.37*t,6.2,9.13-.24*t,1.21);
     else if(site==='water'&&t>3.4){
       if(narrow)shot(4.37,2.89,16.4,-8.78+.17*t,2.19,-4.4,1.31);
       else shot(4.19,1.62,16.16,-8.53+.15*t,3.11,-4.15);
     }
     else if(site==='water')shot(x,4.6,z,-11.55*k,2.64,-9.51*k,1.21);
     else if(site==='sift')shot(x,y+1.62,z,a*(1-.024*t),b,c*(1-.024*t),1.33);
     else if(site==='fire')shot(x+.57,y+1.63,z,-8.78*k,3.39,4.17*k,1.25);
     else shot(x,y+1.1,z,a*k,b,c*k,1.35);
     break;
   }
   case 'orbits':
     shot(-.66,7.85,-26.64,-3.6+t*.53,-2.24+t*.4,15.7-t*.74,1.55);
     break;
   case 'heave':
     if(t<2.6)shot(-.66,8.74,-26.64,-2.85+.63*t,-1.31+.5*t,16.6-t*.64,1.62);
     else if(t<5.2)shot(area.x,3.44,area.z,-3.4+.5*t,3.1-.12*t,15.2-.5*t,1.35);
     else shot(.7,3.3,area.z+1.4,3.6-.5*(t-5.2),.9,6.6-.2*(t-5.2),1.4);
     break;
   case 'seat':
     if(t<3.6)shot(seat.x+.38,3.96,seat.z+.3,-1.9+.18*t,.32,5.02-.28*t,1.32);
     else if(t<7.16){
       const u=smooth(3.6,7.12,t);
       shot(seat.x-.42,3.98,seat.z+1.24,-1.27+.57*u,1.39,2.16-.41*u,1.39);
     }else if(t<11.2){
       const u=firstDispatch(t),q=throughSnow(u);
       shot(q.x,q.y+.09,q.z,-1.18+3*u,1.29-3.91*u,2.87+5.8*u,1.48);
     }else if(t<14.6)shot(seat.x,4.66,seat.z+.12,-1.51+.16*(t-11.2),.39,2.76-.15*(t-11.2),1.36);
     else shot(.6,1.7,-10.2,-3.6+.3*(t-14.6),2.3,5.2,1.3);
     break;
   case 'bind':
     if(t<2.8)shot(0,15.1,48.7,-4.8+.35*t,.5,5.4-.2*t,1.35);
     else if(t<5.6)shot(0,14.76,49.52,2.22-.24*(t-2.8),1.5,-2.55,1.34);
     else shot(0,15.3,56,3.9-.3*(t-5.6),.2,-9.4,1.2);
     break;
   case 'send':
     if(t<3.6){
       const q=path(from,t/13);
       shot(q.x,q.y+.31,q.z,-2.6+.21*t,1.56-.21*t,-3.96-.38*t,1.35);
     }else if(t<MORNING){
       const a=path(from,3.35/13),u=smooth(3.6,8.4,t);
       if(t<8.4)shot(a.x+4.45+1.05*u,a.y+4.8+2.03*u,a.z+11.24,-3.1+2.2*u,1.1+1.13*u,-22+2.66*u,1.66);
       else{
         const k=smooth(8.4,12.66,t);
         shot(a.x+11,a.y+6.64,a.z+24.5,-5.93+2.24*k,2.43-k,-15.8+3.6*k,1.54);
       }
     }
     else if(t<MORNING+BEATS[1])shot(0,3.6,92,.9,1.9,8.2-.2*(t-MORNING),1.1);
     else if(t<MORNING+BEATS[2])shot(0,3.05,94,1.15-.08*(t-MORNING-BEATS[1]),.3,3.5-.08*(t-MORNING-BEATS[1]),1.25);
     else shot(0,8,70,-11+.3*(t-MORNING-BEATS[2]),6.5,42-.6*(t-MORNING-BEATS[2]),1.2);
     break;
   case 'hours':
     if(t<2.8)shot(-9,3.2,-10,3.4-.3*t,.9,9.5-.5*t,1.3);
     else shot(-9,3.5,-10,2.2-.35*t,-.5,6.2-.25*t,1.4);
     break;
   // 배 뒤에서 가는 쪽을 함께 본다.
   case 'cross':shot(narrow?1.5:6,8.5+.55*course.cross(t)[2],DECK.z+course.cross(t)[0]+40,-6,-.6,-68,1.12);break;
   case 'home':shot(-9,9.5+.55*course.home(t)[2],DECK.z+course.home(t)[0]-40,13,-2,64,1.12);break;
   case 'dawn':
     // 범선 뒤에서 함께 내려가고, 트인 바다에서 내려앉는 것을 보고, 멈춘 마을을 본다.
     if(t<6.9)landing();
     else if(t<9.1)shot(3,8,-8,-18+1.2*(t-6.9),6.5,30-(t-6.9),1.3);
     else if(t<11.3)shot(9.6,6.6,-2,-5+.35*(t-9.1),1.1,10.5-.45*(t-9.1),1.3);
     else shot(2.7,3.5,99,-4.6+.12*(t-11.3),.5,-6.2,1.25);
     break;
   case 'burst':
     if(t<2.3)shot(3,4.4,-14,.6*t-1,-1.2,15.5-1.1*t,1.15);
     else if(t<4.7)shot(3,4.6,-20,5.4-.4*t,-1.1,9.5,1.3);
     else shot(-15,5.4,-4.5,6.6-.35*t,3.6,-9.2,1.25);
     break;
   case 'lee':
     if(t<2.92)shot(3,2.81,-19.09,-.44+.081*t,.23,1.59+.055*t,1.72);
     else shot(-3.8,2.9,-18.6,4.4-.3*t,.9,6.2-.2*t,1.3);
     break;
   case 'moth':
     if(t<2.8)shot(3,4.6,-10,-4.4+.5*t,-1.6,11.6-.7*t,1.25);
     else shot(3,5.1,-10,1.5-.2*t,.1,6.3-.25*t,1.5);
     break;
   case 'wake':
     if(t<3.1)shot(3,3.9,-10,.7-.2*t,.1,5.3-.3*t,1.5);
     else if(t<6.4)shot(3,3.3,-8,3.1-.15*t,.9,6.6,1.35);
     else if(t<9.4)shot(1.2,2.2,-8.2,-3.2+.25*t,.75,6.4-.25*t,1.25);
     else shot(3,4.8,-10,-5.5+.2*t,2.6,14.5,1.3);
     break;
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
// 끈 소리는 그 기기에 남는다. 1.0과 사당이 쓰는 저장 칸을 같이 쓴다.
export function chimes(){
 let ctx,mix,stream,howl,storm,hiss,cues,muted=false,lastGust=0,ice=false;
 try{muted=localStorage.getItem(SOUND_KEY)==='true'}catch{}
 function prepare(){
   if(!window.AudioContext||muted)return;
   if(!ctx){
     ctx=new AudioContext();mix=ctx.createGain();
     // 싸움 소리가 한꺼번에 겹치면 한계를 넘어 찢어진다. 그때만 눌러 준다.
     const press=ctx.createDynamicsCompressor(),trim=ctx.createGain();
     press.threshold.value=-14;press.knee.value=8;press.ratio.value=16;press.attack.value=.002;press.release.value=.18;
     trim.gain.value=.55;mix.connect(press).connect(trim).connect(ctx.destination);
     // Soft band-limited water in the channel. Route all effects through the
     // same gain so the notebook's mute button silences even a ringing bell.
     const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
     const samples=buffer.getChannelData(0);
     for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
     const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
     noise.buffer=hiss=buffer;noise.loop=true;
     filter.type='bandpass';filter.frequency.value=1250;filter.Q.value=.54;
     stream=ctx.createGain();stream.gain.value=0;
     noise.connect(filter).connect(stream).connect(mix);noise.start();
     // 빙하의 바람. 같은 잡음에서 낮은 소리만 거른다.
     howl=ctx.createBiquadFilter();howl.type='bandpass';howl.Q.value=1.1;
     storm=ctx.createGain();storm.gain.value=0;noise.connect(howl).connect(storm).connect(mix);
     cues=combatSfx(ctx,mix,tone,rasp);
     if(ice)cues.crossing();
   }
   // 첫 조작 전에는 브라우저가 소리를 막는다. 막힌 채로 두었다가 조작한 뒤에 푼다.
   if(ctx.state==='suspended'&&navigator.userActivation?.hasBeenActive!==false)ctx.resume().catch(()=>{});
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
 // 휙 하는 바람과 퍽 하는 타격은 음이 아니라 잡음이다.
 function rasp(from,to,len,volume,q=.8){
   if(muted||!ctx)return;
   const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),now=ctx.currentTime;
   s.buffer=hiss;f.type='bandpass';f.Q.value=q;
   f.frequency.setValueAtTime(from,now);f.frequency.exponentialRampToValueAtTime(to,now+len);
   g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(volume,now+len*.18);
   g.gain.exponentialRampToValueAtTime(.0001,now+len);
   s.connect(f).connect(g).connect(mix);s.start(now,Math.random()*2);s.stop(now+len);
 }
 let lastSplash=0;
 return {get muted(){return muted},get device(){return ctx&&!muted?{ctx,mix}:null},toggle(){
     muted=!muted;try{localStorage.setItem(SOUND_KEY,String(muted))}catch{}if(!muted)prepare();
     if(mix)mix.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.018);
   },
   // A glass lip flexes and rattles. The same short, inharmonic
   // impact passes from bottle to bottle through the existing effects bus.
   glass(i){
     if(muted||!ctx||ctx.state!=='running')return;
     const tap=1528+Math.sin(i*2.44)*17;
     rasp(4370,2010,.047,.098,.87);
     tone(tap,.287,.027,'sine',tap*.991);
     tone(tap*2.691,.128,.009);
   },
   start(id){
     prepare();
     if(id==='rise'){tone(98,2.6,.12,'triangle',220);tone(884,1.6,.04);rasp(300,1500,.14,3,.6)}
     else if(id==='meet'||id==='ride'||id==='sail'||id==='burst'||id==='moth'||id==='heave')tone(133,.54,.107,'triangle',86);
     else if(id==='stir'||id==='hours'||id==='orbits'||id==='seat'||id==='bind'||id==='send'){tone(98,2.6,.13,'triangle',147);tone(392,2.2,.05);tone(587,2.8,.036)}
     else if(id==='set')tone(520,.17,.05,'triangle',392);
     else if(id==='nope')tone(196,.22,.05,'triangle',147);
     else if(id==='snap'){rasp(1300,260,.12,.4);tone(150,.24,.09,'triangle',84)}
     else if(id==='bell'){tone(523.25,3.55,.119);tone(1052,2.79,.059);tone(1391,2.16,.046);tone(2181,1.64,.023)}
     else if(id==='freeze'||id==='leak'||id==='flow'||id==='lee'||id==='wake'){tone(884,.71);tone(1319,1.19,.027)}
   },
   // 소리 장치를 여는 데 0.7초가 걸린다. 첫 칼질에서 멎지 않게 로딩 중에 연다.
   open:prepare,
   crossing(){ice=true;cues?.crossing()},
   charge(age){cues?.charge(muted?0:age)},
   get sampled(){return !!cues?.decoded},
   fight(event,heavy=false,combo=1,art,hit,rounds){
     if(['swish','dash','bow','spell','awaken','gather','pistol'].includes(event))prepare();
     if(!muted&&ctx)cues?.event(event,heavy,combo,art,hit,rounds);
     if(event==='awaken'||event==='veil'||event==='gust'){
       tone(165,2.4,.07,'triangle',220);tone(330,1.7,.08);tone(494,2.2,.057);
     }
     if(event==='bow')tone(1021,.26,.067,'triangle',461);
     if(event==='spell'){tone(624,.35,.039,'sine',821);tone(1245,.51,.021,'sine',1663)}
     if(event==='deflect'){tone(1720,.34,.05,'triangle',1580);tone(266,.2,.06,'triangle',114);rasp(5200,3000,.07,.3)}
     if(event==='fall'||event==='break'||event==='spent'){tone(1480,.67,.058);tone(987,.85,.07);tone(494,.54,.052)}
     // 셋째 칼은 낮고 길게 운다. 들어 올렸다 떨어지는 만큼 소리도 늦게 온다.
     if(event==='swish')combo===3?rasp(260,1900,.46,.62):combo===2?rasp(760,2300,.19,.42):rasp(560,2500,.2,.36);
     // 필살기: 낮게 모았다가 위로 치솟는다.
     if(event==='unleash'){tone(196,.62,.09,'triangle',784);tone(587,.7,.05,'sine',1568);rasp(340,2600,.6,.5)}
     if(event==='slam'){tone(92,.5,.2,'sine',34);rasp(420,90,.3,.8,.7)}
     if(event==='dash'){tone(381,.21,.048,'triangle',105);tone(710,.115,.023,'sine',1530)}
     // 숨이 잠깐 얇아졌다가, 발을 되디딜 때 반대로 쓸고 나간다.
     if(event==='slip'){rasp(4800,360,.39,.31,2.9);tone(2640,.36,.052,'sine',1710)}
     if(event==='riposte'){rasp(310,3600,.19,.61,1.5);tone(195,.115,.13,'triangle',48)}
     if(event==='counter'||event==='victory'){
       tone(659,.84);tone(987,.87,.04);tone(1319,.56,.036);
     }
     if(event==='impact')tone(126,.31,.07,'triangle',53);
     if(event==='hurt'){tone(290,.17,.073,'triangle',85);tone(91,.39,.095,'sine',42)}
     if((event==='hit'||heavy)&&(art!=='gun'||heavy)){
       // 몸으로 느끼는 낮은 북소리. 뒤로 갈수록 깊어진다.
       tone(heavy?118:combo===2?150:172,heavy?.42:.2,heavy?.24:.15,'sine',heavy?32:52);
       rasp(heavy?1500:2100,heavy?180:320,heavy?.24:.13,heavy?1.1:.8,.6);
       tone(heavy?166:206,heavy?.34:.21,heavy?.136:.093,'sine',58);
       tone(heavy?970:1280,.096,.063,'triangle',285);
       tone(heavy?784:1047,.24,.031,'sine',heavy?659:987);
     }
     if(event==='tell'){tone(141,.36,.063,'triangle',173);rasp(590,2080,.285,.246,.89)}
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
   // 바람을 하나 갈아탈 때마다 한 음씩 높아진다.
   rise(n){const hz=[523.25,659.25,783.99,1046.5][n];tone(hz,2.4,.085);tone(hz*1.5,2,.04);tone(hz/2,1.6,.05,'triangle')},
   wind(t,level){
     if(!ctx||muted||t-lastGust<.1)return;
     lastGust=t;
     storm.gain.setTargetAtTime(.17*level,ctx.currentTime,.16);
     howl.frequency.setTargetAtTime(260+330*level,ctx.currentTime,.2);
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
     // 물에 내려앉는 소리
     if(id==='dawn'||id==='touch'){
       const at=(s,f)=>{if(before<TOUCH+s&&t>=TOUCH+s)f()};
       at(-1.7,()=>rasp(260,1500,1.7,.10,.7));
       // 쿵 하고 앉고, 물이 솟고, 쏟아져 내리고, 잔물결이 배를 친다.
       at(0,()=>{tone(74,1.1,.24,'sine',31);tone(148,.35,.10,'triangle',52);rasp(3200,420,1.9,.30,.5)});
       at(.55,()=>rasp(5200,1500,1.5,.13,.4));
       for(const [s,hz] of [[1.05,880],[1.3,1175],[1.62,988],[1.95,1319]])at(s,()=>tone(hz,.5,.018,'sine',hz*1.4));
       at(1.9,()=>rasp(700,240,1.3,.11,.8));at(3.1,()=>rasp(520,200,1.4,.07,.8));
     }
     if(id==='sail'&&before<8&&t>=8){
       tone(523.25,3.55,.119);tone(1052,2.79,.059);tone(1391,2.16,.046);tone(2181,1.64,.023);
     }
     if(id==='lee'&&before<.88&&t>=.88)this.start('snap');
     if(id==='fit'&&before<.7&&t>=.7){tone(260,.23,.128,'triangle');tone(1245,.128)}
     if(id==='sail'&&t>=2&&t<8){
       const beat=u=>Math.floor(29*smooth(2,8,u));
       if(beat(before)!==beat(t))tone(166,.18,.078,'triangle',81);
     }
     // 언덕이 솟는 동안의 낮은 울림. 마지막 한 번은 줄이 어긋나는 소리다.
     if(id==='heave')for(const at of [1,1.7,2.4,3.6])if(before<at&&t>=at)tone(at>3?148:92,at>3?.5:.8,.12,'triangle',46);
     if(id==='send')[3.6,5.2,6.8,8.4].forEach((at,n)=>{if(before<at&&t>=at)this.rise(n)});
     // 소포가 난간에 톡 닿고, 꺼져 있던 엔진에 불씨 하나가 살아난다.
     if(id==='send'&&before<MORNING+BEATS[0]&&t>=MORNING+BEATS[0])tone(520,.17,.05,'triangle',392);
     if(id==='send'&&before<MORNING+SPARK&&t>=MORNING+SPARK){tone(98,2.4,.08,'triangle',147);this.rise(1)}
     if(id==='seat'&&before<7.4&&t>=7.4){tone(523.25,3.1,.06);tone(784,2.6,.045);tone(1175,2.2,.03)}
     if(id==='ride'&&t<2.42&&Math.floor(t*6)>Math.floor(before*6))tone(184,.17,.053,'triangle',114);
   }
 };
}
