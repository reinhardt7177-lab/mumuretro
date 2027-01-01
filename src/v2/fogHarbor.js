import {ground,smooth} from './ground.js';

const station=(id,x,z,name)=>({id,x,z,y:ground(x,z),name});
export const stations={
 oldOven:station('oldOven',-21.2,59.7,'반달 가마'),
 earWell:station('earWell',-29.8,55.6,'청동 우물'),
 fogArch:station('fogArch',-25,44,'안개나루'),
 fishPost:station('fishPost',-27.7,44,'물고기 종'),
 moonPost:station('moonPost',-22.3,44,'반달 종')
};
const {oldOven,earWell,fogArch,fishPost,moonPost}=stations;
// Swing west of the mailbox islands and leave the ice puzzle untouched.
export const lamps=Array.from({length:10},(_,i)=>{
 const f=i/9;return {x:-24+13*f-5.4*Math.sin(Math.PI*f),z:31-24*f};
});
const wall=(at,w,d,h)=>({x:at.x,z:at.z,w,d,h:at.y+h});
export const harborWalls=[wall(oldOven,2.36,1.85,2.55),wall(earWell,1.95,1.95,1.35),
 wall(fishPost,1.22,1.2,4.8),wall(moonPost,1.22,1.2,4)];
const ovenWay='바람고개 서쪽 솔숲 바람종에서 아래로 내려가자. 나루 쪽 비탈에 붉은 벽돌 가마가 있다.';
const wellWay='가마에서 해 지는 쪽으로, 솔숲 가장자리의 푸른 물고기를 찾자.';
const ruinWay='두 곳을 잇는 돌길을 따라 호수 쪽으로 내려가면 무너진 돌문이 나온다.';
const ovenPrint='가마를 뜬 종이에 반달 하나. “뭍에서 마지막으로 한 번.”';
const wellPrint='우물에 새긴 물고기 둘. “물 위에서 먼저 두 번.”';
const inscription='빵틀의 무늬에 우물의 두 획을 잇자 옛 뱃사람의 물결글이 드러났다. “건너온 이에게 빵 한 조각. 아직 물 위에 있는 이에게 등불 하나.”';
const answer='잔물이 낚싯대로 널판을 두 번 두드리자 빵집에서 한 번 답했다. 모래 선장이 처음 배를 몰던 밤에도 저 소리가 들렸다.';
const end=['이야기 마치기','close'];
const page=(text,...choices)=>({text,choices:choices.length?choices:[end]});

