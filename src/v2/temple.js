import {craftLibrary} from './planetCraft.js';
import {purificationScene} from './purificationScene.js';
import {warped} from './unseal.js';
import {courtVisibility} from './courtVisibility.js';
import {retireKeys} from './streamPolicy.js';
import {releaseRoom} from './roomLifetime.js';
import {visibleBeds} from './visibleBeds.js';
import {load as artBudget} from './artDirection.js';
import {roomBatches} from './roomBatches.js';
import {postKit} from './postalArt.js';
import {vestibule} from './observatories.js';
import {loadMotions,casting} from './enamelMotion.js';
import {loadVista,dressVista} from './shrineVista.js';
import * as T from 'three';
import {SHRINES,ENTRY_Z,EXIT_Z} from '../shrine/layouts.js';
import {KEEPERS,ENDING_COAST} from '../shrine/dialogue.js';
import {FIRE_AUDIENCE} from '../shrine/SanctumState.js';
import {buildRoom} from '../shrine/Room.js';
import {RoomActor} from '../shrine/RoomActor.js';
import {loadBalanceTemple,loadWaymarks} from '../shrine/BalanceTemple.js';
import {syncSeparationHands} from '../shrine/SeparationArt.js';
import {CarryPresentation,carriedItem,hasHeld} from '../sphere/CarryPresentation.js';
import {syncInteriorScene} from '../render/InteriorDirection.js';
import {WaterBraceletFx} from '../render/WaterBraceletFx.js';
import {sfx,startAudio,sceneBgm,setMuted} from '../core/Audio.js';
import {loadNavigator} from '../sphere/Navigator.js';
import {loadChambers} from './chamberArt.js';
import {dress} from './templeLight.js';
import {loadCourt,dressCourt,frameCourt} from './keeperCourt.js';

// 사당 여섯의 규칙과 저장은 그대로 두고, 해안의 엔진 안에서 돌린다.
// 화면을 갈아 끼우지 않으므로 주인공·카메라·렌더러·수첩이 하나다.
const audience={
 balance:['balance-audience-v2','균형의 신',['눈으로 크기를 보던 너는 이제 무게를 비교하는구나.','두 판을 채우고, 받치는 자리를 옮겨 수평을 찾았지.','무게와 거리가 함께 균형을 만든다. 네가 알아낸 걸 수첩에 적어 두렴.','그런데 왜 내 팔은 아직도 저울을 받치고 있지? 별고리가 또 같은 순간으로 나를 끌어당기는구나.']],
 water:['water-audience-v3','물의 신',['얼음은 발판이 되고, 흐르는 물은 좁은 틈을 지나왔지.','길로 썼던 물이 다시 위로 올라와 여기 모였구나.','보이는 김은 작은 물방울이다. 기체인 수증기는 눈에 보이지 않지.','물은 모습을 바꾸어도 같은 물이다. 이 지혜를 수첩에 담아 가거라.','이상하구나. 호수로 보낸 물결이 또 내게로 돌아와. 저 별고리가 빛날 때마다…']]
};
const won={balance:'균형의 지혜를 수첩에 적었어요.',water:'물의 지혜를 얻었어요. 수첩에 적어 뒀어요.',fire:'불꽃의 지혜를 수첩에 적었어요.'};
// 1.0 기록이 없던 여행자의 첫 사당. SaveGame.parseSave가 받는 가장 작은 모양이다.
const blank=()=>({mode:'planet',inShrine:false,position:[0,60,0],heading:[0,0,-1],cleared:[],
 lab:{version:1,dials:[0,0,0]},forage:{version:1},map:{version:1},notebook:{version:1},kitchen:{version:1}});

// The two legacy exteriors and the old 3D notebook belong to classic.html.
// Each interior loads its own equipment and keeper in buildRoom.
const libraries=new Map();
export function prefetch(key='balance'){
 if(key==='water'||key==='fire')return loadNavigator();
 const load=key==='balance'?loadBalanceTemple:loadWaymarks;
 if(!libraries.has(load))libraries.set(load,Promise.all([load(),loadNavigator()]).catch(e=>{
   libraries.delete(load);throw e;
 }));
 return libraries.get(load);
}

