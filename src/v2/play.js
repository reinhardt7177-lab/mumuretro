import * as T from 'three';
import {buildKid,animateLimbs} from '../sphere/Character.js';
import {valley,lake} from './valley.js';
import {landscape} from './landscape.js';
import {breeze} from './breeze.js';
import {sunbreak} from './sunbreak.js';
import {residentDetail} from './model.js';
import {windrose} from './windrose.js';
import {landmarks} from './landmarks.js';
import {ground,clamp,smooth} from './ground.js';
import {explorer,advance,blocked} from './travel.js';
import {buildHarbour} from './harbour.js';
import {buildVillage} from './village.js';
import {controller} from './input.js';
import {V,palette} from './paint.js';

import {buildLaunch} from './launch.js';
import {buildRace,walkY} from './race.js';
import {crew} from './crew.js';
import {restore,running,operate,goal,spots,nearby,labels,record} from './mill.js';
import {duration,caption,frameShot,chimes} from './scenes.js';
import {aviator} from './aviator.js';
import {weatherTimber,contacts} from './finish.js';
import {dressQuay} from './quay.js';

import {buildGlacier} from './glacier.js';
import {residents} from './residents.js';
import {ferry,passageState,passage} from './ferry.js';
import {battleView} from './battle.js';
import {duel} from './duel.js';
import {warning} from './patterns.js';
import {names,jobs,conversation,letters,journal} from './letters.js';

