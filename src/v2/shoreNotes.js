// Optional leads sit above a hand-placed pin without changing the pin.
// One fixed object per destination keeps the path worker from restarting.
import {order,paperSites,lever,marks,lode,steps,sites,bell} from './stir.js';
import {stations,nextHarborStop} from './fogHarbor.js';
import {crossing,lookout} from './windMail.js';
import {sites as chimes} from './bellTrail.js';

export const thirdLeaf=found=>found?
 '종이를 빛에 기울였다. 빈칸에 연필이 지나간 자국이 남아 있었다.':
 '세 번째 구슬이 울리자, 먼저 얻은 두 구슬이 서로 다른 소리로 대답했다.';

function lead(key,name,at,clue,dx=0,dz=0){
 return {key,id:'detour-'+key,name,x:at.x+dx,z:at.z+dz,ice:false,clue};
}
const footprints={
 balance:lead('balance','풀밭의 저울대',lever,'한쪽 끝이 바위에 깔렸다. 받침돌 옆에 발자국이 여러 개 남았다.',1.48,.6),
 shadow:lead('shadow','고갯마루에 남은 그림자',marks[0],'모자를 쓴 누군가가 돌에 새겨졌다. 해가 움직여도 그 사람은 그대로일까?',-1.22,-.4),
 sift:lead('sift','소리를 잃은 종',lode,'돌다리 남쪽, 종 옆의 검은 돌에 가느다란 수염이 돋았다.',-1,.6),
 // Stop on the pier, not on the steam column or inside the lake.
 water:{...lead('water','물안개가 피는 선착장',{x:2.2,z:4.4},'선착장 끝에서 호수를 보자. 물 아래서 같은 자리에 자꾸 기포가 올라온다.'),usesGlider:true,usesBracelet:true},
 fire:{...lead('fire','붉은 장막 곁 돌계단',steps[0],'불줄기 너머에서 모서리 하나가 반짝였다. 열기는 돌계단 위에서 흘러온다.',-1.35,.1),usesBracelet:true}
};
const opened=Object.fromEntries(['balance','shadow','sift','fire'].map(id=>[id,
 lead(id,'앞사람의 상자',sites[id].box,'장치가 움직이자 작은 상자가 드러났다. 누가 두고 갔을까?')]));
