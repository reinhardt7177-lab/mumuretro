// 무무 행성 — 탐사·실험·기록과 장면 전환을 조립한다.
import * as THREE from 'three';
import {compactPlanetTerrain} from './render/CompactTerrain.js';
import { Planet, R, PEAKS } from './sphere/Planet.js';
import { Player } from './sphere/Player.js';
import { loadNavigator } from './sphere/Navigator.js';
import { animateLimbs } from './sphere/Character.js';
import { Engine } from './core/Engine.js';
import { Input } from './core/Input.js';
import { Loop } from './core/Loop.js';
import { Sky } from './render/Sky.js';
import {loadHorizonAssets} from './render/HorizonBackdrop.js';
import { Post } from './render/Post.js';
import { buildScatter } from './world/Scatter.js';
import { loadNatureAssets } from './world/NatureAssets.js';
import { buildPlanetCameraOcclusion } from './world/PlanetCameraOcclusion.js';
import { loadLandmarkAssets, landmarkSpec, arrivalReady } from './world/LandmarkAssets.js';
import { loadWorldArt, loadPassageAssets, worldArtSpec } from './world/WorldArt.js';
import { loadFieldworkAssets, whenFieldworkReady } from './world/FieldworkAssets.js';
import { loadFieldSurface } from './world/FieldSurface.js';
import { planWorldTrails } from './world/WorldTrails.js';
import { loadAdventureScenery, buildAdventureScenery } from './world/AdventureScenery.js';
import { loadHeritageCore } from './core/HeritageAssets.js';
import { buildWaterBracelet } from './ui/WaterBracelet.js';
import { WaterBraceletFx } from './render/WaterBraceletFx.js';
import { loadMeadowProfiles, buildMeadowDetail } from './world/MeadowDetail.js';
import { buildGrassCarpet } from './world/GrassCarpet.js';
import {applyMeadowField} from './world/MeadowField.js';
import { pickShrineSpots, buildShrines } from './world/Shrine.js';
import { SHRINES, ENTRY_Z, EXIT_Z } from './shrine/layouts.js';
import { buildRoom } from './shrine/Room.js';
import { syncInteriorScene } from './render/InteriorDirection.js';
import { CarryPresentation, hasHeld, carriedItem } from './sphere/CarryPresentation.js';
import { RoomActor } from './shrine/RoomActor.js';
import { buildMapPage, loadSurveyPlate } from './ui/MapPage.js';
import { buildTouchControls } from './ui/TouchControls.js';
import { buildDialogue } from './ui/Dialogue.js';
import { buildNotebook } from './ui/Notebook.js';
import { KEEPERS, ENDING, ENDING_COAST, ENDING_HOME, nextHint, OPENING } from './shrine/dialogue.js';
import { FIRE_AUDIENCE } from './shrine/SanctumState.js';
import { buildLab } from './world/Lab.js';
import { installStarsail } from './world/Starsail.js';
import { buildLanding } from './world/Landing.js';
import { buildKitchen } from './world/Kitchen.js';
import { loadKitchenCraft } from './world/KitchenCraft.js';
import { planFirstTrail, buildFirstTrail } from './world/FirstTrail.js';
import { buildRidgeFlight } from './world/RidgeFlight.js';
import { buildWindDiscovery } from './world/WindDiscovery.js';
import { buildWaterway } from './world/Waterway.js';
import { buildFlash } from './ui/Flash.js';
import { buildTitle } from './ui/Title.js';
import { buildRoomBrief } from './ui/RoomBrief.js';
import { buildMuteButton } from './ui/MuteButton.js';
import { buildSettings } from './ui/Settings.js';
import { attachSaveBackup } from './ui/SaveBackup.js';
import { attachCoop } from './ui/Coop.js';
import { buildShipView } from './ui/ShipView.js';
import { buildQuestGuide } from './ui/QuestGuide.js';
import { installFieldHud } from './ui/FieldHud.js';
import { loadBalanceTemple } from './shrine/BalanceTemple.js';
import * as Audio from './core/Audio.js';
import { SFX } from './data/sfx.js';
const { sfx, sceneBgm, startAudio } = Audio;
import { buildForage, pickForageSpots, pickLegendSpots, mkRnd } from './world/Forage.js';
import { loadFieldSpecimens } from './world/FieldSpecimens.js';
import { loadFieldWildlife, createFieldBeast, poseFieldBeast } from './world/FieldWildlife.js';
import { KINDS as FORAGE_KINDS, WRONG as FORAGE_WRONG, LEGEND } from './data/forage.js';
import { hasOpenOverlay } from './ui/overlay.js';
import { syncSeparationHands } from './shrine/SeparationArt.js';
import { createSaveStore } from './core/SaveGame.js';
import { expedition, canVisit } from './core/Journey.js';
import { installDebug } from './debug/introspect.js';
import { quality, makeAutoQuality } from './render/Quality.js';

const windPreview = ['127.0.0.1', 'localhost'].includes(location.hostname)
  && new URLSearchParams(location.search).get('wind-discovery') === '1';
const joined = expedition.active;
const saveStore = joined ? expedition.book : createSaveStore(windPreview ? { storage: () => sessionStorage } : undefined);
const savedGame = saveStore.read();
let saveEnabled = false, canPersist = true, debugDepth = 0, resumeFrame = false;
let saveNoticeTimer = 0;
const canvas = document.getElementById('c');
const engine = new Engine(canvas, R);
// Site selection uses the analytic height field. Build the render mesh only
// once, after relief and level sites are known, before the first frame.
const planet = new Planet(engine.scene,{deferMesh:true});
const planetScene = engine.scene;   // 사당에서 돌아올 때 갈아 끼울 대상
engine.attachPost(new Post(engine));
const sky = new Sky(engine, planet);

// Entering a coastal shrine does not render the spherical landscape. Keep the
// existing placeholder meshes and attachment callbacks, but hold decorative
// downloads until the first outdoor visit. Classic shows this scene at title.
let requestFieldArt;
const fieldRequested=new Promise(resolve=>{requestFieldArt=resolve});
const fieldArt={
  createBeast:createFieldBeast,poseBeast:poseFieldBeast,
  whenWildlifeReady:apply=>fieldRequested.then(()=>loadFieldWildlife(apply))
};
let surveyPlate;
const surveyPlateReady=loadSurveyPlate().then(plate=>{surveyPlate=plate;return plate;});
// Start the large interior assets alongside the exterior, so their requests
// are not queued behind the synchronous terrain build.
const [lab]=await Promise.all([
  installStarsail(buildLab()),loadBalanceTemple(),loadNavigator(),loadNatureAssets(),
  loadHeritageCore(),loadMeadowProfiles(),loadAdventureScenery(),loadLandmarkAssets(),loadWorldArt()
]);
const player = new Player(planet);
player.setLatLon(6, -18);           // 주 랜드마크(lat 30 / lon 0)가 정면에 들어오는 자리
engine.scene.add(player.mesh);

const input = new Input(canvas);
engine.camFwd.copy(player.heading);
engine.camUp.copy(player.up);
engine._inited = true;

// 지면 산포 — 나무·바위·덤불·풀. 화면을 채우는 것은 빛이 아니라 밀도다.
// 봉우리에 세워 뒀던 주황 원뿔 표식은 뺐다. 이제 식생이 그 역할을 한다 —
// 나무가 없는 능선과 바위뿐인 고지대가 곧 "저기는 다르다"는 신호가 된다.
// 사당 자리를 **먼저** 잡는다. 산포물이 사당 안에서 자라면 즉시 고장으로 읽히므로
// 배치 순서가 곧 정답이다 — 나중에 지우는 것보다 처음부터 안 심는 게 싸고 확실하다.
const shrineSpots = pickShrineSpots(planet, PEAKS, { count: 6 });
const SHRINE_CLEAR = 5.6 / R;                     // 기단(3.4u) + 여유
// 내림판도 같은 규칙이다. 포탈에서 내렸는데 나무 한 그루가 판을 뚫고 서 있으면
// 그건 첫 화면부터 고장으로 읽힌다 — 나중에 지우는 것보다 처음부터 안 심는 게 싸다.
const landingDir = player.position.clone().normalize();
const trailPlan = planFirstTrail(planet);
// ★ 처음엔 4.2u였다. 판 위에는 나무가 없었지만 **카메라가 6.5u 뒤에 선다** —
//   내려서는 첫 화면이 침엽수 **안쪽**이었다(실사용 확인). 이 별에서 처음 보는
//   장면인데 초록 삼각형 한 장이 화면을 덮고 있었다.
//   판 반경 + 카메라 거리 + 나무 반경만큼은 비워야 한다. 겸사겸사 멀리서도
//   "저기가 내 자리"로 읽히는 **빈터**가 된다.
const LANDING_CLEAR = 12.0 / R;
// 채집 자리도 **미리** 잡아 둔다. 산포물이 그 위에서 자라면 버섯밭에 서서
// 화면이 침엽수 안쪽이 된다(내림판에서 이미 겪었다 — 카메라는 6.5u 뒤에 선다).
const forageSpots = pickForageSpots(planet, {
  avoid: shrineSpots.map((sp) => ({ dir: sp.dir, r: 14 }))
    .concat([{ dir: landingDir, r: 16 }]),
  nearDir: landingDir,
});
// 전설의 자리 셋 — 최고점·최저점·대척점. 여기도 나무가 덮으면 못 찾는다.
const legendSpots = pickLegendSpots(planet, landingDir);
const FORAGE_CLEAR = 10.5 / R;
const LEGEND_CLEAR = 9.0 / R;
// 16만 후보가 거치는 자리다. 내적으로 먼저 거르고 남은 것만 각도를 잰다.
const clearings = [[landingDir, LANDING_CLEAR], ...shrineSpots.map(s => [s.dir, SHRINE_CLEAR]),
  ...forageSpots.map(s => [s.dir, FORAGE_CLEAR]), ...legendSpots.map(s => [s.dir, LEGEND_CLEAR])]
  .map(([dir, limit]) => ({ dir, limit, cos: Math.cos(limit) - 1e-9 }));
const nearShrine = (dir) => trailPlan.excludes(dir)
  || clearings.some(c => dir.dot(c.dir) > c.cos && dir.angleTo(c.dir) < c.limit);

const scatter = buildScatter(engine.scene, planet, {
  samples: 160000, seed: 91, exclude: nearShrine,
  portalClearings:worldArtSpec.loaded?shrineSpots.map((s,id)=>({id,dir:s.dir,quaternion:planet.frameAt(planet.surfaceAt(s.dir),0).quaternion})):[],
});
// Choose the original sites/scatter on the legacy height field. Authored relief
// changes radial heights only; unit directions, random draws and IDs stay intact.
const landscape=worldArtSpec.loaded?planet.applyLandscape(worldArtSpec.relief,[landingDir,...legendSpots.map(s=>s.dir)],worldArtSpec.relief.protectFirstTrailHeights?trailPlan.samples:[]):null;
const terraceSpec={"centre":[21,-3],"innerRadius":20,"outerRadius":27,"stepHeight":1.1,"faceStart":0.68,"faceEnd":0.98,"minimumHeight":0.5,"maximumHeightDelta":1.1,"trailInner":1.7,"trailOuter":3.1,"preserveLanding":6,"preserveForage":4.5,"preserveLegend":5,"preserveOverlook":6,"preservePortal":7.5,"refinementRadius":27,"refinementRounds":3,"assumptions":"Low bench spacing is our choice. Existing main path/site heights and deterministic placement directions stay unchanged; sides gain jumpable alternatives. Rendered triangles versus analytic contact must be measured before install."};
const terraces=planet.applyTerraces(terraceSpec,[{dir:landingDir,radius:terraceSpec.preserveLanding},{dir:trailPlan.overlook,radius:terraceSpec.preserveOverlook},...forageSpots.map(s=>({dir:s.dir,radius:terraceSpec.preserveForage})),...legendSpots.map(s=>({dir:s.dir,radius:terraceSpec.preserveLegend})),...shrineSpots.map(s=>({dir:s.dir,radius:terraceSpec.preservePortal}))]);
const arrivalSite=planet.levelSite('arrival-dais',landingDir,3.2,5.2,false);
if(arrivalReady())planet.arrivalSupport={dir:landingDir.clone(),height:.16,inner:2.58,outer:2.64,delta(d){const dot=d.dot(this.dir);return dot>Math.cos(this.outer/R)?this.height*(1-THREE.MathUtils.smoothstep(Math.acos(Math.min(1,dot))*R,this.inner,this.outer)):0;}};
const overlookSite=planet.levelSite('wind-overlook',trailPlan.overlook,landmarkSpec.overlookSite.levelRadius,landmarkSpec.overlookSite.blendRadius,false);
const exteriorSites=worldArtSpec.loaded?shrineSpots.map((s,i)=>planet.levelSite('science-portal-'+i,s.dir,worldArtSpec.gate.levelRadius,worldArtSpec.gate.blendRadius,false)):[];
planet.rebuildTerrain();
const overlookReseat=scatter.reseat();
const worldTrails=worldArtSpec.loaded?planWorldTrails(planet,landingDir,shrineSpots,scatter,forageSpots,legendSpots,trailPlan,worldArtSpec.routes):null;
const planetPathAt=d=>Math.max(trailPlan.pathAt(d),worldTrails?.pathAt(d)||0);
planet.paintTrail(planetPathAt);
// Authoring/site selection stays analytic; movement follows the rendered soil triangles.
planet.enableMeshGround({step:.025});
const meshGroundReseat=scatter.reseat();

