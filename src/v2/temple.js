import * as T from 'three';
import {SHRINES,ENTRY_Z,EXIT_Z} from '../shrine/layouts.js';
import {KEEPERS,ENDING_COAST} from '../shrine/dialogue.js';
import {FIRE_AUDIENCE} from '../shrine/SanctumState.js';
import {buildRoom} from '../shrine/Room.js';
import {RoomActor} from '../shrine/RoomActor.js';
import {loadBalanceTemple} from '../shrine/BalanceTemple.js';
import {syncSeparationHands} from '../shrine/SeparationArt.js';
import {loadHeritageCore} from '../core/HeritageAssets.js';
import {CarryPresentation,carriedItem,hasHeld} from '../sphere/CarryPresentation.js';
import {prepareInteriorScene,syncInteriorScene} from '../render/InteriorDirection.js';
import {WaterBraceletFx} from '../render/WaterBraceletFx.js';
import {sfx,startAudio,sceneBgm,setMuted} from '../core/Audio.js';
import {loadNavigator} from '../sphere/Navigator.js';
import {dress} from './templeLight.js';

// 사당 여섯의 규칙과 저장은 그대로 두고, 해안의 엔진 안에서 돌린다.
// 화면을 갈아 끼우지 않으므로 주인공·카메라·렌더러·수첩이 하나다.
const audience={
 balance:['balance-audience-v2','균형의 신',['눈으로 크기를 보던 너는 이제 무게를 비교하는구나.','두 판을 채우고, 받치는 자리를 옮겨 수평을 찾았지.','무게와 거리가 함께 균형을 만든다. 이 지혜를 가지고 다음 길로 가거라.','이 신전은 이제 잠든다. 너의 기록은 수첩에 남으리라.']],
 water:['water-audience-v3','물의 신',['얼음은 발판이 되고, 흐르는 물은 좁은 틈을 지나왔지.','길로 썼던 물이 다시 위로 올라와 여기 모였구나.','보이는 김은 작은 물방울이다. 기체인 수증기는 눈에 보이지 않지.','물은 모습을 바꾸어도 같은 물이다. 이 지혜를 수첩에 담아 가거라.']]
};
const won={balance:'균형의 지혜를 얻었어요. 사당은 이제 잠들었어요.',water:'물의 지혜를 얻었어요. 수첩에 적어 뒀어요.',fire:'불꽃의 지혜를 얻었어요. 사당은 이제 잠들었어요.'};
// 1.0 기록이 없던 여행자의 첫 사당. SaveGame.parseSave가 받는 가장 작은 모양이다.
const blank=()=>({mode:'planet',inShrine:false,position:[0,60,0],heading:[0,0,-1],cleared:[],
 lab:{version:1,dials:[0,0,0]},forage:{version:1},map:{version:1},notebook:{version:1},kitchen:{version:1}});

let packed;
export const prefetch=()=>packed??=Promise.all([loadBalanceTemple(),loadHeritageCore(),loadNavigator()]);

