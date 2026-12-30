import {ground,smooth} from './ground.js';
import {order,sites} from './stir.js';
import {awake,FIRES} from './engine.js';

// 종장. 새 수첩의 빈 장 셋을 겪은 자리에서 채우고, 처음 날았던 고개에서 이번에는 별바다 쪽으로 난다.
// 여기에는 규칙만 두고 그림은 lantern.js가 그린다.
export const PAGES=3,LENGTH=40;
// 어디서 적을지는 자리로 고른다. 겪지 않은 자리에서는 수첩을 펼 수 없다.
export const spots=[
  {id:'hill',x:-1.6,z:-10.4,ice:true,when:()=>true},
  {id:'wind',x:-14.5,z:-7.6,ice:true,when:s=>s.sheets===3},
  {id:'winter',x:8.5,z:-5,ice:true,when:s=>s.crowned},
  {id:'wheel',x:11.5,z:2.5,ice:false,when:s=>s.sent},
  {id:'ridge',x:0,z:53.4,ice:false,when:()=>true},
  {id:'lake',x:-9,z:14,y:1,ice:false,when:s=>!!(s.pool&9)},
  ...order.map(id=>({id,x:sites[id].box.x,z:sites[id].box.z,y:sites[id].box.y,ice:false,when:s=>s.found.has(id)}))
];
for(const s of spots)s.y??=s.ice?1.5:ground(s.x,s.z);
// 고개에 내려와 기다리는 루미라.
export const perch={x:0,z:46.4,y:12.7,ice:false};
// 루미라가 차례로 일으키는 바람. 땅에서부터 솟으므로 떨어져도 그 밑에서 다시 뜨면 된다.
export const gusts=[{x:0,z:62,top:24},{x:12,z:72,top:36},{x:-3,z:76,top:48},{x:0,z:89,top:60}];
// 손을 떠난 소포가 별바다까지 가는 길. 놓은 자리에서 시작한다.
export const path=(from,u)=>({x:from.x+3.2*Math.sin(u*4),y:from.y+1.4+4*u+30*u*u,z:from.z+6*u+46*u*u});
const R=2.7,gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);

export function farewell(saved,tale,emit=()=>{}){
 const pages=[];
 for(const q of Array.isArray(saved?.pages)?saved.pages:[])
   if(pages.length<PAGES&&spots.some(s=>s.id===q?.at)&&!pages.some(o=>o.at===q.at)&&typeof q.text==='string'&&q.text.trim())pages.push({at:q.at,text:q.text.trim().slice(0,LENGTH)});
 let tied=pages.length===PAGES&&saved?.tied===true,sent=tied&&saved?.sent===true,step=0,time=0;
 let powering=tied&&!sent&&saved?.powering===true;
 const open=s=>s.when(tale())&&!pages.some(q=>q.at===s.id);
 const api={pages,
   get on(){return tale().sender&&!sent},
   get tied(){return tied},get sent(){return sent},get step(){return step},
   get waiting(){return api.on&&pages.length===PAGES&&!tied},
   get flying(){return api.on&&tied&&!powering},
   get powering(){return powering},
   save:()=>({pages:pages.map(q=>({...q})),tied,sent,...(powering?{powering:true}:{})}),
   // 아직 적지 않은 자리들. 마지막 장까지 채우면 하나도 남지 않는다.
   blanks:ice=>api.on&&pages.length<PAGES?spots.filter(s=>s.ice===ice&&open(s)):[],
   near(p,ice){
     if(!api.on||p.swim)return;
     if(tied)return api.ready(p)?{id:'release',label:'범선에 올라 엔진 깨우기'}:undefined;
     if(!p.grounded)return;
     if(api.waiting)return !ice&&gap(p,perch)<5.6?{id:'bind',label:'루미라에게 수첩 보이기'}:undefined;
     const s=api.blanks(ice).find(s=>gap(p,s)<1.6&&Math.abs(p.y-s.y)<1.3);
     return s&&{id:'page',at:s.id,label:'새 수첩 펴기'};
   },
   write(at,text){
     const line=String(text).replace(/\s+/g,' ').trim().slice(0,LENGTH);
     if(!line||pages.length>=PAGES||!spots.some(s=>s.id===at&&open(s)))return false;
     pages.push({at,text:line});return true;
   },
   bind(){if(!api.waiting)return false;tied=true;step=0;return true},
   board(p){if(!api.ready(p))return false;return powering=true},
   disembark(){if(!powering)return false;powering=false;step=gusts.length-1;return true},
   release(engine){
     if(!powering||!Array.isArray(engine?.lit)||engine.lit.length!==FIRES||!awake(engine))return false;
     powering=false;return sent=true;
   },
   // 루미라의 날갯짓을 따라 조금씩 자리를 옮기는 바람기둥.
   gust(i=step){
     const g=gusts[i],k=i?1:0;
     return {x:g.x+k*1.5*Math.sin(time*.7+i),z:g.z+k*1.2*Math.cos(time*.55+i),top:g.top};
   },
   ready:p=>api.flying&&step===gusts.length-1&&!p.grounded&&p.y>gusts[step].top-3,
   blow(p,dt){
     if(!api.flying)return;
     time+=dt;
     const g=api.gust();
     if(p.grounded||p.swim||gap(p,g)>R)return;
     p.lift=7.4*smooth(g.top,g.top-1.6,p.y);
     if(p.y>g.top-2.2&&step<gusts.length-1){step++;emit(step)}
   }};
 return api;
}
