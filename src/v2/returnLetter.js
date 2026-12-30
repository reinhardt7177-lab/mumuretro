// A question fills a bottle. Only an actual victory opens its gold wings.
// The letter is a later arrival and has no part in the signal to day one.
import {gates} from '../core/Journey.js';
import {NOTES} from '../shrine/dialogue.js';
import {warped} from './unseal.js';

const signed=(s,id)=>s?.purified?.has?.(id)===true;
export function canReceive(s){
 return s?.answered===true&&gates.every(g=>s.cleared?.includes(g.id)&&signed(s,g.id));
}
// The ferryman knows the return passage before the traveller knows who
// will use it. No name or footprint count until the last line has been read.
export function windward(s,read){
 if(canReceive(s))return read?
   '스물일곱 걸음이라. 잘됐네. 그 아이가 다음에 이 나루로 오면 내가 마중 나갈게.':
   '네 배에서 맑은 소리가 여섯 번 났어. 산호색 종이배가 난간을 넘어가던데, 유리병 곁을 봐.';
 if(s?.answered){
   const gate=gates.find(g=>s.cleared?.includes(g.id)&&!signed(s,g.id));
   return gate?('먼 데서 돌아오는 답장은 여섯 바람을 다 타야 해. '+gate.name+'의 여신이 아직 바람을 보내지 못하는구나.'):'';
 }
 if(s?.cleared?.length===6)return '우리 배는 편지를 실어 나르지. 그런데 별바다에서 돌아오는 답장은 여섯 바람이 실어 와. 네 갑판에 유리병이 몇 개였더라?';
 return '';
}
// A soft pulse passes along the two rows. The motion settles without
// advancing any text. A quick reader can turn the page at any point.
export function relayStrength(t,i,quiet){
 if(quiet)return 0;
 const u=(t-i*.179)/.51;
 return u>0&&u<1?Math.sin(Math.PI*u)**2:0;
}
export function bottleNotes(s){
 const notes=gates.filter(g=>s?.cleared?.includes(g.id)).map(g=>{
   const freed=signed(s,g.id);
   return {gate:g.id,who:g.name+' · 유리병',freed,text:'“'+NOTES[g.id].q+'”\n'+
     (freed?'금빛 날개 아래 작은 글씨가 있다. “'+warped[g.id].voice+'”':'구슬은 따뜻한데 병마개에는 아직 서리가 남아 있다.')};
 });
 const left=gates.length-notes.length;
 if(canReceive(s)){
   const who='산호색 돛에서 온 종이배';
   notes.push(
     {who,letter:true,intro:true,text:'병 여섯이 차례로 울렸다. 모인 바람에 작은 돛이 펴졌다. 내 글씨다.\n“'+s.first+'”'},
     {who,letter:true,text:'짧은 끈을 당기니까 나도 혼자 풀 수 있었어. 아직 답은 못 찾았어. 그래도 네 글을 읽고 나니 배에서 내리고 싶어졌어. 오늘 모래밭에 내 발자국을 스물일곱 개나 찍었어.'},
     {who,letter:true,final:true,text:'받는 이 칸을 보았다. 처음 이 별에 와서, 낡은 수첩에서 읽었던 그 이름이다.\n“먼저 걷는 이에게.”'}
   );
 }else{
   const text=!notes.length?'빈 유리병이 여섯. 나무 선반에 글씨가 새겨져 있다. “여섯 바람이 모이면, 먼 곳의 답장도 집을 찾는다.”':
     left?'아직 빈 병이 '+left+'개 남았다. 선반 아래 작은 글씨가 보인다. “여섯 바람이 모이면, 먼 곳의 답장도 집을 찾는다.”':notes.some(x=>!x.freed)?
       '마개에 서리가 남은 병에서는 바람 소리가 나지 않는다. 그 사당의 여신은 아직도 같은 순간을 되풀이하고 있다.':
       '여섯 바람이 모였다. 마개에 달린 금빛 날개가 밤마다 별이 떠오르는 바람고개를 가리킨다.';
   notes.push({who:'물음 여섯',text});
 }
 return notes;
}
export function returnNote(s,read){
 return read===true&&canReceive(s)?'산호색 돛에서 종이배 한 척이 왔다. 저쪽 모래밭에 찍힌 발자국 스물일곱 개. 이번엔 내가 그 아이의 ‘먼저 걷는 이’다.':null;
}
