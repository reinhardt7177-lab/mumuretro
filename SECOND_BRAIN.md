# 무무 행성 — 현재 작업 상태

**자유 전투와 여행 수첩 · 2026-12-30** [바람종과 활공](reports/2026-12-30/sky-current/README.md) · [여섯 여신 공략](reports/2026-12-30/free-court/README.md) · [수첩 안내](reports/2026-12-30/travel-notes/README.md) · [전투 화면 검수](reports/2026-12-30/combat-ui/README.md)

[균형의 여신 연습](https://mumuretro.vercel.app/?chapter=4&court=balance)은 본편 저장과 분리된다. WASD로 이동하고 K로 회피한다. J로 검을 휘두르고 G로 별총을 쏘며 I로 마법을 모은다. N으로 현재 목표와 단서를 읽고 M으로 지도를 펼친다. 바람종과 전투 소품의 제작 원본은 [art/sky-current](art/sky-current)에 있다.

**로컬 통합판 · 2026-12-30** [시나리오와 이동 지도](SCENARIO.md) · [처음부터 후일담까지 플레이 검수](reports/2026-12-30/through/README.md) · [이전 검수](reports/2026-12-29/starlit-post/README.md) · [Blender 원본](art/starlit-post/README.md)

수첩의 금빛 길, 나루·다리·빙하의 경유지, 도중에 닫은 장면 이어 보기, 여신 여섯의 답장과 종이배 후일담이 연결됐다. 이 항목은 아래 정식 배포본 이후의 로컬 변경이다. `node tools/serve-local.cjs 5512`로 실행한다.

**2026-12-29 · 내일의 조난 신호와 종장 정식 배포.** [무무 행성](https://mumuretro.vercel.app/) · [첫 항해 다시 보기](https://mumuretro.vercel.app/?chapter=0) · [종장 미리보기](https://mumuretro.vercel.app/?chapter=6&echo) · [main da728409](https://github.com/reinhardt7177-lab/mumuretro/commit/da728409a3ed14f71996b2e6a0b47e30789849c7) · [App CI](https://github.com/reinhardt7177-lab/mumuretro/actions/runs/52443339464). 새 여행과 실제 종장에 여신, 소포, 관현악과 음성을 연결했다. 실제 종장에서는 자신이 적은 첫 질문을 읽는다. 미리보기는 예시 수첩을 사용하며 진행을 저장하지 않는다. 로컬 CI 50개, 운영 파일 목록 828개와 변경 파일 및 진입점 14개를 대조했다. 운영 메인에서 갑판까지 진행하고 종장 바로가기에서 엔딩과 귀환을 확인했다. 방문 요청 한 건은 전송 전에 차단했다. 실기기 검증은 보류 중이다.

**2026-12-29 · 시간의 여신과 소포, 소리 적용 로컬 시안.** [첫 항해](http://127.0.0.1:5512/?chapter=0&echo) · [종장](http://127.0.0.1:5512/?chapter=6&echo) · [오프닝 영상](reports/2026-12-29/tomorrow/Signal-Opening.mp4) · [엔딩 영상](reports/2026-12-29/tomorrow/Signal-Ending.mp4). 같은 여신의 한국어 대사와 관현악, 소포의 걸쇠 소리가 두 장면을 잇는다. 종장 바로가기는 예시 수첩을 사용한다. 두 주소 모두 진행 저장과 분리했다. 일반 시작과 운영판은 그대로다.

**2026-12-29 · 내일의 조난 신호, 로컬 오프닝 시안.** [직접 조타](http://127.0.0.1:5512/?chapter=0&echo) · [무음 영상](reports/2026-12-29/tomorrow/first-signal.mp4) · [세로 화면](reports/2026-12-29/tomorrow/portrait.jpg). 새 여행 미리보기에만 적용했다. 시간의 여신, 추락하는 범선, 갑판의 소포를 연결했다. `node tools/play-isolated.cjs tools/check-tomorrow.cjs`로 실시간 조타·화면 크기·건너뛰기·저장 분리를 검사한다. 스마트폰 실기기 확인은 보류했다.

**2026-12-29 · 모바일 최적화 정식 배포.** [무무 행성](https://mumuretro.vercel.app/) · [main ede851a8](https://github.com/reinhardt7177-lab/mumuretro/commit/ede851a8bc740f7cd6822df356a9aa8dcc013155) · [운영 검증 기록](reports/2026-12-29/mobile-voyage/RELEASE.md). 터치 전투의 사전 준비, 스카프와 사당 메모리 관리, 두 손 조작을 반영했다. 운영 사이트에서 여섯 연습전을 통과했다. Chrome 터치 에뮬레이션 기준이며 스마트폰 실기기 검증은 남아 있다.

**2026-12-29 · 모바일 조작과 정화전 첫 프레임 개선, 로컬 검증본.** Chrome 터치 에뮬레이션에서 범선부터 착륙, 나루 이동, 여신 여섯 명의 연습전을 확인했다. 사당 사이에는 검사 전용 진입을 사용했다. 조이스틱과 반격을 두 손으로 동시에 사용하고, 사당 진입 중 전투 조명과 여신 재질을 준비한다. [모바일 화면](reports/2026-12-29/mobile-voyage/index.html) · [측정 및 한계](reports/2026-12-29/mobile-voyage/README.md) · [검사 방법](tools/TESTING.md)

**2026-12-29 · 여섯 여신의 정화전과 범선 최적화 정식 배포.** [운영 사이트](https://mumuretro.vercel.app/) · [main aafc9739](https://github.com/reinhardt7177-lab/mumuretro/commit/aafc973971baf3e9595a959c28e74b922fc41013). 기존 전신 검수본에 Blender 장비와 회랑을 연결했다. 마지막 순간에 피하거나 E로 튕기면 연속 공격을 끊고 즉시 반격한다. 갑판에서 반복되던 화면 변경과 캐릭터 동작 계산을 줄였다. [플레이 화면](reports/2026-12-29/guardian-battles/index.html) · [검사와 한계](reports/2026-12-29/guardian-battles/README.md) · [Blender 원본](art/guardian-regalia/v03/README.md)

**2026-12-28 · 첫 항해와 여신 정화 정식 배포.** 새 여행은 별고리 세 개를 지나는 짧은 조타로 시작한다. 갑판에서 바로 착륙하거나 기존 엔진 퍼즐로 갈 수 있다. 사당 여섯 곳에 정화전을 연결하고 보상을 먼저 저장한다. 마지막 구슬의 광원을 미리 등록해 시간 사당 각성 시 셰이더 재준비를 막았다. [플레이 화면과 검수](reports/2026-12-28/first-flight/README.md) · [정식 주소](https://mumuretro.vercel.app/) · [배포 커밋](https://github.com/reinhardt7177-lab/mumuretro/commit/5a34d5815afbd4f832e8e88b1cd992f4483dfaed)

**2026-12-28 · 웹 2.0 시야와 지역 로딩.** 나루와 고개, 빙하, 별들판, 사당의 시야 판정과 로딩 시점을 조정했다. 지형은 거리에 따라 정밀도를 바꾸고, 사당은 접근할 때 한 곳만 선행 전송한다. 저장을 확인한 뒤 최근 두 방을 중심으로 유지한다. [실제 플레이 화면 및 측정값](reports/2026-12-28/planet-streaming/README.md) · [재검사 방법](tools/TESTING.md)

**2026-12-28 · 수호자 전신 조각 반영.** 웹 2.0 사당 여섯 곳에 새 검수본을 연결했다. 이전 예복은 로딩 실패 시 사용한다. 그림자 퍼즐의 24개 광원 위치와 시간 제단의 다섯 표지 연동을 확인했다. [화면 비교](reports/2026-12-28/keeper-figures/index.html) · [검수표](reports/2026-12-28/keeper-figures/README.md) · [Blender 제작 및 재검수](art/guardian-regalia/v02/README.md)

**2026-12-28 · 수호자의 예복과 계곡.** 웹 2.0의 여섯 수호자에 Blender 장식을 추가하고 사당 건축과 산맥을 보강했다. 전신 교체 후보는 검수 미통과로 분리했다. [게임 화면 비교](reports/2026-12-28/guardian-regalia/index.html) · [검수표](reports/2026-12-28/guardian-regalia/README.md) · [제작 과정](art/guardian-regalia/v01/README.md)

**2026-12-28 · 사당 주변과 지형.** 입구 여섯 곳과 실내 배경을 `src/v2/shrineVista.js`가 연결한다. [변경 전후](reports/2026-12-28/shrine-vistas/index.html) · [제작과 재생성](art/shrine-vistas/README.md) · [로컬 검사](reports/2026-12-28/shrine-vistas/README.md)

**2026-12-28 · 웹 2.0 여섯 사당.** 그림자의 올빼미와 체의 여우, 각 전당의 장식과 시야 보정은 `src/v2/keeperCourt.js`가 맡는다. [게임 화면과 검사](reports/2026-12-28/keeper-courts/README.md) · [변경 전후](reports/2026-12-28/keeper-courts/index.html) · [Blender 편집본](art/keeper-court/README.md)

**하늘의 항해사 v04** · [게임 모델과 검수 결과](reports/2026-12-27/NAVIGATOR.md) · [편집본과 재제작](art/sky-navigator/v04/README.md) · [무기별 반격](reports/2026-12-27/COUNTERS.md). 현재 웹 기본은 v04이고 이전 모델은 불러오기 실패 시 사용한다. 정지 원화 대조 작업본은 미통과로 분리해 보존했다.

**2026-12-25 · 사당 안 디테일.** 벽의 쌓은 돌과 띠 무늬, 바위의 층, 지나온 문 비우기는 `templeLight.js`가 재질에서 한다. 안내판과 이름표 글씨는 `Signboard.js`. 검사는 `check-shrine-art.cjs`. [보고서](reports/2026-12-25/SHRINE_DETAILS.md) 나머지 세 사당의 무늬는 `chamberGlaze.js`가 재질 이름으로 고르고, 방 사이 막과 달등은 `chamberTrim.js`. [보고서](reports/2026-12-30/SHRINE_FINISH.md)

**2026-12-25 · 디테일.** 별고리와 별가루 길은 `starhoop.js`가 그리고 자리는 `starflight.js`가 정한다. 바위는 `paint.js`의 `boulder`이고 잔돌과 얼음덩이는 예전 `rock`이다. 연꽃은 `seedsView.js`의 `lily`. [보고서](reports/2026-12-25/FINE_DETAILS.md)

**2026-12-25 · 엔진의 숫자는 여행마다 다르다.** 표는 `engine.js`의 `tables`와 `lane.js`의 `routes`, 뽑힌 자리는 저장의 `coast.deck.set`이다. 표의 첫 줄은 예전 저장이 쓰는 숫자라 순서를 바꾸지 않는다. 속도를 잴 때 `?audit`는 셰이더 오류를 물어보느라 실제보다 느리다. [보고서](reports/2026-12-25/FRESH_ENGINE.md)

**2026-12-24 · 무무 행성은 하나.** 버전 숫자로 나눠 부르지 않는다(사용자 결정). 새 여행은 우주 범선에서 시작한다(`starship.js`, `lane.js`). `temple.js`와 같은 자리에 걸리고, `coast.landed`가 false일 때만 열린다. 범선은 별에 직접 착륙해 나루 오른쪽 바다에 떠 있다(`moor.js`). 나루의 주황 돛 배는 우편배다. 마을에 다녀온 뒤에는 범선에 다시 올라(`play.js`의 `board`·`toStars`·`comeDown`) 별돛나루·별들판·쌍봉 빙하(가 본 뒤)에 내린다. 첫 여행의 까닭은 **소포의 주인 찾기**이고, 엔진의 불 다섯(`engine.js` 규칙, `engineRoom.js` 장치)을 켜야 떠난다. 별바다는 직접 몬다(`starflight.js`). 켠 불은 `coast.deck`, 갑판에 있었는지는 `coast.aboard`. 배가 있는 곳은 `coast.berth`, 세 자리의 값은 `moor.js`의 `BERTHS`에만 있다. 자세한 값은 [보고서](reports/2026-12-24/TITLE_AND_CROSSING.md).

**2026-12-24 · 음악·새 적·별씨·매끄러움.** 음악은 `score.js`, 새 적은 `duel.js`의 `kinds`와 `beasts.js`, 숨은 별씨는 `seeds.js`·`seedsView.js`, 셰이더 재설정을 막는 것은 `tidy.js`. 물 반사와 본 화면은 색 형식과 등불 수가 같아야 한다. [측정과 검증 기록](reports/2026-12-23/LIVING_WORLD.md)

**2026-12-23 · 옷·필살기·탈것.** 옷 한 벌이 모습·칼빛·필살기를 함께 바꾼다(`wardrobe.js` 규칙, `costume.js` 모습, `finisher.js` 연출, 세기는 `duel.js`의 `SWING[4..7]`). 어린 서리갈기는 `steed.js`·`steedView.js`. 저장에는 `outfit`·`steed`·`hung`만 더했다. 첫 칼질 멈칫은 소리 장치 때문이었고 로딩 중에 연다. [변경과 한계](reports/2026-12-23/OUTFITS.md)

**2026-12-23 · 버전 2로 다시 짓기.** 별들판과 사당 여섯이 2.0 화면 안에서 열린다(`field.js`·`fieldscape.js`·`temple.js`·`templeLight.js`). 배 위에서 시작하고, 칼질은 `duel.js`의 `SWING` 표 하나로 움직이는 3단이다. `crossing.js`는 더 쓰지 않는다. [변경과 한계](reports/2026-12-23/REBUILD.md)

**2026-12-23 · 지형 코어와 장별 이야기.** 별들판 지형을 C++/WebAssembly로 옮기고 사당 입장과 후처리를 줄였다. 이야기는 서장~종장 일곱 장이며 줄거리는 [SCENARIO.md](SCENARIO.md), 대본은 `src/v2/chapters.js`다. 새 플레이는 제1장(호수 얼리기, `src/v2/frost.js`)과 제2장(빙하의 바람과 눈벽, 규칙 `src/v2/gale.js`·그림 `src/v2/drift.js`), 제3장(눈벽과 날개바람으로 깨우는 루미라, 규칙 `src/v2/duel.js`), 제4장(사당을 풀면 해안에 깨어나는 다섯 자리, 규칙 `src/v2/stir.js`·그림 `src/v2/stirred.js`), 제5장(눈언덕의 층 읽기, 규칙 `src/v2/layers.js`·그림 `src/v2/outcrop.js`), 종장(새 수첩과 마지막 활공, 규칙 `src/v2/last.js`·그림 `src/v2/lantern.js`)까지 모두 구현했다. 소포는 범선이 아니라 바람고개에서 띄우며, 끝난 뒤에도 섬을 계속 돌아다닐 수 있다. 새 수첩에 적은 글은 기기 저장에만 남고 밖으로 보내지 않는다. [측정과 남은 일](reports/2026-12-23/TALOS_AND_CHAPTERS.md) · [제2장](reports/2026-12-23/CHAPTER_TWO.md) · [제3장](reports/2026-12-23/CHAPTER_THREE.md) · [제4장](reports/2026-12-23/CHAPTER_FOUR.md) · [제5장](reports/2026-12-23/CHAPTER_FIVE.md) · [종장](reports/2026-12-23/CHAPTER_LAST.md) · [배포 전 다듬기](reports/2026-12-23/POLISH.md)

**종장의 다른 범선 (2026-12-24).** 결말은 `nextship.js`(배우·카메라)와 `starship.js`의 `other`·`rehearse`·`own`이 맡는다. 우리 갑판을 빌려 찍고 되돌린다. 마지막 장의 대화창에서 미리 준비하고, 못 받으면 예전처럼 나루에서 맺는다. [보고서](reports/2026-12-24/NEXT_TRAVELLER.md)

**착륙 물보라와 나루 (2026-12-24).** 착륙은 `splashdown.js`, 언덕에 가린 것을 빼는 것은 `pace.js`의 `buried`. 화면글은 `hud()`가 모아 한 번만 적는다. 속도는 벽시계가 아니라 CPU가 정말 쓴 시간으로 잰다. 값은 `reports/2026-12-24/SPLASHDOWN_AND_HARBOUR.md`.

**우주 범선 다시 그리기 (2026-12-24).** 별바다와 나루의 범선은 `starsail-v04.glb`와 `src/v2/shipPaint.js` 한 벌을 함께 쓴다. 모양을 함께 쓰므로 한쪽에서 비우면 안 된다. 만드는 법과 측정값은 `reports/2026-12-24/STARSHIP_RENDER.md`.

**하나의 행성 통합 작업.** 2.0 해안과 빙하의 여섯 돌문, 별돛나루 나침반, 바람고개 금빛 날개를 기존 사당·범선·구면 필드와 연결했다. 지도 및 입장 조건은 `src/core/Journey.js`, 지형 표식은 `src/v2/shrinePaths.js`, 장면 전환은 `src/v2/crossing.js`에서 관리한다. 이전 두 저장 원본은 그대로 두고 통합판은 `mumuplanet.journey.v2`에 쓴다. [플레이 방법](README.md) · [검사 도구](tools/TESTING.md)

**무무 행성 2.0 정식판.** 기본 화면은 별돛나루다. 2.0 게임 코드는 `src/v2/`, 웹 자산은 `assets/v2/`, C++·Rust·GLSL 원본은 `tools/v2-landscape/`에서 관리한다. [기존 게임](classic.html)은 사당 여섯 곳과 예전 저장 기록을 유지한다. [배포 구성](DEPLOYMENT.md)

**2026-12-12 · 웹 통합.** 바람고개 탐사와 12월 그래픽, 두 판 저울 안내를 웹 본편에 반영했다. 본편과 불의 신전 체험의 방문 집계 설정과 기존 저장 형식을 유지했다. [반영 범위와 검증 기록](reports/2026-12-12/WEB_INTEGRATION.md)

**2026-10-29 웹 최적화 릴리스:** 현재 웹 실행 파일 476개와 카메라·후처리 최적화를 반영했습니다. 로컬 착륙지 ABBA 측정 평균 프레임 간격은 27.99→25.90ms이며 전체 게임·학교 기기 성능을 뜻하지 않습니다. PC/터치 이동·점프·격리 저장, 21조건 색 비교와 지정 고장 검출을 확인했습니다. [최적화 보고서](reports/2026-10-29/PERFORMANCE_OPTIMIZATION.md). 대형 Blender 원본·전체 제작/검증 보관함은 로컬에 유지합니다. 장기 그래픽 확장은 일시중지 상태입니다.

## 확정된 방향

- **2026-10-02:** 웹 Three.js로 회귀. 중요 자산 이전·검증 후 사용자 요청대로 Unity 프로젝트 폴더 삭제 완료.
- 현재 실행 원본: `index.html` → `src/core/loader.js` → `src/boot.js`.
- 실행: `node tools/serve-local.cjs 5512` → `http://127.0.0.1:5512/`.
- 모델 검수: `http://127.0.0.1:5512/tools/asset-library.html`.
- 기존 웹 로컬 저장과 웹 배포 구조를 유지한다. 실제 사용자 기록을 초기화하지 않았다.

## 앱 전체 기능 마감 · 2026-10-21 최신

- 불의 신전 이후 시작·탐험·여섯 신전·수첩·귀환·소포 엔딩·저장을 함께 점검했다. **아래 이전 불 신전 기록의 공통 검사 3개 실패는 해결했다.** 물·불은 실제 기믹 전용 완주 검사로 분리하고, 수첩은 글자를 유지한 페이지 나눔, 엔딩은 회수된 소포의 정상 상태에서 검사한다. A~X와 화질·설정·모바일 검사가 통과했다.
- 수첩 물음·들·부엌에 이전/다음·쪽 번호·PageUp/PageDown·터치·입체 넘김을 연결했다. 숨긴 새 기록은 읽기 전까지 반짝임을 유지한다. 페이지 19개와 기존 수첩 검사 통과.
- 지층 코어는 **드릴 날 쪽이 깊은 층**이라는 실제 배치에 맞게 힌트를 바로잡았다. 기존 정답·저장은 유지한다. 마지막 수호자를 시안→Blender→GLB로 제작하고, 다섯 봉인·각성·저장·카메라를 연결했다. 밑면 0m·높이 14.038m, 19메시·219,204삼각형. 실제 운반·관문·구슬·범선 귀환·소포 엔딩 14개, 모델·복원·144방향 카메라 7개 통과.
- **함께하기는 사용자 선택으로 같은 교실 네트워크에서 최대 3명**이다. 루트 `교실서버.cmd` 더블클릭 → 실행 창의 학생 주소(5514번) → 시작 화면 같이 하기·8자리 코드. 계정 없이 균형 공동 실험을 진행하며 개인 기록·구슬·대화는 분리한다. 내부 주소로 독립 브라우저 3개의 완료·원래 범선 복귀를 확인했다. 모든 신전의 온라인 공동 모험을 구현한 범위는 아니다.
- 개인 저장은 기존 `mumuplanet.progress.v1` 유지. 여섯 현재 형식의 진행·운반·비활성 방·서로 다른 컨트롤러 전환 7개, 엔딩/손상/백업 15개 통과. 채집·요리는 A~X L/R과 상태 왕복 검사로 확인했다.
- [전체 범위와 검사·한계](reports/2026-10-21/APP_COMPLETION_AUDIT.md), [8장면 실제 화면](art/app-completion/review.html), [시간 수호자 시안 비교](art/chronicle-temple/v01/review.html), [교실 서버 운영](server/README.md). 공개 GitHub·Vercel 신규 배포는 하지 않았다.
- 학생 기기의 실제 성능과 첫 플레이 재미, 학교 네트워크의 기기 간 연결은 현장 검토 대상이다. 목표 이미지의 미세 조각·질감이나 전당 건축 전체를 동일하게 재현했다고 보지 않는다. 기능 마감과 시안 대비 추가 미술 개선을 구분한다.

## 자산 이전 기록

- 웹 GLB 50개, 재사용 원본·참고 자료 272개. SHA-256 일치와 50개 모델의 실제 WebGL 렌더링 확인.
- 게임 연결: 무게·물 신전 외관, 균형의 신, 물의 신·후광, 입체 수첩 넘김, 바람에 흔들리는 상세 풀.
- 풀은 G·설정에서 토글, 낮은 화질에서 자동 숨김. 수첩 글은 선명한 HTML 유지.
- 범선·리깅 캐릭터·소품은 기존 웹 자산을 이어 사용.
- 돌산·태양 제단·거울, 물 신전 상세 방과 그림자 신전 키트는 웹 자산으로 이전. 플레이 동선·기믹 연결은 후속 작업.
- C# 퍼즐·팔찌·등반·장면 생성·검사·셰이더·배치 자료는 참고 원본으로 보존. 웹에서 실행되는 코드가 아니다.
- Blender 도구의 출력 경로도 새 보관함으로 변경. Unity 없이 GLB 재생성 확인.
- 기본 저장·음향 검사, 기존 웹 통합 27개, 새 자산 연결 검사 통과.

## 완료된 물 신전 개편 · 2026-10-02

- 기존 내부의 버튼 조합·대기·온도 정답 맞추기를 실행 경로에서 제거하고 웹 Three.js에 새 세 방을 연결했다.
- 팔찌 Q/R로 데우기·식히기, E로 얼음 운반. 첫 방 얼음 발판과 점프, 둘째 방 높은 물길과 승강대, 셋째 방 얼음 다리의 물을 회수·기화·응결해 재사용한다.
- 선택 보상, 물 회수, 요청하는 힌트, 목표를 가리키는 황금 가루, 모바일 팔찌 버튼, 신과 대화 후 자동 퇴장을 구현했다.
- 물 신전 v3 저장과 v1/v2 이관. 완료 방·구슬·다른 기록 보존, 구형 원본도 `legacyWater`에 보관한다.
- 실제 이동 완주 21개, 저장·모바일 19개, 기존 웹 통합 27개 통과. 충돌 높이 고장 주입은 예상대로 실패했다. 학생 재미·실기기 성능은 아직 확인하지 않았다.
- [제작·검증 보고서](reports/2026-10-02/WATER_ADVENTURE_BUILD.md), [설계도](art/water-adventure-web/blueprint.svg), [최초 연구 계획](reports/2026-10-02/WATER_TEMPLE_REDESIGN_PLAN.md).

## 완료된 팔찌·광선 개선 · 2026-10-03

- 기존 물방울 시안에 맞춰 청동 커프·청록색 질감·물결 양각·입체 보석 제작. 착용 모델은 왼손 본에 붙고 실제 손목 크기에 맞췄다.
- 가열 금빛·냉각 푸른빛, 흐린 광선·잔입자·파문, 시전 팔 동작과 점등·소등을 웹에 연결했다. 빛은 보이는 물 표면에 닿는다.
- 원본 29개 장식을 5개 메시로 합쳤다. 낮은 화질은 입자 12개, 동작 줄이기는 입자를 숨긴다. 실제 학생 기기 프레임은 아직 확인하지 않았다.
- Blender 편집 원본과 검수용 GLB는 `art/water-bracelet-web/`에 보존. 웹 실행은 별도 절차적 메시·셰이더다.
- 새 팔찌 검사 23개와 물 신전 실제 이동 완주 21개 통과. 본에서 팔찌를 떼는 고장 주입은 예상대로 밀착 검사에서 실패했다. 기본 소스·저장·음향 검사도 통과했다.
- [제작·검증 보고서](reports/2026-10-03/WATER_BRACELET_UPGRADE.md), [확대 검수](art/water-bracelet-web/preview.html).

## 완료 · 불의 신전 본편 연결과 수호자 · 2026-10-21

- **최신 상태:** 세 방 뒤 전당·불꽃 수호자·수동 대화·일회 보상·자동 퇴장·밀봉을 완성하고 본편 화산 신전을 교체했다. 구형 완료 구간·보상과 원문 `legacyFire`를 보존한다. 시제품은 v3로 이관하며 본편 저장과 분리한다.
- [시안·실제 모델 비교](art/fire-temple/sanctum-v01/review.html), [완성 범위·검증·차이 보고서](reports/2026-10-21/FIRE_ADVENTURE_COMPLETE.md). 회랑33+주조실33+증기37+본편27+이관21+시제품종료12=163개 통과. 보상 고장 주입 검출. 기본 소스·저장·음향·상태 검사 통과.
- 전체 공통 검사는 물 신전 옛 직선 관통, 작은 수첩 창, 범선 엔딩 검사 3항목이 실패한다. 이번 불의 신전 검사와 구분하며 보고서에 근거를 남겼다. 학생 재미·실기기 성능과 시안 수준의 미세 조각·질감은 별도 개선 대상이다. GitHub·Vercel 신규 배포는 하지 않았다.
- 아래 항목은 제작 과정의 이전 단계 기록이다. “수호자·본편 연결이 남았다”, “시제품 v2”는 당시 상태이며 최신 기준은 위 완료 기록을 따른다.


- 사용자의 ‘맵·로직 설계 이미지를 먼저 만들고 Blender 작업’ 요청으로 시작했다.
- 중앙 원형 홀 → 균열 회랑의 받침·다리 → 용암 주조실의 새 돌길 → 증기 분기·승강기 → 상층 수호자 전당으로 설계했다.
- [전체 콘셉트·정문 시안·정확한 지도와 상세 로직](art/fire-temple/v01/DESIGN.md), [검수 화면](art/fire-temple/v01/review.html). 도면과 Blender는 같은 `design-spec.json`을 읽는다.
- 설계 모델에서 입구·중앙 홀·균열 회랑·용암 주조실·증기 승강실을 분리해 [별도 플레이 시제품](fire-trial.html)을 연결했다. 회랑의 고정·횡단, 주조실의 충전·냉각·새 돌길, 증기실의 동력 분기·두 날개 다리·탑승 상승과 상층 통로까지 이어진다. 기존 게임의 `FireGates.js` 교체, 수호자·본편 저장 이관은 남았다.
- Blender 모델 실측: 정문 폭 9.6m·높이 8.4m·밑면 y=0, 바닥 오차 약 0.000000105m. 지도 GLB는 12개 메시·223,576삼각형. 웹 검수의 전체/정문 전환·회전과 390px 너비 표시를 확인했다. [제작·검토 보고서](reports/2026-10-20/FIRE_TEMPLE_PREPRODUCTION.md).
- Blender에서 고정 건축·다리·받침·고정구·잠금 장치를 별도 GLB로 내보냈다. 입구와 원형 홀의 접선 연결에서 실제 보행이 막혀, 겹쳐지는 바닥을 Blender에 추가하고 동일 실측으로 보행면을 맞췄다. 시험대 시야도 수정했다.
- 격리 브라우저에서 실제 이동 입력을 사용한 자동 검사 33개 통과. 운반 중 새로고침·추락·한쪽 고정 실패·완료 복원·터치 조작·화면 크기·카메라 고체 충돌을 확인했다. 다리 충돌면을 제거한 고장 주입은 횡단 실패를 검출했다. 학생 재미와 실제 휴대폰 성능 검토는 별개다.
- 세 방의 현재 시제품 키는 `mumuplanet.fire-trial.v2`, 보관 키는 `mumuplanet.fire-trial.previous.v2`. 기존 두 방 `mumuplanet.fire-trial.v1`과 최초 `mumuplanet.fire-fracture.v1`은 읽어 이관하고 원문을 유지한다. 본편 `mumuplanet.progress.v1`은 읽거나 쓰지 않는다. [최신 증기실 보고서](reports/2026-10-21/FIRE_STEAM_BUILD.md), [주조실 제작 기록](reports/2026-10-20/FIRE_FOUNDRY_BUILD.md).
- 주조실 Blender 키트·바닥 y=0·높은 수로·옆 주입구·충돌 실측, 동적 용암·냉각·돌길, 부분 충전/완료 복원·터치·황금 가루 경로를 구현했다. 주조실 33개와 회랑 33개 검사가 통과했고, 굳은 길의 충돌을 제거한 검사도 실제 추락을 검출했다. 실제 학생 재미·실기기 성능은 아직 미검증이다.
- 2026-10-21: 증기실 Blender 키트와 움직이는 보행면·난간·실제 승객 이동을 연결했다. 동력 A로 다리를 잠근 뒤 B로 바꾸고 탑승해 3.2m를 올라간다. 상층 통로 완주·빈 승강대 호출·실제 왕복·운행 중 복원·높이에 맞는 황금 가루·터치를 확인했다. 증기실 37개와 기존 각 33개, 합계 103개 통과. 승객 수송 고장 주입은 컨트롤러 보정 전 오차를 검출했다.
- 다음 구현은 수호자 전당의 모델·대화·기록·보상 1회·안전 퇴장이다. 세 방의 진행과 원본을 보존하고 마지막에 본편 이관을 검증한다.

## 다음 구현 우선순위

1. 새 물 신전을 해법 설명 없이 학생들이 플레이하게 하고 조작·물길·기화/응결 이해, 힌트 사용과 재도전 의향을 확인한다. 자동 기능 검사와 재미 검토를 구분한다.
2. 새 동선의 충돌 높이를 유지하며 석재·아치·배관 지지대·문 장식의 Blender 마감을 진행한다. 현재 내부는 웹 메시이며 레퍼런스의 상세 재질과 장식까지 일치한 상태는 아니다.
3. 방 전체 모델과 돌산을 연결할 때 실제 걸을 수 있는 바닥·등반 경로·장치 위치·카메라 충돌을 함께 맞춘다.
4. 현재 웹판을 연속 플레이해 입구·카메라·안내·성능을 확인한다. 학생용 기기에서 로딩·프레임·글자·터치 조작을 확인하고 큰 모델의 LOD·압축·다운로드 표시를 개선한다.

## 자료 위치

| 종류 | 위치 |
|---|---|
| 현재 작업 규칙 | `AGENTS.md`, `CLAUDE.md` |
| 웹 실행·구조 | `README.md` |
| 웹 검사 방법 | `tools/TESTING.md` |
| Blender 원본·시안 | `art/` |
| 엔진 이전 원본·참고 자료 | `art/engine-transfer/` |
| 웹 GLB·풀 | `assets/models/heritage/` |
| 현재 이전 결과·제한·근거 | `reports/2026-10-02/ASSET_TRANSFER.md` |

`unity/`는 삭제됐다. 과거 보고서의 Unity 경로는 제작 당시 기록이며 새 프로젝트 생성 지시가 아니다. 새 구현을 끝내면 이 문서와 해당 보고서를 함께 갱신한다.