const high=lead('shadow','두 번째 돌판',marks[1],'고갯마루 건너편, 먼저 본 돌보다 높은 곳에 같은 모자가 보인다.',.05,-1.12);
const wing={...lead('shadow','호수 위의 날개',{x:5.5,z:45.5},'고개 끝에서 호수를 보자. 물 위엔 팔을 벌린 사람이 있다.'),usesGlider:true};
const bronze=lead('sift','추를 기다리는 종',bell,'쇳조각 넷이 손바닥 안에서 하나가 됐다. 처음 종을 본 자리가 어디였지?',-1.28,0);
const lip={...lead('fire','식어 가는 장막',{x:27.4,z:60},'위에서 흘러들던 불길이 끊겼다. 아래쪽 길을 다시 살펴보자.'),usesBracelet:true};
function current(id,places){
 if(!places.woken.has(id)||places.found.has(id))return null;
 if(id!=='water'&&places.opened(id))return opened[id];
 const {marks:lights,lode,forge}=places.state;
 if(id==='shadow'&&lights[0].lit)return lights[1].lit?wing:high;
 if(id==='sift'&&lode.held&&lode.got.every(Boolean))return bronze;
 if(id==='fire'&&!forge.open)return lip;
 return footprints[id];
}
const tori={
 bridge:lead('tori','돌다리의 제비연',crossing,'토리가 말한 제비연이다. 돌다리에서 호수 쪽 난간을 살펴보자.',.85,0),
 bell:lead('tori','나루 언덕의 바람종',chimes[0],'연실이 축 늘어졌다. 바람종이 있는 곳이라면 어디든 좋겠다.',-.85,0),
 porter:lead('tori','토리에게 돌아가기',{x:-2.6,z:-3.7},'물돌마을에서 소포를 안고 있는 토리에게 해 줄 이야기가 있다.'),
 cliff:lead('tori','벼랑 위 제비연',lookout,'바람고개 동쪽에서 연 꼬리가 살랑거린다. 얼레에 무언가 매달렸다.',-.8,0),
 note:lead('tori','돌다리의 얼레',crossing,'다리에서 연 꼬리가 살랑거린다. 얼레에 무언가 매달렸다.',.85,0)
};
const harbor={
 door:lead('fog','숲속 반달 돌문',stations.fogArch,'토리의 소포에 찍힌 반달. 솔숲과 호숫가 사이에 똑같은 자국이 있다고 했다.',0,1.65),
 friend:lead('fog','잔물에게 물어보기',{x:-9.55,z:3.2},'선장과 조각배를 탔던 아이는 여태 호숫가에 있다고 했다. 잔물에게 물어보자.'),
 oven:lead('fog','솔숲 아래 반달 가마',stations.oldOven,'서쪽 솔숲 비탈에 붉은 벽돌이 듬성듬성 드러났다.',1.82,0),
 well:lead('fog','솔숲 가장자리 청동 우물',stations.earWell,'가마에서 해 지는 쪽, 숲 가장자리의 푸른 물고기를 찾아보자.',1.68,.1),
 arch:lead('fog','안개나루의 돌문',stations.fogArch,'옛 돌길이 호수로 향한다. 가마와 우물에서 본 자국을 나란히 보자.',0,1.65),
 fisher:lead('fog','물가의 잔물',{x:-9.55,z:3.2},'나루에 불이 켜졌다. 호수를 바라보던 잔물에게 알려 주자.')
};
export function sideTrails({places,mail,fog,bells,saved,service=()=>null,letterRead=()=>false}){
 let recent=Array.isArray(saved?.recent)?saved.recent.filter(id=>places.woken.has(id)):[];
 const sync=()=>{recent=Array.from(new Set([...recent,...places.woken]))};
 sync();
 let key=saved?.key;
 const known=id=>{
   if(id==='service')return service();
   if(order.includes(id))return current(id,places);
   if(id==='tori'){
     const s=mail.state;
     if(s.stars||!s.asked&&!s.free)return null;
     if(!s.free)return tori.bridge;
     if(!bells.heard.size)return tori.bell;
     if(!s.route||s.read&&letterRead()&&!s.ink)return tori.porter;
     if(s.read&&!s.ink)return null;
     return s.route==='cliff'?tori.cliff:tori.note;
   }
   if(id==='fog'){
     const s=fog.state;
     if(s.home||!s.visited&&!s.heard.length&&!s.oven&&!s.well&&!s.lit)return null;
     return harbor[nextHarborStop(s)]??null;
   }
   return null;
 };
 if(!known(key))key=null;
 return {
   arrive(fresh){
     if(!fresh.length)return;
     recent=[...new Set([...fresh,...recent])];sync();
     // A new return offers a choice. A previously selected shrine is still pinned.
     if(places.woken.size===order.length)key=null;
   },
   get first(){return recent[0]},
   get active(){
     if(!key)return null;
     const target=known(key);
     if(!target)key=null;
     return target;
   },
   available(){return [...recent,'tori','fog'].map(known).filter(Boolean)},
   select(id){
     if(!known(id))return false;
     key=key===id?null:id;return true;
   },
   clear(){key=null},
   route(pin){return this.active??pin},
   save(){return {key:this.active?.key??null,recent:recent.slice()}}
 };
}
export const feather='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 22 17 8M6 19C3 12 8 4 21 3Q21 9 18 13l-4 1 2 1Q12 20 6 19Z"/></svg>';

// Build only when the journal opens. The leading clue stays one tap away.
// A row is a single large touch target, not nested "pin" and "open" buttons.
export function writeLeads(container,side,places,finale,select){
 const available=side.available(),active=side.active;
 const found=order.filter(id=>places.found.has(id));
 const third=places.woken.size===3;
 container.hidden=!available.length&&!found.length&&!third;
 container.replaceChildren();
 if(container.hidden)return;
 const el=(type,value,style)=>{
   const item=document.createElement(type);
   if(value)item.textContent=value;
   if(style)item.className=style;
   return item;
 };
 if(third)container.append(el('p',thirdLeaf(!!found.length),'thinLine'));
 function row(lead){
   const button=el('button',null,'lead');
   const action=lead===active?'선택 해제':'흔적 따라가기';
   button.type='button';button.dataset.lead=lead.key;
   button.setAttribute('aria-pressed',String(lead===active));
   button.append(el('strong',lead.name),el('span',action));
   button.onclick=()=>select(lead.key);
   return button;
 }
 if(available.length){
   const first=available.includes(active)?active:available[0];
   const head=el('div',first===active?'따라가는 곁길':'곁길 · 선택','marker');
   container.append(head,row(first));
   if(available.length>1){
     const rest=el('details');
     rest.append(el('summary','다른 곁길 '+(available.length-1)+'곳'));
     for(const q of available)if(q!==first)rest.append(row(q));
     container.append(rest);
   }
 }
 if(found.length){
   const line=el('div',null,'looseLeaf');
   line.innerHTML=feather;
   const open=finale.on&&finale.blanks(false).length;
   const left=found.filter(key=>!finale.pages.some(p=>p.at===key));
   line.append(el('span',open&&left.length?'흰 깃이 남은 곳 · '+left.map(id=>paperSites[id]).join(', '):
     '지운 답 '+found.length+' / 5 · '+(finale.sent?'다시 찾아본 자리':'종이를 주운 자리에 흰 깃을 그렸다.')));
   container.append(line);
 }
}
