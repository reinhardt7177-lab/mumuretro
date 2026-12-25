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
import {fieldwork,inherit,area as plain,land as meadowY,PORT,BERTH,TREE,FIRE,BELL} from './field.js';
import {RULES} from '../data/forage.js';
import {INGREDIENTS,RECIPES} from '../data/recipes.js';
import {explorer,advance,blocked} from './travel.js';
import {steed} from './steed.js';
import {steedView} from './steedView.js';
import {wardrobe,OUTFITS} from './wardrobe.js';
import {score,moodOf} from './score.js';
import {seeds,spots as hidden} from './seeds.js';
import {tidy,dimReflection} from './tidy.js';
import {pacer,thin,buried} from './pace.js';
import {seedsView} from './seedsView.js';
import {costume,rack} from './costume.js';
import {finisher} from './finisher.js';
import {moor,onDeck,hullBlocks,BERTHS} from './moor.js';
import {buildHarbour,course,aboard,helm,canvasAt,DECK} from './harbour.js';
import {buildVillage} from './village.js';
import {controller} from './input.js';
import {V,palette} from './paint.js';

import {buildLaunch} from './launch.js';
import {buildRace,walkY} from './race.js';
import {crew} from './crew.js';
import {restore,running,operate,errand,goal,spots,nearby,labels,record} from './mill.js';
import {frost} from './frost.js';
import {floes} from './floes.js';
import {gale,sheets} from './gale.js';
import {drift} from './drift.js';
import {spring} from './spring.js';
import {chapters,chapterAt,wetLetters,snowLetters,afterAll,erasedNotes,erasedAll,shoreTalk,layerNotes,hillLines,hillTalk,pageNotes,pageLines,wonder,lastLines} from './chapters.js';
import {farewell,spots as leaves,perch,gusts,PAGES,LENGTH} from './last.js';
import {lantern} from './lantern.js';
import {layers,area,seat,eras,BASE,H} from './layers.js';
import {outcrop} from './outcrop.js';
import {stir,sites,order,SUN} from './stir.js';
import {stirred} from './stirred.js';
import {duration,caption,frameShot,chimes,MORNING,CARD} from './scenes.js';
import {aviator} from './aviator.js';
import {weatherTimber,contacts} from './finish.js';
import {dressQuay} from './quay.js';

import {buildGlacier} from './glacier.js';
import {residents} from './residents.js';
import {ferry,passageState,passage} from './ferry.js';
import {battleView} from './battle.js';
import {SWING,duel,fence,aloft} from './duel.js';
import {warning} from './patterns.js';
import {names,jobs,conversation,letters,journal,memo} from './letters.js';

import {journey,dock,ridge as featherTrail,canVisit,routes,gates} from '../core/Journey.js';
import {shrinePaths} from './shrinePaths.js';
import {MARKS,markSvg} from '../data/marks.js';
import {SHRINE_COLORS} from '../data/shrineColors.js';
const params=new URLSearchParams(location.search),practice=params.has('boss');
// ?chapter=2, 3, 4, 5, 6 은 그 장 첫머리부터 해 보는 미리보기다. 저장은 읽지도 쓰지도 않는다.
const preview=practice?0:{2:2,3:3,4:4,5:5,6:6}[params.get('chapter')]??0;
// ?chapter=0은 새 여행의 첫 장면. 다른 장처럼 저장을 읽지도 쓰지도 않는다.
const blank={getItem:()=>null};
const book=journey(params.get('chapter')==='0'?{local:()=>blank,tab:()=>blank,practice:true}:{practice:practice||preview>0});
let data=book.coast;
// 제4장 미리보기에서는 사당 문 앞에서 E를 누르면 푼 것으로 친다. 해안이 바뀌는 모습을 바로 보기 위해서다.
// 제5장은 사당 여섯을 모두 풀고 나온 자리에서, 종장(6)은 눈언덕까지 읽고 마을로 돌아온 자리에서 시작한다.
const staged=preview>=5?gates.map(g=>g.id):[];
if(preview>=4)Object.defineProperty(book,'cleared',{get:()=>staged});
const classic=!params.has('pilot');
const terrainReady=landscape();
// Overlap character downloads with building the port, before the first draw.
const navigatorReady=classic?import('./navigator.js'):null;
if(classic){
 document.body.classList.add('navigator');
 const style=document.createElement('link');
 style.rel='stylesheet';style.href='assets/v2/navigator.css';document.head.append(style);
}
// 기록이 하나도 없는 새 여행만 우주 범선에서 시작한다. 도중에 닫았으면 범선에서 다시 연다.
const fresh=!practice&&!preview&&!book.inside&&!book.progress&&(!Object.keys(data).length||data.landed===false);
let landed=!fresh;
if(fresh)import('./starship.js').then(m=>m.prefetch()).catch(()=>{});
if(practice)data={kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,glacier:true,cleared:[false,false,true],stamped:true};
if(preview)data={kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,glacier:true,bread:1};
if(preview>=3)Object.assign(data,{bread:2,cleared:[false,false,true],sheets:[true,true,true],stamped:true,replied:true});
if(preview>=4)Object.assign(data,{crowned:true,glacier:preview===5});
if(preview>=5)Object.assign(data,{erased:[...order],stirred:[...order]});
if(preview===6)Object.assign(data,{hill:{seen:[...eras],string:2}});
const mill=restore(data),fx=chimes();
let up=mill.met&&data.arrived===true&&data.up===true,film=null;
const sown=seeds(data.seeds);
const combat=duel({...data,hearts:sown.hearts},combatEvent),lettersState=letters(data,mill,combat.won);
combat.rehearsal=practice;
let ice=mill.sent&&data.glacier===true;
// 별들판. 해안과 따로 있는 섬이라 처음 건너갈 때 짓는다.
const field=fieldwork(data.field??inherit(book.progress),{legends:()=>book.cleared.length===6});
let wild=false,fieldView=null,flight=null;
// 나루의 옷걸이와 어린 서리갈기.
const closet=wardrobe(data.outfit,()=>({stamped:lettersState.stamped,song:field.song,crowned:combat.crowned}));
const pony=steed(data.steed,{ready:()=>lettersState.replied&&!practice});
let hung=Number.isInteger(data.hung)?data.hung:1,saddle=0;
const walls=()=>wild?field.blocks:ice?iceBlocks:blocks,floorAt=(x,z)=>wild?meadowY(x,z):ice?1.5:ground(x,z);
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
let dusk=0,hush=0,night=false,sat=false;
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
const places=stir(blocks,()=>book.cleared,data.erased,stirEvent);
// 사당 안에서 창을 닫았다면 해안이 바뀌는 장면을 아직 못 본 것이다. 예전 저장에는 이 칸이 없어 조용히 지나간다.
const unseen=places.wake().filter(id=>data.stirred&&!data.stirred.includes(id));
const thaw=frost(blocks,data.posts,places.vents),lakeside=new T.Group(),drawFloes=floes(lakeside,thaw);
port.add(lakeside);lakeside.traverse(o=>o.layers.enable(3));
const drawStir=stirred(port,places);
const paths=practice?null:shrinePaths(port,snow,blocks,iceBlocks,book);
const blizzard=gale(iceBlocks,data.sheets,()=>thaw.limit),drawDrift=drift(snow,blizzard),bloom=spring(snow,iceBlocks);
// 여섯째 사당을 푼 뒤에 솟는 눈언덕.
const hill=layers(iceBlocks,data.hill),drawHill=outcrop(snow,hill);
// 새 수첩과 마지막 활공.
const last=farewell(data.last,()=>({...tale(),found:places.found}),n=>{fx.rise(n-1);say(n<gusts.length-1?lastLines.gust:lastLines.top,3.6)});
combat.shelter=q=>blizzard.lee(q.x,q.z,q.y);combat.brace=blizzard.ram;
// 서리갈기와 맞설 때는 어디로 물러서든 벽이 그쪽을 막아선다.
const facing=()=>ice&&combat.foe?.id===2?{...p,foe:combat.foe,face:Math.atan2(combat.foe.x-p.x,combat.foe.z-p.z)}:p;
snow.traverse(o=>o.layers.enable(3));
const windy=()=>ice&&!practice&&combat.won&&!lettersState.stamped;
// 도장을 찍은 뒤의 서리갈기. 바람을 등지고 우체통 옆에 앉는다.
function settle(){
 const at={x:-4.2,z:-18.9};
 combat.foes[2].calm=at;iceBlocks.push({...at,w:2.1,d:1.9,h:5.8});
}
if(lettersState.stamped&&!practice)settle();
const sky=valley(town,blocks,landscapeArt),waves=lake(scene,renderer,camera,landscapeArt,sky.material.uniforms.twilight),land=landmarks(town,blocks,landscapeArt);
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
const outfit=costume(avatar);outfit.wear(closet.worn.id);
const ponyView=steedView(scene),sprouts=seedsView(scene,sown),drawRack=rack(port,ground),finish=finisher(scene);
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
const drawLast=lantern(port,snow,avatar,last,camera);
const shade=contacts(scene,avatar,town);
const p=explorer();
let yaw=0,pitch=.22,clock=0,previous=0,notice='',until=0,arrived=ice||data.arrived===true;
let cast=0,shown=-1,cardUntil=0,cue=null,remark='',remarkUntil=0;
const note=$('note'),MUSIC_KEY='mumuplanet.audio.music.v1',music=score(()=>fx.device);
try{music.on=localStorage.getItem(MUSIC_KEY)!=='off'}catch{}
// 사당은 해안과 같은 엔진에서 열린다. 여섯 곳의 규칙은 temple.js가 돌리고 여기서는 화면과 조작만 잇는다.
let temple=null,pressed={};
const TOUCH_KEYS=/(^|· |\/ )[EQR] (— )?/g;
const loadTemple=()=>temples??=import('./temple.js').then(async m=>{await m.prefetch();return m.temples({renderer,camera,sky,art:landscapeArt,book,avatar,say,
 onLeave(from,done){
   temple=null;document.body.classList.remove('inside');text('start','나루로');
   flight={mist:1,landed:true};previous=0;resize();book.returnHome();stopMoving();
   const gate=gates.find(g=>g.id===from),side=Math.sign(p.x-gate.x)||1;
   if(Math.hypot(p.x-gate.x,p.z-gate.z)<.4)p.x+=side;
   save();rouse();
 },
 openChat})}).catch(error=>{temples=null;throw error});
