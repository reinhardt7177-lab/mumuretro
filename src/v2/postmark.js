import {driftWord} from './lakeNotes.js';

// 기억할 때와 전할 때를 분리한다. 선택 편지를 건넨 방법은 첫 배달로 고정한다.
// 옛 저장에 기록이 없으면 보지 않은 대사를 꾸며내지 않고 다시 읽을 수 있게 둔다.
export function restoreEcho(saved,crowned,count){
 return crowned&&count===3&&(saved==='wake'||saved==='wind')?saved:'';
}
export function deliver(previous,crowned,count,how){
 return restoreEcho(previous,crowned,count)||restoreEcho(how,crowned,count);
}
export const remembered=(first,data)=>first===true||data.signal===true;
export function postscript(echo,crowned,count){
 const route=restoreEcho(echo,crowned,count);
 return {pending:crowned&&count===3&&!route,
   line:route==='wind'?'바람에 실어 세 통을 다 읽어 주었다. 마지막 장에 노란 꽃가루가 내려앉았다.':
     route==='wake'?'눈을 뜬 루미라에게 젖은 편지를 읽어 주었다. “그래, 봄에게 잠깐 맡길게.”':''};
}
export const replyToWind='맨 끝 줄을 읽자 내 목소리가 두 봉우리에 부딪혀 돌아왔다. 그런데 마지막 한마디는 내 목소리가 아니었다.';
export const windWords='“이 편지가 닿으면 좋겠는데.”\n여기까지 왔어. 세 통 다. 이제 내가 답을 쓸 차례네. 첫 줄은 이거야. 네 수첩에 봄을 조금 묻혀 보냈어.';
export function answerFrom(s,windy){
 if(s.replied)return '두 개! 그 말까지 읽어 줬구나. 하나는 지금 먹고 하나는 소담이랑 나눠 먹어야지. 오늘 배 몇 시에 떠나?';
 if(s.stamped)return '내 답장도 챙기고 밤빵까지 가져왔구나. 종이에 부스러기가 떨어지면 소담이 금방 알아챌 텐데.';
 return '아직 따뜻해! 소담한테 답장을 쓰다 보니 세 장이나 됐어. '+(windy?'그런데 우체통 뚜껑이 열리면서 다 날아갔지 뭐야.':'저기 빨간 우체통에 넣어 뒀어.');
}

// 같은 말이 두 배에서 들린다. 되돌아가는 것은 수첩을 비춘 빛뿐이다.
export const foundLine='저 빛 아래… 소포가 떠 있어.';
export function sendCaption(t,far){
 if(t<3.6)return '딸깍. 바늘이 내일로 한 칸. 흰 실에서 빛이 풀려났다.';
 if(t<8.4)return '빛만 별고리를 거슬러 간다. 내 배가 멎던 그날로.';
 if(t<11.15)return '시간의 여신　그날 널 구한 건…';
 if(t<14)return '시간의 여신　오늘의 너였어.';
 if(!far&&t<28.5)return null;
 if(t<18.9)return '별바다 저편, 엔진이 꺼진 범선이 또 한 척 있다.';
 if(t<23.5)return foundLine;
 if(t<28.5)return null;
 return t<32.5?'시간의 여신　이제 넌, 누군가의 내일이야.':'';
}

// 수첩은 순서가 바뀌거나 옛 여행을 이어도 겪은 일만 보여 준다.
export function threadLog(s){
 const list=[];
 if(s.signal)list.push('난간을 비춘 빛 아래 붉은 매듭이 보였다. 별고리 시계는 오늘에 멎었는데 신호에는 내일 날짜가 찍혀 있었다. 수첩 안쪽에 작은 글씨가 있다. ‘먼저 걷는 이.’');
 if(s.letters===3){
   const reply=postscript(s.echo,s.crowned,s.letters);
   list.push(reply.line||(reply.pending?'늦게 찾은 세 통. 쌍봉 우체통이나 흰솔 곁에서 바람에 실어 읽어 줄 수 있다.':'세 통의 받는 이는 루미라. 종이를 말려 수첩에 끼웠다.'));
 }
 if(s.pool)list.push(driftWord(s.pool));
 if(s.shrines||s.strata)list.push('여신들은 사람들과 함께 실험하려고 사당마다 다른 몸을 입는다. 우리는 그 모습을 지킴이라 부른다. 구슬을 들어 올리자 몸속에서 같은 순간을 되풀이하는 여신이 보였다.');
 if(s.strata&&!s.sender)list.push((s.signal?'시간의 고리도 처음 그 빛처럼':'시간의 고리가')+' 거꾸로 돌았다. 눈은 어떤 순서로 내렸을까?');
 if(s.sender){
   list.push('시간의 여신이 앞사람의 수첩에 붉은 매듭을 지었다.'+(s.sentOn?'':' 그날 난간을 비춘 빛은 어디서 왔을까?'));
   list.push('수첩 안쪽에 작게 새긴 글씨를 찾았다. “별고리 시계는 해가 몇 번을 져도 답장을 띄울 때 딱 한 칸 간다.”');
 }
 if(s.sentOn)list.push('바늘이 내일을 가리켰다. 흰 실로 묶은 내 물음 셋은 다음 아이에게, 실 끝의 빛 한 줄기는 첫날의 나에게 닿았다.');
 return list;
}
