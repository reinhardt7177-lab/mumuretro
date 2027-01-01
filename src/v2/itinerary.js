// One source for the next action, the atlas, and the journal. A request
// to reach a distant place can have several *local* legs. No persistence,
// input, camera movement or puzzle completion is performed here.
import {gates,dock} from '../core/Journey.js';
import {NOTES} from '../shrine/dialogue.js';
import {spots,running,record} from './mill.js';
import {sheets} from './gale.js';
import {seat,knot,area} from './layers.js';
import {BERTHS} from './berths.js';
import {PORT} from './field.js';
import {paperSites} from './stir.js';

const point=(key,name,x,z,zone='dock',walk=true)=>({key,name,x,z,zone,ice:zone==='ice',walk});
const coast=(key,name,at,walk=true)=>point(key,name,at.x,at.z,'dock',walk);
const glacier=(key,name,at,walk=true)=>point(key,name,at.x,at.z,'ice',walk);
const bookGates=gates.slice(0,5);
const entrance=new WeakMap();
const gateAt=g=>{
 if(!entrance.has(g))entrance.set(g,{...point(g.id,g.name,g.x,g.z,g.ice?'ice':'dock'),target:g});
 return entrance.get(g);
};
const stops={
 ridgeUp:point('ridgeUp','바람고개 오르기',0,51),
 village:point('village','물돌마을 찾기',0,3),
 east1:point('east1','돌다리로 가기',25,57),
 east2:point('east2','돌다리 건너기',25,38),
 east3:point('east3','물돌마을 찾기',25,3),
 yeoul:point('yeoul','여울 만나기',...spots.yeoul),
 liftUp:point('liftUp','수리용 승강기 타기',...spots.lift),
 channel:point('channel','물레를 다시 돌리기',4.2,-11,'high',false),
 liftDown:point('liftDown','선착장으로 내려가기',...spots.lift,'high',false),
 captain:point('captain','모래 선장 만나기',...spots.captain),
 outbound:point('outbound','빙하행 우편배 타기',...spots.captain),
 reply:point('reply','소담에게 답장 전하기',-3.65,.2),
 bread:point('bread','흰솔에게 밤빵 전하기',-5,-2,'ice'),
 mane:point('mane','서리갈기 만나기',3,-9,'ice'),
 mailbox:point('mailbox','눈꽃 우체통 열기',3,-19,'ice'),
 roof:glacier('roof','흰솔네 지붕 살피기',sheets[1],false),
 spire:glacier('spire','얼음 기둥 살피기',sheets[2],false),
 stamp:point('stamp','눈꽃 도장 찍기',3,-19,'ice'),
 moth:point('moth','날갯짓 소리 따라가기',3,-19,'ice'),
 home:point('home','귀환선 타기',2.4,12,'ice'),
 mound:glacier('mound','눈언덕 살펴보기',area,false),
 knot:glacier('knot','붉은 매듭 찾아보기',knot,false),
 seat:glacier('seat','첫눈 아래 자리 찾기',seat,false),
 bind:point('bind','루미라에게 수첩 보이기',0,50.4),
 field:gateAt(dock),
 fieldReturn:point('fieldReturn','별돛나루로 돌아가기',PORT.x,PORT.z,'field',false),
 free:point('free','자유 탐험',0,0,'dock',false)
};
const gangways=Object.fromEntries(Object.entries(BERTHS).map(([zone,b])=>[zone,point('letter','갑판에서 답장 받기',b.foot.x,b.foot.z,zone,zone!=='field')]));
// Every frame and the open atlas must refer to the very same walk target.
// In particular a fresh object on each return to the ship starves the worker.
const postgame=new WeakMap();
function message(at,reason,optional=false){
 if(!optional)return {main:at,reason};
 if(!postgame.has(at))postgame.set(at,{...at,optional:true});
 return {main:postgame.get(at),reason};
}
const gap=(p,q)=>(p.x-q.x)**2+(p.z-q.z)**2;
const blankNames={hill:'눈언덕',wind:'서리갈기의 바람길',winter:'나비가 눈을 뜬 곳',ridge:'바람고개',wheel:'붉은 물레',lake:'송사리를 본 호수',
 ...paperSites};