// 잔디 카펫 — 지면을 덮는 한 장. 풀을 개수로 흩뿌리는 대신 바닥이 통째로 흐물거린다.
// 산포물과 같은 바이옴 판정을 쓰므로 둘이 어긋날 수 없다.
const carpet = buildGrassCarpet(engine.scene, planet, { grassAt: d => scatter.grassAt(d)*THREE.MathUtils.smoothstep(d.angleTo(landingDir)*R,2.64,2.95), pathAt: planetPathAt });
const meadowField=applyMeadowField([planet.mesh,carpet.mesh],planet,trailPlan,worldTrails);
// Finalize after the last paint and per-triangle UV seam; scenery stays unchanged.
const terrainIndex=compactPlanetTerrain(planet,carpet,engine.renderer.capabilities.isWebGL2||engine.renderer.extensions.has('OES_element_index_uint'));
// Grass needs small interaction clearings, not the 10.5m tree exclusion.
const nearGrass=(dir)=>planetPathAt(dir)>.25||dir.angleTo(landingDir)<3/R||dir.angleTo(trailPlan.overlook)<2.6/R||dir.angleTo(trailPlan.waterway)<6/R||shrineSpots.some(s=>dir.angleTo(s.dir)<4.8/R)||forageSpots.some(s=>dir.angleTo(s.dir)<4.5/R)||legendSpots.some(s=>dir.angleTo(s.dir)<4.5/R);
const meadow = buildMeadowDetail(engine.scene,planet,carpet,{grassAt:scatter.grassAt,exclude:nearGrass,landingDir,pathAt:planetPathAt});

// 사당 — 이 세계에서 유일하게 각진 것. 빛기둥이 능선 너머에서도 "저기 뭔가 있다"를 만든다.
// 겉모습도 사당마다 다르다. 능선 너머에서는 색과 윤곽만 남으므로
// 그 둘이 같으면 여섯 사당은 아이에게 한 곳이다.
const shrines = buildShrines(engine.scene, planet, shrineSpots, SHRINES.map((s) => s.theme));
// 첫 언덕의 관측대 쪽을 바라본다. 들길과 능선길은 둘 다 열려 있다.
(function faceFirstHill() {
  const up = player.position.clone().normalize();
  const to = planet.surfaceAt(trailPlan.overlook).sub(player.position);
  to.addScaledVector(up, -to.dot(up));
  if (to.lengthSq() < 1e-9) return;
  player.heading.copy(to.normalize());
  player.syncMesh();
  engine.camFwd.copy(player.heading); engine.camUp.copy(player.up);
})();

// ── 사당 안팎 전환 ────────────────────────────────────────────────────────
// 행성과 사당은 서로 다른 Scene이다. engine.setScene으로 갈아 끼우고,
// 어느 쪽을 도는지는 mode 하나가 정한다. 상태기계를 더 만들지 않는다.
const roomActor = new RoomActor(player.mesh, player.body, player.footOffset, []);

// 사당마다 자기 내부를 갖는다. 처음 들어갈 때 짓고 캐시한다 —
// 여섯을 미리 지으면 첫 로딩이 길어지고, 아이가 한 판에 여섯을 다 도는 일은 드물다.
const rooms = new Map();
let coopRoom = null, coopRunning = false, coopOrigin = null;
function roomFor(shrine) {
  const i = shrines.shrines.indexOf(shrine);
  const key = i < 0 ? 0 : i % SHRINES.length;
  if (coopRunning && key === 0) return coopRoom;
  if (!rooms.has(key)) {
    const r = buildRoom(SHRINES[key]);
    rooms.set(key, r);
    console.log(`[shrine] 내부 '${r.spec.id}' 지음 — ${r.spec.name} · ${r.spec.unit}`);
  }
  return rooms.get(key);
}

let mode = 'title';                  // 'title' | 'lab' | 'planet' | 'room'
let activeShrine = null;
let room = null;                     // 지금 들어가 있는 사당의 내부
let cleared = false;                 // 이번 사당을 깼나
// 잠깐 뜨는 알림(실패 안내·사당 이름·방 목표).
// ★ 여기 문장들이 **해요체**였다 — "수첩에 적었어요", "밖으로 나가요".
//   그런데 주인공의 혼잣말은 전부 했다체다("돌아왔다", "미끼를 걸었다").
//   같은 함수 안에서 "🪤 미끼를 걸었다"와 "📓 …적었어요"가 나란히 있었다.
//   해요체로 말하는 사람은 이 게임에 **없다.** 그건 튜토리얼의 목소리고,
//   그 목소리가 끼어드는 순간 이 화면은 한 사람의 일지가 아니게 된다.
//   전부 주인공의 목소리로 맞춘다.
let noteMsg = null, noteT = 0;
let gameDone = false;                // 여섯째 구슬 뒤 — 소포를 부칠 차례
let lastSeg = null;                  // 방이 바뀌는 순간을 잡는다
let briefWant = null;                // 띄울 방 안내(대사가 끝나기를 기다린다)
let sawNote = false;                 // 수첩을 한 번이라도 펴 봤나(오프닝)
let lastSite = null;                 // 채집 자리가 바뀌는 순간을 잡는다
const savedPlanet = { pos: new THREE.Vector3(), heading: new THREE.Vector3() };

// 화면 아래 조작 안내 — **가진 것만 적는다.**
// 소포를 열기 전부터 "N 수첩"이라고 적혀 있으면, 눌러도 아무 일이 없는 키를
// 게임이 먼저 알려 준 셈이 된다. 오프닝에서 소포를 열 이유도 그만큼 흐려진다.
const hintEl = document.getElementById('hint');
const narrowHint=matchMedia('(max-width: 940px), (max-height: 520px)');
narrowHint.addEventListener('change',()=>{if(window.game)refreshHint();});
function refreshHint() {
  if (!hintEl) return;
  if (!touch.visible && mode==='planet' && narrowHint.matches) {
    hintEl.textContent='WASD 이동 · 드래그 시점 · E 조사 · Space 점프'+(player.canGlide?' · 길게 눌러 활공':'');
    return;
  }
  const base = touch.visible
    ? '왼쪽 절반 이동 · 오른쪽 절반 시점 · 버튼으로 E·점프'
    : 'WASD/방향키 이동 · 마우스 드래그 시점 · 휠 줌 · Shift 달리기 · Space 점프 · E 상호작용';
  // ★ 지도는 이제 수첩의 한 면이다(별). 그래서 안내도 하나로 준다 —
  //   "M 지도 · N 수첩"이 아니라 "N 수첩(별·물음·들·편지·부엌)"이다.
  const extra = [];
  if (notebook.has) extra.push(touch.visible ? '📓 수첩' : 'N 수첩 · 1~5 넘기기');
  if (mapPage.has) extra.push(touch.visible ? '🗺 지도' : 'M 지도');
  if (player.canGlide && mode === 'planet') extra.push(touch.visible ? '점프 길게 — 활공' : 'Space 유지 — 활공');
  hintEl.textContent = base + (extra.length ? ' · ' + extra.join(' · ') : '');
}

const promptEl = document.getElementById('prompt');
// 줄바꿈한 안내의 실제 높이를 따른다. 좁은 화면에서도 알림이 안내문을 덮지 않는다.
if (promptEl) new ResizeObserver(() => {
  document.documentElement.style.setProperty('--prompt-height', `${promptEl.offsetHeight}px`);
}).observe(promptEl);
function setPrompt(text) {
  if (!promptEl) return;
  if (text) { promptEl.textContent = text; promptEl.classList.add('show'); }
  else promptEl.classList.remove('show');
}

// 알림 — **프롬프트와 다른 줄.** 방금 무슨 일이 있었는지와 지금 무엇을 누를 수
// 있는지는 다른 정보다. 예전엔 알림이 프롬프트를 통째로 덮어서, 사당에 들어선
// 3.4초 동안 터치 E 버튼이 사라졌다(버튼은 프롬프트가 'E '로 시작할 때만 뜬다).
// 대사가 떠 있으면 알림은 접는다 — 두 장이 겹치면 둘 다 안 읽힌다.
const noteEl = document.getElementById('note');
function setNote(text) {
  if (!noteEl) return;
  if (text) { noteEl.textContent = text; noteEl.classList.add('show'); }
  else noteEl.classList.remove('show');
}

// ★ 관문마다 소리를 걸면 파일 열 개를 고쳐야 하고, 하나 빠뜨리면 그 방만 조용해진다.
//   전부 `held`로 손에 든 것을 말하므로 **바뀐 것만 보면** 된다 —
//   빈손→물건은 집기, 물건→빈손은 놓기, 안 바뀌었으면 자리에 넣거나 돌린 것이다.
//   계약을 하나 더 만들지 않고 이미 있는 것을 읽는다.
const carryPresentation=new CarryPresentation();
function handSfx(obj, run) {
  const before = obj.held;
  const did=run(),after=obj.held;
  if(!did&&before===after)return did;
  if(hasHeld(before)===hasHeld(after))sfx('lever');
  else sfx(hasHeld(after)?'pick_up':'put_down');
  carryPresentation.accepted(roomActor,obj,before,after);
  return did;
}

// 실패 — 방 처음으로. 사당 처음이 아니다.
// 레이저에서 몇 번 죽고 사당 입구로 쫓겨나면 아이는 그만둔다.
function failTo(seg, msg) {
  sfx('gate_fail');
  noteMsg = `💫 ${msg}`; noteT = 1.6;
  roomActor.setAt(0, seg.z1 - 1.4, -1);
  // ★ 틀려서 방 처음으로 돌아온 사람이 가장 안내가 필요한 사람이다.
  //   벌이 아니라 도움이다("틀려도 벌하지 않는다").
  if (room && room.goals[seg.id]) brief.show(seg.name, room.goals[seg.id], seg.act);
}
const segOf = (id) => room.dungeon.rectOf(id);

async function prepareShrine(){
  // Prepare the final lighting, puzzle meshes and character before revealing
  // the room. Drawing temporary materials first compiles extra shader variants.
  await Promise.all([room.ready,room.final?.heritagePromise,engine.interiorArt?.ready]);
  fill.intensity=FILL_ROOM;
  await engine.prepareFirstFrame();
  input.reset();
}

let preparingFieldEntry=false;
async function enterFromField(shrine){
  if(preparingFieldEntry)return;
  if(debugDepth||coopRunning){enterShrine(shrine);return}
  preparingFieldEntry=true;
  loop.stop();input.reset();
  const spec=SHRINES[shrines.shrines.indexOf(shrine)];
  const hide=joined?expedition.showPassage(spec.name):null;
  if(!joined&&load)load.style.display='flex';
  try{
    // Finish the current outdoor tick and let the transition paint first.
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const candidate=roomFor(shrine);
    if(candidate.fireAdventure)await candidate.ready;
    enterShrine(shrine);
    if(mode==='room')await prepareShrine();
  }catch(error){
    console.error('Shrine entry',error);
    if(mode==='room')exitShrine();
    noteMsg='사당을 열지 못했다. 연결을 확인한 뒤 다시 시도하자';noteT=5;
  }finally{
    if(hide)hide();else if(load)load.style.display='none';
    preparingFieldEntry=false;input.reset();
    if(!document.hidden)loop.start();
  }
}

