import {road,smooth} from './ground.js';
import {coastFloor,onDeck} from './duelDeck.js';

// A walking route is optional. It never moves the player or changes a puzzle.
// Build on demand, for just one island. Half-metre samples include the body
// radius and a little space for turns. Swimming and flight stay free.
const step=.5,border=.68;

// Keep the aim point on this side of a corner. A fixed look-ahead can
// point straight through a rail even when every cell in the path is safe.
export function walkingAim(p,path){
 let tip=0,distance=Infinity;
 for(let i=0;i<path.length;i++){
   const q=path[i],d=(q.x-p.x)**2+(q.z-p.z)**2;
   if(d<distance){distance=d;tip=i}
 }
 let aim;
 for(let i=Math.min(path.length-1,tip+6);i>tip;i--){
   const q=path[i],x=q.x-p.x,z=q.z-p.z;
   const range=.34*Math.hypot(x,z);
   let straight=true;
   for(let j=tip+1;j<i;j++){
     const a=path[j];
     if(Math.abs(x*(a.z-p.z)-z*(a.x-p.x))>range){straight=false;break}
   }
   if(straight){aim=q;break}
 }
 return {tip,distance,aim};
}

// The final walk to a nearby berth fits in at most 33 × 33 samples.
// Align to the same half-metre grid. Leave room for shoulder and detour
// checks, and let the island worker handle routes beyond the window.
export function localTrail(blocks,ice,from,to){
 if(Math.hypot(to.x-from.x,to.z-from.z)>8)return null;
 const path=footpaths(blocks,ice,[from,to])(from,to);
 return path.length?path:null;
}

export function footpaths(blocks,ice=false,local=null){
 let x0=ice?-22:-35.5,z0=ice?-24:-17.5;
 let W=ice?89:149,H=ice?80:262;
 if(local){
   const [a,b]=local;
   const windowFor=(v,u,base,n)=>{
     const left=Math.max(0,Math.floor((Math.min(v,u)-base)/step)-7);
     const right=Math.min(n-1,Math.ceil((Math.max(v,u)-base)/step)+7);
     return [base+left*step,Math.max(0,right-left+1)];
   };
   [x0,W]=windowFor(a.x,b.x,x0,W);
   [z0,H]=windowFor(a.z,b.z,z0,H);
   if(W<3||H<3)return ()=>[];
 }
 const N=W*H;
 const xOf=i=>x0+i%W*step,zOf=i=>z0+Math.floor(i/W)*step;
 const floors=new Float32Array(N),cost=new Float32Array(N);
 for(let k=1;k<H-1;k++)for(let j=1;j<W-1;j++){
   const i=k*W+j,x=xOf(i),z=zOf(i),y=floors[i]=ice?1.5:coastFloor(x,z);
   if(!ice&&z>101&&!onDeck(x,z))continue;
   if(y<.48||ice&&z>=4.5&&(x<.7||x>5.2))continue;
   const detour=ice||z>85&&Math.abs(x+21)<1?0:z>40?road(x,z):z<6?0:Math.abs(x-25);
   cost[i]=1+.54*smooth(.85,3.6,detour);
 }
 // Leave a shoulder beside water. The last dry sample on a quay can
 // be directly on its lip, and the player's momentum carries past it.
 if(!ice)for(let i=W+1;i<N-W-1;i++){
   if(cost[i]&&Math.min(floors[i-1],floors[i+1],floors[i-W],floors[i+W],
     floors[i-W-1],floors[i-W+1],floors[i+W-1],floors[i+W+1])<.48)cost[i]=0;
 }
 // Rasterize obstacle footprints instead of testing every tree at every cell.
 for(const b of blocks){
   if(b.step)continue;
   const l=Math.max(1,Math.ceil((b.x-b.w/2-border-x0)/step));
   const r=Math.min(W-2,Math.floor((b.x+b.w/2+border-x0)/step));
   const a=Math.max(1,Math.ceil((b.z-b.d/2-border-z0)/step));
   const d=Math.min(H-2,Math.floor((b.z+b.d/2+border-z0)/step));
   for(let k=a;k<=d;k++)for(let j=l;j<=r;j++){
     const i=k*W+j;if(floors[i]<b.h)cost[i]=0;
   }
 }
 const point=i=>({x:xOf(i),y:floors[i],z:zOf(i)});
 function nearest(p){
   const x=(p.x-x0)/step,z=(p.z-z0)/step;
   let best=-1,least=16;
   for(let k=Math.max(1,Math.floor(z-4));k<=Math.min(H-2,z+4);k++)for(let j=Math.max(1,Math.floor(x-4));j<=Math.min(W-2,x+4);j++){
     const i=k*W+j,d=(j-x)**2+(k-z)**2;
     if(cost[i]&&d<least){best=i;least=d}
   }
   return best;
 }
 const travelled=new Float64Array(N),prev=new Int32Array(N),done=new Uint8Array(N);
 const edges=[1,-1,W,-W,W+1,W-1,-W+1,-W-1];
 return (from,to)=>{
   const start=nearest(from),end=nearest(to);
   if(start<0||end<0)return [];
   // A* with the flat distance as lower bound. Paths favour the existing
   // dirt track, but can leave it for a shrine hidden among the trees.
   travelled.fill(Infinity);done.fill(0);
   const heap=[];
   const col=end%W,row=Math.floor(end/W);
   function add(i,score){
     let j=heap.length;
     while(j){
       const k=(j-1)>>1;if(heap[k].score<=score)break;
       heap[j]=heap[k];j=k;
     }
     heap[j]={i,score};
   }
   function pop(){
     const first=heap[0],last=heap.pop();
     if(heap.length){
       let j=0;
       while(j*2+1<heap.length){
         let child=j*2+1;
         if(child+1<heap.length&&heap[child+1].score<heap[child].score)child++;
         if(last.score<=heap[child].score)break;
         heap[j]=heap[child];j=child;
       }
       heap[j]=last;
     }
     return first.i;
   }
   travelled[start]=0;prev[start]=-1;add(start,0);
   while(heap.length){
     const i=pop();if(done[i])continue;
     if(i===end){
       const path=[];for(let j=i;j!==-1;j=prev[j])path.push(point(j));
       return path.reverse();
     }
     done[i]=1;
     for(const [k,delta] of edges.entries()){
       const j=i+delta;
       if(!cost[j]||done[j])continue;
       const diag=k>3,dy=Math.abs(floors[j]-floors[i]);
       if(dy>(diag?.89:.69))continue;
       if(diag){
         const across=i+(delta>0?W:-W);
         if(!cost[across]||!cost[j+i-across])continue;
       }
       const d=travelled[i]+cost[j]*(diag?Math.SQRT2:1)+dy*.85;
       if(d>=travelled[j])continue;
       travelled[j]=d;prev[j]=i;
       add(j,d+Math.hypot(j%W-col,Math.floor(j/W)-row));
     }
   }
   return [];
 };
}