const isles={ice:'쌍봉 빙하',field:'별들판',dock:'별돛나루'};
const serviceLegs=Object.fromEntries(Object.entries(BERTHS).map(([zone,{foot}])=>[zone,{
 ...point('service',isles[zone]+'의 범선',foot.x,foot.z,zone,zone!=='field'),id:'service',
 clue:'범선이 '+isles[zone]+'에 닻을 내렸다. 갑판에서 별가루 통과 톱니, 돛줄, 도장을 미리 손볼 수 있다.'
}]));
export const shipLead=port=>serviceLegs[port]??serviceLegs.dock;
const spotFor=new WeakMap();
function blankAt(a){
 if(!spotFor.has(a))spotFor.set(a,(a.ice?glacier:coast)('page-'+a.id,blankNames[a.id],a,!['wind','water','lake','fire'].includes(a.id)));
 return spotFor.get(a);
}
function firstShore({p}){
 if(p.x>11&&!p.gliding&&p.z>7)return p.z>60?stops.east1:p.z>42?stops.east2:stops.east3;
 return p.kit||p.z<45?stops.village:stops.ridgeUp;
}
function repair(s){
 if(!s.arrived&&!s.mill.met){
   const goal=firstShore(s);
   return message(goal,goal===stops.ridgeUp?'구름 사이에서 본 빨간 물레가 여기서는 안 보인다. 금빛 깃발이 선 고개에 오르면 어디가 멎었는지 보일까?':
     goal===stops.village?'고개 너머, 폭포 아래서 붉은 물레만 멎어 있다. 가까이 가서 보고 싶다.':'물레까지 이어진 널판이 보인다. 동쪽 돌다리를 건너면 물에 들어가지 않고도 마을에 닿겠다.');
 }
 if(!s.mill.met)return message(stops.yeoul,'폭포는 쏟아지는데 물레의 여섯 날개는 꼼짝도 하지 않는다. 물레 아래 혼자 날개를 미는 아이가 보인다.');
 if(s.up)return message(running(s.mill)?stops.liftDown:stops.channel,record(s.mill));
 if(running(s.mill))return message(stops.captain,record(s.mill));
 return message(stops.liftUp,record(s.mill));
}
function winter(s){
 const {mail,found}=s;
 if(mail.bread===1&&(!s.crowned||!mail.replied||s.ice))return message(stops.bread,mail.replied?'답장 끝에 흰솔이 부탁한 밤빵 두 개. 식기 전에 가져다주자.':'소담이 내게 맡긴 밤빵은 아직 따뜻하다. 쌍봉 나루 왼편에서 관측 일지를 쓰는 흰솔을 찾아가자.');
 if(!s.won)return message(stops.mane,s.ice?'눈꽃 우체통으로 가는 길에 하얀 갈기가 솟아 있다. 저렇게 큰 아이가 왜 한 발짝도 움직이지 않을까?':'물목은 풀렸는데 밤새 물레까지 얼었다. 쌍봉에서 날씨를 적는 흰솔을 만나 봐야겠다. 선장이 다음 배에 자리를 비워 뒀다.');
 if(!mail.stamped){
   if(!found[0])return message(stops.mailbox,found.some(Boolean)?
     '흰솔의 답장 '+found.filter(Boolean).length+' / 3. 빨간 우체통 아래서 종이 한 귀퉁이가 펄럭인다.':
     '서리갈기가 비키자 세찬 바람이 불었다. 흰솔이 소담에게 쓴 답장 세 장이 흩어졌다. 빨간 우체통부터 살펴보자.');
   if(!found[1]||!found[2]){
     const roof=!found[1]&&(found[2]||gap(s.p,sheets[1])<=gap(s.p,sheets[2]));
     const why=roof?'눈이 지붕 위로 치솟는다. 하얀 종이 한 장도 함께 펄럭인다.':'가는 기둥 위에 종이가 보인다. 주변의 눈은 어느 쪽으로 날릴까?';
     return message(roof?stops.roof:stops.spire,'흰솔의 답장 '+found.filter(Boolean).length+' / 3. '+why);
   }
   return message(stops.stamp,'흰솔의 편지 세 장이 한 봉투에 모였다. 소담에게 가져가기 전에 쌍봉 우체통에서 눈꽃 도장을 찍자.');
 }
 if(!mail.replied)return message(stops.reply,s.crowned?'봄은 왔는데 흰솔의 답장은 아직 내 가방에 있다. 물레 맞은편 빵집에서 소담이 기다린다.':'도장을 찍자 서리갈기가 제자리로 돌아왔다. 흰솔의 답장을 들고 물레 맞은편 빵집의 소담에게 가자.');
 if(!s.crowned)return message(stops.moth,'소담의 오븐 곁에서 들었던 작은 날갯짓. 쌍봉 우체통에 새겨진 나비와 같은 소리다. 그 아이의 긴 한숨이 아직 끝나지 않았다.');
}
const memories=['바람이 불자 맨 앞장에 적은 내 물음이 떠올랐다.','두 번째 물음을 적은 곳이 여기서도 보일까?','마지막 장에는 다음 사람이 어떤 물음을 덧붙일까?'];
function finalPages(s){
 const last=s.last;
 if(last.flying){
   const g=last.gust(),ready=last.ready(s.p);
   const question=last.pages?.[last.step]?.text;
   return message(coast('gust',ready?'범선에 오르기':'루미라의 바람 '+(last.step+1)+' / 4',g,false),ready?
     '바람 넷이 범선을 여기까지 밀어 올렸다. 갑판에서 남은 불을 켜고 마지막 항로를 맞추면 소포를 별 너머로 보낼 수 있다.':
     question?memories[last.step]+'\n“'+question+'”':
     '소포를 묶은 흰 실 끝이 가볍게 나부낀다. 저 위에 내 범선이 기다린다.');
 }
 if(last.waiting)return message(stops.bind,'서로 다른 곳에서 적은 물음 셋이 한 권이 됐다. 바람고개에서 루미라가 흰 실을 뽑고 있다.');
 const here=last.blanks(s.ice),list=here.length?here:last.blanks(!s.ice);
 if(!list.length)return message(stops.bind,'바람고개에서 루미라를 찾아보자.');
 let closest=list[0];for(const item of list)if(gap(s.p,item)<gap(s.p,closest))closest=item;
 const stop=blankAt(closest);
 return message({...stop,name:'새 수첩 채우기 '+last.pages.length+' / 3',target:stop},
   '앞사람이 남겨 둔 빈 장처럼 나도 물음을 남기고 싶다. '+stop.name+'에서 흰 깃이 보인다. 다른 곳의 깃도 좋다.');
}

