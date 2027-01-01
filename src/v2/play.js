import {releaseRoom} from './roomLifetime.js';
import {terrainDetail} from './terrainDetail.js';
import {pickApproach} from './streamPolicy.js';
import {stageDoor,cancelApproach} from './RoomModelLoader.js';
import {prepareDepth} from './prepareDepth.js';
import * as T from 'three';
import {bindFolio,openFolio,icon,emblem,destinationStatus,directBattle,finalNote,placeNames} from './atlas.js';
import {buildKid,animateLimbs} from '../sphere/Character.js';
import {atmosphere} from './air.js';
import {detail as artLevel,load as artBudget,panel as artPanel,motion as artTime} from './artDirection.js';
import {valley,lake,groundShade} from './valley.js';
import {bellTrail} from './bellTrail.js';
import {windMail} from './windMail.js';
import {fogHarbor,harborWalls,stations as fogStations} from './fogHarbor.js';
import {postArt,mountainArt,wharfArt,canopyArt,compassArt,budArt,armoryArt,rimeArt,wildlifeArt,lumiraArt,thawArt,lodgeArt} from './wildflowers.js';
import {windPosts} from './swallows.js';
import {slipstream} from './slipstream.js';
import {walkingGuide} from './guidance.js';
import {itinerary,shipLead} from './itinerary.js';
import {serviceNote,repairs} from './engine.js';
import {nextAction,milestones,questNames} from './travelNotes.js';
import {postOffice} from './postOffice.js';
import {bookmark,recoverScene} from './sceneMemory.js';
import {shoreLights} from './shore.js';
import {tracks} from './snowprint.js';
import {viewfinder} from './viewfinder.js';
import {landscape} from './landscape.js';
import {breeze} from './breeze.js';
import {sunbreak} from './sunbreak.js';
import {residentDetail} from './model.js';
import {windrose} from './windrose.js';
import {landmarks} from './landmarks.js';
import {grass as grassAt,road as roadAt,ground,clamp,smooth,atGate,gateAxis} from './ground.js';
import {trail as fieldPath,fieldwork,inherit,area as plain,land as meadowY,PORT,BERTH,TREE,FIRE,BELL,NEST,mapScrap} from './field.js';
import {RULES} from '../data/forage.js';
import {INGREDIENTS,RECIPES} from '../data/recipes.js';
import {explorer,advance,blocked} from './travel.js';
import {steed} from './steed.js';
import {frostMane} from './frostMane.js';
import {wardrobe,OUTFITS} from './wardrobe.js';
import {deckArea,coastFloor,readyAtDeck,placePlayer} from './duelDeck.js';
import {postmastersPier} from './duelView.js';
import {postGuide,waitingPost,preferred,atBlade,envelopeOpen} from './dispatch.js';
import {fencingHint,parryCue,holdDistance,instructions as fencingTips} from './fencing.js';
import {lessonFor,coastRounds,setPartner,guide as coaching,chooseLesson} from './lessons.js';
import {score,moodOf} from './score.js';
import {seeds,spots as hidden} from './seeds.js';
import {tidy,dimReflection} from './tidy.js';
import {thin,buried,steadySun} from './pace.js';
import {nearShadow} from './nearShadow.js';
import {visibleBeds} from './visibleBeds.js';
import {bindDisplay} from './display.js';
import {primeSail} from './fairwind.js';
import {footfalls} from './footfall.js';
import {seedsView} from './seedsView.js';
import {costume,rack} from './costume.js';

import {moor,onDeck,hullBlocks,BERTHS} from './moor.js';
import {buildHarbour,course,aboard,helm,canvasAt,DECK} from './harbour.js';
import {buildVillage} from './village.js';
import {controller} from './input.js';
import {padText} from './pad.js';
import {V,palette} from './paint.js';

import {buildLaunch} from './launch.js';
import {buildRace,walkY} from './race.js';
import {crew} from './crew.js';
import {conversations} from './conversations.js';
import {restore,running,operate,spots,nearby,labels} from './mill.js';
import {frost} from './frost.js';
import {fishingHole} from './fishingHole.js';
import {observation,restorePool,watchPool} from './lakeNotes.js';
import {floes} from './floes.js';
import {gale} from './gale.js';
import {drift} from './drift.js';
import {spring} from './spring.js';
import {chapters,chapterHeading,satchel,wetLetters,snowLetters,afterAll,erasedNotes,erasedAll,shoreTalk,layerNotes,hillLines,hillTalk,pageNotes,pageLines,wonder,lastLines} from './chapters.js';
import {farewell,spots as leaves,perch,gusts,PAGES,LENGTH} from './last.js';
import {lantern} from './lantern.js';
import {layers,area,seat,eras,BASE,H,waxLeaf} from './layers.js';
import {outcrop} from './outcrop.js';
import {imprintNote,leafText} from './rubbing.js';
import {postKit,sceneryKit} from './postalArt.js';
import {fittings} from './neighbours.js';
import {canReceive,returnNote,windward} from './returnLetter.js';
import {warped,guardian,unseal,releaseStamps,liberated,goddessPages} from './unseal.js';
import {stir,order,SUN} from './stir.js';
import {stirred} from './stirred.js';
import {clockScene,returnPreview} from './afterglow.js';
import {warmInstrument,flock,glacierTime,courtyards} from './awakened.js';
import {sideTrails,writeLeads,thirdLeaf} from './shoreNotes.js';
import {duration,caption,frameShot,chimes,MORNING,CARD} from './scenes.js';
import {signalScore,signalTime,farewellLine} from './signalScore.js';
import {restoreEcho,remembered,deliver,postscript,replyToWind,windWords,answerFrom,threadLog} from './postmark.js';
import {aviator} from './aviator.js';
import {pilotLight} from './pilotLight.js';
import {weatherTimber,contacts} from './finish.js';
import {dressQuay} from './quay.js';

import {buildGlacier} from './glacier.js';
import {residents} from './residents.js';
import {ferry,passageState,passage} from './ferry.js';
import {battleView} from './battle.js';
import {counterWind} from './counterWind.js';
import {snowFrame} from './moonFrame.js';
import {moonLesson,storyCoach} from './moonLesson.js';
import {restTime} from './crown.js';
import {HIGH,SWING,duel,fence,aloft,bladeStep,DODGE_WAIT,RETURN_TIME,LAST_STEP,LANE,DIZZY,facesRock} from './duel.js';
import {BLOOM,REFILL,CHAMBER,QUICK_OPEN,QUICK_CLOSE,releaseCue} from './arsenal.js';
import {recoil} from './armory.js';
import {warning} from './patterns.js';
import {names,jobs,conversation,letters,memo} from './letters.js';

import {journey,dock,ridge as featherTrail,canVisit,destinations as routes,gates} from '../core/Journey.js';
import {shrinePaths} from './shrinePaths.js';
import {loadVista} from './shrineVista.js';
import {MARKS,markSvg} from '../data/marks.js';
import {SHRINE_COLORS} from '../data/shrineColors.js';
const params=new URLSearchParams(location.search),practice=params.has('boss');
// Five actual startup milestones. A slow network may keep one stop lit
// for a while. Preserve the recovery action until the first playable frame.
const landing=document.getElementById('load');
function preparing(stage,title){
 if(landing.dataset.failed)return;
 landing.dataset.stage=stage;
 performance.mark('mumu-load-'+stage);
 if(document.getElementById('recovery').hidden)landing.querySelector('small').textContent=title+'…';
}
preparing(2,'해안의 높낮이를 그리는 중');
// ?chapter=2, 3, 4, 5, 6 은 그 장 첫머리부터 해 보는 미리보기다. 저장은 읽지도 쓰지도 않는다.
const chapter=params.get('chapter');
const endingPreview=chapter==='6'&&params.has('echo');
const preview=!practice&&/^[2-6]$/.test(chapter)?Number(chapter):0;
// 전투 연습 바로 가기는 저장과 분리된 4장 미리보기에서만 한 번 실행한다.
const rehearsal=preview===4&&gates.find(g=>g.id===params.get('court'));
// Open an actual puzzle on the disposable chapter-four journey. The
// existing court link still starts a boss fight and takes precedence.
const walkIn=preview===4&&!rehearsal&&gates.find(g=>g.id===params.get('shrine'));
// ?ridge opens just before the first flight. No preview can import a
// player's earlier quest state, route, photo album or progress.
const summit=params.has('ridge')&&!practice&&!params.has('chapter');
const spar=params.has('spar')&&!summit&&!practice&&!params.has('chapter');
let lesson=spar?lessonFor(params.get('spar')):null;
const relayLesson=()=>lesson?.id==='relay';
const ternLesson=()=>lesson?.id==='tern'||relayLesson();
let range=spar&&!lesson.close;
let waiting=spar,atTheLine=range;
const visiting=summit||spar||practice||preview>0||chapter==='0';
const blank={getItem:()=>null};
const book=journey(visiting?{local:()=>blank,tab:()=>blank,practice:true}:{});
let data=summit||spar?{kit:true,landed:true}:book.coast;
// 제4장 미리보기에서는 사당 문 앞에서 E를 누르면 푼 것으로 친다. 해안이 바뀌는 모습을 바로 보기 위해서다.
// 제5장은 사당 여섯을 모두 풀고 나온 자리에서, 종장(6)은 눈언덕까지 읽고 마을로 돌아온 자리에서 시작한다.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const returning=returnPreview(preview,params.get('after'),rehearsal||walkIn);
const staged=returning?.cleared??(preview>=5?gates.map(g=>g.id):[]);
if(preview>=4)Object.defineProperty(book,'cleared',{get:()=>staged});
const classic=!params.has('pilot');
const floraReady=postArt();
// Overlap character downloads with building the port, before the first draw.
const navigatorReady=classic?import('./navigator.js'):null;
if(classic){
 document.body.classList.add('navigator');
 const style=document.createElement('link');
 style.rel='stylesheet';style.href='assets/v2/navigator.css';document.head.append(style);
}
// 기록이 하나도 없는 새 여행만 우주 범선에서 시작한다. 도중에 닫았으면 범선에서 다시 연다.
const fresh=!practice&&!preview&&!book.inside&&!book.progress&&(!Object.keys(data).length||data.landed===false);
// Start the ship beside the pilot and terrain. If it arrives before the
// loading screen lifts, compile its paint together with the other materials.
let vessel=null;
const craftReady=practice?null:moor().then(ship=>vessel=ship,error=>{console.error('우주 범선',error);return null});
let landed=!fresh;
if(fresh)import('./starship.js').then(m=>m.prefetch()).catch(()=>{});
if(practice)data={kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,glacier:true,cleared:[false,false,true],stamped:true};
if(preview)data={kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,glacier:true,bread:1};
if(preview>=3)Object.assign(data,{bread:2,cleared:[false,false,true],sheets:[true,true,true],stamped:true,replied:true});
if(preview>=4)Object.assign(data,{crowned:true,glacier:preview===5||!!(rehearsal||walkIn)?.ice});
if(returning)Object.assign(data,returning.data);
if(preview>=5)Object.assign(data,{erased:[...order],stirred:[...order]});
if(preview===6)Object.assign(data,{hill:{seen:[...eras],string:2}});
// This shortcut replays a completed send with sample questions. Keep the
// journal, ship clock and closing card in the same state on reboarding.
if(endingPreview)data.last={tied:true,sent:true,pages:[
 {at:'wheel',text:'내일의 빛이 어제의 나를 찾을 수 있을까?'},
 {at:'ridge',text:'별고리는 왜 거꾸로 돌았을까?'},
 {at:'hill',text:'내일은 누가 이 배를 타게 될까?'}]};
const purified=releaseStamps(data.purified,book.cleared);
const mill=restore(data),fx=chimes();
let up=mill.met&&!data.glacier&&data.up===true,film=null;
const sown=seeds(data.seeds);
const coach=storyCoach();
const combat=duel({...data,hearts:sown.hearts},combatEvent),lettersState=letters(data,mill,combat.won);
combat.rehearsal=practice;
if(spar){setPartner(combat.foes[0],lesson);combat.recover();combat.cold=lesson.kind==='water'}
let ice=mill.sent&&data.glacier===true;
let keeperReady=ice?rimeArt():null;
let mothReady=ice?lumiraArt():null;
let thawReady=ice?thawArt():null;
let lodgeReady=ice?lodgeArt():null;
let coastReady=!ice&&!fresh?wildlifeArt():null;
if(ice)fx.crossing();
// 별들판. 해안과 따로 있는 섬이라 처음 건너갈 때 짓는다.
const field=fieldwork(data.field??inherit(book.progress),{legends:()=>book.cleared.length===6});
let wild=false,fieldView=null,flight=null;
// 나루의 옷걸이와 어린 서리갈기.
const closet=wardrobe(lesson?.coat?.id??data.outfit,()=>spar?{stamped:true,song:true,crowned:true}:
 ({stamped:lettersState.stamped,song:field.song,crowned:combat.crowned}));
const pony=steed(data.steed,{ready:()=>lettersState.replied&&!practice});
let hung=Number.isInteger(data.hung)?data.hung:1,saddle=0;
const walls=()=>wild?field.blocks:ice?iceBlocks:blocks,floorAt=(x,z)=>wild?meadowY(x,z):ice?1.5:coastFloor(x,z);
if(ice)up=false;
const $=id=>document.getElementById(id);
const coarsePointer=matchMedia('(pointer:coarse)');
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
const explorerModel=buildKid({jacket:0x648249,hasCap:false,scarf:0xff5319});
let avatar=explorerModel;
let gateNotice=false;
let yaw=0,pitch=.22,clock=0,previous=0,notice='',until=0,arrived=mill.met||ice||data.arrived===true;
const note=$('note'),MUSIC_KEY='mumuplanet.audio.music.v1',music=score(()=>fx.device);
const audioStory=signalScore(fx);
try{music.on=localStorage.getItem(MUSIC_KEY)!=='off'}catch{}
// 사당은 해안과 같은 엔진에서 열린다. 여섯 곳의 규칙은 temple.js가 돌리고 여기서는 화면과 조작만 잇는다.
let temple=null,pressed={};
let tabletUntil=0;
const TOUCH_KEYS=/(^|· |\/ )[EQR] (— )?/g;
let temples=null,shrineManager=null,stagedGate=null;
const chime={glass:i=>fx.glass(i),crank:()=>fx.start('set'),land:()=>fx.start('snap'),open:()=>fx.start('freeze'),click:()=>fx.start('set'),route:()=>fx.start('stir'),sail:()=>fx.start('ride'),ring:()=>fx.start('stir'),bump:()=>fx.start('snap')};
let craft=null,cabin=null,bulk=[];
let numbers=data.deck?.set;
const chat=$('chat');
const {pace,report}=bindDisplay(renderer,visiting,resize),specks=thin();
const inspectArt=artPanel(renderer,params);
const climate=atmosphere({grass:grassAt,road:roadAt,land:meadowY,trail:fieldPath,camera,
 occupied:(x,z,wild)=>wild
   ?field.sites.some(s=>(x-s.x)**2+(z-s.z)**2<(s.trap?23:4))
   :blocks.some(b=>Math.abs(x-b.x)<b.w*.75+.22&&Math.abs(z-b.z)<b.d*.75+.22)
});
let tall=innerHeight,beat=false,lastDepth=-1;
const viewSize=new T.Vector2();
resize();window.addEventListener('resize',resize);
// Bind keyboard, touch and gamepad once. Until the walking rig is on board
// only steering and a queued skip are possible. Never replay held actions.
let skipRequested=false,openingFrame=0,shorePrepared=false;
let commands={action:()=>{skipRequested=true}};
const controls=controller(Object.fromEntries(
 'look centre toggle action reset strike dodge bow spell gun releaseArt cancelArt sight freeze art call'.split(' ')
 .map(key=>[key,(...args)=>commands[key]?.(...args)])));
function steerOpening(ms){
 openingFrame=requestAnimationFrame(steerOpening);
 if(audioStory.waiting||document.hidden){previous=0;return}
 controls.pad.poll();
 const dt=previous?Math.min((ms-previous)/1000,.075):1/60;
 previous=ms;clock+=dt;
 audioStory.sync(signalTime(temple,film),music.on);
 const remaining=temple.voyage.end-temple.voyage.t;
 if(remaining>dt)stepTemple(dt);
 templeHud();
 if(remaining<=dt)text('use','착륙 준비 중…');
 $('mist').style.opacity=temple.mist;
 renderer.render(temple.scene,camera);
}
const releaseDepth=[];
const firstSail=fresh&&!data.deck;
if(firstSail)fx.open();
const openingScore=firstSail?audioStory.load():null;
if(firstSail)performance.mark('mumu-flight-request');
const opening=firstSail?await voyageOut(false,await floraReady):null;
const sailing=!!opening;
const nextFrame=()=>new Promise(requestAnimationFrame);
if(opening){
 opening.enter(null,null,true);
 // Link only the visible flight. The assembled deck includes hidden
 // machinery and costumes which are not needed to steer through rings.
 const visible=new T.Group();
 visible.traverse=visit=>opening.scene.traverseVisible(o=>{if(o.material)visit(o)});
 releaseDepth.push(prepareDepth(renderer,camera,opening.scene,visible));
 await renderer.compileAsync(visible,camera,opening.scene);
 performance.mark('mumu-flight-linked');
 for(const program of renderer.info.programs)if(program.isReady())program.getUniforms();
 renderer.render(opening.scene,camera);
 temple=opening;numbers=opening.state.set;
 document.body.classList.add('inside','starship');
 text('start','건너뛰고 별로 내려가기');templeHud();soundLabels();
 $('use').onclick=()=>commands.action();
 $('hush').onclick=()=>{fx.toggle();soundLabels();if(fx.muted)audioStory.pause();else audioStory.load()};
 audioStory.invite(false,()=>{controls.clear();previous=0});
 openingFrame=requestAnimationFrame(steerOpening);
 if(!landing.dataset.failed){landing.hidden=true;performance.mark('mumu-playable')}
 await nextFrame();await nextFrame();
}
const terrainReady=landscape(canopyArt()),peaksReady=mountainArt(),quayReady=wharfArt();
const dialReady=compassArt(),budsReady=budArt(),armoryReady=armoryArt();
const horizonReady=sceneryKit('distance'),stationsReady=sceneryKit('stations');
const collectUniforms=practice?null:fittings();
if(sailing)coastReady=wildlifeArt();

const evening=new T.Color(0x876bc9);
const town=new T.Group(),snow=new T.Group(),port=new T.Group();
scene.add(town,snow);town.add(port);
const pier=postmastersPier(port,combat.fencer);
const pierReady=ternLesson()||sailing?pier.prepare():null;
if(relayLesson())pier.prepareMail();
const harbour=buildHarbour(port);
windrose(port);
const frostSeal=windrose(snow,true);
const launch=buildLaunch(port),race=buildRace(port,mill);
const quay=dressQuay(port);
const wingsReady=practice?null:loadVista('gatehouses');
const [landscapeArt,wharf,buds,armory,rime,coastKit]=await Promise.all([
 terrainReady,quayReady,budsReady,armoryReady,keeperReady,coastReady,pierReady
]);
const village=buildVillage(port,wharf);
if(sailing)await nextFrame();
preparing(3,'풀밭에 들꽃을 심는 중');
const response=landscapeArt?.effects;
combat.patterns=response?.patterns;
const glacier=buildGlacier(snow,landscapeArt),ship=ferry(snow,launch);
const faces=await collectUniforms?.();
const people=crew(port,faces),locals=residents(port,snow,faces,lettersState);
const stopsShot=(x,z,y)=>blocked(x,z,y,walls(),.068);
const stopsPilot=(x,z,y)=>blocked(x,z,y,walls());
const iceBlocks=[...glacier.blocks,...locals.ice];
if(sailing)await nextFrame();
const adjustResidents=residentDetail(scene);
const battle=battleView(scene,combat,landscapeArt,buds,armory,camera,rime,coastKit);
mothReady?.then(battle.dressQueen);
const counterWake=counterWind(scene);
snow.traverse(o=>o.layers.enable(3));
weatherTimber(port);weatherTimber(snow);
port.traverse(obj=>obj.layers.enable(3));
sun.layers.enable(3);scene.children.find(o=>o.isHemisphereLight).layers.enable(3);
const blocks=[...harbour.blocks,...village.blocks,...launch.blocks,...people.blocks,...race.blocks,...quay.blocks,...locals.town,...locals.props,...harborWalls];
const places=stir(blocks,()=>book.cleared,data.erased,stirEvent);
// 사당 안에서 창을 닫았다면 해안이 바뀌는 장면을 아직 못 본 것이다. 예전 저장에는 이 칸이 없어 조용히 지나간다.
const unseen=places.wake().filter(id=>Array.isArray(data.stirred)&&!data.stirred.includes(id));
const thaw=frost(blocks,data.posts,places.vents),lakeside=new T.Group(),drawFloes=floes(lakeside,thaw);
port.add(lakeside);lakeside.traverse(o=>o.layers.enable(3));
const minnows=fishingHole(lakeside,thaw);
let pool=restorePool(data.pool,thaw.found,combat.crowned);
const drawStir=stirred(port,places);
const postSwallows=flock(port,book),timeArch=glacierTime(snow,book);
const flowersAtDoors=courtyards(port,snow,book);
let clockSeen=data.clockSeen===true;
if(sailing)await nextFrame();
const [atlasModels,dial]=await Promise.all([floraReady,dialReady]);
const paths=practice?null:shrinePaths(port,snow,blocks,iceBlocks,book,atlasModels?.reliefs,landscapeArt?.pigment,dial,await wingsReady);
if(paths)sceneryKit('observatories').then(paths.dress);
const blizzard=gale(iceBlocks,data.sheets,()=>thaw.limit),drawDrift=drift(snow,blizzard,rime),bloom=spring(snow,iceBlocks);
function dressThaw(kit){glacier.box.dress(kit);bloom.dress(kit)}
thawReady?.then(dressThaw);
lodgeReady?.then(glacier.furnish);
// 여섯째 사당을 푼 뒤에 솟는 눈언덕.
const hill=layers(iceBlocks,data.hill);
let drawHill;
stationsReady.then(kit=>{locals.dress(kit,lettersState);drawFloes.dress(kit)});
// 새 수첩과 마지막 활공.
const letterCount=()=>thaw.found.filter(Boolean).length;
let echo=restoreEcho(data.echo,combat.crowned,letterCount()),signalSeen=remembered(false,data);
const windLetter=()=>postscript(echo,combat.crowned,letterCount()).pending;
const last=farewell(data.last,()=>({...tale(),found:places.found}),n=>{fx.rise(n-1);say(n<gusts.length-1?lastLines.gust:lastLines.top,3.6)});
let generator=data.generator;
const launchPoint=()=>({x:0,y:gusts.at(-1).top-2,z:89});
combat.shelter=q=>blizzard.lee(q.x,q.z,q.y);combat.brace=blizzard.ram;
// 서리갈기와 맞설 때는 어디로 물러서든 벽이 그쪽을 막아선다.
function facing(){
 if(!ice||!combat.foe)return p;
 if(combat.foe.id===2)return {...p,foe:combat.foe,face:Math.atan2(combat.foe.x-p.x,combat.foe.z-p.z)};
 // While targeting the moth, the stick/keys can place snow independently
 // of the pilot's aim. With no input the last facing still works as before.
 if(combat.trial){
   const {x,z}=controls.direction(yaw);
   if(Math.hypot(x,z)>.16)return {...p,face:Math.atan2(x,z)};
 }
 return p;
}
snow.traverse(o=>o.layers.enable(3));
const windy=()=>ice&&!practice&&combat.won&&!lettersState.stamped;
// 도장을 찍은 뒤의 서리갈기. 바람을 등지고 우체통 옆에 앉는다.
function settle(){
 const at={x:-4.2,z:-18.9};
 combat.foes[2].calm=at;iceBlocks.push({...at,w:2.1,d:1.9,h:5.8});
}
if(lettersState.stamped&&!practice)settle();
if(sailing)await nextFrame();
const sky=valley(town,blocks,landscapeArt,atlasModels),waves=lake(scene,renderer,camera,landscapeArt,sky),land=landmarks(town,blocks,landscapeArt,await peaksReady);
const bells=bellTrail(data.windBells);
const fogPort=fogHarbor(data.fogHarbor);
let harborView,loadingHarbor=false;
let currentView,kiteView,readingWind=false;
scene.add(sky);
const drawPosts=windPosts(town,blocks,atlasModels);
const guidance=walkingGuide(scene,blocks,iceBlocks);
let lensGoal=null,footAim=null,turnToPath=null;
shoreLights(town,snow,atlasModels);
const snowTracks=tracks(snow);
sunbreak(town,landscapeArt);
if(sailing)await nextFrame();
preparing(4,'활공 날개를 펼치는 중');
if(classic){
 const {navigatorPreview}=await navigatorReady;
 avatar=await navigatorPreview(explorerModel.userData.glider,landscapeArt,
   (wing,clasp)=>primeSail(wing,clasp,renderer,camera,scene))??explorerModel;
}
const gear=avatar.userData.sockets;
if(gear)breeze(avatar,landscapeArt);
const outfit=costume(avatar);outfit.wear(closet.worn.id);
const lightPilot=pilotLight(avatar);
const passenger={vx:0,vz:0,face:0},relaxed={hp:1};
const ponyView=frostMane(scene),sprouts=seedsView(scene,sown,atlasModels?.wreath,wharf?.StarPip),drawRack=rack(port,ground);
avatar.scale.setScalar(gear?1.17:.94);
const animatePilot=gear?null:aviator(avatar);
const bracelet=new T.Group(),bands=palette(bracelet);
(gear?.band??avatar.userData.armR.userData.lower).add(bracelet);
for(const y of [-.24,-.156])bands.put('pole',0xffb538,0,y,0,.15,.027,.15);
bands.put('pole',0x2194ba,0,-.198,0,.141,.072,.141);
bands.put('rock',0x7bfbff,-.069,-.19,0,.075,.084,.089);
bands.finish(false);bracelet.visible=mill.met||lesson?.kind==='water';
if(!gear){
 avatar.userData.scarfTail[0].position.x=.12;
 avatar.userData.scarfTail[0].scale.set(1.45,1.54,1.1);
}
scene.add(avatar);
const drawWake=gear?slipstream(scene,avatar):null;
const drawFootsteps=footfalls(scene,avatar);
const drawLast=lantern(port,snow,avatar,last,camera);
let fareArt;
function prepareFinale(){
 if(!drawHill){
   drawHill=outcrop(snow,hill);
   stationsReady.then(kit=>drawHill.furnish(kit));
   sceneryKit('drifts').then(kit=>drawHill.dressSnow(kit));
 }
 if(!mothReady){mothReady=lumiraArt();mothReady.then(battle.dressQueen)}
 return fareArt??=Promise.all([postKit('letters'),import('./meetingLight.js').catch(()=>null),mothReady,sceneryKit('airworks'),sceneryKit('reader')]).then(([kit,m,parts,sky,reader])=>{
   drawHill.dress(kit);
   // A failed or late character download never holds the final gust.
   m?.timeEcho(true).then(figure=>{
     const spirit=drawHill.remember(figure);
     if(spirit)return renderer.compileAsync(spirit,camera,scene);
   }).catch(e=>console.warn('눈언덕 잔상',e.message));
   return drawLast.prepare(kit,m?.meetingLight,parts,renderer,camera,scene,sky,reader);
 });
}
if(!practice&&(hill.opened||book.cleared.includes('strata')))prepareFinale();
const shade=contacts(scene,avatar,town);
const p=explorer();
let cast=0,shown=-1,cardUntil=0,cue=null,remark='',remarkUntil=0;
const post=viewfinder({camera,renderer,ids:data.postcards,preview:visiting,save,announce:say,
 ownsSave:()=>book.current,
 guide:chooseLens,current:()=>lensGoal?.site,
 clear(){controls.clear();previous=0},
 sound:action=>fx.start(action),
 available:()=>!temple&&!film&&!flight&&!combat.foe&&!ship.aboard
});
const loadTemple=()=>temples??=import('./temple.js').then(m=>{return m.temples({renderer,outside:scene,camera,sky,art:landscapeArt,oats:atlasModels?.Oats,book,purified,avatar,armory,say,
 chime:event=>{
   const s=temple?.battle;
   if(event==='hit'||event==='impact'){
     const heavy=event==='impact'||s?.focus;
     fx.fight(heavy?'counter':'hit',heavy,s?.combo||1,s?.contact||'sword',{rank:heavy?2:1},s?.rounds);
     if(!reducedMotion.matches)vibrate('step',heavy?26:11,heavy?.76:.29);
   }else if(event==='hurt'||event==='free')fx.start(event==='hurt'?'snap':'ride');
   else fx.fight(event==='perfect'?'deflect':event);
 },
 onPurified(id){
   if(!unseal(purified,id,book.cleared.includes(id)||book.progress?.cleared.includes(id)))return false;
   save();return true;
 },
 onLeave(from,done){
   tabletUntil=0;
   $('fight').hidden=true;$('hurt').hidden=true;
   temple=null;document.body.classList.remove('inside');text('start','나루로');
   flight={mist:1,landed:true};previous=0;resize();book.returnHome();stopMoving();
   const gate=gates.find(g=>g.id===from),axis=gateAxis(gate);
   if(Math.hypot(p.x-gate.x,p.z-gate.z)<.4)Object.assign(p,atGate(gate,Math.sign(p[axis]-gate[axis])||1));
   // Normal journeys get the orb from the save adapter. A chapter link
   // owns a temporary list instead, and can still reveal the real site.
   if(preview===4&&done&&(walkIn||returning)&&!staged.includes(from))staged.push(from);
   save();rouse();
 },
 openChat})}).then(t=>shrineManager=t).catch(error=>{temples=null;throw error});
