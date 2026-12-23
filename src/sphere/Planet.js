// 구면 행성. 아래 봉우리/분지는 기존 저장과 장소 선택의 기준 높이장이다.
// 장소를 확정한 뒤 Landscape의 자체 설계 능선과 건축 부지를 적용한다.
// 원작의 내부 지형 알고리즘이나 개발 수치를 복원했다는 의미가 아니다.
import * as THREE from 'three';
import { PlanetSurfaceIndex } from './PlanetSurfaceIndex.js';
import { core, setTable, borrow, put, zeros, view } from './TerrainCore.js';
import { GROUND, PATH } from '../data/lighting.js';
import { addSurfaceDetail } from '../render/SurfaceDetail.js';
import { createLandscape } from '../world/Landscape.js';
import { createTerracedRelief } from '../world/TerracedRelief.js';

// 고도와 경사로 지면 색을 고른다.
// ★ 지도(ui/MapPage.js)가 이 함수를 그대로 쓴다. 지도용 색을 따로 적으면
//   지형을 손볼 때마다 두 곳이 어긋나고, 아이 눈에는 "지도가 틀렸다"로 보인다.
const _gLow = new THREE.Color(GROUND.grassLow);
const _gHigh = new THREE.Color(GROUND.grassHigh);
const _rock = new THREE.Color(GROUND.rock);
const _rockD = new THREE.Color(GROUND.rockDark);
const _peak = new THREE.Color(GROUND.peak);
const _sand = new THREE.Color(GROUND.sand);

export function terrainColor(h, slopeDeg, out) {
  // 고도 t: 분지 바닥(−3) → 최고봉(15)
  const t = Math.min(1, Math.max(0, (h + 3) / 18));
  if (t < 0.10) out.copy(_sand).lerp(_gLow, t / 0.10);          // 저지대 마른 흙 → 풀
  else if (t > 0.72) out.copy(_gHigh).lerp(_peak, (t - 0.72) / 0.28); // 정상부는 밝게
  else out.copy(_gLow).lerp(_gHigh, (t - 0.10) / 0.62);
  out.lerp(_rock, THREE.MathUtils.smoothstep(slopeDeg, 30, 40));
  out.lerp(_rockD, THREE.MathUtils.smoothstep(slopeDeg, 44, 52));
  return out;
}

export const SCALE = 2;
export const R = 34 * SCALE;                 // 68u. 둘레 427u
export const GRAIN_AMP = 0.8;                // 표면 잔결 — 이 값이 2u를 넘으면 실루엣을 오염시킨다

// 지형 메시 세밀도. IcosahedronGeometry의 detail은 각 모서리를 (detail+1)등분한다.
// 정점 간격 ≈ 1.0515·R / (detail+1) = 1.98u — 로우폴리 면이 눈에 보이는 밀도다.
// 플랫 셰이딩과 면 단위 색을 쓰므로 이 면들이 곧 디테일이 된다(§"정점 색").
const DETAIL = 36;

