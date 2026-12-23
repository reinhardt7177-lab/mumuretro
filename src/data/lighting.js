// 고정 조명 — 아트 바이블 §2.
//
// 시간대를 하루 주기로 돌리지 않고 **오후 3시 하나로 고정**한다.
//  · 정오(고도 90°)는 그림자가 발밑으로 사라져 지형이 납작해진다. 삼각형 규칙(§1)이 무의미해진다.
//  · 노을은 팻말·표지가 배경과 휘도가 수렴해 안 보인다(구버전 실측 대비 1.02:1).
//  · 고도 42°가 형태를 읽히게 하는 각도다. 능선 하나가 자기 그림자를 충분히 길게 드리운다.
//
// 이 파일 밖에서 색을 직접 적지 않는다. 여기 없는 색은 이 게임에 없는 색이다.

// ── 핵심 3색 ────────────────────────────────────────────────────────────────
// 규칙: 빛은 따뜻하게, 그림자는 차갑게, 둘의 색상 거리는 최소 90°.
// 그림자는 "빛이 없는 곳"이 아니라 "하늘이 비추는 곳"이다. 절대 검정으로 두지 않는다.
export const LIGHT = {
  sun:    0xffe9bd,   // 직사광 — 따뜻한 크림
  shadow: 0xb8c9d6,   // 그림자 — 차가운 청슬레이트
  air:    0x73c6ec,   // 대기 · 원경 · 안개 — 옅은 하늘
};

// 태양 방향(고정). 고도 42°, 방위는 카메라 기본 진행 방향에서 살짝 왼쪽 뒤 —
// 정면광은 형태를 지우고 완전 역광은 지면을 죽인다. 측광이 실루엣과 면을 동시에 살린다.
export const SUN_ELEV_DEG = 46;
export const SUN_AZIM_DEG = -35;

// ── 하늘 ────────────────────────────────────────────────────────────────────
// 지평선 색은 반드시 LIGHT.air와 같아야 한다. 다르면 원경이 하늘에 붙지 않고
// 지형이 하늘 앞에 오려붙인 것처럼 뜬다(§3 규칙).
export const SKY = {
  top:     0x1672d2,
  horizon: LIGHT.air,
  mtnFar:  0x6fb4d8,
  mtnNear: 0x5595b8,
};

// ── 대기 원근 (§3) ──────────────────────────────────────────────────────────
// 수렴 비율은 지수 안개로 만든다. THREE.FogExp2는 1 − exp(−(d·k)²)라
// 근경은 거의 손대지 않고 원경만 빠르게 하늘색으로 간다 — 우리가 원하는 곡선이다.
//
// ★ 처음엔 "지평선(28u)에서 0.60 수렴"으로 잡았다(k=0.0342). 탁상공론이었다.
//   3인칭 카메라로 실제 보이는 구간은 10~40u인데, 그 값이면 그 구간이 통째로
//   0.25~0.85로 씻겨 나가 플레이 영역 전체가 우윳빛이 된다(실사용 확인).
//   대기 원근은 **원경을 물러나게** 하는 것이지 근경을 지우는 게 아니다.
//   28u에서 0.40으로 다시 잡는다:
//   1 − exp(−(28k)²) = 0.40  →  28k = 0.715  →  k = 0.0255
// 탐험 구간의 중경을 남긴다. 28u에서 약 30%, 50u에서 약 69%가 대기색으로 간다.
export const FOG_DENSITY = 0.0175;
export const HORIZON_U = 28;      // 카메라 고도 6.3u, R 68u 기준 지평선 거리

// ── 광원 강도 ───────────────────────────────────────────────────────────────
// ACES 톤매핑이 전체를 눌러서, 노출 1.0을 쓰려면 광원을 그만큼 올려야 한다.
export const INTENSITY = {
  sun:   2.45,
  hemi:  1.45,   // 수관 아래도 재질색이 남도록 하늘빛을 조금 더 받는다
  fill:  0.35,
  rim:   0.16,   // 밝은 윤곽이 면 전체를 덮지 않게 절제한다
};

