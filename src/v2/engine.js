import {deck,turn,LANE,CRANKS,clue} from './lane.js';
// 범선 엔진의 불 다섯. 그림 없이 돌려 볼 수 있는 규칙과, 별고리 사이로 배를 모는 규칙.
// 하나 켠 불은 꺼지지 않는다. 틀려도 잃는 것이 없고 왜 아닌지만 말한다.

// 첫째: 여덟 칸짜리 통에 한 칸이 차 있다. 병은 통째로만 붓는다. 분모가 같은 분수의 덧셈.
export const ROOM=8,FILLED=1,jars=[2,4,6,3];
export const poured=s=>jars.reduce((n,j,i)=>n+(s.jars[i]?j:0),FILLED);
// 둘째: 큰 톱니 한 바퀴에 작은 톱니가 몇 바퀴 도는가. 나눗셈.
export const BIG=24,TURNS=3,cogs=[12,6,8];
// 셋째: 세모의 남은 각. 세 각을 모으면 180도.
export const corners=[50,60],BEND=10,REST=180-corners[0]-corners[1];
// 넷째: 도장은 뒤집혀 찍힌다. 판의 모습은 (flip이면 좌우로 뒤집고) turn번 돌린 것.
export const spin=s=>{s.turn=(s.turn+1)%4};
export const mirror=s=>{s.turn=(4-s.turn)%4;s.flip=1-s.flip};
export const stamped=({turn,flip})=>({turn:(4-turn)%4,flip:1-flip});

export const FIRES=5;
export const helm=()=>({...deck(),lit:Array(FIRES).fill(false),jars:[0,0,0,0],cog:null,angle:30,turn:1,flip:0,print:null});
export const awake=s=>s.lit.every(Boolean);
export const count=s=>s.lit.filter(Boolean).length;
const light=(s,i,ok)=>{if(ok)s.lit[i]=true;return ok};
export function pour(s,i){if(s.lit[0])return;s.jars[i]=1-s.jars[i];return light(s,0,poured(s)===ROOM)}
export function fit(s,i){if(s.lit[1])return;s.cog=i;return light(s,1,BIG/cogs[i]===TURNS)}
export function bend(s,by){if(!s.lit[2])s.angle=Math.min(170,Math.max(10,s.angle+by*BEND))}
export function pull(s){if(s.lit[2])return;return light(s,2,s.angle===REST)}
export function press(s){if(s.lit[3])return;s.print=stamped(s);return light(s,3,!s.print.turn&&!s.print.flip)}
export function dial(s,i){if(s.lit[4])return;turn(s,i);return light(s,4,s.book&&LANE.every((n,k)=>s.rings[k]===n))}

// 갑판에서 창을 닫아도 켠 불과 하던 자리는 남는다.
export function resume(saved,done=false){
 const s=helm();
 if(done)return Object.assign(s,{crank:CRANKS,book:true,read:true,rings:[...LANE],spun:[...LANE],lit:s.lit.map(()=>true),jars:[0,1,0,1],cog:cogs.indexOf(BIG/TURNS),angle:REST,turn:0,flip:1,print:{turn:0,flip:0}});
 if(!saved||typeof saved!=='object')return s;
 const digit=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max,list=(v,n,max)=>Array.isArray(v)&&v.length===n&&v.every(x=>digit(x,max));
 if(digit(saved.crank,CRANKS))s.crank=saved.crank;
 s.book=s.crank===CRANKS&&saved.book===true;s.read=s.book&&saved.read===true;
 if(!s.book)return s;
 if(Array.isArray(saved.lit)&&saved.lit.length===FIRES)s.lit=saved.lit.map(v=>v===true);
 if(list(saved.jars,4,1))s.jars=[...saved.jars];
 if(digit(saved.cog,cogs.length-1))s.cog=saved.cog;
 if(digit(saved.angle,170)&&saved.angle>=10&&saved.angle%BEND===0)s.angle=saved.angle;
 if(digit(saved.turn,3))s.turn=saved.turn;
 if(digit(saved.flip,1))s.flip=saved.flip;
 if(list(saved.rings,3,9)){s.rings=[...saved.rings];s.spun=[...saved.rings]}
 return s;
}

// 소포의 주인이 뒷장에 적어 둔 것. 답이 아니라 무엇을 재야 하는지만 적혀 있다.
export const manual={
 title:'모험의 별로 오는 길',
 lead:'엔진은 불 다섯이 다 들어와야 깨어난다.',
 lines:['첫째 불, 별가루 통 — 병을 골라 딱 가득 채운다. 모자라도 넘쳐도 안 된다.',
  '둘째 불, 톱니 — 큰 톱니가 한 바퀴 도는 동안 작은 톱니는 세 바퀴 돌아야 한다.',
  '셋째 불, 돛줄 — 세모의 세 각을 한데 모으면 반듯한 줄이 된다. 남은 각만큼 벌린다.',
  '넷째 불, 도장 — 찍힌 무늬는 거울 속 모습이다.',
  '다섯째 불, 항로 — 별을 세어 숫자 고리 셋을 맞춘다.'],
 lane:clue.lines,
 mine:'내 배와 똑같은 엔진이다. 소포의 주인도 범선을 탔나 보다.'
};

// 별바다 몰기 -----------------------------------------------------------
// 배는 저절로 나아간다. 아이는 좌우와 위아래로만 몬다. 놓쳐도 부딪혀도 도착한다.
export const WIDE=15,HIGH=6.5,CATCH=5.4;
const path=[[0,0],[8,2],[11,-3],[1,-4],[-9,-1],[-11,4],[-2,3],[6,-1]],stones=[[-4,2],[3,1],[8,-1],[-5,0],[-3,-3],[-8,1],[2,-3]];
export function voyage(ports){
 const first=ports.length<2&&ports[0]==='first',n=first?path.length:4,gap=2.5,gate=2.8+n*gap;
 return {t:0,x:0,y:0,vx:0,vy:0,bump:0,got:0,gate,end:gate+1.5,to:null,ports,
   rings:path.slice(0,n).map(([x,y],i)=>({t:2.8+i*gap,x,y,hit:null})),
   rocks:stones.slice(0,n-1).map(([x,y],i)=>({t:2.8+(i+.5)*gap,x,y}))};
}
export const lights=n=>n<2?[0]:n<3?[-9,9]:[-13,0,13];
export const nearest=f=>lights(f.ports.length).reduce((best,x,i,all)=>Math.abs(f.x-x)<Math.abs(f.x-all[best])?i:best,0);
export function sail(f,x,y,dt){
 const k=1-Math.exp(-3.2*dt),was=f.t,l=Math.max(1,Math.hypot(x,y));let event=null;
 f.t+=dt;f.bump=Math.max(0,f.bump-dt*1.6);
 f.vx+=(x/l*12.5-f.vx)*k;f.vy+=(y/l*8-f.vy)*k;
 f.x=Math.min(WIDE,Math.max(-WIDE,f.x+f.vx*dt));f.y=Math.min(HIGH,Math.max(-HIGH,f.y+f.vy*dt));
 for(const r of f.rings)if(was<r.t&&f.t>=r.t){r.hit=Math.hypot(f.x-r.x,f.y-r.y)<CATCH;if(r.hit){f.got++;event='ring'}}
 for(const r of f.rocks)if(was<r.t&&f.t>=r.t&&Math.hypot(f.x-r.x,f.y-r.y)<3){f.vx+=(f.x<r.x?-1:1)*11;f.bump=1;event='bump'}
 if(f.to===null&&f.t>=f.gate){f.to=f.ports[nearest(f)];event='gate'}
 return event;
}