// ── 봉우리 목록 ─────────────────────────────────────────────────────────────
// 손으로 배치한다. 이 배열이 이 행성의 지형 전부다.
//   r  영향 반경(도). 지평선이 23.6°이므로 r=22면 화면을 꽉 채우는 주 랜드마크가 된다
//   h  높이(월드 단위). 플레이어 키 1.5u 기준
//   s  프로파일 지수. 1.0이면 곧은 원뿔(=삼각형), 클수록 밑동이 넓고 끝이 뾰족해진다
//
// 크기를 반드시 다르게 둔다 — 같은 크기가 반복되면 노이즈와 똑같아진다.
// 큰 것 하나, 중간 다섯, 작은 여섯.
export const PEAKS = [
  // 주 랜드마크 — 행성 어디서든 이것 하나는 방향 기준이 된다
  { lat:  30, lon:   0, r: 22, h: 15.0, s: 1.15 },
  // 중간 — 구역을 가르고 시야를 자른다
  { lat: -10, lon:  70, r: 15, h:  9.0, s: 1.10 },
  { lat:  55, lon: 140, r: 14, h:  8.0, s: 1.25 },
  { lat: -40, lon: 200, r: 16, h: 10.0, s: 1.05 },
  { lat:  10, lon: 250, r: 13, h:  7.0, s: 1.20 },
  { lat: -25, lon: 310, r: 12, h:  6.5, s: 1.15 },
  // 작은 것 — 걷는 동안의 리듬. 넘어갈지 돌아갈지를 자주 묻는다
  { lat:  45, lon:  45, r:  8, h:  4.0, s: 1.30 },
  { lat: -55, lon:  20, r:  9, h:  4.5, s: 1.20 },
  { lat:  15, lon: 180, r:  8, h:  3.8, s: 1.35 },
  { lat: -15, lon: 120, r:  7, h:  3.2, s: 1.40 },
  { lat:  70, lon: 260, r: 10, h:  5.0, s: 1.10 },
  { lat: -70, lon: 150, r:  9, h:  4.2, s: 1.25 },
  // ── 커버리지 보충 ────────────────────────────────────────────────────────
  // §1 규칙 "어느 지점에 서도 목표가 최소 두 개". __dbg.landmarkCoverage로 재 보니
  // 위 12개만으로는 400표본 중 63곳에서 하나 이하만 보였다. 구멍 좌표를 그대로 읽어 메운다.
  // 높이를 6~7u대로 잡은 이유: 가시 거리 = 28 + √(2·R·h)라 6u면 57u까지 보인다.
  // 4u짜리로 메우면 51u밖에 못 미쳐 구멍이 다시 생긴다.
  { lat: -25, lon: 285, r: 13, h:  7.2, s: 1.15 },
  { lat: -18, lon:  10, r: 11, h:  6.2, s: 1.25 },
  { lat:  20, lon: 225, r: 12, h:  6.6, s: 1.10 },
  { lat:  25, lon: 118, r: 11, h:  6.0, s: 1.30 },
  { lat:  58, lon: 300, r: 12, h:  6.8, s: 1.20 },
  // 2차 보충 — 남반구 lon 130~225에 큰 공백이 남아 있었다(13곳).
  // (-30,172) 하나가 lon 136~164 무리와 193~225 무리를 동시에 덮는다.
  { lat: -30, lon: 172, r: 12, h:  6.6, s: 1.15 },
  { lat: -38, lon: 232, r: 11, h:  6.2, s: 1.20 },
  { lat:  -5, lon:  45, r: 11, h:  6.0, s: 1.25 },
];

// 얕은 분지 — 봉우리만 있으면 나머지가 전부 같은 높이의 평지가 된다.
// 파인 곳이 있어야 능선이 능선으로 읽힌다.
export const BASINS = [
  { lat:   0, lon:  35, r: 18, d: 3.0 },
  { lat:  35, lon: 200, r: 20, d: 3.6 },
  { lat: -50, lon: 265, r: 16, d: 2.6 },
];

const DEG = Math.PI / 180;

function latLonDir(latDeg, lonDeg) {
  const la = latDeg * DEG, lo = lonDeg * DEG;
  return new THREE.Vector3(
    Math.cos(la) * Math.cos(lo),
    Math.sin(la),
    Math.cos(la) * Math.sin(lo),
  );
}

const _peakDirs = PEAKS.map(p => latLonDir(p.lat, p.lon));
core.planet(R, GRAIN_AMP);
setTable('peaks', PEAKS.map((p, i) => [..._peakDirs[i], p.r * DEG, p.h, p.s, Math.cos(p.r * DEG)]));
setTable('basins', BASINS.map(b => [...latLonDir(b.lat, b.lon), b.r * DEG, b.d, Math.cos(b.r * DEG)]));

