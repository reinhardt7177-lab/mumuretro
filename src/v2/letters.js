export const names={baker:'소담',fisher:'잔물',porter:'토리',keeper:'흰솔',mailbox:'쌍봉 우체통',yeoul:'여울',captain:'모래 선장',return:'물돌마을행'};
export const jobs={baker:'새벽 빵집',fisher:'호수 낚시꾼',porter:'우편 견습생',keeper:'빙하 관측원',mailbox:'쌍봉 빙하',yeoul:'수습 수리공',captain:'우편배 선착장',return:'빙하 하부 나루'};

export function letters(data,mill,won){
 const state={bread:mill.sent&&data.bread===2?2:[1,2].includes(data.bread)?1:0,
   stamped:mill.sent&&won&&data.stamped===true,replied:mill.sent&&won&&data.stamped===true&&data.replied===true};
 return state;
}
export function journal(s,ice,won){
 if(ice){
   if(s.stamped)return '쌍봉 우체통에서 눈꽃 도장을 받았다. 나루에서 배를 타고 물돌마을의 소담에게 흰솔의 안부를 전하자.';
   if(s.bread===1)return '나루에서 왼쪽, 흰솔에게 소담의 밤빵을 전해 주자.';
   if(won)return '서리갈기가 길을 비켰다. 두 봉우리 아래 붉은 우체통까지 가 보자.';
   return '공터에서는 붉은 원이 차기 전에 피하고, 서리갈기가 쉬면 연달아 공격하자.';
 }
 if(s.replied)return '소담이 쌍봉에서 온 답장을 오븐 옆에 걸어 두었다. 우편배는 오늘도 두 나루를 오간다.';
 if(s.stamped)return '쌍봉의 눈꽃 도장과 흰솔의 안부를 가지고 물레 맞은편 빵집으로 가자.';
 return (s.bread===1?'흰솔에게 줄 밤빵을 맡았다. ':'')+'선장에게 배를 부탁하자. 쌍봉 빙하에 도착하면 배에서 내려 북쪽의 눈꽃 우체통을 찾자.';
}

// Choices change only when the player selects one, never on proximity.
export function conversation(id,s,m,won){
 const end=['이야기 마치기','close'];
 const page=(text,...choices)=>({text,choices:choices.length?choices:[end]});
 switch(id){
   case 'baker':
     if(s.replied)return page('흰솔이 보낸 눈꽃 도장 좀 봐. 내일은 이 모양으로 빵을 구워야겠어!',['밤빵 먹기','heal'],end);
     if(s.stamped)return page('어머, 네 가방에서 눈 냄새가 나! 흰솔이 내 얘기도 했니?',['흰솔의 안부 전하기','reply'],end);
     if(s.bread===2)return page('밤빵이 무사히 닿았구나! 다음엔 흰솔에게 눈꽃 도장을 부탁해 줘.',['밤빵 먹기','heal'],end);
     if(s.bread===1)return page('보자기는 풀지 마. 빙하에 닿을 때까지 따뜻할 거야. 흰솔은 나루에서 왼쪽에 있어.',['밤빵 먹기','heal'],end);
     return page(m.sent?'배가 다닌다기에 밤빵을 구웠어. 빙하에서 혼자 날씨를 적는 흰솔에게 가져다줄래?':'밤새 빵은 다 구웠는데 배가 안 떠. 물길이 열리면 흰솔에게 이 빵을 전해 줄래?',
       ['밤빵 맡기','bread'],['여기서 하나 먹기','heal'],end);
   case 'fisher':
     return page(m.open&&m.fixed?'찌가 물레 쪽으로 기울지? 아침엔 꿈쩍도 안 했어. 송사리들도 이제 집을 찾아가겠네.':'폭포는 저렇게 시끄러운데 내 찌는 꼼짝도 안 해. 물레 위의 작은 갈래가 수상해.',
       ['들길에서 만난 방울이는?','tip'],end);
   case 'porter':
     return page(s.stamped?'눈꽃 도장이네! 소담이 오븐 앞에서 답장을 기다리더라.':m.sent?'나는 다음 배의 짐을 나르는 중이야. 빈자리가 있어. 모래 선장에게 물어봐!':'이 상자를 벌써 세 번이나 다시 묶었어. 첫 배가 뜰 때 줄이 풀리면 곤란하잖아.',
       ['우체통은 어디에 있어?','boxTip'],end);
   case 'yeoul':
     return page(m.sent?'물레가 돌 때마다 날개에서 무지개가 보여. 팔찌는 네가 계속 써 줘.':['밤새 기온이 떨어졌어. 저 위 수문에서 물의 팔찌를 써 봐.','작은 홈통 사이로 물이 새! 잠깐만 흐름을 멈출 수 있다면…','저 소리 들려? 이제 선장님께 출항해도 된다고 알려 드리자.'][m.fixed&&m.open?2:m.open?1:0],
       ['팔찌로 반격하는 법','tip'],end);
   case 'keeper':
     if(s.bread===1)return page('그 냄새… 소담이 매일 새벽 굽던 밤빵이잖아! 내 몫도 잊지 않았구나.',['따뜻한 밤빵 건네기','deliver'],end);
     return page(won?'눈바람이 잦아들었어. 저기 빨간 우체통에 눈꽃 도장을 남겨 뒀어.':'저 하얀 갈기 보이니? 서리갈기가 길을 가로막았어. 큰 원이 뜨면 바깥으로 뛰어!',
       ['반격을 배우기','tip'],end);
   case 'captain':
     if(!m.sent)return page('편지 한 통이라도 젖으면 안 되니까. 여울이 물길을 고쳐 줄 때까지 여기서 기다리자.');
     return page('다음 배에 한 자리 비었어. 쌍봉의 두 폭포가 보이면 곧 나루야.',
       ['쌍봉 빙하로 승선','board'],['첫 출항 다시 보기','replay'],end);
   case 'return':return page('왔던 물길을 따라 물돌마을로 돌아갈 수 있다.',['물돌마을로 승선','board'],end);
   case 'mailbox':
     if(!won)return page('서리갈기가 일으킨 눈바람에 뚜껑이 얼어붙었다.');
     if(s.bread===1)return page('보자기가 아직 따뜻하다. 답장을 꺼내기 전에 나루 옆 흰솔에게 밤빵을 전해 주자.');
     return s.stamped?page('눈꽃 도장에서 날갯짓 소리가 들린다. 두 봉우리 사이에서 잠든 백야의 나비를 깨울까?', ['루미라에게 도전','summon'],end):
       page('흰솔의 편지가 한 통 있다. “소담에게, 여기 첫눈은 네가 뿌린 설탕처럼 포근해.”',['눈꽃 도장 찍기','stamp'],end);
 }
}
