export const names={baker:'소담',fisher:'잔물',porter:'토리',keeper:'흰솔',mailbox:'쌍봉 우체통',yeoul:'여울',captain:'모래 선장',return:'물돌마을행',reply:'젖은 편지',sheet:'흰솔의 답장',mane:'서리갈기',memo:'흰솔의 쪽지',erased:'앞사람의 상자',blank:'새 수첩'};
export const jobs={baker:'새벽 빵집',fisher:'호수 낚시꾼',porter:'우편 견습생',keeper:'빙하 관측원',mailbox:'쌍봉 빙하',yeoul:'수습 수리공',captain:'우편배 선착장',return:'빙하 하부 나루',reply:'보낸 이 · 먼저 걷는 이',sheet:'받는 이 · 소담',mane:'쌍봉의 바람막이',memo:'우체통 뚜껑',erased:'지운 답',blank:'받는 이 · 다음 여행자'};

export function letters(data,mill,won){
 const state={bread:mill.sent&&data.bread===2?2:[1,2].includes(data.bread)?1:0,
   stamped:mill.sent&&won&&data.stamped===true,replied:mill.sent&&won&&data.stamped===true&&data.replied===true};
 return state;
}
// 루미라에게 가기 전에 우체통에서 읽고, 싸우는 동안에는 수첩에서 다시 읽는다.
export const memo='루미라를 깨우러 간다면 바람부터 봐. 눈을 얼리면 벽이 되잖아. 바람은 벽 뒤로는 못 오고, 넓은 벽 앞에서는 위로 솟아. 그리고 그 아이 머리 위에는 서리가 맺힌 금빛 보석이 있대. — 흰솔';
export function journal(s,ice,won,sheets=0){
 if(ice){
   if(s.replied)return '흰솔의 답장은 소담에게 닿았다. 쌍봉 우체통은 이제 비어 있는 날이 드물다.';
   if(s.stamped)return '쌍봉 우체통에서 눈꽃 도장을 받았다. 나루에서 배를 타고 물돌마을의 소담에게 흰솔의 안부를 전하자.';
   if(s.bread===1)return '나루에서 왼쪽, 흰솔에게 소담의 밤빵을 전해 주자.';
   if(won)return '서리갈기가 비키자 바람이 쏟아져 흰솔의 답장이 흩어졌다. 모두 세 장, 지금까지 '+sheets+'장을 찾았다. 흰솔이라면 바람을 잘 알 것이다.';
   return '서리갈기의 갈기는 얼음처럼 단단하다. 발밑에는 눈이 가득하고, 팔목에는 팔찌가 있다.';
 }
 if(s.replied)return '소담이 쌍봉에서 온 답장을 오븐 옆에 걸어 두었다. 우편배는 오늘도 두 나루를 오간다.';
 if(s.stamped)return '쌍봉의 눈꽃 도장과 흰솔의 안부를 가지고 물레 맞은편 빵집으로 가자.';
 return (s.bread===1?'흰솔에게 줄 밤빵을 맡았다. ':'')+'선장에게 배를 부탁하자. 쌍봉 빙하에 도착하면 배에서 내려 북쪽의 눈꽃 우체통을 찾자.';
}