export class Planet {
  constructor(scene,{deferMesh=false}={}) {
    this.R = R;
    this.scene = scene;
    this.levelSites=[];
    this.mesh = null;
    if(!deferMesh)this.rebuildTerrain();
  }

  // 지형 위에 별도 판을 놓지 않고 발길이 닿은 흙색을 지형 자신에 칠한다.
  // 원본 색에서 매번 시작하므로 같은 길을 다시 적용해도 색이 짙어지지 않는다.
  paintTrail(pathAt) {
    const geo = this.mesh.geometry, p = geo.attributes.position, c = geo.attributes.color;
    if (!this._unpaintedColors) this._unpaintedColors = c.array.slice();
    const dir = new THREE.Vector3(), color = new THREE.Color(), soil = new THREE.Color(PATH.soil);
    let painted = 0;
    for (let i = 0; i < p.count; i++) {
      dir.set(p.getX(i), p.getY(i), p.getZ(i)).normalize();
      const amount = THREE.MathUtils.clamp(Number(pathAt?.(dir)) || 0, 0, 1);
      if (amount > 0) painted++;
      color.setRGB(this._unpaintedColors[i * 3], this._unpaintedColors[i * 3 + 1], this._unpaintedColors[i * 3 + 2]);
      color.lerp(soil, amount);
      c.setXYZ(i, color.r, color.g, color.b);
    }
    c.needsUpdate = true;
    return painted;
  }

  // ── 높이장 ────────────────────────────────────────────────────────────────
  // dir은 단위벡터. 반환값은 기준 R로부터의 높이(월드 단위). 계산은 terrain.cpp에 있다.
  heightAt(dir) { return core.height(dir.x, dir.y, dir.z); }

  // 걷는 도착대. 높이장에는 더하고 지형 메시에서는 뺀다.
  get arrivalSupport() { return this._arrivalSupport; }
  set arrivalSupport(site) {
    this._arrivalSupport = site;
    setTable('dais', site ? [[...site.dir, site.inner, site.outer, site.height]] : []);
  }

  applyLandscape(spec,protectedSites,trailSamples){
    this.landscape=createLandscape(this,PEAKS,spec,protectedSites,trailSamples);
    return this.landscape;
  }

  applyTerraces(spec,protectedSites){
    this.terraces=createTerracedRelief(this,spec,protectedSites);return this.terraces;
  }

  colorAt(dir,height,slope,out,exposure){terrainColor(height,slope,out);return this.terraces?this.terraces.colorAt(dir,height,slope,out,exposure):out;}

  levelSite(id,direction,inner,outer,rebuild=true){
    if(this.levelSites.some(s=>s.id===id))return this.levelSites.find(s=>s.id===id);
    const dir=direction.clone().normalize(),height=this.heightAt(dir),beforeSlope=this.slopeDegAt(dir);
    const site={id,dir,height,inner,outer,cosOuter:Math.cos(outer/this.R),beforeSlope};this.levelSites.push(site);
    setTable('sites',this.levelSites.map(s=>[...s.dir,s.inner,s.outer,s.cosOuter,s.height]));
    if(rebuild)this.rebuildTerrain();
    site.afterSlope=this.slopeDegAt(dir);return site;
  }

  rebuildTerrain(){
    this._groundIndex?.dispose(); this._groundIndex=null;
    const replacement=this._build();
    if(!this.mesh){
      this.mesh=replacement;
      this.scene?.add(this.mesh);
      return;
    }
    this.mesh.geometry.dispose();this.mesh.material.dispose();
    this.mesh.geometry=replacement.geometry;this.mesh.material=replacement.material;this._unpaintedColors=null;
  }

  // 표면점(|·| = R + height)
  surfaceAt(dir, out = new THREE.Vector3()) {
    out.copy(dir).normalize();
    return out.multiplyScalar(R + this.heightAt(out));
  }