export function temples({renderer,camera,sky,art,book,avatar,say,onLeave,openChat}){
 const carrier=new T.Group(),actor=new RoomActor(carrier,avatar,0,[]);
 const hands=new CarryPresentation(),rooms=new Map();
 const look={yaw:0,camPitch:.42,camDist:9,consumeYaw(){const d=this.yaw;this.yaw=0;return d}};
 let room=null,id=null,cleared=false,prompt=null,segment=null,bracelet=null,home=null,size=1,goal='';

 // 대화는 해안과 같은 창을 쓴다.
 const seen=new Set(book.progress?.dialogue?.seen||[]);
 let page=null;
 const talk={
   get active(){return !!page},
   show(){const last=page.i===page.lines.length-1;openChat(page.who,page.lines[page.i],last?'알겠어':'다음',()=>talk.next())},
   play(key,who,lines,done,turned){
     if(seen.has(key)){done?.();return false}
     seen.add(key);page={key,who,lines:[lines].flat(),i:0,done,turned};talk.show();return true;
   },
   read(who,lines){if(page)return false;page={who,lines:[lines].flat(),i:0};talk.show();return true},
   next(){if(!page)return;if(++page.i>=page.lines.length)talk.close();else{page.turned?.(page.i);talk.show()}},
   close(){if(!page)return;const {done}=page;page=null;openChat(null);done?.()}
 };

 function save(){
   if(!id&&!home)return false;
   const progress=structuredClone(book.progress??blank()),water=rooms.get('water');
   progress.cleared=[...new Set([...progress.cleared,...(cleared&&id?[id]:[])])];
   progress.mode='planet';progress.inShrine=!!id;
   progress.dialogue={version:1,seen:[...seen].filter(key=>key!==page?.key).slice(-200)};
   if(water?.hasProgress)progress.waterRoom=water.exportState(room===water?actor:null);
   progress.waterRoomActive=id==='water';
   const runs={...progress.shrineRuns?.rooms};
   for(const [key,r] of rooms)if(key!=='water'&&r.hasProgress)runs[key]=r.exportState(room===r?actor:null);
   progress.shrineRuns={version:1,active:id&&id!=='water'?id:null,rooms:runs};
   return book.write(progress);
 }
 // 하던 사당은 그 배치 그대로 다시 짓는다. 읽을 수 없는 기록이면 처음 상태로 연다.
 function build(key){
   if(rooms.has(key))return rooms.get(key);
   const spec=SHRINES.find(s=>s.id===key),{progress}=book;
   const old=key==='water'?progress?.waterRoom:progress?.shrineRuns?.rooms?.[key];
   let made=null;
   if(old&&book.cleared.includes(key)===!!old.prize?.taken){
     made=key==='water'?buildRoom(spec):Number.isInteger(old.seed)&&old.seed>=0?buildRoom(spec,old.seed):null;
     if(made&&!made.importState(old)){book.archive();made=null}
   }
   made??=buildRoom(spec);rooms.set(key,made);return made;
 }
 // 문에 다가가는 동안 방을 다 지어 둔다. 문을 열 때는 기다릴 것이 없다.
 const pending=new Map();
 function prepare(key){
   if(!pending.has(key))pending.set(key,(async()=>{
     await prefetch();
     const next=build(key);
     await next.ready;if(next.error)throw next.error;
     const craft=prepareInteriorScene(renderer,next.scene);
     await Promise.all([next.final?.heritagePromise,craft?.ready]);
     next.dressed=dress(next,{sky,art,camera});
     await renderer.compileAsync(next.scene,camera);
     return next;
   })().catch(error=>{pending.delete(key);rooms.delete(key);throw error}));
   return pending.get(key);
 }
 async function enter(key){
   const next=await prepare(key);
   id=key;room=next;cleared=book.cleared.includes(key);segment=null;goal='';
   room.applyTier(room.hasProgress?room.runTier:Math.min(5,book.cleared.length));
   if(!cleared){if(!room.hasProgress)room.restart()}
   else{
     for(const g of room.gates){g.solved=true;room.dungeon.openDoor(g.room)}
     room.prize.taken=true;room.prize.group.visible=false;room.finishWater?.();
     if(!room.hasProgress)room.finishLegacy?.();
   }
   // 가리는 것은 셰이더가 비워 준다. 장치마다 광선을 쏘던 카메라 검사는 한 걸음에 수십 ms가 들어 끈다.
   actor.rects=room.fireAdventure?room.dungeon.rects:Object.create(room.dungeon.rects,{cameraOccluders:{value:null},cameraSubjectZones:{value:null}});actor.obstacles=room.obstacles;actor.slip=0;
   delete actor._in;if(room.fireAdventure)actor._in=(x,z)=>room.world.contains(x,z,actor.position.y);
   actor.freeCam=!!room.dungeon.open||!!room.fireAdventure;
   home=avatar.parent;size=avatar.scale.x;
   avatar.position.set(0,0,0);avatar.rotation.set(0,0,0);avatar.scale.setScalar(1);
   carrier.add(avatar);room.scene.add(carrier);
   if(id==='water')bracelet??=new WaterBraceletFx();
   actor.setAt(0,ENTRY_Z,-1);room.resume?.(actor);room.hasProgress=true;
   look.yaw=0;actor.updateCamera(camera,look,0);
   try{await renderer.compileAsync(room.scene,camera)}
   catch(error){goHome();throw error}
   // 불러오는 동안에도 해안은 한 프레임씩 돈다. 휘두르던 칼의 발 디딤이 그새 주인공을 3.6m 밀어 놓았다.
   avatar.position.set(0,0,0);avatar.rotation.set(0,0,0);
   sceneBgm(id);save();
   say(room.spec.name+' · '+room.spec.unit,3.4);
 }
 // 주인공을 해안으로 돌려보낸다. 들어가다 실패했을 때도 같은 길로 나온다.
 function goHome(){
   room.scene.remove(carrier);home.add(avatar);avatar.scale.setScalar(size);
   id=null;room=null;prompt=null;delete actor._in;
 }
 function leave(){
   if(!id)return;
   const from=id,done=cleared;
   room.captureCheckpoint?.(actor);hands.clear?.(actor);bracelet?.hide();syncSeparationHands(actor,null,true);
   if(page){page=null;openChat(null)}
   const active=id;id=null;save();id=active;goHome();
   Object.assign(avatar.userData,{carrying:false,carryTargets:null,workTargets:null,workContact:null,inspectMagnet:false,actionTargetWorld:null});
   sceneBgm(null);onLeave(from,done);
 }
 function award(){
   room.prize.taken=true;room.prize.drop=1;room.prize.group.visible=false;
   cleared=true;sfx('orb_take');
 }
 function ending(i=0){
   if(i>=ENDING_COAST.length){leave();return}
   const [key,who,lines]=ENDING_COAST[i];talk.play(key,who,lines,()=>ending(i+1));
 }
 // 구슬을 얻으면 지킴이의 말을 듣고 밖으로 나온다. 왔던 길을 되짚어 걷지 않는다.
 function finish(){
   save();
   const last=SHRINES.every(s=>s.id===id||book.cleared.includes(s.id)),k=KEEPERS[id];
   const out=()=>last?ending():leave();
   if(won[id]){say(won[id],5);out()}
   else talk.play('orb-'+id,k.who,k.orb,out);
 }
 function touch(thing,run){
   const before=thing.held,did=run(),after=thing.held;
   if(!did&&before===after)return;
   sfx(hasHeld(before)===hasHeld(after)?'lever':hasHeld(after)?'pick_up':'put_down');
   hands.accepted(actor,thing,before,after);
 }
 function stepFire(dt,intent){
   const w=room.world,outside=actor.position.z>26;
   if(intent.action&&outside&&!w.sanctum.frozen){leave();return}
   if(intent.action){const before=w.held;if(w.interact(actor))hands.accepted(actor,w,before,w.held)}
   w.animate(dt,actor);
   if(!w.sanctum.frozen){actor.update(dt,intent,camera);w.afterMove(actor)}
   actor.updateCamera(camera,look,dt);
   prompt=outside?'E — 사당 밖으로':w.prompt(actor);goal=w.target(actor)?.label??goal;
   if(w.message)say(w.message,1.4);
   if(w.sanctum.dialogue&&!talk.active){
     const s=w.sanctum.mechanics;
     talk.play('fire-audience-v3','불꽃 수호자',FIRE_AUDIENCE.slice(s.state.line),()=>{w.sanctum.skip();save()},()=>{s.next();save()});
   }
   if(room?.finishReward(actor)){cleared=true;sfx('orb_take');finish();return}
   if(w.dirty){save();w.clearDirty()}
 }
 function stepRoom(dt,intent){
   const {dungeon,gates,final,prize}=room;
   dungeon.update?.(dt);room.updateArchitecture?.(dt,actor);
   actor.update(dt,intent,camera);actor.updateCamera(camera,look,dt);
   room.fadeVeils?.(camera.position.z,actor.position.z,dt);
   const seg=dungeon.segmentAt(actor.position.z);prompt=null;
   if(seg&&seg.id!==segment){
     segment=seg.id;
     if(segment==='shrine'&&id!=='balance'){
       const k=KEEPERS[id];
       talk.play('arrive-'+id,k.who,id==='water'?['네가 다시 흐르게 한 물이 이곳까지 왔구나. 가까이 와 보렴.']:k.arrive);
     }
     goal=room.goals[segment]??goal;
   }
   if(talk.active)return;
   if(intent.power&&room.waterAdventure)room.changeWater(intent.power==='heat',actor);
   if(intent.recover)room.recoverWater?.(actor);
   const lit=()=>say('힌트 판에 불이 들어왔어요. 다가가서 읽어 보세요.',3.4);
   for(const g of gates){
     const here=seg?.id===g.room,r=cleared?{}:g.gate.update(dt,actor)||{};
     if(here&&!g.solved&&room.nudge(g.room,dt+(r.fail?8:0)))lit();
     if(here&&!g.solved&&r.fail){
       say(r.fail,r.stay?1.6:3);
       if(!r.stay){sfx('gate_fail');actor.setAt(0,dungeon.rectOf(g.room).z1-1.4,-1)}
     }
     if(g.gate.solvedBy(actor)){
       if(!g.solved){g.solved=true;g.gate.complete?.();save()}
       dungeon.openDoor(g.room);
     }
     if(here&&!g.solved&&g.gate.prompt)prompt=g.gate.prompt(actor.position)||prompt;
   }
   final.update(dt,actor,room.scene);
   const solved=final.solvedBy(actor),inner=seg?.id==='shrine';
   if(!cleared&&inner&&!solved&&room.nudge('shrine',dt))lit();
   if(id==='balance'&&solved)dungeon.openDoor('shrine');
   if(audience[id]){
     const met=id==='water'?final.active:final.solved&&seg?.id==='audience'&&actor.position.z<-56;
     if(met&&!prize.taken&&!final.eventStarted){
       final.eventStarted=true;talk.play(...audience[id],()=>{award();finish()});return;
     }
   }else if(solved)prize.reveal();
   prize.update(dt);
   if(inner)prompt=prize.prompt(actor.position)||(prize.drop<0&&!cleared?final.prompt(actor.position):null)||prompt;
   const out=actor.position.z>EXIT_Z-.9;
   const record=['siftRecords','balanceRecords','strataRecords','shaftEntry','archiveEntry','sanctumRecords']
     .map(key=>room[key]?.near(actor)).find(Boolean);
   if(record)prompt='E — 기록 읽기';
   if(out)prompt='E — 사당 밖으로';
   if(!intent.action)return;
   if(out){leave();return}
   if(record){talk.read(record.title,record.body);return}
   if(inner){
     if(prize.interact(actor.position)){cleared=true;sfx('orb_take');finish()}
     else if(!cleared&&prize.drop<0&&final.interact)touch(final,()=>final.interact(actor.position));
   }else{
     const g=gates.find(x=>x.room===seg?.id);
     if(g&&!g.solved&&g.gate.interact)touch(g.gate,()=>g.gate.interact(actor.position));
   }
 }
 function step(dt,intent){
   if(!room||talk.active){if(room)bracelet?.update(dt,room,actor,camera,true);return}
   avatar.userData.carrying=!!carriedItem(room);
   const before=room;
   if(room.fireAdventure)stepFire(dt,intent);else stepRoom(dt,intent);
   if(room!==before)return;
   hands.update(actor,room,dt);syncSeparationHands(actor,room);
   syncInteriorScene(room.scene,dt);bracelet?.update(dt,room,actor,camera,talk.active);
   room.dressed.update(actor.position,dt,camera);
   if(art)art.veil.value=camera.position.distanceTo(actor.position)-.9;
   if(intent.action||intent.power)save();
 }
 return {
   enter,prepare,leave,step,save,look,actor,talk,rooms,
   get inside(){return id},get room(){return room},get scene(){return room.scene},get prompt(){return prompt},
   get goal(){return goal},get name(){return room.dungeon?.segmentAt?.(actor.position.z)?.name??room.spec.name},
   get power(){return !!room?.waterAdventure&&!!room.bracelet},get cleared(){return cleared},
   dusk(){return room.dressed.twilight},
   hint(){return room.hint?.(actor)||''},
   sound(on){startAudio();setMuted(!on)}
 };
}