// Each account is a memory, not a required stop. The signal can be restored
// before meeting anyone and the homecoming can be witnessed in any chapter.
export const voices={
 baker:['늘 빵 하나를 남겨 두는 이유','할머니는 가게 문을 닫고도 반달빵 하나를 창에 두셨어. 어느 날 밤엔 웬 아이 둘이 그걸 딱 반씩 나눠 먹더라. 옛 가마에 아직 그 틀이 있을 텐데.',
 '할머니가 마지막 손님을 기다리셨구나. 오늘은 내가 창가에 불을 켤게. 잔물한테 내 불이 보이는지 물어봐 줄래?',
 '그날 젖은 아이들이 잔물이랑 선장이었다니! 오늘도 둘이 반씩 갈랐어. 이번엔 내 몫까지 남겼더라.'],
 fisher:['낚싯대로 왜 두 번씩 두드려?','어릴 때 안개 속에서 노로 뱃전을 두 번 쳤어. 숲에서 대답이 왔지. 물고기 입을 닮은 우물에 귀를 대면 아직도 그날 소리가 날 것 같아.',
 '저 불… 모래랑 길을 잃은 밤에 본 빛이야. 뱃바닥에 엎드려 울던 건 나였어. 노를 두 번 두드렸지. 그때처럼 답이 올까?',
 '그날 배가 떨린 줄 알았어. 이젠 알아. 끝까지 노를 잡고 있던 모래 손이 떨린 거였어.'],
 yeoul:['허리에 찬 작은 톱니는?','처음 고친 건 물레보다 훨씬 작아. 솔숲 우물의 물고기 입이었어. 고개를 돌리면 목구멍에 난 구멍으로 소리가 모여. 물이 보이는 쪽으로 돌려 봐!',
 '우물이 부른 소리가 나루의 종을 울렸구나! 돌문 한가운데로 바람도 모이던데, 날개를 펴 봤어?',
 '내가 살린 물고기 입을 타고 그날 밤 소리가 돌아왔어. 다음엔 소담이네 빵 굽는 소리도 모아 볼까?'],
 porter:['소포 밑에 찍힌 반달은?','처음엔 반달이 빵집 주소인 줄 알았어. 숲속 돌문에도 똑같이 새겼더라. 주소가 없던 시절엔 무얼 보고 찾아갔을까?',
 '받는 사람 칸이 비어 있는 까닭을 알겠어. 아직 누가 올지 모르니까. 오늘은 나도 빈 봉투 하나 챙길래.',
 '오늘 소포에 반달을 하나 더 찍었어. 언제든 들어와도 좋다는 뜻이야.'],
 captain:['첫 항해도 이 배였어?','첫 배는 노 하나 달린 조각배였지. 안개에 갇혀 돌아오지 못할 뻔했다. 함께 탄 애가 노를 빌려 달라더군. 그 애는 지금도 호숫가에 있다.',
 '고개 너머 불이 켜졌군. 그날 노를 빌려 간 녀석한테도 보여 줘. 녀석 덕에 둘 다 집에 왔으니까.',
 '잔물이 울었다고? 허. 나는 겁이 나서 노조차 못 놓았다. 다음 밤배는 녀석과 함께 몰아야겠어.'],
 keeper:['관측 일지의 오래된 그림','안개가 짙은 날마다 할머니가 물고기 둘과 반달 하나를 그려 두셨어. 옛 나루의 물결글이래. 소담이네 빵틀에도 저 반달이 있어.',
 '무너진 돌문의 불이 쌍봉에서도 보여. 관측 일지에 처음으로 안개 속에서도 보이는 별을 그렸어.',
 '반달 옆에 작은 점을 두 개 더 찍었어. 무사히 돌아온 사람 수야. 다음 기록을 읽을 아이가 알아볼까?']
};

