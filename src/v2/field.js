import {clamp,smooth} from './ground.js';
import {KINDS,RULES,WRONG,BEASTS,LEGEND} from '../data/forage.js';
import {INGREDIENTS,RECIPES,matchRecipe} from '../data/recipes.js';
import {josa} from '../util/josa.js';

// 별들판 — 나루의 나침반을 따라 닿는 풀밭 섬. 땅의 모양과 채집·요리의 규칙만 있다.
// 그리는 일은 fieldscape.js가 한다. 좌표의 가운데는 섬 한복판, 북쪽은 -Z다.
const {sin,cos,abs,hypot}=Math;
// BERTH: 바닷가에 묶인 배의 널판 앞.
export const BERTH={x:-.9,z:63.6},PORT={x:0,z:57},TREE={x:3,z:12},FIRE={x:9.5,z:17.5},BELL={x:-4.2,z:16.4};
export const NEST={x:TREE.x,z:TREE.z+2.02};
export const mapScrap='이상하지. 제비들은 내 지도에서 길만 딱 세 줄 뜯어 갔어.\n비 내리던 밤에 나무 밑을 보니, 그 길을 덮고 새끼 두 마리가 자고 있더라.\n이젠 길을 그리는 대신, 여기서 본 걸 적어 두려고.';
const PEAK={x:-33,z:-31},HOLLOW={x:37,z:-3},CRATER={x:13,z:-59};
// 길은 나루에서 별나무로, 거기서 봉우리·골·북쪽 끝으로 갈라진다.
const roads=[[0,60,1,38],[1,38,4,19],[4,19,-10,-2],[-10,-2,-33,-31],[4,19,20,8],[20,8,36,-2],[-10,-2,4,-30],[4,-30,13,-55]];
function along(x,z,[ax,az,bx,bz]){
 const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
 return [hypot(x-ax-dx*t,z-az-dz*t),t];
}
export function trail(x,z){
 const bend=.8*sin(z*.21+x*.13);
 return Math.min(...roads.map(r=>along(x+bend,z,r)[0]));
}
const pads=[];
export function land(x,z){
 let h=lay(x,z);
 for(const q of pads){
   const d=hypot(x-q.x,z-q.z);
   if(d<q.r*2.1)h=q.y+(h-q.y)*smooth(q.r,q.r*2.1,d);
 }
 return h;
}
function lay(x,z){
 const r=hypot(x,z),a=Math.atan2(z,x);
 const edge=68+3.4*sin(a*3+.6)+2.2*sin(a*7),shore=smooth(edge+5,edge-3.5,r);
 let h=3.3+.75*sin(x*.11+z*.06)+.7*cos(z*.13-x*.05)+.28*sin(x*.31+z*.27);
 // 봉우리는 별나무 쪽으로 긴 등성이를 뻗는다. 그 등을 타면 걸어서 꼭대기까지 간다.
 const [d,t]=along(x,z,[PEAK.x,PEAK.z,-12,-7]);
 h+=(20.5*(1-t)**1.15+1.2)*smooth(17-5*t,1.5,d+1.1*sin(x*.6)*cos(z*.5));
 const dip=hypot(x-HOLLOW.x,z-HOLLOW.z);
 h+=1.5*smooth(21,15,dip)*smooth(9,14,dip);
 h+=(.35-h)*smooth(14.5,4.5,dip);
 const pit=hypot(x-CRATER.x,z-CRATER.z);
 h+=.9*smooth(7.5,5,pit)*smooth(2.6,4.4,pit)-.7*smooth(4.2,1.5,pit);
 // 서쪽 바다가 별나무 앞까지 파고든 물길.
 const inlet=along(x,z,[-74,26,-17,20])[0]+1.4*sin(x*.23);
 h+=(-1.9-h)*smooth(8.5,3.6,inlet);
 return -2.4+shore*(h+2.4);
}
const flat=(x,z,r)=>pads.push({x,z,r,y:lay(x,z)});
flat(PORT.x,PORT.z,4.5);flat(TREE.x,TREE.z,6);flat(FIRE.x,FIRE.z,3.4);

const spots=[
 ['fruit',18,37],['fruit',-19,-9],
 ['mushroom',27,22],['mushroom',30,-34],
 ['herb',-15,37],['herb',16,-15],
 ['salt',-22,-39],['salt',46,17],
 ['meat',-31,4,'rabbit',.6],['meat',-3,-19,'deer',2.6],['meat',40,-22,'chicken',-1.2],['meat',14,-43,'boar',.3],
 ['icebloom',PEAK.x,PEAK.z],['nightmoss',HOLLOW.x,HOLLOW.z],['starstone',CRATER.x,CRATER.z]
];
for(const [kind,x,z] of spots)if(!LEGEND.some(l=>l.id===kind))flat(x,z,kind==='meat'?4.6:3.2);
// 봉우리에서 뛰어내려 바람을 타고 가는 길에 떠 있는 제비깃.
export const feathers=[[-26,-12,20.4],[-15,11,14.4],[-1,26,8.2]].map(([x,z,y])=>({x,z,y}));