let enteringFire = null;
function enterShrine(shrine) {
  const candidate=roomFor(shrine);
  if(candidate.fireAdventure && shrine.cleared){noteMsg='불의 신전은 밀봉되었다 — 수첩에 지혜가 남았다';noteT=3;return;}
  if(candidate.fireAdventure && candidate.loading){
    if(enteringFire!==shrine){enteringFire=shrine;noteMsg='불의 신전을 불러오는 중이다';noteT=10;candidate.ready.then(()=>{if(enteringFire===shrine){enteringFire=null;enterShrine(shrine);}});}
    return;
  }
  if(candidate.error){noteMsg='신전 자료를 불러오지 못했다 · 새로 고침 후 다시 시도하자';noteT=8;return;}
  if(!coopRunning && shrine?.cleared && shrines.shrines.indexOf(shrine)===0){noteMsg='균형의 사당은 밀봉되었다 — 수첩에 지혜가 남았다';noteT=3;return;}
  room = roomFor(shrine);
  lastSeg = null;
  // 첫 입장에 깬 사당 수로 단계를 정한다. 이어하기는 퍼즐 배치와 그 단계를 함께 지킨다.
  // 여섯을 다 깨면 clearedCount가 6이 되는데, 그대로 쓰면 별 문자열이
  // repeat(-1)로 터진다. 단계는 0~5로 묶는다.
  const tier = !coopRunning && room.hasProgress ? room.runTier : Math.min(5, shrines.clearedCount());
  room.applyTier(tier);
  // 이미 깬 사당은 그대로 둔다 — 지나온 곳을 다시 잠그지 않는다.
  // 진행 중인 사당은 첫 입장의 난이도와 장치를 함께 이어간다.
  if (coopRunning) room.restart();
  else if (!shrine.cleared) { if (!room.hasProgress) room.restart(); }
  else {
    for (const g of room.gates) { g.solved = true; room.dungeon.openDoor(g.room); }
    room.prize.taken = true; room.prize.group.visible = false;
    room.finishWater?.();
    if (!room.hasProgress) room.finishLegacy?.();
  }
  roomActor.rects = room.dungeon.rects;
  delete roomActor._in;
  if(room.fireAdventure)roomActor._in=(x,z)=>room.world.contains(x,z,roomActor.position.y);
  roomActor.obstacles = room.obstacles;
  roomActor.slip = 0;                  // 얼음 방에서 나가다 만 상태가 다음 사당에 묻지 않게
  roomActor.freeCam = !!room.dungeon.open || !!room.fireAdventure;
  cleared = coopRunning ? false : shrine.cleared;
  savedPlanet.pos.copy(player.position);
  savedPlanet.heading.copy(player.heading);
  activeShrine = shrine;
  player.resetTraversal();
  mode = 'room';
  input.reset();
  engine.scene.remove(player.mesh);
  contact.visible = false;
  room.scene.add(player.mesh);
  roomActor.setAt(0, ENTRY_Z, -1);
  room.resume?.(roomActor); room.hasProgress = true;
  engine.setScene(room.scene);
  roomActor.updateCamera(engine.camera, input, 0);
  // 들어서면 어디에 왔는지 3초간 알린다. 사당마다 다른 곳이라는 게 첫 정보여야 한다.
  // ★ "난이도 ★☆☆☆☆☆"가 떴다. "틀려도 벌하지 않는다"고 적어 두고 들어가기 전에
  //   겁을 주고 있었다. 게다가 별 수는 깬 개수일 뿐이라 실제 사고량과도 맞지 않았다.
  //   몇 번째인지만 말한다 — 그건 사실이고, 겁이 아니다.
  sceneBgm(room.spec.id);
  refreshHint();
  noteMsg = `⛩ ${room.spec.name} — ${room.spec.unit} · 여섯 중 ${tier + 1}번째`;
  if(room.migratedWater){noteMsg='물의 신전이 새로워졌다 · 완료 방과 보상은 유지된다';room.migratedWater=false;}
  if(room.migratedFire){noteMsg='불의 신전이 새로워졌다 · 완료 구간과 기존 기록은 유지된다';room.migratedFire=false;}
  noteT = 3.4;
  setPrompt(null);
  saveProgress();
}

function exitShrine() {
  const origin=coopRunning?coopOrigin:null;
  room?.captureCheckpoint?.(roomActor);
  brief.hide(); briefWant = null;
  roomActor.freeCam = false;
  delete roomActor._in;
  sceneBgm('planet');
  // 구슬을 주울 때 이미 기록했다. 여긴 그물 — markCleared는 두 번 불려도 아무 일도 안 한다.
  if (cleared && !coopRunning) shrines.markCleared(activeShrine);
  coopRunning = false;
  coopOrigin = null;
  mode = 'planet';
  if (room) room.scene.remove(player.mesh);
  engine.setScene(planetScene);
  engine.scene.add(player.mesh);
  contact.visible = true;
  player.position.copy(savedPlanet.pos);
  player.heading.copy(savedPlanet.heading);
  player._initFrame(); player.resetTraversal();
  engine.camFwd.copy(player.heading); engine.camUp.copy(player.up);
  engine._camPlaced = false;
  activeShrine = null;
  if(origin?.mode==='lab'){
    mode='lab';planetScene.remove(player.mesh);lab.scene.add(player.mesh);contact.visible=false;
    roomActor.rects=lab.rects;roomActor.obstacles=lab.obstacles;roomActor.freeCam=!!lab.starsail;
    roomActor.setAt(origin.position.x,origin.position.z,-1,origin.position.y);roomActor.heading.copy(origin.heading);roomActor.camYaw=origin.yaw;roomActor.syncMesh();
    engine.setScene(lab.scene);roomActor.updateCamera(engine.camera,input,0);sceneBgm('lab');
  }
  refreshHint();
  input.reset(); saveProgress();
  setPrompt(null);
  if(joined && expedition.direct && !origin)queueMicrotask(()=>{
    if(!dialogue.active)expedition.leave();
  });
}

// 구슬을 주운 순간 — 지킴이가 말하고, 수첩 한 줄이 채워지고, 다음 갈 곳이 나온다.
// 마지막 사당이면 여기서 이야기가 끝난다.
function onOrb() {
  saveProgress();
  const id = room.spec.id;
  const k = KEEPERS[id];
  const last = shrines.clearedCount() >= shrines.shrines.length;  // 이미 이번 것까지 세어져 있다
  dialogue.play(`orb-${id}`, k.who, k.orb, () => {
    notebook.draw();
    if (!last) {
      // 아직 남았으면 다음 갈 곳을 한마디. 이름도 방향도 대지 않는다.
      const b = beckonNearest(savedPlanet.pos);
      if (b) dialogue.play(`next-${id}`, k.who, b);
      else noteMsg = '✨ 수첩 한 줄이 채워졌다 — 이제 나가자', noteT = 2.6;
    } else {
      playEnding();
    }
  });
  if (!dialogue.active) { noteMsg = '✨ 지혜의 구슬을 얻었다 — 이제 나가자'; noteT = 2.6; }
}

function playEnding(i = 0) {
  const ending = joined ? ENDING_COAST : ENDING;
  if (i >= ending.length) {
    gameDone = true;
    // 해안에서 온 여행자는 범선에서 소포를 부치지 않는다. 밖의 눈언덕과 바람고개로 이야기가 이어진다.
    if(joined){
      noteMsg='✨ 수첩을 다 채웠다 — 밖의 눈을 보러 가자';noteT=5;
      saveProgress();return;
    }
    lab.markDone(); saveProgress();
    noteMsg = '✨ 수첩을 다 채웠다 — 범선으로 돌아가자'; noteT = 3.4; return;
  }
  const [id, who, lines] = ending[i];
  dialogue.play(id, who, lines, () => playEnding(i + 1));
}

// 실내 받침등 — 주인공이 실루엣이 되지 않을 만큼만.
//
// ★ 아트 바이블 §2는 **고정 조명**이다. 따라다니는 불은 그 예외고, 예외인 이유를
//   적어 둔다. 사당은 어두운 게 의도다(그림자 사당은 lamp 0.3이라 거의 깜깜하다).
//   그런데 어두운 것과 **내 캐릭터가 안 보이는 것**은 다른 문제다. 렌더 타깃에서
//   재 보니 사당 안 캐릭터가 화면 밝기 55/255였다 — 옷 색도 모자 색도 안 읽힌다.
//   그래서 방을 밝히지 않고 **캐릭터만** 받친다: 사거리 4.2u, 감쇠 2.0이라
//   1u만 벗어나도 없는 것과 같고 바닥에 빛웅덩이가 생기지 않는다.
//   메시의 로컬 −Z가 뒤쪽이고 카메라는 늘 뒤에 있으므로, 보이는 면이 밝아진다.
const fill = new THREE.PointLight(0xffe9cf, 0, 4.2, 2.0);
fill.position.set(0, 1.7, -1.3);
player.mesh.add(fill);
const FILL_ROOM = 2.8, FILL_LAB = 1.8;   // 연구실은 갓등 셋이 이미 밝다

let _windT = 0;
// 발밑 접지 자국 — 잔디가 눌린 것처럼 보이는 어두운 원반.
// 그림자만으로는 캐릭터가 지면에 "닿아" 있는 느낌이 약하다. 이 원반 하나가 그걸 만든다.
const contact = new THREE.Mesh(
  new THREE.CircleGeometry(0.42, 14),
  new THREE.MeshBasicMaterial({ color: 0x2c3a24, transparent: true, opacity: 0.28, depthWrite: false }),
);
contact.material.userData.outlineParameters = { visible: false };
contact.renderOrder = 1;
engine.scene.add(contact);

const _cUp = new THREE.Vector3();
const _CZ = new THREE.Vector3(0, 0, 1);   // CircleGeometry의 법선은 +Z다

function step(dt) {
  if(mode==='room'&&(room?.spec.id==='balance'||room?.waterAdventure)&&room.final.eventStarted&&dialogue.active&&!hasOpenOverlay()&&!document.hidden){
    room.final.eventClock=(room.final.eventClock||0)+dt;
    if(room.final.eventClock>=4.5){room.final.eventClock=0;dialogue.next();}
  }
  shipView.update();
  questGuide.update(dt, hasOpenOverlay() || dialogue.active || brief.isOpen || title.isEnding);
  waterBracelet.update(hasOpenOverlay() || dialogue.active || brief.isOpen || title.isEnding || document.hidden);
  touch.update();
  const intent = input.poll();
  if (mode === 'lab' && notebook.has && notebook.isOpen) sawNote = true;
  const reading = hasOpenOverlay() || dialogue.active;
  player.body.userData.hasNotebook=notebook.has;
  const carryingDevice=mode === 'room' && room ? !!carriedItem(room) : mode==='planet'&&!!waterway.held;
  player.body.userData.carrying=!!carryingDevice;
  if(player.body.userData.navigator&&notebook.isOpen&&!document.hidden)animateLimbs(player.body,dt,false,false,{reading:true});
  if (dialogue.active && intent.action && !notebook.isOpen) { dialogue.next(); intent.action = false; }
  else if (brief.isOpen && intent.action) { brief.hide(); intent.action = false; }
  fill.intensity = mode === 'planet' ? 0 : mode === 'lab' ? FILL_LAB : FILL_ROOM;
  if (!debugDepth && (document.hidden || title.isEnding || reading || resumeFrame)) {
    syncSeparationHands(roomActor,mode==='room'?room:null,true);
    waterBraceletFx.update(dt,mode==='room'?room:null,roomActor,engine.camera,true);
    input.reset();
    // 닫는 프레임에 남아 있던 점프·이동이 한 번 더 실행되지 않게 한다.
    resumeFrame = reading;
    setPrompt(null); setNote(null);
    return;
  }
  if (noteT > 0) noteT -= dt;
  setNote(noteT > 0 && !dialogue.active ? noteMsg : null);
  if (mode === 'title') { waterBraceletFx.hide();stepTitle(dt); return; }
  if (mode === 'lab') stepLab(dt, intent);
  else if (mode === 'room') stepRoom(dt, intent);
  else stepPlanet(dt, intent);
  carryPresentation.update(roomActor,mode==='room'?room:null,dt);
  syncSeparationHands(roomActor,mode==='room'?room:null);
  syncInteriorScene(engine.scene,dt);
  // Wrist matrices are sampled after the actor's animation and room update.
  waterBraceletFx.update(dt,mode==='room'?room:null,roomActor,engine.camera,hasOpenOverlay()||dialogue.active||brief.isOpen);
  if (intent.action || intent.waterPower || intent.waterTool) saveProgress(true);
}