// 자연물은 서로 다른 재질로 읽히되 한 풍경 안에서 색이 이어진다.
export const FOLIAGE = {
  trunk:     0x6b5138,
  canopy:    [0x547f50, 0x659454, 0x4e794a, 0x769e59],
  canopyDry: [0x8e995d, 0xa0a66d],
  rock:      [0x858b94, 0x747c88, 0x989eaa],
  bush:      [0x587e4c, 0x698d55, 0x507647],
};
export const MEADOW = [0x6c9557, 0x789e60, 0x83a669, 0x91ae73];
export const PATH = { soil: 0xbc975c };
// 구운 들판 지도의 풀·바위·길을 해안과 같은 맑은 빛깔로 다시 입힌다. 풀은 곱하고, 바위와 길은 갈아입힌다.
export const FIELD_TONE = { grass: [.98, 1.0, .5], stone: 0xa9a899, sand: 0xe0bd86 };

// ── 사당 (§5 형태 언어) ─────────────────────────────────────────────────────
// 세계의 나머지는 전부 둥근 유기물이다(원뿔 나무 · 덩어리 바위 · 매끈한 지형).
// 사당은 각지고 인공적이어야 실루엣이 유일해진다.
//
// glow가 핵심이다. **자연에 없는 색**이라야 아이가 한 번에 "저건 사람이 만든 것,
// 저기 뭔가 있다"로 읽는다. 초록 세계에 청록 발광은 절대 헷갈리지 않는다.
export const SHRINE = {
  stone:     0x8c8578,   // 따뜻한 석재 — 주변 바위(0x8a8b90 차가운 회색)와 갈린다
  stoneDark: 0x6b6559,
  stoneLite: 0xa9a294,
  glow:      0x6fe3d2,   // 청록 발광 — 아직 안 깬 사당
  glowDim:   0x3fa89b,
  // 깬 사당의 색. 언덕에서 청록과 한눈에 갈려야 하므로 색상환 반대편으로 잡았다 —
  // 밝기만 다르면 멀리서, 특히 안개 너머에서는 같은 색으로 보인다.
  gold:      0xffd27a,
  goldDim:   0xc9913f,
};

// ── 사당 테마 여섯 벌 ──────────────────────────────────────────────────────
// 사당마다 과학 4학년 한 단원을 맡고, 그 단원의 물질에서 색과 빛을 그대로 가져온다.
// 억지로 여섯을 만든 게 아니라 단원이 원래 여섯이고 서로 다른 것을 다루기 때문에
// 분위기가 저절로 갈린다.
//
// ★ 색을 여기 몰아 두는 이유는 아트 바이블 §6 그대로다 — 코드에 색을 적기 시작하면
//   "이 방을 좀 더 어둡게"가 파일 여섯 군데를 고치는 일이 된다.
//
// amb  [하늘색, 땅색, 세기]   실내 환경광
// lamp 방 포인트라이트 배율. 그림자 사당은 0.3 — 조명을 끄는 것이 분위기를
//      뒤집는 가장 싼 방법이고, 그래야 관문 자체가 유일한 광원이 된다.
// 지하 연구실 — 주인공의 집. **여기만 사당이 아니다.**
//
// 사당 여섯은 전부 돌이다(§SHRINE_THEMES). 연구실은 나무와 놋쇠여야 한다 —
// 아이가 포탈을 타고 내려서는 순간 "다른 데로 왔다"가 색만으로 읽혀야 하고,
// 돌아왔을 때 "집에 왔다"도 색만으로 읽혀야 한다.
export const LAB = {
  wood: 0x6b4f36, woodDark: 0x4a3625, woodLite: 0x8a6a4a,
  plaster: 0xb9ae99, iron: 0x3d4247, brass: 0xc79a4e,
  brassDim: 0x8a6a30,
  paper: 0xe7dfc8,
  // 전송실만 석조다. 나무로 지은 생활·작업 구역과 색이 갈려야 아치를 지나는 순간
  // "다른 데로 왔다"가 읽힌다 — 같은 집인데 여기만 남이 지은 것 같아야 한다.
  stone: 0x76726a, stoneDark: 0x4e4b45, stoneLite: 0x928d82,
  chalk: 0xd8d2c0,
  glow: 0x7fd8ff,                  // 포탈. 이 별의 청록과 다른 **차가운 파랑**이다
  glowDim: 0x2b4d63,
  bg: 0x141110, amb: [0x93815f, 0x2f2620, 0.95], lamp: 1.0,
};

