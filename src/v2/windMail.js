import {ground} from './ground.js';

// The bridge reel stays on the rail. A second reel appears only if Tori
// takes the mended kite to the cliff. No new collision on either path.
function reel(id,x,z,name){return {id,x,z,name,y:ground(x,z)}}
export const crossing=reel('bridge',22.91,31.3125,'동쪽 돌다리 남쪽 난간');
export const lookout=reel('cliff',9.7,50.5,'바람고개 동쪽 벼랑');
const search='동쪽 돌다리에서 관측경보다 남쪽, 호수 쪽 난간에 걸린 제비연을 살펴보자.';
const chime='나루 언덕, 바람고개 서쪽 솔숲, 동쪽 벼랑 중 한 곳에서 바람종을 울리자.';
const back='물돌마을에서 소포를 안고 있는 토리에게 제비연을 돌려주자.';
const end=['접어 두기','close'];
const page=(text,...choices)=>({text,choices:choices.length?choices:[end]});
const routeText={
 bridge:'“다리를 반쯤 건넜을 때 발이 얼어붙었어. 연 꼬리가 내 코를 간질여서 그만 웃어 버렸지. 나머지 반은 뛰어왔어.”',
 cliff:'“발끝만 내려다보다가 네 연을 봤어. 꼬리가 쭉 펴지는 순간에 뛰었더니, 물레 지붕보다 높이 날았어!”'
};
const echo='토리와 함께 스물일곱 개의 발자국 이야기를 나눴다. 연 꼬리에 작은 별 스물일곱 개를 그려 넣었다.';

