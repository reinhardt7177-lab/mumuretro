// 제5장의 눈언덕. 눈은 온 차례대로 눕고, 위에서부터만 녹는다. 여기의 답은 모두 이 두 줄에서 나온다.
// 한가운데가 어긋나 동쪽이 한 층씩 내려앉았다. 그래서 높이가 같다고 같은 때가 아니다.
export const BASE=1.5,H=.95,W=1.5;
// 아래에서 위로. 맨 아래 푸른 눈은 너무 오래 눌려 돌처럼 굳었고, 녹지 않는다.
export const eras=['blue','yellow','violet','red','white'];
const xs=[-4.75,-3.25,-1.75,-.25,1.75,3.25,4.75,6.25],zs=[-14,-12.5],tall=[4,4,4,4,4,3,2,1];
// 한 계단만 올라서면 꼭대기까지 손이 닿는다. 바닥에서는 세 층까지다.
const REACH=2.9;
export const seat={x:-3.25,z:-14,h:.42},knot={x:1.85,z:-12.4};
export const area={x:.75,z:-13.25,w:12.5,d:3};
// 끝난 뒤 내 발자국이 찍힐 눈길.
export const trail={x:.4,z:-9.9,w:7.4,d:1};
// The west path is clear once the thread is returned. In moonlight only,
// let a missed trace reach that surface without resetting the excavation.
export const moonprints=['yellow','violet','red'].map((era,i)=>({era,x:[-4.75,-1.75,-.25][i],z:-12.48}));
// A rubbing left on the west edge of the shelf. Neither the notebook
// pedestal nor the stone overlaps its little clearing.
export const waxLeaf={x:-4.851,y:BASE+H+.008,z:-12.375};
const none=Object.freeze([]);
// The parcel and its camera follow a single trajectory, including skipped frames.
export function firstDispatch(t){
 const a=Math.min(1,Math.max(0,(t-7.16)/4.24));
 return a*(.4+.6*a*(3-2*a));
}
export function throughSnow(u,out={}){
 out.x=seat.x-.42+1.26*Math.sin(u*4.2)+3.78*u;
 out.y=BASE+H+seat.h+.99+13.6*u*u+3.8*u;
 out.z=seat.z+1.24-5.25*u;
 return out;
}

// 발자국. 앞사람은 노란 눈에 왔고, 붉은 눈에 떠났다. a는 발끝이 향한 쪽이다.
function walk(era,points){
 const out=[];let side=1,left=0;
 for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z),a=Math.atan2(u-x,v-z);
   let d=left;
   for(;d<len;d+=.5){side=-side;out.push({era,kind:'boot',side,a,x:x+(u-x)*d/len+side*.15*Math.cos(a),z:z+(v-z)*d/len-side*.15*Math.sin(a)})}
   left=d-len;
 }
 return out;
}
export const prints=[
 ...walk(1,[[6.3,-11.95],[6.1,-13.1],[4.6,-13.25],[1.7,-12.9],[-1.6,-12.5],[-2.9,-12.6]]),
 {era:1,kind:'boot',side:1,a:Math.PI,x:-3.42,z:-12.95},{era:1,kind:'boot',side:-1,a:Math.PI,x:-3.08,z:-12.95},
 ...walk(2,[[5.35,-12.35],[-4.1,-12.35]]),...[...xs.slice(0,7)].map(x=>({era:2,kind:'wing',a:-Math.PI/2,x,z:-13.85})),
 ...walk(3,[[-3.3,-13.1],[-1,-12.75],[2.4,-12.75],[3.3,-12.5],[3.45,-11.9]]),
 {era:4,kind:'seat',a:0,x:1.75,z:-14},{era:0,kind:'seat',a:0,x:seat.x,z:seat.z}
];