// ── 시작 화면 ────────────────────────────────────────────────────────────────
// 표지(assets/cover.jpg)와 **같은 자리**다. 그림을 붙이는 게 아니라 거기 실제로
// 서서 실제로 렌더한다 — 링크에서 본 것과 열었을 때가 어긋나면 안 된다.
//
// ★ 처음엔 주인공을 사당 둘레로 걷게 하려 했다. 그런데 원을 유지하려면 속도가
//   **반드시 접선**이어야 하고, 그러면 사당은 늘 옆구리에 온다 — 표지의
//   "앞을 보고 걸어간다"가 성립하지 않는다. 억지로 안쪽으로 틀면 나선으로 빨려든다.
//   그래서 사람은 서서 사당을 보고, **카메라가 아주 느리게 숨쉰다.**
//   풀·나무는 바람 셰이더가 흔들고 빛기둥은 제 박자로 뛴다 — 정지 화면이 아니다.
const TITLE_AWAY_DEG = 11;             // 사당에서 이만큼 떨어져 선다(표지와 같은 값)
let titleSpin = 0;                     // 사당 둘레 어느 쪽에 설지 — 아래에서 고른다
let titleClear = 0;                    // 그 자리의 시야 여유(검사가 본다)
let titleT = 0;
const _tU = new THREE.Vector3(), _tF = new THREE.Vector3(), _tS = new THREE.Vector3();
const _tAt = new THREE.Vector3(), _tEye = new THREE.Vector3(), _tLook = new THREE.Vector3();

// ★ 처음엔 사당 둘레 아무 자리에나 세웠다. 그랬더니 세로 폰에서 카메라가 뒤로
//   물러나는 순간 **전나무 한 그루가 화면을 통째로 막고 주인공이 사라졌다.**
//   자리를 손으로 골라 박아 둘 수도 있지만, 지형을 손보면 조용히 다시 막힌다.
//   그러니 **살 때마다 고른다** — 사당 둘레를 10°씩 돌며 앞뒤 시선줄이 가장
//   비어 있는 자리를 찾는다. 검사 N이 그 여유를 잰다.
function pickTitleSpin() {
  const sd = shrines.shrines[0].dir.clone().normalize();
  const ax = new THREE.Vector3().crossVectors(sd, new THREE.Vector3(0, 1, 0)).normalize();
  const shrinePos = planet.surfaceAt(sd, new THREE.Vector3());
  // 후보는 사당에서 13u 원 위에 있으므로, 사당에서 34u 밖의 나무는 볼 것도 없다
  const near = [];
  const _p = new THREE.Vector3();
  for (const c of scatter.colliders) {
    planet.surfaceAt(c.dir, _p);
    if (_p.distanceTo(shrinePos) < 34) near.push({ p: _p.clone(), r: c.r });
  }
  const P = new THREE.Vector3(), F = new THREE.Vector3(), q = new THREE.Vector3();
  let best = 0, bestScore = -1;
  for (let spin = 0; spin < 360; spin += 10) {
    const stand = sd.clone()
      .applyAxisAngle(ax, TITLE_AWAY_DEG * Math.PI / 180)
      .applyAxisAngle(sd, spin * Math.PI / 180).normalize();
    planet.surfaceAt(stand, P);
    F.copy(sd).addScaledVector(stand, -sd.dot(stand)).normalize();
    let clear = 99;
    for (const c of near) {
      if (c.p.distanceTo(P) > 18) continue;
      // 뒤(카메라가 앉을 자리)와 앞(사당까지의 시선) 둘 다 비어야 한다
      for (let d = -10; d <= 12; d += 0.5) {
        if (d > -2.5 && d < 2) continue;
        q.copy(P).addScaledVector(F, d);
        const gap = c.p.distanceTo(q) - c.r;
        if (gap < clear) clear = gap;
      }
    }
    if (clear > bestScore) { bestScore = clear; best = spin; }
  }
  titleSpin = best; titleClear = bestScore;
  return { spin: best, clear: +bestScore.toFixed(2) };
}

function placeTitleActor() {
  const sd = shrines.shrines[0].dir.clone().normalize();
  const ax = new THREE.Vector3().crossVectors(sd, new THREE.Vector3(0, 1, 0)).normalize();
  const stand = sd.clone().applyAxisAngle(ax, TITLE_AWAY_DEG * Math.PI / 180)
    .applyAxisAngle(sd, titleSpin * Math.PI / 180).normalize();
  planet.groundSurfaceAt(stand, player.position);
  player.up.copy(stand);
  // 사당 쪽을 본다 — 서 있는 자리의 접평면에 투영한 방향
  player.heading.copy(sd).addScaledVector(stand, -sd.dot(stand)).normalize();
  player._initFrame(); player.syncMesh();
}

function stepTitle(dt) {
  titleT += dt;
  // 주기를 서로 어긋나게 둔다. 같은 주기로 묶으면 8초짜리 루프인 게 눈에 보인다.
  const yaw = Math.sin(titleT * 0.090) * 0.20;
  // ★ 이 구도는 표지(1200×630, 1.90:1)에서 잡았다. three의 fov는 **세로**라서
  //   같은 값으로 세로로 긴 창에 띄우면 가로 화각이 확 좁아진다.
  //   처음엔 "좁으면 뒤로 빼자"로 했는데, 세로 폰(0.46:1)에서 카메라가 11u 뒤로
  //   물러나면서 **앞의 나무가 화면을 통째로 막고 주인공이 사라졌다.**
  //   좁은 화면에서 둘을 다 담는 길은 뒤로 빼는 게 아니라 **세로로 세우는 것**이다 —
  //   옆으로 벌린 값을 0으로 좁히고 카메라를 올려, 주인공 위에 사당이 오게 한다.
  const t = Math.min(1, Math.max(0, (1.90 - engine.camera.aspect) / 1.35));
  const dist = (3.40 + Math.sin(titleT * 0.062) * 0.55) * (1 + 0.85 * t);
  const sideOff = -1.9 * (1 - 0.85 * t);
  const lookSide = 1.7 * (1 - 0.85 * t);
  const high = (1.35 + Math.sin(titleT * 0.050) * 0.18) * (1 + 0.70 * t);
  // 카메라를 올린 만큼 겨냥은 낮춘다 — 그래야 주인공이 화면 위쪽으로 올라가고
  // 아래에 "눌러 시작"이 앉을 자리(맨 잔디)가 남는다.
  const lookUp = 3.2 - 0.2 * t;

  _tU.copy(player.up);
  _tF.copy(player.heading).applyAxisAngle(_tU, yaw).normalize();
  _tS.crossVectors(_tU, _tF).normalize();
  _tAt.copy(player.position);

  // 카펫이 지형보다 0.15u 높다(stepPlanet과 같은 보정). 안 하면 발이 잠긴다.
  _cUp.copy(player.position).normalize();
  player.mesh.position.copy(player.position).addScaledVector(_cUp, carpet.liftAt(_cUp));
  contact.position.copy(player.mesh.position).addScaledVector(_cUp, 0.03);
  contact.quaternion.setFromUnitVectors(_CZ, _cUp);

  _tEye.copy(_tAt).addScaledVector(_tF, -dist).addScaledVector(_tS, sideOff).addScaledVector(_tU, high);
  _tLook.copy(_tAt).addScaledVector(_tF, 14).addScaledVector(_tS, lookSide).addScaledVector(_tU, lookUp);
  engine.camera.position.copy(_tEye);
  engine.camera.up.copy(_tU);
  engine.camera.lookAt(_tLook);
  if (engine.camera.fov !== 50) { engine.camera.fov = 50; engine.camera.updateProjectionMatrix(); }
  // 카메라가 움직였으니 하늘·안개도 따라와야 한다
  scatter.updateFocus(player); sky.update(player, engine.camera,dt);
  ridgeFlight.update(dt,player);
  _windT += dt;
  scatter.update(_windT);
  carpet.update(_windT);
  meadow.update(_windT,player.position);
  landing.update(dt, player.position, engine.camera.position);
}

// 시작 화면 → 지하 연구실. 여기가 실제 게임의 첫 프레임이다.
function startFromTitle(resume = false) {
  input.reset();
  player.resetTraversal();
  saveEnabled = canPersist;
  if (windPreview && !resume) {
    lab.importState({ version: 1, dials: [3, 5, 8], hasNote: true, read: true,
      open: true, done: false, sent: false, parcelRecovered: true });
    notebook.setHas(true);
    landOnPlanet(true);
    return;
  }
  sceneBgm('lab');     // 없으면 조용할 뿐이다
  mode = 'lab';
  roomActor.freeCam = false;
  planetScene.remove(player.mesh);
  contact.visible = false;
  lab.scene.add(player.mesh);
  roomActor.rects = lab.rects;
  roomActor.freeCam = !!lab.starsail;
  roomActor.obstacles = lab.obstacles;
  roomActor.setAt(0, lab.ENTRY_Z, -1);
  engine.setScene(lab.scene);
  engine.camera.fov = 62; engine.camera.updateProjectionMatrix();   // 실내 화각으로 되돌린다
  roomActor.updateCamera(engine.camera, input, 0);
  refreshHint();
  flash.play('#e8f6ff', 560);
  if (resume && savedGame) restoreProgress(savedGame.progress);
  else if(!joined) dialogue.play('op-wake', ...OPENING.wake);
  saveProgress();
  if (!canPersist) showSaveNotice('이전 기록을 유지했다 · 이번 탐사는 저장되지 않는다');
}

// ── 지하 연구실 ──────────────────────────────────────────────────────────────
// 사당 실내와 같은 걸음(RoomActor)을 쓴다. 여긴 관문이 없고 만질 것이 셋뿐이다 —
// 소포 · 다이얼 셋 · 포탈. 그 셋이 곧 걷기·E·N 연습이다.
function stepLab(dt, intent) {
  roomActor.update(dt, intent, engine.camera);
  roomActor.updateCamera(engine.camera, input, dt);
  lab.update(dt);

  setPrompt(lab.prompt(roomActor.position));

  // 계단 앞에 처음 서면 왜 안 올라가는지 한 번 말한다. play가 id로 한 번만 건다.
  if (lab.nearStairs(roomActor.position)) dialogue.play('op-stairs', ...OPENING.stairs);

  // ★ 수첩 내용을 대사로 요약해 주지 않는다. **직접 펴 본 뒤에** 감상만 붙인다 —
  //   읽는 건 아이가 한다. 수첩이 열려 있는 동안은 대사창이 그 아래 깔리므로
  //   (수첩 z 40, 대사창 z 35) 닫은 다음에 건다.
  if (notebook.has && notebook.isOpen) sawNote = true;
  if (sawNote && !notebook.isOpen && !lab.state.read) {
    lab.markRead();
    dialogue.play('op-read', ...OPENING.read);
  }

  if (!intent.action || dialogue.active) return;
  const did = lab.interact(roomActor.position);
  if (did === 'recover') {
    noteMsg = '소포를 건져 올렸다'; noteT = 2.5; saveProgress();
  } else if (did === 'parcel') {
    notebook.setHas(true); refreshHint();
    dialogue.play('op-parcel', ...OPENING.parcel);
    // 프롬프트로 상주시키면 방의 95%에서 같은 문구가 뜬다(감사에서 확인).
    // 한 번, 잠깐 알리고 사라진다.
    // 키 이름은 아래 안내줄이 갖는다 — 터치 기기엔 N이 없고 📓 버튼이 있다.
    noteMsg = `📓 ${touch.visible ? '' : 'N — '}수첩을 펴 보자`; noteT = 4.5;
  } else if (did === 'solved') {
    dialogue.play('op-solved', ...OPENING.solved);
  } else if (did === 'go') {
    requestFieldArt();
    landOnPlanet();
  } else if (did === 'send') {
    // 답을 뜯어내고 소포에 넣는다. 말이 끝나면 끝 카드 — 누르면 처음으로.
    setPrompt(null);
    dialogue.play('ending-home', ...ENDING_HOME, () => { flash.play('#e8f6ff', 900); saveProgress(); if(!joined)title.endCard(); });
  }
}

// 연구실 → 별. 첫 번째만 대사가 붙고, 그 뒤로는 그냥 오간다.
function landOnPlanet(startAtRidge = false,quiet = false) {
  input.reset();
  mode = 'planet';
  lab.scene.remove(player.mesh);
  engine.setScene(planetScene);
  engine.scene.add(player.mesh);
  contact.visible = true;
  player.position.copy(landing.pos);
  if (startAtRidge) {
    const ridge = trailPlan.routes[0].dirs;
    player.position.copy(planet.surfaceAt(ridge.at(-3).clone().lerp(ridge.at(-2), .5).normalize()));
  }
  planet.projectToSurface(player.position);
  const firstLook = planet.surfaceAt(trailPlan.overlook).sub(player.position);
  const landingUp = player.position.clone().normalize();
  player.heading.copy(firstLook.addScaledVector(landingUp, -firstLook.dot(landingUp)).normalize());
  player._initFrame(); player.resetTraversal();
  engine.camFwd.copy(player.heading); engine.camUp.copy(player.up);
  engine._camPlaced = false;
  mapPage.setHas(true); refreshHint();
  engine.camColliders=worldCamera.query(player.position,input.camDist);
  engine.updateCamera(player, input, 0);
  scatter.updateFocus(player); sky.update(player, engine.camera);
  setPrompt(null);
  // 삼 년을 붙든 장치가 처음 작동한 순간이다. 예전엔 씬만 갈아 끼웠다 —
  // 화면에서는 아무 일도 안 일어났다. 한 번뿐인 장면은 한 번뿐이게 보여야 한다.
  flash.play('#e8f6ff', 720);
  sfx('portal'); sceneBgm('planet');
  if (startAtRidge) {
    noteMsg = joined&&expedition.book.glider?'바람종 너머 금빛 제비깃을 따라 활공해 보자.':'바람고개 능선이다. 돌 관측대 옆에 활공막이 보인다.';
    noteT = 4;
  } else {
    landing.arrive();
    if(!quiet)dialogue.play('op-arrive', ...OPENING.arrive);
  }
  saveProgress(startAtRidge);
}

