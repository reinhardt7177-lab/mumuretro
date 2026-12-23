import * as THREE from 'three';
import { toon } from '../render/Toon.js';
import { core, setTable } from '../sphere/TerrainCore.js';
import { FIRST_TRAIL, TRAIL_TEXT, TRAIL_COLORS as C } from '../data/expedition.js';
import { fitHeritageFootprint } from '../core/HeritageAssets.js';
import { observatoryPart, landmarkFrame, landmarkSpec } from './LandmarkAssets.js';
import { buildMeshGroundCollider } from './MeshGroundCollider.js';
import { fieldworkPart, whenFieldworkReady } from './FieldworkAssets.js';

// 산포보다 먼저 계획한다. 길은 지면을 따르고 충돌 바닥을 따로 만들지 않는다.
export function planFirstTrail(planet) {
  const dir = ll => planet.latLonToPos(...ll).normalize();
  const routes = ['ridge', 'descent', 'meadow'].map(key => ({ key, dirs: FIRST_TRAIL[key].map(dir) }));
  const samples = routes.flatMap(route => route.dirs.slice(1).flatMap((b, i) => {
    const a = route.dirs[i], n = Math.ceil(a.angleTo(b) * planet.R / 1.4);
    return Array.from({ length: n + 1 }, (_, j) => a.clone().lerp(b, j / n).normalize());
  }));
  const overlook = dir(FIRST_TRAIL.overlook), waterway = dir(FIRST_TRAIL.waterway);
  setTable('trail', samples.map(p => [...p]));
  core.trail_ready();
  // dot 판정으로 16만 산포 후보마다 acos를 반복하지 않는다.
  const pathCos = Math.cos(2.6 / planet.R), overlookCos = Math.cos(6 / planet.R), waterCos = Math.cos(16 / planet.R);
  return { routes, samples, overlook, waterway,
    excludes(d) { return d.dot(overlook) > overlookCos || d.dot(waterway) > waterCos || core.trail_dot(d.x, d.y, d.z) > pathCos; },
    pathAt(d) {
      const dot = core.trail_dot(d.x, d.y, d.z);
      if (dot < Math.cos(1.6 / planet.R)) return 0;
      const distance = Math.acos(Math.min(1, dot)) * planet.R;
      const t = THREE.MathUtils.clamp((distance - 1.0) / .6, 0, 1);
      return 1 - t * t * (3 - 2 * t);
    },
  };
}