  // Authoring heightAt/surfaceAt remain analytic, so site choice, RNG,
  // static anchors and source GLB conforming do not silently change.
  enableMeshGround(options={}) {
    this._meshGroundEnabled=true;this._groundOptions=options;
    this._groundIndex?.dispose();this._groundIndex=new PlanetSurfaceIndex(this.mesh,options);
    return this._groundIndex;
  }
  get meshGroundActive() { return !!this._meshGroundEnabled; }
  meshGroundIndex() {
    if(!this._meshGroundEnabled)return null;
    if(!this._groundIndex?.isCurrent()) {
      this._groundIndex?.dispose();this._groundIndex=new PlanetSurfaceIndex(this.mesh,this._groundOptions);
    }
    return this._groundIndex;
  }
  groundHeightAt(dir) {
    const index=this.meshGroundIndex();if(!index)return this.heightAt(dir);
    const radius=index.radiusAt(dir);
    if(!Number.isFinite(radius))throw Error('Rendered terrain contact missing');
    return radius-this.R+(this.arrivalSupport?.delta(dir)||0);
  }
  groundSurfaceAt(dir,out=new THREE.Vector3()) {
    out.copy(dir).normalize();return out.multiplyScalar(this.R+this.groundHeightAt(out));
  }
  // Existing SurfaceTransform.moveOnSphere already calls this for every move,
  // including climb probes and collision recovery; jumpH remains independent.
  projectToSurface(v) {
    v.normalize();return v.multiplyScalar(this.R+this.groundHeightAt(v));
  }

  latLonToPos(latDeg, lonDeg) {
    return this.surfaceAt(latLonDir(latDeg, lonDeg));
  }

  // 경사(도) — 프롭 배치와 등반 판정에 쓴다.
  // 접선 두 방향으로 살짝 움직여 높이차를 본다.
  slopeDegAt(dir) { return core.slope(dir.x, dir.y, dir.z); }