// ★ 검사용 — A·B·C·E는 **행성 위에서만** 뜻이 있다.
//   __selftest의 runStraight는 step()을 부르는데, step()은 이제 mode를 보고
//   갈린다. 연구실에서 부르면 stepLab으로 가서 플레이어가 한 발짝도 안 움직이고,
//   그러면 "표면 밀착 편차 0.00e+0 · 대원 복귀 0.00"이 찍힌다.
//   **통과가 아니라 아무것도 안 잰 것이다.** 아무것도 안 재고 초록불이 켜지는
//   검사는 없는 것보다 나쁘다 — 진짜로 깨졌을 때도 초록불이니까.
function withPlanetMode(fn) {
  if (mode === 'planet') return fn();
  const was = mode, wasParent = player.mesh.parent;
  const pos = player.position.clone(), head = player.heading.clone();
  if (wasParent) wasParent.remove(player.mesh);
  planetScene.add(player.mesh);
  engine.setScene(planetScene);
  mode = 'planet';
  try { return fn(); } finally {
    mode = was;
    planetScene.remove(player.mesh);
    if (wasParent) wasParent.add(player.mesh);
    engine.setScene(was === 'lab' ? lab.scene : (room ? room.scene : planetScene));
    player.position.copy(pos); player.heading.copy(head);
    player._initFrame(); player.syncMesh();
  }
}

// 별 → 연구실. 베이스캠프로 돌아간다.
function returnToLab() {
  if(joined)notebook.setHas(lab.state.hasNote);
  input.reset();
  player.resetTraversal();
  mode = 'lab';
  engine.scene.remove(player.mesh);
  contact.visible = false;
  lab.scene.add(player.mesh);
  roomActor.rects = lab.rects;
  roomActor.obstacles = lab.obstacles;
  roomActor.freeCam = !!lab.starsail;
  roomActor.slip = 0;
  roomActor.setAt(lab.CIRCLE.x, lab.CIRCLE.z + 2.6, 1);   // 포탈에서 방을 보고 선다
  engine.setScene(lab.scene);
  roomActor.updateCamera(engine.camera, input, 0);
  setPrompt(null);
  flash.play('#e8f6ff', 560);
  sfx('portal'); sceneBgm('lab');
  refreshHint();
  if(!joined||lab.state.open)dialogue.play('op-home', ...OPENING.home);
  saveProgress();
}

// 실내 — 관문 셋을 지나 신전으로. 통로 끝을 넘어서면 밖으로 나간다.
function stepFireRoom(dt,intent){
  const w=room.world;if(!w)return;
  w.setLow(quality.name==='low'||quality.name==='min');
  if(intent.action && roomActor.position.z>26 && !w.sanctum.frozen){exitShrine();return;}
  if(intent.action){const before=w.held,did=w.interact(roomActor);if(did)carryPresentation.accepted(roomActor,w,before,w.held);}
  w.animate(dt,roomActor);
  if(!w.sanctum.frozen){roomActor.update(dt,intent,engine.camera);w.afterMove(roomActor);}
  roomActor.updateCamera(engine.camera,input,dt);
  setPrompt(roomActor.position.z>26?'E — 사당 밖으로':w.prompt(roomActor));
  if(w.message){noteMsg=w.message;noteT=1.4;}
  if(w.sanctum.dialogue && !dialogue.active){
    const activeRoom=room,s=w.sanctum.mechanics;
    dialogue.play('fire-audience-v3','불꽃 수호자',FIRE_AUDIENCE.slice(s.state.line),()=>{
      if(room!==activeRoom||mode!=='room')return;
      w.sanctum.skip();saveProgress(true);
    },()=>{s.next();saveProgress(true);});
  }
  if(room.finishReward(roomActor)){
    cleared=true;shrines.markCleared(activeShrine);notebook.draw();
    const last=shrines.clearedCount()===SHRINES.length;
    exitShrine();flash.play('#ffdf9a',1100);sfx('orb_take');
    noteMsg='불꽃의 지혜를 얻었다 — 신전이 밀봉되었다';noteT=5;saveProgress();if(last)playEnding();return;
  }
  if(w.dirty){saveProgress(true);w.clearDirty();}
}

function stepRoom(dt, intent) {
  if(room.fireAdventure){stepFireRoom(dt,intent);return;}
  room.dungeon.update?.(dt);
  room.updateArchitecture?.(dt,roomActor);
  roomActor.update(dt, intent, engine.camera);
  roomActor.updateCamera(engine.camera, input, dt);

  // 카메라와 나 사이에 낀 판(닫힌 문·가림막)은 흐린다. 카메라를 가두는 대신이다.
  if (room.fadeVeils) room.fadeVeils(engine.camera.position.z, roomActor.position.z, dt);

  const { dungeon, gates, final, prize } = room;
  const seg = dungeon.segmentAt(roomActor.position.z);
  let prompt = null;

  // 새 방에 들어서면 목표를 한 번 알린다. 놓칠 수 없게 —
  // 벽의 판은 언제든 다시 읽을 수 있지만, 처음 한 번은 눈앞에 띄워야 한다.
  if (seg && seg.id !== lastSeg) {
    lastSeg = seg.id;
    const goal = room.goals[seg.id];
    if (seg.id === 'shrine' && room.spec.id!=='balance') {
      const k = KEEPERS[room.spec.id];
      dialogue.play(`arrive-${room.spec.id}`, k.who, room.waterAdventure?['네가 다시 흐르게 한 물이 이곳까지 왔구나. 가까이 와 보렴.']:k.arrive);
    }
    // ★ 예전엔 여기서 3.6초짜리 알림 한 줄만 띄웠다. 눈을 깜빡이면 사라지고
    //   다시 못 본다. 게다가 **목표만** 말하고 손이 무엇을 하는지는 안 말했다 —
    //   테스터가 막힌 건 목표가 아니라 조작이었다(RoomBrief.js 머리말).
    if (goal) briefWant = { name: seg.name, goal, act: seg.act };
  }
  // ★ 대사창이 떠 있는데 안내까지 띄우면 두 장이 겹쳐 **둘 다 안 읽힌다**
  //   (신전에 들어서는 순간이 정확히 그렇다 — 지킴이가 말을 걸면서 안내가 뜬다).
  //   말이 끝나기를 기다렸다 띄운다.
  if (briefWant && !dialogue.active) {
    brief.show(briefWant.name, briefWant.goal, briefWant.act);
    briefWant = null;
  }
  if (!debugDepth && (brief.isOpen || dialogue.active)) { input.reset(); return; }
  if (room.waterAdventure) {
    if (intent.waterPower) room.changeWater(intent.waterPower === 'heat', roomActor);
    if (intent.waterTool === 'recover') room.recoverWater(roomActor);
    if (intent.waterTool === 'hint') waterBracelet.showHint(room.hint(roomActor));
  }

  // 관문 — 자기 구간에 있을 때만 돈다. 레이저는 방 밖에서도 움직여야 자연스럽지만
  // 판정은 방 안에서만 한다(통로에서 맞으면 부당하다).
  for (const g of gates) {
    const inSeg = seg && seg.id === g.room;
    const r = cleared ? {} : g.gate.update(dt, roomActor) || {};
    // 헤맨 시간 — 자기 방에 있고 아직 못 풀었으면 쌓인다.
    // 실패는 8초어치로 친다. 가만히 서 있는 것과 부딪히며 애쓰는 것은 다르다.
    if (inSeg && !g.solved) {
      const got = room.nudge(g.room, dt + (r.fail ? 8 : 0));
      if (got) { noteMsg = room.spec.id==='strata'?'💡 오른쪽 기록대에 힌트가 켜졌다':'💡 오른쪽 벽에 힌트가 켜졌다'; noteT = 2.6; }
    }
    if (inSeg && !g.solved && r.fail) {
      // 스스로 자리를 옮기는 관문(타일은 갇혀 있어 되돌릴 곳이 없다)은 그대로 둔다.
      // 나머지는 방 처음으로 보낸다 — 사당 처음이 아니다.
      if (r.stay) { noteMsg = `💫 ${r.fail}`; noteT = 1.6; }
      else failTo(segOf(g.room), r.fail);
    }
    if (g.gate.solvedBy(roomActor)) {
      if(!g.solved){g.solved = true;g.gate.complete?.();}
      // A restored/completed puzzle and its door must not drift apart.
      dungeon.openDoor(g.room);
    }
    if (inSeg && !g.solved && g.gate.prompt) prompt = g.gate.prompt(roomActor.position) || prompt;
  }

  // 신전 — 사당마다 다른 물건이 서 있다(저울·거울의 신…). 계약은 관문과 같다.
  final.update(dt, roomActor, room.scene);
  if (!cleared && seg && seg.id === 'shrine' && !final.solvedBy(roomActor)) {
    const got = room.nudge('shrine', dt);
    if (got) { noteMsg = room.spec.id==='strata'?'💡 오른쪽 기록대에 힌트가 켜졌다':'💡 오른쪽 벽에 힌트가 켜졌다'; noteT = 2.6; }
  }
  if(room.spec.id==='balance'){
    if(final.solvedBy(roomActor))dungeon.openDoor('shrine');
    if(final.solved && seg?.id==='audience' && roomActor.position.z < -56 && !prize.taken && !final.eventStarted){
      final.eventStarted=true;brief.hide();briefWant=null;input.reset();
      dialogue.play(coopRunning?'balance-audience-coop-v2':'balance-audience-v2','균형의 신',['눈으로 크기를 보던 너는 이제 무게를 비교하는구나.','두 판을 채우고, 받치는 자리를 옮겨 수평을 찾았지.','무게와 거리가 함께 균형을 만든다. 이 지혜를 가지고 다음 길로 가거라.','이 신전은 이제 잠든다. 너의 기록은 수첩에 남으리라.'],()=>{
        if(coopRunning){exitShrine();noteMsg='협동 실험 완료 — 개인 신전 기록은 유지된다';noteT=5;return;}
        prize.taken=true;prize.drop=1;prize.group.visible=false;cleared=true;shrines.markCleared(activeShrine);notebook.draw();
        const last=shrines.clearedCount()===SHRINES.length;exitShrine();flash.play('#fff0c4',1100);sfx('orb_take');
        noteMsg='균형의 지혜를 얻었다 — 신전이 밀봉되었다';noteT=5;saveProgress();if(last)playEnding();
      });
      return;
    }
  } else if(room.waterAdventure) {
    if(final.active && !prize.taken && !final.eventStarted){
      final.eventStarted=true;brief.hide();briefWant=null;input.reset();
      dialogue.play('water-audience-v3','물의 신',['얼음은 발판이 되고, 흐르는 물은 좁은 틈을 지나왔지.','길로 썼던 물이 다시 위로 올라와 여기 모였구나.','보이는 김은 작은 물방울이다. 기체인 수증기는 눈에 보이지 않지.','물은 모습을 바꾸어도 같은 물이다. 이 지혜를 수첩에 담아 가거라.'],()=>{
        prize.taken=true;prize.drop=1;prize.group.visible=false;cleared=true;shrines.markCleared(activeShrine);notebook.draw();
        const last=shrines.clearedCount()===SHRINES.length;exitShrine();flash.play('#c9f4ef',900);sfx('orb_take');
        noteMsg='물의 지혜를 얻었다 · 수첩에 기록했다';noteT=5;saveProgress();if(last)playEnding();
      });return;
    }
  } else if (final.solvedBy(roomActor)) prize.reveal();
  prize.update(dt);
  room.court?.update(dt, gates[2].gate.valves, prize.taken);
  if (seg && seg.id === 'shrine') {
    // 구슬이 나와 있으면 그게 최우선이다 — 방에서 가장 밝은 곳이 곧 다음 할 일이다.
    prompt = prize.prompt(roomActor.position) || (prize.drop < 0 && !cleared ? final.prompt(roomActor.position) : null) || prompt;
  }

  const atExit = roomActor.position.z > EXIT_Z - 0.9;
  const atReturn = room.court?.prompt(roomActor.position);
  if (atReturn) prompt = atReturn;
  const atRecord = room.siftRecords?.near(roomActor) || room.balanceRecords?.near(roomActor) || room.strataRecords?.near(roomActor) || room.shaftEntry?.near(roomActor) || room.archiveEntry?.near(roomActor) || room.sanctumRecords?.near(roomActor);
  if (atRecord) prompt = 'E — 기록 읽기';
  if (atExit) prompt = 'E — 사당 밖으로';
  setPrompt(prompt);

  // 대사창이 열려 있으면 E는 대사창 것이다. 넘기려다 뭘 집으면
  // 그건 조작을 뺏는 것보다 나쁘다.
  if (intent.action && !dialogue.active) {
    if (atExit) { exitShrine(); return; }
    if (atReturn) { roomActor.setAt(0, ENTRY_Z); room.captureCheckpoint(roomActor); saveProgress(); return; }
    if (atRecord) { input.reset();dialogue.read(atRecord.title,atRecord.body);return; }
    if (seg && seg.id === 'shrine') {
      if (prize.interact(roomActor.position)) {
        cleared = true;
        // ★ 여기서 바로 기록한다. 나갈 때 기록하면 두 군데가 어긋난다 —
        //   지킴이는 "수첩에 적어 두고"라고 말하는데 그 자리에서 수첩을 열면
        //   아직 비어 있고, 다음 갈 곳을 알려주는 beckonNearest는 **지금 서 있는
        //   이 사당**을 가장 가깝다고 짚는다. 둘 다 "아직 안 깬 것"으로 보기 때문이다.
        shrines.markCleared(activeShrine);
        sfx('orb_take');
        onOrb();
      } else if (!cleared && prize.drop < 0 && final.interact) handSfx(final, () => final.interact(roomActor.position));
    } else {
      // 손으로 만지는 관문은 자기 방 안에서만 반응한다
      const g = gates.find((x) => seg && x.room === seg.id);
      if (g && !g.solved && g.gate.interact) handSfx(g.gate, () => g.gate.interact(roomActor.position));
    }
  }
}