export function buildFirstTrail(scene, planet, plan, carpet, waterway, windDiscovery = null) {
  const liftAt = d => carpet.liftAt(d) + 0.035;
  const surface = (d, lift = 0) => planet.surfaceAt(d).addScaledVector(d, liftAt(d) + lift);
  const group = new THREE.Group(); scene.add(group);
  if (windDiscovery) group.add(windDiscovery.group,windDiscovery.grove.root);
  // 길은 Planet/GrassCarpet의 같은 마스크로 칠한다. 겹친 바닥 메시가 지면을 뚫지 않는다.

  const stone = toon(C.stone), brass = toon(C.brass), wood = toon(C.wood), cloth = toon(C.cloth);
  const at = (d, parent = group) => {
    const fr = planet.frameAt(surface(d), 0), g = new THREE.Group();
    g.position.copy(fr.position); g.quaternion.copy(fr.quaternion); parent.add(g); return g;
  };
  const add = (g, geometry, mat, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, mat); mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
  };
  // 능선의 작은 관측대. 높은 바닥 없이 장비와 바람자루가 실루엣을 만든다.
  const camp = at(plan.overlook);
  const equipment = new THREE.Group(); camp.add(equipment);
  equipment.position.x=landmarkSpec.overlookSite.equipmentSideOffset;
  add(equipment, new THREE.BoxGeometry(1.4, 0.13, 0.7), wood, 0, 0.45, 0);
  for (const x of [-0.52, 0.52]) add(equipment, new THREE.CylinderGeometry(0.04, 0.07, 0.5, 5), brass, x, 0.25, 0);
  let folded = add(equipment, new THREE.ConeGeometry(0.48, 1.22, 4), cloth, 0, 0.76, 0);
  folded.rotation.z = Math.PI / 2; folded.scale.z = 0.3;
  const flagDir = plan.overlook.clone().addScaledVector(new THREE.Vector3().crossVectors(plan.overlook, plan.waterway).normalize(), landmarkSpec.observatory.mastOffsetFromOverlook / planet.R).normalize();
  const mast = at(flagDir);
  add(mast, new THREE.CylinderGeometry(0.035, 0.09, 4.1, 7), wood, 0, 2.05, 0);
  const flag = add(mast, new THREE.ConeGeometry(0.26, 1.5, 8, 1, true), cloth, 0.65, 3.8, 0);
  flag.rotation.z = -Math.PI / 2;
  const observatory=observatoryPart();
  if(observatory){
    mast.children.forEach(child=>child.visible=false);
    const frame=landmarkFrame(planet,flagDir,d=>carpet.liftAt(d));
    mast.position.copy(frame.position);mast.quaternion.copy(frame.quaternion);mast.add(observatory);
    // The full bottom contour is seated, not only the origin at its centre.
    let maxGap=-Infinity;
    const baseRadius=landmarkSpec.observatory.plinth.radius;
    for(let i=0;i<12;i++){const a=i*Math.PI/6,point=new THREE.Vector3(Math.cos(a)*baseRadius,0,Math.sin(a)*baseRadius).applyQuaternion(frame.quaternion).add(mast.position),d=point.clone().normalize();maxGap=Math.max(maxGap,point.length()-planet.surfaceAt(d).length()-carpet.liftAt(d));}
    mast.position.addScaledVector(frame.normal,-(maxGap+.012)/frame.normal.dot(flagDir));
    mast.userData.adventureAsset='observatory-v03';
  }
  const landmarkCollider=buildMeshGroundCollider(planet,mast);
  let equipmentCollider=buildMeshGroundCollider(planet,equipment);
  const movingRing=observatory?.getObjectByName('survey_ring');
  // The soil belongs to the actual terrain. Small horizontal marker tiles
  // floated on steep relief; keep their source asset but retire that decoration.

  // 기존 물 사당의 두 번째 입구. 기존 월드 사당과 저장 ID는 그대로다.
  const gateDir = waterway.localToWorld(0, 9).normalize();
  const gate = at(gateDir);
  for (const x of [-1.75, 1.75]) add(gate, new THREE.BoxGeometry(0.46, 3.8, 0.66), stone, x, 1.9, 0);
  add(gate, new THREE.BoxGeometry(4.1, 0.5, 0.9), stone, 0, 3.8, 0);
  const gateMat = new THREE.MeshBasicMaterial({ color: C.gate, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false });
  gateMat.userData.outlineParameters = { visible: false };
  const ring = add(gate, new THREE.TorusGeometry(1.3, 0.055, 6, 36), brass, 0, 1.95, 0);
  const light = add(gate, new THREE.CircleGeometry(1.25, 36), gateMat, 0, 1.95, 0);
  light.castShadow = false;
  const gateModel=fitHeritageFootprint('glacier-temple',4.2);
  if(gateModel){for(const child of gate.children)child.visible=false;gateModel.position.z-=4.2;gate.add(gateModel);gate.userData.heritageAsset='glacier-temple';}
  const state = { version: 1, overlook: false, glider: false, water: false, restored: false };
  let t = 0;
  const near = (position, d, radius) => position.clone().normalize().dot(d) > Math.cos(radius / planet.R);
  const entryOpen=()=>waterway.entranceOpen||state.restored;
  function sync() { folded.visible = !state.glider; gateMat.opacity = entryOpen() ? 0.24 : 0.035; }
  let refreshVisuals;
  whenFieldworkReady(()=>{
    const rack=fieldworkPart('SurveyRack'), wing=fieldworkPart('Stormfold');
    if(!rack||!wing)return;
    for(const old of [...equipment.children]){
      old.visible=false;
      old.removeFromParent();
      old.geometry.dispose();
    }
    add(equipment,rack.geometry,rack.material,0,0,0).name='ridge-field-desk';
    folded=add(equipment,wing.geometry,wing.material,0,0,0);
    folded.name='folded-survey-sail';
    // Collect the sail while visible. A future checkpoint may equip or return it.
    equipmentCollider=buildMeshGroundCollider(planet,equipment);
    sync();
    refreshVisuals?.(group);
  });
  return {
    group, plan, gateDir, equipment, gateModel, mast, observatory, flagDir, landmarkCollider, windDiscovery,
    set onVisualChange(listener){refreshVisuals=listener;},
    resolve(position,radius,height){return landmarkCollider.resolve(position,radius,height)+equipmentCollider.resolve(position,radius,height)
      +(windDiscovery?.resolve(position,radius,height) ?? 0);},
    update(dt, player) {
      t += dt; flag.rotation.y = Math.sin(t * 1.8) * 0.12; ring.rotation.z = entryOpen() ? t * 0.13 : 0;
      if(movingRing)movingRing.rotation.y=Math.sin(t*.18)*.22;
      let message = null;
      if (!state.overlook && near(player.position, plan.overlook, 4.5)) { state.overlook = true; message = TRAIL_TEXT.found; }
      if (!state.water && (waterway.discovered||waterway.entranceOpen&&near(player.position,gateDir,8))) { state.water = true; message = waterway.entranceOpen?'물의 사당 입구를 찾았다. 문으로 바로 들어갈 수 있다.':TRAIL_TEXT.water; }
      if (!waterway.entranceOpen&&!state.restored && waterway.solved) { state.restored = true; message = TRAIL_TEXT.restored; }
      sync();
      return windDiscovery?.update(dt,player,state.glider) || message;
    },
    getPrompt(position) {
      const bell = windDiscovery?.prompt(position);
      if (bell) return bell;
      if (!state.glider && near(position, plan.overlook, landmarkSpec.observatory.gliderReachPreserved)) return 'E — 접이식 활공막 챙기기';
      if (near(position, gateDir, 2.6)) return entryOpen() ? 'E — 물의 사당에 들어가기' : '멈춘 물레와 이어진 문이다';
      return null;
    },
    interact(position) {
      if (windDiscovery?.prompt(position)) return windDiscovery.ring();
      if (!state.glider && near(position, plan.overlook, landmarkSpec.observatory.gliderReachPreserved)) { state.glider = true; state.overlook = true; sync(); return { kind: 'glider', message: TRAIL_TEXT.equipped }; }
      if (entryOpen() && near(position, gateDir, 2.6)) return { kind: 'water-shrine' };
      return null;
    },
    exportState() { return windDiscovery ? { ...state, windBell: windDiscovery.discovered, ...windDiscovery.song.snapshot() } : { ...state }; },
    importState(s) {
      if (!s || s.version !== 1 || ['overlook', 'glider', 'water', 'restored'].some(k => typeof s[k] !== 'boolean')) return false;
      for(const key of Object.keys(state)) state[key]=s[key];
      state.restored = waterway.solved; state.water ||= waterway.discovered;
      state.overlook ||= state.glider;
      windDiscovery?.restore(s);
      sync(); return true;
    },
    get glider() { return state.glider; },
    get records() {
      const records = Object.entries(TRAIL_TEXT).flatMap(([key, text]) => {
        const has = ({ found: state.overlook, equipped: state.glider, water: state.water, restored: state.restored })[key];
        return has ? [{ key: 'trail-' + key, text: key==='water'&&waterway.entranceOpen?'물의 사당 입구를 발견했다. 문으로 바로 들어갈 수 있다.':key === 'restored' ? `${text} ${waterway.record}` : text }] : [];
      });
      if (windDiscovery?.discovered) records.push(windDiscovery.record);
      const song=windDiscovery?.song;
      if(song?.count)records.push({key:'trail-swallow-song',text:song.complete
        ? '제비의 노래 · 바람종을 울리자 제비 세 마리가 처마 위로 날아올랐다.'
        : song.count===3?'세 소리를 모았다. 금빛 천 아래 바람종에 들려주자.'
        : '제비깃 '+song.count+'/3 · 다음 깃은 '+windDiscovery.remaining.label+'에서 찾아보자.'});
      return records;
    },
    get landmarks() { return [
      ...(state.overlook ? [{ dir: plan.overlook, label: '바람고개', done: state.glider }] : []),
      ...(state.water ? [{ dir: waterway.entranceOpen?gateDir:plan.waterway, label: waterway.entranceOpen?'물의 사당 입구':'물길 유적', done: entryOpen() }] : []),
      ...(windDiscovery?.discovered ? [{ dir: windDiscovery.dir, label: '바람종', done: true }] : []),
    ]; },
  };
}