// Follow the memory the traveller actually heard. A visit or a rubbing
// can advance the story without speaking to every resident.
export function nextHarborStop(s){
 if(s.home)return null;
 if(s.lit)return 'fisher';
 if(s.oven&&s.well)return 'arch';
 if(s.oven)return 'well';
 if(s.well)return 'oven';
 const first=s.heard.find(id=>id!=='captain');
 if(first==='yeoul'||first==='fisher')return 'well';
 if(!s.visited&&first==='porter')return 'door';
 if(!s.visited&&!first&&s.heard.includes('captain'))return 'friend';
 return 'oven';
}
const firstWell='바람고개 서쪽 솔숲 가장자리에서 물고기 입을 닮은 청동 우물을 찾아보자.';
const firstDoor='서쪽 솔숲에서 호수로 이어지는 옛길에 토리가 본 돌문이 있다. 반달 자국이 남아 있을까?';
const firstFriend='모래 선장과 첫 항해를 함께한 아이. 호숫가의 잔물에게 그날 이야기를 물어보자.';
export function fogHarbor(saved){
 const oven=saved?.oven===true,well=saved?.well===true,lit=oven&&well&&saved?.lit===true;
 const state={oven,well,lit,home:lit&&saved.home===true,
   beats:lit?3:oven&&well&&[1,2].includes(saved?.beats)?saved.beats:0,
   visited:saved?.visited===true,
   heard:Array.isArray(saved?.heard)?[...new Set(saved.heard.filter(id=>typeof id==='string'&&Object.hasOwn(voices,id)))]:[],
   told:Object.keys(voices).filter(id=>lit&&Array.isArray(saved?.told)&&saved.told.includes(id)),
   after:Object.keys(voices).filter(id=>lit&&saved.home===true&&Array.isArray(saved.after)&&saved.after.includes(id))};
 const ready=()=>state.oven&&state.well;
 const path=()=>{
   const stop=nextHarborStop(state);
   if(stop==='door')return firstDoor;
   if(stop==='friend')return firstFriend;
   if(stop==='well')return state.oven?wellWay:firstWell;
   return stop==='oven'?ovenWay:ruinWay;
 };
 const signal=()=>['물고기 종부터 울려 보자.','물 위의 소리가 한 번 더 필요하다.','이제 뭍에서 답할 차례다.'][state.beats];
 function ask(id){
   if(!Object.hasOwn(voices,id))return;
   if(state.lit)return state.home?'그날 밤의 뒷이야기':id==='fisher'?'안개나루의 불을 봤어?':'안개나루에 켜진 불';
   return voices[id][0];
 }
 function choose(id,key,kite=false){
   if(key==='fogStory'&&ask(id)){
     const log=state.home?state.after:state.lit?state.told:state.heard;
     if(!log.includes(id))log.push(id);
     let line=voices[id][state.home?3:state.lit?2:1];
     if(id==='porter'&&kite)line+=state.home?' 제비연에 매단 쪽지에도 찍어 놨어.':' 제비연에도 같은 반달을 찍고 싶어.';
     const earlier=state.lit?[['처음엔 어땠어?','beforeFog']]:[];
     if(id==='fisher'&&state.home)return page(line,['호수에 뜬 불빛 보기','seeLights'],...earlier,end);
     if(id==='fisher'&&state.lit)return page(line,['함께 널판을 두드리기','answerFog'],...earlier,['나중에 들을게','close']);
     return page(line,...earlier,end);
   }
   if(key==='beforeFog'&&state.lit&&ask(id)){
     if(!state.heard.includes(id))state.heard.push(id);
     return page(voices[id][1],['지금 이야기로 돌아가기','fogStory'],end);
   }
   if(id==='fisher'&&key==='answerFog'&&state.lit&&state.told.includes('fisher')&&!state.home){
     state.home=true;
     return page('톡, 톡. 건너편 돌문에 빛이 번진다. 곧 빵집에서 딱 한 번, 국자가 빵틀을 친다.\n“소담이가 창에 빵을 뒀네. 이번에도 반씩 나눠 먹어야지.”',['호수에 뜬 불빛 보기','seeLights']);
   }
   if(id==='fisher'&&key==='seeLights'&&state.home)return page('혼자 뜬 줄 알았던 등불마다 작은 푸른 불이 나란히 붙었다.\n저 멀리 소담이 창을 열고 외친다. “반쪽씩이야! 식기 전에 와!”',['나루로 돌아가기','close']);
   if(Object.hasOwn(stations,id)&&key==='readSigns'&&state.lit)return page('물돌마을이 생기기 전, 고대의 나루들은 이 무늬로 소식을 나눴다. 서로 말이 달라도 빵을 뒤집으면 귀항 신호를 읽을 수 있었다. 돌문 아래에서 점프를 길게 눌러 날아 보자.');
   if(id==='oldOven'&&!state.oven){
     if(key==='scrub')return page('문지르자 가루가 홈에서 빠져나온다. 종이에 찍어 보면 어떨까?',['가루 위에 종이 누르기','flour'],end);
     if(key==='flour'){
       state.oven=true;
       return page(ovenPrint+' '+path(),['수첩에 끼우기','close']);
     }
   }
   if(id==='earWell'&&!state.well){
     if(key==='trees')return page('솔잎 스치는 소리만 가득하다. 입 아래 홈으로 물방울이 흐른다.',['호수 쪽으로 돌리기','lake'],end);
     if(key==='lake'){
       state.well=true;
       return page('통, 통. 물고기 입에서 두 번 소리가 난다. '+wellPrint+' '+path(),['소리 적기','close']);
     }
   }
 }
 function inspect(id){
   state.visited=true;
   if(id==='oldOven')return state.oven?page(ovenPrint):page('가마 안에 빵틀이 엎어져 있다. 가느다란 홈마다 하얀 가루가 남았다.',
     ['종이를 대고 꾹 누르기','flour'],['가루를 털어 내기','scrub'],end);
   if(id==='earWell')return state.well?page(wellPrint):page('물이 마른 우물인데 안쪽에서 물소리가 난다. 청동 물고기 목에 작은 톱니가 맞물려 있다.',
     ['솔숲 쪽으로 돌리기','trees'],['호수 쪽으로 돌리기','lake'],end);
   if(state.lit)return page(inscription,['무늬를 더 살펴보기','readSigns'],end);
   if(!ready())return page('돌기둥 사이에 오래된 물결글이 새겨졌다. 물고기와 반달 아래의 획은 닳아서 읽을 수 없다. '+path());
   return page(wellPrint+' '+ovenPrint+' 두 기둥 앞으로 걸어가 종을 울려 보자. '+signal());
 }
 function strike(id){
   if(!ready()||state.lit||id!=='fishPost'&&id!=='moonPost')return;
   state.visited=true;
   const fish=id==='fishPost';
   if(fish!==(state.beats<2)){
     state.beats=fish?1:0;
     return {text:fish?'한 번 넘쳤어요. 방금 물고기 소리부터 다시 세어요.':'물고기 종을 두 번 울려야 반달이 답해요.',tone:0};
   }
   state.beats++;
   if(state.beats===3){
     state.lit=true;
     return {text:'안개나루가 깨어났어요 · 돌문 아래에서 날개를 펴거나 마을의 잔물을 찾아가세요',lit:true,tone:2};
   }
   return {text:signal(),tone:state.beats-1};
 }
 const all=Object.values(stations);
 function near(p){
   if(p.x> -18||p.z<41||p.z>63)return;
   let best=null,d=2.45;
   for(const at of all){
     const r=Math.hypot(p.x-at.x,p.z-at.z);
     if(r<d&&Math.abs(p.y-at.y)<2.35){best=at;d=r}
   }
   if(!best)return;
   const post=best===fishPost||best===moonPost;
   const label=post&&ready()&&!state.lit?best.name+' 울리기 · '+state.beats+' / 3':
     best===fogArch&&state.lit?'돌문에 드러난 글 읽기':best.name+' 살피기';
   return {id:best.id,label,harbor:true};
 }
 function notes(names={}){
   if(!state.visited&&!state.lit&&!state.heard.length&&!state.oven&&!state.well)return [];
   const lines=[];
   if(state.oven)lines.push(ovenPrint);
   if(state.well)lines.push(wellPrint);
   if(!state.lit)lines.push(!ready()?path():ruinWay+' '+signal());
   else{
     lines.push(inscription,'돌문 아래에서 활공막을 펴면 바람이 등 뒤를 받쳐 준다.');
     lines.push(state.home?answer:'물돌마을 서쪽 물가의 잔물에게 불이 켜졌다고 전하자.');
   }
   for(const id of Object.keys(voices)){
     const memory=[];
     if(state.heard.includes(id))memory.push(voices[id][1]);
     if(state.after.includes(id))memory.push(voices[id][3]);
     else if(state.told.includes(id))memory.push(voices[id][2]);
     if(memory.length)lines.push((names[id]??'기억')+' · '+memory.join('\n'));
   }
   return lines;
 }
 function lift(p,glide){
   if(!state.lit||!p.kit||!glide||p.grounded||p.swim||p.riding||Math.hypot(p.x-fogArch.x,p.z-fogArch.z)>2.5)return;
   p.lift=Math.max(p.lift,9*smooth(15,12,p.y));
 }
 return {state,ready,ask,near,inspect,choose,strike,notes,lift};
}
