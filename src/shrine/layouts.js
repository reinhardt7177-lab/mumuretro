import { BALANCE_TEMPLE } from '../data/balanceTemple.js';
// 사당 여섯 곳의 배치 — **코드가 아니라 표다.**
//
// ★ 예전엔 Dungeon.js 안에 LAYOUT 상수 하나가 박혀 있었다. 그래서 사당이 여섯인데
//   내부는 하나였다. 어느 사당에 들어가도 빛 타일 → 레이저 → 압력판 → 저울,
//   늘 같은 순서 같은 색이었다.
//   사당마다 컨셉을 다르게 하려면 배치가 데이터여야 한다. 사당을 하나 더 붙이는 데
//   코드를 고쳐야 한다면 그건 아직 데이터가 아닌 것이다.
//
// 규칙
//   · z가 작아질수록 안쪽이다. from > to.
//   · 치수는 전부 플레이어 키 1.5u에서 유도한다(설계도 §1).
//   · 모든 사당의 입구 통로는 z=18.0에서 시작한다 — ENTRY_Z/EXIT_Z를 공유하기 위해서다.
//     ★ 예전엔 11.4였다. 그러면 ENTRY_Z(9.2)에서 카메라가 뒤로 2.2u밖에 못 간다 —
//       원하는 건 6.5u다. 사당에 **들어서는 첫 프레임**에 카메라가 뒤통수에 붙어
//       있었고, 그게 여섯 사당 전부의 첫인상이었다. 입구는 카메라보다 길어야 한다.
//   · gate가 붙은 방은 그 관문을 풀어야 **다음 통로**가 열린다(door로 잇는다).
//   · 초등 과학의 여섯 주제를 다룬다. 특정 교육과정의 전체 단원 충족을 뜻하지 않는다.
import { SHRINE_THEMES as T } from '../data/lighting.js';
import { MIRROR_GALLERY } from '../data/mirrorGallery.js';
import { SHADE_COURT } from '../data/shadeCourt.js';
import { SILHOUETTE_COURT } from '../data/silhouetteCourt.js';
import { SHADOW_SANCTUM } from '../data/shadowSanctum.js';

// ★ 시작 지점이 10.2였고 나가기 판정이 z > 10.1이었다. 들어서는 순간 이미
//   출구 위라 사당 이름이 "E — 사당 밖으로"에 가려졌고, 반가워서 E를 누르면
//   곧바로 도로 나가졌다. 한 걸음 안쪽에서 시작한다.
export const ENTRY_Z = 10.0;     // 시작 지점. 뒤로 8u가 남아 카메라가 제자리에 선다
export const EXIT_Z = 17.2;      // 이보다 뒤로 가면 밖으로 나간다(입구 통로 끝)

// 방 셋 + 신전 하나를 잇는 공통 뼈대. 길이와 폭만 사당마다 다르게 준다.
// 이걸 손으로 여덟 줄씩 여섯 번 적으면 오타가 나고, 무엇보다 "어디가 다른지"가 안 보인다.
// ★ 복도 치수는 **카메라가 정한다.**
//   3인칭 카메라는 시선표적(발밑+1.25u)에서 6.5u 뒤로, 28.6° 위로 물러나려 한다 —
//   희망 높이 4.37u. 옛 복도는 3.0w · 3.2h였고, 그러면 카메라가 설 수 있는 최고
//   높이가 2.85u라 **한 번도** 원하는 자리에 못 섰다. 재 보니 55칸 중 19칸이
//   그랬고 사당 입구 여섯 곳은 전부 희망의 38%였다. "높이가 낮아 답답하다"의 정체.
//   RoomActor가 낮은 천장에서 각도를 낮추도록 고쳤지만(그게 근본), 매번 각도가
//   깎이는 복도라면 그건 복도 치수가 틀린 것이다. 둘 다 고친다.
//   입구는 더 크다 — 사당에 **들어서는 첫 장면**이라 여기서 눌리면 그게 첫인상이다.
function spine({ rooms, corridor = 4, entryTo, w: cw = 4.2, ch = 4.2 }) {
  const out = [{ id: 'entry', kind: 'corridor', w: Math.max(cw, 5.0), from: 18.0, to: entryTo,
    h: Math.max(ch, 4.8), open: true }];
  let z = entryTo;
  rooms.forEach((r, i) => {
    out.push({ id: r.id, kind: 'room', name: r.name, w: r.w, from: z, to: z - r.len, h: r.h,
      gate: r.gate, goal: r.goal, hints: r.hints, act: r.act, architecture: r.architecture });
    z -= r.len;
    const last = i === rooms.length - 1;
    const cl = last ? corridor : (r.corridor || corridor);
    if (!last) {
      out.push({ id: `c${i + 1}`, kind: 'corridor', w: cw, from: z, to: z - cl, h: ch, door: r.id });
      z -= cl;
    }
  });
  return out;
}