import {journey,dock,ridge as featherTrail,canVisit,routes} from '../core/Journey.js';
import {shrinePaths} from './shrinePaths.js';
import {crossing} from './crossing.js';
const params=new URLSearchParams(location.search),practice=params.has('boss');
const book=journey({practice});
let data=book.coast;
const classic=!params.has('pilot');
const terrainReady=landscape();
// Overlap character downloads with building the port, before the first draw.
const navigatorReady=classic?import('./navigator.js'):null;
if(classic){
 document.body.classList.add('navigator');
 const style=document.createElement('link');
 style.rel='stylesheet';style.href='assets/v2/navigator.css';document.head.append(style);
}
if(practice)data={kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,glacier:true,cleared:[false,false,true],stamped:true};
const mill=restore(data),fx=chimes();
let up=mill.met&&data.arrived===true&&data.up===true,film=null;
const combat=duel(data,combatEvent),lettersState=letters(data,mill,combat.won);
combat.rehearsal=practice;
let ice=mill.sent&&data.glacier===true;
if(ice)up=false;
const $=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.08,480);
scene.background=new T.Color(0xb8efff);scene.fog=new T.FogExp2(0xb7e2ef,.0061);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const sun=new T.DirectionalLight(0xffedc3,2.08);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-31,right:31,top:31,bottom:-31,near:2,far:166});
sun.shadow.normalBias=.035;sun.shadow.bias=-.00019;
const ambient=new T.HemisphereLight(0xd7edff,0xffd6bb,1.45);
scene.add(sun,sun.target,ambient);
let dusk=0;
const evening=new T.Color(0x876bc9);
const town=new T.Group(),snow=new T.Group(),port=new T.Group();
scene.add(town,snow);town.add(port);
const harbour=buildHarbour(port),village=buildVillage(port);
windrose(port);
const frostSeal=windrose(snow,true);
const launch=buildLaunch(port),race=buildRace(port,mill),people=crew(port);
const quay=dressQuay(port);
const landscapeArt=await terrainReady;
const response=landscapeArt?.effects;
combat.patterns=response?.patterns;
const glacier=buildGlacier(snow,landscapeArt),ship=ferry(snow,launch),locals=residents(port,snow);
const iceBlocks=[...glacier.blocks,...locals.ice];
const adjustResidents=residentDetail(scene);
const battle=battleView(scene,combat,landscapeArt);
snow.traverse(o=>o.layers.enable(3));
weatherTimber(port);
port.traverse(obj=>obj.layers.enable(3));
sun.layers.enable(3);scene.children.find(o=>o.isHemisphereLight).layers.enable(3);
const blocks=[...harbour.blocks,...village.blocks,...launch.blocks,...people.blocks,...race.blocks,...quay.blocks,...locals.town,...locals.props];
const paths=practice?null:shrinePaths(port,snow,blocks,iceBlocks,book);
const sky=valley(town,blocks,landscapeArt),waves=lake(scene,renderer,camera,landscapeArt),land=landmarks(town,blocks,landscapeArt);
scene.add(sky);
sunbreak(town,landscapeArt);
const explorerModel=buildKid({jacket:0x648249,hasCap:false,scarf:0xff5319});
let avatar=explorerModel;
if(classic){
 const {navigatorPreview}=await navigatorReady;
 avatar=await navigatorPreview(explorerModel.userData.glider,landscapeArt)??explorerModel;
}
const gear=avatar.userData.sockets;
if(gear)breeze(avatar,landscapeArt);
avatar.scale.setScalar(gear?1.17:.94);
const animatePilot=gear?null:aviator(avatar);
const bracelet=new T.Group(),bands=palette(bracelet);
(gear?.band??avatar.userData.armR.userData.lower).add(bracelet);
for(const y of [-.24,-.156])bands.put('pole',0xffb538,0,y,0,.15,.027,.15);
bands.put('pole',0x2194ba,0,-.198,0,.141,.072,.141);
bands.put('rock',0x7bfbff,-.069,-.19,0,.075,.084,.089);
bands.finish(false);bracelet.visible=mill.met;
if(!gear){
 avatar.userData.scarfTail[0].position.x=.12;
 avatar.userData.scarfTail[0].scale.set(1.45,1.54,1.1);
}
scene.add(avatar);
const shade=contacts(scene,avatar,town);
const p=explorer();
let yaw=0,pitch=.22,clock=0,previous=0,notice='',until=0,arrived=ice||data.arrived===true;
const note=$('note'),music=new Audio();
music.preload='none';music.src='assets/audio/bgm/planet.mp3';
music.loop=true;music.volume=.19;
function save(){
 if(practice)return;
 const anchor=nearGate()?{x:p.x,z:p.z,yaw}:null;
 book.saveCoast({kit:p.kit,arrived,up,glacier:ice,anchor,...mill,...lettersState,...combat.save()});
}
function spawn(at){
 const kit=p.kit;
 Object.assign(p,explorer(),{kit});
 if(at==='ridge')Object.assign(p,{z:51,y:ground(0,51)});
 if(at==='village')Object.assign(p,{z:2.6,y:1.5});
 if(at==='glacier')Object.assign(p,{x:3,z:12,y:1.5});
 if(up)Object.assign(p,{x:3.65,z:-6.25,y:walkY});
 yaw=0;pitch=ice?.095:up?.41:.22;until=0;
}
p.kit=practice||book.glider;
spawn(ice?'glacier':arrived?'village':data.kit?'ridge':'harbour');
if(data.anchor&&!up&&paths){
 const {x,z,yaw:angle}=data.anchor;
 if([x,z,angle].every(Number.isFinite)&&paths.near({x,z,grounded:true},ice)){
   const y=ice?1.5:ground(x,z);
   if(!blocked(x,z,y,ice?iceBlocks:blocks)){Object.assign(p,{x,z,y});yaw=angle}
 }
}
function arena(){
 stopMoving();
 Object.assign(p,{x:3,y:1.5,z:-.35,face:Math.PI});
 yaw=0;pitch=.21;back=7;until=0;
}
function summon(){
 if(!ice||!lettersState.stamped||!combat.summon())return;
 arena();
}
function neighbour(){
 if(ship.aboard||!p.grounded||p.swim||up||combat.foe)return;
 if(ice){
   if(Math.hypot(p.x-3,p.z+19)<2.65)return {id:'mailbox'};
   if(Math.hypot(p.x-2.4,p.z-12)<3.6)return {id:'return'};
 }else if(!arrived)return;
 const near=(ice?locals.ice:locals.town).find(b=>Math.hypot(p.x-b.x,p.z-b.z)<2.61);
 if(near)return near;
 if(!ice){
   const at=nearby(mill,up,p);
   if(at==='captain'&&mill.sent)return {id:'captain'};
   if(at)return;
   if(mill.met&&Math.hypot(p.x-7,p.z-.85)<2.46)return {id:'yeoul'};
   if(!running(mill)&&Math.hypot(p.x-4.65,p.z-4.1)<1.91)return {id:'captain'};
 }
}
let speaker=null;
const chat=$('chat');
function closeChat(){
 chat.close();speaker=null;previous=0;controls.clear();
}
chat.addEventListener('cancel',e=>{e.preventDefault();closeChat()});
$('leave').onclick=closeChat;
function talk(person,page){
 controls.clear();
 const id=person.id;
 speaker=spots[id]?{id,x:spots[id][0],z:spots[id][1]}:person;
 const {text:line,choices}=page??conversation(id,lettersState,mill,combat.won);
 text('who',names[id]+'  ·  '+jobs[id]);text('words',line);
 $('answers').replaceChildren();
 for(const [label,key] of choices){
   const b=document.createElement('button');b.textContent=label;
   b.onclick=()=>choose(key);
   $('answers').append(b);
 }
 if(!chat.open)chat.showModal();
 $('answers').firstElementChild.focus({preventScroll:true});
}
function choose(key){
 if(key==='close'){closeChat();return}
 if(key==='summon'){closeChat();summon();return}
 if(key==='replay'){closeChat();beginFilm('captain','sail');return}
 if(key==='board'){
   closeChat();stopMoving();until=0;
   ship.board(ice);fx.start('ride');
   document.body.classList.add('sailing');
   return;
 }
 const replies={
   bread:'따뜻할 때 먹으라고 전해 줘. 쌍봉 나루 왼편에 두툼한 외투를 입은 아이야.',
   heal:'겉은 바삭하고 속은 따끈하지? 자, 이제 든든하겠다!',
   deliver:'아직 따뜻해! 저기 우체통에 소담에게 쓴 답장이 있어. 눈바람이 멎거든 부탁할게.',
   stamp:'도장을 찍자 나비 무늬가 반짝인다. 우체통을 다시 열면 루미라에게 도전할 수 있다. 편지는 소담에게 가져가자.',
   reply:'첫눈이 내가 뿌린 설탕 같다니! 다음 배엔 눈꽃 모양 과자를 실어야겠어.',
   boxTip:'두 폭포 사이에 빨간 우체통이 있어. 빙하의 눈꽃 도장은 거기서만 찍을 수 있대.',
   tip:'금빛 원이 붉은 테두리에 닿기 직전에 공격하면 돼. 어려우면 옆으로 피한 다음 빈틈을 노려 봐.'
 };
 if(key==='bread')lettersState.bread=1;
 if(key==='deliver')lettersState.bread=2;
 if(key==='stamp')lettersState.stamped=true;
 if(key==='reply')lettersState.replied=true;
 if(['heal','deliver','reply'].includes(key))combat.hp=5;
 if(['deliver','reply','stamp'].includes(key))fx.start('flow');
 save();talk(speaker,{text:replies[key],choices:[['이야기 마치기','close']]});
}
function disembark(){
 const destination=ship.arrived?!ship.returning:ship.returning;
 ship.aboard=false;document.body.classList.remove('sailing');
 ice=destination;up=false;arrived=true;stopMoving();
 spawn(ice?'glacier':'village');
 if(!ice)Object.assign(p,{x:3,z:2.3});
 save();say(ice?'쌍봉 빙하 도착 · 왼쪽에서 흰솔을 만날 수 있어요':'물돌마을에 돌아왔어요');
}
function combatEvent(event,e,artId){
 if(event==='hurt'||event==='victory')save();
 const heavy=event==='counter'||event==='victory'||event==='veil'||(artId==='sword'&&combat.combo===3);
 if(['hit','victory','counter','veil'].includes(event))battle.effect(e,artId,p,heavy);
 if(event==='dash')response?.contact(5,p.x,p.y,p.z);
 if(event==='hurt')response?.contact(3,p.x,p.y+1,p.z);
 if(event==='awaken')response?.contact(0,0,0,0);
 if(event==='victory'){
   say(e.royal?'루미라의 축복 · 별빛 훈장을 받았어요!':e.boss?'서리갈기가 물러갔다! 눈꽃 우체통으로 가 보자.':'방울이가 물러갔다! 생명 한 칸 회복',3.6);
 }
 if(event==='counter')say('반격 성공!',.72);
 fx.fight(event,heavy);
}
function art(id){
 if(!film&&!chat.open&&!note.open&&!ship.aboard)combat.attack(p,id);
}
const strike=()=>art('sword'),bow=()=>art('bow'),spell=()=>art('spell');
function dodge(){
 if(film||chat.open||note.open||ship.aboard)return;
 const {x,z}=controls.direction(yaw);
 combat.dodge(p,x,z);
}
function respawn(){
 response?.contact(0,0,0,0);
 combat.recover();stopMoving();
 if(practice){arena();return}
 if(ice)spawn('glacier');
 else if(p.x>12)Object.assign(p,{x:25,z:43,y:ground(25,43),face:0});
 else Object.assign(p,{x:0,z:79,y:ground(0,79),face:Math.PI});
 yaw=p.face===0?Math.PI:0;pitch=.22;
 save();say('숨을 고르고 다시 일어섰어요.');
}
function battleHud(){
 const foe=combat.foe;
 const active=!!foe&&combat.hp>0&&!film&&!ship.aboard;
 $('fight').hidden=!active;$('hurt').hidden=combat.hurt<=0;
 if(combat.hurt>0)$('hurt').style.opacity=reducedMotion.matches?.32:Math.min(1,combat.hurt*3.5);
 document.body.classList.toggle('battling',active);
 document.body.classList.toggle('trial',combat.trial||practice);
 if(!active)return;
 text('hearts','♥'.repeat(combat.hp)+'♡'.repeat(5-combat.hp));
 text('monster',foe.royal?'루미라 '+(foe.phase===2?'Ⅱ':'Ⅰ'):foe.name);
 $('enemy').max=foe.max;$('enemy').value=foe.hp;
 text('tell',!touching()&&combat.hurt>0?'맞았어요! K로 옆으로 피하기':
    foe.mode==='wind'?(foe.timer<.24?'지금 반격!':foe.radial?'큰 원 밖으로!':'붉은 원에서 피하기'):
    foe.mode==='rest'?'빈틈! 연속 공격':'거리를 좁혀 공격');
 if(foe.royal){
   text('tell',foe.mode==='wind'?(foe.radial?'충격파 · 회피!':'별똥별 · 회피!'):
     foe.storm?(combat.patterns?'백야의 나비춤':'별똥별 준비!'):foe.shield?'보호막 · 마법!':foe.air?'별화살 '+foe.feathers+'발로 착지':
     Math.hypot(p.x-foe.x,p.z-foe.z)>3.7?'다가가서 검 공격!':'빈틈! 검 3연타');
 }
 if(foe.pattern&&foe.mode==='wind'&&combat.hp){
   const counter=!foe.royal&&foe.timer<.24&&Math.hypot(p.x-foe.x,p.z-foe.z)<=3.7;
   text('tell',counter?'지금 반격!':warning(foe));
 }
 text('strike',touching()?'검':'J 달빛검');
 for(const [id,key,label] of [['bow','L ','별화살'],['spell','I ','마법']]){
   $(id).disabled=combat[id]>0;
   text(id,(touching()?'':key)+(combat[id]>.6?Math.ceil(combat[id])+'초':label));
 }
 text('dodge',(touching()?'':'K ')+'회피');
 $('dodge').disabled=combat.cool>0;
}
function touching(){return matchMedia('(pointer:coarse)').matches||innerWidth<761}
function waterHud(){
 text('place','우편배 · '+(ship.returning?'물돌마을행':'쌍봉 빙하행'));
 text('goal',ship.arrived?'나루 도착':ship.auto?'자동 운항 중':'항로 따라가기');
 const sailed=ship.returning?passage-ship.s:ship.s;
 text('metres',Math.round(100*sailed/passage)+'%');
 $('needle').style.transform='rotate('+(-ship.look)+'rad)';
 $('use').hidden=false;
 text('use',(touching()?'':'E　')+(ship.arrived?'배에서 내리기':ship.auto?'배 멈추기':'자동 운항'));
 text('hint',ship.auto||ship.arrived||sailed>.05?'':touching()?'자동 운항을 누르고 화면을 밀어 둘러보세요':'W 길게 · 빠른 운항   /   드래그 · 둘러보기');
}
function talkCamera(){
 if(!speaker||!Number.isFinite(speaker.x))return;
 const {x,z}=speaker;
 avatar.visible=false;
 const short=innerHeight<480;
 const side=speaker.id==='captain'?-1:1;
 camera.position.set(x+.68*side,3.16,z+side*(camera.aspect<.8?3.15:2.39));
 camera.lookAt(x,short?2.28:2.62,z);sky.position.copy(camera.position);
}