  // 표면 위 물체를 앉히는 프레임(위치 + 회전). rotDeg는 up축 기준 yaw.
  frameAt(pos, rotDeg = 0) {
    const up = _t1.copy(pos).normalize();
    const ref = Math.abs(up.y) > 0.99 ? _X : _Y;
    const e = _t2.crossVectors(ref, up).normalize();
    const n = _t3.crossVectors(up, e).normalize();
    // ★ makeBasis(x, y, z)는 **오른손 기저**를 받는다(x × y = z).
    //   여기 e·up·n은 e = ref × up, n = up × e인데, e × up = −n이다.
    //   즉 (e, up, n)은 왼손 기저이고 행렬식이 −1 — 회전이 아니라 **반사**다.
    //   setFromRotationMatrix에 반사 행렬을 넣으면 엉뚱한 회전이 나온다.
    //   실제로 이걸로 세운 사당 여섯이 46°~110°씩 기울어 서 있었고, 내림판은
    //   아예 옆으로 누워 있었다(실사용 스크린샷에서 확인).
    //   z축을 e × up으로 잡으면 행렬식이 +1이 되고 로컬 +Y가 정확히 위를 본다.
    const zAx = new THREE.Vector3().crossVectors(e, up).normalize();
    const m = new THREE.Matrix4().makeBasis(e, up, zAx);
    const q = new THREE.Quaternion().setFromRotationMatrix(m);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(_Y, rotDeg * DEG));
    return { position: this.surfaceAt(up), quaternion: q };
  }

  // ── 메시 ──────────────────────────────────────────────────────────────────
  // 지형 모양은 그대로 두고 공유 꼭짓점의 색·법선만 이어 준다.
  // 풀밭의 면 경계가 먼저 읽히던 현상을 줄이고, 돌 소품의 각진 면과 구분한다.
  _build() {
    const started=performance.now(), geo=new THREE.BufferGeometry();
    const base=new THREE.IcosahedronGeometry(R, DETAIL), sites=[...this.levelSites,...(this.terraces?.refinementSites||[])];
    borrow(() => {
      // 부지만 촘촘히 나눈다. 이웃 면이 같은 모서리 중점을 써서 틈이 생기지 않는다.
      const zones=put(new Float64Array(sites.flatMap(s=>[...s.dir,Math.cos((s.outer+2)/R),s.rounds||2])));
      const total=core.alloc(4), source=base.attributes.position;
      const fine=core.refine(put(source.array),source.count,zones,sites.length,sites.length?this.terraces?.contract.refinementRounds||2:0,total);
      const n=view(Uint32Array,total,1)[0];
      const pos=core.alloc(n*12), heights=core.alloc(n*4), faces=core.alloc(n*16), normals=core.alloc(n*12);
      const colors=core.alloc(n*12), rock=zeros(n/3), surface=zeros(n*4), stats=core.alloc(16);
      view(Float32Array,pos,n*3).set(view(Float64Array,fine,n*3));
      core.displace(pos,n,heights);
      core.faces(pos,heights,n,faces);

      // 면마다 색 — 고도와 경사 두 축으로 고른다. 색 규칙은 지도와 함께 쓴다.
      const face=view(Float64Array,faces,n*2), ink=view(Float32Array,colors,n*3), bare=view(Uint8Array,rock,n/3);
      const up=new THREE.Vector3(), col=new THREE.Color();
      for (let f=0; f<n; f+=3) {
        const at=f*2, slope=face[at+4], exposure=face[at+5];
        this.colorAt(up.fromArray(face,at),face[at+3],slope,col,exposure);
        if(slope>18&&exposure>.12)bare[f/3]=1;
        // 면마다 아주 살짝 흔든다. 완전히 같은 색이 넓게 이어지면 로우폴리가 저해상도로 보인다.
        col.multiplyScalar(0.965 + ((f * 2654435761) % 1000) / 1000 * 0.07);
        for (let k=0; k<3; k++) col.toArray(ink,(f+k)*3);
      }
      const crease=25;
      core.soften(pos,normals,colors,rock,surface,n,crease,stats);

      const exposed=new Uint8Array(n), flags=view(Uint8Array,rock,n/3), take=(Type,at,size)=>view(Type,at,n*size).slice();
      for (let i=0; i<n; i++) exposed[i]=flags[(i/3)|0];
      geo.setAttribute('position',new THREE.BufferAttribute(take(Float32Array,pos,3),3));
      // 카펫이 드러난 바위 면을 통째로 버릴 때 쓴다.
      geo.setAttribute('aExposedRock',new THREE.BufferAttribute(exposed,1));
      geo.setAttribute('color',new THREE.BufferAttribute(take(Float32Array,colors,3),3));
      geo.setAttribute('normal',new THREE.BufferAttribute(take(Float32Array,normals,3),3));
      const [sharpGroups,sharpCorners,rejectedNormalPairs,maxSharedCorners]=view(Uint32Array,stats,4);
      if(sharpGroups)geo.setAttribute('aRockSurface',new THREE.BufferAttribute(take(Uint8Array,surface,4),4,true));
      geo.userData.rockFaceNormals={creaseDegrees:crease,lightingProfile:'height-field',sharpGroups,sharpCorners,rejectedNormalPairs,rockFaces:flags.reduce((a,b)=>a+b,0),maxSharedCorners,exposedAttributeBytes:n};
    });
    base.dispose();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    addSurfaceDetail(mat);
    mat.userData.outlineParameters = { visible: false };   // 지형에 외곽선은 그물망이 된다
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.castShadow = false;                                // 구 전체가 자기 그림자를 던지면 얼룩진다
    geo.userData.surfaceBuildMs=performance.now()-started;
    return mesh;
  }

  // 봉우리 방향 목록 — 카메라·배치·검증에서 "랜드마크가 보이는가"를 물을 때 쓴다.
  peakDirs() { return _peakDirs.map(d => d.clone()); }
}

const _Y = new THREE.Vector3(0, 1, 0), _X = new THREE.Vector3(1, 0, 0);
const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3();
const _t3 = new THREE.Vector3();