let temples=null;
function openChat(who,line,label,next){
 if(who===null){shutChat();return}
 controls.clear();text('who',who);text('words',line);
 const b=document.createElement('button');b.textContent=label;b.onclick=next;$('answers').replaceChildren(b);
 if(!chat.open)chat.showModal();
 b.focus({preventScroll:true});
}
async function visit(id){
 if(flight||film||temple)return;
 stopMoving();Object.assign(combat,{swing:0,cast:0,dash:0,hurt:0});flight={mist:0,landed:false};fx.start('ride');
 const begun=clock;
 try{
   const place=await loadTemple();
   while(clock-begun<.42)await new Promise(requestAnimationFrame);
   place.sound(!fx.muted);
   await place.enter(id);book.enter(id);
   temple=place;document.body.classList.add('inside');text('start','사당 밖으로');
 }catch(error){
   console.error('사당',error);if(!temples||!(await temples.catch(()=>0)))temples=null;if(book.inside)book.returnHome();
   say('사당 문이 열리지 않았어요. 연결을 확인하고 다시 해 보세요.',6);
 }
 previous=0;pressed={};flight.landed=true;
}
function stepTemple(dt){
 const move=controls.read(0,dt),n=Math.max(1,Math.ceil(dt*60)),now=pressed;pressed={};
 for(let i=0;i<n&&temple;i++)temple.step(dt/n,{x:-move.x,y:-move.z,run:move.run,jump:i===0&&move.jump,...(i===0?now:{})});
}
function templeHud(){
 const {prompt,power}=temple,offer=prompt?.startsWith('E —')&&!chat.open;
 const words=touching()?prompt?.replace(TOUCH_KEYS,'$1'):prompt;
 text('place',temple.name);text('goal',temple.goal);text('metres','');
 $('needle').style.transform='rotate('+temple.actor.camYaw+'rad)';
 $('use').hidden=!offer;
 // 단추에는 지금 할 일 하나만 적는다. 나머지 설명은 안내 줄로 보낸다.
 const [act,...rest]=(words||'').split(' · ');
 if(offer)text('use',(touching()?'':'E　')+act.replace(/^E — /,''));
 $('leap').hidden=!!temple.flying;text('leap','점프');
 $('frost').hidden=$('cool').hidden=$('undo').hidden=!power;$('frost').disabled=false;
 text('frost',(touching()?'':'Q　')+'데우기');text('cool',(touching()?'':'R　')+'식히기');
 const more=offer?rest.join(' · '):words||'';
 const line=clock<until?notice:more;
 $('hint').classList.toggle('over',!!line&&offer);text('hint',chat.open?'':line);
 if(!temple.ship)return;
 // 범선의 짧은 장면은 해안의 장면과 같은 자막 창을 쓴다. 수첩은 소포를 연 뒤에야 생긴다.
 document.body.classList.toggle('filming',!!temple.film);$('film').hidden=!temple.film;
 document.body.classList.toggle('logged',temple.state.book);
 $('speech').hidden=!temple.line;text('speaker','');text('line',temple.line);
}
const chime={crank:()=>fx.start('set'),land:()=>fx.start('snap'),open:()=>fx.start('freeze'),click:()=>fx.start('set'),route:()=>fx.start('stir'),sail:()=>fx.start('ride'),ring:()=>fx.start('stir'),bump:()=>fx.start('snap')};
// 범선을 못 불러와도 여행은 시작된다. 그때는 나루에 선 채로 연다.
async function voyageOut(gentle){
 try{
   const {starship}=await import('./starship.js');
   return cabin=await starship({gentle,renderer,camera,avatar,openChat,ring:(id,n)=>chime[id]?.(n),tell:text=>say(text,3.4),keep:save,
     onWake:()=>say(touching()?'왼쪽 스틱으로 걷고, 화면을 밀어 하늘을 둘러보세요':'WASD로 걷고, 화면을 끌어 하늘을 둘러보세요',8),
     onLeave(to){
       temple=null;document.body.classList.remove('inside','starship','logged','filming');text('start','나루로');
       previous=0;until=0;resize();stopMoving();
       if(to){comeDown(to);return}
       flight={mist:1,landed:true};landed=true;save();arrive();
     }});
 }catch(error){console.error('우주 범선',error);return null}
}
// 결말에서 소포가 닿을 다른 범선. 받는 동안 화면이 잠깐씩 멎으므로 마지막 장을 적는 대화창이 떠 있을 때 준비한다. 못 받으면 나루에서 맺는다.
let faraway=null,others=null;
function callOthers(){others??=(cabin?cabin.ready(true).then(()=>cabin):voyageOut(true)).then(async ship=>{await ship?.rehearse();faraway=ship;if(!ship)others=null}).catch(error=>{others=null;console.error('다른 범선',error)})}
let craft=null,cabin=null,bulk=[];
// 범선은 마지막에 내려앉은 자리에 떠 있다.
let berth=BERTHS[data.berth]&&(data.berth!=='ice'||mill.sent)?data.berth:'dock';
const beside=()=>(wild?'field':ice?'ice':'dock')===berth,shore={dock:blocks,field:field.blocks,ice:iceBlocks};
// 우편배로 가 본 곳에만 범선도 내려앉는다.
const cabinFor=()=>({cleared:book.cleared,at:berth,ports:['dock','field',...(mill.sent?['ice']:[])]});
function anchor(at=berth){
 berth=at;
 for(const list of Object.values(shore))for(let i=list.length;i--;)if(bulk.includes(list[i]))list.splice(i,1);
 bulk=hullBlocks(BERTHS[at]);shore[at].push(...bulk);
}
function take(ship){craft=ship;scene.add(ship.root);anchor()}
function alongside(at=berth){const {step}=BERTHS[at];Object.assign(p,{...step,y:{field:meadowY(step.x,step.z),ice:1.5}[at]??1.76,face:Math.PI,vx:0,vy:0,vz:0,grounded:true,swim:false,gliding:false});yaw=0}
// 널판을 건너 범선에 오른다. 떠오르는 동안 갑판을 준비한다.
// 내 범선 엔진의 숫자. 여행마다 다르고, 별에 내린 뒤에도 갑판에 그대로 남는다.
let numbers=data.deck?.set;
let deckReady=null;
function board(){
 if(flight||film||temple||!craft)return;
 if(pony.riding)pony.dismount(p,()=>false);
 deckReady=cabin?cabin.ready().then(()=>cabin):voyageOut();
 alongside();save();play('rise',{at:berth});
}
async function toStars(){
 alongside();flight={mist:1,landed:false};
 try{
   const deck=await deckReady;if(!deck)throw Error('갑판을 준비하지 못했다');
   deck.enter(cabinFor(),{set:numbers});numbers=deck.state.set;temple=deck;save();
   document.body.classList.add('inside','starship');text('start','별로 내려가기');
   say('점화 손잡이를 당기면 다시 떠나요',5);
 }catch(error){console.error('우주 범선',error);say('범선이 떠오르지 않았어요. 연결을 확인하고 다시 해 보세요.',6)}
 previous=0;pressed={};flight.landed=true;
}
async function comeDown(to){
 flight=film=null;up=false;ice=to==='ice';arrived=true;anchor(to);const over=crossOver(to==='field','berth');if(flight)flight.mist=1;
 await over;if(!wild&&to==='field')anchor('dock');alongside();play('touch',{at:berth});
}
// 하던 여행에도 범선은 나루 옆에 떠 있다. 나중에 받아 와서, 눈앞에서 불쑥 나타나지 않게 안 볼 때 놓는다.
async function moorLater(){
 const ship=await moor();await renderer.compileAsync(ship.root,camera,scene);
 const {x,z}=BERTHS[berth],at=new T.Vector3(x,6,z);
 const timer=setInterval(()=>{
   const to=at.clone().sub(camera.position),far=to.length(),ahead=to.normalize().dot(camera.getWorldDirection(new T.Vector3()));
   if(beside()&&!temple&&(far<14||far<110&&ahead>(far<30?-.3:.2)))return;
   clearInterval(timer);take(ship);
 },400);
}
function ashore(){alongside('dock');pitch=.25;say('소포의 주인을 찾으러! 금빛 깃발을 따라가세요',6)}
// 범선이 별에 내려앉는 장면. 범선을 못 받았으면 나루에서 바로 시작한다.
function arrive(){if(!craft){ashore();return}film={id:'dawn',t:0};document.body.classList.add('filming');$('film').hidden=false;speak()}
const afloat=()=>['dawn','touch','rise'].includes(film?.id)?film:null;
function openLog(){
 if(!temple.state.book||temple.film||chat.open)return;
 controls.pause();const log=temple.log();
 text('volume','낡은 수첩');text('title',log.title);note.querySelector('.question').textContent=log.ask;
 $('lane').replaceChildren(...log.pages.map(([tag,line])=>Object.assign(document.createElement(tag),{textContent:line})));
 note.showModal();note.scrollTop=0;
}
function save(){
 if(practice)return;
 const anchor=nearGate()?{x:p.x,z:p.z,yaw}:null;
 book.saveCoast({landed,berth,deck:landed?numbers&&{set:numbers}:cabin?.state,aboard:landed&&!!temple?.ship,kit:p.kit,arrived,up,glacier:ice,anchor,posts:[...thaw.found],sheets:[...blizzard.found],erased:[...places.found],stirred:[...places.woken],hill:hill.save(),last:last.save(),outfit:closet.save(),steed:pony.save(),hung,seeds:sown.save(),field:{...field.save(),here:wild},...mill,...lettersState,...combat.save()});
}
function spawn(at){
 const kit=p.kit;
 Object.assign(p,explorer(),{kit});
 if(at==='ridge')Object.assign(p,{z:51,y:ground(0,51)});
 if(at==='village')Object.assign(p,{z:2.6,y:1.5});
 if(at==='field')Object.assign(p,{x:PORT.x,z:PORT.z-1.6,y:meadowY(PORT.x,PORT.z)});
 if(at==='peak'){const top=field.sites.find(s=>s.kind==='icebloom');Object.assign(p,{x:top.x+2.2,z:top.z+2.6,y:meadowY(top.x+2.2,top.z+2.6),face:.45})}
 if(at==='dock')Object.assign(p,{x:1.3,z:93.4,y:1.76});
 if(at==='glacier')Object.assign(p,{x:3,z:12,y:1.5,kit:true});
 if(up)Object.assign(p,{x:3.65,z:-6.25,y:walkY});
 yaw=0;pitch=ice?.095:up?.41:.22;until=0;
}
p.kit=practice||preview>0||book.glider;
spawn(ice?'glacier':preview===4?'harbour':arrived?'village':data.kit?'ridge':'harbour');
if(data.anchor&&!up&&paths){
 const {x,z,yaw:angle}=data.anchor;
 if([x,z,angle].every(Number.isFinite)&&paths.near({x,z,grounded:true},ice)){
   const y=ice?1.5:ground(x,z);
   if(!blocked(x,z,y,ice?iceBlocks:blocks)){Object.assign(p,{x,z,y});yaw=angle}
 }
}
function arena(){
 stopMoving();blizzard.clear();
 Object.assign(p,{x:3,y:1.5,z:-.35,face:Math.PI});
 yaw=0;pitch=.21;back=7;until=0;
}
// half: 둘째 고비에서 쓰러졌으면 거기서부터 이어서 한다.
function summon(half=false){
 if(!ice||!lettersState.stamped||!combat.summon(half))return;
 arena();
}
function approach(){
 if(!ice||!lettersState.stamped)return;
 combat.recover();combat.queen.calm='sleep';arena();play('moth');
}
function neighbour(){
 if(craft&&arrived&&beside()&&p.grounded&&!combat.foe&&!flight&&!ship.aboard&&Math.hypot(p.x-BERTHS[berth].foot.x,p.z-BERTHS[berth].foot.z)<1.9)return {id:'board',label:'우주 범선에 오르기'};
 if(wild){
   if(ship.aboard||!p.grounded||flight)return;
   if(Math.hypot(p.x-PORT.x,p.z-PORT.z)<2.2)return {id:'homeward',label:'별돛나루로 돌아가기'};
   if(Math.hypot(p.x-BERTH.x,p.z-BERTH.z)<2.4)return {id:'homeward',label:'배 타고 별돛나루로'};
   return combat.foe?undefined:field.near(p)??petting();
 }
 const leaf=!ship.aboard&&!up&&!combat.foe&&last.near(p,ice);
 if(leaf)return leaf;
 if(ship.aboard||!p.grounded||p.swim||up||combat.foe)return;
 if(ice){
   const at=hill.near(p);
   if(at)return {id:'hill',at,label:at==='string'?'끈 줍기':['돌 만져 보기','끈 내려놓기','앉기'][hill.string]};
   if(Math.hypot(p.x-3,p.z+19)<2.65&&p.y<2)return {id:'mailbox'};
   const {calm}=combat.foes[2];
   if(calm&&Math.hypot(p.x-calm.x,p.z-calm.z)<2.8)return {id:'mane'};
   if(Math.hypot(p.x-2.4,p.z-12)<3.6)return {id:'return'};
 }else{
   const found=places.near(p);
   if(found)return found;
   const i=mill.met?thaw.near(p):-1;
   if(i>=0)return {id:'reply',i};
   const coat=closet.near(p);
   if(coat)return {id:'coat',coat,label:coat.name+' 입기'};
   const pet=petting();
   if(pet)return pet;
   if(!arrived)return;
   if(helm(p))return {id:'helm',label:'배 띄우기 · 별들판으로'};
 }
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
// 나루의 나침반은 여행자를 별들판으로 데려간다. 안개가 화면을 덮은 동안 섬을 짓는다.
// 처음 오갈 때는 배를 타고 간다. 다음부터는 바로 건넌다.
const sailed=new Set();
// fly: 갑판에서 직접 띄우면 언제나 난다.
function embark(fly=false){
 if(flight||film)return;
 if(!fly&&sailed.has('cross')){crossOver(true,'field');return}
 sailed.add('cross');packed??=packField();play('cross');
}
async function crossOver(out,at){
 if(flight||film)return;
 stopMoving();Object.assign(combat,{swing:0,cast:0,dash:0,hurt:0});flight={mist:0,landed:false};fx.start('ride');
 const begun=clock;
 try{
   if(out&&!fieldView){
     const [{buildField,fieldModels}]=await Promise.all([import('./fieldscape.js'),new Promise(done=>setTimeout(done,420))]);
     const models=await fieldModels();
     fieldView=buildField(scene,field,landscapeArt,models);tidy(scene);specks.add(fieldView.root,meadowY);
     fieldView.update(clock,0,p);
     // 셰이더를 미리 준비해 안개가 걷히는 순간 멈칫하지 않게 한다.
     town.visible=false;await renderer.compileAsync(scene,camera);
   }else while(clock-begun<.42)await new Promise(requestAnimationFrame);
   wild=out;spawn(at);save();
   if(out)announceField();
   else if(at==='dock'&&!sailed.has('home')){sailed.add('home');play('home')}
 }catch(error){
   console.error('별들판',error);say('별들판으로 가는 길이 열리지 않았어요. 연결을 확인하고 다시 해 보세요.',6);
 }
 previous=0;flight.landed=true;
}
let greeted=false,packed=null,building=null;
const packField=()=>import('./fieldscape.js').then(m=>m.fieldModels()).catch(()=>{packed=null});
function announceField(){
 if(!greeted){
   $('chapter').firstElementChild.textContent='별돛나루 건너';$('chapter').lastElementChild.textContent='별들판';
   cardUntil=clock+4.8;greeted=true;
 }
}
const regions=[[PORT,6,'별들판 나루'],[TREE,9,'별나무 아래'],[{x:-33,z:-31},16,'서리 봉우리'],[{x:37,z:-3},13,'이끼 골'],[{x:13,z:-59},11,'별 떨어진 자리']];
const whereabouts=()=>p.gliding?'활공 중':regions.find(([q,r])=>Math.hypot(p.x-q.x,p.z-q.z)<r)?.[2]??'별들판';
// 아직 못 해 본 것 가운데 하나만 가리킨다. 자리는 알려도 무엇이 맞는지는 알리지 않는다.
function aimAt(){
 const close=list=>list.sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0];
 const names={fruit:'열매나무',mushroom:'버섯 그늘',herb:'향풀밭',salt:'소금 바위',meat:'발자국 난 자리'};
 const waiting=field.sites.find(s=>s.trap?.done);
 if(waiting)return {...waiting.trap,name:'내려앉은 상자 들어 보기'};
 const fresh=close(field.sites.filter(s=>names[s.kind]&&!field.found.has(s.kind)&&(s.kind!=='meat'||field.found.size>3)));
 if(fresh)return {x:fresh.x,z:fresh.z,name:names[fresh.kind]+' 살펴보기'};
 if(!field.made.size)return {...FIRE,name:'모닥불에서 요리해 보기'};
 if(p.kit&&field.feathers<7)return {...field.feathersLeft[0],name:'떠 있는 제비깃 잡기'};
 if(!field.song&&field.feathers===7)return {...BELL,name:'바람종에 깃털 걸기'};
 return {...PORT,name:'별들판 둘러보기'};
}
function gather(thing){
 p.face=Math.atan2((thing.dish??thing.plate??thing.site?.trap??thing.site??(thing.id==='bell'?BELL:FIRE)).x+(thing.pick?.x??0)-p.x,(thing.dish??thing.plate??thing.site?.trap??thing.site??(thing.id==='bell'?BELL:FIRE)).z+(thing.pick?.z??0)-p.z);
 const did=field.use(thing);
 if(did.event==='cook'){fieldView.serve(did.dish);combat.hp=combat.max}
 fx.start({nope:'nope',set:'set',got:'freeze',cook:'flow',bell:'bell',song:'flow'}[did.event]);
 cast=.5;save();say(did.text,did.event==='cook'||did.first?7:3.6);
}
// 팔찌의 힘은 하나다. 수문에서도 호수에서도 바라보는 물을 얼리거나 녹인다.
function freeze(){
 if(temple){pressed.power='heat';return}
 if(!film&&!chat.open&&!note.open&&!ship.aboard&&combat.chill(p)){cast=.5;fx.start('freeze');return}
 if(wild||film||chat.open||note.open||ship.aboard||!mill.met||(practice||combat.foe&&!ice)&&!combat.trial||!combat.hp)return;
 if(up){if(nearby(mill,up,p)==='ice')action();return}
 const did=ice?hill.cast(p)??blizzard.cast(facing()):places.cast(p)??thaw.cast(p);
 if(!did)return;
 cast=.5;fx.start(did==='freeze'?'freeze':'leak');
 if(did==='bottom')say(hillLines.bottom,5);
}
function openPost(i){
 thaw.found[i]=true;save();fx.start('flow');
 const n=thaw.found.filter(Boolean).length;
 talk({id:'reply'},{text:wetLetters[n-1],choices:[n===3?['편지 세 통을 품에 넣기','posted']:['편지를 품에 넣기','close']]});
}
function openSheet(i){
 blizzard.found[i]=true;save();fx.start('flow');
 const n=blizzard.count;
 talk({id:'sheet'},{text:snowLetters[n-1],choices:[[n===3?'세 장을 차례대로 맞추기':'종이를 접어 넣기','close']]});
}
// 새 수첩의 빈 장. 무엇을 적을지는 고르거나 제 말로 쓴다. 답을 적으면 앞사람처럼 스스로 지우게 된다.
let draft=null,struck=0;
function openPage(at){
 const {see,ask,tell}=pageNotes[at],both=[[ask,'ask'],[tell,'tell']];
 if(leaves.findIndex(s=>s.id===at)%2)both.reverse();
 draft={at};
 if(last.pages.length===2)callOthers();
 talk({id:'blank'},{text:see+'\n'+['빈 장 셋이 그대로다.','빈 장이 둘 남았다.','마지막 한 장이다.'][last.pages.length],choices:[...both,[pageLines.mine,'mine']]});
}
function pen(key){
 const {at}=draft,note=pageNotes[at];
 if(key==='again'){openPage(at);return}
 if(key==='tell'){talk({id:'blank'},{text:'“'+note.tell+'”\n'+pageLines.told[Math.min(struck++,1)],choices:[['빈 장으로 돌아가기','again']]});return}
 if(key==='mine'){
   talk({id:'blank'},{text:note.see+'\n무엇이 궁금했더라.',choices:[['다 적었다','written'],['그만두기','again']]});
   const line=Object.assign(document.createElement('input'),{id:'line',maxLength:LENGTH,autocomplete:'off',enterKeyHint:'done'});
   line.setAttribute('aria-label','다음 여행자에게 남길 물음');
   $('answers').prepend(line);line.focus({preventScroll:true});return;
 }
 if(key==='keep'){
   if(!last.write(at,draft.text)){closeChat();return}
   closeChat();save();fx.start('flow');say(last.pages.length<PAGES?pageLines.next:pageLines.full,5.5);return;
 }
 const text=key==='ask'?note.ask:$('line').value.replace(/\s+/g,' ').trim();
 if(!text){$('line').focus();return}
 draft.text=text;
 talk({id:'blank'},{text:'“'+text+'”\n'+pageLines.first,choices:[[pageLines.keep,'keep'],[pageLines.again,'again']]});
}
// 깨어난 자리에서 일어난 일. 본 것만 말하고 어떻게 하라고는 하지 않는다.
const seen={heavy:'바위는 꿈쩍도 하지 않는다.',stay:'더는 밀리지 않는다.',pry:'바위가 들렸다! 비탈을 굴러 호수로 떨어진다.',lit:'새겨진 모습이 따뜻하게 빛난다.',
 dial:'셋이 모두 빛나자 해시계 속에서 상자가 올라왔다.',lift:'들자마자 쇳가루 수염이 한쪽으로 눕는다.',drop:'검은 돌이 제자리로 돌아갔다.',copper:'반짝이지만 검은 돌에는 붙지 않는다.',
 clank:'모래 속에서 쇳조각이 날아와 붙었다.',whole:'쇳조각 넷이 맞물려 종의 추가 되었다.',remelt:'껍데기만 굳었다가 도로 녹는다.',hot:'뜨겁다! 얼른 물러섰다.'};