function nearGate(){
 if(up||film||combat.foe||!combat.hp||ship.aboard)return;
 return paths?.near(p,ice);
}
function tracked(){return !practice&&!up&&!combat.foe&&!ship.aboard&&book.waypoint}
function target(){
 if(combat.foe)return [combat.foe.x,combat.foe.z];
 const marker=tracked();
 if(marker&&marker.ice===ice)return [marker.x,marker.z];
 if(marker&&ice)return [2.4,12];
 if(ice){
   if(lettersState.stamped)return [2.4,12];
   if(lettersState.bread===1)return [-5,-2];
   return combat.won?[3,-19]:[3,-9];
 }
 if(arrived&&!up&&lettersState.stamped&&!lettersState.replied)return [-3.65,.2];
 if(arrived){
   if(!up&&p.x>4.15&&p.z>=.15&&mill.met&&!running(mill))return [3.55,1.16];
   return spots[goal(mill,up)];
 }
 if(p.x>11&&!p.gliding&&p.z>7){
   if(p.z>60)return [25,57];
   if(p.z>42)return [25,38];
   return [25,3];
 }
 return p.kit||p.z<45?[0,3]:[0,51];
}
function say(text,duration=3){notice=text;until=clock+duration}
function centre(){
 if(ship.aboard){ship.look=0;ship.pitch=.24;return}
 if(film)return;
 const [x,z]=target();
 yaw=Math.atan2(x-p.x,p.z-z);pitch=combat.foe?.43:up?.41:.22;
}
function showAtlas(){
 const atlas=$('atlas');
 atlas.hidden=practice;
 if(practice)return;
 const cleared=book.cleared,progress=book.progress;
 text('orbs','행성 지도  ·  사당 '+cleared.length+' / 6');
 const list=$('destinations');
 list.replaceChildren();
 const tiles=progress?.map?.seen;
 const explored=Array.isArray(tiles)&&tiles.length?Math.round(1000*tiles.filter(Boolean).length/tiles.length)/10:0;
 const found=Object.values(progress?.forage?.found??{}).filter(Boolean).length;
 const meals=progress?.kitchen?.made;
 text('logbook',book.ok?'별들판 지도 '+explored+'%  ·  채집 '+found+'종  ·  요리 '+(Array.isArray(meals)?meals.length:0)+'종':'저장할 수 없어요. 다른 탭과 브라우저 저장 공간을 확인하세요.');
 const trail=progress?.expedition?.trail;
 const feathers=[1,2,4].filter(mask=>mask&trail?.windNotes).length;
 const song=trail?.windSong?'바람종에 제비의 노래를 돌려줬어요.':'바람고개 서쪽의 금빛 날개에서 제비깃을 찾아보세요. '+feathers+' / 3';
 text('song',cleared.length===6?(progress.lab.sent?'별돛범선에서 소포를 보냈어요.':progress.lab.open?'별돛범선으로 돌아가 소포를 보내세요.':'별돛범선에서 항해 고리를 맞추고 소포를 보내세요.'):song);
 for(const g of routes){
   const btn=document.createElement('button'),name=document.createElement('strong'),place=document.createElement('span');
   const selected=book.waypoint===g,done=cleared.includes(g.id);
   name.textContent=(selected?'➤ ':done?'✓ ':'')+g.name;
   place.textContent=selected?'안내 끄기':!canVisit(g.id,cleared)&&!done?'사당 다섯 곳 필요':g.place;
   btn.append(name,place);
   btn.setAttribute('aria-pressed',String(selected));
   btn.onclick=()=>{
     book.track(selected?null:g.id);
     note.close();centre();
     if(!selected)say(g.ice&&!ice?'물돌마을에서 빙하행 우편배를 타세요':ice&&!g.ice?'귀환선을 타고 마을로 돌아가세요':g.place+' · '+g.name,4);
   };
   list.append(btn);
 }
 $('board').hidden=nearGate()!==dock;
}
function toggle(){
 if(film)return;
 if(note.open){note.close();return}
 controls.pause();
 text('errand','생명 '+combat.hp+' / 5  ·  '+(lettersState.stamped?'눈꽃 도장':lettersState.bread===1?'따뜻한 밤빵':lettersState.bread===2?'밤빵 배달 완료':'물돌마을 빵집에서 소담을 만나 보세요'));
 $('retreat').hidden=!combat.trial||practice;
 $('practice').hidden=!practice&&(!!combat.foe||ship.aboard);
 if(combat.crowned)text('errand',$('errand').textContent+' · 별빛 훈장');
 $('start').disabled=ice||ship.aboard||!!combat.foe;
 $('record').textContent=ship.aboard?'자동 운항을 누르거나 W를 길게 누르세요. 나루에 닿으면 내리기를 눌러요. 새로고침하면 출발했던 나루로 돌아갑니다.':mill.sent?journal(lettersState,ice,combat.won):mill.met?record(mill):
   arrived?'물돌마을에 도착했다. 붉은 물레 앞에서 여울을 만나자.':p.kit?'활공막을 챙겼다. 두 깃발 사이에서 마을을 향해 뛰어오르자.':'나루에서 금빛 깃발을 따라 고개로 가자. 오른쪽 들길은 돌다리로 이어진다.';
 if(combat.trial||practice)text('record','백야의 나비 루미라 · 별화살 두 발로 착지시키고 가까이서 검으로 공격하세요. 마법으로 보호막을 깨세요. '+(combat.patterns?'백야의 나비춤이 시작되면 초록 원 안에 머물다가 바닥이 붉어질 때 밖으로 피하세요.':'별똥별이 떨어지기 전에 붉은 원에서 벗어나세요.'));
 $('retry').disabled=!p.kit||$('start').disabled;
 showAtlas();note.showModal();note.scrollTop=0;
}
function stopMoving(){
 controls.clear();Object.assign(p,{vx:0,vy:0,vz:0,gliding:false,grounded:true});
}
function endFilm(){
 const {id}=film;
 if(id==='ride'){
   up=!up;Object.assign(p,{x:3.65,z:-6.25,y:up?walkY:1.5,face:up?Math.PI:0});
   yaw=up?0:Math.PI;pitch=up?.41:.25;
 }else if(id==='sail')operate(mill,'finish');
 else if(id==='meet'){yaw=0;pitch=.22}
 else if(id==='flow'||id==='freeze'){yaw=Math.PI;pitch=.41}
 else if(id==='fit'){yaw=0;pitch=.41}
 film=null;stopMoving();save();back=5;
 document.body.classList.remove('filming');$('film').hidden=true;
}
function action(){
 if(film){endFilm();return}
 if(ship.aboard){
   if(ship.arrived)disembark();else ship.auto=!ship.auto;
   return;
 }
 if(!combat.hp&&combat.trial){combat.recover();summon();return}
 if(practice&&!combat.trial){summon();return}
 if(combat.hp===0){respawn();return}
 if(combat.foe){strike();return}
 const gate=nearGate();
 if(gate){
   if(canVisit(gate.id,book.cleared))journeyPass.travel(gate.id);
   else toggle();
   return;
 }
 const person=neighbour();
 if(person){talk(person);return}
 if(!arrived||ice)return;
 const at=nearby(mill,up,p);
 beginFilm(at,operate(mill,at));
}
function beginFilm(at,id){
 if(!id)return;
 if(id==='locked'){say('수문 덮개가 닫혔어요. 물은 잘 흐르고 있어요.');return}
 stopMoving();until=0;
 if(id==='ride')Object.assign(p,{x:3.65,z:-6.25,face:0});
 else p.face=Math.atan2((up?6.6:spots[at][0])-p.x,spots[at][1]-p.z);
 bracelet.visible=mill.met;
 film={id,t:0};save();
 document.body.classList.add('filming');$('film').hidden=false;
 speak();fx.start(id);
}
function reset(){
 if(film)return;
 if(ship.aboard){ship.arrived=false;disembark();return}
 if(ice||combat.foe){respawn();return}
 controls.clear();up=false;spawn(p.kit?'ridge':'harbour');
 arrived=false;save();if(note.open)note.close();
}
const controls=controller({look(dx,dy){if(film)return;if(ship.aboard){ship.look+=dx;ship.pitch=clamp(ship.pitch+dy,.05,.81);return}yaw+=dx;pitch=clamp(pitch+dy,-.11,.91)},centre,toggle,action,reset,strike,dodge,bow,spell});
note.addEventListener('close',()=>{previous=0;document.activeElement?.blur()});
// React on contact, including a second finger while steering. Preserve
// keyboard and assistive clicks without repeating on pointer release.
$('dodge').onpointerdown=e=>{if(e.button===0)dodge()};
$('dodge').onclick=e=>{e.currentTarget.blur();if(e.detail===0)dodge()};
for(const [id,fn] of Object.entries({quest:centre,journal:toggle,close:toggle,resume:toggle,retry:reset,use:action,skip:action,strike,bow,spell,
 retreat:()=>{note.close();respawn()},
 fx:()=>{fx.toggle();text('fx',fx.muted?'효과음 켜기':'효과음 끄기')},
 start:()=>{controls.clear();up=false;spawn('harbour');arrived=false;save();note.close()},
 sound:async()=>{
  if(music.paused){try{await music.play()}catch{$('sound').textContent='재생 불가';return}}
  else music.pause();
  $('sound').textContent=music.paused?'음악 켜기':'음악 끄기';
 }}))$(id).onclick=e=>{e.currentTarget.blur();fn()};