// Each short compass label accompanies the live goal on the corresponding
// tablet. A corridor shows the room ahead, including the shorter balance route.
const across={entry:'r1',c1:'r2',c2:'r3',c3:'shrine'};
const labels={
  shadow:{r1:'기둥 그림자 밟기',r2:'거울로 빛 보내기',r3:'그림자 크기 맞추기',shrine:'지킴이 그림자 맞추기'},
  sift:{r1:'체로 알갱이 거르기',r2:'성질에 따라 나누기',r3:'소금만 남기기',shrine:'도구 짝짓기'},
  strata:{r1:'지층 순서 맞추기',r2:'낙석 피하기',r3:'문양과 색 맞추기',shrine:'구슬 다섯 바치기'},
  balance:{r1:'무게 순서 맞추기',r2:'두 판 균형 맞추기',shrine:'지레 수평 맞추기'}
};
const moonNext={r1:'거울 방으로 건너가기',r2:'가림판 방으로 건너가기',r3:'신전으로 건너가기'};
const orb={task:'빛의 구슬 받기',goal:'신전 중앙에 내려온 구슬을 받으세요.'};
const audienceStep={task:'열린 문으로 가기',goal:'지레 뒤로 열린 문을 지나 균형의 신을 만나세요.'};
function readTablet(room,segment,field){
  const id=room.spec.id,book=labels[id];
  if(!book)return;
  if(id==='balance'&&room.final.solved)return audienceStep[field];
  if(room.prize.drop>=0)return orb[field];
  const key=segment==='c2'&&id==='balance'?'shrine':across[segment]||segment||'r1';
  if(!book[key])return;
  for(const gate of room.gates)if(gate.room===key&&gate.solved){
    if(field==='task')return id==='shadow'?moonNext[key]:'다음 방으로 건너가기';
    if(field==='goal')return id==='shadow'?'문이 열렸어요. 불빛이 이어진 다리를 건너세요.':'문이 열렸어요. 다리를 건너 다음 방으로 가세요.';
    return '';
  }
  if(field==='task')return book[key];
  if(field==='goal')return room.goals[key];
  const h=room.hints[key];
  return h?.level?h.texts[h.level-1]:'';
}
export function temples({renderer,outside,camera,sky,art,oats,book,purified,avatar,armory,say,onLeave,onPurified,openChat,chime}){
 const carrier=new T.Group(),actor=new RoomActor(carrier,avatar,0,[]);
 const clocks=postKit('observatories'),motion=loadMotions();
 const arena=purificationScene(camera,avatar,chime,clocks,armory);
 let returnFromBattle=null,primed=null,canStamp=false;
 function challenge(after=null,official=!!after){
   if(!room||talk.active||arena.state||!arena.enter(room))return false;
   returnFromBattle=after;canStamp=cleared&&official;
   avatar.userData.carrying=false;
   if(art)art.veil.value=60;
   return true;
 }
 const hands=new CarryPresentation(),rooms=new Map();
 const look={yaw:0,camPitch:.42,camDist:9,consumeYaw(){const d=this.yaw;this.yaw=0;return d}};
 let room=null,id=null,cleared=false,prompt=null,segment=null,bracelet=null,home=null,size=1,goal='';

 // 대화는 해안과 같은 창을 쓴다.
 const seen=new Set(book.progress?.dialogue?.seen||[]);
 let page=null;
 const talk={
   get active(){return !!page},
   invite(line,accept,later){
     page={who:'구슬 속 목소리',accept,done:later};
     openChat(page.who,line,'지금 만나기',()=>talk.next(),null,{label:'해안으로 돌아가기',choose:()=>talk.close()});
   },
   show(){const last=page.i===page.lines.length-1;openChat(page.who,page.lines[page.i],last?'알겠어':'다음',()=>talk.next())},
   play(key,who,lines,done,turned){
     if(seen.has(key)){done?.();return false}
     seen.add(key);page={key,who,lines:[lines].flat(),i:0,done,turned};talk.show();return true;
   },
   read(who,lines){if(page)return false;page={who,lines:[lines].flat(),i:0};talk.show();return true},
   next(){
     if(!page)return;
     if(page.accept){const {accept}=page;page=null;openChat(null);accept();return}
     if(++page.i>=page.lines.length)talk.close();else{page.turned?.(page.i);talk.show()}
   },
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
   made??=buildRoom(spec);made.stored=!!made.hasProgress;rooms.set(key,made);return made;
 }
 // 문에 다가가는 동안 방을 다 지어 둔다. 문을 열 때는 기다릴 것이 없다.
 const pending=new Map();
  // Keep one prepared room on touch devices, two elsewhere. A load, a live
  // actor and a checkpoint that did not make it into the book are pinned.
  const recent=new Set(),entering=new Set();
  const roomLimit=matchMedia('(pointer: coarse)').matches?1:2;
  function remember(key){
    recent.delete(key);recent.add(key);
    const pinned=new Set([id,key,...entering]);
    for(const k of recent){
      const r=rooms.get(k);
      if(!r.hasProgress)continue;
      const snapshot=k==='water'?book.progress?.waterRoom:book.progress?.shrineRuns?.rooms?.[k];
      if(!snapshot||!book.ok||!r.stored)pinned.add(k);
    }
    for(const k of retireKeys([...recent],pinned,roomLimit)){
      const old=rooms.get(k);
      recent.delete(k);rooms.delete(k);pending.delete(k);
      releaseRoom(old,[outside,...Array.from(rooms.values(),r=>r.scene)]);
    }
  }

 // compileAsync links shaders but defers vertex buffers, textures, the
 // shadow pass and per-object callbacks until a real draw. Prime the exact
 // entry view behind the passage mist, without touching the front buffer.
 let primer;
 async function firstView(){
   room.dressed.update(actor.position,0,camera);
   const old=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;
   const night=sky.material.uniforms.twilight;
   const before=night.value;
   // Warm the multisampled path used by the real canvas as well as the
   // shaders. A single-sample target can miss the first antialiased draw.
   if(!primer){
     const gl=renderer.getContext();
     const samples=renderer.capabilities.isWebGL2&&old===null?gl.getParameter(gl.SAMPLES):0;
     primer=new T.WebGLRenderTarget(88,64,{samples});
     // Three r160 forces a linear MSAA renderbuffer for XR-style output,
     // but infers SRGB8_ALPHA8 for its resolve texture. WebGL2 requires
     // both to match. Keep the canvas shader variant and resolve to RGBA8.
     if(samples)primer.texture.internalFormat='RGBA8';
   }
   primer.isXRRenderTarget=true;
   primer.texture.colorSpace=renderer.outputColorSpace;
   try{
     renderer.setRenderTarget(primer);
     night.value=room.dressed.twilight;
     arena.prime(renderer,room);
     renderer.shadowMap.autoUpdate=true;
     renderer.render(room.scene,camera);
   }finally{
     renderer.setRenderTarget(old);night.value=before;
     renderer.shadowMap.autoUpdate=auto;
   }
   // Yield to the browser while it submits the shadow map and the first
   // batch of textures. A CPU wait or a synchronous readback would stall
   // the passage animation. A missing graphics fence is not fatal.
   const gl=renderer.getContext();
   const sync=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(!sync){await new Promise(requestAnimationFrame);return}
   gl.flush();
   try{
     const limit=performance.now()+720;
     do{
       await new Promise(requestAnimationFrame);
     }while(gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()<limit);
   }finally{gl.deleteSync(sync)}
 }
 function prepare(key){
   if(recent.has(key))remember(key);
   if(!pending.has(key))pending.set(key,(async()=>{
     const fittings=craftLibrary('hall');
     const ornaments=loadChambers(),court=loadCourt(key),vista=loadVista('vista-'+key);
     await prefetch(key);
     const next=build(key);
     await next.ready;if(next.error)throw next.error;
     // Room.ready includes the door witnesses installed in registerInteriorRoom.
     // dress() supplies the coastal sky and its own lighting, and explicitly
     // clears scene.environment. Do not bake a PMREM that no frame will use.
     await Promise.all([next.final?.heritagePromise,next.dungeon?.heritagePromise]);
     const forms=new Map(await ornaments);
     if(oats)forms.set('Oats',oats);
     const landscape=await vista;
     next.dressed=dress(next,{sky,art,actor,landscape,ornaments:forms,fittings:await fittings});
     dressCourt(next,await court);
     const distant=dressVista(next,landscape);
     next.dial=vestibule(next,await clocks,purified,await fittings);
     const beds=visibleBeds(next.scene,{budget:artBudget}),batch=roomBatches(next.scene);
     beds.detail(distant);
     const before=next.scene.onBeforeRender,after=next.scene.onAfterRender;
     next.scene.onBeforeRender=function(renderer,scene,camera,...rest){
       before.call(this,renderer,scene,camera,...rest);
       beds(camera);batch.begin(camera);
     };
     next.scene.onAfterRender=function(...args){batch.end();after.apply(this,args)};
     next.occlusion=courtVisibility(next,renderer);
     await new Promise(requestAnimationFrame);
     // Upload only what survived the full-body replacement.
     const keeper=next.shrineJewels?.root.getObjectByName('Keeper');
     next.motion=casting(keeper,(await motion)?.[key]);
     const ink=keeper?.material?.uniforms?.ink?.value;
     if(ink)renderer.initTexture(ink);
     else if(key==='water')next.final?.deity?.traverse(o=>{if(o.material?.map)renderer.initTexture(o.material.map)});
     await renderer.compileAsync(next.scene,camera);
     primed??=arena.ready.then(()=>Promise.all([renderer.compileAsync(arena.scene,camera),renderer.compileAsync(avatar,camera,arena.scene)]));
     // The stage normally has no keeper. Link the room-specific programs
     // under its lights asynchronously, before the first offscreen draw.
     const pieces=new T.Group();
     for(const name of ['Keeper','Orrery']){
       const part=next.shrineJewels?.root.getObjectByName(name);
       if(part?.isMesh)pieces.add(new T.Mesh(part.geometry,name==='Keeper'&&next.motion?next.motion.material:part.material));
     }
     await Promise.all([primed,renderer.compileAsync(pieces,camera,arena.scene)]);
     remember(key);
     return next;
   })().catch(error=>{pending.delete(key);rooms.delete(key);throw error}));
   return pending.get(key);
 }
 async function enter(key){
   entering.add(key);
   let next;
   try{next=await prepare(key)}finally{entering.delete(key)}
   next.stored=false;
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
   look.yaw=0;
   try{
     // The hero and its equipment are the only new materials here.
     await renderer.compileAsync(carrier,camera,room.scene);
     actor.updateCamera(camera,look,0);
     frameCourt(camera,actor,room,look.camPitch,0);
     if(!room.warmed){await firstView();room.warmed=true}
   }
   catch(error){goHome();throw error}
   // 불러오는 동안에도 해안은 한 프레임씩 돈다. 휘두르던 칼의 발 디딤이 그새 주인공을 3.6m 밀어 놓았다.
   avatar.position.set(0,0,0);avatar.rotation.set(0,0,0);
   sceneBgm(id);save();
   say(room.spec.name+' · '+room.spec.unit,3.4);
 }
 // 주인공을 해안으로 돌려보낸다. 들어가다 실패했을 때도 같은 길로 나온다.
 function goHome(){
   room.scene.remove(carrier);home.add(avatar);avatar.scale.setScalar(size);
   if(id==='strata'){camera.zoom=1;camera.updateProjectionMatrix()}
   id=null;room=null;prompt=null;delete actor._in;
 }
 function leave(){
   if(!id)return;
   arena.exit();returnFromBattle=null;canStamp=false;
   const from=id,done=cleared;
   room.captureCheckpoint?.(actor);hands.clear?.(actor);bracelet?.hide();syncSeparationHands(actor,null,true);
   if(page){page=null;openChat(null)}
   const active=id;id=null;save();id=active;
   room.stored=book.ok;
   goHome();remember(from);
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
   // The learning reward is durable before the optional combat epilogue.
   const saved=save();
   if(purified.has(id)){conclude();return}
   const line=saved?'구슬을 챙겼다. 그 안에서 나를 부르는 소리가 들린다. 지금 여신을 만나 볼까? 나중에 이곳으로 돌아와도 된다.':
     '구슬을 얻었어요. 지금은 기록을 저장할 수 없어요. 여신을 만나 볼까요?';
   talk.invite(line,()=>{if(!challenge(conclude))conclude()},conclude);
 }
 function conclude(){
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
   if(!w.sanctum.frozen){actor.update(dt,intent,camera,intent.roomPoseDt);w.afterMove(actor)}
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
   // The foreground water sign can cover the child at the furnace.
   dungeon.update?.(dt);room.updateArchitecture?.(dt,actor);
   actor.update(dt,intent,camera,intent.roomPoseDt);actor.updateCamera(camera,look,dt);
   if(id==='sift'){
     const sign=gates[2]?.gate.workshop?.resetSign;
     if(sign){
       const a=actor.position,c=camera.position,q=sign.position;
       const t=(q.z-c.z)/(a.z-c.z);
       sign.visible=!(t>0&&t<.94&&Math.abs(c.x+(a.x-c.x)*t-q.x)<1.58&&
         Math.abs(c.y+(a.y+1-c.y)*t-q.y)<1.1);
     }
   }
   room.fadeVeils?.(camera.position.z,actor.position.z,dt);
   const seg=dungeon.segmentAt(actor.position.z);prompt=null;
   if(seg&&seg.id!==segment){
     segment=seg.id;
     if(!cleared&&segment==='shrine'&&id!=='balance'){
       const k=KEEPERS[id];
       talk.play('arrive-'+id,k.who,id==='water'?['네가 다시 흐르게 한 물이 이곳까지 왔구나. 가까이 와 보렴.']:k.arrive);
     }
     goal=room.goals[segment]??goal;
   }
   if(talk.active)return;
   if(intent.power&&room.waterAdventure)room.changeWater(intent.power==='heat',actor);
   if(intent.recover)room.recoverWater?.(actor);
   const lit=()=>say(labels[id]?'새 힌트가 열렸어요. 왼쪽 위 나침반을 눌러 보세요.':'힌트 판에 불이 들어왔어요. 다가가서 읽어 보세요.',3.4);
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
   if(arena.state){
     if(arena.step(dt,intent)){
       const done=returnFromBattle;arena.exit();returnFromBattle=null;
       actor._camPlaced=false;actor.updateCamera(camera,look,0);
       const stamped=canStamp&&onPurified?.(id);
       canStamp=false;
       if(done)done();else say(stamped?warped[id].after:'정화 연습을 마쳤어요.',4);
     }
     return;
   }
   avatar.userData.carrying=!!carriedItem(room);
   const before=room;
   if(room.fireAdventure)stepFire(dt,intent);else stepRoom(dt,intent);
   if(room!==before||arena.state)return;
   frameCourt(camera,actor,room,look.camPitch,dt);
   hands.update(actor,room,dt);syncSeparationHands(actor,room);
   syncInteriorScene(room.scene,dt);bracelet?.update(dt,room,actor,camera,talk.active);
   room.dressed.update(actor.position,dt,camera);
   room.dial?.(actor.position,camera.position);
   if(art)art.veil.value=camera.position.distanceTo(actor.position)-.9;
   if(intent.action||intent.power)save();
 }
 return {
   enter,prepare,leave,step,save,look,actor,talk,rooms,challenge,
   get battle(){return arena.state},get battleHud(){return arena.hud()},
   get inside(){return id},get room(){return room},get scene(){return arena.state?arena.scene:room.scene},get prompt(){return prompt},
   get goal(){
     if(!cleared&&room&&labels[id])return readTablet(room,segment,'goal')||goal;
     if(!cleared||!room)return goal;
     return purified.has(id)?'여신의 답장이 수첩에 남았다.':'수첩에서 여신 정화하기';
   },get name(){return room.dungeon?.segmentAt?.(actor.position.z)?.name??room.spec.name},
   get task(){
     if(!cleared&&room&&labels[id])return readTablet(room,segment,'task');
   },
   get power(){return !!room?.waterAdventure&&!!room.bracelet},get cleared(){return cleared},
   dusk(){return room.dressed.twilight},
   hint(){
     if(!cleared&&room&&labels[id])return readTablet(room,segment,'hint')||'';
     return room.hint?.(actor)||'';
   },
   sound(on){startAudio();setMuted(!on)}
 };
}