const REACH=1.45,REGROW=75,WAIT=30;
export const APPROACH=7;
function dice(seed){
 return ()=>{let t=seed+=0x6d2b79f5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
}
function shuffle(list,random){
 for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 return list;
}
const ring=(n,r,start)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2+start;return [r*sin(a),r*cos(a)]});
// 자리마다 후보를 새로 섞는다. ok는 하나뿐이고, look은 그 후보의 생김새다.
const lots={
 fruit:rnd=>{const ripe=Math.floor(rnd()*5);return ring(5,1.7,.3).map(([x,z],i)=>({x,z,ok:i===ripe,look:i===ripe?'fruit_ripe':'fruit_green',why:WRONG.fruit}))},
 mushroom:rnd=>{const looks=shuffle([[1,1],[1,0],[0,1],[0,0]],rnd);
   return ring(4,1.35,.5).map(([x,z],i)=>{const [band,dome]=looks[i];return {x,z,ok:!!(band&&dome),look:'mushroom_'+(dome?'umbrella':'cup')+(band?'_ring':'_plain'),why:band?WRONG.mushroom_cap:WRONG.mushroom_ring}})},
 herb:rnd=>{const looks=shuffle([[1,1],[0,1],[1,0]],rnd);
   return ring(3,1.5,.4).map(([x,z],i)=>{const [pair,saw]=looks[i];return {x,z,ok:!!(pair&&saw),look:'herb_'+(pair?'paired':'alternate')+(saw?'_toothed':'_smooth'),why:pair?WRONG.herb_smooth:WRONG.herb_alt}})},
 salt:rnd=>{const looks=shuffle(['cube','hex','rough'],rnd);
   return ring(3,2.05,.6).map(([x,z],i)=>({x,z,ok:looks[i]==='cube',look:looks[i],why:looks[i]==='hex'?WRONG.salt_hex:WRONG.salt_rough}))}
};
const baits=['fruit','mushroom','herb','salt'];
const label=key=>KINDS.concat(LEGEND).find(k=>k.id===key)?.label;
const bagKeys=Object.keys(INGREDIENTS),foundKeys=[...KINDS,...LEGEND].map(k=>k.id);
const count=v=>Number.isInteger(v)&&v>=0&&v<=9999?v:0;