// Choices change only when the player selects one, never on proximity.
export function conversation(id,s,m,won,sheets=0,crowned=false){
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
       ...(m.met?[['호수의 저 우체통은?','lakeTip']]:[]),['들길에서 만난 방울이는?','tip'],end);
   case 'porter':
     return page(s.stamped?'눈꽃 도장이네! 소담이 오븐 앞에서 답장을 기다리더라.':m.sent?'나는 다음 배의 짐을 나르는 중이야. 빈자리가 있어. 모래 선장에게 물어봐!':'이 상자를 벌써 세 번이나 다시 묶었어. 첫 배가 뜰 때 줄이 풀리면 곤란하잖아.',
       ['우체통은 어디에 있어?','boxTip'],end);
   case 'yeoul':
     return page(m.sent?'물레가 돌 때마다 날개에서 무지개가 보여. 팔찌는 네가 계속 써 줘.':['밤새 기온이 떨어졌어. 저 위 수문에서 물의 팔찌를 써 봐.','작은 홈통 사이로 물이 새! 잠깐만 흐름을 멈출 수 있다면…','저 소리 들려? 이제 선장님께 출항해도 된다고 알려 드리자.'][m.fixed&&m.open?2:m.open?1:0],
       ['팔찌는 수문에서만 쓰는 거야?','frostTip'],['팔찌로 반격하는 법','tip'],end);
   case 'keeper':
     if(crowned)return page('오늘 관측 일지에 처음으로 ‘꽃’이라고 적었어. 그 아이, 겨울을 놓아도 된다는 말을 기다렸나 봐.');
     if(s.bread===1)return page('그 냄새… 소담이 매일 새벽 굽던 밤빵이잖아! 내 몫도 잊지 않았구나.',['따뜻한 밤빵 건네기','deliver'],end);
     if(won&&!s.stamped)return page('서리갈기가 비켜서니까 바람이 그대로 내려와! 저 아이, 여태 등으로 막고 있었나 봐. 우체통에 넣어 둔 내 답장도 세 장 다 흩어졌어.',
       ['바람 속은 어떻게 걸어?','leeTip'],['종이가 왜 지붕까지 올라갔어?','liftTip'],end);
     return page(won?'들어 봐, 조용하지? 서리갈기는 싸우려던 게 아니야. 봉우리 사이에 잠든 누군가를 지키면서 우리한테 올 바람까지 막아 준 거지.':'저 하얀 갈기 보이니? 서리갈기가 길을 가로막았어. 갈기가 꽁꽁 얼어서 웬만한 칼은 안 들 거야.',
       won?['반격을 배우기','tip']:['저 아이도 약한 데가 있어?','maneTip'],end);
   case 'captain':
     if(!m.sent)return page('편지 한 통이라도 젖으면 안 되니까. 여울이 물길을 고쳐 줄 때까지 여기서 기다리자. 그동안 별들판에 다녀와도 좋아. 별돛나루에서 바다 건너로 보이는 섬 말이야. 네가 타고 온 배 갑판에 서면 돛에 별가루가 차.');
     return page('다음 배에 한 자리 비었어. 쌍봉의 두 폭포가 보이면 곧 나루야. 별들판은 네가 타고 온 배로 날아가고.',
       ['쌍봉 빙하로 승선','board'],['첫 출항 다시 보기','replay'],end);
   case 'mane':return page('차가울 줄 알았던 갈기가 따뜻하다. 그 앞에 서자 바람 소리가 뚝 그친다.');
   case 'return':return page('왔던 물길을 따라 물돌마을로 돌아갈 수 있다.',['물돌마을로 승선','board'],end);
   case 'mailbox':
     if(!won)return page('서리갈기가 일으킨 눈바람에 뚜껑이 얼어붙었다.');
     if(s.bread===1)return page('보자기가 아직 따뜻하다. 답장을 꺼내기 전에 나루 옆 흰솔에게 밤빵을 전해 주자.');
     if(!s.stamped&&sheets<3)return page('봉투에 “모두 세 장”이라고 적혀 있다. 아직 '+(3-sheets)+'장이 모자란다. 흰 종이는 눈밭에서도 눈에 띌 것이다.');
     return s.stamped?page(crowned?'눈꽃 도장이 햇빛에 반짝인다. 백야의 나비와 겨루던 날을 다시 떠올려 볼까?':'눈꽃 도장에서 날갯짓 소리가 들린다. 두 봉우리 사이에 백야의 나비, 루미라가 잠들어 있다. 우체통 뚜껑에는 흰솔의 쪽지가 붙어 있다.',
       [crowned?'그날을 떠올리기':'루미라 깨우러 가기','summon'],['흰솔의 쪽지 읽기','memo'],end):
       page('흩어졌던 답장 세 장이 다시 봉투에 들어갔다. 이제 도장만 찍으면 된다.',['눈꽃 도장 찍기','stamp'],end);
 }
}