export const SHRINES = [
  // ── 01 · 과학 4-1 「물체의 무게」 ─────────────────────────────────────────
  // 따뜻한 돌, 청록, 고요. 여섯 중 유일하게 아무 일도 일어나지 않는 사당이라
  // 나머지 다섯이 얼마나 시끄러운지를 이 사당이 기준으로 잡아 준다.
  {
    id: 'balance', name: '균형의 사당', unit: '물체의 무게', theme: T.balance,
    rooms: BALANCE_TEMPLE.rooms,
    final: 'leverSix',
  },

  // ── 02 · 과학 4-2 「그림자와 거울」 ──────────────────────────────────────
  // 벽이 안 보인다. 광원이 방마다 하나뿐이고 빛이 닿는 바닥만 보인다.
  // 1번과 정반대라 문 하나 지나는 순간 "다른 사당"이 전달된다.
  // 규칙도 뒤집힌다 — 여기서는 **어둠이 안전하다.**
  // 복도가 긴 것도 의도다. 어둠 속을 걷는 시간이 이 사당의 재료다.
  {
    id: 'shadow', name: '그림자의 사당', unit: '그림자와 거울', theme: T.shadow,
    rooms: spine({
      entryTo: 5.0, corridor: 6, ch: 4.4,
      rooms: [
        { id: 'r1', name: '그림자 밟기', w: SHADE_COURT.width, len: SHADE_COURT.length, h: 6.0, architecture: 'shade', gate: 'shade', act: 'stand',
            goal: '빛에 닿으면 들킨다. 기둥 그림자만 밟고 건너라.',
            hints: ['그림자는 등불 반대편에 생긴다.', '등불이 돌면 그림자도 돈다. 기둥을 따라 함께 돌아라.'] },
        { id: 'r2', name: '거울 세 장', w: MIRROR_GALLERY.width, len: MIRROR_GALLERY.length, h: 6.0, architecture: 'mirror', gate: 'mirror', act: 'turn',
            goal: '빛이 닿은 거울부터 돌려 둥근 표적을 밝혀라.',
            hints: ['빛이 어디서 끊겼는지 봐라. 거기가 고칠 거울이다.', '왼쪽 등불에서 나온 빛을 다음 거울의 가운데로 보내라.'] },
        { id: 'r3', name: '등불의 작업장', w: SILHOUETTE_COURT.width, len: SILHOUETTE_COURT.length, h: 6.0, architecture: 'silhouette', gate: 'silhouette', act: 'push',
            goal: '가림판을 밀어 판의 그림자를 화면의 테두리에 맞춰라. 세 크기를 모두 맞춰라.',
            hints: ['등불에 가까울수록 그림자가 커진다.', '판의 그림자가 테두리보다 크면 가림판을 화면 쪽으로 밀어라.'] },
        { id: 'shrine', name: '신전', w: SHADOW_SANCTUM.width, len: SHADOW_SANCTUM.length, h: 8, architecture: 'shadowSanctum', act: 'turn',
            goal: '두 손잡이로 지킴이의 그림자를 선에 맞춰라.',
            hints: ['손잡이 하나는 방향, 하나는 길이를 바꾼다.',
              '한 번에 하나씩만 바꿔라. 둘을 같이 돌리면 무엇 때문에 달라졌는지 모른다.',
              '방향을 다 맞춘 뒤에 길이를 손대라 — 과학자도 그렇게 한다.'] },
      ],
    }),
    final: 'mirrorGod',
  },

  // ── 03 · 과학 4-1 「혼합물의 분리」 ──────────────────────────────────────
  // 넓고 낮다. 여섯 중 유일하게 작업장처럼 생겼다.
  // 신전에 가까워질수록 바닥이 깨끗해진다 — 섞인 데서 갈라진 데로 가는 것이 진행이다.
  {
    id: 'sift', name: '체의 사당', unit: '혼합물의 분리', theme: T.sift,
    rooms: spine({
      entryTo: 6.0,
      rooms: [
        { id: 'r1', name: '체 고르기', w: 12, len: 12, h: 6.0, gate: 'sieve', act: 'carry', architecture: 'sieveCourt',
            // ★ 3택1이라 찍어도 평균 두 번이면 넘었다. 체질의 산물은 둘(남는 것·빠지는 것)이고
            //   셋째 주문은 아래 접시를 다시 올려야만 풀린다 — 두 단계.
            goal: '주문한 알갱이만 위에 남겨라. 빠진 것은 아래 접시에 모인다 — 그것도 다시 거를 수 있다.',
            hints: ['구멍이 클수록 많이 빠진다. 체는 큰 것부터 남긴다.',
              '중간만 남기려면 체 하나로는 안 된다. 굵은 걸 먼저 걸러 내고, 아래 접시를 올려라.',
              '아래 접시 앞에서 E — 빠진 것만 다시 위로 올라간다.'] },
        { id: 'r2', name: '성질로 나누기', w: 12, len: 12, h: 6.0, gate: 'magnet', act: 'carry', architecture: 'sortCourt',
            goal: '기준이 세 번 바뀐다. 대 보고 담가 보고 나눠 담아라.',
            hints: ['겉모습은 다 같다. 대 보고 담가 봐야 안다.', '기준이 바뀌면 같은 물건도 다른 통으로 간다.'] },
        { id: 'r3', name: '거름과 증발', w: 12, len: 12, h: 6.0, gate: 'evaporate', act: 'carry', architecture: 'evaporationCourt',
            goal: '소금만 남겨라. 자석·거름망·화로를 어떤 순서로?',
            hints: ['쇠는 자석으로, 알갱이는 체로, 녹은 것은 끓여서.', '물이 없어지면 아무것도 못 거른다. 물이 있을 때 먼저.'] },
        { id: 'shrine', name: '신전', w: 16, len: 16, h: 6.5, act: 'carry', architecture: 'siftSanctum',
            goal: '섞인 것마다 알맞은 도구를 짝지어라.',
            hints: ['무엇으로 갈라지는지 하나씩 생각해라.', '크기가 다른가? 쇠인가? 물에 녹아 있나?'] },
      ],
    }),
    final: 'siftGod',
  },

  // ── 04 · 과학 4-2 「물의 상태 변화」 ─────────────────────────────────────
  // 같은 물을 얼려 옮기고, 녹여 흐르게 하고, 기화·응결해 다시 쓴다.
  {
    id: 'water', name: '세 모습의 사당', unit: '물의 상태 변화', theme: T.water,
    rooms: spine({
      entryTo: 6.0,
      rooms: [
        { id: 'r1', name: '물로 만든 발판', w: 18, len: 18, h: 8, gate: 'waterCarry', act: 'waterBracelet',
            goal: '높은 출구 발판에 올라가자.',
            hints: ['출구가 높다. 발밑에 놓을 수 있는 것은 없을까?', '얼린 물은 옮기고 밟을 수 있다.', '얼음을 높은 단 가까이에 놓고 두 번 올라가 보자.'] },
        { id: 'r2', name: '틈을 지나는 물', w: 18, len: 18, h: 8, gate: 'waterFlow', act: 'waterBracelet',
            goal: '승강 발판을 올려 건너편 출구로 가자.',
            hints: ['물길은 위쪽에서 건너편 받이로 이어진다.', '얼음으로 나르면 높은 곳에도 물을 가져갈 수 있다.', '위쪽 물길에서 얼음을 녹이고, 가운데 발판에 올라타 보자.'] },
        { id: 'r3', name: '다시 쓰는 물', w: 20, len: 24, h: 10, gate: 'waterCycle', act: 'waterBracelet',
            goal: '높은 제단의 물그릇을 채우자.',
            hints: ['이 방의 물은 하나다. 다리와 제단에 두 번 쓸 수 없을까?', '건너편에 도착하면 돌다리가 열린다. 얼음 다리는 다시 녹일 수 있다.', '회수된 물을 데워 위로 보내고, 위쪽에서 식혀 물방울로 모아 보자.'] },
        { id: 'shrine', name: '물의 신의 성소', w: 16, len: 14, h: 10, act: 'waterAudience',
            goal: '물의 신을 만나 지혜를 수첩에 담자.',
            hints: ['신 앞의 물그릇으로 다가가자.', 'E로 물의 신에게 말을 걸어 보자.'] },
      ],
    }),
    final: 'waterGod',
  },

  // ── 05 · 과학 4-2 「화산과 지진」 ────────────────────────────────────────
  // 방 폭이 들쭉날쭉하다. 반듯한 방이 하나도 없어야 "무너지는 중"으로 읽힌다.
  {
    id: 'fire', name: '흔들리는 사당', unit: '화산과 지진', theme: T.fire,
    rooms: spine({
      entryTo: 6.0,
      rooms: [
        { id: 'r1', name: '흔들림 장치', w: 11, len: 15, h: 6.5, gate: 'quake', act: 'avoid',
            goal: '사당 장치가 경고하면 기둥의 보호 고리 안으로 들어가라.',
            hints: ['작은 떨림과 경고등은 사당 장치의 신호다. 가장 가까운 보호 고리 안으로.',
              '보호 고리는 이 장치의 규칙이다. 실제 지진은 작은 흔들림 없이도 온다.'] },
        { id: 'r2', name: '용암 육각형', w: 9, len: 12, h: 6.5, gate: 'hexlava', act: 'stand',
            goal: '밟은 칸은 가라앉는다. 갈 길을 미리 정해라.',
            hints: ['밟고 지나온 칸은 가라앉는다.', '건너기 전에 끝까지 갈 길을 눈으로 그려라.'] },
        { id: 'r3', name: '간헐천', w: 13, len: 14, h: 6.5, gate: 'geyser', act: 'time',
            goal: '고리가 차오르면 뿜는다. 주기가 셋 다 다르다.',
            hints: ['발밑 고리가 차오르면 곧 뿜는다.', '주기가 셋 다 다르다. 방금 뿜은 곳이 제일 안전하다.'] },
        { id: 'shrine', name: '신전', w: 18, len: 18, h: 9, act: 'turn',
            goal: '수로를 돌려 신에서 배수구까지 용암 길을 이어라.',
            hints: ['용암이 어디서 멈췄는지 봐라.', '멈춘 바로 그 수로부터 고쳐라.',
              '장치가 크게 흔들릴 때는 수로가 잠긴다. 경고등을 보고 멈췄을 때 돌려라.'] },
      ],
    }),
    final: 'fireGod',
  },

  // ── 06 · 과학 4-1 「지층과 화석」 — 마지막 사당 ──────────────────────────
  // 가장 길고, 신전이 20u다(다른 신전의 두 배 이상).
  // 문을 지나는 순간 천장이 안 보이는 것이 이 방의 첫인상이어야 한다.
  {
    id: 'strata', name: '시간의 사당', unit: '지층과 화석', theme: T.strata,
    locked: 5,          // 앞선 다섯 사당의 구슬이 있어야 열린다
    rooms: spine({
      entryTo: 6.0, corridor: 6,
      rooms: [
        { id: 'r1', name: '층의 순서', w: 10, len: 16, h: 6.0, gate: 'strataOrder', act: 'carry',
            goal: '눕혀 둔 시추 코어를 읽고, 같은 순서로 벽에 꽂아라. 어느 끝이 위인가?',
            hints: ['시추할 때 날이 뚫고 들어간 끝이 깊은 쪽이다.',
              '이 코어는 뒤집히지 않은 지층이다. 날 쪽 끝부터 벽의 아래 층으로 옮겨 보자.'] },
        { id: 'r2', name: '내려가는 갱도', w: 8, len: 18, h: 9.0, gate: 'shaft', act: 'avoid',
            goal: '바닥에 그림자가 뜨면 그 자리로 바위가 떨어진다.',
            hints: ['바닥 그림자 안쪽이 위험하다. 둘레가 차면 바위가 떨어진다.', '그림자를 보고 옆으로 한 걸음이면 된다.'] },
        { id: 'r3', name: '다섯 색의 문', w: 12, len: 14, h: 6.0, gate: 'fiveDoors', act: 'turn',
            // ★ 기억력 시험이었다. 단서는 수첩에 이미 있는데(사당마다 표지·색) 아무도
            //   쓰라고 안 했다. 이 방은 "수첩을 도구로 쓰는 방"이다.
            goal: '표지가 가리키는 사당의 색으로 손잡이를 맞춰라. 수첩에 적혀 있다.',
            hints: ['수첩(N)을 펴 봐라. 깬 사당마다 표지와 색이 같이 적혀 있다.',
              '표지 모양이 어느 사당이었는지 — 물음 면의 답 옆을 봐라.'] },
        { id: 'shrine', name: '기억의 전당', w: 20, len: 22, h: 20, act: 'carry',
            goal: '구슬 다섯을 같은 사당의 표지가 있는 제단에 바쳐라.',
            hints: ['구슬 이름과 제단 표지를 짝지어라. 수첩의 물음 면에 함께 적혀 있다.',
              '표지가 다르면 받지 않는다. 구슬은 손에 남으니 다른 제단을 찾아라.',
              '다섯 짝을 모두 맞추면 신이 눈을 뜬다.'] },
      ],
    }),
    final: 'grand',
  },
];
