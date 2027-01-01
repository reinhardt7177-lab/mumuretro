import {destinationStatus,directBattle} from './atlas.js';
// Use the local leg, not a distant goal on another shore. These are
// landmarks and actions the traveller can see, never the puzzle solution.
const clues={
 ridgeUp:'금빛 깃발이 보이는 언덕을 올라가세요. 꼭대기에서 마을 쪽을 내려다볼 수 있어요.',
 village:'폭포 아래 붉은 물레가 있는 마을로 가세요. 물을 건너지 않으려면 동쪽 돌다리를 이용해요.',
 east1:'물가를 따라 동쪽의 긴 돌다리 입구로 가세요.',
 east2:'돌다리 끝까지 걸어가세요. 건너편에서 물레가 보여요.',
 east3:'다리에서 내려와 폭포 아래 붉은 물레 쪽으로 걸어가세요.',
 yeoul:'붉은 물레 아래에서 날개를 밀고 있는 아이가 여울이에요. 곁으로 가서 말을 걸어 보세요.',
 liftUp:'물레 왼쪽의 노란 승강기에 올라서서 ‘수로로 올라가기’를 누르세요.',
 liftDown:'올라온 노란 승강기로 돌아가 ‘선착장으로 내려가기’를 누르세요.',
 captain:'선착장의 우편배 옆에서 모래 선장에게 첫 출항을 부탁하세요.',
 outbound:'물돌마을 선착장의 모래 선장에게 말을 걸어 쌍봉 빙하로 건너가세요.',
 home:'쌍봉 나루로 돌아와 귀환선을 타세요. 물돌마을로 이어져요.',
 reply:'붉은 물레 맞은편 빵집의 소담에게 말을 걸어 답장을 건네세요.',
 bread:'쌍봉 나루 왼편에서 기록을 쓰는 흰솔에게 말을 걸어 밤빵을 건네세요.',
 mane:'눈꽃 우체통으로 이어지는 길을 따라가세요. 커다란 흰 갈기가 보여요.',
 mailbox:'빨간 우체통 아래에서 펄럭이는 종이를 살펴보세요.',
 roof:'흰솔네 집 뒤에서 눈이 위로 솟는 곳을 찾아보세요. 점프를 길게 눌러요.',
 spire:'가는 얼음 기둥 옆에서 눈발을 살펴보세요. 솟는 바람을 타면 더 높이 올라가요.',
 stamp:'모은 세 장을 들고 빨간 우체통을 다시 열어 보세요.',
 moth:'쌍봉의 빨간 우체통에서 나비가 새겨진 쪽지를 읽어 보세요.',
 mound:'눈보라가 잦아든 언덕으로 가서 눈 위로 드러난 돌을 만져 보세요.',
 knot:'흰 눈 윗부분을 살펴보세요. 붉은 끈 끝이 보이면 가까이 가서 주워요.',
 seat:'붉은 끈을 들고 눈언덕으로 가세요. 눈의 빛깔이 달라지는 곳을 살펴보세요.',
 bind:'서로 다른 세 곳에서 적은 물음을 가지고 바람고개의 루미라를 찾아가세요.',
 field:'별돛나루에서 보랏빛 문을 찾으세요. 가까이 가면 별들판으로 건너갈 수 있어요.',
 fieldReturn:'섬 남쪽 나루로 가서 별돛나루로 돌아가는 배를 타세요.',
 ridge:'고개 서쪽의 깃털 표지로 가세요. 별들판의 서리 봉우리와 이어져요.',
 tern:'별돛나루 서쪽의 대련장에서 돛새에게 말을 걸어 보세요.',
 letter:'나루에 댄 내 범선에 올라 유리병 옆의 작은 산호색 돛을 살펴보세요.'
};
// Only tag people and objects with a fixed position on the current shore.
export const questNames={
 yeoul:'여울',liftUp:'승강기',liftDown:'승강기',captain:'모래 선장',outbound:'모래 선장',
 reply:'소담',bread:'흰솔',mailbox:'우체통',stamp:'우체통',moth:'우체통',home:'귀환선'
};
export function nextAction({leg,main,goal},mill,cleared,purified){
 const {key,target}=leg;
 if(key==='ridgeUp'&&goal?.target?.usesGlider)return '바람고개의 금빛 깃발 아래에 서면 활공막을 챙겨요. 그다음 길은 저절로 이어져요.';
 if(key==='yeoul'&&goal?.target?.usesBracelet)return '붉은 물레 아래에서 여울에게 말을 걸어 물의 팔찌를 빌리세요.';
 if(key==='channel')return mill.fixed?'홈통이 단단히 붙었어요. 수로 위쪽에서 물을 가로막는 것이 있는지 살펴보세요.':
   mill.open?'물이 새는 자리를 찾았어요. 물살이 셀 때와 잦아들 때의 차이를 살펴보세요.':
   '수로를 따라 걸으며 기울어진 홈통과 얼어붙은 수문을 살펴보세요.';
 if(key==='gust')return leg.name.includes('범선')?'바람이 데려온 범선에 올라 갑판을 살펴보세요.':'금빛 가루가 솟는 곳에서 점프를 길게 눌러요. 떨어져도 같은 바람에서 다시 출발할 수 있어요.';
 if(key?.startsWith('page-'))return target.name+' 근처의 흰 깃을 살펴보세요. 다른 곳에서 물음을 적어도 괜찮아요.';
 if(key==='service')return '널판 끝에서 범선에 오르세요. 정비를 미뤄도 바람 돛으로 항해할 수 있어요.';
 if(target?.clue)return '금빛 길의 끝에서 주변을 살펴보세요. 곁길을 그만두려면 ‘선택 해제’를 눌러요.';
 if(target?.site)return target.site.place+'에서 관측경을 들여다보세요. 구도를 맞추고 풍경을 담아요.';
 if(clues[key])return clues[key];
 if(target?.place){
   const task=purified.has(key)?(directBattle(key)?'들어가면 여신과 다시 연습할 수 있어요.':'구슬과 답장은 그대로예요. 다시 둘러볼 수 있어요.'):
     cleared.includes(key)?destinationStatus(target,cleared,purified).how:
     '문 앞에서 입장한 뒤 사당 안의 물음을 살펴보세요.';
   return target.place+'에서 사당의 표지를 찾으세요. '+task;
 }
 return main.optional?'원하는 곳을 자유롭게 둘러보세요.':'나침반이 가리키는 곳에 가까이 가면 할 수 있는 행동이 나타나요.';
}
// A short log of known facts. Never infer a completed errand from position.
export function milestones(state,mill,answers,pages){
 if(state.sentOn)return ['소포 보냄','여신의 답장 '+answers+' / 6'];
 if(state.sender)return ['첫눈의 기억','새 수첩 '+pages+' / 3'];
 if(state.strata)return ['시간의 구슬','해안 구슬 '+state.shrines+' / 5'];
 if(state.crowned&&state.replied)return ['해안 구슬 '+state.shrines+' / 5','여신의 답장 '+answers+' / 6'];
 if(state.sent)return ['첫 출항',state.sheets?'흰솔의 답장 '+state.sheets+' / 3':'빙하행 배편 열림',state.replied&&'답장 전달'].filter(Boolean);
 return [state.arrived&&'마을 도착',mill.met&&'여울과 대화',mill.fixed&&'홈통 수리',mill.fixed&&mill.open&&'물레 가동'].filter(Boolean);
}