export function fieldwork(saved,{seed=Math.floor(Math.random()*1e9),legends=()=>true}={}){
 const s=saved&&typeof saved==='object'?saved:{},random=dice(seed),blocks=[];
 const bag=Object.fromEntries(bagKeys.map(k=>[k,count(s.bag?.[k])]));
 const found=new Set(foundKeys.filter(k=>Array.isArray(s.found)&&s.found.includes(k)));
 const made=new Set(RECIPES.map(r=>r.id).filter(id=>Array.isArray(s.made)&&s.made.includes(id)));
 const plates=[-1,0,1].map(i=>({x:FIRE.x+2.1*sin(i*.72),z:FIRE.z+2.1*cos(i*.72),key:null}));
 const saves=Array.isArray(s.plates)?s.plates:[];
 const spare=key=>bag[key]-plates.filter(q=>q.key===key).length;
 plates.forEach((q,i)=>{if(bagKeys.includes(saves[i])&&spare(saves[i])>0)q.key=saves[i]});
 let feather=Number.isInteger(s.feathers)&&s.feathers>=0&&s.feathers<8?s.feathers:0,song=feather===7&&s.song===true;
 let read=song&&s.news===true;
 const solid=(x,z,r,h)=>blocks.push({x,z,w:2*r,d:2*r,h:land(x,z)+h});
 solid(TREE.x,TREE.z,1.75,16);solid(FIRE.x,FIRE.z,.5,1.5);for(const s of [-1,1])solid(BELL.x+s*1.82*cos(.5),BELL.z-s*1.82*sin(.5),.24,4);

 const sites=spots.map(([kind,x,z,beast,turn],i)=>{
   const site={id:i,kind,x,z,y:land(x,z),seed:0,rev:0,rest:0};
   if(kind==='meat'){
     const dx=sin(turn),dz=cos(turn),at=(u,v)=>({x:x+dx*u+dz*v,z:z+dz*u-dx*v});
     Object.assign(site,{turn,beast:BEASTS.find(b=>b.id===beast),at,trap:{...at(3.1,0),bait:null,t:0,done:false,caught:false},
       dishes:baits.map((key,k)=>({...at(.9,(k-1.5)*1.75),key}))});
     solid(site.trap.x,site.trap.z,.8,1.5);
   }else if(lots[kind])deal(site);
   else site.cands=[{x:0,z:0,ok:true,look:kind}];
   if(kind==='fruit')solid(x,z,.4,4);
   if(kind==='salt')for(const c of site.cands)solid(x+c.x,z+c.z,.42,1);
   return site;
 });
 function deal(site){site.seed=Math.floor(random()*1e9);site.cands=lots[site.kind](dice(site.seed));site.rev++;site.rest=0}
 const closest=(list,p,x=0,z=0,r=REACH)=>list.map(c=>[hypot(p.x-x-c.x,p.z-z-c.z),c]).filter(([d])=>d<r).sort((a,b)=>a[0]-b[0])[0]?.[1];
 const hidden=site=>LEGEND.some(l=>l.id===site.kind)&&!legends();
 const here=p=>sites.find(q=>!hidden(q)&&hypot(p.x-q.x,p.z-q.z)<(q.kind==='meat'?6:4.6));

 const f={sites,bag,found,made,plates,blocks,open:legends,
   get feathers(){return feather},get song(){return song},get news(){return read},
   get feathersLeft(){return feathers.filter((_,i)=>!(feather>>i&1))},
   save(){return {bag:{...bag},found:[...found],made:[...made],plates:plates.map(q=>q.key),feathers:feather,song,news:read}},
   // 지금 손 닿는 것 하나. 이름표는 무엇을 하는지만 말한다.
   near(p){
     if(p.swim||!p.grounded)return;
     if(song&&hypot(p.x-NEST.x,p.z-NEST.z)<1.92)return {id:'nest',site:NEST,label:read?'둥지 곁 쪽지 다시 읽기':'둥지에 끼인 지도 읽기'};
     if(hypot(p.x-FIRE.x,p.z-FIRE.z)<3.9){
       const plate=closest(plates,p,0,0,1.25);
       if(plate)return {id:'plate',plate,label:plate.key?INGREDIENTS[plate.key]+' 바꾸기':'재료 올리기'};
       if(hypot(p.x-FIRE.x,p.z-FIRE.z)<1.75)return {id:'pot',label:'솥에 넣고 끓이기'};
     }
     if(hypot(p.x-BELL.x,p.z-BELL.z)<1.9)return {id:'bell',label:'바람종 울리기'};
     const site=here(p);
     if(!site)return;
     if(site.trap){
       const t=site.trap;
       if(t.done)return hypot(p.x-t.x,p.z-t.z)<2.1?{id:'trap',site,label:'상자 들어 보기'}:undefined;
       const dish=!t.bait&&closest(site.dishes,p);
       return dish?{id:'dish',site,dish,label:josa(label(dish.key),'을')+' 미끼로 놓기'}:undefined;
     }
     const pick=site.rest?null:closest(site.cands,p,site.x,site.z);
     return pick?{id:'pick',site,pick,label:LEGEND.some(l=>l.id===site.kind)?josa(label(site.kind),'을')+' 가져가기':'이걸로 고르기'}:undefined;
   },
   // 자리 곁에 꽂힌 쪽지. 앞사람은 무엇을 보라고만 적었다.
   note(p){
     if(song&&!read&&hypot(p.x-TREE.x,p.z-TREE.z)<7)return '별나무 둥지에서 종이 한 장이 팔랑인다.';
     const site=here(p);
     if(!site||!(site.kind in RULES))return '';
     if(site.trap?.bait&&!site.trap.done)return '미끼를 놓았다. 조금 떨어져서 기다려 보자.';
     return site.rest?'가져간 자리에서 새순이 올라온다.':RULES[site.kind];
   },
   use(thing){
     const {id,site}=thing;
     if(id==='plate'){
       const {plate}=thing,had=plate.key;plate.key=null;
       const list=[null,...bagKeys.filter(k=>spare(k)>0)],i=list.indexOf(had);
       plate.key=list[(i+1)%list.length];
       if(list.length===1)return {event:'nope',text:'올릴 재료가 없다. 들에서 모아 와야겠다.'};
       return {event:'set',text:plate.key?josa(INGREDIENTS[plate.key],'을')+' 올렸다.':'접시를 비웠다.'};
     }
     if(id==='pot'){
       if(plates.some(q=>!q.key))return {event:'nope',text:'접시 셋이 다 차야 솥을 걸 수 있다.'};
       const dish=matchRecipe(plates.map(q=>q.key));
       if(!dish)return {event:'nope',text:'셋이 어울리지 않는다. 재료는 그대로 두고 다시 생각해 보자.'};
       for(const q of plates){bag[q.key]--;q.key=null}
       const first=!made.has(dish.id);made.add(dish.id);
       return {event:'cook',dish,first,text:dish.name+'! '+dish.got};
     }
     if(id==='nest'){
       if(!song)return {event:'nope',text:'둥지가 조용하다.'};
       const first=!read;read=true;
       return {event:'nest',first,text:mapScrap};
     }
     if(id==='bell'){
       if(song)return {event:'song',text:'종소리를 따라 제비들이 다시 날아오른다.'};
       if(feather!==7)return {event:'bell',text:'종은 울리는데 노래가 되지 않는다. 깃털 세 개를 걸 자리가 비어 있다.'};
       song=true;return {event:'song',first:true,text:'깃털 셋을 걸자 종이 노래를 기억해 냈다. 돌아온 제비들이 별나무 둥지로 날아간다.'};
     }
     if(id==='dish'){
       const {key}=thing.dish;
       if(spare(key)<1)return {event:'nope',text:josa(label(key),'이')+' 없다. 먼저 모아 와야 한다.'};
       bag[key]--;Object.assign(site.trap,{bait:key,t:0});
       return {event:'set',text:josa(label(key),'을')+' 미끼로 걸었다. 잠시 떨어져 있자.'};
     }
     if(id==='trap'){
       const t=site.trap,got=t.caught;
       Object.assign(t,{bait:null,t:0,done:false,caught:false});
       if(!got)return {event:'nope',text:WRONG.empty};
       const first=!found.has('meat');bag['meat_'+site.beast.id]++;found.add('meat');
       return {event:'got',first,text:josa(site.beast.meat,'을')+' 얻었다.'+(first?' '+KINDS.find(k=>k.id==='meat').got:'')};
     }
     const {pick}=thing;
     if(!pick.ok)return {event:'nope',text:pick.why};
     const kind=site.kind,first=!found.has(kind),entry=[...KINDS,...LEGEND].find(k=>k.id===kind);
     site.rest=REGROW;bag[kind]++;found.add(kind);
     // The inherited skyfall site was on a sphere. This find is at the
     // north rim of the island across from the landing, in the same world.
     const note=kind==='starstone'?'별돛나루에서 섬을 가로질러 맨 끝까지 왔다. 그을린 돌 틈에 별빛이 남아 있었다.':entry.got;
     return {event:'got',first,text:josa(entry.label,'을')+' 얻었다.'+(first?' '+note:'')};
   },
   // 돌려주는 값은 방금 저절로 일어난 일이다.
   step(p,dt){
     let news=null;
     for(const site of sites){
       if(site.rest&&(site.rest=Math.max(0,site.rest-dt))===0&&lots[site.kind])deal(site);
       const t=site.trap;
       if(t?.bait&&!t.done&&(t.t+=dt)>=WAIT){
         t.done=true;t.caught=t.bait===site.beast.eats;
         news={event:'snap',text:'멀리서 상자가 덜컥 내려앉는 소리가 났다.'};
       }
     }
     feathers.forEach((q,i)=>{
       if(feather>>i&1||hypot(p.x-q.x,p.z-q.z,p.y+1-q.y)>2.3)return;
       feather|=1<<i;const n=3-f.feathersLeft.length;
       news={event:'feather',text:'제비깃 '+n+' / 3'+(n===3?'. 별나무 곁 바람종이 나지막이 운다.':'')};
     });
     return news;
   },
   // 덫으로 다가오는 짐승의 자리(0→1). 맞는 미끼에만 온다.
   coming(site){
     const t=site.trap;
     return t.bait===site.beast.eats&&!t.done&&t.t>WAIT-APPROACH?(t.t-WAIT+APPROACH)/APPROACH:null;
   }
 };
 return f;
}
// 1.0에서 모은 것을 그대로 이어받는다. 저장은 읽기만 한다.
export function inherit(progress){
 if(!progress)return {};
 const {forage,kitchen,expedition}=progress,trail=expedition?.trail;
 return {bag:forage?.bag,found:foundKeys.filter(k=>forage?.found?.[k]===true),made:kitchen?.made,feathers:trail?.windNotes,song:trail?.windSong===true};
}
export const area={
 ground:land,
 limit:(x,z)=>{const r=hypot(x,z),k=r>80?80/r:1;return [x*k,z*k]}
};
