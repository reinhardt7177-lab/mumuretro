// The coast is an oblique illustration. Its far bank is foreshortened.
// Interpolate between recognizable landmarks rather than using a world AABB.
import {destinations as routes,canVisit} from '../core/Journey.js';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const profile=[[-18,6],[3,19],[10,23],[40,41],[51,45],[64,58],[80,71],[90,81],[100,92],[110,98]];
export function plot(x,z,ice=false){
 if(ice)return [clamp(13+x*.41,4,22),clamp(14+z*.25,6,20)];
 const j=profile.findIndex(([depth])=>depth>=z);
 const [a,b]=profile[j<=0?0:j-1],[c,d]=profile[j<=0?1:j];
 const y=j<0?98:b+(d-b)*clamp((z-a)/(c-a),0,1);
 return [clamp(48+x*1.43,4,96),y];
}
// Offset the stamp from the walking line so your arrow remains visible.
const stamps={field:[65,87],ridge:[32,45],balance:[32,70],shadow:[58,46],fire:[68,60],
 sift:[85,47],water:[71,20],strata:[12,12],tern:[12,86]};
const paths={
 field:'M3 19V9l9-6 9 6v10h-7v-6h-4v6z',ridge:'M4 20 16 8M7 17C4 11 10 5 21 3c-1 10-6 15-14 14Z',
 balance:'M12 4v16m-5 0h10M3 7h18M6 7l-4 8h8L6 7Zm12 0-4 8h8l-4-8Z',
 shadow:'M18 18A9 9 0 0 1 9 3a10 10 0 1 0 9 15Z',sift:'M3 7h18l-4 10H7ZM8 7l2 10m6-10-2 10M5 12h14',
 water:'M12 2c-2 5-7 9-7 13a7 7 0 0 0 14 0c0-4-5-8-7-13ZM9 15q0 3 3 3',
 fire:'M12 2q7 7 7 13a7 7 0 0 1-14 0q0-4 3-7l1 4q4-5 3-10Z',
 strata:'M5 3h14M5 21h14M7 3v4l10 10v4M17 3v4L7 17v4',
 done:'M4 12l5 5L20 6',lock:'M5 10h14v11H5Zm3 0V7a4 4 0 1 1 8 0v3M12 14v3',
 arrow:'M12 2 3 21l9-4 9 4Z',
 tern:'M3 3l4 1 10 11-2 2L4 7Zm10 16 6-6m-2 4 4 4M3 21l4-4m-2-4 6 6m3-12 3-3 4-1-1 4-3 3M7 15l2-2'
};
export const icon=id=>'<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>';
const by=id=>document.getElementById(id);
function at(element,[u,v]){element.style.setProperty('--map-x',u+'%');element.style.setProperty('--map-y',v+'%');return element}
export function emblem(released){
   const svg=released?`<path d="M11 19 13 19 14 15 Q22 15 23 5Q19 7 14 7L12 4 10 7Q5 7 1 5Q2 15 10 15Z" fill="#ffd36d"/>
     <path d="M3 9 8 11M21 9 16 11" stroke-width="1.3"/><path d="M12 6 15.5 11 12 17 8.5 11Z" fill="#fff2a7"/>`:
     `<path d="M12 2 17 7 12 11 7 7Z" fill="#ffde81"/><circle cx="12" cy="13" r="8" fill="#57dce9"/>
      <path d="M5 13 Q11 21 18 11 Q19 19 12 20 Q6 19 5 13" stroke="none" fill="#108898"/>
      <ellipse cx="10" cy="10" rx="2.5" ry="2" fill="white" stroke="none"/>`;
   return '<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#183340" stroke-width="1.6" stroke-linejoin="round">'+svg+'</svg>';
 }