function resize(){
 const width=innerWidth,height=innerHeight;
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2200000/(width*height))));
 renderer.setSize(width,height,false);camera.aspect=width/height;
 camera.fov=camera.aspect<.8?69:58;camera.updateProjectionMatrix();
}
resize();window.addEventListener('resize',resize);
const aim=V(0,0,0),sunOffset=V(-39,57,29);
let flying=0,back=5,battleZoom=0,duelFocus=0,aurora=0;
function follow(dt){
 const queen=combat.queen;
 const show=combat.patterns&&combat.trial&&combat.hp&&(queen.storm||queen.pattern===7&&queen.impact>0);
 aurora+=((show?1:0)-aurora)*(1-Math.exp(-(show?4.8:3.4)*dt));
 const wide=reducedMotion.matches?0:aurora;
 flying+=((p.gliding?1:0)-flying)*(1-Math.exp(-7*dt));
 battleZoom+=((combat.foe?1:0)-battleZoom)*(1-Math.exp(-6*dt));
 const fieldView=gear&&!practice&&!combat.trial&&!up?(1-battleZoom)*(1-flying):0;
 const close=combat.foe&&!combat.foe.air?smooth(7.2,2.6,Math.hypot(combat.foe.x-p.x,combat.foe.z-p.z)):0;
 duelFocus+=(close-duelFocus)*(1-Math.exp(-4*dt));
 const inset=duelFocus*(camera.aspect<.8?.36:innerHeight<420?.59:1.27);
 const sx=Math.sin(yaw),cz=Math.cos(yaw);
 const portrait=camera.aspect<.8;
 const ridge=smooth(66,54,p.z)*smooth(39,49,p.z)*smooth(12,4,Math.abs(p.x));
 const view=landscapeArt?.overlook(p.x,p.z,cz,camera.aspect,fieldView,flying);
 const far=(combat.trial||practice?2:0)+5.15+flying*2.05+2.74*battleZoom+(view?.[0]??3.43*fieldView)-inset+wide*(portrait?1.72:4.12);
 const rise=view?.[1]??(1.52+ridge*.46+.18*flying-.39*fieldView);
 const shoulder=view?.[2]??0;
 aim.set(p.x+cz*shoulder,p.y+rise+wide*(portrait?.41:1.12),p.z+sx*shoulder);
 const a=pitch+(view?.[3]??(flying*.115-.083*ridge-.13*smooth(73,91,p.z)))+battleZoom*Math.max(0,(combat.trial?.36:.53)-pitch);
 const rayX=-sx*Math.cos(a),rayZ=cz*Math.cos(a),rayY=Math.sin(a);
 let d=far+(portrait?.8:0);
 for(let r=.36;r<d;r+=.19){
   const x=aim.x+rayX*r,z=aim.z+rayZ*r,y=aim.y+rayY*r;
   if(blocked(x,z,y,ice?iceBlocks:blocks,.18)||!ice&&ground(x,z)>y-.18){d=Math.max(.32,r-.22);break}
 }
 back=Math.min(d,back+dt*9);d=back;
 camera.position.set(aim.x+rayX*d,aim.y+rayY*d,aim.z+rayZ*d);
 if(combat.foe){
   const dx=combat.foe.x-p.x,dz=combat.foe.z-p.z;
   if(innerHeight<300&&combat.trial)aim.y+=battleZoom*1.08;
   const weight=battleZoom*Math.min(.4,(combat.trial?3.8:1.59)/Math.max(.01,Math.hypot(dx,dz)));
   aim.x+=dx*weight;aim.z+=dz*weight;
 }
 const kick=response?.feedbackTick(dt,reducedMotion.matches)??0;
 aim.y+=.103*kick;aim.x+=cz*.057*kick;aim.z+=sx*.057*kick;
 // On a narrow screen frame the worker and the trough together without
 // rotating the movement axes or the heading of the compass.
 if(up&&portrait){
   const weight=smooth(-7.2,-9.5,p.z)*smooth(.81,.51,camera.aspect)*Math.abs(cz);
   aim.x+=Math.min(1.42,(6.5-p.x)*.48)*weight;
 }
 camera.lookAt(aim);sky.position.copy(camera.position);
 avatar.visible=d>1.22;
 sun.target.position.set(Math.round(p.x/3)*3,Math.round(p.y/3)*3,Math.round(p.z/3)*3-6);
 sun.position.copy(sun.target.position).add(sunOffset);
}
function text(id,v){if($(id).textContent!==v)$(id).textContent=v}
function speak(){
 const line=caption(film,up),i=line.indexOf('　');
 $('speech').hidden=!line;
 text('speaker',i>0?line.slice(0,i):'');
 text('line',line.slice(i+1));
}
function hud(){
 const [x,z]=target(),gap=Math.hypot(x-p.x,z-p.z);
 const place=ice?'쌍봉 빙하':up?'갈림 수문':p.swim?'비취 호수':p.gliding?'활공 중':p.z<=6&&p.x<20?'물돌마을':p.z>84?'별돛나루':
   p.x>16?'돌다리 들길':p.z<=56&&p.z>=44?'바람고개':'금빛 언덕';
 text('place',place);
 const tasks=labels(mill,up),next=goal(mill,up);
 const objective=ice?(lettersState.stamped?'나루로 돌아가기':lettersState.bread===1?'흰솔에게 밤빵 전하기':combat.won?'눈꽃 도장 찍기':'서리갈기 만나기'):
   lettersState.stamped&&!lettersState.replied?'소담에게 답장 전하기':'빙하행 우편배 타기';
 $('controls').lastElementChild.hidden=up;
 text('goal',combat.foe?'전투 중':arrived?(mill.sent&&!up?objective:tasks[next]):z===51?'바람고개 오르기':x===25?'돌다리 건너기':'물돌마을 찾기');
 $('needle').style.transform='rotate('+(Math.atan2(x-p.x,p.z-z)-yaw)+'rad)';
 text('metres',Math.round(gap)+'m');
 if(practice&&!combat.trial){
   text('place','쌍봉 빙하');text('goal',combat.crowned?'별빛 훈장 획득':'루미라 연습전');text('metres','');
   $('needle').style.transform='rotate('+(-yaw)+'rad)';
   $('use').hidden=false;text('use',(touching()?'':'E　')+(combat.crowned?'다시 도전':'루미라 깨우기'));
   text('hint','');$('leap').hidden=true;return;
 }
 const person=neighbour();
 const use=!ice&&arrived&&nearby(mill,up,p);
 $('use').hidden=!use&&!person&&combat.hp>0;
 if(use&&clock<until&&running(mill)&&use==='ice')$('use').hidden=true;
 if(!$('use').hidden)text('use',(touching()?'':'E　')+(!combat.hp?(combat.trial?'보스전 다시 도전':'다시 일어서기'):person?
    (person.id==='return'?'귀환선 타기':person.id==='mailbox'?'우체통 열기':names[person.id]+' · 대화'):tasks[use]));
 $('leap').hidden=up||!combat.hp;
 text('leap',p.gliding?'활공 중':p.kit?'점프↗':'점프');
 const ridge=p.kit&&p.z>44&&p.z<56&&Math.abs(p.x)<6;
 text('hint',!$('use').hidden?'':clock<until?notice:p.swim?'물가나 선착장 쪽으로 헤엄쳐 보세요':ridge&&p.grounded?'앞으로 달리며 점프를 길게 눌러 활공하세요':p.gliding?'방향 조작으로 착지점을 골라요':'');
 const marker=tracked(),gate=nearGate();
 if(marker&&marker.ice===ice)text('goal',marker.name);
 if(marker&&ice&&!marker.ice)text('goal','귀환선 타기');
 if(gate){
   text('place',gate.place);text('goal',gate.name);text('metres','');
   if(clock<until&&notice.startsWith('탐사 지역')){
     text('hint',notice);$('use').hidden=true;return;
   }
   text('hint','');$('use').hidden=false;
   const label=canVisit(gate.id,book.cleared)?gate.name+(gate===dock?'으로':gate===featherTrail?' 따라가기':' 입장'):book.cleared.includes(gate.id)?'완료 · 지도 보기':'사당 다섯 곳 필요';
   text('use',(touching()?'':'E　')+label);
 }
}
function simulate(dt){
 dt=response?.tempo(dt)??dt;
 const kit=p.kit;
 const input=controls.read(yaw,dt);
 if(combat.hp===0){
   combat.hurt=Math.max(0,combat.hurt-dt);
   animateLimbs(avatar,dt,false,false,{});return;
 }
 if(practice&&!combat.trial){
   avatar.position.set(p.x,p.y,p.z);avatar.rotation.y=p.face;
   animateLimbs(avatar,dt,false,false,{});return;
 }
 const before=combat.dash;
 if(!up)combat.update(p,ice,dt,ice?()=>1.5:ground,(x,z,y)=>blocked(x,z,y,ice?iceBlocks:blocks,.58));
 const dashing=before>0&&!!response;
 if(before>0){
   input.x=input.z=0;input.jump=false;
   const speed=dashing?(response.dashDistance(combat.dash)-response.dashDistance(before))/Math.max(dt,1e-7):14.7;
   p.vx=speed*combat.dx;p.vz=speed*combat.dz;
 }
 if(up){
   input.jump=false;
   advance(p,input,[],dt,walkY);
   p.x=clamp(p.x,p.z>-7.9?2.85:2.7,p.z>-7.9?4.45:4.86);
   p.z=clamp(p.z,-16.45,-5.74);
 }else if(ice)advance(p,input,iceBlocks,dt,1.5,true,dashing);
 else advance(p,input,blocks,dt,undefined,false,dashing);
 if(dashing&&!combat.dash)p.vx=p.vz=0;
 if(combat.trial){
   p.x=clamp(p.x,-2.7,8.7);p.z=clamp(p.z,-16.9,.4);
   const dx=p.x-3,dz=p.z+10,r=Math.hypot(dx,dz);
   if(r<1.48){p.x=3+dx*1.48/(r||1);p.z=-10+(r?dz/r:1)*1.48}
 }
 if(!kit&&p.kit){save();say('활공막을 챙겼어요! 점프를 길게 누르세요',2.5)}
 if(!ice&&!arrived&&p.grounded&&Math.abs(p.x)<19.99&&p.z<=5&&!p.swim){
   arrived=true;save();say('물돌마을 도착 · 나침반을 눌러 길을 확인하세요');
 }
 avatar.position.set(p.x,p.y,p.z);avatar.rotation.y=p.face;
 const speed=Math.hypot(p.vx,p.vz);
 animateLimbs(avatar,dt,!p.swim&&!combat.dash&&speed>.45,input.run,
   {airborne:!p.grounded,gliding:p.gliding,vy:p.vy,landing:p.land,
    speed:speed/avatar.scale.x,runBlend:input.run?1:0});
 if(gear)return;
 const tail=avatar.userData.scarfTail;
 tail[0].rotation.z=.96+.12*Math.sin(clock*4);
 tail[0].rotation.x+=.42;
 tail[1].rotation.x+=.13*Math.sin(clock*5);
 avatar.position.y+=avatar.userData.bob||0;
}
function tick(ms){
 if(journeyPass?.busy)return;
 if(note.open||document.hidden){previous=0;requestAnimationFrame(tick);return}
 const dt=previous?Math.min((ms-previous)/1000,.075):1/60;
 previous=ms;clock+=dt;
 if(film){
   const before=film.t;
   film.t+=dt;fx.update(film.id,before,film.t);
   if(film.t>=duration[film.id])endFilm();
 }
 if(film){
   if(film.id==='ride'){
     const u=smooth(.23,2.43,film.t);
     p.y=1.5+(walkY-1.5)*(up?1-u:u);
   }
   avatar.visible=film.id!=='meet'&&!(film.id==='sail'&&film.t<1.94);
   avatar.position.set(p.x,p.y,p.z);avatar.rotation.y=p.face;
   animateLimbs(avatar,dt,false,false,{});
   if(up&&film.id!=='ride'){
     const reach=smooth(0,.31,film.t)*smooth(1.85,1.18,film.t);
     if(gear)gear.reach(reach);
     else{
       avatar.userData.armR.rotation.x=-1.27*reach;
       avatar.userData.armR.userData.lower.rotation.x=-.56*reach;
     }
   }
   frameShot(camera,film,p);sky.position.copy(camera.position);
   sun.target.position.copy(camera.position).add(aim.set(0,-3,-7));
   sun.position.copy(sun.target.position).add(sunOffset);
   speak();
 }else if(ship.aboard){
   ship.advance(controls.read(0,dt),dt);
   animateLimbs(avatar,dt,false,false,{});
   waterHud();
 }else if(!chat.open){
   const n=Math.max(1,Math.ceil(dt*90));
   for(let i=0;i<n;i++)simulate(dt/n);
   follow(dt);hud();
 }
 const route=ship.aboard?passageState(ship.s):null;
 const snowy=route?.ice??ice;
 town.visible=!snowy;snow.visible=snowy;
 $('mist').style.opacity=route?.mist??0;
 scene.fog.color.setHex(snowy?0xc7dafe:0xaedcfa);
 scene.fog.density=snowy?.0051:.0055;
 dusk+=((combat.trial||practice&&!combat.crowned?1:0)-dusk)*(1-Math.exp(-dt*3));
 sky.material.uniforms.twilight.value=dusk;
 frostSeal.visible=dusk>.01;
 frostSeal.material.opacity=dusk*(.33+.043*Math.sin(clock*2.76));
 scene.fog.color.lerp(evening,dusk);
 scene.fog.density+=dusk*.019;
 sun.color.setHex(snowy?0xffedc3:0xffebbd).lerp(evening,dusk*.66);
 sun.intensity=(snowy?2.08:2.38)-.88*dusk-.47*aurora;
 ambient.intensity=(snowy?1.45:1.34)-.49*dusk-.26*aurora;
 if(snowy)glacier.update(clock);
 else people.update(clock,p,speaker?.id==='captain'?{id:'sail',t:.8}:speaker?.id==='yeoul'?{id:'meet',t:.8}:film,dt);
 locals.update(clock,p,speaker?.id,dt);
 if(speaker)talkCamera();
 shade(p,ship.aboard,ice);animatePilot?.(clock);
 const powered=race.update(clock,dt,film?.id==='ride'?p.y:up?walkY:1.5);
 fx.water(clock,p,mill.open&&!snowy,powered);
 village.update(clock,powered||film?.id==='meet'&&film.t<2.1);
 const sailing=route?route.hoist:film?.id==='sail'?film.t:mill.sent?12:-1;
 launch.update(clock,sailing,village.wheel.rotation.z);
 quay.update(sailing);
 if(snowy||route)ship.draw(clock,avatar,camera,p);
 if(route){
   sky.position.copy(camera.position);sun.target.position.copy(avatar.position);
   sun.position.copy(sun.target.position).add(sunOffset);
 }
 battle.update(p,snowy,clock,dt,avatar,ground,!ship.aboard&&!film&&!chat.open,yaw);
 avatar.userData.breeze?.(p,combat,dt,clock,reducedMotion.matches);
 battleHud();
 landscapeArt?.update(clock);
 adjustResidents(camera);
 waves(clock,!snowy&&p.z>69&&!film&&!route,p);
 if(!snowy){sky.userData.windField(clock,p);land(clock);harbour.update(clock)}
 paths?.update(clock,ice);
 renderer.render(scene,camera);
 requestAnimationFrame(tick);
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let playing=false;
const journeyPass=practice?null:crossing(book,{
 save,announce:say,
 pause(){stopMoving();playing=!music.paused;music.pause()},
 resume(){
   p.kit=book.glider;previous=0;controls.clear();save();
   if(playing)music.play().catch(()=>{});
   requestAnimationFrame(tick);
 }
});
$('board').onclick=()=>{if(nearGate()===dock){note.close();journeyPass.travel('lab')}};
if(practice){
 document.body.classList.add('rehearsal');
 arena();$('practice').href='./';text('practice','연습 끝내고 탐험으로');
}
if(!classic)$('practice').href=practice?'?pilot':'?pilot&boss';
tick(0);$('load').hidden=true;
if(book.inside)journeyPass.travel(book.door||'field',true);
else if(!practice&&!data.kit&&!arrived)say('왼쪽 나침반은 별들판으로, 언덕 위 돌문은 균형의 사당으로 이어져요.',6);
if(params.has('audit')){
 window.preview={p,ship,combat,lettersState,book,paths,get ice(){return ice},camera,scene,blocks,renderer,get yaw(){return yaw},get arrived(){return arrived},get complete(){return mill.sent},mill,get up(){return up},get film(){return film},wheel:village.wheel};
}