function openChat(who,line,label,next,scene,alternative){
 if(who===null){shutChat();return}
 if(scene)chat.dataset.scene=scene;else delete chat.dataset.scene;
 chat.scrollTop=0;
 controls.clear();text('who',who);text('words',line);
 const b=document.createElement('button');b.textContent=label;b.onclick=next;$('answers').replaceChildren(b);
 if(alternative){
   const later=document.createElement('button');later.textContent=alternative.label;
   later.onclick=alternative.choose;$('answers').append(later);
 }
 if(!chat.open)chat.showModal();
 b.focus({preventScroll:true});
}
async function visit(id){
 if(flight||film||temple)return;
 stopMoving();Object.assign(combat,{swing:0,cast:0,dash:0,hurt:0});flight={mist:0,landed:false,room:id};fx.start('ride');
 const gate=gates.find(g=>g.id===id),veil=$('mist');
 veil.classList.add('passage');
 veil.innerHTML=icon(id)+'<span></span>';
 veil.lastElementChild.textContent=gate?.name??'사당';
 veil.setAttribute('role','status');
 const begun=clock;
 try{
   const place=await loadTemple();
   await place.prepare(id);
   retireField();
   cancelApproach();stagedGate=null;
   while(clock-begun<.42)await new Promise(requestAnimationFrame);
   place.sound(!fx.muted);
   await place.enter(id);book.enter(id);
   if(!place.cleared)warmInstrument(id);
   if(place.cleared&&directBattle(id))place.challenge(()=>place.leave());
   temple=place;document.body.classList.add('inside');text('start','사당 밖으로');
 }catch(error){
   console.error('사당',error);if(!temples||!(await temples.catch(()=>0)))temples=null;if(book.inside)book.returnHome();
   say('사당 문이 열리지 않았어요. 연결을 확인하고 다시 해 보세요.',6);
 }
 previous=0;pressed={};flight.landed=true;
}
function stepTemple(dt){
 // A 60 Hz display alternates between 16.6 and 16.7 ms. Don't sample the
 // deck, rig, sails and camera twice for that 0.03 ms rounding error.
 // Keep the puzzle physics and timed dodge steps at their original limit.
 const move=controls.read(0,dt,!!temple.battle),n=Math.max(1,Math.ceil(dt*(temple.ship?55:60))),now=pressed;pressed={};
 // Integrate collisions in short steps. Rigging, deck signs and sails only
 // need one sample for the image we present. Keep interaction order intact.
 const walking=n>1&&temple.ship&&!temple.flying&&!temple.film&&!chat.open&&!now.action;
 // Preserve every collision step and all initial action/hand contacts.
 // The free walk only needs one sampled skeleton per displayed image.
 const stride=n>1&&temple.room&&!temple.battle&&!chat.open&&!now.action&&!now.power&&!now.recover&&!move.jump&&
   !avatar.userData.carrying&&!avatar.userData.workContact&&!avatar.userData.navigator?.poseLayer?.use;
 for(let i=0;i<n&&temple;i++)temple.step(dt/n,{x:-move.x,y:-move.z,run:move.run,
   battlePoseDt:temple.battle?(i===n-1?dt:0):undefined,
   roomPoseDt:stride?(i===n-1?dt:0):undefined,
   deckPoseDt:walking?(i===n-1?dt:0):undefined,jump:i===0&&move.jump,...(i===0?now:{})});
}
// Repeated hidden/disabled writes still invalidate element styles in Chrome.
// Read the live property so closing another overlay cannot stale a HUD cache.
function setHidden(id,hidden){
 const el=$(id);
 if(el.hidden!==hidden)el.hidden=hidden;
}
function templeHud(){
 if(temple.room)setHidden('chapter',true);
 if(temple.battle){
   const s=temple.battle,{name,goal,clue,prompt,move,max}=temple.battleHud;
   const touch=touching(),small=innerWidth<=760||innerHeight<=530;
   const keys=k=>touch||innerWidth<310||innerHeight<=265?'':keyName(k+' ');
   text('place',name);text('goal',goal);text('metres','');
   $('needle').style.transform='';setHidden('use',!prompt);
   if(prompt)text('use',keys('E')+prompt.slice(4));
   setHidden('leap',true);setHidden('frost',true);setHidden('cool',true);setHidden('undo',true);
   const inactive=s.phase==='lost'||s.phase==='free';
   setHidden('fight',inactive);setHidden('hurt',!s.hurt||inactive);
   if(s.hurt)$('hurt').style.opacity=reducedMotion.matches?.12:s.hurt*.85;
   $('hint').classList.toggle('over',!!prompt);text('hint',inactive?clue:'');
   text('hearts','♥'.repeat(s.hearts)+'♡'.repeat(5-s.hearts));
   text('monster',small?name.replace('의 여신','')+' · '+goal.replace('정화 ',''):s.phase==='open'?'빈틈':s.phase==='strike'?'봉인 해제':move);
   text('tell',clue);
   const meter=$('meter'),enemy=$('enemy');
   if(enemy.max!==max)enemy.max=max;
   if(enemy.value!==s.hp)enemy.value=s.hp;
   const life=s.hp/max*100+'%';
   if(meter.style.getPropertyValue('--life')!==life)meter.style.setProperty('--life',life);
   meter.style.setProperty('--beat',s.phase==='warn'?String(1-s.left/s.span):'0');
   techLabel('strike',s.empowered?'반격':'검');
   techLabel('dodge','회피');
   const pistol=$('gun');
   techLabel('gun',s.rounds?'총 '+s.rounds:'장전');
   const gunName=s.rounds?'총 · '+s.rounds+'발 남음':'총 · 장전 중';
   if(pistol.getAttribute('aria-label')!==gunName)pistol.setAttribute('aria-label',gunName);
   if(pistol.dataset.rounds!==String(s.rounds))pistol.dataset.rounds=String(s.rounds);
   $('dodge').style.setProperty('--ready',String(1-s.cool/.79));
   pistol.style.setProperty('--loaded',String(1-s.reload/1.26));
   const spellLabel=s.spellWait?Math.ceil(s.spellWait)+'초':s.charging?'충전':'마법';
   techLabel('spell',spellLabel);
   $('spell').style.setProperty('--charge',s.charge.toFixed(2));
   for(const [id,delay] of [['gun',!s.rounds],['spell',s.spellWait],['dodge',s.cool],['strike',0]]){
     const button=$(id),dim=!!delay;
     if(button.disabled!==dim)button.disabled=dim;
   }
   return;
 }
 setHidden('fight',true);setHidden('hurt',true);
 // toggle(token, undefined) inverts on every frame. Always pass a boolean
 // even in the stretches of deck where there is no interaction prompt.
 const {prompt,power}=temple,offer=!!prompt?.startsWith('E —')&&!chat.open;
 const touch=touching(),words=touch?prompt?.replace(TOUCH_KEYS,'$1'):prompt;
 const mark=temple.errand?.(),at=temple.actor.position;
 const angle=mark?Math.atan2(mark.x-at.x,at.z-mark.z):0;
 const signal=temple.distress,task=temple.task;
 text('place',signal?.source??temple.name);text('goal',signal?.goal??task??temple.goal);
 text('metres',mark?Math.ceil(Math.hypot(mark.x-at.x,mark.z-at.z))+'m':'');
 $('needle').style.transform='rotate('+(angle+temple.actor.camYaw)+'rad)';
 setHidden('use',!offer);
 // 단추에는 지금 할 일 하나만 적는다. 나머지 설명은 안내 줄로 보낸다.
 const [act,...rest]=(words||'').split(' · ');
 if(offer)text('use',skipRequested?'착륙 준비 중…':(touch?'':deviceLine('E　'))+act.replace(/^E — /,''));
 setHidden('leap',!!temple.flying);text('leap','점프');
 setHidden('frost',!power);setHidden('cool',!power);setHidden('undo',!power);
 if(power){
   if($('frost').disabled)$('frost').disabled=false;
   text('frost',(touch?'':deviceLine('Q　'))+'데우기');text('cool',(touch?'':deviceLine('R　'))+'식히기');
 }
 const more=offer?rest.join(' · '):words||'';
 const learning=temple.ship&&!temple.film&&!temple.flying&&!temple.state.book&&temple.state.crank===0;
 // Keep the compass reading live as a gate opens, including on the bridge.
 const tablet=task&&clock<tabletUntil&&(temple.hint()||temple.goal);
 const line=signal?.line|| (temple.powering?(clock<until?notice:more||(touch?'금빛 장치를 찾아요 · 수첩에 단서가 있어요':'금빛 장치를 찾아요 · N 수첩에서 단서 보기')):
   temple.maintenance&&!temple.flying?(more||(clock<until?notice:offer?'':touch?'정비는 선택이에요 · 오른쪽 손잡이로 출항':'N 수첩에 장치 단서 · 오른쪽 손잡이로 출항')):
   temple.voyage?.intro?(touch?'왼쪽 스틱으로 별고리를 따라가요':'WASD로 별고리를 따라가요'):
   temple.shortcut?(touch?'갑판을 둘러보려면 앞으로 걸어가세요':'W로 갑판 탐험 · 난간에서 소포 건지기'):
   learning?offer?'':at.z>6.5?
   (touch?'왼쪽 스틱으로 금빛 길을 따라가세요':'WASD로 금빛 길을 따라가세요'):
   '난간 옆 금빛 손잡이로 다가가세요':clock<until?notice:tablet||more);
 $('hint').classList.toggle('over',!!line&&offer);text('hint',chat.open?'':line);
 if(!temple.ship)return;
 // 범선의 짧은 장면은 해안의 장면과 같은 자막 창을 쓴다. 수첩은 소포를 연 뒤에야 생긴다.
 document.body.classList.toggle('filming',!!temple.film);setHidden('film',!temple.film);
 document.body.classList.toggle('logged',!!temple.state.book);
 const speech=temple.line||'';
 setHidden('speech',!speech);text('speaker','');text('line',speech);
}
// 범선을 못 불러와도 여행은 시작된다. 그때는 나루에 선 채로 연다.
async function voyageOut(gentle,models=atlasModels){
 try{
   const {starship}=await import('./starship.js');
   return cabin=await starship({gentle,opening:fresh&&!data.deck&&!landed,renderer,camera,avatar,models,openChat,ring:(id,n)=>chime[id]?.(n),tell:text=>say(text,3.4),keep:save,
     onWake:()=>{signalSeen=remembered(!landed,data);until=0},
     onLeave(to,sending){
       temple=null;document.body.classList.remove('inside','starship','logged','filming');text('start','나루로');
       previous=0;until=0;resize();stopMoving();
       if(last.powering){
         if(sending&&last.release(cabin.state)){
           generator=null;launchParcel(launchPoint());return;
         }
         generator=structuredClone(cabin.state);last.disembark();
         spawn('ridge');save();say('다시 바람을 타고 오세요. 켠 불은 그대로 남아 있어요.',5);
         faraway=others=null;return;
       }
       if(cabin?.maintenance)generator=structuredClone(cabin.state);
       if(to){comeDown(to);return}
       const rescued=!landed&&!cabin.state.read;
       signalSeen=true;flight={mist:1,landed:true};landed=true;arrive(rescued);save();
     }});
 }catch(error){console.error('우주 범선',error);return null}
}
// 결말에서 소포가 닿을 다른 범선. 받는 동안 화면이 잠깐씩 멎으므로 마지막 장을 적는 대화창이 떠 있을 때 준비한다. 못 받으면 나루에서 맺는다.
let faraway=null,others=null;
function callOthers(){
 prepareFinale();audioStory.load();
 others??=(cabin?cabin.ready(true).then(()=>cabin):voyageOut(true)).then(async ship=>{
   await ship?.rehearse();
   if(ship?.letter)drawLast.useLetter(ship.letter);
   faraway=ship;if(!ship)others=null;
 }).catch(error=>{others=null;console.error('다른 범선',error)});
}
// 범선은 마지막에 내려앉은 자리에 떠 있다.
let berth=BERTHS[data.berth]&&(data.berth!=='ice'||mill.sent)?data.berth:'dock';
const beside=()=>(wild?'field':ice?'ice':'dock')===berth,shore={dock:blocks,field:field.blocks,ice:iceBlocks};
// 우편배로 가 본 곳에만 범선도 내려앉는다.
const letterState=()=>({cleared:book.cleared,purified,answered:last.sent,first:last.pages[0]?.text});
let letterRead=data.letterRead===true&&canReceive(letterState());
const mail=windMail(data.windMail,bells,letterRead);
const canService=()=>mill.sent&&!last.sent&&!last.powering;
const side=sideTrails({places,mail,fog:fogPort,bells,letterRead:()=>letterRead,saved:data.side,
 service:()=>canService()&&!last.flying?shipLead(berth):null});
