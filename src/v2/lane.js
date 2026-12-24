// 우주 범선의 규칙. 그림 없이 돌려 볼 수 있게 떼어 둔다.
export const CRANKS=3;
// 하늘에 그리는 별이 곧 정답이다. 별을 고치면 맞춰야 할 수도 따라 바뀐다. [가로, 세로, 크기]
export const sail=[[-9,-6],[9,-6],[1,12,1.2]];
export const ladle=[[-15,5],[-6,3],[2,-1],[4,-10],[15,-9,1.2]];
export const LANE=[sail.length,ladle.length,sail.length+ladle.length];
const START=[1,2,4];
export const deck=()=>({crank:0,book:false,read:false,rings:[...START],spun:[...START]});
export function turn(s,i){s.spun[i]++;s.rings[i]=s.spun[i]%10}
export const opened=s=>s.book&&LANE.every((n,i)=>s.rings[i]===n);

// 낡은 수첩에 적힌 것. 셋째 줄은 번졌고, 남은 글자로 더하기인지 알아내야 한다.
// 숫자 고리는 한 자리라 곱한 15는 들어가지 않고, 뺀 2는 가장 크지 않다.
export const clue={
 title:'이 별로 오는 길',
 lines:['첫째 고리 — 푸른 돛자리의 별 수','둘째 고리 — 붉은 국자자리의 별 수','셋째 고리 — 앞의 두 수를 ▒▒ 수. 셋 가운데 가장 크다.'],
 mine:'셋째 줄은 잉크가 번졌다. 별자리는 배 둘레 하늘에 있을까.'
};
