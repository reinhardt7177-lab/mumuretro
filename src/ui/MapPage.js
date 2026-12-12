// 북쪽이 위인 탐사 수첩 지도. 방문한 칸은 기존 저장 형식으로 기록한다.
// 기본 그림은 행성 지면에서 뜬 Blender 등고선판이고 다른 지형에는 지면색을 그린다.
import * as THREE from 'three';

const CW = 800, CH = 400;          // 지도 그림 크기(2:1)
const GX = 200, GY = 100;          // 밝히는 칸 수
const REVEAL_U = 26;               // 이만큼 안이 밝아진다. 안개가 걷히는 거리와 맞춘다
const STEP_U = 1.2;                // 이만큼 걸을 때마다 한 번 칠한다

const latLonOf = (d) => ({
  lat: Math.asin(Math.max(-1, Math.min(1, d.y))),
  lon: Math.atan2(d.x, d.z),
});
const dirOf = (lat, lon, out) => out.set(
  Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
// The saved exploration grid is cut along +Z. Planet locations are authored
// from +X, with east toward +Z, so the readable chart uses that longitude.
const surveyLongitude=dir=>Math.atan2(dir.z,dir.x);

// A Blender relief of the actual terrain. The fallback also supports other planet layouts.
export async function loadSurveyPlate() {
  try {
    const image = new Image();
    image.src = 'assets/ui/survey-relief.webp';
    const [_, response] = await Promise.all([image.decode(), fetch('assets/ui/survey-relief.json')]);
    if (!response.ok || image.width !== 2 * image.height) return null;
    return {image, chart:await response.json()};
  } catch {
    return null;
  }
}

function matchesTerrain(plate,planet) {
  const chart=plate?.chart;
  if (!plate?.image || chart?.projection !== 'equirectangular' || chart.radius !== planet.R || !planet.meshGroundActive) return false;
  if (!Array.isArray(chart.samples) || chart.samples.length < 4) return false;
  const direction = new THREE.Vector3();
  return chart.samples.every(sample => {
    if (!sample || ![sample.lat,sample.lon,sample.height].every(Number.isFinite)) return false;
    const {lat,lon,height}=sample;
    if (Math.abs(lat)>90) return false;
    dirOf(lat*Math.PI/180,lon*Math.PI/180,direction);
    return Math.abs(planet.groundHeightAt(direction)-height)<.08;
  });
}

function paintAnalyticTerrain(bctx,planet) {
  const R = planet.R;
  const img = bctx.createImageData(CW, CH);
  const _d = new THREE.Vector3(), _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3();
  const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _c = new THREE.Color();
  const EPS = 0.005;
  for (let py = 0; py < CH; py++) {
    const lat = (0.5 - (py + 0.5) / CH) * Math.PI;
    for (let px = 0; px < CW; px++) {
      const lon = ((px + 0.5) / CW - 0.5) * Math.PI * 2;
      dirOf(lat, lon, _d);
      const h = planet.heightAt(_d);
      // 경사 — 접선 두 방향으로 조금 움직여 높이차를 본다
      _t1.set(Math.cos(lon), 0, -Math.sin(lon));
      _t2.crossVectors(_d, _t1).normalize();
      _d1.copy(_d).addScaledVector(_t1, EPS).normalize();
      _d2.copy(_d).addScaledVector(_t2, EPS).normalize();
      const arc = EPS * R;
      const dh1 = (planet.heightAt(_d1) - h) / arc, dh2 = (planet.heightAt(_d2) - h) / arc;
      const slope = Math.atan(Math.hypot(dh1, dh2)) * 180 / Math.PI;
      planet.colorAt(_d, h, slope, _c);
      // 위에서 내리쬐는 빛을 흉내 낸 음영 — 없으면 산맥이 안 읽힌다
      const shade = 1 - Math.min(0.42, Math.max(0, dh2) * 0.30);
      const i = (py * CW + px) * 4;
      img.data[i] = Math.round(Math.min(1, _c.r * shade) * 255);
      img.data[i + 1] = Math.round(Math.min(1, _c.g * shade) * 255);
      img.data[i + 2] = Math.round(Math.min(1, _c.b * shade) * 255);
      img.data[i + 3] = 255;
    }
  }
  bctx.putImageData(img, 0, 0);
}

export function buildMapPage(planet, player, shrines, specs, getLanding, getLandmarks, plate) {
  const R = planet.R;

  // ── 바탕 그림 — 행성 전체를 한 번만 그려 둔다 ──────────────────────────
  // 지형은 변하지 않으므로 다시 그릴 일이 없다. 밝힐 때는 여기서 칸을 오려 붙인다.
  const base = document.createElement('canvas');
  let printed = matchesTerrain(plate, planet);
  base.width = printed ? plate.image.width : CW;
  base.height = printed ? plate.image.height : CH;
  let cellWidth=base.width/GX, cellHeight=base.height/GY;
  const bctx = base.getContext('2d');
  if (printed) bctx.drawImage(plate.image, 0, 0);
  else paintAnalyticTerrain(bctx,planet);


  // ── 밝혀진 곳 ──────────────────────────────────────────────────────────
  const seen = new Uint8Array(GX * GY);
  let seenCount = 0;
  const lit = document.createElement('canvas');
  lit.width = base.width; lit.height = base.height;
  const lctx = lit.getContext('2d');
  const lastAt = new THREE.Vector3(1e9, 0, 0);

  function repaintVisited() {
    seenCount=0;
    lctx.clearRect(0, 0, lit.width, lit.height);
    for (let i=0;i<seen.length;i++) {
      if (!seen[i]) continue;
      seenCount++;
      const x=(i%GX)*cellWidth, y=Math.floor(i/GX)*cellHeight;
      lctx.drawImage(base, x, y, cellWidth, cellHeight, x, y, cellWidth, cellHeight);
    }
  }

  const reveal = (dir) => {
    const { lat, lon } = latLonOf(dir);
    const cx = (lon / (Math.PI * 2) + 0.5) * GX;
    const cy = (0.5 - lat / Math.PI) * GY;
    const radLat = (REVEAL_U / R) / Math.PI * GY;                 // 위도 방향 칸 수
    const cosLat = Math.max(0.15, Math.cos(lat));                 // 극에서는 경도가 촘촘하다
    const radLon = (REVEAL_U / R) / (Math.PI * 2) / cosLat * GX;
    for (let iy = Math.floor(cy - radLat); iy <= cy + radLat; iy++) {
      if (iy < 0 || iy >= GY) continue;
      for (let ix = Math.floor(cx - radLon); ix <= cx + radLon; ix++) {
        const dy = (iy + 0.5 - cy) / radLat;
        const dx = (ix + 0.5 - cx) / radLon;
        if (dx * dx + dy * dy > 1) continue;
        const wx = ((ix % GX) + GX) % GX;                          // 경도는 이어져 있다
        const k = iy * GX + wx;
        if (seen[k]) continue;
        seen[k] = 1; seenCount++;
        lctx.drawImage(base, wx * cellWidth, iy * cellHeight, cellWidth, cellHeight,
          wx * cellWidth, iy * cellHeight, cellWidth, cellHeight);
      }
    }
  };
  const isSeenDir = (dir) => {
    const { lat, lon } = latLonOf(dir);
    const ix = Math.floor((lon / (Math.PI * 2) + 0.5) * GX);
    const iy = THREE.MathUtils.clamp(Math.floor((0.5 - lat / Math.PI) * GY), 0, GY - 1);
    return !!seen[iy * GX + ((ix % GX) + GX) % GX];
  };

  // ── 그림판 ─────────────────────────────────────────────────────────────
  // ★ 예전엔 여기서 전체화면 오버레이를 통째로 지었다(제 CSS·제 키·제 닫기).
  //   그런데 지도는 **수첩의 한 면**이어야 한다 — 505px 창에 내용이 1389px이던
  //   수첩을 다섯 면으로 접으면서, 지도도 그 다섯 중 하나로 들어왔다.
  //   화면을 둘로 나눠 두면 M과 N이 서로 다른 책이 되고, 조작이 하나 늘고,
  //   같은 층(z 40)에 두 장이 겹치는 문제도 계속 생긴다.
  //   여기는 이제 **캔버스와 그리는 법만** 갖는다. 껍데기는 Notebook이 맡는다.
  const view = document.createElement('canvas');
  view.id = 'mp-canvas';
  view.setAttribute('role', 'img');
  view.width = CW; view.height = CH;
  const vctx = view.getContext('2d');
  let has = false;   // 별에 내려서기 전에는 이 별의 지도가 없다

  let nearby = true;
  const project = dir => {
    const {lat}=latLonOf(dir);
    return [(surveyLongitude(dir)/(Math.PI*2)+.5)*CW,(.5-lat/Math.PI)*CH];
  };

  const draw = () => {
    // Map units stay in the original projection. The output follows the available
    // page area so a touch reader can distinguish the terrain around their feet.
    // Page turning transforms the paper visually without changing its layout.
    const frame=view.parentElement;
    const width=frame?.clientWidth || CW, height=frame?.clientHeight || CH;
    const density=Math.min(globalThis.devicePixelRatio || 1, 1.5);
    const pixelsX=Math.round(width*density), pixelsY=Math.round(height*density);
    if (view.width!==pixelsX || view.height!==pixelsY) { view.width=pixelsX; view.height=pixelsY; }
    vctx.setTransform(density,0,0,density,0,0);
    vctx.fillStyle='#152b31';vctx.fillRect(0,0,width,height);
    const playerDirection=player.position.clone().normalize();
    const [mx,my]=project(playerDirection);
    const {lat}=latLonOf(playerDirection);
    // Survey coordinates use the quest designers' +X prime meridian. The
    // painted relief and older save masks keep their original chart cut.
    const lon=surveyLongitude(playerDirection);
    const degrees=angle=>Math.round(Math.abs(angle)*180/Math.PI);
    view.setAttribute('aria-label',
      (nearby?'내 주변 지도':'행성 전체 지도')+' · 북쪽이 위. 현재 '+(lat>=0?'북위 ':'남위 ')+degrees(lat)+'도, '+(lon>=0?'동경 ':'서경 ')+degrees(lon)+'도.');
    const scale=nearby ? Math.min(width/128,height/125) : Math.min(width/CW,height/CH);
    const centerX=nearby ? mx : CW/2;
    const radiusY=Math.min(CH/2,height*.5/scale);
    const centerY=nearby ? Math.max(radiusY,Math.min(CH-radiusY,my)) : CH/2;
    const left=centerX-width*.5/scale, top=centerY-height*.5/scale;
    const mark = (dir,paint) => {
      const [wx,wy]=project(dir);
      const dx=THREE.MathUtils.euclideanModulo(wx-centerX+CW/2,CW)-CW/2;
      const x=width/2+dx*scale, y=(wy-top)*scale;
      if (x>=-12 && x<=width+12 && y>=-12 && y<=height+12) paint(x,y);
    };
    // Repeat longitude at the date line and leave the polar margins empty.
    const first=nearby ? Math.floor(left/CW) : 0;
    const last=nearby ? Math.floor((left+width/scale)/CW) : 0;
    for(let tile=first;tile<=last;tile++) {
      vctx.save();vctx.translate((tile*CW-left)*scale,-top*scale);vctx.scale(scale,scale);
      // Rotate the chart cut by a quarter turn and put increasing longitude
      // to the right. Keep the pixels in the original save grid untouched.
      const quarter=lit.width/4;
      vctx.save();
      vctx.scale(-1,1);
      vctx.drawImage(lit,0,0,quarter,lit.height,-CW/4,0,CW/4,CH);
      vctx.drawImage(lit,quarter,0,lit.width-quarter,lit.height,-CW,0,3*CW/4,CH);
      vctx.restore();
      vctx.lineWidth=1/scale;vctx.strokeStyle='rgba(164,191,183,.22)';vctx.beginPath();
      for(let i=1;i<8;i++) { const x=CW*i/8;vctx.moveTo(x,0);vctx.lineTo(x,CH); }
      for(let i=1;i<4;i++) { const y=CH*i/4;vctx.moveTo(0,y);vctx.lineTo(CW,y); }
      vctx.stroke();
      vctx.strokeStyle='rgba(204,202,161,.48)';vctx.beginPath();
      for(let i=0;i<=48;i++) {
        const x=i*CW/48,tick=(i%6 ? 3 : 7)/scale;
        vctx.moveTo(x,0);vctx.lineTo(x,tick);vctx.moveTo(x,CH);vctx.lineTo(x,CH-tick);
      }
      vctx.stroke();vctx.restore();
    }

    // 사당 — **밝혀진 자리에 있는 것만** 보인다. 안 가 본 사당은 지도에 없다.
    shrines.shrines.forEach((s, i) => {
      if (!isSeenDir(s.dir)) return;
      const done = s.cleared;
      mark(s.dir, (x, y) => {
        vctx.save();
        vctx.translate(x, y); vctx.rotate(Math.PI / 4);
        const accent=done ? '#ffdd8a' : '#' + specs[i % specs.length].theme.glow.toString(16).padStart(6,'0');
        vctx.fillStyle=done ? accent : '#1d3031';
        vctx.fillRect(-6,-6,12,12);
        vctx.strokeStyle='#1a2b2b';vctx.lineWidth=4;vctx.strokeRect(-6,-6,12,12);
        vctx.strokeStyle=accent;vctx.lineWidth=2;vctx.strokeRect(-6,-6,12,12);
        if (done) { vctx.fillStyle='#52604a';vctx.fillRect(-2,-2,4,4); }
        vctx.restore();
      });
    });

    // 내림판 — 집으로 돌아가는 자리. 사당과 **다른 색**이어야 한다(집의 파랑).
    // ★ 수첩 범례에는 있는데 지도에는 안 그리고 있었다. 범례가 없는 것을 가리키면
    //   그건 안내가 아니라 거짓말이다.
    const landing = getLanding && getLanding();
    if (landing && isSeenDir(landing.dir)) {
      mark(landing.dir, (x, y) => {
        vctx.save();
        vctx.translate(x,y);vctx.beginPath();vctx.arc(0,0,6,0,Math.PI*2);
        vctx.fillStyle='#1c343f';vctx.fill();vctx.strokeStyle='#91d6f0';vctx.lineWidth=2.5;vctx.stroke();
        vctx.fillStyle='#d6f2ed';vctx.fillRect(-2,-2,4,4);
        vctx.restore();
      });
    }

    // 탐사 기록으로 확인한 두 장소만 이름을 적는다. 미방문 목적지는 노출하지 않는다.
    for (const landmark of getLandmarks?.() || []) {
      if (!isSeenDir(landmark.dir)) continue;
      mark(landmark.dir, (x, y) => {
        vctx.save(); vctx.fillStyle = landmark.done ? '#ffd27a' : '#e8e2bc';
        vctx.strokeStyle = '#162629'; vctx.lineWidth = 3;
        vctx.beginPath(); vctx.arc(x, y, 4, 0, Math.PI * 2); vctx.stroke(); vctx.fill();
        vctx.font = '13px sans-serif'; vctx.textAlign = 'center';
        vctx.strokeText(landmark.label, x, y - 10); vctx.fillText(landmark.label, x, y - 10); vctx.restore();
      });
    }
    // 나 — 흰 점과 바라보는 방향
    const up = playerDirection;
    mark(up, (x, y) => {
      const e = new THREE.Vector3(-Math.sin(lon),0,Math.cos(lon));
      const n = new THREE.Vector3().crossVectors(e,up).normalize();
      const a = Math.atan2(player.heading.dot(e), player.heading.dot(n));
      vctx.save();
      vctx.translate(x, y); vctx.rotate(a);
      vctx.fillStyle = '#fff';
      vctx.strokeStyle = 'rgba(0,0,0,.7)'; vctx.lineWidth = 2;
      vctx.beginPath();
      vctx.moveTo(0, -9); vctx.lineTo(6, 7); vctx.lineTo(0, 3); vctx.lineTo(-6, 7);
      vctx.closePath(); vctx.stroke(); vctx.fill();
      vctx.restore();
    });

  };

  reveal(player.position.clone().normalize());
  lastAt.copy(player.position).normalize();

  return {
    // 걸을 때마다가 아니라 STEP_U만큼 움직였을 때만 칠한다.
    // 매 프레임 칠하면 같은 칸을 초당 60번 훑는다.
    update() {
      const up = player.position.clone().normalize();
      if (up.angleTo(lastAt) * R < STEP_U) return;
      lastAt.copy(up);
      reveal(up);
    },
    canvas: view,
    get nearby() { return nearby; },
    setNearby(value) { nearby=!!value; draw(); },
    get artwork() { return printed ? 'survey-relief' : 'analytic'; },
    installPlate(next) {
      if (printed || !matchesTerrain(next,planet)) return false;
      base.width=next.image.width;
      base.height=next.image.height;
      bctx.drawImage(next.image,0,0);
      cellWidth=base.width/GX;
      cellHeight=base.height/GY;
      lit.width=base.width;
      lit.height=base.height;
      printed=true;
      repaintVisited();
      if (view.isConnected) draw();
      return true;
    },
    draw,
    exportState() { return { version: 1, has, seen: Array.from(seen) }; },
    importState(saved) {
      if (!saved || saved.version !== 1 || !Array.isArray(saved.seen) || saved.seen.length !== seen.length
        || !saved.seen.every((v) => v === 0 || v === 1)) return false;
      seen.set(saved.seen);
      repaintVisited();
      has = saved.has === true;
      lastAt.set(1e9, 0, 0);
      draw();
      return true;
    },
    exploredPct: () => Math.round((seenCount / (GX * GY)) * 100),
    get has() { return has; },
    setHas(v) { has = v; },
    // 검증용
    stats: () => ({ seen: seenCount, total: GX * GY,
      percent: +(seenCount / (GX * GY) * 100).toFixed(1) }),
    isSeenDir,
    reveal,
  };
}
