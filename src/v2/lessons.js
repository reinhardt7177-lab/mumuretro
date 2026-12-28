import {OUTFITS} from './wardrobe.js';
import {SWING} from './duel.js';

// The clothes here are on loan. Only the rehearsal entry uses these values.
// Three accurate rounds followed by the selected technique end the lesson.
const flower={x:-3.38,z:68,name:'들꽃 방울이'};
const amber={x:-3.1,z:57.1,name:'금빛 방울이'};
export const coastRounds=[
 {kind:'wing',name:'꽃길 깃털이',hp:8,label:'활로 떨어뜨리기',key:'L',tip:'별화살로 떨어뜨리면 땅에서 검과 별총이 닿아요.'},
 {kind:'water',name:'물가 물렁이',hp:12,label:'가까이에서 얼리기',key:'Q',tip:'연습용 팔찌로 먼저 얼려야 해요. 결정이 줄어들면 곧 녹아요.'},
 {kind:'shell',name:'돌등이',hp:9,label:'정면 돌파 후 등 베기',key:'W + K',tip:'돌등이가 고개를 숙일 때 앞으로 회피해 등 뒤로 넘어가세요. 꽃꼬리를 노리면 돼요.'}
].map(({kind,name,hp,label,key,tip},i)=>({id:'coast',title:'해안 연속전',foe:{...amber,name},kind,hp,label,key,tip,stage:i+1}));
export const lessons=[
 {id:'sword',title:'검술 연습',foe:flower,hp:4,close:true},
 {id:'arsenal',title:'무기 연습',foe:amber,hp:12},
 ...OUTFITS.map(coat=>({id:coat.id,title:coat.art,foe:amber,coat,hp:5+SWING[coat.combo].blow})),
 coastRounds[0],
 {id:'quick',title:'빠른 장전',foe:amber,hp:7},
 {id:'wind',title:'바람 반격',foe:{...flower,name:'바람 방울이'},hp:10,close:true},
 {id:'tern',title:'돛새 대련',foe:flower,hp:4},
 {id:'relay',title:'역풍의 편지',foe:flower,hp:4}
];
export const lessonFor=id=>lessons.find(row=>row.id===id)??lessons[0];
export function setPartner(e,lesson){
 const {foe:{name,x,z},hp}=lesson;
 Object.assign(e,{name,x,z,max:hp,hp,homeX:x,homeZ:z,dead:false,kind:lesson.kind});
}
export function guide(lesson,touch){
 if(lesson.id==='relay')return touch?'편지를 별총·마법·검으로 한 번씩 반송':'G 요격 · I 길게 받아내기 · J 되치기';
 if(lesson.id==='tern')return touch?'별총 세 발 → 마법 길게 → 검':'G 세 발 → I 길게 → J 받아치기';
 if(lesson.id==='quick')return touch?'별총 꾹 → 속사 때 다시 꾹':'G 꾹 → 속사 때 다시 G 꾹';
 if(lesson.id==='wind')return touch?'회피 후 검·총·꽃 한 번씩':'K 회피 후 J 검 · G 총 · I 꽃 한 번씩';
 if(lesson.stage)return (touch?'':lesson.key+' · ')+lesson.label;
 if(lesson.coat)return (touch?'별총 세 발 → ':'G 별총 세 발 → U ')+lesson.coat.label;
 if(lesson.id==='arsenal')return touch?'별총 세 발 → 마법 길게 또는 검':'G 별총 세 발 → I 마법 길게 또는 J 검';
 return touch?'맞기 직전 회피 → 되베기':'맞기 직전 K 회피 → J 되베기';
}
export function chooseLesson(initial,change){
 let index=lessons.indexOf(initial);
 const prev=document.getElementById('earlier'),next=document.getElementById('later');
 function at(delta){return (index+delta+lessons.length)%lessons.length}
 function label(){
   prev.title='이전 연습 · '+lessons[at(-1)].title;
   next.title='다음 연습 · '+lessons[at(1)].title;
   prev.setAttribute('aria-label',prev.title);next.setAttribute('aria-label',next.title);
 }
 function step(delta){
   const i=at(delta),row=lessons[i];
   if(!change(row))return;
   index=i;label();
   const url=new URL(location.href);
   url.searchParams.set('spar',row.id);
   history.replaceState(history.state,'',url);
 }
 label();prev.hidden=next.hidden=false;
 prev.addEventListener('click',()=>step(-1));
 next.addEventListener('click',()=>step(1));
 window.addEventListener('keydown',e=>{
   if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return;
   if(e.code==='BracketLeft'||e.code==='BracketRight')step(e.code==='BracketRight'?1:-1);
 });
}