function stepPlanet(dt, intent) {
  // ★ 알림(noteMsg)을 실내에서만 띄우고 있었다. 그래서 들에서 "덜 익었다" 같은
  //   판정이 화면에 **아예 안 나왔다**. 밖이라고 규칙이 다를 이유가 없다 —
  //   여기서 한 번 깎고, 아래 setPrompt들이 note를 먼저 본다(say).
  const say = (t) => setPrompt(t);
  player.update(dt, intent, engine.camFwd, engine.camRight,true);
  // 나무 줄기와 바위를 통과하지 못하게. 이동 직후, 카메라 갱신 전에 밀어낸다 —
  // 순서가 뒤바뀌면 카메라가 한 프레임 늦게 따라와 화면이 튄다.
  const airborne = player.airborne, footRadius = player.position.length() + player.jumpH;
  scatter.resolve(player.position, 0.32, player.jumpH);
  adventure.resolve(player.position,.32,player.jumpH);
  firstTrail.resolve(player.position,.32,player.jumpH);
  shrines.resolve(player.position, 0.32,player.jumpH);
  if (player.jumpH < 0.7) {
    forage.resolve(player.position, 0.32);
    kitchen.resolve(player.position, 0.32);
    if (!debugDepth) waterway.resolve(player.position, 0.32);
  }
  if (airborne) {
    player.jumpH = Math.max(0, footRadius - player.position.length());
    if (!player.jumpH) player._land();
  }
  player._initFrame(); player.finishMotion(dt);
  // 플레이어는 **지형** 위를 걷는데 눈에 보이는 지면은 카펫(0.15u 위)이다.
  // 그 차이만큼 시각적으로 올려 세운다. 안 그러면 발이 정확히 카펫 두께만큼 잠긴다.
  _cUp.copy(player.position).normalize();
  player.mesh.position.copy(player.position).addScaledVector(_cUp, carpet.liftAt(_cUp));
  // 접지 자국은 카펫 표면 바로 위에
  contact.position.copy(player.mesh.position).addScaledVector(_cUp, 0.03);
  contact.visible = player.jumpH < 2;
  contact.quaternion.setFromUnitVectors(_CZ, _cUp);
  engine.camColliders=worldCamera.query(player.position,input.camDist);
  windDiscovery.frameView(dt,player,engine,input,intent);
  engine.updateCamera(player, input, dt);
  windDiscovery.clearCamera(engine.camera, player, engine.lookHeight + player.jumpH);
  scatter.updateFocus(player); sky.update(player, engine.camera,dt);
  ridgeFlight.update(dt,player,windDiscovery.chorus);
  // 바람 시계. 정점 셰이더가 이 값 하나로 풀·수관·덤불을 전부 흔든다(CPU 작업 0).
  _windT += dt;
  scatter.update(_windT);
  carpet.update(_windT);
  meadow.update(_windT,player.position);

  // 사당 진입 — 기단 가까이 오면 프롬프트, E로 들어간다.
  const near = shrines.nearest(player.position);
  shrines.update(player.position);
  // ★ 예전엔 그냥 'E — 사당에 들어가기'였다. 사당 여섯이 서로 다른데 이름이
  //   어디에도 안 나와서, 가장 가까운 곳만 반복해 들어가면 "다 똑같다"로 읽힌다.
  //   무엇이 있는 곳인지 들어가기 전에 말해 준다.
  mapPage.update();
  landing.update(dt, player.position, engine.camera.position);
  if (!debugDepth) {
    const event = waterway.update(dt, player);
    const message = firstTrail.update(dt, player);
    if (message) { noteMsg = message; noteT = 5.5; notebook.draw(); saveProgress(true); }
    else if (event?.message) { noteMsg = event.message; noteT = 5; }
    if (event?.solvedNow) sfx('door_open');
  }
  // 공중에서는 발밑 장치를 만지지 않는다. 열과 물의 움직임은 계속 흐른다.
  if (player.jumpH > 0.7) { say(player.gliding ? '점프를 놓으면 활공막을 접는다' : null); return; }
  if (!debugDepth) {
    const trailPrompt = waterway.held ? null : firstTrail.getPrompt(player.position);
    if (trailPrompt) {
      say(trailPrompt);
      if (intent.action && !dialogue.active) {
        const result = firstTrail.interact(player.position);
        if (result?.kind === 'glider') {
          player.canGlide = true; refreshHint(); notebook.draw();
          sfx('pick_up');
          windDiscovery.reveal(input);
          noteMsg = '활공막을 챙겼다. 점프를 길게 눌러 금빛 제비깃을 따라가 보자.';
          noteT = 7; saveProgress(true);
        } else if (result?.kind === 'wind-song') {
          noteMsg=result.message;noteT=2;notebook.draw();saveProgress(true);
        } else if (result?.kind === 'water-shrine') enterFromField(shrines.shrines[3]);
      }
      return;
    }
    const waterPrompt = waterway.getPrompt(player.position);
    if (waterPrompt) {
      say(waterPrompt);
      if (intent.action && !dialogue.active) {
        const result = waterway.interact(player.position);
        if (result) { sfx(result.kind === 'pickup' ? 'pick_up' : result.kind === 'place' ? 'put_down' : 'lever'); noteMsg = result.message; noteT = 4; }
      }
      return;
    }
  }
  // 내림판 — 사당보다 먼저 본다. 판 위에 사당이 겹칠 일은 없지만(사당 자리를 먼저 잡고
  // 그 밖에 스폰한다) 겹치면 **돌아갈 길이 막히는 쪽**이 더 나쁘다.
  if (landing.near(player.position)) {
    say('E — 범선으로 돌아가기');
    if (intent.action && !dialogue.active) returnToLab();
    return;
  }
  // 부엌 — 내림판 바로 옆이다. 자리 안이면 부엌이 말한다.
  kitchen.update(dt);
  if (kitchen.at(player.position)) {
    say(kitchen.prompt(player.position));
    if (intent.action && !dialogue.active) {
      const heldBefore = kitchen.plates.filter((p) => p.key).length;
      const r = kitchen.interact(player.position);
      if (!r) sfx(kitchen.plates.filter((p) => p.key).length !== heldBefore ? 'put_down' : 'lever');
      if (r && r.ok) {
        sfx('cook');
        notebook.draw();
        noteMsg = r.first ? `📓 ${r.recipe.name} — 수첩에 적었다` : `🍲 ${r.recipe.name}, 한 번 더`;
        noteT = 3.0;
      } else if (r && !r.ok) { sfx('nope'); noteMsg = `❌ ${r.why}`; noteT = 2.6; }
    }
    return;
  }
  // 채집 — 자리 안에 있으면 그게 우선이다. 사당 기단과는 12u 떨어져 놓으므로
  // 프롬프트가 겹칠 일이 없다(검사 L이 그걸 잰다).
  forage.update(dt);
  // 새 자리에 들어서면 **무엇을 보라는지** 한 번 알린다. 사당 방 목표와 같은 규칙 —
  // 벽의 판(여기선 수첩)은 언제든 다시 읽을 수 있지만 처음 한 번은 눈앞에 띄운다.
  const fSite = forage.at(player.position);
  const fId = fSite ? fSite.id : null;
  if (fId !== lastSite) {
    lastSite = fId;
    // ★ 전설 자리는 KINDS에 없다. 여기서 이름을 찾다가 **행성 루프가 통째로
    //   터졌다** — 히든 자리에 발을 들이는 순간 게임이 멈췄다는 뜻이다.
    //   그리고 애초에 이름을 띄우면 안 된다. 숨긴 것을 자기가 소개하면
    //   그건 숨긴 게 아니다 — 알림은 안 띄우고, 가까이 갔을 때 프롬프트가
    //   "뭔가 빛난다"까지만 말한다.
    const fk = fSite && FORAGE_KINDS.find((x) => x.id === fSite.kind);
    if (fk && !forage.found[fSite.kind]) {
      noteMsg = `🌿 ${fk.label} — ${forage.RULES[fSite.kind]}`;
      noteT = 4.2;
    }
  }
  const fSay = forage.prompt(player.position);
  if (fSay) {
    say(fSay);
    if (intent.action && !dialogue.active) onForage(forage.interact(player.position));
    return;
  }
  const atDoor = near.shrine && near.distU < shrines.ENTER_R;
  // ★ layouts에 locked: 5라고 적어 놓고 **아무도 확인하지 않았다.**
  //   마지막 사당은 앞선 다섯의 구슬이 열쇠라는 게 그 방의 전제인데,
  //   처음부터 곧장 들어갈 수 있었다. 적어 둔 규칙은 지켜져야 규칙이다.
  let canEnter = atDoor;
  if (atDoor) {
    const sp = SHRINES[shrines.shrines.indexOf(near.shrine) % SHRINES.length];
    const need = sp.locked || 0;
    const have = shrines.clearedCount();
    if (need && have < need) {
      canEnter = false;
      say(`🔒 ${sp.name} — 구슬 ${need}개가 있어야 한다 (${have}/${need})`);
    } else if (!near.shrine.cleared && !dialogue.hasSeen(`enter-${sp.id}`)) {
      // 지킴이의 첫마디. 들어가기 전에 한 번만.
      dialogue.play(`enter-${sp.id}`, KEEPERS[sp.id].who, KEEPERS[sp.id].enter);
      say(`E — ${sp.name}에 들어가기 (${sp.unit})`);
    } else if (near.shrine.cleared && ['balance','fire'].includes(sp.id)) {
      canEnter=false;say(`🔒 ${sp.name} — 지혜를 전하고 밀봉되었다`);
    } else if (near.shrine.cleared) {
      say(`E — ${sp.name} · 이미 깬 곳이다`);
    } else {
      say(`E — ${sp.name}에 들어가기 (${sp.unit})`);
    }
  } else say(null);
  if (canEnter && intent.action && !dialogue.active) enterFromField(near.shrine);
}