const heardAs={thud:'impact',push:'impact',stay:'impact',heavy:'impact',pry:'fall',clank:'deflect',copper:'swish',lift:'swish',drop:'swish',burst:'gust',spill:'gust',hot:'hurt',remelt:'swish'};
function stirEvent(event,id){
 if(seen[event])say(seen[event],event==='hot'||event==='remelt'?1.8:3.4);
 // 북쪽을 보고 선 채로 들리므로, 바위가 굴러가는 쪽으로 고개를 돌려 준다.
 if(event==='pry')swing=yaw+Math.atan2(Math.sin(Math.PI-yaw),Math.cos(Math.PI-yaw));
 if(event==='bell'){places.state.lode.again=true;fx.start('bell')}
 else if(heardAs[event])fx.fight(heardAs[event]);
 else fx.start('flow');
 if(event==='page'){
   save();
   const all=places.whole;
   talk({id:'erased'},{text:erasedNotes[id],choices:[all?['다섯 장을 나란히 놓기','sewn']:['종이를 수첩에 끼우기','close']]});
 }
}
// 사당을 새로 풀고 나왔으면 해안이 바뀌는 장면부터 보여 준다.
function rouse(){
 const [site,...next]=[...unseen.splice(0),...places.wake()];
 if(site)play('stir',{site,next,last:canVisit('strata',book.cleared)});
}
// 루미라와 겨루던 날을 떠올리는 동안에는 언덕이 아직 없다.
function mound(){
 const past=combat.trial||combat.queen.calm||cue?.id==='wake'||film?.id==='moth'||film?.id==='wake';
 if(ice&&!past&&!hill.opened&&!practice&&!film&&!cue&&!chat.open&&!ship.aboard&&combat.crowned&&book.cleared.includes('strata')){hill.open();play('heave')}
 hill.show(!past);
}
function touchHill(at){
 if(at==='string'){hill.take();fx.fight('swish');save();say(hillLines.string,5)}
 else if(!hill.string)say(hillLines.stone,4);
 else if(!hill.done){hill.give();play('seat')}
 else{
   // 자리에 앉으면 밤과 아침이 바뀐다. 바라보는 쪽은 앞사람이 떠난 나루다.
   night=!night;sat=true;stopMoving();Object.assign(p,{x:seat.x,z:seat.z+.26,y:hill.stone.h,face:0});
   swing=yaw+Math.atan2(Math.sin(Math.PI-yaw),Math.cos(Math.PI-yaw));
   fx.start('hours');say(night?hillLines.night:hillLines.morning,5);
 }
}
const chat=$('chat');
function closeChat(){
 if(temple?.talk.active){temple.talk.close();return}
 shutChat();
}
function shutChat(){
 chat.close();speaker=null;previous=0;controls.clear();
}
chat.addEventListener('cancel',e=>{e.preventDefault();closeChat()});
$('leave').onclick=closeChat;
function talk(person,page){
 controls.clear();
 const id=person.id;
 speaker=spots[id]?{id,x:spots[id][0],z:spots[id][1]}:person;
 const {text:line,choices}=page??conversation(id,lettersState,mill,combat.won,blizzard.count,combat.crowned);
 const shore=page?null:order.find(at=>shoreTalk[at].who===id&&places.woken.has(at)&&!places.found.has(at));
 if(shore)choices.unshift([shoreTalk[shore].ask,shore]);
 if(!page&&last.on&&wonder[id])choices.splice(-1,0,[wonder.ask,'wonder']);
 if(!page&&last.sent&&id==='captain')choices.splice(-1,0,['소포 띄우던 밤 다시 보기','encore']);
 if(!page&&id==='keeper'&&hill.opened&&!hill.done)choices.unshift([hillTalk.ask,'mound']);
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
 if(speaker?.id==='blank'){pen(key);return}
 if(key==='encore'){closeChat();launchParcel({x:0,y:gusts.at(-1).top-2,z:89});return}
 if(key==='summon'){closeChat();approach();return}
 if(key==='memo'){talk({id:'memo'},{text:memo,choices:[['루미라 깨우러 가기','summon'],['쪽지를 도로 붙여 두기','close']]});return}
 if(key==='stamp'){lettersState.stamped=true;settle();blizzard.clear();closeChat();play('lee');return}
 if(key==='replay'){closeChat();beginFilm('captain','sail');return}
 if(key==='board'){
   closeChat();stopMoving();until=0;
   ship.board(ice);fx.start('ride');
   document.body.classList.add('sailing');
   return;
 }
 const replies={
   ...Object.fromEntries(order.map(at=>[at,shoreTalk[at].say])),
   posted:afterAll,sewn:erasedAll,mound:hillTalk.say,wonder:wonder[speaker?.id],
   lakeTip:'앞사람이 걸어 둔 우체통이래. 물에서는 못 올라가. 바위가 미끄러워서 다들 허탕만 쳤어. 겨울에 언 호수를 걸어 다녔다는 얘기는 들었지만.',
   frostTip:'물이면 어디든 돼. 나는 물레만 보느라 써 볼 생각을 못 했네. 호수에도 물은 많잖아?',
   bread:'따뜻할 때 먹으라고 전해 줘. 쌍봉 나루 왼편에 두툼한 외투를 입은 아이야.',
   heal:'겉은 바삭하고 속은 따끈하지? 자, 이제 든든하겠다!',
   deliver:'아직 따뜻해! 소담한테 쓴 답장이 있는데 말이야. 쓰다 보니 세 장이나 됐어. '+(windy()?'그런데 우체통이 열려서 다 날아갔지 뭐야.':'저기 빨간 우체통에 넣어 뒀어.'),
   leeTip:'우리 집 뒤에 서 있으면 모자도 안 날아가. 바람은 막히면 그 뒤로는 못 오거든. 벌판에는 숨을 데가 없는 게 문제지만. 있는 거라고는 눈뿐이고.',
   liftTip:'우리 집 앞벽을 봐. 넓은 벽에 부딪힌 눈은 갈 데가 없어서 위로 솟아. 내 모자도 그렇게 날아갔어. 좁은 기둥은 달라. 바람이 옆으로 비켜 가 버리거든.',
   reply:'첫눈이 내가 뿌린 설탕 같다니! 다음 배엔 눈꽃 모양 과자를 실어야겠어.',
   boxTip:'두 폭포 사이에 빨간 우체통이 있어. 빙하의 눈꽃 도장은 거기서만 찍을 수 있대.',
   maneTip:'글쎄… 한번은 내달리다가 쌓아 둔 눈더미를 들이받았거든. 갈기에서 얼음이 와르르 떨어지고, 한참을 비틀거리더라.',
   tip:'금빛 원이 붉은 테두리에 닿기 직전에 공격하면 돼. 어려우면 옆으로 피한 다음 빈틈을 노려 봐.'
 };
 if(key==='bread')lettersState.bread=1;
 if(key==='deliver')lettersState.bread=2;
 if(key==='reply')lettersState.replied=true;
 if(['heal','deliver','reply'].includes(key))combat.hp=combat.max;
 if(['deliver','reply'].includes(key))fx.start('flow');
 save();talk(speaker,{text:replies[key],choices:[['이야기 마치기','close']]});
}
function disembark(){
 const destination=ship.arrived?!ship.returning:ship.returning,first=destination&&!p.kit;
 ship.aboard=false;document.body.classList.remove('sailing');
 ice=destination;up=false;arrived=true;stopMoving();
 spawn(ice?'glacier':'village');
 if(!ice)Object.assign(p,{x:3,z:2.3});
 save();say(first?'모래 선장이 활공막을 건넸다. 빙하에서는 바람이 길이 된다고 했다.':ice?'쌍봉 빙하 도착 · 왼쪽에서 흰솔을 만날 수 있어요':'물돌마을에 돌아왔어요');
}
// 맞는 순간 세상이 잠깐 멎는다. 칼이 무언가에 걸렸다는 느낌은 여기서 온다.
let held=0,punch=0;
function jolt(seconds,buzz,push=0){
 held=Math.max(held,seconds);punch=Math.max(punch,push);
 if(touching())navigator.vibrate?.(buzz);
}
function combatEvent(event,e,artId){
 if(event==='hurt'||event==='victory')save();
 const heavy=event==='counter'||event==='victory'||event==='veil'||(artId==='sword'&&combat.combo>=3);
 if(['hit','victory','counter','veil'].includes(event)){
   battle.effect(e,artId,p,heavy);
   // 뒤로 갈수록 오래 걸린다. 마지막 한 번은 화면까지 밀린다.
   if(heavy)jolt(event==='victory'?.21:.17,46,1);else if(artId==='sword')jolt(combat.combo===2?.085:.065,combat.combo===2?20:14,combat.combo===2?.45:.28);
 }
 if(event==='unleash'){finish.start(combat.combo,SWING[combat.combo],p,e);jolt(.05,30,.5)}
 if(event==='deflect'&&artId!=='bow')jolt(.05,9);
 if(event==='crash')jolt(.13,44,1);
 if(event==='slam'){battle.slam(p,combat.angle,floorAt);jolt(.03,24,.6)}
 if(event==='crash')battle.effect(e,'spell',p,true);
 if(event==='dash')response?.contact(5,p.x,p.y,p.z);
 if(event==='hurt')response?.contact(3,p.x,p.y+1,p.z);
 if(event==='awaken')response?.contact(0,0,0,0);
 if(event==='victory'){
   say(e.royal?practice?'루미라가 눈을 떴어요 · 별빛 훈장!':'바람이 멎었다.':e.boss?'서리갈기가 비켜섰다.':e.name+'가 물러갔다! 생명 한 칸 회복',e.royal?7:3.6);
 }
 if(event==='victory'&&e.id===2)cue={id:'burst',wait:1.2};
 if(event==='victory'&&e.royal&&!practice){e.calm='rest';cue={id:'wake',wait:1.1}}
 // 나비춤이 끝나면 세워 둔 벽이 모두 깨진다.
 if(event==='spent')blizzard.clear();
 if(e?.royal&&event==='deflect')mutter(e.shield?'막이 모두 튕겨 낸다.':e.storm?'바람이 모두 날려 버린다.':p.y>2.6?'조금만 더 높으면 닿겠다.':'아래에서는 날개에 튕긴다.');
 if(e?.royal&&event==='hurt'&&e.storm)mutter('바람을 온몸으로 맞았다.');
 if(e?.id===2&&event==='deflect')mutter(++clangs<4?'갈기가 얼음처럼 단단하다. 칼이 튕긴다.':'저 힘으로 단단한 것에 부딪힌다면…');
 if(event==='crash')mutter('머리를 박고 휘청인다. 갈기가 깨졌다!');
 if(event==='regrow')mutter('갈기에 다시 서리가 내려앉는다.');
 if(e?.kind&&learn[event]){const lines=learn[event][e.kind]??learn[event];mutter(lines[Math.min(lines.length-1,tried[e.kind]=(tried[e.kind]??-1)+1)])}
 if(event==='counter')say('반격 성공!',.72);
 fx.fight({crash:'break',rush:'gust',regrow:'veil',through:'dash',flip:'break',drop:'fall'}[event]??event,heavy,combat.combo);
}
let clangs=0;
// 길가의 별씨. 찾기 전에는 아무 말도 하지 않는다.
function sprouted(e){
 if(e.event==='hop'){fx.start('set');return}
 if(e.event==='start'){fx.start('bell');return}
 if(e.event==='late'){fx.start('nope');say(e.steed?'빛이 꺼졌다. 두 발로는 모자란다.':'빛이 꺼졌다. 조금 모자랐다.',2.6);return}
 const n=sown.found.size;
 sprouts.pop(e);fx.start(e.heart?'flow':'freeze');
 if(e.heart){combat.max=sown.hearts;combat.hp=combat.max}
 save();
 say(e.heart?'씨앗 넷이 한데 모여 따뜻해졌다. 생명이 한 칸 늘었다.':n===1?'숨어 있던 작은 별씨가 씨앗 하나를 쥐여 주고 사라졌다.':'별씨를 찾았다. 씨앗이 '+['','하나','둘','셋'][n%4]+' 모였다.',e.heart?5:3.6);
}
// 튕기고 지나간 것만 말한다. 거듭되면 눈에 보이는 것을 한마디 더 한다.
const tried={},learn={
 deflect:{shell:['바위에 칼이 튕긴다.','앞은 온통 바위다.','몸을 돌리는 게 느리다.','뒤쪽은 말랑해 보인다.']},
 through:{water:['칼이 물을 지나가 버린다.','베어도 도로 붙는다.','물은 베이지 않는다. 얼음이라면…']},
 flip:['벌렁 뒤집혔다!'],iced:['꽁꽁 굳었다!'],drop:['중심을 잃고 떨어졌다!']
};
function mutter(line){remark=line;remarkUntil=clock+1.9}
function art(id){
 if(!temple&&!film&&!chat.open&&!note.open&&!ship.aboard)combat.attack(p,id);
}
const strike=()=>art('sword'),bow=()=>art('bow'),spell=()=>art('spell');
// 어린 서리갈기 곁. 낯설 때는 손만 내밀고, 친해지면 올라탄다.
function petting(){
 const how=pony.near(p);
 return how&&{id:'pony',how,label:how==='ride'?'올라타기':'손 내밀기'};
}
const region=()=>wild?'field':ice?'ice':'coast';
const roomy=(x,z)=>!blocked(x,z,floorAt(x,z),walls(),.5)&&floorAt(x,z)>-.3;
function unmount(){pony.dismount(p,roomy)}
function pet(how){
 if(how==='ride'){pony.mount(p);Object.assign(p,{y:floorAt(p.x,p.z),vy:0,grounded:true});fx.start('set');save();return}
 pony.greet();cast=.5;fx.start('flow');save();
 say('찬 코끝이 손바닥에 닿았다. 어린 서리갈기가 도망가지 않는다.',5.5);
}
// H: 타고 있으면 내리고, 아니면 휘파람으로 부른다. 빙하에서는 어미 곁이라 오지 않는다.
function whistle(){
 if(temple||film||flight||chat.open||note.open||ship.aboard||up||ice||combat.foe||!combat.hp||!pony.tamed)return;
 if(pony.riding){unmount();return}
 if(!p.grounded||p.swim)return;
 pony.call(p,region(),roomy);fx.start('bell');say('휘파람을 불었다.',1.6);
}
function dress(coat){
 closet.wear(coat);outfit.wear(coat.id);cast=.5;fx.start('flow');save();
 say(coat.name+'. '+coat.got,6);
}
// 입은 옷의 필살기.
function ultimate(){
 if(temple||film||chat.open||note.open||ship.aboard||flight)return;
 combat.unleash(p,closet.worn.combo);
}
function dodge(){
 if(temple||film||chat.open||note.open||ship.aboard)return;
 const {x,z}=controls.direction(yaw);
 combat.dodge(p,x,z);
}
function respawn(){
 unmount();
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
 text('hearts','♥'.repeat(combat.hp)+'♡'.repeat(combat.max-combat.hp));
 text('monster',foe.royal?'루미라의 겨울잠':foe.name);
 $('enemy').max=foe.max;$('enemy').value=foe.hp;
 text('tell',!touching()&&combat.hurt>0?'맞았어요! K로 옆으로 피하기':
    foe.mode==='wind'?(foe.timer<.24?'지금 반격!':foe.radial?'큰 원 밖으로!':'붉은 원에서 피하기'):
    foe.mode==='rest'?'빈틈! 연속 공격':'거리를 좁혀 공격');
 if(foe.royal){
   text('tell',clock<remarkUntil?remark:foe.storm?(foe.mode==='wind'?'백야의 나비춤':'크게 숨을 들이쉰다'):
     foe.mode==='wind'?(foe.radial?'충격파 · 회피!':'별똥별 · 회피!'):foe.shield?'보랏빛 막에 싸였다':
     foe.air?(combat.blowing?'날개바람':'높이 떠 있다')+'  ·  머리 위 보석 '+'◆'.repeat(foe.feathers):'내려앉았다!');
 }
 if(foe.id===2)text('tell',clock<remarkUntil?remark:!foe.armor?'빈틈! 연속 공격':foe.mode==='rush'?'돌진!':'갈기를 세우고 노려본다');
 if(foe.kind&&foe.mode!=='wind')text('tell',clock<remarkUntil?remark:foe.flip?'뒤집혔다! 연속 공격':foe.ice?'얼었다! 연속 공격':
   foe.kind==='shell'?'바위 이마를 앞세운다':foe.kind==='water'?'몸이 물처럼 출렁인다':foe.up>1?'높이 떠 있다':'내려앉았다! 연속 공격');
 if(foe.pattern&&foe.mode==='wind'&&combat.hp&&!foe.storm&&!((foe.royal||foe.armor)&&clock<remarkUntil)){
   const counter=!foe.royal&&!foe.armor&&foe.kind!=='water'&&!(foe.up>1.3)&&foe.timer<.24&&Math.hypot(p.x-foe.x,p.z-foe.z)<=3.7;
   text('tell',counter?'지금 반격!':warning(foe));
 }
 text('strike',touching()?'검':'J 달빛검');
 for(const [id,key,label] of [['bow','L ','별화살'],['spell','I ','마법']]){
   $(id).disabled=combat[id]>0;
   text(id,(touching()?'':key)+(combat[id]>.6?Math.ceil(combat[id])+'초':label));
 }
 text('dodge',(touching()?'':'K ')+'회피');
 $('dodge').disabled=combat.cool>0;
 const full=combat.zeal>=1;
 $('art').disabled=!full;$('art').style.setProperty('--fill',Math.round(combat.zeal*100)+'%');
 $('art').lastElementChild.textContent=full?(touching()?'':'U ')+closet.worn.art:'별빛';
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
 if(wild||up||film||combat.foe||!combat.hp||ship.aboard)return;
 return paths?.near(p,ice);
}
// 제3장을 마치면 아직 풀지 않은 사당이 다음 목적지가 된다. 손으로 고른 곳이 먼저다.
function tracked(){
 return !practice&&!up&&!combat.foe&&!ship.aboard&&(book.waypoint||
   combat.crowned&&lettersState.replied&&(nearSite()||gates.find(g=>!book.cleared.includes(g.id)&&canVisit(g.id,book.cleared))||
     (!book.cleared.includes('strata')?null:!hill.done?{name:'눈이 본 것 읽기',x:area.x,z:area.z,ice:true}:last.on&&leaving())));
}
// 종장의 목적지. 빈 장이 남았으면 가까운 자리, 다 채웠으면 고개, 묶었으면 지금 부는 바람이다.
function leaving(){
 const near=list=>list.sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0];
 if(last.pages.length<PAGES)return {...near(last.blanks(ice))??near(last.blanks(!ice)),name:'새 수첩 채우기 '+last.pages.length+' / '+PAGES};
 if(last.waiting)return {x:0,z:50.4,ice:false,name:'바람고개로 가기'};
 return {...last.gust(),ice:false,name:last.ready(p)?'소포 놓기':'루미라를 따라 오르기'};
}
// 깨어난 자리는 가까이 있을 때만 목적지가 된다. 두고 떠나면 다음 사당을 가리킨다.
function nearSite(){
 return ice?null:order.filter(id=>places.woken.has(id)&&!places.found.has(id)).map(id=>sites[id]).find(s=>Math.hypot(p.x-s.x,p.z-s.z)<28);
}
// 답장까지 전했으면 남은 물음은 하나, 도장에서 들리는 날갯짓 소리다.
const calling=()=>lettersState.replied&&!combat.crowned;
function target(){
 if(wild)return [aimAt().x,aimAt().z];
 if(combat.foe)return [combat.foe.x,combat.foe.z];
 const marker=tracked();
 if(marker&&marker.ice===ice)return [marker.x,marker.z];
 if(marker&&ice)return [2.4,12];
 if(ice){
   if(calling())return [3,-19];
   if(lettersState.stamped)return [2.4,12];
   if(lettersState.bread===1)return [-5,-2];
   if(!combat.won)return [3,-9];
   if(!blizzard.found[0]||blizzard.count===3)return [3,-19];
   const left=sheets.filter((_,i)=>!blizzard.found[i]).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
   return [left.x,left.z];
 }
 if(arrived&&!up&&lettersState.stamped&&!lettersState.replied)return [-3.65,.2];
 if(arrived){
   if(!up&&p.x>4.15&&p.z>=.15&&mill.met&&!running(mill))return [3.55,1.16];
   // 위에서는 물길 전체를 가리킨다. 다음에 만질 곳은 물을 보고 고른다.
   return up&&!running(mill)?[6.6,-11]:spots[goal(mill,up)];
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
 if(temple){temple.look.yaw=-temple.actor.camYaw;say(temple.power&&temple.hint()||temple.goal,6);return}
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
 text('logbook',book.ok?'별들판 채집 '+field.found.size+'종  ·  요리 '+field.made.size+'종':'저장할 수 없어요. 다른 탭과 브라우저 저장 공간을 확인하세요.');
 const song=field.song?'바람종에 제비의 노래를 돌려줬어요.':'별들판의 서리 봉우리에서 뛰어내리면 제비깃이 떠 있는 길이 보여요. '+(3-field.feathersLeft.length)+' / 3';
 text('song',cleared.length===6?(last.sent||progress?.lab?.sent?'소포는 별바다로 떠났어요.':hill.done?'새 수첩에 물음을 적고 바람고개에서 소포를 띄우세요.':hill.opened?'쌍봉 빙하에 솟은 눈언덕을 살펴보세요.':'쌍봉 빙하의 나비를 먼저 깨워 보세요.'):song);
 for(const g of routes){
   const btn=document.createElement('button'),name=document.createElement('strong'),place=document.createElement('span');
   const selected=book.waypoint===g,done=cleared.includes(g.id);
   name.textContent=(selected?'➤ ':done?'✓ ':'')+g.name;
   place.textContent=selected?'안내 끄기':!canVisit(g.id,cleared)&&!done?'사당 다섯 곳 필요':g.place;
   btn.append(name,place);
   // 겪은 사당은 표지와 색을 함께 적는다. 시간의 사당에서 다시 읽게 된다.
   const sign=done&&SHRINE_COLORS.find(c=>c.id===g.id);
   if(sign)name.insertAdjacentHTML('beforeend',' '+markSvg(g.id,'#'+sign.c.toString(16).padStart(6,'0'),17)+'<small>'+MARKS.find(m=>m.id===g.id).label+' · '+sign.name+'</small>');
   btn.setAttribute('aria-pressed',String(selected));
   btn.onclick=()=>{
     book.track(selected?null:g.id);
     note.close();centre();
     if(!selected)say(g.ice&&!ice?'물돌마을에서 빙하행 우편배를 타세요':ice&&!g.ice?'귀환선을 타고 마을로 돌아가세요':g.place+' · '+g.name,4);
   };
   list.append(btn);
 }
}
const tale=()=>{
 const cleared=book.cleared;
 return {arrived,met:mill.met,sent:mill.sent,bread:lettersState.bread,replied:lettersState.replied,sheets:blizzard.count,crowned:combat.crowned,
   letters:thaw.found.filter(Boolean).length,erased:places.found.size,shrines:cleared.filter(id=>id!=='strata').length,
   strata:cleared.includes('strata'),sender:hill.done,sentOn:last.sent};
};
function chapterCard(){
 const free=!film&&!cue&&!combat.foe&&!ship.aboard&&!practice,i=chapterAt(tale());
 if(free&&i!==shown){
   shown=i;cardUntil=clock+4.8;
   $('chapter').firstElementChild.textContent=chapters[i].no;
   $('chapter').lastElementChild.textContent=chapters[i].title;
 }
 $('chapter').hidden=!free||clock>cardUntil;
}
// 앞사람이 적어 둔 것과 내가 겪은 것. 별들판에 가 보기 전에는 칸 자체가 없다.
const bagLine=()=>Object.entries(field.bag).filter(([,n])=>n).map(([k,n])=>INGREDIENTS[k]+' '+n).join(' · ');
function fieldNotes(){
 if(!fieldView&&!field.found.size)return [];
 const legend=field.open()?['세 가지를 더 봤다. 어디였는지는 안 적는다.\n가장 높은 데, 가장 깊은 데, 가장 먼 데.']:[];
 return [...Object.values(RULES).map(r=>'앞사람: '+r),...legend,bagLine()?'가진 것: '+bagLine():'아직 아무것도 모으지 못했다.'];
}
function recipeNotes(){
 if(!fieldView&&!field.made.size)return [];
 return RECIPES.filter(r=>!r.legend||field.open()).map(r=>field.made.has(r.id)?r.name+'\n'+r.got:'앞사람: '+r.hint);
}
function showStory(){
 if(practice)return;
 const state=tale(),now=chapters[chapterAt(state)],past=chapters.filter(c=>c.done(state)),pages=wetLetters.slice(0,state.letters);
 text('volume','무무 행성　/　'+now.no);text('title',now.title);
 note.querySelector('.question').textContent='“'+now.ask+'”';
 $('story').replaceChildren(...[['지나온 이야기 '+past.length,past.map(c=>c.no+' · '+c.title+'\n'+c.recall(state))],['젖은 편지 '+pages.length+' / 3',pages],['흰솔의 답장 '+state.sheets+' / 3',snowLetters.slice(0,state.sheets)],
   ['지운 답 '+state.erased+' / 5',order.filter(id=>places.found.has(id)).map(id=>erasedNotes[id])],
   ['눈이 본 것 '+hill.seen.size+' / 5',[...eras].reverse().filter(e=>hill.seen.has(e)).map(e=>layerNotes[e])],
   ['별들판의 쪽지 '+field.found.size+' / 8',fieldNotes()],
   ['모닥불 요리 '+field.made.size+' / '+RECIPES.length,recipeNotes()],
   ['나루 옷걸이 '+closet.owned.length+' / '+OUTFITS.length,closet.owned.map(o=>o.name+' · '+o.art+'\n'+o.got)],
   ['길동무',pony.tamed?['어린 서리갈기. 휘파람을 불면 달려온다. 물과 얼음은 무서워한다. 빙하에서는 어미 곁에 머문다.']:[]],
   ['별씨 '+sown.found.size+' / '+hidden.length,sown.found.size?['넷이 모일 때마다 생명이 한 칸 늘어난다.']:[]],
   ['새 수첩 '+last.pages.length+' / '+PAGES,last.pages.map(q=>'“'+q.text+'”')]]
   .filter(([,list])=>list.length).map(([name,list])=>{
     const box=document.createElement('details'),head=document.createElement('summary');
     head.textContent=name;
     box.append(head,...list.map(line=>Object.assign(document.createElement('p'),{textContent:line})));
     return box;
   }));
}
function toggle(){
 if(film)return;
 if(note.open){note.close();return}
 if(temple?.ship){openLog();return}
 controls.pause();
 text('errand','생명 '+combat.hp+' / '+combat.max+'  ·  '+(lettersState.stamped?'눈꽃 도장':lettersState.bread===1?'따뜻한 밤빵':lettersState.bread===2?'밤빵 배달 완료':'물돌마을 빵집에서 소담을 만나 보세요'));
 $('retreat').hidden=!combat.trial||practice;
 $('practice').hidden=!practice&&(!!combat.foe||ship.aboard);
 if(combat.crowned)text('errand',$('errand').textContent+' · 별빛 훈장');
 $('start').disabled=!temple&&(wild||ice||ship.aboard||!!combat.foe);
 $('record').textContent=ship.aboard?'자동 운항을 누르거나 W를 길게 누르세요. 나루에 닿으면 내리기를 눌러요. 새로고침하면 출발했던 나루로 돌아갑니다.':mill.sent?journal(lettersState,ice,combat.won,blizzard.count):mill.met?record(mill):
   arrived?'물돌마을에 도착했다. 붉은 물레 앞에서 여울을 만나자.':p.kit?'활공막을 챙겼다. 두 깃발 사이에서 마을을 향해 뛰어오르자.':'나루에서 금빛 깃발을 따라 고개로 가자. 오른쪽 들길은 돌다리로 이어진다.';
 if(combat.trial||practice)text('record','우체통에 붙어 있던 쪽지\n'+memo);
 $('retry').disabled=!p.kit||!!temple||$('start').disabled;
 showStory();showAtlas();note.showModal();note.scrollTop=0;
}
function stopMoving(){
 controls.clear();Object.assign(p,{vx:0,vy:0,vz:0,gliding:false,grounded:true});
}
function endFilm(){
 const {id,next,last:final}=film;
 if(id==='ride'){
   up=!up;Object.assign(p,{x:3.65,z:-6.25,y:up?walkY:1.5,face:up?Math.PI:0});
   yaw=up?0:Math.PI;pitch=up?.41:.25;
 }else if(id==='sail')operate(mill,'finish');
 else if(id==='burst'){yaw=0;pitch=.15;say('바람이 너무 세다. 벌판에는 숨을 데가 없다.',6)}
 else if(id==='moth'){film=null;combat.queen.calm=null;summon()}
 else if(id==='wake'){combat.queen.calm=null;yaw=0;pitch=.15;say('벌판 가득 꽃이 피었다. 흰솔에게 보여 주고 싶다.',6)}
 else if(id==='lee'){yaw=0;pitch=.15;say('흰솔의 답장을 들고 소담에게 가자.',6)}
 else if(id==='meet'){yaw=0;pitch=.22;say(touching()?'얼리기 단추로 바라보는 물을 얼리고 녹일 수 있어요':'Q · 바라보는 물을 얼리거나 녹일 수 있어요',9)}
 else if(id==='dawn')ashore();
 else if(id==='rise'){film=null;document.body.classList.remove('filming');$('film').hidden=true;toStars();return}
 else if(id==='touch'){alongside();pitch=.22}
 else if(id==='flow'||id==='freeze'){yaw=Math.PI;pitch=.41}
 else if(id==='fit'){yaw=0;pitch=.41}
 film=null;stopMoving();save();back=5;
 document.body.classList.remove('filming');$('film').hidden=true;
 if(next?.length)play('stir',{site:next[0],next:next.slice(1),last:final});
 else if(final)play('hours');
 else if(id==='hours')say('시간의 문이 열렸다. 쌍봉 빙하 서쪽이다.',6);
 else if(id==='heave'){swing=null;yaw=Math.atan2(area.x-p.x,p.z-area.z);pitch=.2;say('층마다 색이 다르다. 저마다 다른 날의 눈일까.',5)}
 else if(id==='seat'){swing=null;yaw=0;pitch=.2;say('다음 사람에게는 무엇을 남길까. 새 수첩의 빈 장부터 채워 보자.',7)}
 else if(id==='bind'){last.bind();save();swing=null;yaw=Math.PI;pitch=.12;Object.assign(p,{x:0,z:51,y:ground(0,51),face:0})}
 // 바다 위에서 안개로 이어진다. 못 건너가도 나루에 서 있는다.
 else if(id==='cross'){spawn('dock');crossOver(true,'field');flight.mist=1}
 else if(id==='home'){spawn('dock')}
 else if(id==='send'){faraway?.rest();faraway=others=null;hush=0;ice=up=false;spawn('harbour');save();say(lastLines.after,7)}
}
function action(){
 if(temple){pressed.action=true;return}
 if(film){
   if(film.id==='send'&&film.t<CARD)film.t=CARD;else endFilm();
   return;
 }
 if(ship.aboard){
   if(ship.arrived)disembark();else ship.auto=!ship.auto;
   return;
 }
 if(!combat.hp&&combat.trial){const half=combat.queen.phase===2;combat.recover();summon(half);return}
 if(practice&&!combat.trial){summon();return}
 if(combat.hp===0){respawn();return}
 if(combat.foe){strike();return}
 const gate=nearGate();
 unmount();
 if(gate){
   if(preview>=4&&gates.includes(gate)){
     if(canVisit(gate.id,staged)&&order.includes(gate.id)&&!staged.includes(gate.id)){staged.push(gate.id);rouse()}
     else say('미리보기에서는 사당 안에 들어가지 않아요.');
   }else if(gate===dock||gate===featherTrail)gate===dock?embark():crossOver(true,'peak');
   else if(canVisit(gate.id,book.cleared))visit(gate.id);
   else toggle();
   return;
 }
 const person=neighbour();
 if(person){
   if(person.id==='board')board();
   else if(person.id==='homeward')crossOver(false,'dock');
   else if(person.id==='helm')embark(true);
   else if(person.id==='pony')pet(person.how);
   else if(person.id==='coat')dress(person.coat);
   else if(wild)gather(person);
   else if(person.id==='page')openPage(person.at);
   else if(person.id==='bind')play('bind');
   else if(person.id==='release'){last.release(p);launchParcel({x:p.x,y:p.y,z:p.z})}
   else if(person.id==='stir')places.use(p,person.at);
   else if(person.id==='hill')touchHill(person.at);
   else if(person.id==='reply')openPost(person.i);
   else if(person.id==='mailbox'&&windy()&&!blizzard.found[0])openSheet(0);
   else talk(person);
   return;
 }
 if(!arrived||ice)return;
 const at=nearby(mill,up,p);
 beginFilm(at,operate(mill,at));
}
function beginFilm(at,id){
 if(!id)return;
 if(id==='locked'){say('수문 덮개가 닫혔어요. 물은 잘 흐르고 있어요.');return}
 if(id==='ride')Object.assign(p,{x:3.65,z:-6.25,face:0});
 else p.face=Math.atan2((up?6.6:spots[at][0])-p.x,spots[at][1]-p.z);
 play(id);
}
function play(id,more){
 stopMoving();until=0;bracelet.visible=mill.met;
 if(id==='wake'){combat.queen.calm='wake';blizzard.clear();Object.assign(p,{x:3,y:1.5,z:-4.6,face:Math.PI})}
 if(id==='heave'&&hill.inside(p))Object.assign(p,{z:-9.6,y:BASE});
 if(id==='seat')Object.assign(p,{x:-2.1,z:-12.3,y:BASE+H,face:Math.atan2(seat.x+2.1,seat.z+12.3)});
 film={id,t:0,heard:thaw.found.every(Boolean),...more};save();
 if(id==='bind'||id==='send')callOthers();
 document.body.classList.add('filming');$('film').hidden=false;
 speak();fx.start(id);
}
// 놓은 자리에서 소포가 떠나고, 다음 여행자가 첫 번째 물음을 읽는다.
function launchParcel(from){
 Object.assign(p,from,{vx:0,vz:0,vy:0,face:0,grounded:false});
 $('left').replaceChildren(...last.pages.map(q=>Object.assign(document.createElement('li'),{textContent:'“'+q.text+'”'})));
 play('send',{from,line:last.pages[0].text});
}
function reset(){
 if(film)return;
 if(temple){pressed.power='cool';return}
 if(ship.aboard){ship.arrived=false;disembark();return}
 if(wild){spawn('field');return}
 if(ice||combat.foe){respawn();return}
 controls.clear();up=false;spawn(p.kit?'ridge':'harbour');
 arrived=false;save();if(note.open)note.close();
}
const controls=controller({look(dx,dy){if(film)return;if(temple){temple.look.yaw-=dx;temple.look.camPitch=clamp(temple.look.camPitch+dy,.12,1.3);return}if(ship.aboard){ship.look+=dx;ship.pitch=clamp(ship.pitch+dy,.05,.81);return}yaw+=dx;swing=null;pitch=clamp(pitch+dy,-.11,.91)},centre,toggle,action,reset,strike,dodge,bow,spell,freeze,art:ultimate,call:whistle});
// 교실에서는 한 번에 꺼져야 한다. 소리 단추는 수첩을 열지 않아도 늘 보인다.
function soundLabels(){
 text('sound',music.on?'음악 끄기':'음악 켜기');text('fx',fx.muted?'소리 켜기':'소리 끄기');
 $('hush').classList.toggle('off',fx.muted);$('hush').setAttribute('aria-label',fx.muted?'소리 켜기':'소리 끄기');
}
function hushAll(){fx.toggle();temples?.then(t=>t.sound(!fx.muted));soundLabels()}
note.addEventListener('close',()=>{previous=0;document.activeElement?.blur()});
// React on contact, including a second finger while steering. Preserve
// keyboard and assistive clicks without repeating on pointer release.
$('dodge').onpointerdown=e=>{if(e.button===0)dodge()};
$('dodge').onclick=e=>{e.currentTarget.blur();if(e.detail===0)dodge()};
for(const [id,fn] of Object.entries({quest:centre,journal:toggle,close:toggle,resume:toggle,retry:reset,use:action,skip:action,stay:action,frost:freeze,strike,bow,spell,art:ultimate,call:whistle,
 retreat:()=>{note.close();respawn()},
 fx:hushAll,hush:hushAll,
 cool:()=>{pressed.power='cool'},undo:()=>{pressed.recover=true},
 start:()=>{if(temple){note.close();temple.leave();return}controls.clear();up=false;spawn('harbour');arrived=false;save();note.close()},

 sound:()=>{music.on=!music.on;try{localStorage.setItem(MUSIC_KEY,music.on?'on':'off')}catch{}soundLabels()}}))$(id).onclick=e=>{e.currentTarget.blur();fn()};
// 느린 기기에서는 칠하는 픽셀을 스스로 줄인다. 오르내리면 출렁이므로 올리지는 않는다.
const grades=[2200000,1400000,900000,560000],pace=pacer(),specks=thin();
let hills=null;
let grade=0,tall=innerHeight,beat=false;
function keepPace(seconds){
 if(pace.feed(seconds)!=='blur'||grade===grades.length-1)return;
 // 이미 그보다 작게 칠하는 화면이라면 정말로 줄어드는 단계까지 내려간다.
 const drawn=renderer.domElement.width*renderer.domElement.height;
 while(grade<grades.length-1&&grades[++grade]>drawn*.9);
 resize();
}
function resize(){
 const width=innerWidth,height=tall=innerHeight;
 renderer.debug.checkShaderErrors=params.has("audit");renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(grades[grade]/(width*height))));
 renderer.setSize(width,height,false);camera.aspect=width/height;
 camera.fov=camera.aspect<.8?69:58;camera.updateProjectionMatrix();
}
resize();window.addEventListener('resize',resize);
const aim=V(0,0,0),sunOffset=V(...SUN);
let flying=0,swing=null,back=5,battleZoom=0,duelFocus=0,aurora=0,loom=0;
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
 const inset=duelFocus*(camera.aspect<.8?.36:tall<420?.59:1.27);
 let sx=Math.sin(yaw),cz=Math.cos(yaw);
 const portrait=camera.aspect<.8;
 const ridge=wild?0:smooth(66,54,p.z)*smooth(39,49,p.z)*smooth(12,4,Math.abs(p.x));
 const view=wild?null:landscapeArt?.overlook(p.x,p.z,cz,camera.aspect,fieldView,flying);
 const far=(combat.trial||practice?2:0)+5.15+flying*2.05+2.74*battleZoom+(view?.[0]??3.43*fieldView)-inset+wide*(portrait?1.72:4.12)+1.9*saddle;
 saddle+=((pony.riding?1:0)-saddle)*(1-Math.exp(-4*dt));
 const rise=.7*saddle+(view?.[1]??1.52+ridge*.46+.18*flying-.39*fieldView);
 const shoulder=view?.[2]??0;
 aim.set(p.x+cz*shoulder,p.y+rise+wide*(portrait?.41:1.12),p.z+sx*shoulder);
 const full=far+(portrait?.8:0);
 // 묶인 배 곁에서는 돛이 카메라를 가린다.
 const aft=wild?Math.hypot(p.x-BERTH.x,p.z-BERTH.z)<2.6:!ice&&arrived&&helm(p);
 function clear(a,turn=yaw){
   const rayX=-Math.sin(turn)*Math.cos(a),rayZ=Math.cos(turn)*Math.cos(a),rayY=Math.sin(a);
   for(let r=.36;r<full;r+=.19){
     const x=aim.x+rayX*r,z=aim.z+rayZ*r,y=aim.y+rayY*r;
     if(blocked(x,z,y,walls(),.18)||aft&&(wild?z>BERTH.z+1.4:canvasAt(x,z,y))||!ice&&floorAt(x,z)>y-.18)return Math.max(.32,r-.22);
   }
   return full;
 }
 // 서리갈기가 카메라와 주인공 사이에 끼면 화면을 다 가린다. 그때는 위에서 내려다본다.
 const beast=ice&&combat.foe?.boss&&!combat.trial?combat.foe:null,bx=beast?beast.x-p.x:0,bz=beast?beast.z-p.z:0;
 const along=bz*cz-bx*sx,aside=Math.abs(bx*cz+bz*sx);
 loom+=((beast&&along>.2&&along<full+2&&aside<3?1:0)-loom)*(1-Math.exp(-6*dt));
 const a0=pitch+(view?.[3]??(flying*.115-.083*ridge-(wild?0:.13*smooth(73,91,p.z))))+battleZoom*Math.max(0,(combat.trial?.36:.53)-pitch),a=a0+loom*Math.max(0,1.18-a0);
 // 바람은 집 북쪽 벽 앞에서 솟는데 카메라는 남쪽에 있다. 주인공이 가려지면 트인 옆으로 돌아간다.
 // 굴 안에서도 같다. 벽이 코앞이면 트인 어귀 쪽으로 돈다.
 if((ice||aft||places.inside(p))&&!film&&!combat.foe&&swing===null&&clear(a)<(aft?2.6:1.6))
   for(let o=.2;o<3.2&&swing===null;o+=.2)for(const turn of [yaw+o,yaw-o])if(clear(a,turn)>4.5){swing=turn;break}
 if(swing!==null){
   yaw+=(swing-yaw)*(1-Math.exp(-5*dt));sx=Math.sin(yaw);cz=Math.cos(yaw);
   if(film||Math.abs(swing-yaw)<.02)swing=null;
 }
 const rayX=-sx*Math.cos(a),rayZ=cz*Math.cos(a),rayY=Math.sin(a);
 let d=clear(a);
 back=Math.min(d,back+dt*9);d=back;
 // 묵직하게 맞으면 카메라가 한 번 다가섰다 물러난다.
 punch=Math.max(0,punch-dt*4.6);
 if(!reducedMotion.matches)d=Math.max(Math.min(d,1.6),d-.85*punch*punch);
 camera.position.set(aim.x+rayX*d,aim.y+rayY*d,aim.z+rayZ*d);
 if(combat.foe){
   const dx=combat.foe.x-p.x,dz=combat.foe.z-p.z;
   if(tall<300&&combat.trial)aim.y+=battleZoom*1.08;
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
 if(landscapeArt)landscapeArt.veil.value=ice?0:d-.7;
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
// 한 프레임에 같은 칸을 두 번 고쳐 쓰면(기본 목표 → 표지 이름) 브라우저가 매번 글자를 새로 배치한다.
// 나루에서는 한 프레임의 11%가 그 일이었다. 모아 두었다가 마지막 글만 적는다.
const lines=new Map();
function hud(){
 compose((id,v)=>lines.set(id,v));
 for(const [id,v] of lines)text(id,v);
 lines.clear();
}
function compose(text){
 const [x,z]=target(),gap=Math.hypot(x-p.x,z-p.z);
 const place=wild?whereabouts():ice?'쌍봉 빙하':up?'갈림 수문':p.swim||!p.gliding&&p.z<44&&ground(p.x,p.z)<-1.2?'비취 호수':p.gliding?'활공 중':p.z<=6&&p.x<20?'물돌마을':p.z>84?'별돛나루':
   p.x>16?'돌다리 들길':p.z<=56&&p.z>=44?'바람고개':'금빛 언덕';
 text('place',place);
 const tasks=labels(mill,up);
 const objective=ice?(calling()?'날갯짓 소리 따라가기':lettersState.stamped?'나루로 돌아가기':lettersState.bread===1?'흰솔에게 밤빵 전하기':!combat.won?'서리갈기 만나기':!blizzard.found[0]?'눈꽃 우체통 열기':blizzard.count<3?'흩어진 답장 찾기 '+blizzard.count+'/3':'눈꽃 도장 찍기'):
   lettersState.stamped&&!lettersState.replied?'소담에게 답장 전하기':'빙하행 우편배 타기';
 $('controls').lastElementChild.hidden=up;
 text('goal',combat.foe?'전투 중':wild?aimAt().name:arrived?(mill.sent&&!up?objective:up&&running(mill)?tasks.lift:errand(mill)):z===51?'바람고개 오르기':x===25?'돌다리 건너기':'물돌마을 찾기');
 $('needle').style.transform='rotate('+(Math.atan2(x-p.x,p.z-z)-yaw)+'rad)';
 text('metres',Math.round(gap)+'m');
 if(practice&&!combat.trial){
   text('place','쌍봉 빙하');text('goal',combat.crowned?'별빛 훈장 획득':'루미라 연습전');text('metres','');
   $('needle').style.transform='rotate('+(-yaw)+'rad)';
   $('use').hidden=false;text('use',(touching()?'':'E　')+(combat.crowned?'다시 도전':'루미라 깨우기'));
   text('hint','');$('leap').hidden=$('frost').hidden=true;return;
 }
 const person=neighbour();
 const use=!ice&&arrived&&!wild&&nearby(mill,up,p);
 $('use').hidden=!use&&!person&&combat.hp>0;
 if(use&&clock<until&&running(mill)&&use==='ice')$('use').hidden=true;
 if(!$('use').hidden)text('use',(touching()?'':'E　')+(!combat.hp?(combat.trial?'다시 깨우러 가기':'다시 일어서기'):person?
    (person.label?person.label:person.id==='return'?'귀환선 타기':person.id==='mane'?'갈기 쓰다듬기':person.id==='mailbox'||person.id==='reply'?'우체통 열기':names[person.id]+' · 대화'):tasks[use]));
 $('leap').hidden=up||!combat.hp;
 $('call').hidden=!pony.tamed||ice||up||!!combat.foe||!combat.hp||p.swim;text('call',(touching()?'':'H　')+(pony.riding?'내리기':'휘파람'));
 const spot=!wild&&mill.met&&!up&&(!combat.foe||ice)&&combat.hp&&(ice?hill.aim(p)??blizzard.aim(facing()):places.aim(p)??thaw.aim(p));
 const soft=combat.foe?.kind==='water'&&combat.hp>0;
 $('frost').hidden=!spot&&!soft&&!(ice&&combat.foe&&combat.hp);$('frost').disabled=!spot&&!combat.wet;
 text('frost',(touching()?'':'Q　')+(spot?.melt?'녹이기':spot?.cool?'식히기':'얼리기'));
 text('leap',p.gliding?'활공 중':p.kit?'점프↗':'점프');
 const ridge=!wild&&p.kit&&p.z>44&&p.z<56&&Math.abs(p.x)<6;
 // 방금 일어난 일과 지금 누를 수 있는 것은 다른 줄이다. 둘이 함께면 알림이 한 줄 위로 올라간다.
 const told=clock<until&&!!notice&&!$('use').hidden;
 $('hint').classList.toggle('over',told);
 text('hint',told?notice:!$('use').hidden?'':clock<until?notice:p.swim&&!mill.met?'물가나 선착장 쪽으로 헤엄쳐 보세요':ridge&&p.grounded?'앞으로 달리며 점프를 길게 눌러 활공하세요':p.gliding&&!last.flying?'방향 조작으로 착지점을 골라요':wild?field.note(p):'');
 const marker=tracked(),gate=nearGate();
 // 열 수 있는 문이 가까워지면 사당을 미리 짓는다. 실패해도 들어갈 때 다시 짓는다.
 // 방 하나를 짓는 데 0.3~1.3초가 멎는다. 달려 지나칠 때 짓지 않고, 발을 멈췄을 때만 미리 짓는다.
 const ahead=!wild&&!combat.foe&&Math.hypot(p.vx,p.vz)<1&&gates.find(g=>!!g.ice===ice&&canVisit(g.id,book.cleared)&&Math.hypot(p.x-g.x,p.z-g.z)<13);
 if(ahead&&ahead!==building){building=ahead;loadTemple().then(t=>t.prepare(ahead.id)).catch(()=>building=null)}
 if(gate&&!gate.ice&&!fieldView&&(gate===dock||gate===featherTrail))packed??=packField();
 if(!wild&&marker&&marker.ice===ice)text('goal',marker.name);
 if(!wild&&marker&&ice&&!marker.ice)text('goal','귀환선 타기');
 if(gate){
   text('place',gate.place);text('goal',gate.name);text('metres','');
   if(clock<until&&notice.startsWith('탐사 지역')){
     text('hint',notice);$('use').hidden=true;return;
   }
   text('hint','');$('use').hidden=false;
   const label=preview===4&&order.includes(gate.id)&&!staged.includes(gate.id)?gate.name+' · 푼 것으로 하기':canVisit(gate.id,book.cleared)?gate.name+(gate===dock?'으로':gate===featherTrail?' 따라가기':' 입장'):book.cleared.includes(gate.id)?'완료 · 지도 보기':'사당 다섯 곳 필요';
   text('use',(touching()?'':'E　')+label);
 }
}
let aground=true;
// 칼이 닿기 직전 한 걸음 내딛는다. 적에게 바짝 붙었거나 벽·물가 앞이면 멈춘다.
function lunge(cut,s,dt){
 const e=combat.foe,from=cut.wind*.55;
 if(s<from||s>cut.hit||e&&Math.hypot(e.x-p.x,e.z-p.z)<(e.boss?2.35:1.55))return;
 const go=cut.lunge*(e?1:.6)*dt/((cut.hit-from)*cut.long),x=p.x+Math.sin(combat.angle)*go,z=p.z+Math.cos(combat.angle)*go;
 if(!blocked(x,z,p.y,walls(),.34)&&Math.abs(floorAt(x,z)-p.y)<.4)Object.assign(p,{x,z});
}
// 느린 기기에서는 한 프레임을 여러 걸음으로 나눈다. 뼈대는 화면에 나올 마지막 걸음에서 한 번만 움직인다.
// 걸음마다 움직였더니 느릴수록 일이 늘어 더 느려졌다.
let still=0;
function simulate(dt,shown=true){
 dt=response?.tempo(dt)??dt;
 if(held>0){const stop=Math.min(held,dt);held-=stop;dt-=stop*.94}
 const kit=p.kit;
 const input=controls.read(yaw,dt);
 if(combat.hp===0){
   combat.hurt=Math.max(0,combat.hurt-dt);
   still+=dt;if(shown){animateLimbs(avatar,still,false,false,{});still=0}return;
 }
 if(practice&&!combat.trial){
   avatar.position.set(p.x,p.y,p.z);avatar.rotation.y=p.face;
   still+=dt;if(shown){animateLimbs(avatar,still,false,false,{});still=0}return;
 }
 const before=combat.dash,cutting=before<=0&&combat.swing>0&&p.grounded&&!p.swim?SWING[combat.combo]:null;
 if(cutting){
   // 베는 동안에는 발이 땅에 붙는다. 칼을 거둘 때가 되어야 걸음이 풀린다.
   const s=1-combat.swing/cutting.long,free=s<.74?.06:.5;input.x*=free;input.z*=free;input.jump=false;
   lunge(cutting,s,dt);
 }
 if(input.x||input.z||input.jump||before>0||!ice)sat=false;
 // 뛰거나 물·얼음·굴에 들어서면 등에서 내린다. 얼리기와 활공으로 푸는 길은 두 발로 간다.
 if(pony.riding&&(input.jump||p.swim||!p.grounded&&p.vy<-4||up||ice||!wild&&(ground(p.x,p.z)<-.48||places.inside(p)||places.floor(p)!==undefined)))pony.dismount(p,input.jump?()=>false:roomy);
 const whisper=pony.step(p,region(),dt,roomy);
 if(whisper==='notice')say('풀숲에 하얀 갈기가 보인다. 귀를 쫑긋 세우고 이쪽을 본다.',5);
 if(whisper==='fled')say('발소리에 놀라 저만치 달아났다.',3.4);
 combat.cold=mill.met;
 if(!up)combat.update(pony.riding?{...p,y:p.y+9}:p,wild?'field':ice,dt,ice?()=>1.5:wild?meadowY:ground,(x,z,y)=>blocked(x,z,y,walls(),.58));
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
 }else if(ice){
   p.lift=0;
   blizzard.blow(p,dt);
   if(aloft(combat,p))input.glide=true;
   advance(p,input,iceBlocks,dt,1.5,true,dashing);
   const era=chat.open?null:hill.read(p);
   if(era){fx.start('freeze');save();say(layerNotes[era],5.5)}
   const i=windy()?blizzard.touch(p):-1;
   if(i>=0&&!chat.open)openSheet(i);
 }
 else if(wild){
   p.lift=0;
   advance(p,input,field.blocks,dt,undefined,false,dashing,plain);
   const news=field.step(p,dt);
   if(news){fx.start(news.event==='feather'?'freeze':'snap');save();say(news.text,4)}
 }
 else{
   places.step(p,dt,thaw.floes,thaw.melt);
   last.blow(p,dt);
   if(p.lift>0)input.glide=true;
   advance(p,input,blocks,dt,places.floor(p),false,dashing);
 }
 p.fine=places.whole;
 if(!up&&!film&&!practice&&!chat.open&&!last.flying){const news=sown.step(p,region(),dt,thaw.floes);if(news)sprouted(news)}
 if(dashing&&!combat.dash)p.vx=p.vz=0;
 if(combat.trial){
   fence(p);
 }
 if(last.flying&&last.step&&p.grounded&&!aground)say(lastLines.fell,4);
 aground=p.grounded;
 if(!kit&&p.kit){save();say('활공막을 챙겼어요! 점프를 길게 누르세요',2.5)}
 if(!wild&&!ice&&!arrived&&p.grounded&&Math.abs(p.x)<19.99&&p.z<=5&&!p.swim){
   arrived=true;save();say('물돌마을 도착 · 나침반을 눌러 길을 확인하세요');
 }
 avatar.position.set(p.x,p.y,p.z);avatar.rotation.y=p.face;
 still+=dt;if(!shown)return;
 const speed=Math.hypot(p.vx,p.vz);
 animateLimbs(avatar,still,!p.swim&&!combat.dash&&speed>.45,input.run,
   {airborne:!p.grounded,gliding:p.gliding,vy:p.vy,landing:p.land,
    speed:speed/avatar.scale.x});
 still=0;
 if(pony.riding){if(gear)gear.ride(ponyView.seat,ponyView.beat,ponyView.rush);else avatar.position.y+=.62;}
 if(gear){if(sat)gear.sit();return}
 const tail=avatar.userData.scarfTail;
 tail[0].rotation.z=.96+.12*Math.sin(clock*4);
 tail[0].rotation.x+=.42;
 tail[1].rotation.x+=.13*Math.sin(clock*5);
 avatar.position.y+=avatar.userData.bob||0;
}
function tick(ms){
 if(note.open||document.hidden){previous=0;requestAnimationFrame(tick);return}
 if(previous)keepPace((ms-previous)/1000);
 // 느린 기기에서는 그림자를 한 프레임 걸러 다시 그린다.
 renderer.shadowMap.autoUpdate=!pace.light||(beat=!beat);
 const dt=previous?Math.min((ms-previous)/1000,.075):1/60;
 previous=ms;clock+=dt;
 music.update(moodOf({temple,film:film&&film.id!=='send'&&film.id!=='bind',soaring:last.flying||film,trial:combat.trial,foe:combat.foe,aboard:ship.aboard,riding:pony.riding,wild,ice,z:p.z}),dt);
 if(flight)flight.mist+=((flight.landed?0:1)-flight.mist)*(1-Math.exp(-dt*(flight.landed?3.2:9)));
 if(flight?.landed&&flight.mist<.35)flight=null;
 if(temple){
   $('mist').style.opacity=flight?.mist??temple.mist??0;
   if(!flight||flight.landed)stepTemple(dt);
 }
 if(temple){
   landscapeArt?.update(clock);outfit.sway(clock,dt);
   templeHud();sky.material.uniforms.twilight.value=temple.dusk();
   renderer.render(temple.scene,camera);requestAnimationFrame(tick);return;
 }
 if(cue&&!film&&!chat.open&&ice&&(cue.wait-=dt)<=0){const {id}=cue;cue=null;play(id)}
 // 마지막 장면의 끝에서 루미라가 날아오른다.
 if(film?.id==='wake'&&film.t>9.6)combat.queen.calm=null;
 if(ice)blizzard.step(windy()||combat.blowing,dt,combat.trial&&combat.queen);
 mound();
 if(film){
   const before=film.t;
   film.t+=dt;fx.update(film.id,before,film.t);
   if(film.id==='send'&&before<MORNING&&film.t>=MORNING)film.far=!!faraway;
   // 끝 카드는 읽을 만큼 읽고 스스로 닫는다.
   if(film.id==='send'){if(film.t<MORNING)p.y-=1.5*dt;film.t=Math.min(film.t,duration.send-.01)}
   if(film.t>=duration[film.id])endFilm();
   // 별이 가득한 밤이 하얗게 걷히고 다른 배가 나타난다.
   if(film?.far){
     $('mist').style.opacity=smooth(MORNING+1.1,MORNING,film.t);$('card').hidden=film.t<CARD;$('skip').hidden=!$('card').hidden;
     faraway.other(film.t-MORNING,dt);speak();renderer.render(faraway.scene,camera);requestAnimationFrame(tick);return;
   }
   $('card').hidden=film?.id!=='send'||film.t<CARD;$('skip').hidden=!$('card').hidden;
 }
 if(film){
   if(film.id==='ride'){
     const u=smooth(.23,2.43,film.t);
     p.y=1.5+(walkY-1.5)*(up?1-u:u);
   }
   if(film.id==='dawn'&&film.t>=11.3)alongside('dock');
   else if(afloat())Object.assign(p,onDeck(BERTHS[berth],film));
   if(course[film.id])Object.assign(p,aboard(film.id,film.t));
   avatar.visible=film.id!=='meet'&&!(film.id==='sail'&&film.t<1.94)&&!(film.id==='send'&&film.t>=MORNING);
   avatar.position.set(p.x,p.y,p.z);avatar.rotation.y=p.face;
   animateLimbs(avatar,dt,false,false,film.id==='send'?{airborne:true,gliding:true,vy:-1.5}:{});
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
 }else if(flight){
   animateLimbs(avatar,dt,false,false,{});follow(dt);
 }else if(!chat.open){
   const n=Math.max(1,Math.ceil(dt*90));
   for(let i=0;i<n;i++)simulate(dt/n,i===n-1);
   follow(dt);hud();
   if(cast>0&&gear){cast=Math.max(0,cast-dt);gear.reach(Math.sin(Math.PI*cast*2))}
 }
 chapterCard();
 const route=ship.aboard?passageState(ship.s):null;
 const snowy=film?.id==='hours'||(route?.ice??ice);
 town.visible=!snowy&&!wild;if(fieldView)fieldView.root.visible=wild;snow.visible=snowy;
 $('mist').style.opacity=route?.mist??flight?.mist??(film?.id==='send'&&film.t<MORNING?smooth(MORNING-.8,MORNING,film.t):0);
 scene.fog.color.setHex(snowy?0xc7dafe:0xaedcfa);
 scene.fog.density=snowy?.0051:.0055;
 dusk+=((combat.trial||practice&&!combat.crowned?1:0)-dusk)*(1-Math.exp(-dt*3));
 hush+=((film?.id==='seat'&&film.t<14.6||ice&&night&&!film||!ice&&last.flying||film?.id==='bind'&&film.t>4.4||film?.id==='send'&&film.t<MORNING?1:0)-hush)*(1-Math.exp(-dt*1.8));
 if(film?.id==='send'&&film.t>=MORNING)hush=0;
 const dim=Math.max(dusk,hush);
 sky.material.uniforms.twilight.value=dim;
 if(landscapeArt)landscapeArt.nightfall.value=snowy?0:hush;
 frostSeal.visible=dusk>.01;
 frostSeal.material.opacity=dusk*(.33+.043*Math.sin(clock*2.76));
 scene.fog.color.lerp(evening,dim);
 scene.fog.density+=dusk*.019;
 sun.color.setHex(snowy?0xffedc3:0xffebbd).lerp(evening,dim*.66);
 sun.intensity=(snowy?2.08:2.38)-.88*dim-.47*aurora-(snowy?0:.75*hush);
 ambient.intensity=(snowy?1.45:1.34)-.49*dim-.26*aurora-(snowy?0:.3*hush);
 if(snowy){
   glacier.update(clock,dt,blizzard.level);
   drawDrift(clock,dt,p,windy(),film,camera.position);
   drawHill.update(clock,dt,film,ice&&!film&&!chat.open&&hill.aim(p)?.melt,hush);
   bloom(combat.crowned&&!practice&&!cue&&(film?.id!=='wake'||film.t>6.2),dt,film?.id!=='wake');
 }
 else people.update(clock,p,speaker?.id==='captain'?{id:'sail',t:.8}:speaker?.id==='yeoul'?{id:'meet',t:.8}:film,dt);
 locals.update(clock,p,speaker?.id,dt);
 drawLast.update(clock,dt,film,snowy,p,hush);
 if(speaker)talkCamera();
 shade(p,ship.aboard||wild,ice);animatePilot?.(clock);
 const powered=race.update(clock,dt,film?.id==='ride'?p.y:up?walkY:1.5);
 fx.water(clock,p,mill.open&&!snowy,powered);fx.wind(clock,snowy?blizzard.level:0);
 locals.reply.visible=lettersState.replied;
 village.update(clock,powered||film?.id==='meet'&&film.t<2.1);
 const sailing=route?route.hoist:film?.id==='sail'?film.t:mill.sent?12:-1;
 launch.update(clock,sailing,village.wheel.rotation.z);
 quay.update(sailing);
 if(snowy||route)ship.draw(clock,avatar,camera,p);
 if(route){
   sky.position.copy(camera.position);sun.target.position.copy(avatar.position);
   sun.position.copy(sun.target.position).add(sunOffset);
 }
 combat.stopped=held;
 sprouts.draw(p,region(),clock,film||flight?0:dt,yaw);
 ponyView.update(pony,film||flight?0:dt,clock,floorAt,pony.here&&pony.land===region()&&!route&&!snowy&&(wild||!hills||!buried(camera.position,pony,1.6,pony.y+3,hills)));
 outfit.tint();outfit.sway(clock,held>0?dt*.06:dt);finish.step(held>0?dt*.06:dt,snowy?()=>1.5:floorAt);
 if(!snowy&&!wild)drawRack(closet,clock);
 // 새 옷이 걸리면 한 번만 알린다.
 if(closet.owned.length>hung&&!film&&!flight&&!chat.open&&!cue&&!combat.foe&&!practice&&clock>until&&!route){hung=closet.owned.length;save();say('별돛나루 옷걸이에 새 옷이 걸렸다.',5)}
 battle.update(p,snowy||wild&&'field',clock,dt,avatar,floorAt,!ship.aboard&&!film&&!chat.open,yaw);
 avatar.userData.breeze?.(p,combat,dt,clock,reducedMotion.matches);
 battleHud();
 landscapeArt?.update(clock);
 adjustResidents(camera);
 waves(clock,!snowy&&(wild||p.z>69)&&!film&&!route,p,pace.light);
 if(wild)fieldView?.update(clock,dt,p);
 else if(!snowy){sky.userData.windField(clock,p);land(clock);harbour.update(clock,course[film?.id]?.(film.t));drawFloes(clock,dt);drawStir(clock,dt,p,yaw,film)}
 paths?.update(clock,snowy);
 if(craft&&(craft.root.visible=beside()))craft.update(clock,berth,afloat());
 specks.look(camera,pace.light?.012:.003);
 // 숨긴 땅의 물건까지 프레임마다 자리를 다시 셈하지 않는다.
 for(const land of [town,snow])land.matrixWorldAutoUpdate=land.visible;
 renderer.render(scene,camera);
 requestAnimationFrame(tick);
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
if(practice){
 document.body.classList.add('rehearsal');
 arena();$('practice').href='./';text('practice','연습 끝내고 탐험으로');
}
if(!classic)$('practice').href=practice?'?pilot':'?pilot&boss';
// 활공막을 얻기 전에 별들판이나 사당부터 다녀온 아이에게 첫 장면을 다시 틀지 않는다.
// 갑판에서 창을 닫았으면 갑판에서 잇는다.
const adrift=!fresh&&!practice&&!preview&&!book.inside&&data.aboard===true;
const boarding=fresh||adrift?voyageOut():null;
const early=!fresh&&!practice&&!book.inside&&!data.kit&&!arrived&&!data.field?.here&&!book.cleared.length;
// 첫 장면에 나오는 범선은 화면을 열기 전에 마련한다.
// 배 가까이에서 시작하면 화면이 열리기 전에 띄워 둔다.
const mooring=(fresh||early||!practice&&!ice&&beside()&&Math.hypot(p.x-BERTHS[berth].x,p.z-BERTHS[berth].z)<45)?moor().then(take,error=>console.error('우주 범선',error)):null;
// 1.0의 들판이나 연구실에서 멈춘 기록은 새 별들판에서 잇는다.
const wander=['field','ridge','lab'].includes(book.door)&&book.inside;
// 구슬을 얻은 뒤 지킴이의 말을 듣다 닫은 기록도 해안에서 잇는다.
if(wander||book.inside&&book.cleared.includes(book.door))book.returnHome();
if(!book.inside&&!early)rouse();
// 칼빛·타격·필살기는 처음 보일 때 셰이더를 만드느라 화면이 1초 가까이 멎었다.
// 로딩 화면 뒤에서 한 번 다 그려 둔다. 풍경은 어차피 첫 화면에서 그리므로 뺀다.
function rehearse(){
 const kept=[];
 for(const root of scene.children){
   if([snow,sky].includes(root))continue;
   // 풍경은 보이는 것만, 화면 밖까지 한 번 그린다. 처음 간 곳에서 멎지 않는다.
   if([town,port].includes(root)){root.traverse(o=>{if(o.isMesh&&o.frustumCulled){kept.push([o,o.visible,true,1]);o.frustumCulled=false}});continue}
   root.traverse(o=>{
     const range=o.geometry?.drawRange;
     kept.push([o,o.visible,o.frustumCulled,range?.count]);
     o.visible=true;o.frustumCulled=false;if(range&&!range.count)range.count=3;
   });
 }
 renderer.render(scene,camera);
 for(const [o,visible,culled,count] of kept){o.visible=visible;o.frustumCulled=culled;if(count===0)o.geometry.drawRange.count=0}
}
tidy(scene);dimReflection(port);dimReflection(snow);soundLabels();
// 셰이더를 하나씩 기다리면 첫 화면이 몇 초 굳는다. 한꺼번에 맡겨 두고 다 되면 그린다.
const [deckhouse]=await Promise.all([boarding,Promise.resolve(mooring).then(()=>renderer.compileAsync(scene,camera))]);
if(early||fresh&&!deckhouse)arrive();
tick(0);rehearse();hills=specks.add(town,ground);specks.add(snow);fx.open();
if(deckhouse){deckhouse.enter(adrift?cabinFor():null,data.deck);numbers=deckhouse.state.set;temple=deckhouse;document.body.classList.add('inside','starship');text('start',adrift?'별로 내려가기':'건너뛰고 별로 내려가기');templeHud()}
$('load').hidden=true;
if(!mooring&&!practice)moorLater().catch(error=>console.error('우주 범선',error));
if(book.inside){
 // 사당에서 창을 닫았다 열면, 나왔을 때 들어갔던 문 앞에 서 있어야 한다.
 const g=gates.find(g=>g.id===book.door);
 if(g){const z=g.z+(g.id==='water'?.9:1.3);Object.assign(p,{x:g.x,z,y:g.ice?1.5:ground(g.x,z)})}
 visit(book.door);
}
else if((wander||data.field?.here)&&!ice&&!temple)crossOver(true,'field');

if(params.has('audit')){
 window.preview={launchParcel,get faraway(){return faraway},pace,specks,sown,music,fx,field,pony,closet,dress,look(v){yaw=v;pitch=.2},get wild(){return wild},get flight(){return !!flight},get temple(){return temple},visit,last,p,ship,combat,thaw,places,blizzard,hill,lettersState,book,paths,get ice(){return ice},camera,scene,blocks,renderer,get yaw(){return yaw},get arrived(){return arrived},get complete(){return mill.sent},mill,get up(){return up},get film(){return film},wheel:village.wheel};
}