function horizon(s){
 const left=bookGates.find(g=>!s.cleared.includes(g.id));
 if(left){
   const count=bookGates.reduce((n,g)=>n+Number(s.cleared.includes(g.id)),0);
   return message(gateAt(left),count?
     '수첩의 물음과 같은 표지가 해안에 다섯 개 있다. 이제 구슬이 '+count+'개. 다섯이 모이면 쌍봉 서쪽의 잠긴 고리가 움직일까?':
     '봄바람이 수첩을 넘기자 사당에서 본 표지가 나타났다. 여섯 물음 중 다섯은 해안에 있다. 어느 문부터 열어도 좋겠다.');
 }
 if(!s.cleared.includes('strata'))return message(gateAt(gates[5]),'해안에서 모은 다섯 구슬이 한꺼번에 울렸다. 쌍봉 서쪽 시간의 문에 여섯째 물음이 기다린다.');
 if(!s.hill.opened)return message(stops.mound,'시간의 구슬 속에서 눈이 거꾸로 내린다. 쌍봉에서 눈보라가 그친 자리로 가 보자.');
 if(!s.hill.string)return message(stops.knot,'맨 위 흰 눈에 붉은 끈 끝이 보인다. 배에서 수첩을 묶고 있던 그 색이다.');
 if(!s.hill.done)return message(stops.seat,s.hill.bare?'첫눈 속에 드러난 둥근 자리. 이 끈을 그곳에 돌려놓으면 누가 묶었는지 알 수 있을까?':'붉은 매듭을 주웠다. 그 아래로 다른 날 내린 눈이 겹겹이 쌓여 있다. 첫눈은 어디에 남았을까?');
 if(!s.last.sent)return finalPages(s);
 const lost=gates.find(g=>!s.purified.has(g.id));
 if(lost)return message(gateAt(lost),'흰 소포가 떠났다. 먼 곳에서 돌아오는 편지에는 여섯 바람이 필요하다. '+lost.name+'의 여신은 아직 같은 순간에 갇혀 있다.',true);
 if(!s.letterRead){
   const home=gangways[s.berth]?s.berth:'dock';
   return message(gangways[home],isles[home]+'에 댄 내 범선에서 맑은 소리가 여섯 번 울렸다. 유리병 곁에 작은 산호색 돛이 보인다.',true);
 }
 return message(stops.free,'답장을 펼쳐 보았다. 이제 이 별 어디든 내 걸음으로 가도 좋다.',true);
}