// 지도 — 처음엔 온통 검고, 걸어간 자리만 밝아진다. 길을 알려주는 게 아니라
// 다녀온 것을 기록한다(M으로 연다).
const mapPage = buildMapPage(planet, player, shrines, SHRINES, () => landing, () => firstTrail.landmarks, surveyPlate);
if (!surveyPlate) surveyPlateReady.then(plate=>mapPage.installPlate(plate));
// 터치 조작 — 터치 기기에서만 나타난다. 이게 없으면 모바일에서는 걷기만 되고
// 사당에 들어갈 수조차 없다(점검에서 확인).
// notebook은 아래에서 만들어지므로 게터로 넘긴다 — 순서를 바꾸면 mapPage가 꼬인다.
const touch = buildTouchControls(input, mapPage, () => notebook);
// 대사창과 탐사 수첩. 사당이 왜 있는지를 이 둘이 말한다.
const dialogue = buildDialogue(input);
const notebook = buildNotebook(shrines, SHRINES, () => forage, mapPage, () => kitchen, () => firstTrail,()=>rooms.get(2)?.gates[1]?.gate.observations);

touch.onShow(refreshHint);
refreshHint();

// 지하 연구실과, 별 위의 같은 자리. 이 둘이 포탈의 양 끝이다.
const flash = buildFlash();
const title = buildTitle(resume => startFromTitle(resume), {
  save: savedGame, saveStatus: saveStore.status,
  onTogether: () => { settings.setOpen(true); document.querySelector('#coopMenu')?.scrollIntoView({block:'center'}); document.querySelector('#coopMenu input')?.focus(); },
  onNew: () => { canPersist = saveStore.archive(); return canPersist; },
});
// 방 안내 — 들어서는 순간 한 번, 틀려서 되돌아오면 다시.
const brief = buildRoomBrief(() => touch.visible);
buildMuteButton();
// 화면 설정 — 화질을 손으로 고른다. 기본은 자동이라 아무도 안 건드려도 된다.
const settings = buildSettings(() => engine);
meadow.attachSetting();
attachSaveBackup(settings, captureProgress);
attachCoop(settings, () => ({mode:coopRunning&&mode==='room'?'balance':mode, cooperative:coopRunning, position:mode==='planet'?player.position:roomActor.position, scene:mode==='room'?room.scene:mode==='lab'?lab.scene:planetScene}), {
 enter() {
   if (mode === 'room' || mode === 'title') return null;
   const progress = structuredClone(captureProgress());
   saveProgress(true, progress);
   coopOrigin = {mode, progress, position:roomActor.position.clone(), heading:roomActor.heading.clone(), yaw:roomActor.camYaw};
   // Every client uses this fixed layout. Each invitation supplies a fresh server
   // snapshot, while the shared meshes and this scene's instance buffers stay resident.
   coopRoom ??= buildRoom(SHRINES[0], 7132026);
   coopRunning = true;
   enterShrine(shrines.shrines[0]);
   return coopRoom;
 },
 exit(){if(coopRunning)exitShrine();},
 notice(text){noteMsg=text;noteT=5;}
});
fieldRequested.then(()=>{
  loadHorizonAssets();
  loadPassageAssets();
  loadFieldworkAssets();
  loadFieldSurface();
});
fieldArt.specimensReady=fieldRequested.then(loadFieldSpecimens).then(models=>fieldArt.specimens=models);
fieldArt.kitReady=fieldRequested.then(loadKitchenCraft).then(kit=>fieldArt.kit=kit);
if(!joined)requestFieldArt();
const shipView = buildShipView({camera:engine.camera,input,available:()=>mode==='lab'&&!dialogue.active&&!title.isEnding});
const questGuide = buildQuestGuide(() => game);
const waterBracelet = buildWaterBracelet(() => game);
installFieldHud();
const waterBraceletFx = new WaterBraceletFx();
const landing = buildLanding(planetScene, planet, landingDir);

// 들 — 위에서 잡아 둔 자리에 짓는다.
const forage = buildForage(planetScene, planet, forageSpots, legendSpots, carpet, fieldArt);
// 부엌 — 내림판 옆 모닥불. 채집이 쓰이는 곳(recipes.js 머리말).
const kitchen = buildKitchen(planetScene, planet, landing, carpet, forage, fieldArt);
const waterway = buildWaterway(planetScene, planet, trailPlan.waterway, { carpet, entranceOnly:true });
const windDiscovery = buildWindDiscovery(planet,trailPlan,carpet,windPreview);
const firstTrail = buildFirstTrail(planetScene, planet, trailPlan, carpet, waterway, windDiscovery);
const ridgeFlight = buildRidgeFlight(planetScene, planet, trailPlan.overlook, trailPlan.routes.find(r=>r.key==='descent').dirs[1],windDiscovery.group);
const adventure=buildAdventureScenery(planetScene,planet,trailPlan,carpet,(d,r)=>d.angleTo(landingDir)*planet.R<r+6||shrines.shrines.some(s=>s.dir.angleTo(d)*planet.R<r+7)||forage.sites.some(s=>s.dir.angleTo(d)*planet.R<r+4)||scatter.colliders.some(s=>s.dir.dot(d)>Math.cos((r+s.r+.4)/planet.R)));
const worldCamera=buildPlanetCameraOcclusion([...shrines.shrines.map(s=>s.group),...scatter.meshes,firstTrail.group,adventure.group,kitchen.group,waterway.group,landing.group,...forage.sites.map(s=>s.group)]);
fieldArt.onVisualChange=worldCamera.replaceRoot;
firstTrail.onVisualChange=worldCamera.replaceRoot;
whenFieldworkReady(() => {
  for (const cell of scatter.meshes) {
    if (cell.userData.natureKind==='bush') worldCamera.replaceRoot(cell);
  }
});

// 채집 결과 — 처음 얻은 것은 수첩에 한 줄이 적히고, 연구실 병 하나가 찬다.
// 틀린 것은 왜 아닌지만 말한다. 무엇이 맞는지는 말하지 않는다.
function onForage(r) {
  if (!r) return;
  if (r.kind === 'bait') {
    noteMsg = r.ok ? '🪤 미끼를 걸었다 — 두고 갔다 오자' : '🪤 미끼를 걸었다';
    noteT = 2.8;
    return;
  }
  if (!r.ok) { sfx('nope'); noteMsg = `❌ ${r.why}`; noteT = 3.2; return; }
  const lg = LEGEND.find((x) => x.id === r.kind);
  const k = lg || FORAGE_KINDS.find((x) => x.id === r.kind);
  sfx(r.beast ? 'trap_snap' : 'forage');
  if (r.first) {
    notebook.draw();
    lab.fillJar(r.kind);
    // 전설은 한 번 더 짚어 준다 — 여기까지 걸어온 값이다.
    noteMsg = lg ? `✨ ${k.label} — 앞사람이 말한 셋 중 하나다`
      : r.beast ? `📓 ${r.beast.meat} — 수첩에 적었다`
        : `📓 ${k.label} — 수첩에 적었다`;
    noteT = lg ? 4.0 : 3.0;
  } else {
    noteMsg = `🎒 ${r.beast ? r.beast.meat : k.label} 하나 더`; noteT = 1.8;
  }
}

// 가장 가까운 **안 깬** 사당이 어떤 곳인지 한마디로. 이름도 방향도 대지 않는다 —
// 화살표를 띄우면 이 게임은 문제가 아니라 심부름이 된다.
function beckonNearest(from) {
  let best = null, bd = Infinity;
  const up = from.clone().normalize();
  shrines.shrines.forEach((s, i) => {
    if (s.cleared) return;
    const d = up.angleTo(s.dir);
    if (d < bd) { bd = d; best = SHRINES[i % SHRINES.length]; }
  });
  return best ? nextHint(KEEPERS[best.id].beckon) : null;
}

function showSaveNotice(text) {
  const el = document.getElementById('save-status');
  if (!el) return;
  el.textContent = text; el.hidden = false;
  clearTimeout(saveNoticeTimer);
  saveNoticeTimer = setTimeout(() => { el.hidden = true; }, 3200);
}
function captureProgress() {
  if (coopRunning) return coopOrigin.progress;
  const at = mode === 'room' ? savedPlanet.pos : player.position;
  const facing = mode === 'room' ? savedPlanet.heading : player.heading;
  return {
    mode: mode === 'lab' ? 'lab' : 'planet', inShrine: mode === 'room',
    position: at.toArray(), heading: facing.toArray(),
    cleared: shrines.shrines.flatMap((s, i) => s.cleared ? [SHRINES[i].id] : []),
    lab: lab.exportState(), forage: forage.exportState(), kitchen: kitchen.exportState(),
    map: mapPage.exportState(), notebook: notebook.exportState(), dialogue: dialogue.exportState(),
    expedition: { version: 1, trail: firstTrail.exportState(), waterway: waterway.exportState() },
    waterRoom: rooms.get(3)?.exportState?.(mode === 'room' && room?.court ? roomActor : null) ?? null,
    waterRoomActive: mode === 'room' && !!room?.court,
    shrineRuns: { version: 1, active: mode === 'room' && !room?.court ? room.spec.id : null,
      rooms: Object.fromEntries([...rooms.values()].filter(r => !r.court && r.hasProgress)
        .map(r => [r.spec.id, r.exportState(mode === 'room' && room === r ? roomActor : null)])) },
  };
}
let saveFailed = false;
function saveProgress(quiet = false, progress) {
  if (coopRunning || !saveEnabled || debugDepth || mode === 'title' || (joined && !expedition.active)) return false;
  const ok = saveStore.write(progress ?? captureProgress());
  if (!ok && !saveFailed) showSaveNotice('저장하지 못했다 · 브라우저의 저장 공간을 확인하자');
  else if (ok && (!quiet || saveFailed)) showSaveNotice('탐사 기록 저장됨');
  saveFailed = !ok;
  return ok;
}
function restoreProgress(p) {
  const restored = [lab.importState(p.lab), forage.importState(p.forage),
    kitchen.importState(p.kitchen), mapPage.importState(p.map)];
  notebook.setHas(lab.state.hasNote);
  restored.push(notebook.importState(p.notebook));
  // v1의 기존 기록에는 탐사 구간이 없다. 선택 필드로 읽어 호환성을 지킨다.
  if (p.expedition) {
    restored.push(p.expedition.version === 1 && waterway.importState(p.expedition.waterway));
    restored.push(firstTrail.importState(p.expedition.trail));
  }
  player.canGlide = firstTrail.glider;
  let waterRestored = false;
  if (p.waterRoom) {
    waterRestored = p.cleared.includes('water') === p.waterRoom.prize?.taken
      && roomFor(shrines.shrines[3]).importState(p.waterRoom);
    restored.push(waterRestored);
  }
  let activeRun = null;
  if (p.shrineRuns) {
    const runs = p.shrineRuns, ids = SHRINES.filter(s => s.id !== 'water').map(s => s.id);
    const validEnvelope = runs.version === 1 && runs.rooms && typeof runs.rooms === 'object' && !Array.isArray(runs.rooms)
      && Object.keys(runs.rooms).every(id => ids.includes(id)) && (runs.active === null || ids.includes(runs.active));
    restored.push(!!validEnvelope);
    if (validEnvelope) {
      for (const [id, snapshot] of Object.entries(runs.rooms)) {
        const i = SHRINES.findIndex(s => s.id === id);
        let candidate = null;
        if (snapshot && Number.isInteger(snapshot.seed) && snapshot.seed >= 0 && snapshot.seed <= 0xffffffff
          && p.cleared.includes(id) === snapshot.prize?.taken) {
          candidate = buildRoom(SHRINES[i], snapshot.seed);
        }
        const ok = !!candidate && candidate.importState(snapshot);
        restored.push(ok);
        if (ok) { rooms.set(i, candidate); if (runs.active === id) activeRun = i; }
      }
      if (runs.active !== null && activeRun === null) restored.push(false);
    }
  }
  if (!restored.every(Boolean)) {
    canPersist = saveStore.archive();
    saveEnabled = canPersist;
  }
  dialogue.importState(p.dialogue);
  shrines.shrines.forEach((s, i) => { if (p.cleared.includes(SHRINES[i].id)) shrines.markCleared(s); });
  for (const [id, found] of Object.entries(forage.found)) if (found) lab.fillJar(id);
  sawNote = lab.state.read;
  gameDone = shrines.clearedCount() === SHRINES.length;
  if (gameDone && p.lab.done && !joined) lab.markDone();
  if (p.mode === 'planet' && (lab.state.open || joined)) {
    mode = 'planet'; lab.scene.remove(player.mesh); planetScene.add(player.mesh);
    engine.setScene(planetScene); contact.visible = true;
    player.position.fromArray(p.position); planet.projectToSurface(player.position);
    player.heading.fromArray(p.heading); player._initFrame(); player.resetTraversal();
    engine.camFwd.copy(player.heading); engine.camUp.copy(player.up); engine._camPlaced = false;
    mapPage.setHas(true); sceneBgm('planet');
    if (!joined || !expedition.direct && expedition.restoring) {
      if (p.inShrine && activeRun !== null) enterShrine(shrines.shrines[activeRun]);
      else if (waterRestored && p.waterRoomActive === true && p.inShrine) enterShrine(shrines.shrines[3]);
    }
  } else {
    roomActor.setAt(0, lab.ENTRY_Z, -1);
    roomActor.updateCamera(engine.camera, input, 1);
  }
  refreshHint(); notebook.draw(); input.reset();
  if (joined) return;
  if (lab.sent) title.endCard();
  else {
    if (gameDone && !p.lab.done) {
      const k = KEEPERS.strata;
      dialogue.play('orb-strata', k.who, k.orb, () => playEnding());
    } else if (mode === 'lab' && !lab.state.hasNote) {
      dialogue.play('op-wake', ...OPENING.wake);
    } else if (mode === 'lab' && !lab.state.read) {
      dialogue.play('op-parcel', ...OPENING.parcel);
    }
    noteMsg = restored.every(Boolean) ? (mode === 'room' ? '📓 사당의 장치와 발걸음을 이어 펼쳤다'
      : p.inShrine ? '📓 기록을 이어 펼쳤다 · 사당은 입구에서 다시 도전한다' : '📓 지난 탐사 기록을 이어 펼쳤다')
      : '📓 읽을 수 있는 기록을 복원했다 · 일부 장치는 처음 상태다';
    noteT = 5;
  }
}

