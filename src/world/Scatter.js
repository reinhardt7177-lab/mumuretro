// 지면 산포 — 나무 · 바위 · 덤불 · 풀. 아트 바이블 "디테일은 밀도에서 온다".
//
// 이 파일이 화면을 채운다. 조명이 아무리 좋아도 빈 들판은 빈 들판이다.
// 로우폴리 100개가 하이폴리 1개보다 디테일해 보인다 — 그 100개를 만드는 게 여기다.
//
// 두 가지를 v1에서 배운 대로 지킨다.
//  1) 밀도는 **0 아니면 1**이다. 어중간하게 흩뿌리면 풀밭으로도 맨땅으로도 안 읽히고
//     그냥 지면에 뭔가 떨어진 것처럼 보인다.
//  2) 전역 InstancedMesh를 만들지 않는다. v1에서 frustumCulled=false인 풀 하나가
//     행성 반대편까지 매 프레임 정점 셰이더를 통과시켜 100만 삼각형을 그렸다.
//     여기서는 구를 셀로 나눠 셀마다 인스턴스를 만든다 — 등 뒤 셀은 통째로 빠진다.
import * as THREE from 'three';
import { toon } from '../render/Toon.js';
import { LIGHT, FOLIAGE as PALETTE } from '../data/lighting.js';
import { fbm } from '../util/noise.js';
import { natureGeometry } from './NatureAssets.js';
import { quality } from '../render/Quality.js';
import { woodlandPart } from './LandmarkAssets.js';
import { woodlandMaterials, injectFoliageFade, setFoliageFocus } from './WoodlandStyle.js';
import { buildMeshGroundCollider } from './MeshGroundCollider.js';
import { fieldBoulderPart } from './WorldArt.js';
import { fieldworkPart, whenFieldworkReady } from './FieldworkAssets.js';