const cabinFor=()=>({...letterState(),powering:last.powering,maintenance:canService(),outfit:closet.worn.id,read:letterRead,receive(){letterRead=true;save()},at:berth,ports:['dock','field',...(mill.sent?['ice']:[])]});
// The same hull plays the future traveller. Finish that rehearsal before
// giving the deck back to the player, then keep it warm for the last shot.
async function returnToEngine(){
 if(flight||temple||!last.board(p))return;
 controls.clear();stopMoving();flight={mist:1,room:'engine',landed:false};
 try{
   callOthers();await others;
   const deck=faraway??cabin??await voyageOut();
   if(!deck)throw Error('범선을 불러오지 못했어요.');
   deck.enter(cabinFor(),generator??{set:numbers});
   temple=deck;numbers=deck.state.set;
   document.body.classList.add('inside','starship');text('start','바람고개로');
   save();say(repairs(deck.state)<4?'여섯 구슬의 빛을 모으자. 아직 어두운 장치가 있다.':deck.state.lit[4]?'다섯 불이 돌아왔다. 금빛 손잡이를 당기자.':'미리 켠 네 불이 빛난다. 항로 고리만 남았다.',6);
 }catch(error){
   console.error('마지막 항해',error);last.disembark();spawn('ridge');
   say('범선에 닿지 못했어요. 바람을 타고 다시 올라가세요.',6);
 }finally{previous=0;pressed={};flight.landed=true}
}
function anchor(at=berth){
 berth=at;
 for(const list of Object.values(shore))for(let i=list.length;i--;)if(bulk.includes(list[i]))list.splice(i,1);
 bulk=hullBlocks(BERTHS[at]);shore[at].push(...bulk);
}
function take(ship){craft=ship;scene.add(ship.root);anchor()}
function alongside(at=berth){const {step}=BERTHS[at];Object.assign(p,{...step,y:{field:meadowY(step.x,step.z),ice:1.5}[at]??1.76,face:Math.PI,vx:0,vy:0,vz:0,grounded:true,swim:false,gliding:false});yaw=0}
// 널판을 건너 범선에 오른다. 떠오르는 동안 갑판을 준비한다.
// 내 범선 엔진의 숫자. 여행마다 다르고, 별에 내린 뒤에도 갑판에 그대로 남는다.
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
   deck.enter(cabinFor(),canService()&&generator||{set:numbers});
   if(side.active?.key==='service')side.clear();
   numbers=deck.state.set;temple=deck;save();
   document.body.classList.add('inside','starship');text('start','별로 내려가기');
   say(temple.maintenance?'원할 때 정비하세요. 오른쪽 손잡이로 언제든 떠날 수 있어요.':'점화 손잡이를 당기면 다시 떠나요.',5);
 }catch(error){console.error('우주 범선',error);say('범선이 떠오르지 않았어요. 연결을 확인하고 다시 해 보세요.',6)}
 previous=0;pressed={};flight.landed=true;
}
async function comeDown(to){
 flight=film=null;up=false;ice=to==='ice';arrived=true;anchor(to);const over=crossOver(to==='field','berth');if(flight)flight.mist=1;
 await over;if(!wild&&to==='field')anchor('dock');alongside();play('touch',{at:berth});
}
// 하던 여행에도 범선은 나루 옆에 떠 있다. 나중에 받아 와서, 눈앞에서 불쑥 나타나지 않게 안 볼 때 놓는다.
async function moorLater(){
 const ship=await craftReady;
 if(!ship)return;
 await renderer.compileAsync(ship.root,camera,scene);
 const {x,z}=BERTHS[berth],at=new T.Vector3(x,6,z);
 const timer=setInterval(()=>{
   const to=at.clone().sub(camera.position),far=to.length(),ahead=to.normalize().dot(camera.getWorldDirection(new T.Vector3()));
   if(beside()&&!temple&&(far<14||far<110&&ahead>(far<30?-.3:.2)))return;
   clearInterval(timer);take(ship);
 },400);
}
function ashore(){alongside('dock');pitch=.25;say(signalSeen?'붉은 매듭을 묶은 사람을 찾아보자. 금빛 깃발을 따라가세요.':'금빛 깃발을 따라 바람고개로 가세요.',6)}
// 범선이 별에 내려앉는 장면. 범선을 못 받았으면 나루에서 바로 시작한다.
function arrive(rescued=false){if(!craft){ashore();return}film={id:'dawn',t:0,rescued};document.body.classList.add('filming');$('film').hidden=false;speak()}
const afloat=()=>['dawn','touch','rise'].includes(film?.id)?film:null;
function openLog(){
 if(!temple.state.book||temple.film||chat.open)return;
 controls.clear();const log=temple.log();
 text('volume','낡은 수첩');text('title',log.title);note.querySelector('.question').textContent=log.ask;
 $('lane').replaceChildren(...log.pages.map(([tag,line])=>Object.assign(document.createElement(tag),{textContent:line})));
 openFolio();
}
function save(){
 if(practice||spar||film?.replay)return;
 const atGateShot=(film?.id==='stir'||film?.id==='hours'||film?.id==='orbits'||film?.id==='heave')&&paths?.near(p,ice);
 const anchor=atGateShot||nearGate()?{x:p.x,z:p.z,yaw}:null;
 // A return button changes the nearest safe starting point, not the
 // chapter the traveller has reached. Never persist arbitrary fall points.
 const rest=wild||ice||up||ship.aboard?null:p.z>85?'harbour':p.kit&&p.z>38?'ridge':null;
 // Snapshot the cabinets before the shared ship is re-dressed for the ending.
 if(temple?.maintenance||temple?.powering)generator=structuredClone(temple.state);
 return book.saveCoast({clockSeen,side:side.save(),fogHarbor:fogPort.state,windMail:{...mail.state},windBells:[...bells.heard],landed,berth,rest,interrupted:bookmark(film??cue),signal:signalSeen,echo,letterRead,purified:[...purified],postcards:post.cards.save(),generator,deck:landed?numbers&&{set:numbers}:cabin?.state,aboard:landed&&!!temple?.ship,kit:p.kit,arrived,up,glacier:ice,anchor,posts:[...thaw.found],pool,sheets:[...blizzard.found],erased:[...places.found],stirred:[...places.woken],hill:hill.save(),last:last.save(),outfit:closet.save(),steed:pony.save(),hung,seeds:sown.save(),field:{...field.save(),here:wild},...mill,...lettersState,...combat.save()});
}
function spawn(at){
 const kit=p.kit;
 Object.assign(p,explorer(),{kit});
 if(at==='ridge')Object.assign(p,{z:51,y:ground(0,51)});
 if(at==='spar'&&ternLesson())placePlayer(p);
 else if(at==='spar'){
   // Approach along the open track. The old sign and flag are on the west verge.
   const e=combat.foes[0],x=range?1.1:-.72,z=range?53.5:72.86;
   Object.assign(p,{x,z,y:ground(x,z),face:Math.atan2(e.x-x,e.z-z)});
   if(range)e.face=Math.atan2(x-e.x,z-e.z);
 }
 if(at==='village')Object.assign(p,{z:2.6,y:1.5});
 // Stand on the bend of the path, clear of the return plinth in the
 // centre of the lens. The return action is still in immediate reach.
 if(at==='field')Object.assign(p,{x:PORT.x+1.04,z:PORT.z-1.6,y:meadowY(PORT.x+1.04,PORT.z-1.6)});
 if(at==='peak'){const top=field.sites.find(s=>s.kind==='icebloom');Object.assign(p,{x:top.x+2.2,z:top.z+2.6,y:meadowY(top.x+2.2,top.z+2.6),face:.45})}
 if(at==='dock')Object.assign(p,{x:1.3,z:93.4,y:1.76});
 if(at==='glacier')Object.assign(p,{x:3,z:12,y:1.5,kit:true});
 if(up)Object.assign(p,{x:3.65,z:-6.25,y:walkY});
 yaw=at==='spar'?ternLesson()?Math.PI:Math.atan2(combat.foes[0].x-p.x,p.z-combat.foes[0].z):0;
 pitch=ice?.095:up?.41:at==='spar'?.28:.22;until=0;
}
p.kit=summit||spar||practice||preview>0||book.glider;
const homePort=data.rest==='harbour'||data.rest==='ridge'&&p.kit?data.rest:null;
spawn(spar?'spar':ice?'glacier':preview===4?'harbour':homePort??(arrived?'village':data.kit?'ridge':'harbour'));
if(data.anchor&&!up&&paths){
 const {x,z,yaw:angle}=data.anchor;
 const gate=[x,z,angle].every(Number.isFinite)&&paths.near({x,z,grounded:true},ice);
 if(gate){
   const y=ice?1.5:coastFloor(x,z);
   if(!blocked(x,z,y,ice?iceBlocks:blocks)){Object.assign(p,{x,z,y});yaw=angle}
   // An older save may be on a pier after the change of orientation.
   else if(gate.id==='water'){Object.assign(p,atGate(gate));yaw=-Math.PI/2}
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
   if(at==='paper')return {id:'rubbing',label:hill.imprint?'두 발자국 다시 보기':'눈 속의 종이 펼치기'};
   if(at)return {id:'hill',at,label:at==='string'?'끈 줍기':['돌 만져 보기','끈 내려놓기','앉기'][hill.string]};
   if(Math.hypot(p.x-3,p.z+19)<2.65&&p.y<2)return {id:'mailbox'};
   const {calm}=combat.foes[2];
   if(calm&&Math.hypot(p.x-calm.x,p.z-calm.z)<2.8)return {id:'mane'};
   if(Math.hypot(p.x-2.4,p.z-12)<3.6)return {id:'return'};
 }else{
   if(readyAtDeck(p))return {id:'tern',label:combat.ternSeal?'돛새와 다시 겨루기':'돛새와 겨루기'};
   const found=places.near(p);
   if(found)return found;
   const i=mill.met?thaw.near(p):-1;
   if(i>=0)return {id:'reply',i};
   const waterline=mill.met?thaw.look(p):-1;
   if(waterline>=0)return {id:'minnow',pool:waterline,label:combat.crowned?'물속 들여다보기':'얼음 밑 들여다보기'};
   const coat=closet.near(p);
   if(coat)return {id:'coat',coat,label:coat.name+' 입기'};
   const pet=petting();
   if(pet)return pet;
   const spot=post.cards.near(p);
   if(spot)return spot;
   const bell=currentView&&bells.near(p);
   if(bell)return bell;
   const kite=kiteView&&mail.near(p);
   if(kite)return kite;
   const relic=harborView&&fogPort.near(p);
   if(relic)return relic;
   if(!arrived)return;
   if(helm(p))return {id:'helm',label:'배 띄우기 · 별들판으로'};
 }
 // Tori stops walking to greet us at 2.75 m. Offer the conversation at that same distance.
 const near=(ice?locals.ice:locals.town).find(b=>Math.hypot(p.x-b.x,p.z-b.z)<(b.id==='porter'?2.75:2.61));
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
     fieldView=buildField(scene,field,landscapeArt,models,atlasModels,dial);tidy(fieldView.root);fieldHills=specks.add(fieldView.root,meadowY);
     fieldTiles=terrainDetail(fieldView.root);
     fieldBeds=visibleBeds(fieldView.root);
     fieldView.update(clock,0,p,pace.light,camera);
     // 셰이더를 미리 준비해 안개가 걷히는 순간 멈칫하지 않게 한다.
     town.visible=false;await renderer.compileAsync(scene,camera);
   }else while(clock-begun<.42)await new Promise(requestAnimationFrame);
   wild=out;
   if(out)clearTimeout(fieldTimer);
   else if(fieldView)scheduleFieldRetirement();
   if(out&&(book.waypoint===dock||book.waypoint===featherTrail))book.track(null);
   spawn(at);save();
   if(out)announceField();
   else if(at==='dock'&&!sailed.has('home')){sailed.add('home');play('home')}
 }catch(error){
   console.error('별들판',error);say('별들판으로 가는 길이 열리지 않았어요. 연결을 확인하고 다시 해 보세요.',6);
 }
 previous=0;flight.landed=true;
}
let greeted=false,packed=null,building=null,fieldTimer;
// The simulation and its inventory live in fieldwork(). Release only the
// visual island and the collision shapes owned by that particular build.
function retireField(){
 if(!fieldView||wild||(flight&&!flight.landed&&!flight.room))return;
 const old=fieldView;
 old.root.removeFromParent();
 specks.remove(old.root);
 old.detach();
 fieldTiles.dispose();
 releaseRoom({scene:old.root},[scene,...Array.from(shrineManager?.rooms.values()??[],r=>r.scene)]);
 fieldTiles=fieldHills=fieldBeds=fieldView=packed=null;
}
function scheduleFieldRetirement(){
 clearTimeout(fieldTimer);
 fieldTimer=setTimeout(()=>{
   if(wild||!fieldView)return;
   if(flight||film||combat.foe||ship.aboard||temple){scheduleFieldRetirement();return}
   retireField();
 },45000);
}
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
function aimAt(plan=directions()){
 if(plan?.leg.zone==='field'&&(chosenRoute()||book.guiding||plan.leg.key==='letter'))return plan.leg;
 const close=list=>list.sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0];
 const names={fruit:'열매나무',mushroom:'버섯 그늘',herb:'향풀밭',salt:'소금 바위',meat:'발자국 난 자리'};
 const waiting=field.sites.find(s=>s.trap?.done);
 if(waiting)return {...waiting.trap,name:'내려앉은 상자 들어 보기'};
 if(field.song&&!field.news)return {...NEST,name:'별나무 둥지 살펴보기'};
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
 if(did.event==='nest'){
   stopMoving();save();fx.start('flow');
   talk(thing,{text:did.text,choices:[['둥지에 돌려놓기','close']]});return;
 }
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
 const layer=ice&&hill.cast(p);
 const did=ice?layer??blizzard.cast(facing()):places.cast(p)??thaw.cast(p);
 if(layer)save();
 if(!did)return;
 cast=.5;fx.start(did==='freeze'?'freeze':'leak');
 if(did==='bottom')say(hillLines.bottom,5);
}
function openPost(i){
 minnows.prepare();
 thaw.found[i]=true;save();fx.start('flow');
 const n=letterCount();
 talk({id:'reply',post:i,sheet:n+2},{text:wetLetters[n-1],choices:[n===3?['편지 세 통을 품에 넣기','posted']:['편지를 품에 넣기','close']]});
}
function openSheet(i){
 blizzard.found[i]=true;save();fx.start('flow');
 const n=blizzard.count;
 talk({id:'sheet',sheet:n-1},{text:snowLetters[n-1],choices:[[n===3?'세 장을 차례대로 맞추기':'종이를 접어 넣기','close']]});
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
   const line=Object.assign(document.createElement('textarea'),{
     id:'postQuestion',rows:2,maxLength:LENGTH,autocomplete:'off',enterKeyHint:'done',placeholder:'다음 여행자에게 물어볼 말을 적어요.'
   });
   line.setAttribute('aria-label','다음 여행자에게 남길 물음');
   const tally=Object.assign(document.createElement('small'),{id:'inkCount'});
   line.setAttribute('aria-describedby','inkCount');
   const page=document.createElement('div'),confirm=$('answers').firstElementChild;
   page.className='handwriting';page.append(line,tally);$('answers').prepend(page);
   function count(){
     tally.textContent=line.value.length+' / '+LENGTH;
     confirm.disabled=!line.value.trim();
   }
   count();line.addEventListener('input',count);
   line.focus({preventScroll:true});fitLetter();return;
 }
 if(key==='keep'){
   if(!last.write(at,draft.text)){closeChat();return}
   closeChat();save();fx.start('flow');say(last.pages.length<PAGES?pageLines.next:pageLines.full,5.5);return;
 }
 const text=key==='ask'?note.ask:$('postQuestion').value.replace(/\s+/g,' ').trim();
 if(!text){$('postQuestion').focus();return}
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
   talk({id:'erased'},{text:erasedNotes[id]+'\n종이를 걷자 가느다란 흰 깃이 남았다.',choices:[all?['다섯 장을 나란히 놓기','sewn']:['종이를 수첩에 끼우기','close']]});
 }
}
// 사당을 새로 풀고 나왔으면 해안이 바뀌는 장면부터 보여 준다.
function rouse(){
 if(book.cleared.includes('strata'))prepareFinale();
 const fresh=[...unseen.splice(0),...places.wake()];
 side.arrive(fresh);
 const [site,...next]=fresh;
 if(site)play('stir',{site,next,freed:purified.has(site),last:!book.cleared.includes('strata')&&canVisit('strata',book.cleared)});
}
// 루미라와 겨루던 날을 떠올리는 동안에는 언덕이 아직 없다.
function mound(){
 const past=combat.trial||combat.queen.calm||cue?.id==='wake'||film?.id==='moth'||film?.id==='wake';
 if(ice&&!past&&!practice&&!film&&!cue&&!chat.open&&!ship.aboard&&!combat.foe){
   const cut=clockScene(book.cleared,combat.crowned,hill.opened,clockSeen);
   if(cut){
     if(cut==='heave')hill.open();
     play(cut,{remembered:clockSeen});
   }
 }
 hill.show(!past);
}
function openLeaf(step=hill.imprint?'again':'start'){
 if(!ice||!hill.up||!hill.paperReady)return;
 if(step==='stamp'){
   if(!hill.press())return;
   save();fx.start('snap');vibrate('step',16,.24);
 }
 if(step==='rub')fx.fight('swish');
 talk({id:'rubbing',...waxLeaf,step,start:clock},leafText(step));
}
function touchHill(at){
 if(at==='string'){hill.take();fx.fight('swish');save();say(hillLines.string,5)}
 else if(!hill.string)say(hillLines.stone,4);
 else if(!hill.done){hill.give();play('seat')}
 else{
   // 자리에 앉으면 밤과 아침이 바뀐다. 바라보는 쪽은 앞사람이 떠난 나루다.
   night=!night;sat=true;stopMoving();Object.assign(p,{x:seat.x,z:seat.z+.26,y:hill.stone.h,face:0});
   swing=yaw+Math.atan2(Math.sin(Math.PI-yaw),Math.cos(Math.PI-yaw));
   const glints=hill.traces(night).length;
   fx.start('hours');say(glints?'달이 뜨자 돌 앞에 놓친 자국이 떠올랐다. 가까이 가 보자.':night?hillLines.night:hillLines.morning,5);
 }
}
const portraitTalk=conversations(chat,camera,reducedMotion);
const mailArt=postOffice(scene,port,chat);
// Phone keyboards shrink the visual viewport, sometimes without resizing
// the document. Keep the writing surface and its actions above the keys.
function fitLetter(){
 const viewport=window.visualViewport;
 if(!viewport||!chat.open||!$('postQuestion'))return;
 chat.style.setProperty('--writing-height',Math.ceil(viewport.height)+'px');
 chat.style.setProperty('--keyboard',Math.max(0,Math.floor(innerHeight-viewport.height-viewport.offsetTop))+'px');
 if(document.activeElement===$('postQuestion'))$('postQuestion').scrollIntoView({block:'nearest'});
}
window.visualViewport?.addEventListener('resize',fitLetter);
window.visualViewport?.addEventListener('scroll',fitLetter);
function closeChat(){
 if(temple?.talk.active){temple.talk.close();return}
 shutChat();
}
function shutChat(){
 portraitTalk.clear();chat.close();chat.removeAttribute('data-harbor');delete chat.dataset.scene;delete chat.dataset.letter;speaker=null;previous=0;controls.clear();
}
chat.addEventListener('cancel',e=>{e.preventDefault();closeChat()});
$('leave').onclick=closeChat;
function talk(person,page){
 controls.clear();
 const id=person.id;
 chat.dataset.scene=id;
 chat.toggleAttribute('data-harbor',!!person.harbor);
 if(Number.isInteger(person.sheet)){
   chat.dataset.letter=String(person.sheet);mailArt.prepare();
 }else delete chat.dataset.letter;
 speaker=spots[id]?{id,x:spots[id][0],z:spots[id][1]}:person;
 const {text:speech,choices}=page??conversation(id,lettersState,mill,combat.won,blizzard.count,combat.crowned);
 const line=!page&&id==='captain'&&mill.sent?windward(letterState(),letterRead)||speech:speech;
 const shore=page?null:order.find(at=>shoreTalk[at].who===id&&places.woken.has(at)&&!places.found.has(at));
 if(shore)choices.unshift([shoreTalk[shore].ask,shore]);
 if(!page&&(id==='mailbox'||id==='keeper')&&windLetter())choices.splice(id==='keeper'&&lettersState.bread===1?1:0,0,['루미라에게 세 통 읽어 주기','windLetter']);
 if(!page&&last.on&&wonder[id])choices.splice(-1,0,[wonder.ask,'wonder']);
 if(!page&&last.sent&&id==='captain')choices.splice(-1,0,['소포 띄우던 밤 다시 보기','encore']);
 if(!page&&id==='keeper'&&hill.opened&&!hill.done)choices.unshift([hillTalk.ask,'mound']);
 if(!page&&id==='porter'){
   choices.splice(-1,0,[mail.ask(letterRead),'windMail']);
   if(mail.state.read&&!field.song)choices.splice(-1,0,['지도 한쪽이 비었어','swallowPaths']);
 }
 const memory=!page&&fogPort.ask(id);
 if(memory)choices.splice(-1,0,[memory,'fogStory']);
 portraitTalk.set(id,line,clock);
 const role=document.createElement('span');
 role.className='role';role.textContent='  ·  '+(Number.isInteger(person.sheet)?(person.sheet%3+1)+' / 3':jobs[id]);
 $('who').replaceChildren(names[id],role);text('words',line);
 chat.scrollTop=0;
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
 const memory=fogPort.choose(speaker?.id,key,mail.state.route);
 if(memory){
   if(key==='seeLights'){talk({id:'fogReply',harbor:true},memory);return}
   if(key==='lake')fx.glass(1);
   if(key==='flour')fx.start('snap');
   if(key==='answerFog'){until=0;fx.start('flow')}
   if(key!=='readSigns'&&key!=='scrub'&&key!=='trees')save();
   talk(speaker,memory);return;
 }
 if(speaker?.id==='porter'||speaker?.id==='kite'){
   const next=mail.choose(speaker.id,key,letterRead);
   if(next){
     if(['short','bridge','cliff','star'].includes(key))fx.start('flow');
     if(key!=='knot'&&key!=='long')save();
     talk(speaker,next);return;
   }
 }
 if(speaker?.id==='blank'){pen(key);return}
 if(speaker?.id==='rubbing'){
   if(key==='rub')openLeaf('rub');
   else if(key==='stampFoot'&&speaker.step==='rub')openLeaf('stamp');
   return;
 }
 if(key==='watch'&&speaker?.id==='minnow'){
   const i=speaker.pool;
   pool=watchPool(pool,thaw.found,i,combat.crowned);save();fx.start('flow');
   talk({...speaker,stroke:clock},observation(i,combat.crowned,true));return;
 }
 if(key==='posted'){
   const choices=windLetter()?[['바람에 실어 읽어 주기','windLetter'],['나중에 쌍봉에서 읽기','close']]:[['편지를 접어 넣기','close']];
   talk({id:'reply'},{text:afterAll,choices});return;
 }
 if(key==='windLetter'&&windLetter()){
   talk({id:'reply'},{text:replyToWind,choices:[['바람에 귀 기울이기','listen']]});return;
 }
 if(key==='listen'&&windLetter()){
   echo=deliver(echo,combat.crowned,letterCount(),'wind');save();fx.start('flow');
   talk({id:'lumira'},{text:windWords,choices:[['마지막 장을 수첩에 끼우기','close']]});return;
 }
 if(key==='encore'){closeChat();launchParcel({x:0,y:gusts.at(-1).top-2,z:89},true);return}
 if(key==='summon'){closeChat();approach();return}
 if(key==='memo'){talk({id:'memo'},{text:memo,choices:[[combat.crowned?'그날을 떠올리기':'루미라 깨우러 가기','summon'],['쪽지를 도로 붙여 두기','close']]});return}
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
   swallowPaths:'내 지도엔 길이 세 줄이나 없어. 별들판 제비들이 어디로 나는지 본 적 있어? 나는 날개를 따라가다가 지도를 거꾸로 들고 말았지!',
   sewn:erasedAll,mound:hillTalk.say,wonder:wonder[speaker?.id],
   lakeTip:'앞사람이 걸어 둔 우체통이래. 물에서는 못 올라가. 바위가 미끄러워서 다들 허탕만 쳤어. 겨울에 언 호수를 걸어 다녔다는 얘기는 들었지만.',
   frostTip:'물이면 어디든 돼. 나는 물레만 보느라 써 볼 생각을 못 했네. 호수에도 물은 많잖아?',
   bread:'따뜻할 때 먹으라고 전해 줘. 쌍봉 나루 왼편에 두툼한 외투를 입은 아이야.',
   heal:'겉은 바삭하고 속은 따끈하지? 자, 이제 든든하겠다!',
   deliver:answerFrom(lettersState,windy()),
   leeTip:'우리 집 뒤에 서 있으면 모자도 안 날아가. 바람은 막히면 그 뒤로는 못 오거든. 벌판에는 숨을 데가 없는 게 문제지만. 있는 거라고는 눈뿐이고.',
   liftTip:'우리 집 앞벽을 봐. 넓은 벽에 부딪힌 눈은 갈 데가 없어서 위로 솟아. 내 모자도 그렇게 날아갔어. 좁은 기둥은 달라. 바람이 옆으로 비켜 가 버리거든.',
   reply:combat.crowned?'“밤빵은 두 개 남겨 둬.” 이 말 한마디 들으려고 오븐 불을 줄곧 살려 뒀어. 꽃 피는 날엔 같이 먹기로 했거든.':'첫눈이 설탕 같았다니! 이 편지 오븐 곁에 걸어 둘래. 어? 도장 안에서 작은 날갯짓이 들려. 쌍봉에 그려진 나비도 이 소리를 낼까?',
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
const grassHit={at:-1,x:0,z:0,power:0};
function vibrate(art,buzz,strength){
 if(reducedMotion.matches)return;
 if(controls.pad.active)controls.pad.rumble(art,strength);
 else if(touching())navigator.vibrate?.(buzz);
}
function jolt(seconds,buzz,push=0,art=combat.art){
 held=Math.max(held,seconds);punch=Math.max(punch,push);
 vibrate(art,buzz,.3+push*.7);
}
function combatEvent(event,e,artId){
 if(!practice&&!spar)coach.event(event,e);
 if(event==='hurt')save();
 const returning=artId==='sword'&&combat.riposte;
 const landed=['hit','victory','counter','veil'].includes(event);
 const heavy=landed&&(event!=='hit'||e.contact?.heavy||returning);
 if(landed){
   battle.effect(e,artId,p,heavy);
   if(lesson?.id==='wind'&&(returning||e.contact?.wind))windHits.add(artId);
   if((artId==='sword'||artId==='spell')&&!ice&&!reducedMotion.matches){
     grassHit.x=e.x;grassHit.z=e.z;grassHit.at=clock;
     grassHit.power=heavy?1:combat.combo===2?.7:.52;
   }
   // 뒤로 갈수록 오래 걸린다. 마지막 한 번은 화면까지 밀린다.
   if(e.contact?.wind&&event==='hit')jolt(artId==='gun'?.064:.092,[12,19,20],artId==='gun'?.56:.75,artId);
   else if(heavy)jolt(event==='victory'?.135:returning?.098:.11,returning?[20,25,27]:39,returning?.86:1);
   else if(artId==='sword')jolt(combat.inTime?.072:combat.combo===2?.058:.041,combat.combo===2?20:12,combat.inTime?.56:combat.combo===2?.45:.28);
   else if(artId==='spell')jolt(.049,19,.42);
   else if(artId==='gun'&&e.contact?.quick)jolt(.052,[11,20,10],.44);
   else if(artId==='gun'&&combat.arm.stars===CHAMBER)jolt(.027,13,.28);
 }
 if(event==='socket')jolt(.023,10,.17);
 if(event==='postShot')jolt(.044,16,.26);
 if(event==='postSword')jolt(.085,[20,21,32],.85);
 if(event==='postCatch')jolt(.066,18,.27);
 if(event==='deliver'){
   battle.effect(e,artId,p,true);jolt(.086,[19,15,13],.57,artId);
 }
 if(event==='truce')say('대련 끝 · 다시 겨뤄 볼까요?',2.1);
 if(event==='snap')quickShot=true;
 if(event==='pistol')jolt(0,8,.16);
 if(event==='obstructed')mutter('가로막혔어요 · 옆으로 이동');
 if(event==='unleash'){battle.unleash(combat.combo,p,e);jolt(.05,30,.5)}
 if(event==='deflect'&&artId!=='bow')jolt(artId==='gun'?.014:.05,9);
 if(event==='crash')jolt(.13,44,1);
 if(event==='slam'){battle.slam(p,combat.angle,floorAt);jolt(.03,24,.6)}
 if(event==='crash')battle.breakIce(e);
 if(event==='dash')response?.contact(5,p.x,p.y,p.z);
 if(event==='slip'){
   counterWake.start(p,combat.dx,combat.dz);
   vibrate('step',11,.64);
 }
 if(event==='hurt'){
   if(controls.pad.active)vibrate('hurt',0,.95);
   response?.contact(3,p.x,p.y+1,p.z);
 }
 if(event==='awaken')response?.contact(0,0,0,0);
 if(event==='victory'){
   const reward=e.tern?e.express?spar?'역풍의 편지 성공!':'돛새가 수첩에 특급 소인을 찍었다.':
     spar?'돛새 대련 성공!':'날개 소인 획득 · 다시 말을 걸면 상급 대련':lesson?.stage?(lesson.stage===coastRounds.length?'해안 연속전 성공!':e.name+' 격파 · 다음 상대는 '+coastRounds[lesson.stage].foe.name):
     spar?(lesson.id==='wind'?(windHits.size===3?'바람 반격 세 가지 성공!':'반격 '+windHits.size+' / 3 · 다시 도전!'):lesson.id==='quick'&&artId==='gun'&&quickShot?'빠른 장전 성공!':lesson.coat&&artId==='sword'&&combat.combo===lesson.coat.combo?
     lesson.coat.art+' 성공!':artId==='spell'?'별꽃으로 마무리!':artId==='sword'&&e.contact?.timed?'달빛검 연격 성공!':'연습을 마쳤어요.'):
     e.name+'가 물러갔다! 생명 한 칸 회복';
   say(e.royal?practice?'루미라가 눈을 떴어요 · 별빛 훈장!':'바람이 멎었다.':e.boss?'서리갈기가 비켜섰다.':reward,e.royal?7:3.6);
 }
 if(event==='victory'&&e.id===2)cue={id:'burst',wait:1.2};
 if(event==='victory'&&e.royal){
   if(practice){e.calm='wake';blizzard.clear()}
   else {e.calm='rest';cue={id:'wake',wait:1.1}}
 }
 // Keep the win and its pending reveal in the same save, including the brief hit pause.
 if(event==='victory')save();
 // 나비춤이 끝나면 세워 둔 벽이 모두 깨진다.
 if(event==='spent')blizzard.clear();
 if(e?.royal&&event==='deflect')mutter(e.shield?'막이 모두 튕겨 낸다.':e.storm?'바람이 모두 날려 버린다.':p.y>2.6?'조금만 더 높으면 닿겠다.':'아래에서는 날개에 튕긴다.');
 if(e?.royal&&event==='hurt'&&e.storm)mutter('바람을 온몸으로 맞았다.');
 if(e?.id===2&&event==='deflect')mutter(++clangs<4?'갈기가 얼음처럼 단단하다. 공격이 튕긴다.':'저 힘으로 단단한 것에 부딪힌다면…');
 if(event==='crash')mutter('갈기가 깨졌다!');
 if(event==='regrow')mutter('갈기에 다시 서리가 내려앉는다.');
 if(e?.kind==='wing'&&event==='deflect')mutter('깃털이가 높이 떠서 별탄이 튕긴다.');
 else if(e?.kind&&!e.tern&&learn[event]){const lines=learn[event][e.kind]??learn[event];mutter(lines[Math.min(lines.length-1,tried[e.kind]=(tried[e.kind]??-1)+1)])}
 if(landed&&e.contact?.refund>0&&event!=='victory'&&!spar&&!e.royal){
   say((event==='counter'?'반격! ':'')+(combat.spell?'별꽃 대기 −'+e.contact.refund.toFixed(1)+'초':'별꽃 준비 완료'),.89);
 }else if(event==='counter')say('반격 성공!',.72);
 const warning=event==='tell'&&e?.id===2;
 fx.fight(warning?(e.lane?'scrape':'snort'):({regrow:'veil',through:'dash',flip:'break',drop:'fall'}[event]??event),
   heavy,combat.combo,artId,landed?e.contact:event==='fall'?e:combat.shot,combat.arm.rounds);
}
let clangs=0,quickShot=false;
const windHits=new Set();
// 길가의 별씨. 찾기 전에는 아무 말도 하지 않는다.
function sprouted(e){
 if(e.event==='hop'){fx.start('set');return}
 if(e.event==='start'){fx.start('bell');return}
 if(e.event==='late'){fx.start('nope');say(e.steed?'빛이 꺼졌다. 두 발로는 모자란다.':'빛이 꺼졌다. 조금 모자랐다.',2.6);return}
 const n=sown.found.size;
 sprouts.pop(e);fx.start(e.heart?'flow':'freeze');
 if(e.heart){combat.max=sown.hearts;combat.hp=combat.max}
 save();
 say(e.heart?'씨앗 넷이 모여 생명이 한 칸 늘었어요!':'별씨가 씨앗을 건넸어요 · '+n%4+' / 4',e.heart?4.4:2.9);
}
// 튕기고 지나간 것만 말한다. 거듭되면 눈에 보이는 것을 한마디 더 한다.
const tried={},learn={
 deflect:{shell:['바위에 튕긴다.','앞은 온통 바위다.','몸을 돌리는 게 느리다.','뒤쪽은 말랑해 보인다.']},
 through:{water:['그대로 통과한다.','베어도 도로 붙는다.','물은 베이지 않는다. 얼음이라면…']},
 flip:['벌렁 뒤집혔다!'],iced:['꽁꽁 굳었다!'],drop:['중심을 잃고 떨어졌다!']
};
function mutter(line){remark=line;remarkUntil=clock+1.9}
const canFight=()=>!waiting&&!temple&&!film&&!flight&&!chat.open&&!note.open&&!ship.aboard;
function arenaPress(id){
 if(!temple?.battle||note.open||flight||chat.open)return false;
 pressed[id]=true;return true;
}
const strike=()=>arenaPress('strike')||canFight()&&combat.attack(p),bow=()=>canFight()&&combat.attack(p,'bow');
const gun=()=>arenaPress('gun')||canFight()&&combat.arm.press(p,'gun'),spell=()=>arenaPress('spell')||canFight()&&combat.arm.press(p,'spell');
const sight=on=>combat.arm.sight(p,on&&canFight());
const cancelArt=()=>{if(temple?.battle)pressed={cancel:true};combat.arm.cancel();fx.charge(0)};
const releaseArt=id=>temple?.battle?arenaPress(id+'Up'):canFight()?combat.arm.release(p,id):cancelArt();
// 어린 서리갈기 곁. 낯설 때는 손만 내밀고, 친해지면 올라탄다.
function petting(){
 if(!ponyView.ready)return null;
 const how=pony.near(p);
 return how&&{id:'pony',how,label:how==='ride'?'올라타기':'손 내밀기'};
}
const region=()=>wild?'field':ice?'ice':'coast';
const roomy=(x,z)=>!blocked(x,z,floorAt(x,z),walls(),.5)&&floorAt(x,z)>-.3;
function unmount(jump=false){
 // Land on the visible side. On a jump the horse steps away from the lens.
 const side=Math.cos(p.face)*(camera.position.x-p.x)-Math.sin(p.face)*(camera.position.z-p.z);
 pony.dismount(p,jump?()=>false:roomy,side>=0?1:-1);
}
function pet(how){
 if(how==='ride'){
   ponyView.approach=avatar.position.clone();
   ponyView.cameraSide=Math.cos(pony.face)*(camera.position.x-pony.x)-Math.sin(pony.face)*(camera.position.z-pony.z);
   pony.mount(p);Object.assign(p,{y:floorAt(p.x,p.z),vy:0,grounded:true});
   fx.start('set');save();return;
 }
 pony.greet();cast=.5;fx.start('flow');save();
 say('찬 코끝이 손바닥에 닿았다. 어린 서리갈기가 도망가지 않는다.',5.5);
}
// H: 타고 있으면 내리고, 아니면 휘파람으로 부른다. 빙하에서는 어미 곁이라 오지 않는다.
function whistle(){
 if(temple||film||flight||chat.open||note.open||ship.aboard||up||ice||combat.foe||!combat.hp||!pony.tamed)return;
 if(pony.riding){unmount();return}
 if(!p.grounded||p.swim)return;
 if(!ponyView.ready){ponyView.retry();say('서리갈기를 불러오고 있어요. 잠시 뒤 다시 휘파람을 불어 주세요.',3);return}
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
 if(arenaPress('dodge'))return;
 if(waiting||temple||film||flight||chat.open||note.open||ship.aboard)return;
 const {x,z}=controls.direction(yaw);
 combat.dodge(p,x,z);
}
function chooseDuel(){
 if(!combat.ternSeal){startDuel();return}
 pier.prepareMail();
 const enter=advanced=>{shutChat();startDuel(advanced)};
 openChat('돛새 · 나루 대련장','날개 소인이 있군요! 특급 편지를 받아 보실래요? 별총, 마법, 검으로 한 번씩 돌려보내면 제가 검을 뽑겠습니다.',
   '기본 대련',()=>enter(false));
 const next=document.createElement('button');
 next.textContent='역풍의 편지 · 상급';next.onclick=()=>enter(true);
 $('answers').append(next);
}
function startDuel(advanced=relayLesson()){
   if(!combat.challenge(p,advanced))return;
   if(advanced)pier.prepareMail();
   if(!spar&&book.waypoint?.id==='tern')book.track(null);
   stopMoving();battle.reset();response?.contact(0,0,0,0);
   yaw=Math.PI;pitch=.28;swing=null;held=punch=remarkUntil=until=0;
 }
 function leaveDuel(){
   combat.withdraw();stopMoving();battle.reset();held=punch=until=0;
   if(note.open)note.close();
   if(spar)restartSpar(true);
   else say('대련을 마쳤어요. 체력과 별빛이 돌아왔어요.',2.6);
 }
function turnLesson(selected){
 if(!spar||note.open||combat.foe&&combat.hp)return false;
 lesson=selected;range=!lesson.close;
 if(relayLesson())pier.prepareMail();
 setPartner(combat.foes[0],lesson);battle.changePartner();
 closet.wear(lesson.coat??OUTFITS[0]);outfit.wear(closet.worn.id);
 restartSpar(true);fx.start('set');return true;
}
function advanceRound(){
 if(!lesson.stage||!combat.foes[0].dead){restartSpar();return}
 const next=coastRounds[lesson.stage],hp=combat.hp;
 lesson=next??coastRounds[0];setPartner(combat.foes[0],lesson);battle.changePartner();
 restartSpar();if(next)combat.hp=hp;
}
function restartSpar(choose=false){
 stopMoving();
 combat.foes[0].dead=false;combat.recover();combat.zeal=lesson.coat?1:0;
 battle.reset();spawn('spar');quickShot=false;windHits.clear();
 combat.cold=mill.met||lesson.kind==='water';bracelet.visible=combat.cold;
 // R → G between animation frames should fire, even before the first walk tick.
 if(ternLesson()){
   if(!choose)startDuel();
 }else if(!choose)combat.update(p,false,0,ground,(x,z,y)=>blocked(x,z,y,blocks,.58),stopsShot);
 // 무기 사용법은 천천히 읽어도 된다. 움직이거나 무기를 쓰는 순간부터는 본편과 같은 박자다.
 atTheLine=range&&!relayLesson();
 if(range)combat.foes[0].mode='idle';
 response?.contact(0,0,0,0);held=punch=0;swing=null;remarkUntil=until=0;
 waiting=choose;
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
let lastThreat=null,suggested='';
function highlight(id){
 if(id===suggested)return;
 if(suggested)$(suggested).classList.remove('coach');
 if(id)$(id).classList.add('coach');
 suggested=id;
}
$('gun').style.setProperty('--notch',100*QUICK_OPEN+'%');
$('gun').style.setProperty('--edge',100*QUICK_CLOSE+'%');
function spellHint(foe,arm,tell){
 if(foe.mode==='wind'&&foe.timer<=.38)return tell;
 return arm.rank===2?'활짝 핀 별꽃 · 떼기!':arm.rank?'꽃봉오리 · 더 모으기':'별빛 모으는 중';
}
// 들판과 빙하의 조작 안내. 루미라전에서는 적의 동작만 보여 준다.
function fieldHint(foe,touch,arm,magic,marked,exposed){
 if(foe.tern)return fencingHint(foe,p,combat,touch);
 let tell=!touch&&combat.hurt>0?'맞았어요! K로 옆으로 피하기':
    foe.mode==='wind'?(foe.timer<.24?'지금 반격!':foe.radial?'큰 원 밖으로!':'붉은 원에서 피하기'):
    foe.mode==='rest'?'빈틈! 연속 공격':spar?(touch?'붉은 원이 찰 때 회피':'붉은 원이 찰 때 K 회피'):'거리를 좁혀 공격';
 if(foe.id===2)tell=foe.mode==='rush'?'돌진!':clock<remarkUntil?remark:foe.mode==='rest'&&foe.armor?
   (touch?'다음 돌진에 눈벽을 세우세요':'다음 돌진에 Q 눈벽 준비'):'갈기를 세우고 노려본다';
 if(foe.kind&&foe.mode!=='wind')tell=clock<remarkUntil?remark:foe.flip?'뒤집혔다! 연속 공격':foe.ice?'얼었다! 연속 공격':
   foe.kind==='shell'?'바위 이마를 앞세운다':foe.kind==='water'?'몸이 물처럼 출렁인다':foe.up>1?'높이 떠 있다':'내려앉았다! 연속 공격';
 if(foe.pattern&&foe.mode==='wind'&&combat.hp&&!(foe.armor&&clock<remarkUntil)){
   const counter=!foe.armor&&!['water','shell'].includes(foe.kind)&&!(foe.up>1.3)&&foe.timer<.24&&Math.hypot(p.x-foe.x,p.z-foe.z)<=3.7;
   tell=counter?'지금 반격!':warning(foe);
 }
 if(foe.mode!=='wind'&&!foe.boss&&!foe.kind&&combat.hurt<=0){
   if(clock<remarkUntil)tell=remark;
   else if(foe.hurt&&foe.contact?.linked)tell='별무늬 폭발!';
   else if(combat.shot?.art==='spell')tell=marked&&combat.shot.rank?'별무늬에 별꽃이 닿으면 폭발!':'별꽃 발사!';
   else if(lesson?.id==='quick'&&foe.hp<foe.max){
     tell=quickShot?'속사 성공!':arm.quick?(touch?'지금 속사 꾹!':'지금 G 꾹!'):
       arm.reloading?(arm.refill>REFILL*(1-QUICK_OPEN)?'손을 떼고 빛을 기다리세요':'천천히 다시 장전 중'):
       arm.rounds===CHAMBER?'다시 세 발 맞히세요':'세 발까지 쏘세요';
   }
   else if(marked&&lesson?.coat)tell=(touch?'':'U ')+lesson.coat.art+'!';
   else if(marked)tell=range?(touch?'검 또는 별꽃 길게':'별무늬 · J 검 또는 I 길게'):'금빛 별무늬가 새겨졌다';
   else if(combat.beat>0&&!combat.queued)tell=touch?'지금 검 한 번 더!':'지금 J 한 번 더!';
   else if(range)tell=foe.hp===foe.max?(touch?'별총 길게 누르기':'G 길게 · 세 발 쏘기'):
     arm.stars?'별총 '+arm.stars+' / '+CHAMBER:touch?'가까이에서 검 연속 공격':'접근해서 J 연속 공격';
 }
 if(exposed)tell=foe.timer<.51?'곧 갑옷이 돌아온다!':marked?'별무늬 · 지금 공격!':
    foe.timer>DIZZY-.55?'갈기가 깨졌다!':'빈틈! 연속 공격';
 if(magic)tell=spellHint(foe,arm,tell);
 if(lesson?.id==='wind'&&foe.mode!=='wind'&&!magic&&!combat.shot&&!combat.hurt){
   const next=!windHits.has('gun')?'별총':!windHits.has('sword')?'검':'마법';
   tell=foe.hurt>0&&foe.contact?.wind?(foe.contact.art==='gun'?'바람탄 · 별 두 개!':'바람꽃!'):
     windHits.size===3?'세 가지 성공!':'회피 후 '+(touch?'':next==='검'?'J ':next==='별총'?'G ':'I ')+next;
 }
 if(magic&&exposed)tell=releaseCue(foe.timer,Math.hypot(foe.x-p.x,foe.z-p.z),arm.age)||tell;
 if(foe.id===2&&foe.mode==='wind'){
   if(foe.lane)tell=combat.wall==='set'?'눈벽 완성 · 버티기':combat.wall==='ready'?
     (touch?'돌진 앞에 눈벽!':'Q 눈벽으로 막기!'):(touch?'옆으로 회피!':'K 옆으로 회피!');
   else tell=touch?'충격파 · 원 밖으로!':'충격파 · K 회피!';
 }
 if(spar&&!foe.kind&&foe.mode==='wind'&&!combat.dash&&(!range||foe.timer<.39))tell=touch?'빛날 때 회피':'빛날 때 K 회피';
 if(foe.kind==='shell'&&!foe.flip){
   if(!facesRock(p,foe))tell=touch?'꼬리 쪽에서 검!':'꼬리 쪽에서 J 연격!';
   else if(foe.mode==='wind'||lesson?.kind)tell=touch?'앞으로 회피 · 등 뒤로!':'W + K · 등 뒤로!';
 }
 if(foe.kind==='water'){
   if(foe.ice>0)tell=foe.ice<.83?'얼음이 녹아요!':'얼었다! 연속 공격';
   else if(Math.hypot(p.x-foe.x,p.z-foe.z)>6)tell='조금 더 다가가세요';
   else tell=touch?'팔찌로 얼리기!':'Q 팔찌로 얼리기!';
 }
 if(foe.kind==='wing'&&foe.mode!=='wind'&&foe.up>1.3)tell=touch?'활로 떨어뜨리기':'L 별화살로 떨어뜨리기';
 return tell;
}
function battleHud(){
 const foe=combat.foe;
 const active=!!foe&&combat.hp>0&&!film&&!ship.aboard;
 // Keep the life display in sync before the first attack and after leaving the arena.
 text('hearts','♥'.repeat(combat.hp)+'♡'.repeat(combat.max-combat.hp));
 $('fight').hidden=!active;$('hurt').hidden=combat.hurt<=0;
 if(combat.hurt>0)$('hurt').style.opacity=reducedMotion.matches?.32:Math.min(1,combat.hurt*3.5);
 document.body.classList.toggle('battling',active);
 document.body.classList.toggle('trial',combat.trial||practice);
 if(!active){
   if(lastThreat){
     $('quest').classList.remove('locked');
     const tray=$('fight');
     tray.classList.remove('queued','accent','marked','swordMark','gathering','primed','quick','windShot','windBud','stepZone','loadingGun');
     delete tray.dataset.post;delete tray.dataset.timing;
   }
   highlight('');
   lastThreat=null;return
 }
 const touch=touching()&&!controls.pad.active,meter=$('meter'),fight=$('fight'),arm=combat.arm;
 const compact=innerWidth<=288||innerHeight<=700&&innerWidth<570;
 const reserved=combat.dash>0?arm.wind:null;
 const wind=combat.windReady,freeShot=wind||reserved==='gun',freeBud=wind&&!combat.spell||reserved==='spell';
 const magic=arm.holding==='spell'&&!reserved,marked=arm.starlit(foe);
 const stepZone=!foe.tern&&!foe.kind&&combat.canSlip(p,foe.delay);
 const exact=stepZone?foe.timer<=LAST_STEP:combat.canSlip(p),opening=combat.slip>0;
 const plunge=combat.canDive(p);
 const exposed=foe.royal?foe.mode==='rest'&&!foe.air:foe.tern?foe.mode==='rest':foe.id===2&&!foe.armor;
 const wave=foe.id===2&&foe.mode==='wind'&&!foe.lane&&foe.timer<=.34&&!combat.cool&&!combat.guard&&p.grounded&&
   (foe.pattern?combat.patterns.contains(foe,p):Math.hypot(p.x-foe.mark.x,p.z-foe.mark.z)<foe.radius);
 const post=waitingPost(foe),flying=post&&foe.mode==='inbound';
 const wanted=flying?preferred(foe,combat):'';
 const react=flying?magic?'spell':atBlade(foe,p)?'sword':wanted==='spell'?'spell':
    wanted==='gun'&&envelopeOpen(foe)?'gun':'':'';
 const cue=post&&foe.mode==='held'?'caught':react;
 if(fight.dataset.post!==cue)fight.dataset.post=cue;
 const parry=react==='sword'||parryCue(foe,p,combat);
 const timing=parry?'parry':flying?'wind':exposed?'exposed':opening?'return':combat.riposte?'cut':exact||wave?'step':foe.mode==='wind'?'wind':'idle';
 if(fight.dataset.timing!==timing)fight.dataset.timing=timing;
 const clockBar=flying?1-foe.timer/foe.delay:exposed?foe.timer/(foe.royal?restTime(foe):foe.tern?foe.delay:DIZZY):opening?combat.slip/RETURN_TIME:foe.mode==='wind'?1-foe.timer/foe.delay:0;
 meter.style.setProperty('--beat',clockBar.toFixed(3));
 if(lastThreat!==foe){
   meter.classList.remove('tracking');
   lastThreat=foe;
 }else meter.classList.add('tracking');
 meter.style.setProperty('--life',(foe.hp/foe.max*100).toFixed(2)+'%');
 $('dodge').style.setProperty('--ready',(1-combat.cool/DODGE_WAIT).toFixed(3));
 fight.classList.toggle('queued',combat.queued);
 fight.classList.toggle('accent',combat.beat>0&&!combat.queued);
 fight.classList.toggle('marked',marked);
 // A mark can remain in flight or high on the crown. Highlight a sword
 // follow-up only while it can be used, keeping the parry colour intact.
 fight.classList.toggle('swordMark',marked&&!magic&&!combat.shot&&!foe.air&&!parry);
 fight.classList.toggle('gathering',magic);
 fight.classList.toggle('primed',magic&&arm.rank===2);
 fight.classList.toggle('quick',arm.quick);
 fight.classList.toggle('windShot',freeShot);
 fight.classList.toggle('windBud',freeBud);
 fight.classList.toggle('stepZone',stepZone);
 if(stepZone)meter.style.setProperty('--step-zone',(LAST_STEP/foe.delay).toFixed(4));
 fight.classList.toggle('loadingGun',arm.reloading);
 $('quest').classList.toggle('locked',controls.orienting);
 const narrowName=(innerWidth<418||innerHeight<=480&&innerWidth<670)&&combat.max>6;
 text('monster',lesson?.id==='wind'?'반격 '+windHits.size+' / 3':post?'특급 우편 · '+foe.lights+' / 3':foe.royal?(narrowName?foe.name:'루미라의 겨울잠'):foe.tern?'돛새 · '+['','나침반','꽃방패','쾌검'][foe.phase]:foe.name);
 if($('enemy').max!==foe.max)$('enemy').max=foe.max;
 if($('enemy').value!==foe.hp)$('enemy').value=foe.hp;
 let tell;
 if(foe.royal){
   tell=clock<remarkUntil?remark:foe.storm?(foe.mode==='wind'?'백야의 나비춤':'크게 숨을 들이쉰다'):
     foe.mode==='wind'?(foe.radial?'충격파 · 회피!':'별똥별 · 회피!'):foe.shield?'보랏빛 막에 싸였다':
     foe.air?(compact?combat.blowing?'날개바람 · ':'머리 위 보석 ':
       (combat.blowing?'날개바람':'높이 떠 있다')+'  ·  머리 위 보석 ')+'◆'.repeat(foe.feathers):'내려앉았다!';
   if(foe.mode==='wind'&&!foe.storm)tell=foe.pattern?warning(foe):foe.radial?'충격파 · 회피!':'별똥별 · 회피!';
   if(foe.storm&&combat.shelter(p))tell='바람이 닿지 않는다';
   if(foe.mode!=='wind'&&foe.air&&p.y>=HIGH)tell=foe.facets?'보석의 금 · '+foe.facets+' / 3':(marked?'별무늬 · ':'눈높이 · ')+'◆'.repeat(foe.feathers);
   else if(foe.air&&foe.mode!=='wind'&&combat.blowing&&blizzard.at(p.x,p.z,p.y).lift>.22)tell='발밑에 오르는 바람';
   if(exposed)tell=plunge?'내려앉았다 · 낙하 베기':combat.dive?.landed?'낙하 베기!':
     marked?'내려앉았다 · 별무늬':combat.beat?'지금 한 번 더!':'내려앉았다!';
   if(magic)tell=spellHint(foe,arm,tell);
   if(practice){
     const cueLine=moonLesson(combat,p,blizzard,yaw,touch,controls.pad.active,compact,plunge);
     if(cueLine)tell=cueLine.line;
     highlight(exact||opening?'':cueLine?.button??'');
   }
 }else tell=fieldHint(foe,touch,arm,magic,marked,exposed);
 if(!practice){
   const priority=spar||exact||wave||opening||wind||reserved||parry||magic||!!combat.queued;
   const tip=coach.read(combat,p,blizzard,yaw,touch,controls.pad.active,compact,priority);
   if(tip)tell=tip.line;
   highlight(tip?.button??'');
 }
 if(stepZone&&lesson?.id==='wind')tell=touch?'눈금에 맞춰 회피':'눈금에 맞춰 K 회피';
 if(!parry&&(exact||wave))tell=touch?'지금 회피!':'지금 K 회피!';
 if(opening)tell=combat.queued?'되베기 준비':touch?'회피 성공 · 되베기!':'회피 성공 · J 되베기!';
 if(wind)tell=(touch?'반격! 검 · 총':'J 검 · G 총')+(freeBud?(touch?' · 꽃':' · I 꽃'):'');
 if(reserved)tell=reserved==='gun'?'바람탄 준비!':'바람꽃 준비!';
 if(combat.shot?.wind)tell='바람꽃 발사!';
 if(combat.riposte&&foe.hurt>0)tell=lesson?.id==='wind'?'되베기 성공!':touch?'되베기! · 검 한 번 더':'되베기! · J 한 번 더';
 text('tell',deviceLine(tell));
 techLabel('strike',plunge?'낙하':opening?(compact?'반격':'되베기'):touch?'검':'달빛검');
 const pistol=$('gun');
 techLabel('gun',freeShot?(compact?'풍탄':'바람탄'):arm.quick?'속사':arm.rounds?'별총':'장전');
 if(pistol.dataset.wind!==String(freeShot)||pistol.dataset.rounds!==String(arm.rounds)||pistol.dataset.quick!==String(arm.quick)){
   pistol.dataset.quick=String(arm.quick);
   pistol.dataset.wind=String(freeShot);
   pistol.dataset.rounds=arm.rounds;
   pistol.setAttribute('aria-label',freeShot?'바람탄 · 남은 탄약을 쓰지 않고 별 두 개':arm.quick?'속사 · 지금 별총을 누르세요':arm.rounds?'별총 · '+arm.rounds+'발 남음':'별총 · 장전 중');
 }
 pistol.disabled=!arm.rounds&&!arm.quick&&!freeShot;
 pistol.style.setProperty('--loaded',(1-arm.refill/REFILL).toFixed(2));
 $('spell').style.setProperty('--charge',Math.min(1,arm.age/BLOOM).toFixed(3));
 for(const [id,label] of [['bow',compact?'활':'별화살'],['spell',freeBud?(compact?'꽃':'바람꽃'):'마법']]){
   $(id).disabled=combat[id]>0;
   const action=id==='spell'&&magic?(arm.rank===2?'떼기':compact?'충전':'모으기'):label;
   techLabel(id,combat[id]>.6?Math.ceil(combat[id])+'초':action);
 }
 techLabel('dodge','회피');
 $('dodge').disabled=combat.cool>0;
 const full=combat.zeal>=1;
 $('art').disabled=!full||!!combat.dive&&!combat.dive.landed;$('art').style.setProperty('--fill',Math.round(combat.zeal*100)+'%');
 if($('art').title!==closet.worn.art)$('art').title=closet.worn.art;
 techLabel('art',full?(compact?'필살':closet.worn.label):'별빛');
}
// Keep the keycap and caption mounted even during sustained presses.
const skillCaptions=new Map(Array.from($('tech').children,button=>[button.id,{
 caption:button.querySelector('.command'),key:button.getAttribute('aria-keyshortcuts')
}]));
function techLabel(id,name){
 const {caption,key}=skillCaptions.get(id),cap=caption.firstElementChild;
 const shortcut=touching()&&!controls.pad.active?'':deviceLine(key)+' ';
 if(cap.textContent!==shortcut)cap.textContent=shortcut;
 if(caption.lastChild.data!==name)caption.lastChild.data=name;
}
function deviceLine(line){return controls.pad.active?padText(line):line}
function keyName(key){return touching()?'':deviceLine(key)}
function touching(){return coarsePointer.matches||innerWidth<761}
function waterHud(){
 text('place','우편배 · '+(ship.returning?'물돌마을행':'쌍봉 빙하행'));
 text('goal',ship.arrived?'나루 도착':ship.auto?'자동 운항 중':'항로 따라가기');
 const sailed=ship.returning?passage-ship.s:ship.s;
 text('metres',Math.round(100*sailed/passage)+'%');
 $('needle').style.transform='rotate('+(-ship.look)+'rad)';
 $('use').hidden=false;
 text('use',keyName('E　')+(ship.arrived?'배에서 내리기':ship.auto?'배 멈추기':'자동 운항'));
 text('hint',ship.auto||ship.arrived||sailed>.05?'':touching()?'자동 운항을 누르고 화면을 밀어 둘러보세요':'W 길게 · 빠른 운항   /   드래그 · 둘러보기');
}
function talkCamera(){
 if(speaker?.id==='sheet'){avatar.visible=false;return}
 if(speaker?.harbor){
   avatar.visible=false;
   const wide=innerHeight<=480&&camera.aspect>=1.2;
   if(speaker.id==='fogReply'){
     camera.position.set(-10.1,3.95,5.3);
     camera.lookAt(wide?-26:camera.aspect<.8?-20.5:-18,wide?.55:-1.3,18);
     sky.position.copy(camera.position);return;
   }
   const {x,y,z}=fogStations[speaker.id],arch=speaker.id==='fogArch';
   const factor=Math.max(1,.79/camera.aspect);
   const distance=(arch?8:4.15)*factor*(wide?1.23:1);
   const focus=arch?2.9:speaker.id==='earWell'?1.48:1.13;
   const rise=wide?0:distance*(innerHeight<=560?.29:.196);
   camera.position.set(x-.41,y+(arch?3.14:2.23),z+distance);
   camera.lookAt(x+(wide?distance*camera.aspect*.249:0),y+focus-rise,z);
   sky.position.copy(camera.position);return;
 }
 if(speaker?.id==='nest'&&wild){
   avatar.visible=false;
   const y=meadowY(TREE.x,TREE.z),far=Math.max(1.72,1.57/camera.aspect);
   camera.position.set(NEST.x+.47,y+1.97,NEST.z+far);
   camera.lookAt(NEST.x,y+(camera.aspect>1.7?.998:1.14),NEST.z);
   sky.position.copy(camera.position);return;
 }
 if(speaker?.id==='minnow'){
   avatar.visible=false;minnows.focus(camera,speaker.pool);sky.position.copy(camera.position);return;
 }
 if(speaker?.id==='blank'&&draft?.at==='ridge'){
   avatar.visible=false;
   camera.position.set(-.36,15.6,51.75);
   camera.lookAt(.25,1.16,-3.8);sky.position.copy(camera.position);return;
 }
 if(Number.isInteger(speaker?.post)){
   avatar.visible=false;drawFloes.read(speaker.post,camera);sky.position.copy(camera.position);return;
 }
 if(!speaker||!Number.isFinite(speaker.x))return;
 const {x,z}=speaker;
 avatar.visible=false;
 const short=innerHeight<480;
 if(portraitTalk.frame(speaker)){sky.position.copy(camera.position);return}
 const side=speaker.id==='captain'?-1:1;
 camera.position.set(x+.68*side,3.16,z+side*(camera.aspect<.8?3.15:2.39));
 if(speaker.id==='baker')camera.lookAt(x-.37,short?2.19:2.45,z);
 else camera.lookAt(x,short?2.28:2.62,z);
 sky.position.copy(camera.position);
}

function doorOpen(id){return canVisit(id,book.cleared)||book.cleared.includes(id)}
function nearGate(){
 if(wild||up||film||combat.foe||!combat.hp||ship.aboard)return;
 return paths?.near(p,ice);
}
// 제3장을 마치면 아직 풀지 않은 사당이 다음 목적지가 된다. 손으로 고른 곳이 먼저다.
function chosenRoute(){
 // A short detour to a telescope must not erase a pinned shrine.
 if(lensGoal&&post.cards.has(lensGoal.site))lensGoal=null;
 return lensGoal??side.route(book.waypoint);
}
// The journal, compass and the walking worker consult the same itinerary.
// The optional camera errand temporarily covers, never clears, a saved pin.
function directions(choice=chosenRoute()){
 return itinerary({p,arrived,ice,up,wild,mill,mail:lettersState,won:combat.won,crowned:combat.crowned,found:blizzard.found,
   cleared:book.cleared,purified,hill,last,letterRead,berth},choice);
}
function activeTrail(plan){
 return plan&&(plan.manual||book.guiding)&&!wild&&!up&&!ship.aboard&&!combat.foe?plan.trail:null;
}
function activeStop(plan){
 if(combat.foe)return combat.foe;
 if(wild)return aimAt(plan);
 return plan?.leg??p;
}
function chooseLead(key){
 if(!side.select(key))return;
 footAim=lensGoal=null;
 const plan=directions(),active=side.active;
 turnToPath=activeTrail(plan);
 save();note.close();centre();
 say(!active?'곁길 안내를 마쳤어요.':plan.remote?plan.leg.name+' → '+active.name:active.name+' · 금빛 길을 따라가세요.',4.2,true);
}
function followStory(){
 if(lensGoal){chooseLens(lensGoal.site);return}
 if(side.active){chooseLead(side.active.key);return}
 if(book.waypoint){chooseDestination(book.waypoint);return}
 const cancel=book.guiding;
 lensGoal=footAim=null;
 book.track(cancel?null:'story');
 const plan=directions();
 turnToPath=activeTrail(plan);
 note.close();
 if(cancel){say('이야기 길 안내를 껐어요.');return}
 centre();
 say(plan.leg.walk?plan.leg.name+' · 금빛 길을 따라가세요.':plan.leg.name+' · 나침반을 보세요.',4);
}
function legInfo(plan){
 const box=$('guideStep'),enabled=book.guiding&&!plan.manual;
 const room=temple?.room;
 box.hidden=!room&&!!(temple||combat.foe||ship.aboard||practice||spar||plan.main.key==='free'&&!plan.manual);
 $('taskDetail').hidden=box.hidden;
 $('guideAction').hidden=!!room||plan.main.key==='gust';
 $('routeHelp').open=false;
 if(room){
   const battle=temple.battle,bars=battle&&temple.battleHud;
   const touch=touching()&&!controls.pad.active;
   const done=temple.cleared,answered=purified.has(temple.inside);
   const name=gates.find(g=>g.id===temple.inside)?.name??room.spec.name;
   text('courseName',battle?name+' · '+bars.goal:done?'사당 기록':'지금 할 일');
   text('nextStop',battle?bars.name:temple.goal||'첫 번째 방 살펴보기');
   text('beyond','');
   $('milestones').replaceChildren();
   const prompt=temple.prompt?.replace(/^E — /,'').split(' · ')[0];
   const action=prompt&&prompt!=='사당 밖으로'?prompt:'';
   text('taskBrief',battle?bars.tip:done?answered?'여신의 답장은 수첩에 남아 있어요. 사당 밖으로 나가도 괜찮아요.':
     '아래 ‘여신 정화하기’를 누르면 구슬을 간직한 채 다시 도전할 수 있어요.':
     action?'가까운 곳에서 할 수 있어요. ‘'+action+'’':temple.power?'팔찌로 물의 모습을 바꿔 보세요. 어느 길이 열리는지 살펴보세요.':
     '장치 곁으로 다가가세요. 화면 아래에 지금 할 수 있는 행동이 나타나요.');
   text('helpTitle',battle?'전투 조작과 반격':'사당에서 막혔다면');
   const keys=touch?'왼쪽 스틱으로 움직이며 오른쪽의 검, 총, 마법, 회피를 누르세요.':deviceLine('WASD 이동 · J 검 · G 총 · I 마법 · K 회피');
   text('wayHelp',battle?keys+'\n공격이 닿기 직전에 피하고 반격하면 생명이 회복돼요. 별총 세 발을 맞히고 검이나 마법으로 별무늬를 터뜨리세요.':
    (touch?'화면 아래 행동 버튼을 눌러요.':deviceLine('E 버튼으로 장치를 조사해요.'))+' ‘사당 밖으로’를 누르면 들어온 문으로 돌아갈 수 있어요.');
   return;
 }
 text('helpTitle','길을 잃었다면');
 if(box.hidden)return;
 const {leg,manual,remote,goal,main}=plan;
 const kind=manual?(goal.target?.clue||goal.key==='service'?'곁길':'선택한 길'):main.optional?'후일담 · 선택':'지금 할 일';
 const distance=Math.round(footAim&&activeTrail(plan)?guidance.remaining:Math.hypot(leg.x-p.x,leg.z-p.z));
 text('courseName',kind+(distance>2?'　·　약 '+distance+'m':''));
 text('nextStop',leg.name);
 text('beyond',plan.paused?'발송 후 · '+plan.paused.name:remote?'이어서 · '+goal.name:manual&&main.key!=='free'&&main.key!==leg.key?'이야기 · '+main.name:'');
 $('guideAction').setAttribute('aria-pressed',String(enabled));
 text('guideAction',enabled?'안내 끄기':manual?'선택 해제':plan.trail?'길 안내 켜기':'여정 따라가기');
 text('taskBrief',nextAction(plan,mill,book.cleared,purified));
 const steps=milestones(tale(),mill,purified.size,last.pages.length);
 $('milestones').replaceChildren(...steps.map(label=>{
   const item=document.createElement('li');
   item.textContent=label;
   item.toggleAttribute('data-count',label.includes(' / '));
   return item;
 }));
 const look=controls.pad.active?'오른쪽 스틱을 눌러 목표 쪽을 보세요.':touching()?'왼쪽 위 나침반을 누르면 목표 쪽을 바라봐요.':'F를 누르면 목표 쪽을 바라봐요.';
 const path=plan.trail?(manual||enabled?'금빛 길을 따라가세요.':'‘길 안내 켜기’를 누르면 발밑에 금빛 길이 생겨요.'):'여기서는 나침반 방향과 주변 풍경을 함께 살펴보세요.';
 text('wayHelp',look+' '+path+(plan.paused?' 소포를 보내면 선택해 둔 길을 다시 안내해요.':manual?' 선택을 해제하면 이전 목표가 다시 보여요.':''));
}
function aimFor(plan){
 const goal=activeStop(plan);
 return goal.key==='free'?null:goal;
}
function say(text,duration=3,atGate=false){
 tabletUntil=0;notice=text;until=clock+duration;gateNotice=atGate;
}
// Project after rendering with the same camera matrices as the scene.
const flagPoint=new T.Vector3();
let nearbyMark=null;
function drawLandmark(leg){
 const name=leg&&questNames[leg.key];
 if(!name||innerHeight<305||!combat.hp||Math.hypot(leg.x-p.x,leg.z-p.z)>22){
   setHidden('targetFlag',true);return;
 }
 const base=up?walkY:1.5;
 const high=leg.key==='liftUp'||leg.key==='liftDown'?1.35:2.28;
 const q=flagPoint.set(leg.x,base+high,leg.z).project(camera);
 const x=Math.round((q.x+1)*innerWidth*.5),y=Math.round((1-q.y)*innerHeight*.5);
 if(q.z>1||q.z< -1||x<55||x>innerWidth-55||y<108||y>innerHeight*.68){
   setHidden('targetFlag',true);return;
 }
 text('targetFlag',name);
 const label=$('targetFlag'),transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-100%)';
 if(label.style.transform!==transform)label.style.transform=transform;
 setHidden('targetFlag',false);
}
function lookForGoal(){
 centre();
 if(temple||film||flight||ship.aboard||combat.foe||practice||spar||chat.open||clock<until)return;
 const plan=directions();
 if(plan.leg.key==='free')return;
 say(plan.leg.key==='yeoul'&&!plan.goal.target?.usesBracelet?'붉은 물레 아래의 여울에게 말을 걸어 보세요.':nextAction(plan,mill,book.cleared,purified),4.5);
}
function centre(){
 if(ship.aboard){ship.look=0;ship.pitch=.24;return}
 if(film)return;
 if(temple){
   if(temple.film||temple.flying||temple.battle)return;
   const mark=temple.errand?.(),at=temple.actor.position;
   temple.look.yaw=-temple.actor.camYaw-(mark?Math.atan2(mark.x-at.x,at.z-mark.z):0);
   if(mark)temple.look.camPitch=.33;
   if(temple.task){
     until=0;
     tabletUntil=clock+(temple.hint()?5:4);
     return;
   }
   const reminder=temple.power&&temple.hint();
   say(reminder||temple.goal,reminder?5:4);return;
 }
 const mark=footAim&&!combat.foe?footAim:aimFor(directions());
 if(!mark){say('이제 어느 쪽으로든 가 볼 수 있어요.');return}
 const {x,z}=mark;
 yaw=Math.atan2(x-p.x,p.z-z);pitch=combat.foe?.43:up?.41:.22;
}
function chooseLens(site){
 const selected=lensGoal?.site===site;
 lensGoal=selected?null:{site,x:site.x,z:site.z,ice:false,name:site.place+' 관측경'};
 turnToPath=activeTrail(directions());
 footAim=null;note.close();centre();
 if(selected)say('관측경 안내를 껐어요.');
 else if(last.flying)say('소포를 보낸 뒤 관측경으로 안내할게요.',4);
 else say(ice||wild?'먼저 해안으로 돌아가세요.':site.place+' · 금빛 길을 따라가세요',4);
}
function chooseDestination(g){
 const selected=chosenRoute()===g;
 lensGoal=footAim=null;
 const detour=side.active;
 side.clear();book.track(selected?null:g.id);
 if(detour)save();
 const plan=directions();
 turnToPath=!selected&&!temple?activeTrail(plan):null;
 note.close();centre();
 if(selected)say('목적지 표시를 지웠어요.');
 else if(temple)say('사당에서 나오면 안내를 시작해요.');
 else if(plan.paused)say('발송 후 길 안내 · '+g.name,4);
 else if(g.id==='strata'&&!canVisit(g.id,book.cleared))say('시간의 문은 구슬 다섯이 필요해요. 먼저 '+plan.leg.name,5);
 else if(plan.remote)say(plan.leg.name+' → '+g.name,4);
 else say(g.place+' · '+g.name,4);
}
function showAtlas(plan){
 const atlas=$('atlas');
 atlas.hidden=practice;
 if(practice)return;
 const cleared=book.cleared;
 $('orbs').innerHTML='행성 지도<span class="count">'+emblem(false)+'구슬 '+cleared.length+'/6</span><span class="count">'+emblem(true)+'정화 '+purified.size+'/6</span>';
 const list=$('destinations');
 list.replaceChildren();
 text('logbook',visiting?'미리보기 · 이번 탐험과 엽서는 저장되지 않아요.':book.ok?'별들판 채집 '+field.found.size+'종  ·  요리 '+field.made.size+'종'+(bells.heard.size?'  ·  바람종 '+bells.heard.size+' / 3':''):'저장할 수 없어요. 다른 탭과 브라우저 저장 공간을 확인하세요.');
 const song=field.song?'바람종에 제비의 노래를 돌려줬어요.':'별들판의 서리 봉우리에서 뛰어내리면 제비깃이 떠 있는 길이 보여요. '+(3-field.feathersLeft.length)+' / 3';
 text('song',cleared.length===6?finalNote(combat.crowned,hill,last,last.sent&&!letterRead&&canReceive(letterState())):song);
 for(const g of routes){
   const btn=document.createElement('button'),name=document.createElement('strong'),place=document.createElement('span');
   const selected=chosenRoute()===g,{phase,label,how}=destinationStatus(g,cleared,purified,book.coast.ternSeal===true);
   const done=phase==='orb'||phase==='purified';
   name.textContent=(selected?'➤ ':phase==='seal'?'✓ ':'')+g.name;
   place.className='place';
   place.textContent=(selected?(plan.paused?'발송 후 · ':'안내 끄기 · '):'')+(done?g.place:label);
   btn.innerHTML=icon(g.id);
   btn.append(name);
   if(done){
     btn.classList.add('milestone');
     const status=document.createElement('span');
     status.className='status';status.innerHTML=emblem(phase==='purified')+label;
     btn.append(status);
     if(how)place.textContent+=' · '+how;
   }
   btn.append(place);
   // 겪은 사당은 표지와 색을 함께 적는다. 시간의 사당에서 다시 읽게 된다.
   const sign=done&&SHRINE_COLORS.find(c=>c.id===g.id);
   if(sign)name.insertAdjacentHTML('beforeend',' '+markSvg(g.id,'#'+sign.c.toString(16).padStart(6,'0'),17)+'<small>'+MARKS.find(m=>m.id===g.id).label+' · '+sign.name+'</small>');
   btn.setAttribute('aria-pressed',String(selected));
   btn.onclick=()=>chooseDestination(g);
   list.append(btn);
 }
 const waypoint=chosenRoute();
 const route=!temple&&activeTrail(plan);
 const trail=route?guidance.trace(p,route,ice):[];
 placeNames({book,purified,p,yaw,ice,wild,waypoint,paused:plan.paused,trail,destinations:list,select:chooseDestination,
   leg:!ship.aboard&&!temple?plan.leg:null,following:!!route,here:$('place').textContent,inside:!!temple,fieldGoal:wild&&aimAt(plan)});
}
const tale=()=>{
 const cleared=book.cleared;
 return {arrived,met:mill.met,sent:mill.sent,leaked:mill.leaked,bread:lettersState.bread,replied:lettersState.replied,sheets:blizzard.count,crowned:combat.crowned,
   signal:signalSeen,echo,pool,freed:liberated(purified),letters:letterCount(),erased:places.found.size,shrines:cleared.filter(id=>id!=='strata').length,
   strata:cleared.includes('strata'),sender:hill.done,sentOn:last.sent,letterRead};
};
function chapterCard(){
 const free=!film&&!cue&&!combat.foe&&!ship.aboard&&!practice&&!spar,chapter=free&&chapterHeading(tale());
 if(free&&chapter!==shown){
   shown=chapter;cardUntil=clock+4.8;
   $('chapter').firstElementChild.textContent=chapter.no;
   $('chapter').lastElementChild.textContent=chapter.title;
 }
 $('chapter').hidden=!free||clock>cardUntil;
}
// 앞사람이 적어 둔 것과 내가 겪은 것. 별들판에 가 보기 전에는 칸 자체가 없다.
const bagLine=()=>Object.entries(field.bag).filter(([,n])=>n).map(([k,n])=>INGREDIENTS[k]+' '+n).join(' · ');
function fieldNotes(){
 if(!greeted&&!field.found.size&&!field.news)return [];
 const legend=field.open()?['세 가지를 더 봤다. 어디였는지는 안 적는다.\n가장 높은 데, 가장 깊은 데, 가장 먼 데.']:[];
 return [...(field.news?['별나무 둥지의 지도\n'+mapScrap]:[]),...Object.values(RULES).map(r=>'앞사람: '+r),...legend,bagLine()?'가진 것: '+bagLine():'아직 아무것도 모으지 못했다.'];
}
function recipeNotes(){
 if(!greeted&&!field.made.size)return [];
 return RECIPES.filter(r=>!r.legend||field.open()).map(r=>field.made.has(r.id)?r.name+'\n'+r.got:'앞사람: '+r.hint);
}
function showStory(){
 if(practice)return;
 const state=tale(),now=chapterHeading(state),past=chapters.filter(c=>c.done(state)),pages=wetLetters.slice(0,state.letters);
 text('volume','무무 행성 · '+now.no);text('title',now.title);
 note.querySelector('.question').textContent='“'+now.ask+'”';
 $('story').replaceChildren(...[['지나온 이야기 '+past.length,past.map(c=>c.no+' · '+c.title+'\n'+c.recall(state))],['젖은 편지 '+pages.length+' / 3',pages],['흰솔의 답장 '+state.sheets+' / 3',snowLetters.slice(0,state.sheets)],
   ['소포의 흔적',threadLog(state).concat(returnNote(letterState(),letterRead)??[])],
   ['토리의 첫 배달',mail.notes(letterRead)],
   ['안개나루의 빈자리',fogPort.notes(names)],
   ['여신의 답장 '+purified.size+' / 6',goddessPages(purified)],
   ['해안에서 지운 답 '+state.erased+' / 5',order.filter(id=>places.found.has(id)).map(id=>erasedNotes[id])],
   ['여섯째 종이',hill.imprint?[imprintNote]:hill.paperReady?['눈언덕에서 다섯 빛깔을 다 보았다. 돌 왼쪽에 종이 모서리가 반짝인다.']:[]],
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
bindFolio();
$('guideAction').onclick=followStory;
$('service').onclick=()=>chooseLead('service');
function toggle(page){
 if(film||chat.open||flight&&!flight.landed)return;
 if(note.open){note.close();return}
 if(temple?.ship){openLog();return}
 controls.clear();
 const carrying=satchel(lettersState);
 text('errand','생명 '+combat.hp+' / '+combat.max+(carrying?'  ·  '+carrying:''));
 $('retreat').hidden=!combat.fencer.active&&(!combat.trial||practice);
 text('retreat',combat.fencer.active?'대련 그만하기':'도전 중단 · 나루로');
 $('practice').hidden=!practice&&!spar&&(!!combat.foe||ship.aboard);
 $('errand').classList.toggle('wingSeal',combat.ternSeal&&!spar);
 if(combat.ternSeal&&!spar)text('errand',$('errand').textContent+
   (combat.expressSeal?' · 돛새의 날개 소인과 특급 소인':' · 돛새의 날개 소인'));
 if(combat.crowned)text('errand',$('errand').textContent+' · 별빛 훈장');
 $('start').disabled=!temple&&(wild||ice||ship.aboard||!!combat.foe);
 const plan=directions();legInfo(plan);
 if(temple||combat.foe||practice||spar||ship.aboard||last.flying)$('leads').hidden=true;
 else writeLeads($('leads'),side,places,last,chooseLead);
 const service=$('service');
 service.hidden=!!(temple||combat.foe||practice||spar||ship.aboard||last.flying||!canService());
 if(!service.hidden){
   const selected=side.active?.key==='service';
   service.setAttribute('aria-pressed',String(selected));
   service.firstElementChild.textContent=serviceNote(generator);
   service.lastElementChild.textContent=selected?'선택 해제':shipLead(berth).name+' 찾기';
 }
 $('record').textContent=ship.aboard?'자동 운항을 누르거나 W를 길게 누르세요. 나루에 닿으면 내리기를 눌러요. 새로고침하면 출발했던 나루로 돌아갑니다.':
   wild&&!plan.manual&&!book.guiding&&plan.leg.key!=='letter'?field.note(p)||'별나무 아래에서 제비 소리가 들린다. 돌아갈 때는 섬 남쪽의 나루를 찾자.':plan.reason;
 if(combat.trial||practice)text('record','우체통에 붙어 있던 쪽지\n'+memo+
   '\n\n눈벽을 등지고 오르는 바람을 타자. 눈높이가 맞으면 결정 하나에 별화살 한 발, 또는 별총 세 발. 보랏빛 막은 마법으로 깨진다.');
 if(spar){
   text('record',lesson.id==='wind'?'위험 표시가 빛날 때 회피하세요. 한 번에 한 가지씩, 세 가지 반격을 모두 맞혀 보세요.\n검은 적에게 다시 파고들어요. 별총은 탄약 없이 별 두 개를 새겨요. 마법은 짧게 눌러도 꽃봉오리가 돼요.':lesson.id==='quick'?'별총 세 발을 쏘고 손을 떼세요. 속사 표시가 켜지면 별총을 다시 길게 눌러요. 첫 탄은 위력이 두 배예요.':lesson.stage?'해안 연속전 '+lesson.stage+' / 3 · '+lesson.foe.name+'\n'+lesson.tip:lesson.coat?lesson.coat.name+' · '+lesson.coat.got+'\n연습용 별빛이 가득 찼어요. 별총 세 발로 별무늬를 남기고 '+lesson.coat.art+'를 써 보세요.':range?'별총을 길게 눌러 세 발을 맞히세요. 별무늬가 남아 있을 때 검으로 파고들거나 마법을 모았다가 떼면 터져요.':'들꽃 방울이와 연습 중이에요. 공격이 닿기 직전에 회피하고, 푸른빛이 보일 때 검을 눌러 보세요.');
   $('start').disabled=true;
 }
 if(ternLesson()||combat.fencer.active)text('record',relayLesson()||combat.fencer.active&&combat.fencer.express?postGuide:fencingTips);
 const training=temple?.room&&!temple.battle&&!!temple.room.shrineJewels?.root.getObjectByName('Keeper');
 text('retry',training?(temple.cleared&&!purified.has(temple.inside)?'여신 정화하기':'여신 정화 연습'):'고개로');
 $('retry').disabled=!training&&(!p.kit||!!temple||$('start').disabled);
 showStory();
 if(temple?.room){
   const id=temple.inside,memory=warped[id];
   text('title',gates.find(g=>g.id===id)?.name??temple.name);
   note.querySelector('.question').textContent=guardian(id);
   text('record',purified.has(id)?'“'+memory.after+'”':memory.before);
   if(temple.battle)text('errand','생명 '+temple.battle.hearts+' / 5');
 }
 showAtlas(plan);post.gallery();openFolio(page);
}
function stopMoving(){
 controls.clear();Object.assign(p,{vx:0,vy:0,vz:0,gliding:false,grounded:true});
}
function endFilm(){
 const {id,site,next,last:final,replay,returnTo}=film;
 if(id==='ride'){
   up=!up;Object.assign(p,{x:3.65,z:-6.25,y:up?walkY:1.5,face:up?Math.PI:0});
   yaw=up?0:Math.PI;pitch=up?.41:.25;
 }else if(id==='sail'&&!replay)operate(mill,'finish');
 else if(id==='burst'){yaw=0;pitch=.15;say('바람이 너무 세다. 벌판에는 숨을 데가 없다.',6)}
 else if(id==='moth'){film=null;combat.queen.calm=null;summon()}
 else if(id==='wake'){combat.queen.calm=null;yaw=0;pitch=.15;say(!lettersState.replied?'꽃이 피었다. 첫 봄 소식도 소담에게 함께 전하자.':book.cleared.length?'꽃잎 한 장이 수첩 사이에 내려앉았다.':'꽃잎이 앉은 수첩 속 물음 옆에 해안 사당의 표지가 있다.',6)}
 else if(id==='orbits'||id==='heave'){
   // The time gate is between two houses. Looking straight at the hill
   // from its front step puts the camera inside the western eaves.
   // Keep the gold arch in front and the clock clear of its right pier.
   const gate=paths?.near(p,ice),front=gate?.ice&&p.z>gate.z;
   swing=null;
   yaw=front?(camera.aspect<.8?.045:-.196):
     id==='heave'?Math.atan2(area.x-p.x,p.z-area.z):Math.atan2(-.66-p.x,p.z+26.64);
   pitch=front?.074:id==='heave'?.2:.075;
 }
 else if(id==='lee'){yaw=0;pitch=.15;say('흰솔의 답장을 들고 소담에게 가자.',6)}
 else if(id==='meet'){yaw=0;pitch=.22;say(touching()?'얼리기 단추로 바라보는 물을 얼리고 녹일 수 있어요':'Q · 바라보는 물을 얼리거나 녹일 수 있어요',9)}
 else if(id==='dawn')ashore();
 else if(id==='rise'){film=null;document.body.classList.remove('filming');$('film').hidden=true;toStars();return}
 else if(id==='touch'){alongside();pitch=.22}
 else if(id==='flow'||id==='freeze'){yaw=Math.PI;pitch=.41}
 else if(id==='fit'){yaw=0;pitch=.41}
 // Settle the landing or the binding before clearing the bookmark. A
 // single write is enough, even for a skip at the last frame of a cut.
 if(id==='bind'){
   last.bind();footAim=turnToPath=swing=null;yaw=Math.PI;pitch=.12;Object.assign(p,{x:0,z:51,y:ground(0,51),face:0});
 }
 if(id==='send'){
   camera.up.set(0,1,0);faraway?.rest();faraway=others=null;hush=0;swing=null;
   if(returnTo){Object.assign(p,returnTo.pose);yaw=returnTo.yaw;pitch=returnTo.pitch}
   else{ice=up=false;spawn('harbour');say(lastLines.after,7)}
 }
 film=null;stopMoving();back=5;
 if(!replay&&!next?.length&&!final)save();
 document.body.classList.remove('filming');$('film').hidden=true;
 if(next?.length)play('stir',{site:next[0],next:next.slice(1),freed:purified.has(next[0]),last:final});
 else if(final)play('hours');
 else if(id==='stir'){
   const clue=side.available().find(q=>q.key===site);
   if(clue){
     const label=places.woken.size===3?thirdLeaf(!!places.found.size)+' ':clue.name+' · ';
     say(label+'수첩에 곁길을 적었다.',7,true);
   }
 }
 else if(id==='hours')say('쌍봉 서쪽, 시간의 문이 열렸다.'+(canService()?' · 정비 '+repairs(generator)+' / 4':''),6,true);
 else if(id==='orbits')say('눈이 거꾸로 오른다. 빙하에 봄이 오면 그 아래를 다시 보자.',6,true);
 else if(id==='heave')say('층마다 색이 다르다. 저마다 다른 날의 눈일까.',5,true);
 else if(id==='seat'){swing=null;yaw=0;pitch=.2;say(hill.paperReady?'돌 왼쪽에 종이 한 장이 드러났다. 다음 사람에게 나는 무엇을 남길까?':'다음 사람에게는 무엇을 남길까. 새 수첩의 빈 장부터 채워 보자.',7)}
 // 바다 위에서 안개로 이어진다. 못 건너가도 나루에 서 있는다.
 else if(id==='cross'){spawn('dock');crossOver(true,'field');flight.mist=1}
 else if(id==='home'){spawn('dock')}
}
function action(){
 if(flight&&!flight.landed||post.active||post.viewing)return;
 if(temple===opening&&opening&&!landed&&!shorePrepared){skipRequested=true;return}
 if(temple){pressed.action=true;return}
 if(film){
   if(film.id==='send'&&film.t<CARD)film.t=CARD;else endFilm();
   return;
 }
 if(ship.aboard){
   if(ship.arrived)disembark();else ship.auto=!ship.auto;
   return;
 }
 if(spar&&(!combat.foe||!combat.hp)){advanceRound();return}
 if(!combat.hp&&combat.trial){const half=combat.queen.phase===2;combat.recover();summon(half);return}
 if(practice&&!combat.trial){summon();return}
 if(combat.hp===0){respawn();return}
 if(combat.foe){strike();return}
 const gate=nearGate();
 unmount();
 if(gate){
   if(gate===walkIn||returning&&gates.includes(gate)&&doorOpen(gate.id))visit(gate.id);
   else if(preview>=4&&gates.includes(gate)){
     if(canVisit(gate.id,staged)&&order.includes(gate.id)&&!staged.includes(gate.id)){staged.push(gate.id);rouse()}
     else say('미리보기에서는 사당 안에 들어가지 않아요.');
   }else if(gate===dock||gate===featherTrail)gate===dock?embark():crossOver(true,'peak');
   else if(doorOpen(gate.id))visit(gate.id);
   else toggle();
   return;
 }
 const person=neighbour();
 if(person){
   if(person.id==='tern')chooseDuel();
   else if(person.harbor){
     const beat=fogPort.strike(person.id);
     if(beat){
       fx.glass(beat.tone);if(beat.lit)fx.start('flow');
       say(beat.text,beat.lit?6:3.6);
     }else talk(person,fogPort.inspect(person.id));
     save();
   }
   else if(person.id==='kite'){
     const seen=mail.state.read,page=mail.inspect(person.at);
     if(!seen&&mail.state.read)save();
     talk(person,page);
   }
   else if(person.id==='windBell'){
     const first=!bells.heard.size;
     const line=bells.ring(person.at,p.kit);
     say(first&&mail.state.free?'제비연이 바람을 탔어요 · 물돌마을의 토리에게 돌아가세요':line,4.5);
     fx.glass(bells.heard.size-1);save();
   }
   else if(person.id==='board')board();
   else if(person.id==='homeward')crossOver(false,'dock');
   else if(person.id==='helm')embark(true);
   else if(person.id==='pony')pet(person.how);
   else if(person.id==='coat')dress(person.coat);
   else if(person.id==='scope'){stopMoving();post.open(person.site)}
   else if(wild)gather(person);
   else if(person.id==='page')openPage(person.at);
   else if(person.id==='bind')play('bind');
   else if(person.id==='release')returnToEngine();
   else if(person.id==='stir')places.use(p,person.at);
   else if(person.id==='hill')touchHill(person.at);
   else if(person.id==='rubbing')openLeaf();
   else if(person.id==='reply')openPost(person.i);
   else if(person.id==='minnow')talk(person,observation(person.pool,combat.crowned,false));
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
 play(id,id==='flow'?{leaked:mill.leaked}:id==='sail'&&mill.sent?{replay:true}:undefined);
}
function play(id,more){
 stopMoving();until=0;bracelet.visible=mill.met;
 if(id==='wake'){echo=deliver(echo,combat.crowned,letterCount(),'wake');combat.queen.calm='wake';blizzard.clear();Object.assign(p,{x:3,y:1.5,z:-4.6,face:Math.PI})}
 if(id==='heave'&&hill.inside(p))Object.assign(p,{z:-9.6,y:BASE});
 if(id==='orbits'||id==='heave')clockSeen=true;
 if(id==='seat')Object.assign(p,{x:-2.1,z:-12.3,y:BASE+H,face:Math.atan2(seat.x+2.1,seat.z+12.3)});
 film={id,t:0,heard:echo==='wake',...more};save();
 if(id==='bind'||id==='send')callOthers();
 document.body.classList.add('filming');$('film').hidden=false;
 speak();fx.start(id);
}
// 놓은 자리에서 소포가 떠나고, 다음 여행자가 첫 번째 물음을 읽는다.
function launchParcel(from,replay=false){
 const returnTo=replay?{pose:{x:p.x,y:p.y,z:p.z,face:p.face},yaw,pitch}:null;
 Object.assign(p,from,{vx:0,vz:0,vy:0,face:0,grounded:false});
 $('left').replaceChildren(...last.pages.map(q=>Object.assign(document.createElement('li'),{textContent:'“'+q.text+'”'})));
 const page={...last.pages[0]};
 play('send',{from,line:page.text,page,replay,returnTo});
 // Keep the decoded print out of storage. If the shelf takes too long,
 // leave the brass compass in place without changing a page mid-shot.
 if(post.cards.count)post.keepsake(page.at).then(print=>{
   if(film?.page===page&&film.t<18)page.print=print;
 });
}
// Reconstruct a cut from facts, never from untrusted saved transforms or
// arbitrary method names. The ending has its own audio-unlock gesture.
function continueScene(cut){
 const {id}=cut;
 if(id==='dawn'){arrive(cut.rescued);return}
 const place={
   meet:[5.3,2.55],flow:[3.65,-15.45],sail:[3,2.3],burst:[3,-4.6],
   lee:[3,-16.8],bind:[0,50.4]
 }[id];
 if(place){
   const [x,z]=place,y=up?walkY:floorAt(x,z);
   if(up||!blocked(x,z,y,walls()))Object.assign(p,{x,y,z,face:Math.PI});
 }
 play(id,cut);
}
function reset(){
 if(film)return;
 if(temple){pressed.power='cool';return}
 if(spar){restartSpar();return}
 if(combat.fencer.active){leaveDuel();return}
 if(ship.aboard){ship.arrived=false;disembark();return}
 if(wild){spawn('field');return}
 if(ice||combat.foe){respawn();return}
 controls.clear();up=false;spawn(p.kit?'ridge':'harbour');
 save();if(note.open)note.close();
}
const worldCommands={look(dx,dy){if(film)return;if(temple){temple.look.yaw-=dx;temple.look.camPitch=clamp(temple.look.camPitch+dy,.12,1.3);return}if(ship.aboard){ship.look+=dx;ship.pitch=clamp(ship.pitch+dy,.05,.81);return}yaw+=dx;swing=null;pitch=clamp(pitch+dy,-.11,.91)},centre:lookForGoal,toggle,action,reset,strike,dodge,bow,spell,gun,releaseArt,cancelArt,sight,freeze,art:ultimate,call:whistle};
// 교실에서는 한 번에 꺼져야 한다. 소리 단추는 수첩을 열지 않아도 늘 보인다.
function soundLabels(){
 text('sound',music.on?'음악 끄기':'음악 켜기');text('fx',fx.muted?'소리 켜기':'소리 끄기');
 $('hush').classList.toggle('off',fx.muted);$('hush').setAttribute('aria-label',fx.muted?'소리 켜기':'소리 끄기');
}
function hushAll(){
 fx.toggle();temples?.then(t=>t.sound(!fx.muted));soundLabels();
 if(fx.muted)audioStory.pause();
 else if(signalTime(temple,film)||others)audioStory.load();
}
note.addEventListener('close',()=>{previous=0;document.activeElement?.blur()});
let portraitView;
if(gear){
 const button=$('seePilot');
 button.hidden=false;
 button.onclick=async()=>{
   if(button.disabled)return;
   button.disabled=true;
   try{
     if(!portraitView){
       const {makePortrait}=await import('./portrait.js');
       portraitView=makePortrait(renderer,landscapeArt,()=>{
         if(note.open)renderer.render(temple?.scene??scene,camera);
       },armory);
     }
     if(note.open)portraitView.open(closet.worn);
   }catch(error){
     $('portrait').close();
     console.error('[항해사]',error);
     button.querySelector('span').textContent='다시 보기';
   }finally{button.disabled=false}
 };
}
// React on contact, including a second finger while steering. Preserve
// keyboard and assistive clicks without repeating on pointer release.
for(const [id,fn] of Object.entries({dodge,strike,bow,spell,gun,frost:freeze,art:ultimate})){
 const button=$(id);
 // Chrome may synthesize a mouse click on the newly revealed interaction
 // after the last hit hides this button. A real touch is already handled by
 // pointerdown/up. Keyboard, screen-reader and mouse clicks stay enabled.
 button.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
 const sustained=id==='gun'||id==='spell';
 let finger=null;
 button.onpointerdown=e=>{
   if(e.button!==0||button.disabled||finger!==null)return;
   if(sustained&&!fn())return;
   button.setPointerCapture(e.pointerId);
   if(sustained)finger=e.pointerId;else fn();
 };
 button.onpointerup=e=>{if(finger===e.pointerId){finger=null;releaseArt(id)}};
 button.onpointercancel=button.onlostpointercapture=e=>{
   if(finger!==e.pointerId)return;
   finger=null;if(temple?.battle||combat.arm.holding===id)cancelArt();
 };
 button.onclick=e=>{button.blur();if(e.detail===0&&fn()&&sustained)releaseArt(id)};
}
// Native clicks can be delayed until release or suppressed entirely while
// the other thumb is holding the stick. Consume the touch once, on contact.
$('use').addEventListener('touchstart',e=>{
 if(!e.cancelable||(!temple?.battle&&!temple?.ship)||$('use').disabled)return;
 e.preventDefault();action();
},{passive:false});
for(const [id,fn] of Object.entries({quest:lookForGoal,journal:()=>toggle('title'),close:toggle,resume:toggle,retry:()=>{if(!temple){reset();return}if(temple.room&&!temple.battle){note.close();controls.clear();pressed={};temple.challenge(null,temple.cleared&&!purified.has(temple.inside))}},use:action,skip:action,stay:action,call:whistle,
 retreat:()=>{note.close();if(combat.fencer.active)leaveDuel();else respawn()},
 fx:hushAll,hush:hushAll,
 cool:()=>{pressed.power='cool'},undo:()=>{pressed.recover=true},
 start:()=>{if(temple){note.close();temple.leave();return}controls.clear();up=false;spawn('harbour');save();note.close()},

 sound:()=>{music.on=!music.on;try{localStorage.setItem(MUSIC_KEY,music.on?'on':'off')}catch{}soundLabels()}}))$(id).onclick=e=>{e.currentTarget.blur();fn()};
let hills=null;
const depthFocus=new T.Vector3(Infinity,Infinity,Infinity);
const depthEye=depthFocus.clone(),depthTurn=new T.Quaternion();
function keepPace(seconds){
 const protect=artBudget.feed(seconds,pace.mode);
 if((!protect||pace.light)&&pace.feed(seconds,innerWidth,tall,devicePixelRatio))resize();
}
function resize(){
 const width=innerWidth,height=tall=innerHeight;
 renderer.debug.checkShaderErrors=params.has("audit");
 // Returning from a ship or shrine also restores the camera. Rewriting
 // identical canvas dimensions discards the multisampled drawing buffer.
 const ratio=pace.ratio(width,height,devicePixelRatio);
 renderer.getSize(viewSize);
 if(viewSize.x!==width||viewSize.y!==height||renderer.getPixelRatio()!==ratio){
   renderer.setDrawingBufferSize(width,height,ratio);
 }
 report();
 camera.aspect=width/height;
 camera.fov=camera.aspect<.8?69:58;camera.updateProjectionMatrix();
 if(audioStory.waiting)renderer.render(temple?.scene??scene,camera);
}
const aim=V(0,0,0),positionSun=steadySun(sun,V(...SUN));
const moonView=snowFrame($('meter'),$('tech'));
const shadeNearby=nearShadow(sun);
const coastBeds=visibleBeds(town),coastTiles=terrainDetail(town);
const snowBeds=visibleBeds(snow,{snow:true});
horizonReady.then(coastBeds.detail);
let fieldBeds,fieldTiles,fieldHills;
let flying=0,swing=null,back=5,battleZoom=0,duelFocus=0,aurora=0,loom=0,bankLift=0,bridleLift=0;
let shoulderAngle=0,grade=0,scopeZoom=0;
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
 const portrait=camera.aspect<.8;
 const beast=ice&&combat.foe?.boss&&!combat.trial?combat.foe:null;
 // Keep the blade and target in different silhouettes on slopes. This
 // offsets the eye only, so holding forward still approaches the target.
 const foe=combat.foe&&!combat.foe.boss&&combat.hp?combat.foe:null;
 const reach=foe?Math.hypot(foe.x-p.x,foe.z-p.z):0;
 const front=foe?((foe.x-p.x)*Math.sin(yaw)-(foe.z-p.z)*Math.cos(yaw))/Math.max(.1,reach):0;
 const sight=foe&&(combat.arm.holding||combat.arm.sighting||combat.arm.aim);
 const shoulderLock=foe&&(controls.orienting||range||foe.tern);
 const liningUp=beast&&(combat.arm.holding||combat.arm.sighting||combat.arm.aim);
 const floating=combat.trial?flying:0;
 const angle=combat.trial?(portrait?.22+.34*close+.16*floating:.34+.52*close+.62*floating):beast?(portrait?.49:.72)*Math.max(close,liningUp?.93:0):
   atTheLine?(portrait?.32:.55):
   (shoulderLock||sight)?(portrait?.43:.82)*Math.max(sight?.89:range?.65:0,smooth(5.1,2.4,reach)):0;
 scopeZoom+=((sight?1:0)-scopeZoom)*(1-Math.exp(-7*dt));
 const descent=foe?smooth(.3,.95,front)*clamp((p.y-foe.y)/Math.max(1,reach),0,.39):0;
 shoulderAngle+=(angle-shoulderAngle)*(1-Math.exp(-6.5*dt));
 grade+=(descent-grade)*(1-Math.exp(-8*dt));
 let sx=Math.sin(yaw-shoulderAngle),cz=Math.cos(yaw-shoulderAngle);
 const ridge=wild?0:smooth(66,54,p.z)*smooth(39,49,p.z)*smooth(12,4,Math.abs(p.x));
 const view=wild?null:landscapeArt?.overlook(p.x,p.z,cz,camera.aspect,fieldView,flying);
 const far=(combat.trial||practice?2:0)+5.15+flying*2.05+2.74*battleZoom+(view?.[0]??3.43*fieldView)-inset+wide*(portrait?1.72:4.12)+(portrait?1.9:1.19)*saddle;
 saddle+=((pony.riding?1:0)-saddle)*(1-Math.exp(-4*dt));
 const rise=.24*saddle+(view?.[1]??1.52+ridge*.46+.18*flying-.39*fieldView);
 // Reveal the central wreath over the shoulder even in a vertical view.
 // Bound the shift by the horizontal frustum so the entire pilot stays
 // visible on narrow phones. Blend back to centre as the sail opens.
 const span=(far+(portrait?.8:0))*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
 const skim=!ice&&!p.swim?ridge*smooth(.72,.98,cz)*fieldView:0;
 const shoulder=Math.max(view?.[2]??0,Math.min(1.33,span*.54)*skim);
 aim.set(p.x+cz*shoulder,p.y+rise+wide*(portrait?.41:1.12),p.z+sx*shoulder);
 const extra=portrait?smooth(760,422,tall)*1.31:0;
 const airZoom=(portrait?2.85:reducedMotion.matches?3.1:4.82)*floating;
 const full=far-airZoom+(combat.trial?moonView.pad(camera):0)+(portrait?.8:0)+(beast?duelFocus*(portrait?1.88:1.29)+battleZoom*extra:0)
   -(reducedMotion.matches?0:scopeZoom*(portrait?.36:tall<420?.67:1.48));
 // 묶인 배 곁에서는 돛이 카메라를 가린다.
 const aft=wild?Math.hypot(p.x-BERTH.x,p.z-BERTH.z)<2.6:!ice&&arrived&&helm(p);
 // Only camera rays can pass through trees drawn with the grove shader.
 // Keep trunks solid for travel, weapons and the guardian itself.
 const veilPines=landscapeArt&&(pony.riding||ice&&battleZoom>.18);
 function clear(a,turn=yaw-shoulderAngle){
   const rayX=-Math.sin(turn)*Math.cos(a),rayZ=Math.cos(turn)*Math.cos(a),rayY=Math.sin(a);
   for(let r=.36;r<full;r+=.19){
     const x=aim.x+rayX*r,z=aim.z+rayZ*r,y=aim.y+rayY*r;
     if(blocked(x,z,y,walls(),.18,veilPines)||aft&&(wild?z>BERTH.z+1.4:canvasAt(x,z,y))||!ice&&floorAt(x,z)>y-.18)return Math.max(.32,r-.22);
   }
   return full;
 }
 // 서리갈기가 카메라와 주인공 사이에 끼면 화면을 다 가린다. 그때는 위에서 내려다본다.
 const bx=beast?beast.x-p.x:0,bz=beast?beast.z-p.z:0;
 const along=bz*cz-bx*sx,aside=Math.abs(bx*cz+bz*sx);
 loom+=((beast&&along>.2&&along<full+2&&aside<3?1:0)-loom)*(1-Math.exp(-6*dt));
 const duelPitch=foe?.406-scopeZoom*.105:combat.trial?.36:.53;
 const a0=pitch+(view?.[3]??(flying*.115-.083*ridge-(wild?0:.13*smooth(73,91,p.z))))+battleZoom*Math.max(0,duelPitch-pitch);
 let a=a0+loom*Math.max(0,1.18-a0)+grade*.67-.291*floating;
 // See the rider over the ears when looking back along the horse's nose.
 const facingSteed=pony.riding?smooth(.81,.995,cz*Math.cos(p.face)-sx*Math.sin(p.face)):0;
 bridleLift+=(facingSteed*Math.max(0,.56-a)-bridleLift)*(1-Math.exp(-10*dt));
 a+=bridleLift;
 // Read the slope behind the player early, before the camera hits it.
 // Look down along the grade while keeping the steering axes fixed.
 let lift=0;
 if(!ice&&!up&&!aft&&!combat.foe&&!p.swim&&!p.gliding){
   for(let r=1.4;r<6.6;r+=.67){
     const h=floorAt(aim.x-sx*r,aim.z+cz*r)-aim.y;
     if(h>-.8)lift=Math.max(lift,Math.atan2(h+.8,r)-a);
   }
   lift=Math.min(lift,Math.max(0,1.02-a));
 }
 // A trail can point back through a gate. Tilt up over its pylons without
 // rotating the walking axes or hiding the pilot at arm's length.
 if(!wild&&!up&&!combat.foe&&!p.swim&&!p.gliding&&!film){
   const gate=gates.find(g=>ice===g.ice&&(p.x-g.x)**2+(p.z-g.z)**2<24);
   if(gate){
     const behind=(p.x-gate.x)*sx-(p.z-gate.z)*cz;
     const weight=smooth(-.15,1.05,behind)*smooth(4.88,2.5,Math.hypot(gate.x-p.x,gate.z-p.z));
     if(weight>0){
       const gap=Math.max(a+lift,portrait?.52:.43);
       let best=gap,space=clear(gap);
       for(let t=gap+.1;space<4.3&&t<1.27;t+=.1){
         const test=clear(t);
         if(test>space){best=t;space=test}
       }
       lift=Math.max(lift,(best-a)*weight);
     }
   }
 }
 if(p.swim&&!combat.foe&&!aft&&clear(a)<3.45){
   for(let probe=Math.max(.26,a+.135);probe<1.29;probe+=.12){
     if(clear(probe)>4.1){lift=probe-a;break}
   }
 }
 // Look over a low obstacle before it pushes the camera through the rider.
 // Keep steering independent of the camera's temporary elevation.
 if(pony.riding&&!film){
   const room=portrait?Math.min(full,1.85/(camera.aspect*Math.tan(camera.fov*Math.PI/360))):3.55;
   let best=clear(a+lift);
   if(best<room){
     for(let probe=a+lift+.09;probe<1.24;probe+=.09){
       const distance=clear(probe);
       if(distance>best+.22){lift=probe-a;best=distance}
       if(best>=room)break;
     }
     bankLift+=clamp(lift-bankLift,0,dt*3.2);
   }
 }
 bankLift+=(lift-bankLift)*(1-Math.exp(-dt*(lift>bankLift?13:4.2)));
 a=Math.min(1.32,a+bankLift);
 // 바람은 집 북쪽 벽 앞에서 솟는데 카메라는 남쪽에 있다. 주인공이 가려지면 트인 옆으로 돌아간다.
 // 굴 안에서도 같다. 벽이 코앞이면 트인 어귀 쪽으로 돈다.
 if((ice||aft||places.inside(p))&&!film&&!combat.foe&&swing===null&&clear(a)<(aft?2.6:1.6))
   for(let o=.2;o<3.2&&swing===null;o+=.2)for(const turn of [yaw+o,yaw-o])if(clear(a,turn)>4.5){swing=turn;break}
 if(swing!==null){
   yaw+=(swing-yaw)*(1-Math.exp(-5*dt));sx=Math.sin(yaw-shoulderAngle);cz=Math.cos(yaw-shoulderAngle);
   if(film||Math.abs(swing-yaw)<.02)swing=null;
 }
 const rayX=-sx*Math.cos(a),rayZ=cz*Math.cos(a),rayY=Math.sin(a);
 let d=clear(a);
 // A new round cuts to the arena. Fit both fighters as the meter appears,
 // before resuming the usual damping when moving away from a wall.
 if(combat.trial&&queen.orbit<.12)back=d;
 else back=Math.min(d,back+dt*9);
 d=back;
 // 묵직하게 맞으면 카메라가 한 번 다가섰다 물러난다.
 punch=Math.max(0,punch-dt*4.6);
 if(!reducedMotion.matches)d=Math.max(Math.min(d,1.6),d-.85*punch*punch);
 camera.position.set(aim.x+rayX*d,aim.y+rayY*d,aim.z+rayZ*d);
 if(combat.foe){
   const dx=combat.foe.x-p.x,dz=combat.foe.z-p.z;
   // At high zoom the thumb pads take the lower part of the frustum.
   // Move both fighters into the strip between the meter and the controls.
   if(portrait)aim.y-=battleZoom*smooth(770,415,tall)*(combat.trial?.37:beast?.7:.88);
   else if(tall<300)aim.y-=battleZoom*(combat.trial?.22:beast?.68:.43);
   const weight=battleZoom*Math.min(.4,(combat.trial?3.8:1.59)/Math.max(.01,Math.hypot(dx,dz)));
   aim.x+=dx*weight;aim.z+=dz*weight;
   if(combat.trial)moonView.frame(camera,aim,queen,p,dt);
 }
 const kick=response?.feedbackTick(dt,reducedMotion.matches)??0;
 if(!reducedMotion.matches&&combat.arm.kick)aim.y+=.094*recoil(combat.arm.kick);
 aim.y+=.103*kick;aim.x+=cz*.057*kick;aim.z+=sx*.057*kick;
 // On a narrow screen frame the worker and the trough together without
 // rotating the movement axes or the heading of the compass.
 if(up&&portrait){
   const weight=smooth(-7.2,-9.5,p.z)*smooth(.81,.51,camera.aspect)*Math.abs(cz);
   aim.x+=Math.min(1.42,(6.5-p.x)*.48)*weight;
 }
 camera.lookAt(aim);sky.position.copy(camera.position);
 avatar.visible=d>(p.swim?1.78:1.22);
 if(landscapeArt)landscapeArt.veil.value=pony.riding?d+1.16:ice?(d+1.12)*smooth(.01,.22,battleZoom):d-.7+1.25*battleZoom;
 sun.target.position.set(Math.round(p.x/3)*3,Math.round(p.y/3)*3,Math.round(p.z/3)*3-6);
 positionSun();
}
function text(id,v){if($(id).textContent!==v)$(id).textContent=v}
function speak(){
 const linked=film.id==='send'?farewellLine(film):null;
 const line=linked??caption(film,up),i=line.indexOf('　');
 $('speech').hidden=!line;
 text('speaker',i>0?line.slice(0,i):'');
 text('line',line.slice(i+1));
}
// 한 프레임에 같은 칸을 두 번 고쳐 쓰면(기본 목표 → 표지 이름) 브라우저가 매번 글자를 새로 배치한다.
// 나루에서는 한 프레임의 11%가 그 일이었다. 모아 두었다가 마지막 글만 적는다.
const lines=new Map();
let freeTravel=0;
function hud(plan){
 compose((id,v)=>lines.set(id,v),plan);
 for(const [id,v] of lines)text(id,v);
 lines.clear();
}
function compose(text,plan){
 const goal=aimFor(plan),{x,z}=goal??p,gap=Math.hypot(x-p.x,z-p.z);
 const place=wild?whereabouts():ice?'쌍봉 빙하':up?'갈림 수문':p.swim||!p.gliding&&p.z<44&&ground(p.x,p.z)<-1.2?'비취 호수':p.gliding?'활공 중':p.z<=6&&p.x<20?'물돌마을':p.z>84?'별돛나루':
   p.x< -18&&p.z>=39&&p.z<63?(p.z<49?'안개나루':'서쪽 솔숲'):p.x>16?'돌다리 들길':p.z<=56&&p.z>=44?'바람고개':'금빛 언덕';
 text('place',combat.fencer.active||!ice&&!wild&&!up&&readyAtDeck(p)?'나루 대련장':place);
 const tasks=labels(mill,up);
 $('controls').lastElementChild.hidden=up;
 text('goal',combat.foe?'전투 중':goal?.name??'자유 탐험');
 const turn=footAim?Math.atan2(footAim.x-p.x,p.z-footAim.z):Math.atan2(x-p.x,p.z-z);
 $('needle').style.transform='rotate('+(turn-yaw)+'rad)';
 text('metres',goal?Math.round(footAim?guidance.remaining:gap)+'m':'');
 if(spar&&(!combat.foe||!combat.hp)){
   const won=ternLesson()?combat.fencer.result==='win'&&!waiting:combat.foes[0].dead;
   text('place',ternLesson()?'나루 대련장':lesson.stage?'해안 연속전 '+lesson.stage+' / 3':range?'바람고개':'금빛 언덕');
   text('goal',waiting?relayLesson()?'특급 편지 반송':ternLesson()?'우편 검객 돛새':lesson.stage?lesson.foe.name:lesson.coat?lesson.coat.name:lesson.foe.name+'와 연습':won?'연습 승리!':'다시 한 번');text('metres','');
   $('use').hidden=false;
   const next=lesson.stage&&won&&coastRounds[lesson.stage];
   const action=next?'다음 · '+next.foe.name:waiting?(lesson.coat?lesson.title:lesson.title+' 시작'):'다시 겨루기';
   text('use',innerWidth<264?(waiting?lesson.coat?.label??lesson.title.slice(0,2):'다시'):keyName('E　')+action);
   $('hint').classList.add('over');
   const guide=deviceLine(coaching(next||lesson,touching()&&!controls.pad.active));

   text('hint',(won||ternLesson())&&clock<until?notice:guide);
   $('leap').hidden=$('frost').hidden=$('call').hidden=true;return;
 }
 if(practice&&!combat.trial){
   text('place','쌍봉 빙하');text('goal',combat.crowned?'별빛 훈장 획득':'루미라 연습전');text('metres','');
   $('needle').style.transform='rotate('+(-yaw)+'rad)';
   $('use').hidden=false;text('use',keyName('E　')+(combat.crowned?'다시 도전':'루미라 깨우기'));
   $('hint').classList.add('over');
   const roomy=innerWidth>=555&&innerHeight>=484;
   text('hint',roomy&&!combat.crowned?'눈벽으로 바람 타기  ·  별총 → 마법 → 낙하 베기':'');
   $('leap').hidden=$('frost').hidden=true;return;
 }
 const person=neighbour();
 const use=!ice&&arrived&&!wild&&nearby(mill,up,p);
 $('use').hidden=!use&&!person&&combat.hp>0;
 if(use&&clock<until&&running(mill)&&use==='ice')$('use').hidden=true;
 if(!$('use').hidden)text('use',keyName('E　')+(!combat.hp?(combat.trial?'다시 깨우러 가기':'다시 일어서기'):person?
    (person.label?person.label:person.id==='return'?'귀환선 타기':person.id==='mane'?'갈기 쓰다듬기':person.id==='mailbox'||person.id==='reply'?'우체통 열기':names[person.id]+' · 대화'):tasks[use]));
 $('leap').hidden=up||!combat.hp;
 $('call').hidden=!pony.tamed||ice||up||!!combat.foe||!combat.hp||p.swim;text('call',keyName('H　')+(pony.riding?'내리기':'휘파람'));
 $('call').classList.toggle('mounted',pony.riding);
 const spot=!wild&&mill.met&&!up&&(!combat.foe||ice)&&combat.hp&&(ice?hill.aim(p)??blizzard.aim(facing()):places.aim(p)??thaw.aim(p));
 const soft=combat.foe?.kind==='water'&&combat.hp>0;
 $('frost').hidden=!spot&&!soft&&!(ice&&combat.foe&&combat.hp);$('frost').disabled=!spot&&!combat.wet;
 const lane=ice&&combat.hp&&combat.foe?.id===2&&combat.foe.mode==='wind'&&combat.foe.lane;
 combat.wall=lane?blizzard.guard(combat.foe,spot,LANE):null;
 combat.wallSite=combat.wall==='ready'||combat.trial&&spot&&!spot.melt?spot:null;
 $('frost').classList.toggle('brace',!!combat.wallSite);
 text('frost',keyName('Q　')+(spot?.melt?'녹이기':spot?.cool?'식히기':lane||combat.trial||windy()?'눈벽':'얼리기'));
 text('leap',p.gliding?'활공 중':p.kit?'점프↗':'점프');
 const ridge=!wild&&!combat.foe&&p.kit&&p.z>44&&p.z<56&&Math.abs(p.x)<6;
 // 방금 일어난 일과 지금 누를 수 있는 것은 다른 줄이다. 둘이 함께면 알림이 한 줄 위로 올라간다.
 const gustTip=windy()&&book.guiding&&!combat.foe&&!chat.open&&plan?.leg&&!plan.manual?
   blizzard.canRise(p)?'눈이 솟는 곳이에요. 점프를 길게 눌러요':
   plan.leg.key==='spire'?'기둥 옆 큰집 북쪽에서 눈이 솟아요':
   plan.leg.key==='roof'?'지붕 너머, 북쪽 벽의 눈을 살펴보세요':
   blizzard.level>.55&&!blizzard.lee(p.x,p.z,p.y)?'눈벽 뒤에서 바람이 잦아들 때를 기다려요':'':'';
 const aside=plan?.leg.key==='yeoul'&&['porter','baker','fisher'].includes(person?.id);
 const told=clock<until&&!!notice&&!$('use').hidden;
 $('hint').classList.toggle('over',told||aside);
 text('hint',told?notice:aside?'여울은 붉은 물레 아래에 있어요':!$('use').hidden?'':clock<until?notice:gustTip|| (p.swim&&!mill.met?'물가나 선착장 쪽으로 헤엄쳐 보세요':ridge&&p.grounded?'앞으로 달리며 점프를 길게 눌러 활공하세요':p.gliding&&!last.flying?'방향 조작으로 착지점을 골라요':wild?field.note(p):''));
 const gate=nearGate();
 // 열 수 있는 문이 가까워지면 사당을 미리 짓는다. 실패해도 들어갈 때 다시 짓는다.
 // 방 하나를 짓는 데 0.3~1.3초가 멎는다. 달려 지나칠 때 짓지 않고, 발을 멈췄을 때만 미리 짓는다.
 // Do not start building the shadow shrine while admiring the ridge, or
 // the balance shrine from the dock. Only warm a room at its approach.
 const ahead=!wild&&!flight&&!combat.foe&&p.grounded&&!p.swim&&Math.hypot(p.vx,p.vz)<1&&gates.find(g=>
    !!g.ice===ice&&doorOpen(g.id)&&Math.hypot(p.x-g.x,p.z-g.z)<(book.waypoint===g||book.guiding&&plan?.leg.key===g.id?12:5.4));
 // While running, transfer only the art for a gate in our path. Wait for
 // a stop before constructing the puzzle. Retreats can cancel the transfer.
 const predicted=!wild&&!flight&&!combat.foe&&!p.swim&&!ship.aboard&&
   pickApproach(gates,p,ice,doorOpen);
 if(predicted&&predicted!==stagedGate&&!shrineManager?.rooms.has(predicted.id)){
   stagedGate=predicted;stageDoor(predicted.id);
 }else if(stagedGate&&!flight&&(wild||ice!==stagedGate.ice||Math.hypot(p.x-stagedGate.x,p.z-stagedGate.z)>22)){
   stagedGate=null;cancelApproach();
 }
 if(!ahead)building=null;
 if(ahead&&ahead!==building){building=ahead;loadTemple().then(t=>t.prepare(ahead.id)).catch(()=>building=null)}
 if(!fieldView&&!wild&&!ice&&!flight&&(gate===dock||gate===featherTrail||
   pickApproach([dock,featherTrail],p,false,()=>true)))packed??=packField();
 if(gate){
   text('place',gate.place);
   if(!plan?.manual&&!book.guiding&&!last.flying||plan?.leg.key===gate.id){text('goal',gate.name);text('metres','')}
   if(clock<until&&notice.startsWith('탐사 지역')){
     text('hint',notice);$('use').hidden=true;return;
   }
   const passing=(plan?.manual||book.guiding)&&plan?.leg.target&&plan.leg.key!==gate.id;
   const update=clock<until&&gateNotice;
   text('hint',update?notice:passing?'잠시 들러도 '+plan.leg.name+' 안내는 유지돼요':'');$('use').hidden=false;
   $('hint').classList.toggle('over',!!(update||passing));
   const {phase}=destinationStatus(gate,book.cleared,purified);
   const compact=touching()&&innerWidth<500;
   const label=gate===walkIn?gate.name+' 다시 입장':
     preview===4&&!returning&&order.includes(gate.id)&&!staged.includes(gate.id)?gate.name+' · 푼 것으로 하기':
     phase==='orb'?(directBattle(gate.id)?'여신 정화하기':compact?'입장 · 정화 남음':gate.name+' · 정화 남음'):
     phase==='purified'?gate.name+(directBattle(gate.id)?' · 정화 연습':' 다시 보기'):
     phase==='locked'?'사당 다섯 곳 필요':gate.name+(gate===dock?'으로':gate===featherTrail?' 따라가기':' 입장');
   text('use',keyName('E　')+label);
 }
}
let aground=true;
const openFooting=(x,z)=>!blocked(x,z,p.y,walls(),.34)&&Math.abs(floorAt(x,z)-p.y)<.4;
// 느린 기기에서는 한 프레임을 여러 걸음으로 나눈다. 뼈대는 화면에 나올 마지막 걸음에서 한 번만 움직인다.
// 걸음마다 움직였더니 느릴수록 일이 늘어 더 느려졌다.
let still=0;
function simulate(dt,shown=true){
 dt=response?.tempo(dt)??dt;
 dt*=combat.tempo;
 if(held>0){const stop=Math.min(held,dt);held-=stop;dt-=stop*.94}
 const kit=p.kit;
 const input=controls.read(yaw,dt);
 if(freeTravel<5&&(input.x||input.z||p.gliding)){
   freeTravel+=dt;
   if(p.gliding&&freeTravel>.87)freeTravel=5;
   if(freeTravel>=5)document.body.classList.add('wayfinding');
   if(freeTravel>.7)cardUntil=Math.min(cardUntil,clock+.25);
 }
 if(combat.hp===0){
   combat.hurt=Math.max(0,combat.hurt-dt);
   still+=dt;if(shown){animateLimbs(avatar,still,false,false,{});still=0}return;
 }
 if(atTheLine&&!waiting&&(input.x||input.z||input.jump||combat.dash||combat.swing||combat.shot||combat.cast||combat.arm.holding))atTheLine=false;
 // Let the last stroke recover and a gliding player land before a rematch.
 // Returning early here would freeze the moth's recoil and the final pose.
 const finished=practice&&!combat.trial&&combat.crowned;
 if(finished){input.x=input.z=0;input.jump=input.run=input.glide=false}
 if(waiting||atTheLine||practice&&!combat.trial&&!finished){
   avatar.position.set(p.x,p.y,p.z);avatar.rotation.y=p.face;
   still+=dt;if(shown){animateLimbs(avatar,still,false,false,{});still=0}return;
 }
 const before=combat.dash,cutting=before<=0&&combat.swing>0&&p.grounded&&!p.swim?SWING[combat.combo]:null;
 if(combat.arm.holding||combat.arm.sighting){
   const speed=combat.arm.holding==='spell'?.42:.68;input.x*=speed;input.z*=speed;input.run=false;
 }
 if(cutting){
   // 베는 동안에는 발이 땅에 붙는다. 칼을 거둘 때가 되어야 걸음이 풀린다.
   const s=1-combat.swing/cutting.long,free=s<.74?.06:.5;input.x*=free;input.z*=free;input.jump=false;
   bladeStep(combat,p,dt,openFooting);
 }
 if(input.x||input.z||input.jump||before>0||!ice)sat=false;
 // 뛰거나 물·얼음·굴에 들어서면 등에서 내린다. 얼리기와 활공으로 푸는 길은 두 발로 간다.
 if(pony.riding&&(input.jump||p.swim||!p.grounded&&p.vy<-4||up||ice||!wild&&(ground(p.x,p.z)<-.48||places.inside(p)||places.floor(p)!==undefined)))unmount(input.jump);
 const whisper=pony.step(p,region(),dt,roomy);
 if(whisper==='notice')say('풀숲에 하얀 갈기가 보인다. 귀를 쫑긋 세우고 이쪽을 본다.',5);
 if(whisper==='fled')say('발소리에 놀라 저만치 달아났다.',3.4);
 combat.cold=mill.met||lesson?.kind==='water';
 if(!up)combat.update(pony.riding?{...p,y:p.y+9}:p,wild?'field':ice,dt,floorAt,(x,z,y)=>blocked(x,z,y,walls(),.58),stopsShot,stopsPilot);
 const dashing=before>0;
 if(before>0){
   input.x=input.z=0;input.jump=false;
   const speed=(response?response.dashDistance(combat.dash)-response.dashDistance(before):14.7*(before-combat.dash))/Math.max(dt,1e-7);
   p.vx=speed*combat.dx;p.vz=speed*combat.dz;
 }
 if(up){
   input.jump=false;
   advance(p,input,[],dt,walkY);
   p.x=clamp(p.x,p.z>-7.9?2.85:2.7,p.z>-7.9?4.45:4.86);
   p.z=clamp(p.z,-16.45,-5.74);
 }else if(ice){
   p.lift=0;
   // The blade and the pilot share one timed descent. Do not integrate
   // walking, gust or gravity on top of the swept path a second time.
   if(!combat.dive||combat.dive.landed){
     blizzard.blow(p,dt);
     if(aloft(combat,p))input.glide=true;
     advance(p,input,iceBlocks,dt,1.5,true,dashing);
   }
   const era=chat.open||practice?null:hill.read(p,night);
   if(era){fx.start('freeze');save();say(layerNotes[era]+(hill.paperReady?' 돌 왼쪽에 종이가 보인다.':''),hill.paperReady?7:5.5)}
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
   if(!last.flying&&!combat.foe&&!dashing){
     bells.lift(p,input.glide);
     fogPort.lift(p,input.glide);
   }
   if(p.lift>0)input.glide=true;
   advance(p,input,blocks,dt,places.floor(p),false,dashing,p.x< -9&&p.z>80?deckArea:null);
   if(combat.fencer.active)holdDistance(combat.fencer,p,dashing);
 }
 p.fine=places.whole;
 if(!up&&!film&&!practice&&!chat.open&&!last.flying){const news=sown.step(p,region(),dt,thaw.floes);if(news)sprouted(news)}
 if(dashing&&!combat.dash)p.vx=p.vz=0;
 // Turn into the updraft as the sail opens, keeping directional input free.
 const rising=combat.trial&&p.gliding&&p.lift>.2&&!input.x&&!input.z;
 const tracking=p.grounded&&(combat.fencer.active||controls.orienting||combat.arm.holding||combat.arm.aim);
 if(combat.foe&&(tracking||rising)&&!combat.swing&&!combat.cast){
   const dx=combat.foe.x-p.x,dz=combat.foe.z-p.z;
   if(dx*dx+dz*dz>.36){
     const turn=Math.atan2(dx,dz)-p.face;
     p.face+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-(rising?9:24)*dt));
   }
 }
 if(combat.trial){
   fence(p);
 }
 if(last.flying&&last.step&&p.grounded&&!aground)say(lastLines.fell,4);
 aground=p.grounded;
 if(!kit&&p.kit){save();say('활공막을 챙겼어요! 점프를 길게 누르세요',2.5)}
 if(!wild&&!ice&&!arrived&&p.grounded&&Math.abs(p.x)<19.99&&p.z<=5&&!p.swim){
   arrived=true;save();say('물돌마을 도착 · 나침반을 눌러 길을 확인하세요');
 }
 avatar.position.set(p.x,p.y,p.z);avatar.rotation.set(0,p.face,0,'YXZ');
 still+=dt;if(!shown)return;
 const speed=Math.hypot(p.vx,p.vz);
 animateLimbs(avatar,still,!pony.riding&&!p.swim&&!combat.dash&&speed>.45,input.run,
   {airborne:!p.grounded,gliding:p.gliding,vy:p.vy,landing:p.land,
    speed:pony.riding?0:speed/avatar.scale.x});
 still=0;
 if(gear){
   if(sat)gear.sit();
   else if(p.gliding&&!pony.riding&&!combat.foe)gear.soar(clock,p,reducedMotion.matches);
   return;
 }
 const tail=avatar.userData.scarfTail;
 tail[0].rotation.z=.96+.12*Math.sin(clock*4);
 tail[0].rotation.x+=.42;
 tail[1].rotation.x+=.13*Math.sin(clock*5);
 avatar.position.y+=avatar.userData.bob||0;
}
function tick(ms,boot=false){
 if(audioStory.waiting){previous=0;requestAnimationFrame(tick);return}
 if(!combat.trial)moonView.release(camera);
 controls.pad.poll();
 if($('portrait').open)portraitView?.frame(ms,controls.pad);
 if(note.open||post.viewing||document.hidden){audioStory.pause();previous=0;if(!boot)requestAnimationFrame(tick);return}
 if(previous)keepPace((ms-previous)/1000);
 // 느린 기기에서는 그림자를 한 프레임 걸러 다시 그린다.
 renderer.shadowMap.autoUpdate=!(pace.light||artBudget.pressure>=3)||(beat=!beat);
 const dt=previous?Math.min((ms-previous)/1000,.075):1/60;
 inspectArt?.(clock,previous?(ms-previous)/1000:dt);
 previous=ms;clock+=dt;
 if(!reducedMotion.matches)artTime.value+=dt;
 const scoring=audioStory.sync(signalTime(temple,film),music.on);
 const quietCard=film?.id==='send'&&film.t>=CARD;
 music.update(scoring||quietCard?null:moodOf({temple,film:film&&film.id!=='send'&&film.id!=='bind',soaring:last.flying||film,trial:combat.trial,foe:combat.foe,aboard:ship.aboard,riding:pony.riding,wild,ice,z:p.z}),dt);
 if(flight)flight.mist+=((flight.landed?0:1)-flight.mist)*(1-Math.exp(-dt*(flight.landed?3.2:9)));
 if(flight?.landed&&flight.mist<.35){
   if($('mist').classList.contains('passage')){
     const veil=$('mist');veil.classList.remove('passage');veil.replaceChildren();veil.removeAttribute('role');
   }
   flight=null;
 }
 // Once the curtain is opaque, let the GPU finish the interior. Rendering
 // the hidden coast also steered the shared camera back out of the room.
 if(flight?.room&&!flight.landed&&flight.mist>.97&&!temple){
   $('mist').style.opacity=1;
   if(!boot)requestAnimationFrame(tick);return;
 }
 if(temple){
   $('mist').style.opacity=flight?.mist??temple.mist??0;
   if(!flight||flight.landed)stepTemple(dt);
 }
 if(temple){
   battle.glow.clear();landscapeArt?.update(clock);outfit.sway(clock,dt);
   lightPilot(temple.ship?'sail':temple.inside);
   const traveller=temple.actor;
   passenger.face=Math.atan2(traveller.heading.x,traveller.heading.z);
   passenger.vx=chat.open||temple.film||temple.battle?0:traveller.travelSpeed||0;
   avatar.userData.breeze?.(passenger,relaxed,dt,clock,reducedMotion.matches);
   templeHud();sky.material.uniforms.twilight.value=temple.dusk();
   climate(temple.scene,temple.ship?'ship':temple.inside,traveller.position,temple.dusk(),
     reducedMotion.matches,!!(temple.battle||temple.film||temple.flying||flight),renderer.domElement.height);
   if(!temple.battle&&temple.room?.occlusion)temple.room.occlusion.draw(camera);
   else renderer.render(temple.scene,camera);
   if(!boot)requestAnimationFrame(tick);return;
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
     faraway.other(film.t-MORNING,dt,film.page);speak();renderer.render(faraway.scene,camera);if(!boot)requestAnimationFrame(tick);return;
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
   positionSun();
   speak();
 }else if(ship.aboard){
   ship.advance(controls.read(0,dt),dt);
   animateLimbs(avatar,dt,false,false,{});
   waterHud();
 }else if(flight){
   animateLimbs(avatar,dt,false,false,{});follow(dt);
 }else if(post.active){
   post.frame(dt);sky.position.copy(camera.position);
 }else if(chat.open){
   if(!pony.riding&&!sat&&p.grounded)animateLimbs(avatar,dt,false,false,{});
 }else{
   const n=Math.max(1,Math.ceil(dt*90));
   for(let i=0;i<n;i++)simulate(dt/n,i===n-1);
   const plan=practice||spar||combat.foe?null:directions();
   const pinned=activeTrail(plan);
   footAim=guidance.update(p,pinned,ice,clock,reducedMotion.matches);
   nearbyMark=plan?.leg;
   // The first worker response arrives after closing the map. Face the
   // trail once, then let the player look freely unless F is held.
   if(combat.foe&&(combat.fencer.active||controls.orienting||combat.arm.holding||combat.arm.sighting||range||combat.trial&&combat.swing)){
     const dx=combat.foe.x-p.x,dz=combat.foe.z-p.z;
     if(dx*dx+dz*dz>.64){
       const turn=Math.atan2(dx,-dz)-yaw;
       yaw+=clamp(Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-9*dt)),-5*dt,5*dt);
       swing=null;
     }
   }else if(footAim&&(turnToPath===pinned||controls.orienting)&&guidance.remaining>1.25){
     const turn=Math.atan2(footAim.x-p.x,p.z-footAim.z)-yaw;
     yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(turnToPath?1:1-Math.exp(-19*dt));
     swing=null;
   }
   if(!guidance.pending||turnToPath!==pinned)turnToPath=null;
   // The first frame follows a scene cut. Observe the new HUD before fitting
   // the camera here, instead of waiting one frame for ResizeObserver.
   if(combat.trial&&combat.hp&&$('fight').hidden){battleHud();moonView.measure()}
   follow(dt);hud(plan);
   if(cast>0&&gear){cast=Math.max(0,cast-dt);gear.reach(Math.sin(Math.PI*cast*2))}
 }
 chapterCard();
 const route=ship.aboard?passageState(ship.s):null;
 const snowy=film?.id==='hours'||(route?.ice??ice);
 // The guardian is an ice encounter. Leave it out of the first harbour,
 // then dress it while the pilot takes the boat across.
 if(!boot&&!coastReady&&!snowy)coastReady=wildlifeArt().then(kit=>battle.dressCoast(kit));
 const approachingIce=snowy||ship.aboard||(!wild&&mill.sent&&Math.hypot(p.x-4.65,p.z-4.1)<17);
 if(!practice&&mill.met&&(approachingIce||!wild&&p.z<42))mailArt.prepare();
 if(!lodgeReady&&approachingIce)lodgeReady=lodgeArt().then(glacier.furnish);
 if(!thawReady&&approachingIce)thawReady=thawArt().then(dressThaw);
 if(!mothReady&&approachingIce){mothReady=lumiraArt();mothReady.then(battle.dressQueen)}
 if(!keeperReady&&approachingIce){
   fx.crossing();
   keeperReady=rimeArt().then(kit=>{battle.dressKeeper(kit);drawDrift.carve(kit)});
 }
 town.visible=!snowy&&!wild;if(fieldView)fieldView.root.visible=wild;snow.visible=snowy;
 const outdoors=town.visible&&landed&&!ship.aboard&&!flight&&!film&&!route&&!practice&&!spar;
 if(!readingWind&&outdoors&&!boot&&p.z>15){
   readingWind=true;
   import('./mailKite.js').then(m=>kiteView=m.mailKite(town,mail,fogPort.state))
     .catch(error=>console.warn('제비연을 불러오지 못했어요',error.message));
   import('./skyCurrent.js').then(m=>m.skyCurrent(town,bells,camera))
     .then(draw=>currentView=draw)
     .catch(error=>console.warn('바람종을 불러오지 못했어요',error.message));
 }
 currentView?.(clock,p,pace.light,reducedMotion.matches,outdoors&&!combat.foe);
 kiteView?.(clock,p,reducedMotion.matches,outdoors);
 if(!loadingHarbor&&outdoors&&!boot&&(fogPort.state.lit||p.x< -5&&p.z>28&&p.z<78)){
   loadingHarbor=true;
   import('./fogHarborView.js').then(m=>harborView=m.fogHarborView(town,fogPort.state))
     .catch(error=>{console.warn('안개나루를 불러오지 못했어요',error.message)});
 }
 harborView?.(clock,p,reducedMotion.matches,pace.light,outdoors);
 $('mist').style.opacity=route?.mist??flight?.mist??(film?.id==='send'&&film.t<MORNING?smooth(MORNING-.8,MORNING,film.t):0);
 scene.fog.color.setHex(snowy?0xc7dafe:0xa5daee);
 scene.fog.density=snowy?.0058:.0063;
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
 sun.color.setHex(snowy?0xffefd2:0xffeed0).lerp(evening,dim*.66);
 ambient.groundColor.setHex(snowy?0xb0c6fa:0xdebba9);
 ambient.color.setHex(snowy?0xd8f2ff:0xd5eaff);
 sun.intensity=(snowy?2.08:2.38)-.88*dim-.47*aurora-(snowy?0:.75*hush);
 ambient.intensity=(snowy?1.45:1.34)-.49*dim-.26*aurora-(snowy?0:.3*hush);
 if(artLevel.value>=4){
   const daylight=1.-dim;
   scene.fog.density+=daylight*(wild?.0025:snowy?.00165:.00185);
   ambient.color.b*=1.+daylight*.12;
   ambient.groundColor.r*=1.+daylight*.06;
   sun.color.b*=1.-daylight*.065;
   sun.intensity+=daylight*.085;
 }
 climate(scene,snowy?'ice':wild?'field':'coast',p,dim,reducedMotion.matches,
   !!(film||flight||route||combat.trial||combat.foe||post.active),renderer.domElement.height);
 if(snowy){
   glacier.update(clock,dt,blizzard.level,dim);
   snowTracks(p,clock,blizzard.level,dim,!film&&!route&&!flight&&!combat.trial&&!practice&&!pony.riding&&!ship.aboard);
   const forPost=windy()&&cue?.id!=='burst';
   glacier.box.draw(clock,film,forPost,reducedMotion.matches);
   drawDrift(clock,dt,p,forPost,film,camera.position,reducedMotion.matches);
   drawHill?.update(clock,dt,film,ice&&!film&&!chat.open&&hill.aim(p)?.melt,hush,night,camera,speaker,reducedMotion.matches);
   if(!practice)timeArch(clock,film,reducedMotion.matches,combat.trial||!!combat.queen.calm||film?.id==='wake'||film?.id==='moth');
   bloom(combat.crowned&&!practice&&!cue&&(film?.id!=='wake'||film.t>6.2),dt,film?.id!=='wake',camera.position,clock,reducedMotion.matches);
 }
 const mouth=portraitTalk.mouth(clock);
 if(!snowy)people.update(clock,p,speaker?.id==='captain'?{id:'sail',t:.8,dialogue:true,mouth}:speaker?.id==='yeoul'?{id:'meet',t:.8,dialogue:true,mouth}:film,dt);
 locals.update(clock,p,speaker?.id,dt,camera,mouth);
 drawLast.update(clock,dt,film,snowy,p,hush,speaker?.id==='blank');
 if(speaker)talkCamera();
 mailArt.frame(camera,film,speaker,lettersState.replied,reducedMotion.matches,clock);
 groundShade(p,avatar.visible&&!ship.aboard&&!ice&&!up&&!route&&!pony.riding,reducedMotion.matches?0:clock);
 shade(p,ship.aboard||wild||pony.riding,ice);animatePilot?.(clock);
 const powered=race.update(clock,dt,film?.id==='ride'?p.y:up?walkY:1.5);
 fx.water(clock,p,mill.open&&!snowy,powered);fx.wind(clock,snowy?blizzard.level:0);
 locals.reply.visible=lettersState.replied;
 village.update(clock,powered||film?.id==='meet'&&film.t<2.1,camera);
 const sailing=route?route.hoist:film?.id==='sail'?film.t:mill.sent?12:-1;
 launch.update(clock,sailing,village.wheel.rotation.z);
 if(town.visible&&!practice)race.detail(camera,village.wheel.rotation.z,sailing,dim,reducedMotion.matches);
 quay.update(sailing,camera);
 if(snowy||route)ship.draw(clock,avatar,camera,p);
 if(route){
   sky.position.copy(camera.position);sun.target.position.copy(avatar.position);
   positionSun();
 }
 combat.stopped=held;
 sprouts.draw(p,region(),clock,film||flight?0:dt,yaw,reducedMotion.matches,camera);
 ponyView.update(pony,film||flight?0:dt,clock,floorAt,pony.here&&pony.land===region()&&!route&&!snowy&&(pony.riding||wild||!hills||!buried(camera.position,pony,1.6,pony.y+3,hills)),reducedMotion.matches);
 outfit.tint();outfit.sway(clock,held>0?dt*.06:dt);
 if(!snowy&&!wild)drawRack(closet,clock);
 // 새 옷이 걸리면 한 번만 알린다.
 if(!spar&&closet.owned.length>hung&&!film&&!flight&&!chat.open&&!cue&&!combat.foe&&!practice&&clock>until&&!route){hung=closet.owned.length;save();say('별돛나루 옷걸이에 새 옷이 걸렸다.',5)}
 const master=pier.update(p,clock,dt,!snowy&&!wild&&!practice);
 battle.update(p,snowy||wild&&'field',clock,dt,avatar,floorAt,!ship.aboard&&!film&&!chat.open,yaw-shoulderAngle,master);
 if(!film&&!route&&!flight&&!ship.aboard&&!post.active){
   if(pony.riding&&chat.open)animateLimbs(avatar,dt,false,false,{});
   if(gear)gear.ride(ponyView,p,dt,reducedMotion.matches);
   else if(pony.riding)ponyView.seatBackup(avatar);
   else avatar.userData.legL.rotation.z=avatar.userData.legR.rotation.z=0;
 }
 counterWake.frame(combat,p,camera,reducedMotion.matches);
 lightPilot(snowy?'ice':wild&&artLevel.value>=4?'field':'coast');
 avatar.userData.breeze?.(p,combat,dt,clock,reducedMotion.matches);
 battleHud();
 fx.charge(combat.arm.age);
 landscapeArt?.update(clock);
 adjustResidents(camera);
 const drifting=!film&&!flight&&!route&&!post.active;
 drawFootsteps(p,clock,region(),dim,drifting&&!ship.aboard&&!chat.open&&!pony.riding&&!reducedMotion.matches&&!up);
 if(!drifting||chat.open){footAim=null;guidance.update(p,null,ice,clock,true)}
 if(!wild&&!snowy)drawPosts(clock,p,post.cards,post.active,reducedMotion.matches,drifting,camera.aspect);
 drawWake?.(p,camera,clock,dt,reducedMotion.matches,drifting);
 const hidePilot=post.active&&avatar.visible;
 if(hidePilot)avatar.visible=false;
 // While looking at a still landscape, refresh moving leaf shadows at
 // 30 Hz. Never reuse depth after a move, a lens turn or an area change.
 const stopped=drifting&&!combat.foe&&!p.gliding&&p.grounded&&Math.hypot(p.vx,p.vz)<.04&&
   depthFocus.equals(sun.target.position)&&depthEye.distanceToSquared(camera.position)<.0004&&
   Math.abs(depthTurn.dot(camera.quaternion))>.999999;
 if(stopped&&clock-lastDepth<.032)renderer.shadowMap.autoUpdate=false;
 if(renderer.shadowMap.autoUpdate){
   lastDepth=clock;depthFocus.copy(sun.target.position);depthEye.copy(camera.position);depthTurn.copy(camera.quaternion);
   shadeNearby(p,clock,film||flight||route||post.active?null:region(),pace.light||artBudget.pressure>=3);
 }
 const fullShadow=renderer.shadowMap.autoUpdate&&!sun.shadow.map?.scissorTest;
 waves(clock,!snowy&&(wild||p.z>69)&&!film&&!route,p,pace.light,!wild&&!snowy&&!route,snowy?snowBeds:null,fullShadow);
 if(wild)fieldView?.update(clock,dt,p,pace.light,camera,grassHit,speaker?.id==='nest');
 else if(!snowy){sky.userData.windField(clock,p,pace.light,grassHit,camera);land(clock);harbour.update(clock,course[film?.id]?.(film.t));drawFloes(clock,dt,camera);minnows.update(clock,camera,speaker,combat.crowned,reducedMotion.matches);drawStir(clock,dt,p,yaw,film,reducedMotion.matches);
   if(!practice&&!spar)postSwallows(clock,p,film,reducedMotion.matches);
 }
 if(!practice&&!spar&&!wild)flowersAtDoors(clock,dt,p,film,snowy,reducedMotion.matches,combat.trial||!!combat.foe);
 paths?.update(clock,snowy,purified);
 if(craft&&(craft.root.visible=beside()))craft.update(clock,berth,afloat());
 specks.look(camera,pace.light?.012:.003);
 if(wild){fieldTiles?.(camera);fieldBeds?.(camera,fieldHills)}
 else if(snowy)snowBeds(camera);
 else{coastTiles(camera);coastBeds(camera,hills)}
 // 숨긴 땅의 물건까지 프레임마다 자리를 다시 셈하지 않는다.
 for(const land of [town,snow])land.matrixWorldAutoUpdate=land.visible;
 renderer.render(scene,camera);
 drawLandmark(drifting&&!chat.open&&!ship.aboard?nearbyMark:null);
 if(releaseDepth.length)for(const release of releaseDepth.splice(0))release();
 if(hidePilot)avatar.visible=true;
 if(post.active)post.afterFrame();
 if(!boot)requestAnimationFrame(tick);
}
if(spar){
 document.body.classList.add('rehearsal','sparring');
 chooseLesson(lesson,turnLesson);
 $('practice').href=classic?'./':'?pilot';text('practice','연습 끝내고 탐험으로');
}
if(practice){
 document.body.classList.add('rehearsal');
 arena();$('practice').href='./';text('practice','연습 끝내고 탐험으로');
}
if(!classic&&!spar)$('practice').href=practice?'?pilot':'?pilot&boss';
// 활공막을 얻기 전에 별들판이나 사당부터 다녀온 아이에게 첫 장면을 다시 틀지 않는다.
// 갑판에서 창을 닫았으면 갑판에서 잇는다.
const adrift=!fresh&&!practice&&!preview&&!book.inside&&data.aboard===true;
const interrupted=recoverScene(data.interrupted,{mill,landed,ice,up,last,hill,visiting,inside:book.inside,
 away:data.field?.here,aboard:adrift,won:combat.won,crowned:combat.crowned,stamped:lettersState.stamped,cleared:book.cleared,purified});