// ── 열린 사당 ──────────────────────────────────────────────────────────────
// ★ 사당이 전부 **동굴**이었다. 천장 5.5u, 옆벽, 통로 — 여섯이 색만 다른 같은 굴이었다.
//   젤다(티어스 오브 더 킹덤)의 신전을 옆에 놓고 보면 차이가 한눈에 온다: 그쪽은
//   **하늘에 뜬 섬**이고, 신전이 입구에서부터 보이고, 기믹이 열린 들판에 펼쳐진다.
//   그래서 여섯을 전부 하늘로 올린다. 관문 좌표는 그대로 두고(−Z 한 줄기),
//   천장과 옆벽만 걷어 내고 그 자리에 하늘·해·구름·낭떠러지를 둔다.
//
// open 블록 — 열린 사당의 하늘. 사당마다 시간대가 다르다. 같은 파란 하늘 여섯 개면
//   또 "색만 다른 같은 굴"이 된다.
//   top/horizon  하늘 꼭대기·지평선(=안개색. Sky.js 규칙 1과 같다)
//   ground       섬의 바닥돌 · rim 섬 가장자리·절벽
//   sun          해 색 · sunI 세기 · sunEl 고도(°) · sunAz 방위(°)
//   cloud        구름 색 · stars 별 개수(0이면 낮)
// ink — 수첩 종이 위에 적히는 그 사당의 잉크색. glow와 **같은 색상, 어두운 명도**다.
//   ★ 예전엔 Notebook.js에 TINT가 따로 하드코딩돼 있었다. 그림자 사당은 빛기둥이
//     뼈 흰색인데 수첩 글씨는 카키였다 — 다섯 색의 문의 단서가 거기서 끊겼다.
//     "색은 여기에만 산다"를 우리가 어겼던 것이다.
export const MIRROR_PALETTE = Object.freeze({
  stone: 0xc7bc9c, stoneLight: 0xe7dab8, stoneShade: 0x948c82,
  floor: 0x555b69, floorLight: 0x62697a, grout: 0x333b4c,
  brass: 0xa68449, brassLight: 0xe3bd73, metalDark: 0x554c40,
  mirror: 0x9bc6de, mirrorEdge: 0xe0eaff, ray: 0xffc879,
  rayCore: 0xffedbb, receiverIdle: 0x626b7c, moon: 0xd6e2ff,
});

export const SILHOUETTE_PALETTE = Object.freeze({
  stone: 0xc7c8bc, stoneLight: 0xe4dfc9, brass: 0x927349, brassLight: 0xcda765,
  floor: 0x8f9ba0, floorInset: 0x829398, hardware: 0x26343f,
  screen: 0xdfd7b8, shadow: 0x202a42, target: 0xddaa55, complete: 0xffd27a,
  lamp: 0xffdda0, unlit: 0x54575b,
});

export const SANCTUM_PALETTE = Object.freeze({
  stone: 0xc7c8bc, pale: 0xe6e0ce, recess: 0x5c7280, brass: 0x937647, gold: 0xd3b574,
  floor: 0x9ba9ad, floorRim: 0x728990, shadow: 0x202b45, target: 0xd7a951,
  lamp: 0xffdda2, complete: 0xffd27a, metal: 0xb9d1ce, dark: 0x293c4b,
});

export const SHADE_PALETTE = Object.freeze({
  stone: 0xc7bc9c, stoneLight: 0xe7dab8, stoneShade: 0x888579,
  floor: 0xb9ae91, floorAlt: 0xb4a98c, shade: 0x25334a,
  brass: 0xa68449, brassLight: 0xe3bd73, lamp: 0xffe1a0,
  warning: 0xff786c, inset: 0x415068,
});

