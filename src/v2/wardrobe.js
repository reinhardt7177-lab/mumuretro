// 옷장 — 나루 옷걸이의 규칙. 옷 한 벌이 모습·칼빛·필살기를 함께 바꾼다.
// 고르는 것은 자리로 한다: 옷걸이 앞에 서서 입는다. 아직 못 얻은 옷은 빈 걸이로만 보인다.
// 그리는 일은 costume.js, 필살기의 박자와 세기는 duel.js의 SWING[combo]에 있다.
export const OUTFITS=[
 {id:'navy',name:'항해사의 옷',art:'회오리 베기',label:'회오리',combo:4,open:()=>true,
  got:'처음부터 입고 온 옷. 온몸을 돌려 벤다.'},
 {id:'frost',name:'서리 망토',art:'서리 가르기',label:'서리검',combo:5,open:s=>s.stamped,
  got:'서리갈기의 빠진 갈기털로 짰다. 맞은 상대를 오래 얼려 세운다.'},
 {id:'swallow',name:'제비 옷',art:'제비 베기',label:'제비검',combo:6,open:s=>s.song,
  got:'바람종이 돌려준 깃털을 달았다. 멀리서 한달음에 파고든다.'},
 {id:'moth',name:'별밤 옷',art:'별내림',label:'별내림',combo:7,open:s=>s.crowned,
  got:'루미라가 남긴 날개빛을 입었다. 떨어져 있어도 별이 내려꽂힌다.'}
];
// 별돛나루에서 고개로 오르는 풀밭. 옷걸이 넷이 바다를 보고 나란히 선다.
export const RACK=OUTFITS.map((o,i)=>({x:5+i*1.7,z:83.4}));
const REACH=1.25;
export function wardrobe(saved,state){
 const has=o=>!!o.open(state()),find=id=>OUTFITS.find(o=>o.id===id);
 let worn=find(saved)&&has(find(saved))?saved:'navy';
 return {
   get worn(){return find(worn)},
   get owned(){return OUTFITS.filter(has)},
   // 지금 앞에 선 옷걸이. 빈 걸이와 이미 입은 옷에는 누를 것이 없다.
   near(p){
     const i=RACK.findIndex(r=>Math.hypot(p.x-r.x,p.z-r.z-.75)<REACH*.82);
     const o=OUTFITS[i];
     return o&&o.id!==worn&&has(o)?o:null;
   },
   wear(o){if(!has(o))return false;worn=o.id;return true},
   save:()=>worn
 };
}