const concluding=endingPreview||interrupted?.id==='send';
const boarding=firstSail?opening:fresh||adrift?voyageOut():null;
const early=!fresh&&!practice&&!book.inside&&!adrift&&!data.kit&&!arrived&&!data.field?.here&&!book.cleared.length&&data.landed!==true;
// 첫 장면에 나오는 범선은 화면을 열기 전에 마련한다.
// 배 가까이에서 시작하면 화면이 열리기 전에 띄워 둔다.
const mooring=craftReady&&(vessel||fresh||early||interrupted?.id==='dawn'||!ice&&beside()&&Math.hypot(p.x-BERTHS[berth].x,p.z-BERTHS[berth].z)<45)
 ?craftReady.then(ship=>{if(ship)take(ship)}):null;
// 1.0의 들판이나 연구실에서 멈춘 기록은 새 별들판에서 잇는다.
const wander=['field','ridge','lab'].includes(book.door)&&book.inside;
// 구슬을 얻은 뒤 지킴이의 말을 듣다 닫은 기록도 해안에서 잇는다.
if(wander||book.inside&&book.cleared.includes(book.door))book.returnHome();
if(!book.inside&&!early&&!interrupted&&!adrift&&!data.field?.here)rouse();
// 칼빛·타격·필살기는 처음 보일 때 셰이더를 만드느라 화면이 1초 가까이 멎었다.
// 로딩 화면 뒤에서 한 번 다 그려 둔다. 풍경은 어차피 첫 화면에서 그리므로 뺀다.
function rehearse(){
 const kept=[];
 for(const root of scene.children){
   if([snow,sky].includes(root))continue;
   // 풍경은 이미 셰이더가 준비됐다. 시야 밖 지형은 보일 때 전송한다.
   if([town,port].includes(root))continue;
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
preparing(5,fresh?'우주 범선에 불을 밝히는 중':summit?'바람고개에 빛을 비추는 중':ice?'빙하에 빛을 비추는 중':'별돛나루에 빛을 비추는 중');
// Restore a saved route in parallel with shader compilation, before the first
// playable frame. A fresh deck, a cut or a room has its own controls.
if(!boarding&&!practice&&!spar&&!wander&&!book.inside&&!interrupted&&!data.field?.here){
 const trail=activeTrail(directions());
 if(trail){
   guidance.update(p,trail,ice,0,true);
   if(side.active)turnToPath=trail;
 }
}
// Decode the first voyage in parallel with shader compilation. Muted
// sessions leave the audio device closed until the player turns sound on.
fx.open();
const shoreReady=Promise.all([mooring,avatar.userData.fitForLaunch?.()]);
// The two scenes share the pilot but never a camera frame. Only present
// the scene that actually owns the first input, including a restored deck.
const [deckhouse]=await Promise.all([boarding,shoreReady]);
if(!deckhouse)await renderer.compileAsync(scene,camera);
// Resolve the linked interfaces before any draw can block a GPU query.
for(const program of renderer.info.programs)if(program.isReady())program.getUniforms();
if(last.powering&&(!deckhouse||!adrift))last.disembark();
if(early||fresh&&!deckhouse){landed=true;arrive();save()}
else if(interrupted&&!concluding)continueScene(interrupted);
performance.mark('mumu-compiled');
if(!deckhouse){
 tick(0,true);performance.mark('mumu-rendered');rehearse();
}
hills=specks.add(town,ground);specks.add(snow);
performance.mark('mumu-rehearsed');
const soundReady=concluding?audioStory.load():deckhouse?openingScore:null;
if(concluding)callOthers();
if(opening){
 opening.boardPilot(avatar);
 lightPilot('sail');avatar.userData.breeze?.(passenger,relaxed,0,clock,reducedMotion.matches);
 releaseDepth.push(prepareDepth(renderer,camera,scene,avatar));
 performance.mark('mumu-deck');
}else if(deckhouse){
 const restored=adrift&&(last.powering||canService())?generator??{set:numbers}:data.deck;
 deckhouse.enter(adrift?cabinFor():null,restored);numbers=deckhouse.state.set;temple=deckhouse;document.body.classList.add('inside','starship');text('start',last.powering?'바람고개로':adrift?'별로 내려가기':'건너뛰고 별로 내려가기');templeHud();
 lightPilot('sail');avatar.userData.breeze?.(passenger,relaxed,0,clock,reducedMotion.matches);
 await deckhouse.primeEntry();
 performance.mark('mumu-deck');
 // Present the real HUD and the still ship before starting the timed
 // crossing. A GL fence alone doesn't include the browser's first paint.
 const veil=$('mist');
 if(!landing.dataset.failed){
   veil.style.background='#10172d';veil.style.opacity='.91';
   landing.hidden=true;
 }
 const deadline=performance.now()+1100;
 let stable=0,lastFrame=performance.now();
 while(stable<4&&!document.hidden&&performance.now()<deadline){
   await new Promise(requestAnimationFrame);
   const now=performance.now();
   stable=now-lastFrame<42?stable+1:0;lastFrame=now;
   renderer.render(deckhouse.scene,camera);
 }
 if(!landing.dataset.failed){
   if(!reducedMotion.matches)veil.animate(
     [{opacity:.91,background:'#10172d'},{opacity:0,background:'#10172d'}],{duration:280,easing:'ease-out'});
   veil.style.background='';veil.style.opacity='0';
 }
}
if(concluding||!opening&&deckhouse?.distress){
 // Slow audio must not prevent the player from starting the game.
 await Promise.all([Promise.race([soundReady,new Promise(resolve=>setTimeout(resolve,1800))]),concluding?others:null]);
 if(concluding){await fareArt;renderer.render(scene,camera)}
 audioStory.invite(concluding,()=>{
   controls.clear();pressed={};previous=0;
   if(concluding)launchParcel({x:0,y:58,z:89});
 },interrupted?.id==='send');
}
cancelAnimationFrame(openingFrame);
commands=worldCommands;
previous=0;requestAnimationFrame(tick);
$('fight').inert=false;
if(!opening&&!landing.dataset.failed){landing.hidden=true;performance.mark('mumu-playable')}
// The pilot has changed parent. Include the same skinned meshes under
// outdoor lights. Three r160 links programs before it discovers uniforms.
// Query those locations a frame at a time instead of during the landing.
if(deckhouse){
 const waiting=[],maps=new Set();
 const pending=[],gl=renderer.getContext();
 let submitted=false,pass,fence;
 function warmShore(){
   if(temple!==deckhouse||gl.isContextLost()){skipRequested=false;if(fence)gl.deleteSync(fence);pass?.return();return}
   if(fence){
     if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){requestAnimationFrame(warmShore);return}
     gl.deleteSync(fence);fence=null;
   }
   if(!submitted){
     submitted=true;
     if(opening)renderer.compile(opening.scene,camera);
     releaseDepth.push(prepareDepth(renderer,camera,scene,scene));
     avatar.traverseVisible(o=>{if(o.material)pending.push(o)});
     scene.traverse(o=>{if(o.material)pending.push(o)});
   }else if(pending.length){
     const group=new T.Group(),batch=pending.splice(0,100);
     group.traverse=visit=>batch.forEach(visit);
     for(const m of renderer.compile(group,camera,scene)){
       for(const tex of [m.map,m.normalMap,m.roughnessMap,m.alphaMap,m.emissiveMap])
         if(tex?.isTexture&&tex.image?.width&&tex.image?.height&&!tex.isRenderTargetTexture)maps.add(tex);
     }
     if(!pending.length)waiting.push(...renderer.info.programs);
   }else if(waiting.length){
     // Keep the coast ready even if the opening is skipped on a slow phone.
     const start=performance.now();
     do{
       const program=waiting.at(-1);
       if(program.program&&!program.isReady())break;
       waiting.pop();
       if(program.program){program.getUniforms();program.getAttributes()}
     }while(waiting.length&&performance.now()-start<2);
   }else if(maps.size){
     const map=maps.values().next().value;maps.delete(map);renderer.initTexture(map);
   }else if(opening&&!(pass??=rehearseLanding()).next().done){
     // One small draw group per frame. Do not block on a GPU fence.
   }else{
     shorePrepared=true;
     if(skipRequested){pressed.action=true;skipRequested=false}
     performance.mark('mumu-shore-warm');return;
   }
   if(!pending.length&&!waiting.length)fence=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   requestAnimationFrame(warmShore);
 }
 requestAnimationFrame(()=>requestAnimationFrame(warmShore));
 // Drivers may defer vertex uploads and native pipeline creation until
 // the first draw. Pre-draw small batches with the real landing lights.
 function* rehearseLanding(){
   const target=new T.WebGLRenderTarget(32,18);
   target.isXRRenderTarget=true;target.texture.colorSpace=renderer.outputColorSpace;
   const lens=camera.clone(),lights=[],parts=[];
   frameShot(lens,{id:'dawn',t:0},p);lens.layers.set(30);
   scene.traverseVisible(o=>{
     if(o.isLight)lights.push(o);
     else if(o.isMesh||o.isPoints||o.isLine||o.isSprite)parts.push(o);
   });
   const pilot=[];avatar.traverseVisible(o=>{if(o.isMesh)pilot.push(o)});
   try{
     for(const [list,n] of [[pilot,1],[parts,48]]){
       for(let i=0;i<list.length;i+=n){
         const batch=[...lights,...list.slice(i,i+n)],old=renderer.getRenderTarget();
         const saved=batch.map(o=>[o,o.layers.mask,o.frustumCulled]);
         const home=avatar.parent;
         try{
           if(list===pilot)scene.add(avatar);
           for(const o of batch){o.layers.enable(30);if(list===pilot)o.frustumCulled=false}
           renderer.setRenderTarget(target);renderer.render(scene,lens);
         }finally{
           renderer.setRenderTarget(old);
           for(const [o,mask,cull] of saved){o.layers.mask=mask;o.frustumCulled=cull}
           if(list===pilot)home.add(avatar);
         }
         yield;
       }
     }
   }finally{target.dispose()}
 }
}
// A direct look at the current outfit, only in a save-isolated lesson.
// Closing both dialogs leaves the player at the same empty practice line.
if(spar&&gear&&params.get('portrait')==='1'){
 toggle('title');
 if(note.open){
   $('seePilot').scrollIntoView({block:'nearest',behavior:'instant'});
   $('seePilot').click();
 }
}
if(!mooring&&!practice)moorLater().catch(error=>console.error('우주 범선',error));
if(walkIn){
 Object.assign(p,atGate(walkIn));
 visit(walkIn.id);
}else if(rehearsal){
 Object.assign(p,atGate(rehearsal));
 visit(rehearsal.id).then(()=>{if(temple?.inside===rehearsal.id&&!temple.battle)temple.challenge()});
}else if(book.inside){
 // 사당에서 창을 닫았다 열면, 나왔을 때 들어갔던 문 앞에 서 있어야 한다.
 const g=gates.find(g=>g.id===book.door);
 if(g&&paths?.near(p,ice)!==g)Object.assign(p,atGate(g));
 visit(book.door);
}
else if((wander||data.field?.here)&&!ice&&!temple)crossOver(true,'field');

if(params.has('audit')){
 window.preview={artLevel,artBudget,get itinerary(){return directions()},get walk(){return {aim:footAim,metres:guidance.remaining,count:guidance.length,pending:guidance.pending}},get streaming(){return {approach:stagedGate?.id,rooms:shrineManager?[...shrineManager.rooms.keys()]:[],ice:!!keeperReady,field:!!fieldView}},get portrait(){return portraitView?.inspection},glow:battle.glow,launchParcel,get faraway(){return faraway},pace,specks,sown,music,fx,field,pony,closet,dress,look(v){yaw=v;pitch=.2},get wild(){return wild},get flight(){return !!flight},get temple(){return temple},visit,last,p,ship,combat,thaw,places,blizzard,hill,lettersState,book,paths,get ice(){return ice},camera,scene,blocks,iceBlocks,renderer,get yaw(){return yaw},get arrived(){return arrived},get complete(){return mill.sent},mill,get up(){return up},get film(){return film},wheel:village.wheel};
}