function mainStory(s){
 if(!s.mill.sent)return repair(s);
 if(s.last.sent||s.last.flying)return horizon(s);
 return winter(s)??horizon(s);
}
const transfer={
 outbound:'물돌마을에서 모래 선장의 우편배를 타자.',
 home:'쌍봉 나루에서 귀환선을 타자.',
 fieldReturn:'별들판 나루에서 별돛나루로 돌아가자.',
 field:'별돛나루의 별들판 표지를 찾자.',
 liftDown:'승강기를 타고 선착장으로 내려가자.'
};
// The walking worker depends on a stable endpoint per leg. The little gold
// trail stops at the gangway, and never crosses water or gives a puzzle away.
export function itinerary(s,choice=null){
 const story=mainStory(s);
 // Keep the choice in the save while the final updrafts guide the flight.
 // It becomes active again as soon as the parcel has left the ship.
 const paused=story.main.key==='gust'?choice:null;
 if(paused)choice=null;
 let goal=story.main,reason=story.reason;
 const manual=!!choice,need=manual&&choice.id==='strata'&&bookGates.find(g=>!s.cleared.includes(g.id));
 if(need){
   goal=gateAt(need);
   reason='시간의 문은 해안 사당 다섯 곳에서 구슬을 얻으면 열린다. '+need.name+'에도 아직 물음이 남아 있다.';
 }else if(manual){
   goal=choice.id==='service'?choice:gateAt(choice);
   reason=choice.clue|| (choice.site?'직접 고른 관측경이다. 그때 본 풍경을 한 장 남겨 보고 싶다.':
     s.cleared.includes(choice.id)?s.purified.has(choice.id)?'여신이 자기 목소리를 되찾은 자리다. 다시 들어가도 구슬과 답장은 남는다.':
     '구슬은 이미 수첩에 있다. 그 사당에 돌아가면 아직 갇혀 있는 여신을 만날 수 있다.':
     choice===dock?'별나무가 자란 섬으로 가는 길이다. 나루에서 별들판으로 건너갈 수 있다.':
     choice.id==='ridge'?'바람고개 서쪽의 깃털 표지가 별들판의 서리 봉우리로 이어진다.':
     choice.id==='tern'?'별돛나루 서쪽에서 우편 검객과 겨룰 수 있다.':
     NOTES[choice.id]?.q?'“'+NOTES[choice.id].q+'”':
     '지도에서 직접 고른 곳이다. '+choice.place+'에서 '+choice.name+'의 표지를 찾아보자.');
 }
 let leg=goal;
 if(s.up&&goal.zone!=='high')leg=stops.liftDown;
 else if(s.wild&&goal.zone!=='field')leg=stops.fieldReturn;
 else if(s.ice&&goal.zone!=='ice')leg=stops.home;
 else if(!s.up&&!s.wild&&!s.ice){
   // Early explorers can finish shrines before the village or even the
   // first ridge. These are local legs of the same trail, not new pins.
   if(choice?.usesGlider&&s.p.kit===false)leg=stops.ridgeUp;
   else if(choice?.usesBracelet&&s.mill.met===false)leg=stops.yeoul;
   if(goal.zone==='field')leg=stops.field;
   if(goal.zone==='ice'){
     leg=s.mill.sent?stops.outbound:story.main;
     if(!s.mill.sent)reason='빙하행 우편배가 멈춰 있다. '+story.reason;
   }
 }
 if(!manual&&story.main.key==='free')leg=stops.free;
 const remote=leg!==goal;
 const trail=leg.walk&&leg.zone!=='field'&&leg.zone!=='high'?(leg.target??leg):null;
 return {main:story.main,goal,leg,reason,manual,remote,trail,paused};
}
export function whereNext(plan){
 const {reason,leg,goal,remote}=plan;
 if(!remote)return reason;
 return reason+'\n'+(transfer[leg.key]??'먼저 '+leg.name+'.')+' 그다음은 '+goal.name+'.';
}