// Only the new authored limestone uses this tint correction. The stored
// instance colours, seeded placement and legacy tier materials stay intact.
export function applyNewBoulderTint(material){
  if(material?.name!=='Wayfarer limestone mineral')return false;
  const previous=material.onBeforeCompile;
  material.onBeforeCompile=shader=>{
    previous?.(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #if defined(USE_COLOR_ALPHA)
        diffuseColor*=vec4(mix(vColor.rgb,vec3(1.0),.8),vColor.a);
      #elif defined(USE_COLOR)
        diffuseColor.rgb*=mix(vColor,vec3(1.0),.8);
      #endif
    `);
  };
  material.customProgramCacheKey=()=> 'mumu-wayfarer-limestone-instance-white80-v1';
  material.needsUpdate=true;return true;
}


// Same placements, smaller render batches. The local Iris Xe comparison of
// 24/96/216/384 cells favoured 96 for high quality without excessive draw calls.
const LAT_BANDS = 8, LON_SECTORS = 12;

// ── 배치 규칙 ───────────────────────────────────────────────────────────────
// 구역 데이터를 따로 두지 않고 **지형 자신**에서 유도한다. 높이와 경사 두 축이면
// "여기 뭐가 자랄까"가 정해진다. 새 데이터가 늘지 않는 게 이 방식의 값어치다.
//
// ★ 높이·경사만으로 유도했더니 평지가 전부 같은 값이 나와서 **온 행성이 균일한 숲**이 됐다.
// 그건 §1을 정면으로 깬다 — 나무가 시야를 막으면 랜드마크가 안 보이고 삼각형 규칙이 무의미해진다.
// 그래서 축을 하나 더 둔다: **대역 노이즈**. 주파수를 낮게(1.3) 잡아 구획이 약 50u로 나온다.
// 지평선이 28u이므로 "숲 안에 있다" / "초원에 있다"가 명확히 갈린다.
const ZONE_FREQ = 1.3;
export function zoneAt(dir) {
  return fbm(dir.x * ZONE_FREQ, dir.y * ZONE_FREQ, dir.z * ZONE_FREQ, 3) * 0.5 + 0.5;   // 0..1
}

// h 높이(월드)   s 경사(도)   z 대역값(0..1)
export function biomeAt(h, s, z) {
  if (s > 32) return 'bare';            // 절벽 — 아무것도 못 붙는다
  if (h > 7.5) return 'alpine';         // 고지대 — 바위와 마른 덤불만
  if (s > 22) return 'slope';           // 비탈 — 바위와 덤불
  if (z > 0.55) return 'forest';        // 숲 구획
  if (h < -1.2) return 'basin';         // 분지 바닥 — 풀이 무성하다
  return 'meadow';                      // 초원 — 나무 0. 여기서 시야가 열린다
}

// 바이옴별 밀도. 0이면 아예 안 깐다(중간값 금지).
//
// ★ 나무 밀도를 0.10 → 0.020으로 낮췄다. 계산해 보면 0.10은 4u²당 한 그루로,
//   수관 반경 1.5u짜리 나무가 서로 닿는 밀도다(실사용에서 벽이 됐다).
//   숲으로 읽히면서 걸어 다닐 수 있는 간격은 15~20u²당 한 그루다.
const DENSITY = {
// ★★ 인스턴스 풀은 **완전히 없앴다.** 잔디는 GrassCarpet이 지면 한 장으로 덮는다.
//   카펫을 깐 뒤에도 억새 몇 포기를 악센트로 남겼는데, 그게 카펫 위에 꽂힌 파편으로 보여
//   맵을 지저분하게 만들었다(실사용 지적). 잔디를 두 방식으로 동시에 표현하면 안 된다.
//   질감이 더 필요하면 카펫 자신의 색·굴곡으로 넣는다. 물건을 더 꽂지 않는다.
  forest: { tree: 0.026, rock: 0.010, bush: 0.070 },
  meadow: { tree: 0,     rock: 0.008, bush: 0.030 },   // 나무 없음 — 시야 확보
  basin:  { tree: 0.004, rock: 0.006, bush: 0.090 },
  slope:  { tree: 0.006, rock: 0.130, bush: 0.070 },
  alpine: { tree: 0,     rock: 0.190, bush: 0.030 },
  bare:   { tree: 0,     rock: 0,     bush: 0 },
};

// ── 지오메트리 ──────────────────────────────────────────────────────────────
// 전부 한 번만 만들어 모든 셀이 공유한다. 로우폴리라 하나하나가 20~60삼각형이다.

// 나무 — 원뿔 층 대신 서로 포개진 세 덩어리. 넓은 수관/위로 자란 수관 두 벌을 공유한다.
// 덩어리는 각 20삼각형이고 부드러운 법선만 사용하므로 인스턴스나 셀 수는 늘지 않는다.
// ★ 줄기가 1.5u뿐이라 수관 밑동이 y=0.88이었다. 캐릭터 키가 1.5u이므로
//   **나무 밑을 지나갈 수 없었다** — 숲이 통과 불가능한 벽이 됐다(실사용 확인).
//   줄기를 3.0u로 늘려 수관 밑동을 y=2.2로 올린다. 머리 위로 지나간다.
// 비율도 같이 잡는다: 전체 높이 1.9~3.8u(캐릭터의 1.3~2.5배)는 관목이지 나무가 아니다.
//   실제 나무는 사람의 10배, 스타일라이즈드 게임도 보통 3~5배다.
function treeGeo(seed) {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.16, 0.26, 3.0, 5);
  trunk.translate(0, 1.5, 0);
  parts.push({ geo: trunk, kind: 'trunk' });
  const lobes = seed % 2
    ? [{ x: -0.55, y: 3.35, z: 0.05, r: 1.38, h: 0.96, d: 1.18 },
       { x: 0.60, y: 3.70, z: -0.18, r: 1.42, h: 1.04, d: 1.25 },
       { x: -0.08, y: 4.48, z: 0.10, r: 1.28, h: 1.12, d: 1.14 }]
    : [{ x: -0.35, y: 3.34, z: -0.10, r: 1.26, h: 0.94, d: 1.12 },
       { x: 0.38, y: 4.00, z: 0.14, r: 1.25, h: 1.08, d: 1.05 },
       { x: -0.15, y: 4.80, z: -0.02, r: 0.95, h: 1.00, d: 0.91 }];
  for (const t of lobes) {
    const g = new THREE.IcosahedronGeometry(1, 0);
    // 같은 좌표는 같은 법선. 면 수를 늘리지 않고 둥근 잎 덩어리로 빛을 받는다.
    g.attributes.normal.copy(g.attributes.position);
    g.normalizeNormals();
    g.scale(t.r, t.h, t.d);
    g.translate(t.x, t.y, t.z);
    parts.push({ geo: g, kind: 'canopy' });
  }
  return parts;
}

// 바위 — 이코사헤드론을 찌그러뜨린다. 구는 바위로 안 보이고, 상자는 벽돌로 보인다.
//
// ★ IcosahedronGeometry는 **인덱스 없는** 지오메트리라 면마다 정점이 따로 있다.
//   여기에 정점마다 독립적인 난수로 변위를 주면 같은 자리에 있던 정점들이 서로 다른 곳으로
//   흩어져 **면이 갈라진다** — 바위가 판자 파편이 됐던 원인이다(실사용 확인).
//   그래서 난수를 위치에서 해시해 뽑는다. 같은 자리의 정점은 반드시 같은 값을 받는다.
function rockGeo(seed) {
  const g = new THREE.IcosahedronGeometry(0.55, 0);
  const p = g.attributes.position;
  // 위치 해시 — 좌표를 정수로 양자화해 섞는다. 좌표가 같으면 결과가 같다.
  const hash = (x, y, z) => {
    const q = (v) => Math.round(v * 1000);
    let h = (q(x) * 73856093) ^ (q(y) * 19349663) ^ (q(z) * 83492791) ^ (seed * 2654435761);
    h = (h ^ (h >>> 13)) >>> 0;
    return (h % 100000) / 100000;
  };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.60 + hash(x, y, z) * 0.75;
    p.setXYZ(i, x * k * 1.25, y * k * 0.72, z * k * 1.1);
  }
  g.computeVertexNormals();
  g.translate(0, 0.16, 0);
  return g;
}

// 덤불 — 낮은 반구 3개. 나무와 풀 사이의 중간 크기를 메운다.
function bushGeo() {
  const parts = [];
  for (const b of [[0, 0, 0, 0.42], [0.26, 0, 0.12, 0.30], [-0.20, 0, -0.14, 0.26]]) {
    const g = new THREE.IcosahedronGeometry(b[3], 0);
    g.scale(1, 0.72, 1);
    g.translate(b[0], b[3] * 0.55, b[2]);
    parts.push(g);
  }
  return mergeGeos(parts);
}

// 인덱스 없는 지오메트리 여러 개를 하나로. BufferGeometryUtils를 끌어오지 않으려고 직접 한다.
function mergeGeos(list) {
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const idx = [];
  let vo = 0;
  for (const g of list) {
    const p = g.attributes.position, nAttr = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      pos[(vo + i) * 3] = p.getX(i); pos[(vo + i) * 3 + 1] = p.getY(i); pos[(vo + i) * 3 + 2] = p.getZ(i);
      nor[(vo + i) * 3] = nAttr.getX(i); nor[(vo + i) * 3 + 1] = nAttr.getY(i); nor[(vo + i) * 3 + 2] = nAttr.getZ(i);
    }
    const gi = g.index;
    if (gi) for (let i = 0; i < gi.count; i++) idx.push(vo + gi.getX(i));
    else for (let i = 0; i < p.count; i++) idx.push(vo + i);
    vo += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
}

// ── 바람 ────────────────────────────────────────────────────────────────────
// 정점 셰이더에서 민다. CPU로 흔들면 매 프레임 수만 개 행렬을 다시 써야 한다.
// <begin_vertex>의 transformed는 인스턴스 로컬이라 y가 곧 높이다 — 밑동 고정이 공짜다.
const WIND = { speed: 1.35, amp: 0.16 };
function injectWind(mat, ampScale, uTime) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader) => {
    if (prev) prev(shader);
    shader.uniforms.uWindT = uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindT;')
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float wph = 0.0;
        #ifdef USE_INSTANCING
          wph = instanceMatrix[3].x * 0.55 + instanceMatrix[3].z * 0.42;
        #endif
        float wk = transformed.y * transformed.y * ${(WIND.amp * ampScale).toFixed(4)};
        transformed.x += sin(uWindT * ${WIND.speed.toFixed(2)} + wph) * wk;
        transformed.z += cos(uWindT * ${(WIND.speed * 0.7).toFixed(2)} + wph * 1.3) * wk * 0.55;
      `);
  };
  mat.needsUpdate = true;
}