export const SHRINE_THEMES = {
  // 01 물체의 무게 — 바람의 신전. 가장 높은 하늘, 흰 구름, 청록.
  balance: {
    stone: 0x8c8578, stoneDark: 0x6b6559, stoneLite: 0xa9a294,
    glow: 0x6fe3d2, glowDim: 0x3fa89b, ink: 0x1d6a5e,
    bg: 0x0b1216, amb: [0x5d7a86, 0x2a2620, 0.50], lamp: 1.0,
    open: { top: 0x4f9fe0, horizon: 0xd9ecf6, ground: 0xb9ad98, rim: 0x7a6f5e,
      sun: 0xfff2dc, sunI: 2.2, sunEl: 48, sunAz: -35, cloud: 0xffffff, stars: 0 },
  },
  // 02 그림자와 거울 — 거의 완전한 어둠. 뼈처럼 흰 빛 하나.
  shadow: {
    stone: 0x3f3d38, stoneDark: 0x232220, stoneLite: 0x55524a,
    glow: 0xe9e3cd, glowDim: 0x8b8571, ink: 0x7a7258,
    bg: 0x03050a, amb: [0x1c2430, 0x060608, 0.12], lamp: 0.30,
    // 밤의 들판. 어둠이 길인 사당이라 해 대신 낮은 달 — 그림자가 길게 눕는다.
    open: { top: 0x070b1a, horizon: 0x1f2a48, ground: 0x2c2c33, rim: 0x16161c,
      sun: 0xc9d4ff, sunI: 0.35, sunEl: 14, sunAz: 120, cloud: 0x2a3150, stars: 320 },
  },
  // 03 혼합물의 분리 — 모래와 황토. 먼지 낀 작업장.
  sift: {
    stone: 0xa08a63, stoneDark: 0x6f5d3f, stoneLite: 0xc2ab7e,
    glow: 0xe0a955, glowDim: 0x9c6f2c, ink: 0x95610f,
    bg: 0x120e08, amb: [0x8a7550, 0x2a2016, 0.55], lamp: 1.0,
    // 사막 메사, 늦은 오후. 번개의 신전 자리다.
    open: { top: 0xd98f4a, horizon: 0xf3d7a6, ground: 0xd6bf8a, rim: 0x8f6f3f,
      sun: 0xffd9a0, sunI: 2.0, sunEl: 22, sunAz: -70, cloud: 0xffe6c2, stars: 0 },
  },
  // 04 물의 상태 변화 — 푸른 얼음, 반투명.
  water: {
    stone: 0xc5c6b1, stoneDark: 0x365e66, stoneLite: 0xefe1b9,
    glow: 0x7fe8db, glowDim: 0x259baf, ink: 0x186a97,
    court: { water: 0x299eb9, foam: 0xd4fff0, bronze: 0xb4a36f, moss: 0x77935b },
    bg: 0x061018, amb: [0x4a7d99, 0x14202a, 0.60], lamp: 1.0,
    // 물의 신전의 자체 설계 — 맑은 낮, 흰 돌섬, 물이 흐른다.
    open: { top: 0x4b9dce, horizon: 0xa5d3df, ground: 0xd7d3ba, rim: 0x748c88,
      sun: 0xffedc4, sunI: 2.4, sunEl: 52, sunAz: -35, cloud: 0xffffff, stars: 0 },
  },
  // 05 화산과 지진 — 붉음. 여섯 중 가장 밝고 가장 시끄럽다.
  fire: {
    stone: 0x6b4a42, stoneDark: 0x402924, stoneLite: 0x8f665a,
    glow: 0xe8664a, glowDim: 0x9c2f1c, ink: 0xac3620,
    bg: 0x140705, amb: [0x8a3a24, 0x1a0c08, 0.50], lamp: 1.10,
    // 화산 칼데라. 잿빛 하늘, 지평선만 붉게 달아오른다.
    open: { top: 0x3a2a2c, horizon: 0xc9613f, ground: 0x3d312e, rim: 0x1e1614,
      sun: 0xffb08a, sunI: 1.3, sunEl: 30, sunAz: 160, cloud: 0x5a4442, stars: 0 },
  },
  // 06 지층과 화석 — 청회색 황혼과 따뜻한 측광. 자체 미술 설계값.
  strata: {
    stone: 0x717573, stoneDark: 0x3e484c, stoneLite: 0xa0a79f,
    glow: 0xab94df, glowDim: 0x6b52a0, ink: 0x63499c,
    bg: 0x0a0710, amb: [0x453a5e, 0x0e0a14, 0.45], lamp: 0.90,
    // 협곡 황혼. 노출된 지층 절벽이 곧 이 사당의 교재다.
    open: { top: 0x263d59, horizon: 0x8caaa9, ground: 0x717773, rim: 0x424f59,
      sun: 0xfff0d4, sunI: 2.2, sunEl: 38, sunAz: -35, cloud: 0xb9cbc9, stars: 90,
      ambientSky:0xc2d6e3, ambientIntensity:1.1,
      shadowBias:-.001, shadowNormalBias:.05,
      softMidShadows:true,
      fill:{color:0xc5d8e6,intensity:.65,position:[30,36,-70],target:[0,0,-20]} },
  },
};