export function layers(blocks,saved){
 const seen=new Set(eras.filter(e=>Array.isArray(saved?.seen)&&saved.seen.includes(e)));
 let string=[1,2].includes(saved?.string)?saved.string:0,up=false,told=false;
 // The knot and the bottom stone are already evidence for these two
 // surfaces, even in saves written before individual prints were tracked.
 if(string)seen.add('white');
 if(string===2)seen.add('blue');
 const paperReady=()=>string===2&&seen.size===eras.length;
 let imprint=paperReady()&&saved?.imprint===true;
 const columns=xs.flatMap((x,c)=>zs.map((z,r)=>({x,z,c,r,w:W,d:W,n:tall[c],full:tall[c],low:c<4?0:1,h:0})));
 // Save only validated block counts. Heights, walkable bounds and the
 // seat corridor all derive from the same counts, including old journeys.
 const counts=saved?.levels;
 if(Array.isArray(counts)&&counts.length===columns.length){
   for(const [i,b] of columns.entries()){
     const n=counts[i];
     if(Number.isInteger(n)&&n>=(b.low?0:1)&&n<=b.full)b.n=n;
   }
 }
 const at=(x,z)=>columns.find(b=>Math.abs(x-b.x)<=W/2&&Math.abs(z-b.z)<=W/2);
 const top=b=>b.low+b.n-1,home=at(seat.x,seat.z),stone={x:seat.x,z:seat.z,w:.86,d:.86,h:BASE+H+seat.h,step:true};
 const bare=()=>home.n===1;
 const put=(b,on)=>{const i=blocks.indexOf(b);if(on&&i<0)blocks.push(b);if(!on&&i>=0)blocks.splice(i,1)};
 let revision=0;
 function settle(){
   revision++;
   for(const b of columns){b.h=BASE+b.n*H;put(b,up&&b.n>0)}
   put(stone,up);
 }
 // 끈을 돌려놓은 뒤에는 앉은 자리 앞이 늘 트여 있다.
 function clearing(){for(const b of columns)if(b===home||b.c<4&&b.r===1)b.n=Math.min(b.n,1);settle()}
 if(string===2)clearing();
 // 손이 닿는 가장 가까운 기둥의 맨 위 한 층. 밟고 선 기둥은 고르지 않는다.
 function aim(p){
   if(!up||!p.grounded)return;
   const own=at(p.x,p.z);
   for(const r of [1.3,.9,1.8]){
     const b=at(p.x+Math.sin(p.face)*r,p.z+Math.cos(p.face)*r);
     if(!b||b===own&&p.y>b.h-.1||!b.n||top(b)===0)continue;
     if(b.h-p.y<=REACH&&p.y-b.h<=2)return {melt:b};
   }
 }
 const hill={columns,prints,seen,aim,top,stone,home,
   get revision(){return revision},
   get opened(){return !!saved},get up(){return up},get string(){return string},get done(){return string===2},get bare(){return bare()},
   get knotY(){const b=at(knot.x,knot.z);return BASE+b.n*H},
   get paperReady(){return paperReady()},
   get imprint(){return imprint},
   press(){
     if(!up||!paperReady()||imprint)return false;
     imprint=true;return true;
   },
   save:()=>saved&&{seen:[...seen],string,imprint,levels:columns.map(b=>b.n)},
   traces:night=>night&&string===2&&seen.size<5?moonprints.filter(q=>!seen.has(q.era)):none,
   open(){saved??={}},
   // 루미라와 겨루던 날을 떠올리는 동안에는 언덕이 아직 없다.
   show(on){
     on&&=!!saved;
     if(on!==up){up=on;settle()}
     return up;
   },
   inside:p=>Math.abs(p.x-area.x)<area.w/2+.4&&Math.abs(p.z-area.z)<area.d/2+.4,
   shown:q=>{const b=at(q.x,q.z);return !!b&&b.n>0&&top(b)===q.era},
   cast(p){
     const b=aim(p)?.melt;
     if(!b)return;
     b.n--;settle();
     // 처음으로 동쪽 바닥까지 판 순간. 거기는 노란 눈이 맨 아래다.
     if(!b.n&&!told&&!seen.has('blue')){told=true;return 'bottom'}
     return 'melt';
   },
   // 드러난 자국에 다가서면 읽은 것이다.
   read(p,night=false){
     if(!up||!p.grounded)return;
     if(night&&string===2&&Math.abs(p.y-BASE-H)<.4){
       const mark=moonprints.find(q=>!seen.has(q.era)&&Math.hypot(q.x-p.x,q.z-p.z)<.66);
       if(mark){seen.add(mark.era);return mark.era}
     }
     const q=prints.find(q=>!seen.has(eras[q.era])&&Math.hypot(q.x-p.x,q.z-p.z)<1.05&&hill.shown(q)&&Math.abs(p.y-at(q.x,q.z).h)<.6);
     if(q){seen.add(eras[q.era]);return eras[q.era]}
   },
   near(p){
     if(!up||!p.grounded)return;
     if(!string&&Math.hypot(p.x-knot.x,p.z-knot.z)<1.25&&Math.abs(p.y-hill.knotY)<1)return 'string';
     if(paperReady()&&Math.hypot(p.x-waxLeaf.x,p.z-waxLeaf.z)<1.49&&Math.abs(p.y-waxLeaf.y)<1.085)return 'paper';
     if(bare()&&Math.hypot(p.x-seat.x,p.z-seat.z)<1.6&&Math.abs(p.y-home.h)<.6)return 'seat';
   },
   take(){string=1;seen.add('white')},
   give(){string=2;seen.add('blue');clearing()}
 };
 return hill;
}