export function windMail(saved,bells,letterRead=false){
 const site=bells.heard.size&&[crossing,lookout].find(s=>s.id===saved?.route)||null;
 const state={asked:!!site||saved?.asked===true,free:!!site||saved?.free===true,
   route:site?.id??null,read:!!site&&saved?.read===true,
   ink:!!site&&letterRead&&saved?.read===true&&saved?.ink===true,
   stars:!!site&&letterRead&&saved?.read===true&&saved?.stars===true};
 const where=()=>state.route==='cliff'?lookout:crossing;
 const ready=()=>state.free&&bells.heard.size>0;
 const hint=()=>!state.free?search:ready()?back:chime;
 function near(p){
   const at=state.route===lookout.id&&Math.abs(p.z-lookout.z)<2.6?lookout:crossing;
   if(Math.abs(p.z-at.z)>2.6||Math.abs(p.y-at.y)>2.3||Math.hypot(p.x-at.x,p.z-at.z)>2.6)return;
   const label=!state.free?'걸린 제비연 살피기':state.route!==at.id?'빈 얼레 살피기':
     state.ink&&!state.stars?'연 꼬리에 별 그리기':'연실에 묶인 쪽지';
   return {id:'kite',at,label};
 }
 function inspect(at){
   if(!state.free)return page('제비연 한쪽 날개가 난간에 걸렸다. 날개 안쪽에 삐뚤빼뚤한 글씨가 비친다. “내 첫 배달. 길을 모르는 사람에게. 토리.”',
     ['매듭 살펴보기','knot'],['그대로 두기','close']);
   if(state.route!==at.id)return page(state.route?'얼레에 토리의 그림이 남았다. 바람고개 관측경 동쪽, 벼랑 위에서 제비가 날고 있다.':hint());
   if(state.ink&&!state.stars)return page('연실을 감자 별 스물여섯 개가 내려왔다. 맨 끝에 내 엄지손톱만 한 자리가 비어 있다.',
     ['마지막 별 그리기','star'],['조금 더 기다리기','close']);
   state.read=true;
   return page(routeText[state.route]+'\n우표 대신 젖은 손도장이 찍혀 있다.',['수첩에 옮겨 적기','close']);
 }
 function porter(readLetter){
   state.asked=true;
   if(state.stars)return page('해 질 때 연을 봐. 별 스물일곱 개 중에 꼬리 달린 별 하나, 그게 제일 먼저 반짝여.');
   if(state.ink)return page(where().name+'에 걸어 둔 연을 내려 봐. 마지막 자리는 비워 뒀어.');
   if(state.read&&readLetter)return page('모래밭에 스물일곱 걸음이나 찍었다고? 난 연 꼬리에 별을 스물여섯 개 그릴게. 마지막 별은 네가 그려 줄래?',
     ['금빛 잉크 받기','ink'],['나중에 그릴게','close']);
   if(state.route)return page(state.read?'손도장 봤어? 저 애, 아까 내 손바닥 위에도 하나 찍어 주고 갔어.':
     '연실이 두 번 톡톡 울렸어. 누가 쪽지를 매단 모양이야. '+where().name+'에 가 볼래?');
   if(!state.free)return page('처음 오는 애들은 지도에 적힌 물돌마을이 어디인지 모르잖아. 그래서 길잡이 연을 띄웠는데… 돌다리 남쪽 난간에 걸려 버렸어. 짧은 끈을 당기면 풀릴 거야.',['돌다리에 가 볼게','close']);
   if(!ready())return page('날개가 멀쩡하네! 그런데 연실이 축 처져 있어. '+chime.replace('울리자.','울려 줄래?'));
   return page('이 소리야! 연이 다시 바람을 타겠어. 한 마리뿐인데, 누구에게 길을 보여 줄까?',
     ['걸어서 건너는 아이에게','bridge'],['처음 날아 보는 아이에게','cliff'],['조금 더 생각할게','close']);
 }
 function choose(id,key,readLetter){
   if(id==='kite'&&!state.free){
     if(key==='knot'||key==='long')return page((key==='long'?'긴 끈을 당기니 날개가 더 조인다. 손을 놓자 다시 느슨해졌다.':'긴 끈은 날개로, 짧은 끈은 작은 고리로 이어진다.'),
       ['짧은 끈 당기기','short'],['긴 끈 당기기','long'],end);
     if(key==='short'){
       state.free=true;
       return page('쏙! 고리가 빠지고 종이 날개가 손안에 사뿐히 내려앉았다. '+hint(),['제비연 챙기기','close']);
     }
   }
   if(id==='kite'&&key==='star'&&readLetter&&state.ink&&!state.stars){
     state.stars=true;
     return page('바람이 불어 마지막 획이 길게 번졌다. 스물일곱 번째 별만 꼬리가 있다.',['별똥별 날려 보내기','close']);
   }
   if(id!=='porter')return;
   if(key==='windMail')return porter(readLetter);
   if(key==='ink'&&readLetter&&state.read&&!state.ink&&!state.stars){
     state.ink=true;
     return page(where().name+'에서 연실을 감아 봐. 금빛 잉크가 마를 때까지 조금만 잡고 있어 줘.');
   }
   if(!state.route&&ready()&&state.asked&&(key==='bridge'||key==='cliff')){
     state.route=key;
     return page((key==='bridge'?'그럼 난간에 묶을게. 물이 무서우면 제비만 보고 걸을 수 있게.':'바람고개 관측경 동쪽에 묶을게. 뛰기 전에 바람이 어디로 부는지 알 수 있게.')+' '+where().name+'에서 연실을 살펴봐!',['제비연 건네기','close']);
   }
 }
 function notes(readLetter){
   if(!state.asked&&!state.free)return [];
   const lines=[state.free?'난간에 걸린 제비연을 풀었다. 짧은 끈 하나면 충분했다.':'토리의 첫 배달은 길을 모르는 사람에게 길을 보여 주는 일이다.'];
   if(!state.route)return [...lines,hint()];
   lines.push(where().name+'에 제비연을 띄웠다.');
   lines.push(state.read?routeText[state.route]:'연실에 매달린 쪽지를 살펴보자.');
   if(state.stars)lines.push(echo);
   else if(state.ink)lines.push(where().name+'에서 연 꼬리에 마지막 별을 그리자.');
   else if(state.read&&readLetter)lines.push('갑판에서 읽은 종이배 이야기를 토리에게 들려주자.');
   return lines;
 }
 return {state,near,inspect,choose,notes,where,
   ask:readLetter=>state.stars?'별똥별이 된 연은?':state.ink?'마지막 별은 어디에?':state.read&&readLetter?'스물일곱 발자국 이야기':state.route?'제비연에 소식이 왔어?':state.free?'제비연을 찾았어':'토리의 첫 배달은?'};
}