export function buildScatter(scene, planet, opts = {}) {
  const R = planet.R;
  const samples = opts.samples ?? 160000;
  let seed = opts.seed ?? 91;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const uTime = { value: 0 };

  // 종류별 지오메트리와 머티리얼
  const treeA = treeGeo(1), treeB = treeGeo(2);
  let distantShrub, shrubMaterial;
  const geos = {
    trunk:  treeA[0].geo,
    canopyA: mergeGeos(treeA.filter(p => p.kind === 'canopy').map(p => p.geo)),
    canopyB: mergeGeos(treeB.filter(p => p.kind === 'canopy').map(p => p.geo)),
    rockA: rockGeo(3), rockB: rockGeo(11),
    bush: bushGeo(),
  };
  const woodland=Object.fromEntries(['trunk','canopyA','canopyB'].map(k=>[k,woodlandPart(k)]));
  const boulders={rockA:fieldBoulderPart(0),rockB:fieldBoulderPart(1)};
  // A flat stone can clear the ground at its centre and still hang in the
  // air on the downhill side. Sample its actual authored base contour.
  const rockFeet={};
  for(const [kind,part] of Object.entries(boulders)){
    if(!part)continue;
    const positions=part.geometry.attributes.position,feet=new Map();
    for(let i=0;i<positions.count;i++){
      if(positions.getY(i)>.008)continue;
      const p=new THREE.Vector3().fromBufferAttribute(positions,i);
      feet.set(p.x.toFixed(4)+':'+p.z.toFixed(4),p);
    }
    rockFeet[kind]=[...feet.values()];
  }
  const rockBodies=new WeakMap();
  // Same physical shape in all tiers. Only the mineral texture is reduced.
  for(const [key,part]of Object.entries(boulders))if(part)geos[key]=part.geometry;
  const detailedGeos = Object.fromEntries(Object.keys(geos).map(k => [k,
    woodland[k]?.geometry || natureGeometry(k) || geos[k]]));
  for(const [key,part]of Object.entries(boulders))if(part)detailedGeos[key]=part.geometry;
  const treeStyle=woodlandMaterials(woodland.trunk,woodland.canopyA,uTime);
  const rockStyle=boulders.rockA?.material.clone();if(rockStyle){rockStyle.color.set(0xffffff);rockStyle.userData.outlineParameters={visible:false};}
  applyNewBoulderTint(rockStyle);
  // 시각 메시의 윗부분에 기울기 여유를 더한 보수적인 충돌 높이.
  // 지상 반경은 이전과 같고, 발이 이 높이보다 위에 있을 때만 지나갈 수 있다.
  const heightOf = (keys, tilt) => {
    let height = 0;
    for (const key of keys) {
      const bounds = new THREE.Box3();
      for (const g of [geos[key], detailedGeos[key]]) { g.computeBoundingBox(); bounds.union(g.boundingBox); }
      const b = bounds;
      const radius = Math.hypot(Math.max(Math.abs(b.min.x), Math.abs(b.max.x)),
        Math.max(Math.abs(b.min.z), Math.abs(b.max.z)));
      height = Math.max(height, b.max.y + radius * Math.sin(tilt / 2));
    }
    return height;
  };
  const collisionHeights = {
    tree: heightOf(['trunk', 'canopyA', 'canopyB'], 0.10),
    rockA: heightOf(['rockA'], 0.6), rockB: heightOf(['rockB'], 0.6),
  };

  // ★ toonShared를 쓰면 안 된다. 캐시 키가 색+옵션이라 0xffffff를 세 번 부르면
  //   수관·바위·덤불이 **같은 머티리얼 인스턴스**를 받는다. 거기에 종류별로 다른 바람을
  //   injectWind로 세 번 겹쳐 넣어서 바위가 흔들리고 수관 진폭이 배가 됐다(실사용 확인).
  // ★ 베이스 색은 전부 흰색이어야 한다. instanceColor는 머티리얼 색에 **곱해지므로**
  //   갈색 머티리얼 × 갈색 인스턴스색 = 거의 검정이 된다(줄기가 새까맣게 나온 원인).
  const mats = {
    trunk:  toon(0xffffff),
    canopy: toon(0xffffff, { rim: 0.10 }),
    rock:   toon(0xffffff, { rim: 0.05 }), // 바위 지오메트리의 면 법선을 쓴다.
    bush:   toon(0xffffff, { rim: 0.06 }),
  };
  Object.values(mats).forEach(m => {
    m.vertexColors = true;
    m.userData.outlineParameters = { visible: false };
  });
  injectWind(mats.canopy, 0.16, uTime);   // 수관도 흔들려야 한다. 풀만 흔들리면 나무가 말뚝이 된다
  injectFoliageFade(mats.canopy);
  // The low/min canopy has no vertex color attribute. Its tint comes from
  // instanceColor; enabling USE_COLOR here multiplies it by a missing color.
  mats.canopy.vertexColors = !!geos.canopyA.attributes.color && !!geos.canopyB.attributes.color;
  mats.rock.vertexColors = !!geos.rockA.attributes.color && !!geos.rockB.attributes.color;
  // The simple trunk and shrub use instance tint alone. Supplying their
  // white vertex base also keeps the detailed legacy fallback usable.
  for(const geometry of [geos.trunk,geos.bush]){
    if(!geometry.attributes.color){
      const colors=new Uint8Array(geometry.attributes.position.count*3).fill(255);
      geometry.setAttribute('color',new THREE.Uint8BufferAttribute(colors,3,true));
    }
  }
  injectWind(mats.bush, 0.35, uTime);
  function applyShrubPigment(material){
    const previous=material.onBeforeCompile;
    material.onBeforeCompile=shader=>{
      previous(shader);
      // Pigments belong to the folded leaves. The existing forest palette
      // only shifts their hue gently across each patch.
      shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',
        '#include <color_vertex>\nvColor.rgb=color.rgb*mix(vec3(1.),instanceColor,.23);');
      shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal*.54+vec3(0.,.78,0.));');
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''));
    };
    material.needsUpdate=true;
  }

  // 셀별 수집통
  const cellCount = LAT_BANDS * LON_SECTORS;
  const kinds = ['trunk', 'canopyA', 'canopyB', 'rockA', 'rockB', 'bush'];
  const bins = [];
  for (let c = 0; c < cellCount; c++) {
    const b = {}; for (const k of kinds) b[k] = [];
    bins.push(b);
  }
  const cellOf = (dir) => {
    const lat = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));            // -π/2..π/2
    const lon = Math.atan2(dir.z, dir.x) + Math.PI;                         // 0..2π
    const bi = Math.min(LAT_BANDS - 1, Math.floor((lat / Math.PI + 0.5) * LAT_BANDS));
    const si = Math.min(LON_SECTORS - 1, Math.floor(lon / (Math.PI * 2) * LON_SECTORS));
    return bi * LON_SECTORS + si;
  };

  // 사당 자리에는 아무것도 심지 않는다. 건물 안에서 나무가 자라면 즉시 고장으로 읽힌다.
  const exclude = opts.exclude || (() => false);

  const dir = new THREE.Vector3(), up = new THREE.Vector3(), pos = new THREE.Vector3();
  const q = new THREE.Quaternion(), m = new THREE.Matrix4(), scl = new THREE.Vector3();
  const col = new THREE.Color();
  const Y = new THREE.Vector3(0, 1, 0);
  const counts = { tree: 0, rock: 0, bush: 0 };
  // ── 충돌체 ──────────────────────────────────────────────────────────────
  // 나무 줄기와 바위만 막는다. 덤불·억새는 통과시킨다 — 작은 것에 걸리면
  // 걷는 게 답답해지고, 아이는 "왜 여기서 막히지"를 이해하지 못한다.
  // 방향 + 반경만 저장한다. 구면이라 이 둘이면 각거리 비교로 끝난다.
  const colliders = [];
  const treePairs=[];

  const place = (cell, kind, size, tilt, color) => {
    up.copy(dir);
    pos.copy(up).multiplyScalar(R + planet.heightAt(up));
    q.setFromUnitVectors(Y, up);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(Y, rnd() * Math.PI * 2));
    if (tilt) {
      // 살짝 기울인다. 전부 수직이면 심어 놓은 티가 난다.
      const ax = new THREE.Vector3(rnd() - 0.5, 0, rnd() - 0.5).normalize();
      q.multiply(new THREE.Quaternion().setFromAxisAngle(ax, (rnd() - 0.5) * tilt));
    }
    scl.setScalar(size);
    m.compose(pos, q, scl);
    const item={m:m.clone(),c:color.clone()};bins[cell][kind].push(item);return item;
  };

  for (let i = 0; i < samples; i++) {
    const z = rnd() * 2 - 1, th = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    dir.set(r * Math.cos(th), z, r * Math.sin(th));
    if (exclude(dir)) continue;
    const h = planet.heightAt(dir);
    const s = planet.slopeDegAt(dir);
    const d = DENSITY[biomeAt(h, s, zoneAt(dir))];
    const cell = cellOf(dir);
    const roll = rnd();

    if (roll < d.tree) {
      const b = rnd() < 0.5;
      const sz = 0.80 + rnd() * 0.60;   // 전체 4.6~8.4u = 캐릭터(1.5u)의 3~5.6배
      const wood=place(cell, 'trunk', sz, 0.10, col.set(PALETTE.trunk));
      const treeBody={ dir: dir.clone(), r: 0.26 * sz + 0.06, height: collisionHeights.tree * sz,kind:'tree',matrix:wood.m };colliders.push(treeBody);
      const pal = h > 5.5 ? PALETTE.canopyDry : PALETTE.canopy;
      const crown=place(cell, b ? 'canopyA' : 'canopyB', sz, 0.10,
        col.set(pal[Math.floor(rnd() * pal.length)]).multiplyScalar(0.88 + rnd() * 0.24));
      treePairs.push({wood,crown,body:treeBody,size:sz,sample:i});
      counts.tree++;
    } else if (roll < d.tree + d.rock) {
      const rsz = 0.5 + rnd() * 1.5;
      const rockKind = rnd() < 0.5 ? 'rockA' : 'rockB';
      const rock=place(cell, rockKind, rsz, 0.6,
        col.set(PALETTE.rock[Math.floor(rnd() * PALETTE.rock.length)]).multiplyScalar(0.85 + rnd() * 0.3));
      rock.body={dir:dir.clone(),r:.52*rsz,height:collisionHeights[rockKind]*rsz,kind:'rock',geometryKind:rockKind,matrix:rock.m};
      colliders.push(rock.body);
      counts.rock++;
    } else if (roll < d.tree + d.rock + d.bush) {
      place(cell, 'bush', 0.6 + rnd() * 0.8, 0.15,
        col.set(PALETTE.bush[Math.floor(rnd() * PALETTE.bush.length)]).multiplyScalar(0.88 + rnd() * 0.24));
      counts.bush++;
    }
  }

  // Curated physical approach spaces. Consume the original RNG in full first:
  // all untouched trees, rocks and bushes retain their previous transforms.
  const approachClearance={originalTrees:counts.tree,removed:[],corridors:(opts.portalClearings||[]).map(s=>({...s,forward:new THREE.Vector3(0,0,1).applyQuaternion(s.quaternion),right:new THREE.Vector3(1,0,0).applyQuaternion(s.quaternion)}))};
  const tangent=new THREE.Vector3();
  for(const pair of treePairs)for(const corridor of approachClearance.corridors){
    const dot=pair.body.dir.dot(corridor.dir);if(dot<Math.cos(26/R))continue;
    tangent.copy(pair.body.dir).addScaledVector(corridor.dir,-dot).multiplyScalar(R);
    const z=tangent.dot(corridor.forward),x=tangent.dot(corridor.right),allowance=1.7*pair.size;
    if(z<3-allowance||z>18+allowance||Math.abs(x)>THREE.MathUtils.lerp(2.8,4.2,THREE.MathUtils.clamp((z-3)/15,0,1))+allowance)continue;
    pair.wood.approachPruned=pair.crown.approachPruned=pair.body.approachPruned=true;
    approachClearance.removed.push({portal:corridor.id,sample:pair.sample,dir:pair.body.dir.toArray(),size:pair.size,wood:pair.wood.m.toArray(),crown:pair.crown.m.toArray()});counts.tree--;break;
  }
  for(const cell of bins)for(const kind of kinds)cell[kind]=cell[kind].filter(item=>!item.approachPruned);
  for(let i=colliders.length-1;i>=0;i--)if(colliders[i].approachPruned)colliders.splice(i,1);

  // 셀 × 종류마다 InstancedMesh 하나. 등 뒤 셀은 프러스텀에서 통째로 빠진다.
  const meshes = [];
  const shrubCells=[];
  const shrubFocus=new THREE.Vector3(Infinity,Infinity,Infinity);
  let lastShrubPlayer=null;
  let tris = 0;
  const geoOf = (k) => (quality.name === 'high' || quality.name === 'mid' ? detailedGeos : geos)[k];
  const matOf = (k) => treeStyle&&(quality.name==='high'||quality.name==='mid')&&k==='trunk'?treeStyle.bark
    :treeStyle&&(quality.name==='high'||quality.name==='mid')&&k.startsWith('canopy')?treeStyle.leaves
    :k === 'trunk' ? mats.trunk
    : k.startsWith('canopy') ? mats.canopy
    : k.startsWith('rock') ? (rockStyle&&(quality.name==='high'||quality.name==='mid')?rockStyle:mats.rock)
    : shrubMaterial&&(quality.name==='high'||quality.name==='mid') ? shrubMaterial : mats.bush;

  for (let c = 0; c < cellCount; c++) {
    for (const k of kinds) {
      const list = bins[c][k];
      if (!list.length) continue;
      const geo = geoOf(k);
      const inst = new THREE.InstancedMesh(geo, matOf(k), list.length);
      inst.castShadow = k !== 'grass';       // 풀 그림자는 비용만 크고 눈에 안 띈다
      inst.receiveShadow = true;
      list.forEach((it, i) => { inst.setMatrixAt(i, it.m); inst.setColorAt(i, it.c); });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();          // 인스턴스 행렬 반영 — 없으면 컬링이 엉뚱하게 걸린다
      inst.name = `sc_${c}_${k}`;
      inst.userData.natureKind = k;
      if(k==='bush')shrubCells.push(inst);
      if(rockFeet[k])rockBodies.set(inst,list.map(item=>item.body));
      if(k.startsWith('canopy')){inst.userData.cameraOccluder=false;inst.customDepthMaterial=treeStyle&&(quality.name==='high'||quality.name==='mid')?treeStyle.depth:undefined;}
      if(woodland[k])inst.userData.adventureAsset='woodland-v03';
      scene.add(inst);
      meshes.push(inst);
      tris += list.length * (geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3);
    }
  }

  whenFieldworkReady(() => {
    const shrub=fieldworkPart('Waxmyrtle');
    if (!shrub) return;
    detailedGeos.bush=shrub.geometry;
    shrubMaterial=shrub.material.clone();
    injectWind(shrubMaterial,.35,uTime);
    applyShrubPigment(shrubMaterial);
    distantShrub=fieldworkPart('WaxmyrtleDistance')?.geometry;
    const fallbackGeometry=geos.bush;
    if(distantShrub){
      geos.bush=distantShrub;
      mats.bush.side=THREE.DoubleSide;
      applyShrubPigment(mats.bush);
    }
    shrubFocus.set(Infinity,Infinity,Infinity);
    // Use a single conservative camera bound in every quality tier. A
    // delayed model may arrive while the visible batch uses the distant LOD.
    const cameraBounds=shrub.geometry.boundingSphere.clone();
    if(distantShrub)cameraBounds.union(distantShrub.boundingSphere);
    for(const cell of shrubCells){
      cell.userData.cameraBounds=cameraBounds;
      cell.geometry=geoOf('bush');
      cell.material=matOf('bush');
      cell.computeBoundingSphere();
    }
    if(distantShrub)fallbackGeometry.dispose();
    if(lastShrubPlayer)updateFocus(lastShrubPlayer);
  });

  quality.onChange(() => {
    shrubFocus.set(Infinity,Infinity,Infinity);
    for (const inst of meshes) {
      inst.geometry = geoOf(inst.userData.natureKind);
      inst.material=matOf(inst.userData.natureKind);
      if(inst.userData.natureKind.startsWith('canopy'))inst.customDepthMaterial=treeStyle&&(quality.name==='high'||quality.name==='mid')?treeStyle.depth:undefined;
      inst.computeBoundingSphere();
    }
  });

  function updateFocus(player){
    lastShrubPlayer=player;
    setFoliageFocus(player);
    if(!player||!distantShrub||!(quality.name==='high'||quality.name==='mid'))return;
    if(player.position.distanceToSquared(shrubFocus)<4)return;
    shrubFocus.copy(player.position);
    const distance=quality.name==='high'?30:22;
    for(const cell of shrubCells){
      // Keep every shrub in the nearest cells detailed, including the camera
      // side of each cell. Hysteresis prevents a swap at each walking step.
      const bound=cell.boundingSphere;
      const range=bound.radius+distance+(cell.geometry===detailedGeos.bush?3:0);
      cell.geometry=bound.center.distanceToSquared(shrubFocus)<range*range?detailedGeos.bush:distantShrub;
    }
  }

  console.log(`[scatter] 나무 ${counts.tree} · 바위 ${counts.rock} · 덤불 ${counts.bush}`
    + ` · 메시 ${meshes.length}개 · ~${Math.round(tris / 1000)}k삼각형 · 충돌체 ${colliders.length}`);

  // 카펫이 "여기 풀이 자라는가"를 물을 때 쓴다. 바이옴 판정을 그대로 재사용하므로
  // 카펫과 산포물이 절대 어긋나지 않는다 — 규칙이 한 곳에만 있다.
  const grassAt = (dir) => {
    const b = biomeAt(planet.heightAt(dir), planet.slopeDegAt(dir), zoneAt(dir));
    return b === 'meadow' || b === 'basin' ? 1 : (b === 'forest' ? 0.75 : 0);
  };

  // ── 충돌 해결 ───────────────────────────────────────────────────────────
  // 구면이라 각거리 하나로 끝난다. 콜라이더가 5천 개대라 전수 비교해도
  // 내적 5천 번이다 — 공간 분할을 넣을 이유가 없다(측정해 보고 필요하면 그때).
  //
  // 밀어내는 방향은 접선이어야 한다. 월드 직선으로 밀면 구 표면에서 벗어난다.
  const _up = new THREE.Vector3(), _tan = new THREE.Vector3();
  // 셀프테스트가 구면 보행 코어만 재려면 충돌을 잠깐 꺼야 한다 —
  // 충돌이 있는 세계에서 "직진하면 제자리로 돌아온다"는 성립하지 않는다.
  const api = { enabled: true, branches:true };
  const resolve = (position, playerR = 0.32, footHeight = 0) => {
    if (!api.enabled) return 0;
    _up.copy(position).normalize();
    let hit = 0;
    for (const c of colliders) {
      if (footHeight > c.height + 0.10) continue;
      if(c.kind==='rock'&&boulders[c.geometryKind])continue;
      const cosA = _up.dot(c.dir);
      if (cosA <= 0) continue;                       // 행성 반대편
      const need = (c.r + playerR) / R;
      if (cosA >= Math.cos(need)) {                  // 파고들었다
        _tan.copy(_up).addScaledVector(c.dir, -cosA);
        if (_tan.lengthSq() < 1e-12) continue;       // 정확히 중심 — 밀 방향이 없다
        _tan.normalize();
        // 각거리 need 지점으로 정확히 밀어낸다
        _up.copy(c.dir).multiplyScalar(Math.cos(need)).addScaledVector(_tan, Math.sin(need)).normalize();
        hit++;
      }
    }
    if (hit) { position.copy(_up); planet.projectToSurface(position); }
    // Exposed wooden branches are solid during a jump, while leaf sprays are
    // visual. Build a reusable narrow phase only for actually nearby trees.
    for(const c of colliders){
      const rock=c.kind==='rock'&&boulders[c.geometryKind];
      if(!(rock||c.kind==='tree'&&footHeight>.65&&api.branches)||footHeight>c.height+.1||_up.dot(c.dir)<Math.cos(2.8/planet.R))continue;
      const kind=rock?c.geometryKind:'trunk';
      if(!c.branchCollider){const proxy=new THREE.Mesh(geoOf(kind),matOf(kind));proxy.matrixAutoUpdate=false;proxy.matrix.copy(c.matrix);proxy.matrixWorld.copy(c.matrix);c.branchCollider=buildMeshGroundCollider(planet,proxy,{recoverInterior:!!rock});}
      c.branchCollider.meshes[0].geometry=geoOf(kind);
      hit+=c.branchCollider.resolve(position,playerR,footHeight);
    }
    return hit;
  };

  return {
    meshes, counts, tris, biomeAt, zoneAt, grassAt, treeStyle, woodland, boulders,
    colliders, resolve, collision: api,
    reseat(){
      let moved=0,maxDelta=0;
      const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),direction=new THREE.Vector3(),foot=new THREE.Vector3();
      for (const mesh of meshes) {
        const bodies=rockBodies.get(mesh),feet=rockFeet[mesh.userData.natureKind];
        let changed=false;
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,matrix);
          position.setFromMatrixPosition(matrix);
          const old=position.length();
          direction.copy(position).normalize();
          position.copy(planet.groundSurfaceAt(direction));
          matrix.setPosition(position);
          if(planet.meshGroundActive && feet?.length){
            let gap=0;
            for(const local of feet){
              foot.copy(local).applyMatrix4(matrix);
              const radius=foot.length();
              gap=Math.max(gap,radius-planet.R-planet.groundHeightAt(foot.multiplyScalar(1/radius)));
            }
            position.addScaledVector(direction,-gap-.012);
            matrix.setPosition(position);
          }
          if(bodies){bodies[i].matrix.copy(matrix);delete bodies[i].branchCollider;}
          const delta=position.length()-old;
          if(Math.abs(delta)<1e-5)continue;
          mesh.setMatrixAt(i,matrix);moved++;maxDelta=Math.max(maxDelta,Math.abs(delta));changed=true;
        }
        if(changed){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
      }
      for(const c of colliders)if(c.matrix && !(c.kind==='rock'&&rockFeet[c.geometryKind])){
        c.matrix.setPosition(planet.groundSurfaceAt(c.dir));delete c.branchCollider;
      }
      return{moved,maxDelta,directionsPreserved:true};
    },
    update(t) { uTime.value = t; },
    updateFocus,approachClearance,
  };
}