export function directBattle(id){return id==='balance'||id==='fire'}
export function destinationStatus(g,cleared,purified,seal=false){
 const {id,place}=g;
 if(id==='tern'&&seal)return {symbol:'done',phase:'seal',label:'날개 소인 획득'};
 if(cleared.includes(id)){
   if(purified.has(id))return {symbol:id,phase:'purified',label:'여신 정화 완료'};
   const how=directBattle(id)?'들어가면 정화전이 시작돼요.':'사당 안 수첩에서 ‘여신 정화하기’를 눌러요.';
   return {symbol:id,phase:'orb',label:'구슬 획득 · 정화 남음',how};
 }
 if(!canVisit(id,cleared))return {symbol:'lock',phase:'locked',label:'사당 다섯 곳 필요'};
 return {symbol:id,phase:'unseen',label:place};
}
// The season belongs to the journey. The hill only opens on arrival
// at the glacier, so a closed hill does not always mean winter.
export function finalNote(crowned,hill,last,mailWaiting){
 if(last.sent)return mailWaiting?'갑판의 유리병 앞에 작은 종이배가 와 있어요.':'소포는 별바다로 떠났어요.';
 if(last.powering)return '갑판에서 기관에 남은 불을 켜고 손잡이를 당겨요.';
 if(last.flying)return '솟아오르는 바람을 타고 범선까지 날아가요.';
 if(last.waiting)return '세 질문이 모였어요. 바람고개에서 루미라와 소포를 묶어요.';
 if(hill.done)return '서로 다른 세 곳에서 새 수첩에 물음을 하나씩 적어요.';
 if(hill.string)return '붉은 끈을 주웠어요. 첫눈이 내린 자리를 찾아봐요.';
 if(hill.opened)return '쌍봉 빙하에 솟은 눈언덕을 살펴봐요.';
 if(crowned)return '쌍봉 빙하로 다시 가 봐요. 두 폭포 사이에서 눈이 거꾸로 올라가요.';
 return '쌍봉 빙하 우체통에 새겨진 나비를 깨워 봐요.';
}
export function placeNames({p,yaw,ice,wild,book,purified,select,destinations,here,inside,fieldGoal,waypoint,paused,trail,leg,following}){
 const ink=by('ink'),label=by('here'),paper=by('mapPaper');
 const step=leg?.key&&leg.key!=='free';
 const status=step?(following?'금빛 길 · ':'다음 · ')+leg.name:waypoint?'안내 중 · '+waypoint.name:'목적지를 눌러 길을 표시하세요';
 const readout=wild?'별들판 · '+fieldGoal.name:(inside?'입구 · ':'')+here+'　/　'+status;
 label.textContent=readout;ink.replaceChildren();
 paper.classList.toggle('wild-map',wild);
 if(wild){
   // Local coordinates of the meadow are independent of the bay.
   const point=(x,z)=>[clamp(50+x*.61,3,97),clamp(50+z*.49,3,97)];
   const target=at(document.createElement('span'),point(fieldGoal.x,fieldGoal.z));
   target.className='wild-goal';target.textContent='✦';ink.append(target);
   pin(ink,point(p.x,p.z),yaw);
   return;
 }
 const map=by('coastMap');
 if(!map.hasAttribute('src'))map.src='assets/v2/coast-atlas.webp';
 if(trail?.length>1){
   const points=[plot(p.x,p.z,ice)];
   for(let i=0;i<trail.length;i+=3)points.push(plot(trail[i].x,trail[i].z,ice));
   const ending=trail.at(-1);
   // Plot only the current shore. Stop at the last walkable point, never
   // draw a straight line from a ferry terminal through open water.
   points.push(plot(ending.x,ending.z,ice));
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
   svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 100 125');
   for(const [color,width] of [['#113438',1.95],['#fbd55b',1.2],['#fffbd9',.6]]){
     const line=document.createElementNS(ns,'polyline');
     line.setAttribute('points',points.map(([x,y])=>x.toFixed(2)+','+(1.25*y).toFixed(2)).join(' '));
     line.setAttribute('stroke',color);line.setAttribute('stroke-width',width);
     if(width<1)line.setAttribute('stroke-dasharray','1.3 1.4');
     svg.append(line);
   }
   // Several roads run exactly along the painted yellow causeway.
   // A directional sign stays legible there without covering its full length.
   if(!ice&&points.length>9){
     const length=[0];
     points.forEach(([x,y],i)=>{if(i){const [a,b]=points[i-1];length.push(length[i-1]+Math.hypot(x-a,1.25*(y-b)))}});
     const total=length.at(-1);
     for(let d=10;d<total-7;d+=18){
       const j=length.findIndex(v=>v>=d),[x,y]=points[j],[a,b]=points[j-1];
       const mark=document.createElementNS(ns,'path');
       mark.setAttribute('d','M -1.68 -1.95 L 2.28 0 -1.68 1.95 -1 0 Z');
       mark.setAttribute('fill','#fff8bb');mark.setAttribute('stroke','#103538');mark.setAttribute('stroke-width','.71');
       mark.setAttribute('transform','translate('+x+' '+(1.25*y)+') rotate('+(Math.atan2(1.25*(y-b),x-a)*180/Math.PI)+')');
       svg.append(mark);
     }
   }
   ink.append(svg);
 }
 if(step&&leg.ice===ice&&leg.zone!=='field'&&!leg.target?.site&&!stamps[leg.key]&&
    Math.hypot(leg.x-p.x,leg.z-p.z)>2.5){
   const mark=at(document.createElement('span'),plot(leg.x,leg.z,ice));
   mark.className='way-pin';mark.setAttribute('role','img');mark.setAttribute('aria-label',leg.name);
   ink.append(mark);
 }
 if(waypoint?.site&&!ice){
   const star=at(document.createElement('span'),plot(waypoint.x,waypoint.z));
   star.className='lens-goal';star.textContent='✦';star.setAttribute('aria-label',waypoint.name);
   ink.append(star);
 }
 const cleared=book.cleared;
 for(const [i,g] of routes.entries()){
   const button=at(document.createElement('button'),stamps[g.id]);
   const active=waypoint===g,{phase,label:state,symbol}=destinationStatus(g,cleared,purified,book.coast.ternSeal===true);
   const tip=g.name+' · '+state+(active?(paused?' · 발송 후 안내 · 선택 해제':' · 안내 끄기'):'');
   button.className='stamp';button.dataset.gate=g.id;button.title=tip;
   button.setAttribute('aria-label',tip);button.setAttribute('aria-pressed',String(active));
   const status=phase==='orb'||phase==='purified'?emblem(phase==='purified'):'';
   button.innerHTML='<i>'+icon(symbol)+'</i>'+status;
   button.classList.toggle('done',phase==='seal');button.classList.toggle('locked',phase==='locked');
   button.classList.toggle('next',leg?.key===g.id);
   button.onclick=()=>select(g);
   const row=destinations.children[i];
   const preview=()=>{label.textContent=tip;button.classList.add('hot');row.classList.add('hot')};
   const reset=()=>{label.textContent=readout;button.classList.remove('hot');row.classList.remove('hot')};
   for(const el of [button,row]){
     el.onfocus=el.onpointerenter=preview;el.onblur=el.onpointerleave=reset;
   }
   ink.append(button);
 }
 pin(ink,plot(p.x,p.z,ice),yaw);
}
function pin(ink,where,yaw){
 const marker=at(document.createElement('span'),where);
 marker.className='my-pin';marker.innerHTML=icon('arrow');marker.style.rotate=yaw+'rad';
 marker.setAttribute('role','img');marker.setAttribute('aria-label','내 위치와 보는 방향');
 ink.append(marker);
}
export function bindFolio(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 for(const button of by('folio').children)button.onclick=()=>{
   const {page}=button.dataset;
   const dest=by(page==='chart'&&matchMedia('(min-width: 761px) and (min-height: 481px), (min-width: 500px) and (min-height: 301px) and (max-height: 480px)').matches?'atlas':page);
   dest.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
   dest.setAttribute('tabindex','-1');dest.focus({preventScroll:true});
 };
}
export function openFolio(page){
 const note=by('note');
 note.showModal();
 for(const el of [note,by('leaves'),by('pages'),by('chart')])el.scrollTop=0;
 // In one column the journal begins below the whole map. N opens the
 // written record directly. M and the touch button start at the chart.
 const chart=by('chart').getBoundingClientRect();
 if(page==='title'&&chart.height&&by('title').getBoundingClientRect().top>=chart.bottom-1){
   const title=by('title');
   title.scrollIntoView({block:'start',behavior:'instant'});
   title.setAttribute('tabindex','-1');title.focus({preventScroll:true});
 }
}