// ── 지형 색 (§"정점 색") ────────────────────────────────────────────────────
// 텍스처를 쓰지 않는다. 정점마다 색을 달리해서 면이 적어도 색 정보가 풍부하게 만든다.
// 고도와 경사 두 축으로 고른다 — 낮고 완만하면 풀, 높고 가파르면 바위.
export const GROUND = {
  grassLow:  0x7d9b5a,   // 저지대 초지
  grassHigh: 0x8fa863,   // 중턱
  rock:      0x8a8b90,   // 급경사 노출암
  rockDark:  0x6e7078,   // 그늘진 바위
  peak:      0xc8c9c0,   // 정상부 — 멀리서 봉우리를 표시하는 밝은 점
  sand:      0xd8caa0,   // 저지대 마른 흙
};
export const SIEVE_PALETTE = {
  floor: 0xcec4ac, floorAlt: 0xbab9af, stone: 0xb5a27b, pale: 0xe1d6ba,
  wood: 0x695039, edge: 0x493e32, brass: 0xb39151, mesh: 0x746d5b,
  coarse: 0xc9a06a, medium: 0xa8823f, fine: 0x8a6b34, gold: 0xffd27a,
};
export const SORT_PALETTE = {
  sample: 0x9a938a, water: 0x78b8cc, glass: 0xdaf1ee,
  ink: 0x493e32, paper: 0xe1d6ba, yes: 0x6fe3d2, no: 0x8a8b90,
  wrong: 0xe0736b, gold: 0xffd27a, idle: 0x3a3020,
};
export const EVAPORATION_PALETTE = {
  iron: 0x555b60, sand: 0xc5a36d, salt: 0xf0ece0, paper: 0xf2e7cc,
  water: 0x78b8cc, clay: 0xb88157, glass: 0xdaf1ee, magnet: 0xe0736b,
  pole: 0xdfe3e6, fire: 0xf3a24a, charcoal: 0x493e32,
};
// 우주 범선 거점 — 별바다와 따뜻한 갑판.
export const STARSAIL_PALETTE = {
  sky: 0x253550, ambient: 0xbcd1ee, ground: 0x655044, sun: 0xffdda5,
  stars: 0xb7d5f1, planet: 0x4b896b, continents: 0x9baa62,
  rope: 0xa48a59, brass: 0xb88d45, parcel: 0x9a7951,
};

// Authored fire court atmosphere; own values, not original-game measurements.
export const FIRE_COURT_LIGHT={top:'#354b62',horizon:'#8b9ba4',fogNear:65,fogFar:220,sky:'#bfd4e1',ground:'#65584a',ambient:2.0,sun:'#ffe2b7',sunIntensity:2.7,bias:-.001,normalBias:.05};

// Original Mumu distant cliff palette; not an original-game parameter.
export const HORIZON=Object.freeze({layers:Object.freeze([SKY.mtnFar,SKY.mtnNear,0x558ba3]),shade:.24});

// Preview values authored for Mumu; not measured from another game.
export const OUTDOOR = Object.freeze({fogNear:24,fogFar:128,skyTransition:.27,cloudCover:[.30,.86],ground:0xb2a98a,environmentGain:.18,environmentKey:.20,environmentWidth:256,environmentHeight:128,planetBloom:.035,planetSaturation:1.12,planetContrast:1.015,planetVignette:.14});