const loop = new Loop(step, () => engine.render());
// ── 렉이 나면 스스로 화질을 내린다 ──────────────────────────────────────────
// ★ 학교 태블릿은 성능이 천차만별이고 이름으로는 못 가른다. 그래서 재고 내린다.
//   아이에게는 아무 말도 안 한다 — "화질을 낮췄습니다"는 이 게임에 없는 목소리이고,
//   무엇보다 아이가 할 수 있는 일이 아니다. 콘솔에만 남긴다.
loop.onFrame = makeAutoQuality((name, med) => {
  console.log(`[perf] 프레임 중앙값 ${med}ms — 화질을 '${name}'으로 내림`);
});

const game = {
  step, planet, player, engine, input, loop, sky, scatter, carpet, meadow, meadowField, terrainIndex, shrines, contact, worldCamera, adventure, overlookSite, overlookReseat, landmarkSpec, worldArtSpec, landscape, terraces, exteriorSites, worldTrails, planetPathAt,
  roomActor, planetScene, roomFor, SHRINES, mapPage, touch, dialogue, notebook, flash, forage, title, carryPresentation,
  brief, kitchen, settings, shipView, questGuide, waterBracelet, waterBraceletFx, waterway, firstTrail, ridgeFlight, save: saveProgress, snapshot: captureProgress,
  get saveStatus() { return saveStore.status; },
  titleInfo: () => ({ spin: titleSpin, clear: titleClear, awayDeg: TITLE_AWAY_DEG }),
  get room() { return room; },
  lab, landing, landOnPlanet, returnToLab,
  get cleared() { return cleared; },
  get mode() { return mode; },
  get gameDone() { return gameDone; },
  enterShrine, exitShrine,
};
window.game = game;
installDebug({ planet, player, engine, input, step, sky, scatter, carpet, shrines, PEAKS,
  roomActor, roomFor, withPlanetMode, lab, landing, forage, notebook,
  forageText: { FORAGE_KINDS, FORAGE_WRONG }, mkRnd, brief, kitchen, title, endingHome: ENDING_HOME,
  enterShrine, exitShrine, returnToLab, get mode() { return mode; },
  audio: Audio, sfxTable: SFX, quality, settings,
  titleInfo: () => ({ spin: titleSpin, clear: titleClear }),
  dialogue: { KEEPERS, ENDING: [...ENDING, ...ENDING_COAST], OPENING } });

// 검사가 상태를 준비하는 동안 사용자 탐사 기록을 덮어쓰지 않는다.
const selftest = window.__selftest;
window.__selftest = () => {
  const testedProgress = { kitchen: kitchen.exportState(), map: mapPage.exportState() };
  const runtime = { mode, room, activeShrine, cleared, lastSeg, briefWant, noteMsg, noteT, gameDone,
    scene: engine.scene, parent: player.mesh.parent, contact: contact.visible,
    momentum:{velocity:player.groundMotion.velocity.clone(),average:player.groundMotion.average.clone(),target:player.groundMotion.target.clone(),delta:player.groundMotion.delta.clone(),travelSpeed:player.travelSpeed,motionStart:player.motionStart.clone()},
    p: player.position.clone(), h: player.heading.clone(), savedP: savedPlanet.pos.clone(), savedH: savedPlanet.heading.clone() };
  const roomStates = [...rooms.values()].map(r => ({ r, has: r.hasProgress,
    state: r.exportState?.(mode === 'room' && room === r ? roomActor : null) }));
  const existingRooms = new Set(rooms.keys());
  const actorState = { p: roomActor.position.clone(), h: roomActor.heading.clone(), yaw: roomActor.camYaw,
    rects: roomActor.rects, obstacles: roomActor.obstacles, vy: roomActor.vy, grounded: roomActor.grounded,
    vel: roomActor.vel.clone(), slip: roomActor.slip, travelSpeed:roomActor.travelSpeed, freeCam: roomActor.freeCam, bounds: Object.hasOwn(roomActor,'_in')?roomActor._in:null };
  debugDepth++;
  delete roomActor._in;
  try { return selftest(); } finally {
    kitchen.importState(testedProgress.kitchen);
    mapPage.importState(testedProgress.map);
    roomStates.forEach(({ r, has, state }) => { if (state) r.importState(state); r.hasProgress = has; });
    for (const key of rooms.keys()) if (!existingRooms.has(key)) rooms.delete(key);
    ({ mode, room, activeShrine, cleared, lastSeg, briefWant, noteMsg, noteT, gameDone } = runtime);
    const momentum=runtime.momentum;
    for(const key of['velocity','average','target','delta'])player.groundMotion[key].copy(momentum[key]);
    player.travelSpeed=momentum.travelSpeed;player.motionStart.copy(momentum.motionStart);
    engine.setScene(runtime.scene); runtime.parent?.add(player.mesh); contact.visible = runtime.contact;
    savedPlanet.pos.copy(runtime.savedP); savedPlanet.heading.copy(runtime.savedH);
    player.position.copy(runtime.p); player.heading.copy(runtime.h); player._initFrame();
    // 정규화의 부동소수점 오차까지 저장 방향에 남기지 않는다.
    player.heading.copy(runtime.h); player.syncMesh();
    engine.camFwd.copy(player.heading); engine.camUp.copy(player.up); engine._camPlaced = false;
    roomActor.rects = actorState.rects; roomActor.obstacles = actorState.obstacles;
    roomActor.position.copy(actorState.p); roomActor.heading.copy(actorState.h); roomActor.camYaw = actorState.yaw;
    roomActor.vy = actorState.vy; roomActor.grounded = actorState.grounded; roomActor.vel.copy(actorState.vel);
    roomActor.travelSpeed=actorState.travelSpeed;
    roomActor.slip = actorState.slip; roomActor.freeCam = actorState.freeCam;
    if(actorState.bounds)roomActor._in=actorState.bounds;else delete roomActor._in;
    if (mode === 'room' || mode === 'lab') {
      roomActor.syncMesh(); roomActor._camPlaced = false; roomActor.updateCamera(engine.camera, input, 0);
    }
    sceneBgm(mode === 'room' ? room.spec.id : mode === 'lab' ? 'lab' : mode === 'title' ? 'title' : 'planet');
    debugDepth--; input.reset();
  }
};

// ── 시작 — 먼저 표지, 누르면 집 ─────────────────────────────────────────────
// 게임은 별이 아니라 **집**에서 시작한다(Lab.js 머리말). 다만 그 앞에 한 화면이
// 더 있다 — 링크 미리보기에서 본 그 컷이다. 같은 자리에 실제로 서서 보여 준다.
engine.setScene(planetScene);
planetScene.add(player.mesh);
contact.visible = true;
if(!joined){
  pickTitleSpin();
  placeTitleActor();
  title.show();
}
// ★ 소리는 첫 제스처 뒤에만 난다(브라우저 정책). 시작 화면의 "화면을 눌러 시작"이
//   곧 그 제스처라 자연스럽게 맞아떨어진다 — 그 전에 부르면 조용히 거부될 뿐이다.
const unlockAudio = () => {
  startAudio();
  if (mode === 'title') sceneBgm('title');
  removeEventListener('pointerdown', unlockAudio, true);
  removeEventListener('keydown', unlockAudio, true);
};
addEventListener('pointerdown', unlockAudio, { capture: true });
addEventListener('keydown', unlockAudio, { capture: true });
addEventListener('pagehide', () => saveProgress(true));
document.addEventListener('visibilitychange', () => {
  if(preparingFieldEntry||joined&&(!expedition.active||expedition.preparing))return;
  input.reset();
  if (document.hidden) { saveProgress(true); loop.stop(); }
  else loop.start();
});
setInterval(() => { if (!document.hidden) saveProgress(true); }, 2000);

const load = document.getElementById('load');
if (load) load.style.display = 'none';
if(!joined)loop.start();

// Mounted lazily from the coast. All puzzles run through the same enter,
// checkpoint, reward and exit code as the spherical overworld.
export async function joinExpedition(id,restoring){
  if(!joined||!expedition.active)throw Error('No active expedition');
  const book=expedition.book;
  expedition.restoring=restoring;
  noteT=0;setNote(null);setPrompt(null);
  if(mode==='title')startFromTitle(!!savedGame);
  input.reset();
  if(!expedition.direct&&restoring&&savedGame)id=savedGame.progress.mode==='lab'?'lab':'field';
  if(id==='lab'){
    if(mode==='planet')returnToLab();
    // 해안에서 온 여행자는 새 수첩을 고개에서 띄운다. 범선에서는 소포를 이미 열어 본 것으로 두고 부치게 하지 않는다.
    const sent=book.coast.last?.sent===true;
    if(gameDone&&!lab.state.sent&&(sent||lab.state.done||book.coast.hill?.string===2)){
      lab.importState({version:1,dials:[3,5,8],hasNote:true,read:true,open:true,done:sent,sent});
      sawNote=true;saveProgress();
    }
    notebook.setHas(lab.state.hasNote);
    if(!lab.state.hasNote&&!dialogue.active)dialogue.play('op-wake',...OPENING.wake);
    else if(!lab.state.read&&!dialogue.active)dialogue.play('op-parcel',...OPENING.parcel);
  }else{
    if(!expedition.direct)requestFieldArt();
    if(id==='ridge')landOnPlanet(true,true);
    else if(mode==='lab')landOnPlanet(false,expedition.direct);
    notebook.setHas(true);mapPage.setHas(true);
    if(book.glider&&!firstTrail.glider){
      firstTrail.importState({...firstTrail.exportState(),glider:true});
      player.canGlide=true;
    }
    if(expedition.direct){
      const i=SHRINES.findIndex(spec=>spec.id===id);
      if(i<0||!canVisit(id,book.cleared))throw Error('Closed shrine');
      const shrine=shrines.shrines[i],inside=roomFor(shrine);
      if(inside.fireAdventure)await inside.ready;
      if(inside.error)throw Error('Temple assets unavailable');
      enterShrine(shrine);
      if(mode!=='room')throw Error('Could not enter shrine');
      const keeper=KEEPERS[id];
      if(!shrine.cleared&&!dialogue.hasSeen('enter-'+id)){
        dialogue.play('enter-'+id,keeper.who,keeper.enter);
      }
    }
  }
  sceneBgm(mode==='room'?room.spec.id:mode);
  engine.applySize();refreshHint();notebook.draw();saveProgress(true);
  if(mode==='room')await prepareShrine();
  if(!document.hidden)loop.start();
}

export function pauseExpedition(){
  if(!joined||coopRunning||hasOpenOverlay())return false;
  if(enteringFire){enteringFire=null;}
  if(dialogue.active){dialogue.close();if(dialogue.active)return false;}
  if(mode==='room')exitShrine();
  brief.hide();briefWant=null;
  input.reset();saveProgress(true);loop.stop();sceneBgm(null);
  return true;
}
console.log(`[boot] 재설계 v2 — 봉우리 ${PEAKS.length} · 지형면 ${(planet.mesh.geometry.index?.count||planet.mesh.geometry.attributes.position.count) / 3}`
  + ` · 산포 ${scatter.meshes.length}메시 · 사당 ${shrines.shrines.length} · __dbg/__selftest`);
