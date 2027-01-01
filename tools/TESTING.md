# 무무 행성 검사 도구
## 어린 서리갈기 승마

기본 검사인 `node tools/check-gear.mjs`에서 압축본, 원본 GLB, 관절 계층과 점프 하차를 확인한다. 로컬 서버 5512를 열고 `node tools/play-isolated.cjs tools/check-frostmane.cjs`를 실행하면 임시 저장을 쓰는 Chrome이 실제로 올라타고 달린다. 결과 폴더의 `metrics.json`에서 안장 기준 골반 변위, 등자와 발목, 고삐 끝과 장갑의 거리, 프레임 간격을 확인한다.

같은 명령에 `--touch`(세로·가로·태블릿 터치), `--film`(무음 플레이 녹화와 카메라 회전), `--raw`(압축 해제 실패), `--fallback`(원본 두 경로와 동작·소품 파일 손상), `--outage`(경량 모델도 막았다가 휘파람으로 다시 부르기)를 붙여 확인한다. 방향을 바꾼 화면과 승하차 순간은 이미지로 함께 확인한다.

## 사당 귀환과 후일담

`node tools/serve-local.cjs 5512`로 로컬 서버를 연다. 자세한 실행 기록은 [사당 귀환 검수](../reports/2026-12-31/afterglow/README.md)에 있다. 직접 볼 때는 [그림자의 사당 귀환](http://127.0.0.1:5512/?chapter=4&after=shadow)에서 시작한다. `after`를 `balance`, `shadow`, `sift`, `water`, `fire`, `strata`로 바꿀 수 있다. 4장 미리보기만 사용하는 값이다. 기존 `court`와 `shrine` 링크가 우선한다.

- `node tools/check-afterglow.mjs`는 지도 상태, 120개 순서, 장비 유무에 따른 곁길과 수동 핀, 종장 활공 우선순위, 정비 32가지, 전투 코치와 새 장치의 판정·복원·대체 표시를 검사한다. 인수로 `map`, `trail`, `gear`, `wind`, `voyage`, `lesson`, `world` 중 하나를 주면 해당 범위만 확인한다.
- `node tools/pack-afterglow.mjs --check`는 Blender 없이 모델 이름, 개별 축, 정점 속성과 용량, 압축 전후 일치를 확인한다.
- 아래 브라우저 도구는 Chrome, Playwright를 사용한다. 실제 저장과 방문자 요청을 격리한다. 서버와 다른 창에서 **한 번에 한 명령씩** 실행한다. 검사 결과는 매번 출력한 새 폴더에 남는다. `tmp/browser-temp.log`에서 해당 실행의 임시 프로필 상위 폴더가 정리됐는지 확인한다.

```powershell
$env:AUDIT_URL='http://127.0.0.1:5512'
$proof='reports/2026-12-31/afterglow'
node tools/play-isolated.cjs "$proof/map-check.cjs"
node tools/play-isolated.cjs "$proof/trail-check.cjs"
node tools/play-isolated.cjs "$proof/zoom-check.cjs"
node tools/play-isolated.cjs "$proof/voyage-check.cjs"
node tools/play-isolated.cjs "$proof/combat-check.cjs"
node tools/play-isolated.cjs "$proof/links.cjs"
node tools/play-isolated.cjs "$proof/links.cjs" --low shadow strata
node tools/play-isolated.cjs "$proof/links.cjs" --enter balance shadow
node tools/play-isolated.cjs "$proof/world-check.cjs" --all-views --reload balance shadow sift water fire strata early thaw
node tools/play-isolated.cjs "$proof/shore-play.cjs"
node tools/play-isolated.cjs "$proof/shore-play.cjs" --offline shadow
node tools/play-isolated.cjs "$proof/relay.cjs"
node tools/play-isolated.cjs "$proof/continuity.cjs"
node tools/play-isolated.cjs "$proof/album-check.cjs"
node tools/play-isolated.cjs tools/check-scene-return.cjs doors clock seat send encore
```

`world-check`에서 `early`는 봄 전에 여섯 구슬을 얻은 경우, `thaw`는 이미 시계를 본 뒤 봄이 온 경우다. 장면 비교를 위해 시간을 고정한다. `links`는 연출이 자연히 끝나도록 둔다. `shore-play`는 먼 곳 사이에 캐릭터를 배치하고 이동 입력으로 저울대, 그림자, 자석돌, 얼음과 불길을 조작한다. `--offline`은 새 장식 파일의 전송 실패만 재현한다. 다른 리소스는 로컬 서버에서 정상 제공한다.

`relay.cjs`는 겨울이 지난 뒤 사당을 하나도 풀지 않은 기록에서 시작한다. 장거리 도보만 문 앞과 선장 앞으로 옮긴다. E로 입장하고 기존 사당 검사와 같은 자동 입력으로 장치를 푼다. 정화를 미루는 사당과 지금 만나는 사당을 섞고, 3·6번째 귀환 후 새로고침한다. 제4장 체험 링크와 달리 한 브라우저의 같은 합성 저장을 이어 쓴다. `node reports/2026-12-31/afterglow/relay.cjs --compile`은 브라우저를 열지 않고 동작 경로 여섯 개의 구문만 검사한다.

`continuity.cjs`는 `pad`, `bracelet`, `glide`, `flight` 네 가지 상황을 따로 검사한다. 표준 패드만으로 두 번째 곁길을 고르고 해제한다. 마을에 처음 온 날 팔찌와 활공막 없이 사당부터 다녀온 경우, 필요한 장비를 얻은 뒤 이전 길로 돌아가는지 확인한다. 마지막 비행에서는 직접 적은 세 질문, 네 번째 바람의 흰 실, 기관 조작과 소포 발송, 곁길과 핀 복원을 검사한다. 각 항목은 별도의 시험 기록을 사용한다. 명령 뒤에 항목 이름을 붙이면 해당 항목만 검사한다.

- `node tools/play-isolated.cjs "$proof/pages-check.cjs"`는 앞서 상자를 열 때 기록한 다섯 지점에서 다음 여행자에게 보낼 질문을 쓴다. `play/shore-final.json`의 좌표를 사용한다. 한 여정의 세 장 제한을 유지하려고 두 기록을 나눠 쓰고, 편지를 한 장도 찾지 않은 기록도 검사한다.
- `node tools/play-isolated.cjs "$proof/rumours.cjs"`는 마을에서 잔물의 이야기를 듣고 우물·가마·돌문으로 이동하는 안내를 확인한다. 토리의 제비연으로 바꾼 뒤 기존 목적지로 돌아간다.
- `node tools/play-isolated.cjs "$proof/heat-seam.cjs"`는 가마 장막에 쓰는 실제 셰이더를 WebGL로 그린다. 인접한 두 행의 색상 차이가 유독 큰 경계선이 생기는지 10개 시점에서 확인한다.
- 720p 무음 영상을 다시 만들 때만 FFmpeg와 ffprobe가 필요하다. `node tools/play-isolated.cjs "$proof/reel.cjs"`를 실행하고 출력된 폴더를 `node "$proof/join-reel.cjs" <출력폴더>`에 넘긴다. 첫 명령 뒤에 사당 ID를 나열해 나눠 찍었다면 두 번째 명령에 해당 폴더를 모두 넘긴다. 각 장면의 원래 카메라와 자막을 쓰고, 게임 갱신을 25분의 1초씩 진행한다. 마지막으로 영상의 프레임 수와 중복 여부, 여섯 구간을 검사한다. 결과물은 새 폴더에 저장되며 기존 사진첩과 영상을 덮어쓰지 않는다.

- 사당 안에서는 `node tools/play-isolated.cjs tools/check-shrine-solves.cjs shadow v2`를 사용한다. 다른 다섯 곳도 같은 방식으로 확인한다. `$env:COAST_LATER='1'`로 정화를 미루는 선택도 시험한다. 테스트한 창에서 `Remove-Item Env:COAST_LATER`로 해제한다.


## 그림자의 사당과 회랑 네 곳

저장소 루트에서 `node tools/serve-local.cjs 5512`를 실행한다. 브라우저 검사는 Chrome과 Playwright를 사용한다. **한 번에 하나씩** 실행하고 `tmp/browser-temp.log`의 새 임시 경로와 정리 여부를 확인한다. 비교 이미지는 각 실행에서 출력한 `tmp/moon-*`에 있다.

- [그림자의 사당](http://127.0.0.1:5512/?chapter=4&shrine=shadow)은 통합 저장을 읽거나 쓰지 않는 4장 미리보기다. `shrine`을 `sift`, `strata`, `water`, `fire`, `balance`로 바꾸면 해당 퍼즐로 간다. `court`가 있으면 보스전 미리보기가 우선한다.
- `node tools/check-moon-garden.mjs`로 네 압축본과 GLB의 일치, 줄등 120개의 연결, 진주등과 물길, 풍차축, 원경용 형상, 파일당 800KiB 한도를 검사한다.
- `node tools/play-isolated.cjs tools/check-shrine-preview.cjs`로 일반 주소를 열어 목표 확인, 뒤로 걷기, E로 퇴장, 새로고침을 거친다. 임의로 넣은 세 저장 항목의 값이 그대로인지 비교한다. 처음 조작 가능 시점과 2.5초 뒤까지 완료된 같은 출처 응답의 본문 크기도 합산한다. 방문자 집계 응답은 가짜로 대체해 집계에서 뺀다.
- `node tools/play-isolated.cjs tools/check-moon-zoom.cjs`로 Chrome이 만든 일회용 프로필에서 브라우저 확대율을 200%로 설정하고 여섯 창 크기로 나침반과 힌트를 확인한다. 개인 프로필은 쓰지 않는다. `check-moon-garden.cjs`의 `lines light reverseView` 옵션을 함께 쓰면 마지막 다리에서 앞, 뒤, 다시 앞을 보며 가림판, 진행등과 부조가 시야를 막지 않는지도 확인한다.
- `node tools/play-isolated.cjs tools/check-moon-garden.cjs all turn sizes guide walk profile lines light reverseView seals follow`로 여섯 입구를 방문한다. 화면 크기별 UI, 나침반을 통한 힌트 확인, 방향키 이동과 점프를 포함한다. 입구 이외의 시점 비교에서는 캐릭터의 좌표와 시선 방향을 시험용으로 배치한다. `profile`은 각 입구에서 64회의 화면 갱신 간격을 기록한다.
- `seals`는 세 문 앞에 서서 기둥과 달, 반사 광선, 쌍등 문양이 지정된 위치에 보이는지 검사한다. `follow`는 첫 문 바로 앞에서 나침반을 누르고 방향키로 건넌다. 다리에 들어서면 이전 설명이 남지 않고 거울 방의 안내가 나와야 한다.
- 같은 명령의 옵션을 `touch sizes guide walk`로 바꾸면 에뮬레이션 조이스틱과 터치, `light reduce guide walk`로 바꾸면 동작 줄이기와 다리 점등을 확인한다. `light`는 두 번째와 세 번째 관문을 시험용으로 열어 색을 비교한다. `detail`은 가까운 구조를 따로 보는 검수 카메라다. `raw fast guide`는 압축만, `fallback fast guide`는 압축과 GLB를 모두 고장 내서 복구를 확인한다.
- `node tools/play-isolated.cjs tools/check-moon-garden.cjs optics operate same`는 거울과 가림판에 접근할 위치를 만든 뒤 실제 E와 방향키로 조작한다. `same`을 `reverse`로 바꿔 반대편 표적도 확인한다. 광선이 닿은 표적, 첫 단계 완료 직후 보이는 두 그림자와 진행등, 전환 전후의 조명 수와 등불 중심, 프로그램 수와 가장 긴 프레임 간격을 기록한다. `optics legacy fast`는 이전 방식의 임시 저장을 새로고침으로 복원해 세 단계 표시를 확인한다.
- `node tools/play-isolated.cjs tools/check-shrine-solves.cjs shadow v2`로 직접 퍼즐 상태를 바꾸지 않고 게임의 이동과 조작 입력을 순서대로 넣는다. 다리 점등 순서, 저장 후 재개, 구슬 한 번 획득과 해안 복귀를 확인한다.
- `node tools/play-isolated.cjs tools/capture-moon-walk.cjs`는 마우스와 방향키로 돌아보고 걸어간다. FFmpeg로 Chrome이 보낸 프레임 시각에 맞춰 무음 영상을 만든다. 끝에 `--measure`를 붙이면 같은 길을 녹화 없이 이동해 `tour.json`과 `raf.json`에 프레임 간격을 남긴다. 카메라 회전과 보행은 따로 비교한다. `--cpu4`는 입장 후 Chrome CPU 속도를 4배 느리게 설정하고 녹화 없이 측정한다. 휴대폰 그래픽 장치를 모사하지 않는다.
- `node tools/play-isolated.cjs tools/check-navigator-chains.cjs`는 이전 `Navigator.js`와 현재 코드를 동일한 리그로 390프레임 재생한다. 각 관절 변환과 양손 접점을 대조하고 두 행렬 갱신 함수의 호출 횟수를 센다. 완전한 로컬 Git 이력에 있는 원본이 필요하다.
- `node tools/play-isolated.cjs tools/compare-moon-frame.cjs`는 같은 Chrome 탭의 같은 입구에서 서 있는 자세로 팔 관절 계산, 마지막 물리 단계의 자세 적용, 반복 모형용 재질 구분을 번갈아 비교한다. 원본을 불러오는 비교 동작은 이 검사 탭에서만 사용한다. 일반 CPU와 Chrome 4배 감속에서 각각 순서를 바꾼 네 쌍을 기록한다. `--fixed`를 더하면 게임의 속도 우선 설정을 선택하고 CPU 단계를 바꿀 때마다 4.5초간 준비한 뒤 순서를 반대로 비교한다. 모든 표본의 캔버스 너비와 효과 단계가 같은지도 확인한다. `capture-moon-walk.cjs --profile`은 별도로 CPU 표본을 남긴다. 측정 도구 자체의 부하가 있어 프로필 촬영 결과를 일반 성능으로 쓰지 않는다.
- `node tools/play-isolated.cjs reports/2026-12-31/moon-garden/check-layout.cjs`로 비교 페이지의 24개 장면과 창 크기 7종, 키보드와 터치 조작, 로컬 파일과 HTTP에서 영상 재생 및 이동을 확인한다.

## 빛과 재질 단계 비교

로컬 서버에서 `/?ridge&art=10`은 저장하지 않는 비교용 바람고개다. 숫자는 0부터 10까지이고 보통 진입에는 패널이 없다. 해상도를 고정해 비교하려면 수첩의 화질을 선명하게 설정한다. 자동에서는 장면에 따라 몇몇 효과가 줄어든다.

1. `node tools/check-art-direction.mjs`로 단계 경계와 자동 품질의 하강·안정·회복, 수동 설정 전환을 검사한다.
2. `node tools/play-isolated.cjs tools/check-light-play.cjs`로 솔숲에서 −/+ 양방향과 단계별 이동·점프, 화면 크기, 동작 줄이기와 절약 모드를 검사한다. 출력 경로의 metrics.json에서 예열 후 프레임 간격과 마지막 렌더의 통계를 본다.
3. `node tools/play-isolated.cjs tools/check-purification.cjs`로 첫 항해와 착륙, 여신 6명, 보상 후 복귀를 확인한다. 첫 카메라에 꽃이 없어도 인스턴스 색상 속성이 유효해야 한다.
4. 아래 소품 검사로 다섯 구역을 같은 좌표에서 촬영해 비교한다. 기본 화면과 별도 검수 카메라를 구분하고 실제 휴대폰을 사용했는지 기록한다.

## 블렌더 소품 44종

경량 모델과 일반 모델은 같은 관절과 배치 기준을 쓴다. 원본을 수정한 뒤 필요에 따라 Blender 5.2에서 `art/planet-craft/meadow.py`를 실행하고 `node tools/pack-fog-lamps.mjs wild`로 꽃·그루터기·소금 모델을 반영한다. 마지막으로 Blender에서 `art/planet-craft/export_reserve.py`를 실행하고 `node tools/pack-blender-reserve.mjs`로 배포용 파일을 만든다. 기존 workbench.blend와 Frostmane.blend를 덮어쓰지 않는다.

- `node tools/check-planet-craft.mjs`로 배포 파일 네 개의 구성과 크기, 기하 데이터와 반복 배치를 검사한다.
- 로컬 서버를 켜고 `node tools/play-isolated.cjs tools/check-planet-craft.cjs`를 실행한다. 전체 실행은 다섯 구역을 모두 연 뒤 새 모델의 장면 등록도 확인한다. 뒤에 `coast ice field ship rooms` 중 원하는 구역만 써도 된다.
- 화면은 출력된 `tmp/craft-숫자`에 저장된다. `node tools/play-isolated.cjs tools/planet-craft-proof.cjs tmp/craft-숫자`로 한 장에 16컷씩 모은다. `shots.json`의 view가 null이면 게임 화면이고, 좌표가 있으면 별도 검수 카메라다.

## 첫 항해 로딩과 선택 탐험

서버를 켠 뒤 아래 검사를 한 번에 하나씩 실행한다. `check-launch-time`은 일반 주소에서 로딩을 시작해 입력 가능한 시점까지 잰다. 기본 검사는 처음부터 시작하는 범선과 저장을 이어 여는 해안을 각 세 번 연다. `QUICK_LAUNCH=1`이면 첫 항해 한 번과 착륙 전환을 기록한다. `DIAG_GPU=1`은 WebGL 호출 시간을 함께 재므로 일반 측정과 구분한다. `LAUNCH_BASE`에 비교용 로컬 play.js 경로를 지정하면 해당 모듈만 교체한다.

```powershell
node tools/play-isolated.cjs tools/check-launch-time.cjs
node tools/play-isolated.cjs tools/check-voyage.cjs play
node tools/play-isolated.cjs tools/check-voyage.cjs bow
node tools/play-isolated.cjs tools/check-voyage.cjs fly
node tools/play-isolated.cjs tools/check-post-route.cjs lake field rubbing snow late photo
$env:POST_SECTIONS='seat'
node tools/play-isolated.cjs tools/check-starlit-post.cjs
Remove-Item Env:POST_SECTIONS
```

[검사 범위와 한계](../reports/2026-12-30/launch/README.md)

## 나루 귀환과 길 안내

로컬 서버를 켜고 아래 순서로 실행한다. 첫 줄은 브라우저 없이 짧은 길과 전체 지도의 경로를 비교한다. 둘째 줄은 별도 Chrome에 검사 전용 저장을 넣고 나루와 바람고개 경로를 각각 세 번 연다. 나루에서는 길 계산 워커의 요청을 차단한다. 이어서 사당 여섯 곳의 렌더링 오류와 체의 사당 표지판을 검사한다. 셋째 줄은 지도에서 안내를 켠 뒤 새로고침하고 배까지 걸어가는 검사다.

```powershell
node tools/check-local-trail.mjs
node tools/play-isolated.cjs tools/check-return-latency.cjs
node tools/play-isolated.cjs tools/check-journey-atlas.cjs start reset rest
```

`reports/2026-12-30/boot-*/metrics.json`의 `play`는 페이지 이동부터 로딩 화면이 닫힌 첫 관측 프레임까지, `path`는 그 시점부터 걷는 방향이 준비될 때까지의 밀리초다. 0은 같은 프레임에 관측했다는 뜻이다. 실제 처음부터 이어서 플레이한 기록은 [종장 검수](../reports/2026-12-30/through/README.md)에 있다.

## 내일의 조난 신호와 종장

루트에서 `node tools/serve-local.cjs 5512`를 실행하고 별도 터미널에서 다음 검사를 실행한다. 각 검사는 별도 Chrome 프로필을 쓰고 집계 스크립트를 차단한다.

```powershell
node tools/play-isolated.cjs tools/check-signal.cjs
node tools/play-isolated.cjs tools/check-tomorrow.cjs
node tools/play-isolated.cjs tools/check-ending.cjs
```

- `check-signal`은 시작 버튼을 누르고 오디오 출력과 대사 재생 위치, 음소거 및 재개, 건너뛰기, 마지막 카드와 귀환을 확인한다. 스피커 출력과 실기기 품질은 별도 확인이 필요하다.
- `check-tomorrow`는 터치 조타와 갑판 복귀, 화면 열 가지의 조작 영역을 확인한다. 새 여행에서 착륙한 뒤 새로고침하면 오프닝과 음원 요청을 건너뛰는지도 검사한다.
- `check-ending`은 일반 종장에서 범선 복귀와 범선 로드 실패 시 나루에서 끝나는 경로를 모두 확인한다.

## 첫 항해와 여신 정화

아래 검사는 개인 저장과 분리한 브라우저에서 실행한다. 테스트가 방문자 통계에 포함되지 않도록 집계 스크립트를 차단한다.

```powershell
node tools/check-current.mjs
node tools/play-isolated.cjs tools/check-purification.cjs
node tools/play-isolated.cjs tools/check-voyage.cjs play
node tools/play-isolated.cjs tools/check-keeper-courts.cjs strata
```

첫 조타와 갑판 이동은 아래처럼 측정한다. `DECK_LAPS`는 전진 횟수다. 갑판으로 들어갈 때와 비행할 때의 첫 표본은 이전 장면의 시간이 섞여 구간 통계에서 제외한다. 매 실행의 원본은 `tmp/first-input-*/measure.json`에 남는다.

```powershell
$env:DECK_LAPS='4'
$env:DIAG_GPU='1'
node tools/play-isolated.cjs tools/check-first-input.cjs
```

배포 후에는 같은 커밋으로 로컬 웹 빌드를 마치고 아래 검사를 실행한다. 운영 사이트에서 실제 집계 스크립트를 읽되 방문 기록 요청은 테스트 브라우저 안에서 가로챈다. 운영 데이터에 방문 수를 추가하지 않는다.

```powershell
$env:EXPECTED_REVISION=git rev-parse HEAD
node tools/play-isolated.cjs tools/check-published-deck.cjs
```

### 모바일 터치 검사

새 저장으로 사당에 들어갈 때 모바일은 현재 방만 유지하는지 확인한다. 저장이 실패했거나 아직 사용 중인 방은 정리 대상에서 제외한다. 전투가 시작된 뒤에는 새 WebGL 프로그램 연결과 버퍼 생성이 모두 0회여야 한다. 구간별 `summary.json`에서 `gap`은 프레임 간격의 중앙값·95백분위·최댓값(ms), `slow`는 33.4ms 초과 횟수다. 사당 진입 시간은 별도로 출력한다.

Chrome의 터치 에뮬레이션과 실제 게임 시계를 사용한다. USB 휴대폰이나 실제 모바일 GPU에서 측정한 결과와 구분한다. 개인 저장을 사용하지 않으며 방문자 집계를 차단한다. 아래 명령은 루트에서 로컬 서버를 실행한 상태로 별도 PowerShell에서 사용한다.

```powershell
$env:AUDIT_URL='http://127.0.0.1:5512'
$env:CONTINUOUS='1'
node tools/play-isolated.cjs tools/check-touch-voyage.cjs
$env:NO_SHOTS='1'
$env:HORIZONTAL='1'
node tools/play-isolated.cjs tools/check-touch-voyage.cjs
```

첫 검사는 세로부터 시작하고 두 번째는 가로부터 시작한다. 첫 항해에서 갑판을 왕복하고 지름길로 착륙한다. `CONTINUOUS`는 착륙 후 같은 세션에서 별돛나루를 걷는다. 사당 사이만 `preview.visit`로 건너뛴다. 전투마다 수첩을 열고 연습을 선택해 조이스틱으로 피하고 반격 버튼을 세 번 누른다. 두 번째 반격은 조이스틱에 손가락을 올린 채 누른다. 전투 상태와 게임 시계는 검사 코드에서 바꾸지 않는다.

검사할 구간만 명령 뒤에 지정할 수 있다. 예를 들어 `ship shadow strata`는 첫 항해와 그림자·시간 전투를 검사한다. 새 셸에서 `CHECK_LAYOUT=1`로 실행하면 첫 전투에서 재도전 상태의 조작 영역을 10개 크기로 확인한다. `ROTATE=1`은 첫 반격 직후 화면을 회전한다. 결과는 실행별로 `tmp/touch-voyage-*/`에 남는다. 화면 캡처, 회전, 재도전 검사는 성능 측정 실행과 구분한다.

새 항해에서 별고리를 놓쳐도 도착하는지, 조타 후 갑판에서 바로 착륙하거나 소포를 건질 수 있는지 확인한다. 사당에서는 수첩의 여신 정화 연습과 보상 획득 경로를 나눠 검사한다. 연습은 실제 키 입력과 시뮬레이션을 함께 쓰며, 시간 사당은 제단에 구슬 다섯 개를 올린 뒤 원래 8초 제한으로 각성을 확인하고 실제 상호작용 키로 보상을 받는다. `tools/check-planet-stream.cjs` 실행 시 `LONG_SAMPLE=1`을 설정하면 지점별 표본이 180프레임으로 늘어난다.

## 웹 2.0 시야와 지역 로딩

서버를 5512 포트에 띄운 뒤 Playwright가 준비된 환경에서 실행한다. 개인 저장과 방문자 집계를 쓰지 않는다.

```powershell
node tools/check-world-stream.mjs
node tools/play-isolated.cjs tools/check-planet-stream.cjs approach
node tools/play-isolated.cjs tools/check-planet-stream.cjs roundtrip
node tools/play-isolated.cjs tools/check-planet-stream.cjs
```

기본 실행은 빙하, 나루, 고개, 별들판과 사당 세 곳을 돌고 첫 사당에 재입장한다. 결과는 `tmp/stream-*/metrics.json`과 같은 폴더의 화면에 남는다. `eye`는 주 카메라의 25프레임 삼각형 수 중앙값이며 `ms`와 `p95`는 브라우저 프레임 간격이다. 그림자와 반사까지 포함한 한 프레임의 `tris`는 부가 정보다. 비교할 때만 환경 변수 `FIX_DETAIL=1`로 자동 경량 전환을 막고 `size`와 `light`를 대조한다. `PLANET_BASE`에 이전 `src/`의 상위 폴더를 지정하면 동일한 서버에서 이전 소스로 비교할 수 있다. 두 변수는 테스트 프로세스에만 설정한다.

## 항해사 리그, 표정과 촬영

[블렌더 제작과 다시 열기](../art/sky-navigator/v04/README.md) · [검수 기록](../reports/2026-12-27/NAVIGATOR.md)

```powershell
node tools/check-pilot-rig.mjs
node tools/check-pilot-lids.mjs --sweep
node tools/check-pilot-grip.mjs
node tools/check-pilot-fittings.mjs
node tools/play-isolated.cjs tools/check-pilot-portrait.cjs --portrait --poses --expressions --details
node tools/play-isolated.cjs tools/check-pilot-portrait.cjs --touch --reduce --poses
node tools/play-isolated.cjs tools/check-pilot-portrait.cjs --quick --pad --mixed --poses
node tools/play-isolated.cjs tools/check-pilot-portrait.cjs --quick --v03
node tools/play-isolated.cjs tools/check-wind-play.cjs --inspect --again --order=gji
```

브라우저 검사는 5512 로컬 서버와 Playwright가 필요하다. 사진 검사는 5가지 화면과 각각의 200% 확대에 해당하는 CSS 크기에서 얼굴·전신·등과 세 무기 자세를 확인한다. `--quick`은 데스크톱만 확인한다. `--v03`은 v04 요청을 404로 처리해 이전 모델로 복구하는지 검사한다. 실제 플레이 도중 선택한 옷은 `--coat=frost`, `--coat=swallow`, `--coat=moth`로 구분한다.

## 통합판 성능 측정

사당 진입 검사는 `node tools/check-shrine-frames.cjs balance --check`를 실행한다. 사당 ID는 `balance`, `shadow`, `sift`, `water`, `fire`, `strata`다. 전환 안내가 사라질 때부터 90프레임을 빠짐없이 측정하며 로컬 회귀 검사 기준은 최장 250ms 미만이다. `--trace`는 느린 WebGL 호출을 기록한다. `balance --field`는 별들판에서 들어간다. `AUDIT_URL`로 공개 주소를 지정할 수 있고 `--counter-script`를 쓰면 실제 집계 스크립트를 받아 집계 요청만 브라우저에서 대체한다. 모든 검사는 새 브라우저 프로필을 쓴다.

Chrome과 Playwright가 설치된 환경에서 저장소 루트를 기준으로 실행한다. `node tools/measure-journey.cjs local`은 1280×720의 새 프로필에서 나루, 균형의 사당 입구, 첫 실내 진입을 차례로 측정한다. `--coast`는 해안만, `--profile`은 Chrome CPU 프로필도 저장한다. 프로필을 수집한 시간은 일반 실행과 따로 비교한다. 결과는 `tmp/journey-local/`에 남으며 방문 집계 요청은 대체한다.

같은 자산으로 두 소스 트리를 비교하려면 아래처럼 실행한다. `JOURNEY_SOURCE`가 있으면 해당 폴더에서 JS를 읽고 지형·잔디 생성 시각을 추가로 기록한다. 지형 데이터는 `stats.json`의 `terrain` 전체가 일치하는지 확인한다. `room.readyMs`는 조사 버튼을 누른 때부터 전환 안내가 내려갈 때까지이며 첫 장면의 GPU 작업이 모두 끝나는 시각은 별도다.

```powershell
$previous = Join-Path (Get-Location) 'tmp/perf-original-9741d4b2'
New-Item -ItemType Directory -Path $previous -Force | Out-Null
git archive --format=tar -o tmp/original-9741d4b2.tar 9741d4b2 src
tar -xf tmp/original-9741d4b2.tar -C $previous
foreach ($key in @('A1','B1','B2','A2')) {
  $env:JOURNEY_SOURCE = if ($key.StartsWith('A')) { Join-Path $previous src } else { Join-Path (Get-Location) src }
  node tools/measure-journey.cjs $key
  if ($LASTEXITCODE -ne 0) { throw $key }
}
Remove-Item Env:JOURNEY_SOURCE
```

정확히 같은 좌표만 묶는 검사는 `node tools/check-terrain-corners.mjs`로 실행한다. 실제 입장·귀환과 야외 자산 요청 시점은 아래의 통합 검사로 확인한다.

## 지형 코어·호수 얼음·이야기

- 별들판 지형은 `tools/v2-landscape/terrain.cpp`(C++)를 WebAssembly로 만든 `assets/v2/terrain.wasm`이 계산한다. 고친 뒤 `powershell -NoProfile -ExecutionPolicy Bypass -File tools/v2-landscape/build-terrain.ps1`로 다시 만들고 `node tools/check-terrain-core.cjs`(Chrome·Playwright 필요)로 이전 지형과 대조한다. 지형을 일부러 바꿨을 때만 `--record`로 기준을 새로 쓴다.
- `node tools/check-frost.mjs`는 실제 이동 함수로 헤엄치고 걷고 뛰어서, 얼음 없이는 바위섬에 못 오르고 얼음으로는 닿는지 확인한다.
- `node tools/check-gale.mjs`는 실제 빙하 충돌 상자 위에서 이동 함수로 걷고 활공한다. 벽 없이는 바람을 못 뚫고, 벽 셋 안에서 어디서 출발하든 건너며, 지붕과 기둥의 편지는 솟는 바람으로만 닿고, 어디로 밀려가도 부두로 돌아오는지 본다. 제2장만 바로 보려면 `/?chapter=2`로 연다. 저장을 읽거나 쓰지 않는다.
- `node tools/check-mane.mjs`는 서리갈기와 가상 플레이어들을 싸우게 한다. 공격이나 회피만으로는 얼음 갑옷을 못 깨고, 눈벽에 들이받게 하면 이기는지 본다. `-v`를 붙이면 시간과 들이받은 횟수를 찍는다.
- `node tools/check-shrine-solves.cjs water`는 사당 하나를 입장부터 구슬과 퇴장까지 실제 입력으로 푼다(`balance`, `shadow`, `sift`, `water`, `fire`, `strata`). 하나에 1분 반~4분 걸리고 Chrome, Playwright, 실행 중인 로컬 서버(`PORT`)가 필요하다. 답을 아는 도구가 걷는 것이라 어린이가 알아내는지는 재지 못한다. 결과 그림은 `tmp/shrine-solves/`에 남고 예전 증거는 건드리지 않는다.
- `node tools/check-lumira.mjs`는 실제 규칙 위에서 가상 플레이어들이 루미라와 싸운다. 벽 없이는 한 번도 못 이기고, 벽과 바람을 읽으면 이기며, 나비춤은 벽 뒤에서만 견디고, 밀려나 있어도 숨을 틈이 있는지 본다. `probe`를 붙이면 솜씨별 승률과 시간을 표로 찍는다. 제3장만 바로 보려면 `/?chapter=3`으로 연다. 저장을 읽거나 쓰지 않는다.
- `node tools/check-stir.mjs`는 사당을 풀면 해안에 깨어나는 다섯 자리를 실제 이동 함수로 걷고 뛰고 날아서 푼다. 배운 것을 건너뛰면(받침을 안 밀고, 해 쪽에 안 서고, 자석돌 없이, 얼리지 않고, 용암을 안 끊고) 안 풀리는지도 함께 본다. 제4장만 바로 보려면 `/?chapter=4`로 연다. 사당 문에서 E를 누르면 푼 것으로 치고, 저장을 읽거나 쓰지 않는다.
- `node tools/check-layers.mjs`는 제5장의 눈언덕을 실제 이동 함수로 오르고 판다. 눈이 위에서부터만 녹는지, 높이가 같아도 다른 때인지, 어떻게 파 놓아도 앉은 자리까지 갈 수 있고 갇히지 않는지, 끈을 든 채 닫은 저장이 이어지는지 본다. 제5장만 바로 보려면 `/?chapter=5`로 연다. 저장을 읽거나 쓰지 않는다.
- `node tools/check-last.mjs`는 종장의 규칙을 실제 이동 함수로 난다. 겪은 자리에서만 새 수첩이 펴지는지, 바람 넷을 떨어지지 않고 갈아탈 수 있는지, 어디에 떨어져도 다시 뜨는지, 저장이 이어지는지 본다. 종장만 바로 보려면 `/?chapter=6`으로 연다. 저장을 읽거나 쓰지 않는다.
- `node tools/check-chapters.mjs`는 장 순서, 겪지 않은 일을 수첩에 적지 않는지, 목표창이 물레 퍼즐의 차례를, 해안의 글이 다섯 자리의 푸는 법을, 눈언덕의 글이 누가 소포를 띄웠는지를 미리 말하지 않는지 검사한다. 줄거리는 [SCENARIO.md](../SCENARIO.md)에 있다.

## 해안과 여섯 사당

- `node tools/check-journey.mjs`로 저장 이관·원본 보존·다중 탭·손상 기록·밀봉·시간의 사당 조건을 검사한다. `node tools/check-wind-song.mjs`는 제비깃과 바람종의 저장을 검사한다.
- `node tools/check-blade.mjs`는 3단 칼질의 연타·세기·밀림·굳음을, `node tools/check-shrine-solves.cjs <사당> v2`는 2.0 화면의 사당 완주를 확인한다. 왕복 검사는 `check-one-planet.cjs coast`와 `last`로 나눠 돌릴 수 있다.
- Chrome과 Playwright가 있는 환경에서 `node tools/check-one-planet.cjs`를 실행한다. 임시 로컬 서버와 새 프로필에서 방문 집계를 대체하고 수첩, 길 안내, 사당 왕복, 범선, 별들판, 제비깃 길, 새로고침을 확인한다. 화면은 `tmp/one-planet-*/`에 남는다.
- `node tools/check-ending.cjs ship`은 결말의 다른 범선과 그 뒤 우리 배로 다시 오르기를, `harbour`는 범선을 못 받았을 때의 결말을 확인한다.
- 먼 지점은 입구 앞에 캐릭터를 배치한다. 시간의 사당은 다섯 구슬을 얻은 시험 기록을 쓴다. 전체 퍼즐 풀이, 처음부터 끝까지의 도보 완주, 실기기 성능은 별도로 확인한다.

## 웹 통합 · 2026-12-12

[App CI](../.github/workflows/ci.yml)의 명령은 push와 pull request에서 동일하다. 새 작업 폴더에서 실행한다. 빌드 명령은 기존 `dist/`를 다시 만든다. `node tools/check-web-release.cjs`는 빌드 결과의 전체 파일 해시와 두 화면의 집계 설정을 검사한다. 공개판 검사에서는 `RELEASE_EVIDENCE`에 매번 새 결과 폴더를 지정한다. 두 공개판 검사 도구는 방문 집계 스크립트를 브라우저에서 로컬 응답으로 대체한다. [검증 범위](../reports/2026-12-12/WEB_INTEGRATION.md)

## 착륙지 역할색·같은 지형의 정점 공유 · 2026-10-28

`validate-arrival-refinement.cjs`는guard설치후제품6판정/동일3카메라·실제PC7/touch7·기존11그룹156/로컬3브라우저·갤러리2폭×3·기본/476빌드를순차실행했다. `check-arrival-refinement.cjs goal --fault=color`는실제정점색을꺼첫재질판정에서만실패했다. GLB DevTools body누락의첫엄격실패는보존하고원래fetch응답clone(SHA,추가요청없음)을함께관찰한다. normal/native/fault출력을서로덮지않는다.

`art/arrival-cost/v01`은속성/CPU원색을바이트로공유한인덱스의전수펼침·repaint/UV·3동기WebGL·376ground·기하수명증거다. `art/arrival-refinement/v01/uint32-guard` 단위12/고장·실제분기8/PC7은WebGL2에서false를주입해원형유지를확인했으며실제WebGL1하드웨어검증이아니다.

`measure-arrival-refinement.cjs --other-jobs-ended`는Root474백업5소스대guard포함476native의3mid+minfront×ABBA16회,90예열/240rAF다. 다른자체브라우저/Blender/빌드종료뒤실행했다. 논리기하67.82→31.36MiB와프레임정면악화/반복변동·최저이번30Hz를함께기록한다. VRAM/전체FPS/학교기기/시작피크를포함하지않는다. `summarize-arrival-refinement-performance.cjs`/`archive-arrival-refinement.cjs`가실제영수증을마감했고완료출력은덮지않는다. 다음지형v02준비도구는JS구문/합성11·PythonAST만실행했고native추출/Blender는미실행이다.

## 착륙지 통합 · 2026-10-27

`capture-arrival-coherence.cjs final-after mid`는 설치 Root의22소스/5자산 실제HTTP27응답과 고정3카메라를 확인한다. `final-colour`는 같은 소스의 설치 전 격리 응답이다. 기존 영수증을 덮지 않으며 제품의 변경 의도19소스 외 원래467기준 항목을 함께 감사한다. `check-arrival-coherence-qualities.cjs goal-colour`는 같은 코드의 high/mid/low/min 12화면, 유효 지표·실제 색 속성과 바위 재질·풀 표시를 확인했다. 시점은 준비 좌표이며 실제 탐험 입력과 구분한다.

`run-arrival-coherence-input.cjs after [--touch]`는 제품의 실제 키/터치7판정·수첩 일시정지·점프/착지·걷기·범선 귀환·개인 저장 키의 격리 재접속이다. `run-arrival-coherence-regression-gameplay.cjs suite`는 전용 `gameplay/` 출력에 기존11그룹156판정/로컬3브라우저를 순차 실행한다. 준비한 사당 입구와 이전 진행은 각 원래 검사 보고서에 남긴다. 학교LAN/실학생 기기/연속 전게임 완주로 보고하지 않는다.

`check-arrival-step.cjs`는 실제 SurfaceActor를30/60/120Hz로 불러 낮은 턱 통과와 높은 턱·연속급경사 차단을 검사한다. `--fault`는 낮은 턱 기능을 제거해 첫 판정에서 실패한다. 지면 색인의 독립 기하/지정 고장과 실제 전체Raycaster 대조는 `ground-support` 자료, 소품 접촉은 `static-ground` 자료를 함께 읽는다. 암면색 보존은 `lighting/probes/field-gpu/`의 실제 sampler/VBO·픽셀·3D표본으로 원인을 구분한 뒤 구현했다.

`install-arrival-coherence.cjs`는 최종 Native 증거·Root기준해시·새이름 미존재를 먼저 확인하고19소스 백업과 단계 파일의 atomic rename을 사용했다. `build-arrival-coherence.cjs`는 알려진 이전dist의 지문/절대경로/비링크를 확인한 후474canonical파일을 빌드했다. 완료된 설치/빌드 영수증은 다시 실행해 덮지 않는다.

단독 성능은 `arrival-performance.cjs`와 [범위·재개 규칙](../art/arrival-coherence/v01/performance/README.md)을 따른다. 현재466원본19개를A로, 설치Root의 직접HTTP를B로 쓴다. 3카메라×중간/최저의ABBA24회·90예열/240rAF를 다른 검사·Blender 종료 후 순차 측정한다. rAF·JS업데이트·렌더제출·반복제출면/호출·논리버퍼·GPU VRAM은 구분한다. 첫 두 수집 오류와 불완전블록은 보존하고 측정 함수/입력/Root해시가 같은 완전블록만 재사용했다. 현재 Root의 원래227자산과 개인 저장은 보존했다.

`check-arrival-coherence-review.cjs`는1440/390폭×세탭의 목표/실제 이미지·label·10링크와 가로 넘침을 확인한다. `archive-arrival-coherence.cjs`는 설치/백업/보존448·actualHTTP27·3고정카메라·키/터치각7·156회귀/로컬3클라이언트·474canonical빌드·24ABBA/5760rAF 및 갤러리의 기존증거를 현재해시에 묶었다. 완료영수증은 덮지 않는다. 이 단계 성능의 mid지연/버퍼증가와 미확인 범위는 `art/arrival-coherence/v01/performance/RESULTS.md`에 남긴다.

## 소환진 실제 모델 · 2026-10-27

`check-arrival-dais.cjs after`는실제제품HTTP로모델4면/재질·288광선접촉/흙풀가림·새지표/보행면·카메라·예외6판정이다. `goal --fault=contact|surface`는각접촉/지표판정에서만실패해야한다. max50mm는자체한도이며최종33.18mm·누락/가림0을측정했다. `run-arrival-dais-input.cjs after [--touch]`는기존실제키/터치7판정을전용fixture와출력폴더에서쓴다. `variants`는high/mid/low/min setter성공/현재값을확인하며최초잘못된potato검사는보존/제외했다.

`capture-arrival-dais.cjs after`는준비위치3카메라를before위치/회전/FOV에고정하고5소스/3자산의실제HTTP200해시를대조한다. 실제걷기여정과다르다. `run-arrival-dais-regression-gameplay.cjs suite`는기존11그룹156판정/독립3로컬브라우저이며학교LAN실기가아니다. `audit-arrival-dais.py`는실제Blender5판정,`check-arrival-dais-review.cjs`는1440/390폭12이미지·표시/링크검사다. `build-arrival-dais.cjs`는기존dist지문/절대경로/재분석지점을확인하고466canonical빌드,`archive-arrival-dais.cjs`는모든최종지문을묶는다. 완료영수증을덮어쓰지않으며단계의과거지문검사를이후모든수정의범용회귀로쓰지않는다. [범위·실패·남은시각격차](../reports/2026-10-26/ARRIVAL_DAIS.md).

## 채집물 렌더 제출 · 2026-10-26

`check-forest-render.cjs goal|after`는 소유 부모·정점/법선/UV/면/재질/그림자·원래 카메라64선택/실제광선·15고정 WebGL 비교·후보숨김 실제제출·호출·예외의7판정이다. `--fault=owner|camera|geometry|appearance|visibility|calls`는 각각 지정 판정 하나에서 실패해야 하고 `validate-forest-render-faults.cjs goal`이6결과를 묶는다. 최종 숨김 감사는 원래 source 부모로 대상18개를 정해 하나씩 실제로 비추고 켬의 제출>0→숨김0을 요구한다. 마지막 카메라를 그대로 둬 화면 밖0만 확인하던 이전 범위/검사기는 보존했다. after의 정상 검사는 Root의 실제 HTTP 모듈을 사용한다. `--extend`는 최초2고장 영수증에4개를 추가할 때만 허용하며 완료된6개를 반복 확장하지 않는다.

`check-forest-render-input.cjs goal|after`는4채집 종류의 실제 걷기/오답/정답 E·덫 미끼/포획/수거/상자 부모 움직임·기존 키 저장/실제reload·재생성14판정이다. 각 자리의 시작 위치는 준비하고 덫30초는1/60 게임 스텝으로 진행한다. 걷는 동안 재생성 타이머가 변하는 것을 오답 부작용으로 세지 않는다. 최초 타이머 비교/26.67초 한도 오류를 보존했고 실제 동작을 바꾼 것으로 보고하지 않는다.

`check-forest-render-variants.cjs goal|after`는4품질의 원래/병합 WebGL 픽셀·호출·진행 저장, 실제 세로/가로 터치 화면의 색 있는 세계/폭, 예외3판정이다. 루프를 멈춘 뒤 화면 크기를 바꾸므로 두 브라우저 프레임을 기다리고 다시 렌더한다. `preserveDrawingBuffer=false`에서는 발표 뒤 읽으면0일 수 있어 **같은 콜백의 실제 렌더 직후** 픽셀을 읽는다. 실제 캡처/첫30초timeout과 버퍼 관찰 오류도 별도 보존한다.

`capture-forest-render.cjs before|goal|after`는15준비 시점이며 실제 입력 여정과 다르다. target15는 외형 유지 목표로 복사한 최초 실제 사진이다. 최초goal은initial-preview에 보존했고 최종goal의2소스는 제품과 같다. 이전before/target을 현재 제품으로 덮어쓰지 않는다. `validate-forest-render-runtime.cjs`는 제품7·14·3·15사진·기존156검사를 순차 실행한다. 기존게임156은 `run-forest-render-gameplay.cjs suite`와 전용controls/coop fixture를 쓰며 격리된3로컬브라우저를 학교LAN/학생실기기로 세지 않는다.

`measure-forest-render.cjs [--preview] [--reverse] [--tablet]`는 각각16조건/30준비+120rAF다. 다른 빌드/검사/캡처 종료 후 순차 실행한다. 모든 전후 쌍의 몸/카메라는 같아야 하고 호출 차이는 허용한다. 프레임·JS 갱신/제출·기하 자원·논리 버퍼·GPU VRAM은 다른 수치다. 같은GPU 태블릿 모사와 실제 학교 기기도 구분한다.

`build-forest-render.cjs`는 기존dist 전체/manifest·절대경로/reparse를 확인한 뒤463canonical 파일로 재빌드한다. `archive-forest-render.cjs`는 설치463·기존461런타임/227자산·시안/제품2소스·15포즈·7/14/3판정·6지정고장·18후보 실제제출 전후·156회귀·80성능조건·46이미지·기본/빌드·HTTP를 묶는다. 현재 미완료 단계를 건너뛰어 통과시키지 않는다. 검증 임시/Node 캐시는 D명령 변수로 한정한다. [범위·비용·초기 검사 오류와 남은 목표](../reports/2026-10-26/FOREST_RENDER.md).

## 행성 원경·실제 관문 접근 · 2026-10-26

`check-world-horizon.cjs after`는 실제 원경 3개/계약, 나무 7그루의 목재/수관/몸 제거, 나머지 배치/색 동일성, 지형/경로/표면 서명, 잎의 카메라 목록, 지면 앵커, 24원거리 범위, GPU 바닥 소멸/근경 깊이, 숲 8시야/줄기 보존, 예외의 11판정이다. 고장은 위치 인자 `goal` 뒤에 `--break-collider`, `--break-fade`, `--break-anchor`, `--break-focus`, `--break-depth`, `--break-wood-fade` 중 하나를 붙인다. `validate-world-horizon-faults.cjs goal`은 6종이 각각 지정 판정에서 실패하는지 확인한다. 로딩 실패와 구분하며 실제 제품 소스/개인 저장을 변경하지 않는다.

`check-world-horizon-variants.cjs after`는 4품질의 모델/동일 구조/저장, 세로390×844·가로844×390의 6렌더, 새 GLB 404에서 원래960면 원경/60컨트롤러 보행, 예외의 4판정이다. `run-world-horizon-walk.cjs goal`은 여섯 실제 왕복/입퇴장·기둥/바위 접촉/점프·옛 바위 저장 복구 40판정이다. 시작 연구실 진행/마지막 구슬5개는 준비 상태이고 여섯 퍼즐 완주로 세지 않는다. `run-world-horizon-expedition.cjs after`는 실제 능선/도구 보상·가지/점프·저장/복원·약23m 활공의 16판정이다.

`validate-world-horizon-runtime.cjs`는 현재11·4판정, 24고정 캡처, 16실제 탐험, 기존 게임156판정을 순차 실행한다. 별도 교실 검사는 독립 로컬3브라우저이며 학교LAN/학생 실기기 검사가 아니다. `audit-world-horizon.py`는 저장 Blender의 편집18개/출력3개·바닥0·면/법선/색·원본/GLB/비충돌의 6판정이다. Blender 직접 호출에는 `--python-exit-code 1`을 붙인다.

`measure-world-horizon.cjs`·`--reverse`·`--tablet`은 각각16조건/30준비+120rAF다. rAF당 고정1/60 게임 갱신/렌더1회이며 다른 빌드/브라우저 작업 종료 뒤 순차 측정한다. 최초 PC 착륙 중간 정지59→30FPS 하락과 원인 미확인을 숨기지 않는다. 역순/같은GPU 모사는 전후 중간약30·낮음약60이며 학교 성능이 아니다. `study-world-horizon-cost.cjs`는 정지 화면의 별도16렌더 블록/4픽셀쌍이다. 제안은 시간 이득 불일치로 미채택했고 제품은 설치본과 같다.

`archive-world-horizon.cjs`는 설치462파일/정규화 빌드, 기존454런타임/225자산, 목표/제품7소스/실제 응답2자산, 24포즈, 완료 검사/지정 고장, 76이미지/전체18장, HTTP 해시를 묶는다. 게임 검사를 새로 실행하거나 제품을 바꾸지 않는 영수증이다. 과거 before/goal을 현재 제품으로 덮어쓰지 않는다. 출력 가드는 새 world-horizon 근거 폴더 밖의 과거 자료 쓰기를 거부한다. 검증 임시/TEMP/TMP/NODE_COMPILE_CACHE는 D전용 명령 변수를 사용한다. [정확한 범위·초기 실패·비용/격차](../reports/2026-10-26/WORLD_HORIZON.md).

## 행성 풀·지면 · 2026-10-26

`check-field-meadow.cjs --phase=after`는 실제 GLB/54면·바닥0/뿌리/법선, 지형/카펫 UV/극점, 실제 셰이더의 시간·합성 근접/고정 뿌리 표식,14개 색/경로 GPU표본,캐시256·고정 배치·G/네 화질·진행 저장/예외11판정이다. `check-field-meadow-poles.cjs after`는 극점/날짜변경선4GPU투영2판정이며1024×512의0.5텍셀을 기준으로 한다. `--fault`는 극점 분기를 실제로 제거해 해당 판정이 실패해야 한다.

`validate-field-meadow.cjs goal`은 보존한 시안에서6지정 고장(서명/뿌리/바람/캐시/상하 좌표/UV),실제404대체8·터치11판정을2개 브라우저 작업열로 확인한다. 극점 고장은 별도다. 출력 경로 가드는 이전 art/reports/src/assets/vendor에 쓰려 하면 중단하며, 첫 별칭 오류/이전 보조PNG2장 갱신 범위도 보고서에 남겼다. 기존156판정은 새 evidence 하위에서 첫 연결 뒤 실행했고, 출력 보정7판정은 별도 재실행했다. `gameplay-current.json`이 초기 실패와 현재 집계를 함께 구분한다.

`audit-field-meadow.py`는 저장 Blender를 다시 열어6판정, `run-field-meadow-expedition.cjs goal`은 실제 능선/보상·저장·활공/가지16판정이다. 범선 진행·신전 입장/이전 진행 일부는 준비하며 학생 실기기/LAN 완주로 세지 않는다. `capture-field-meadow.cjs after`는 준비한24시점이고 이전 before/goal을 현재 코드로 덮어쓰지 않는다.

`measure-field-meadow.cjs` 및 `--tablet`은 각각16조건의30워밍업/120rAF표본이다. 각 rAF에서 고정1/60 업데이트와 렌더1회를 실행한다. 빌드·다른 검증 브라우저가 끝난 뒤 순차 실행한다. 태블릿은 같은GPU의 화면/터치 모사이며 실제 기기FPS가 아니다. 첫 빌드 중첩 측정과 로드 타임아웃은 fragment-coordinate에 따로 보존했다.

`review-field-meadow.cjs`, `check-field-meadow-review.cjs`, `archive-field-meadow.cjs`로75이미지/두 폭·24포즈·5기하 지문·451기존 런타임/222기존 자산·459빌드와 현재 소스를 대조한다. 이미 설치된 버전의 이전 소스/원본/시안을 새 제품으로 다시 생성하지 않는다. [보고서와 한계](../reports/2026-10-26/FIELD_MEADOW.md).

새 브라우저 검증은 해당 명령 프로세스의 TEMP/TMP를 `D:\mumumetro\tmp\browser-validation`에 두고, Blender는 `tmp\blender-validation`을 사용한다. 전역 Windows TEMP와 실제 브라우저 프로필을 바꾸지 않는다. 표면 PNG의alpha는 경로 데이터라서RGB를 버리는 투명도 최적화/Canvas2D 참조값 추출을 적용하지 않는다.

## 같은 구도의 카메라 계산 · 2026-10-26

`camera-cost-fixture.cjs`는 이번453파일 기준의 변경 전 소스·시안·제품을 분리한다. 원작 실행이나 모델 변경이 아닌 계산 단계다. 이전 캡처는453개 실행 해시가 같은 것을 확인해 재사용했으며 새 플레이로 세지 않는다. 다음 제작 단계에서는 보존한 before/goal/after를 새 제품으로 덮어쓰지 않는다.

브라우저 도구는 개인 프로필 대신 격리 Headless Edge를 쓴다. 이 작업의 임시 파일은 현재 프로세스에서만 D드라이브로 지정한다. 전역 Windows 설정/자동 정리를 바꾸지 않는다.

```powershell
$env:AUDIT_NODE_MODULES=Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules'
$env:TEMP='D:\mumumetro\tmp\browser-validation'
$env:TMP=$env:TEMP
$env:CAMERA_COST_PHASE='after'
node tools/validate-camera-cost.cjs normal
node tools/validate-camera-cost.cjs faults
node tools/validate-camera-cost-gameplay.cjs
node tools/check-camera-cost-views.cjs after
```

정상 조회35판정은 고정 Three/기존 전체 조회·100,000광선·1,512축/면 경계·3,600변환·최근접1,500/인스턴스480·콜백 광선 변경·전체 점수20,000/비교 기준140,000을 대조한다. 예측 후보 생략은 최대 가능 점수로만 판정하고 승자16위치/몸9표본을 유지한다. `faults`의28종은 지정 판정 실패와 exit1이어야 하며 모듈/로딩 오류는 검출로 세지 않는다. 초기 고장 집계의 실패명 두 건을 바로잡은 기록은 보존한다.

`run-camera-cost-case.cjs views [--portrait|--landscape]`와 `check-camera-cost-views.cjs after`는5,556실제 컨트롤러 업데이트/30시점의 배우·카메라·회전·렌즈·장치 마스크와 기존56시야 판정을 확인한다. `--fault=pose|mask`는 비교 데이터의 위치/마스크 변조이며 실제 게임 고장과 구분한다. `validate-camera-cost-gameplay.cjs`는 기존 조작/운반/점프·저장·균형/분리/물/불·그림자 전당·시간→귀환/엔딩과3브라우저의156판정을 별도 경로에 쓴다. 초기 신전 입장/이전 진행 fixture와 공동 배치의 테스트 호출을 처음부터 모든 사당을 연속 플레이한 증거로 부르지 않는다.

`run-camera-cost-case.cjs measure [--portrait]`의30준비/120RAF와 `measure-camera-cost-cpu.cjs --out=cpu-repeat-name`의300준비/600CPU업데이트·전/시안/시안/전을 구분한다. 다른 브라우저 검사/Blender 작업이 끝난 뒤 단독 실행한다. CPU 도구는 기존 관찰을 덮어쓰지 않으므로 새 이름을 사용한다. 시제품의 물리적 위치/모델 호출은 제품과 같아야 한다. 전체 시간 개선과 실제 학교기기FPS는 입증되지 않았다.

`install-camera-cost.cjs`는 현재 실행 해시와 시안/성능/고장 근거를 확인하는 한 번의 설치 도구다. 재실행으로 기존 설치 영수증을 덮어쓰지 않는다. `review-camera-cost.cjs`·`check-camera-cost-review.cjs`·`archive-camera-cost.cjs`는90개 네이티브 사진/두 도면·두 폭과455빌드/449보존 파일/222자산을 대조한다. 당시 근거의 고정 해시 검사는 이후의 의도된 런타임 변경을 허용하는 범용 회귀 도구가 아니다. [범위·실험 실패·비용·남은 격차](../reports/2026-10-26/CAMERA_COST.md).

## 착륙 효과·귀환 표식 · 2026-10-26

`capture-landing-arrival.cjs before|goal|after`는 정면/측면/후면0.25/0.8/1.7초·먼 시점·최저 화질11사진이다. 연구실 완료/위치/시각을 준비하고 흰 전환을 숨긴 세계 VFX 비교다. 같은 프레임에서 실제 캐릭터만 렌더한 마스크·앞길3패치·먼 봉화 코어를 효과 켬/숨김으로 대조한다. `check-landing-arrival-views.cjs after`의5판정은 몸/길 평균 RGB 채널 차이10/255 이하와 먼 봉화4/255 이상을 자체 설계값으로 확인한다. 뒷시점의 앞길 표본0은 미측정이며 통과로 세지 않는다.

실제 구형 구현을 복원한 `capture-landing-arrival.cjs legacy` 뒤 `check-landing-arrival-views.cjs legacy`는 몸/길/봉화3판정에서 exit1이어야 한다. `dark`는 현재 봉화의 실제 visible을 끄며 먼 봉화1판정만 exit1이다. 브라우저/셰이더 오류나 다른 원인 실패는 고장 검출이 아니다. before/goal은 당시 소스와 시안으로 보존하며 뒤의 다른 기능 수정으로 덮어쓰지 않는다.

`check-landing-arrival-input.cjs [--touch]`는7판정: 네이티브 수첩/정지·점프/착지/입자 종료·판 밖 이동·컨트롤러 보행 귀환·E범선·개인 저장 재접속·예외다. 초기에 점프 높이0이 나왔고 명시적 캔버스 포커스 뒤 통과했지만 최초 정확한 원인은 확인하지 못했으므로 제품 입력을 고쳤다고 말하지 않는다.

`run-landing-expedition.cjs`는 현재 `check-adventure-landmarks.cjs`의16판정을 변경 없이 별도 근거로 실행한다. 이미 직접 입장으로 바뀐 물 입구에 옛 해빙을 요구하는 `check-expedition.cjs`를 이 단계의 완료 기준으로 쓰지 않는다. `measure-landing-arrival.cjs`의 정지120RAF/3조건은 다른 브라우저/Blender 검사 종료 뒤 단독으로 실행한다. `review-landing-arrival.cjs`·`check-landing-arrival-review.cjs`는42이미지/두 폭, `archive-landing-arrival.cjs`는 관련 단계의 소스/451빌드·449보존런타임/222자산과 시안/제품을 대조한다. [범위·초기 실패·비용·미완료](../reports/2026-10-26/LANDING_ARRIVAL.md).

## 분리 신전 석문·기록대 · 2026-10-26 확인

`check-sift-thresholds.cjs`, `check-sift-threshold-input.cjs`, `check-sift-threshold-shoulder.cjs`는 실제 삼각형/인스턴스 행렬·열림/닫힘·W/Space 접촉·통과/귀환·몸9표본과513문 주변/별도120회전을 확인한다. `check-sift-records.cjs [--touch]`는8기록대의 실제 읽기·단계 힌트·이동/시간 정지·운반 우선·카메라·저장23/24판정이다. `check-sift-record-resume.cjs`는 옛 소스에서 만든13위치(가장자리5포함)의 실제 탈출·0번 체 운반·역이관·새로고침32판정이다. 개인 저장으로 검사하지 않는다.

`validate-sift-installed.cjs`의 최종7개 관련 정상과 최초10개 중 공통 회귀4개, Blender 재열기/요청 실패/리뷰를 합한169판정이다. `validate-sift-thresholds.cjs faults`의9종 외에 Blender 실제 정점/복구 방향/가장자리 여백/좁은 받침4종을 지정 실패명과 exit1로 확인했다. `fallbacks`의 두 요청 차단은 기존 문/판 유지의 정상 경로다. 시간 기록 터치의 정상 집계는5이며 검사 범위를 과장해7로 세지 않는다.

`capture-sift-thresholds.cjs before|goal|after`는 고정16시점이고 실제 퍼즐 여정과 다르다. `run-sift-thresholds-case.cjs journey`는 실제 입력 여정이지만 행성→신전 입구 위치는 준비한다. `measure-sift-thresholds.cjs`는 정지 입구120RAF/3조건의 로컬 관찰로 학교 FPS가 아니다. `archive-sift-thresholds.cjs`는 해당 제작 단계의 소스/451빌드·220기존 자산·자체 시안/제품을 검증한다. 후속 런타임 변경 뒤에는 당시 근거로 보존하며 과거 before/goal을 새 제품으로 덮어쓰지 않는다. [범위·초기 실패·비용·가려진 작업 공간](../reports/2026-10-25/SIFT_THRESHOLDS.md).

## 균형 천장·채광·계기대 · 2026-10-25

`check-balance-observatory.cjs`는 천장18광선/분리/6개구부·접지/6몸·실제20셀·501유효 상태/표시·명판6극단·카메라/저장/한 그림자광12판정이다. `--fault=occlusion|fill|roof|apron`은 지정 판정에서 실패한다. `--fallback`은 구형 v07 부품으로 원래20막대가 유지되는3판정이다.

`check-balance-observatory-input.cjs`는 실제 E 상자0번/놓기·현재 눈금·기존 오른쪽 통로 왕복·120회전/9몸 표본·W 몸/Space 착지·정확한 부분 저장8판정이며 `--fault=camera`는 실제 가림으로 실패한다. `check-balance-observatory-resume.cjs`는 이전 위치 안전 복구/실제 탈출·역이관·위 실제 놓기 저장5판정이다. 개인 저장 대신 격리된 일관된 준비 상태를 쓴다.

`check-balance-observatory-light.cjs [--fault]`는 실제 채광창에 진단 덮개를 놓은 동일 렌더 대조3판정이다. `check-balance-observatory-parts.cjs [--fault]`는 기존15부품/재질2판정이고 Blender `audit-balance-observatory.py [-- --fault]`는 보호 원본2,323/이미지·판석324/폐합668/접지6판정이다. 고장 검사는 원본 Blender를 저장하지 않는다. 직접 Blender를 호출할 때도 --python-exit-code 1을 붙여 Python 실패가 종료 코드에 반영되게 한다.

`run-balance-observatory-case.cjs balance|counts|input|crate|records|touch|landscape|coop|portal-input`는 기존15/4/13/4/19/20/1/5/6판정을 별도 증거에 남긴다. 전체 여정은 실제 수첩/다이얼·보행·접시 높이 비교/배치·대화·귀환/밀봉·새로고침을 포함한다. 공동 실험은 독립3브라우저의 세 단계와 개인 보상/대화/저장 분리다. `portal-input`의 준비한 문 개방 왕복과 실제 전체 퍼즐 여정을 구분한다.

최초 정상 배치에서 접속 시작/문 주변 카메라가 실패한 기록을 보존했다. 검증한 카메라 보정 뒤 `validate-balance-observatory.cjs camera`로 영향 받는7개 검사군을 재검증하고, 전체 여정/공동 실험/문 주변 검사를 별도 재실행했다. `validate-balance-observatory.cjs faults --serial`은8개 고장이다. 타이머100ms 관찰은 기존 조건/한도를 유지하며 초기 지연 원인을 확정하지 않는다. `capture-balance-observatory.cjs goal|after`는16고정 시점의 최종 재생이며 최초 v07/시안/오류 자료는 보존한다. `review-balance-observatory.cjs`, `check-balance-observatory-review.cjs`, `archive-balance-observatory.cjs`가67이미지/두 화면 폭·소스/카메라/렌더·219기존자산/440런타임·447빌드를 대조한다. [비용/초기 실패/미확인 범위](../reports/2026-10-25/BALANCE_OBSERVATORY.md).

## 균형 문루·정적 기록대 · 2026-10-25

`check-balance-portals.cjs`는 실제3문루/90면 광선·마감/받침 분리·27닫힘 광선·문 시간·수납·18통과/21바닥 광선·표석·인스턴스 세계 정점·저장/예외12판정이다. `--fault=coplanar|gap|missing|seam|batch`는 보존한 초기 모델/실제 면 숨김/옛 폭/인스턴스5cm를 검출한다. `--fallback`은 새 문루 부품이 없는 구형 전체 모델의 문/벽 대체4판정이다. 로딩 실패와 구분한다.

`check-balance-portal-input.cjs`는 실제KeyW/Space·닫힌 문120업데이트 회전·준비한 열린 세 문 왕복·문 주변754업데이트의9몸 표본/화면과0.30m 연속 이동·예외6판정이다. `--fault=door-camera|device-camera`는 각 실제 회전/접근 가림 판정에서 실패한다. 문 개방은 이동 검사용 준비이며 실제 퍼즐은 별도15여정이다.

`check-balance-portal-resume.cjs`는 보존한 이전 소스에서 새 벽3위치의 **일관된 codec 준비 상태**를 만들고 새 버전의 안전 보정·실제 탈출·역이관10판정이다. 준비 상태를 퍼즐 플레이로 세지 않는다. 최초 진행 누락/일관되지 않은 완료 플래그의 검사 오류는 별도 보존하며 현재 개인 저장에는 접근하지 않는다.

`run-balance-portal-records.cjs [--touch]`는 기존19/20읽기·힌트/운반·몸/점프·회전·저장 판정을 유지한다. `landscape`는 실제 세계 픽셀1판정이다. `run-balance-portals-case.cjs balance|counts|input|crate|coop`는 실제 여정15/3·4·5문4/PC·터치13/상자4/3브라우저5판정이다. 기존 두 출구 가로 경로−10.8/−30.8은 새 수납 벽과 겹치므로 실제 빈 앞 통로−10/−30으로 돌며 모든 게임 판정을 유지한다.

`check-balance-portals-parts.cjs [--fault]`는 v06/v07의13재사용 부품2판정, Blender `audit-balance-portals.py`는 보호 원본3,049/이미지/판석324/폐합된 절단18/접지5판정이다. `validate-balance-portals.cjs normal|faults`로 독립 브라우저 두 작업열을 실행한다. 최종120정상/8지정 고장이며 최초 실패 배치와 준비 수정 후10개 이관 재검사를 함께 보존한다. 기본 source/save/audio도 포함해 실행하되 이 합계와 구분한다.

`capture-balance-portals.cjs goal|after`는 준비한19같은 시점의 재생이다. `before`는 이미 보존됐으므로 현재 제품으로 다시 덮어쓰지 않는다. 최종 재생은 원래 시안의 기하/카메라를 유지하고 카메라 등록 보정을 반영하며 소스 해시도 기록한다. `review-balance-portals.cjs`, `check-balance-portals-review.cjs`, `archive-balance-portals.cjs`가71이미지/두 화면 폭·시안/제품 카메라/렌더·기존218자산/438런타임·445빌드를 확인한다. [초기 오류·비용·남은 격차](../reports/2026-10-25/BALANCE_PORTALS.md). 학교 FPS·학생 재미·원작 실행·공개 배포 검증은 아니다.

## 균형 석조 벽과 읽는 기록대 · 2026-10-25

`check-balance-walls.cjs`는 실제 옛 사선210지점·질감 색공간/명도·그림자·기록대6개/몸24개/카메라·판석/저장/예외8판정이다. `--fault=old`는 실제 돌출 사선으로 실패해야 한다. `check-balance-wall-shadow.cjs`는 실제 동일 렌더의 자체 그림자/제품/그림자 없음3판정이며 `--fault`는 줄무늬 판정만 실패한다. `check-balance-walls-parts.cjs`는 v05/v06의13부품 비교2판정이고 `--fault`는 상자 폭 변경을 검출한다. Blender `audit-balance-walls.py`는 비벽/UV/이미지·높이/외곽·기존 판석6판정이다.

`check-balance-records.cjs`는 실제 보행/E 읽기·힌트 잠금/현재 단계·움직임/시간 정지·몸/점프·120업데이트 회전·상자0번 운반 우선·저장/읽음 상태·6기록대 접근19판정이다. `--touch`는 실제 버튼과 가로 배치20판정, `--fallback`은 요청 차단3판정이다. `--fault=shell|hint|carrying`은 해당 이름의 판정1개에서 실패해야 하며 로딩 실패를 검출로 세지 않는다. 먼 방 읽기 순회만 문을 열린 상태로 준비하고 실제 균형 여정은 별도로 실행한다.

`check-balance-record-resume.cjs`는 보존한 이전 소스에서 새 기록대 위치의 저장을 만들고 현재 복구/실제 걸어 나오기·선택/운반·이전 소스로 역이관5판정이다. `check-balance-record-landscape.cjs`는 UI 밖의 실제 세계 픽셀1판정이며 `--fault`는 보존한 빈 캡처에서 실패해야 한다. 촬영은 resize 뒤 두 브라우저 프레임을 기다린 후 실제 렌더한다. 단순 창 배치 통과로 세계 렌더를 대체하지 않는다.

`run-balance-walls-case.cjs balance|counts|input|crate|coop`는 기존 여정15/3·4·5문 통과4/PC·터치13/상자4/3브라우저5판정을 별도 증거에 기록한다. 정상 합계108/지정 고장7종이다. 학생 실기기 검사가 아니다.

`capture-balance-walls.cjs after`는 준비한18시점이며 원래 before/goal을 제품으로 재작성하지 않는다. `replay-before|replay-goal|replay-after`는 보존한 이전/시안/제품 소스와 카메라 up=(0,1,0)·쿼터니언까지 고정한 별도 재생이다. `probe-balance-walls-render.cjs`는 두 소스의417메시/환경/4렌더를 대조한다. `review-balance-walls.cjs`, `archive-balance-walls.cjs`로66장/두 폭·217기존 자산·444빌드를 확인한다. [초기 캡처 오류·비용·남은 차이](../reports/2026-10-25/BALANCE_WALLS.md).

## 균형 신전 판석과 그림자 · 2026-10-25

`node tools/check-balance-paving.cjs`는 실제 옛 원96/선36/복도4지점,256px 질감·평평한 바닥의 그림자 생성/수신·화질 변경·수호자 고리·저장/예외9판정이다. `--fault=old`는 옛 v04의 실제 돌출/지지 누락에서 실패해야 한다. 모델을 못 읽은 실패는 고장 검출로 세지 않는다. 거칠기는 Blender float32 정밀도 때문에1e−6 오차로 비교한다.

`check-balance-paving-shadow.cjs`는 실제 그림자 없는 동일 화면과 현재/옛 설정을 비교해 바닥 고주파 명암 감소·구조물 그림자 유지·예외3판정이다. `--fault`는 옛 필터/bias/바닥 그림자 생성을 복원하고 첫 판정만 실패해야 한다. 초기 단일 패치 통과에도 다른 시점에 줄무늬가 남았으므로12시점 육안 비교와 실제 바닥 생성/수신 검사를 함께 사용한다.

`check-balance-paving-model.cjs`는 구/신GLB의 재사용 비건축13부품을 실제 삼각형 표면 좌표·재질·경계로 비교한다. `--fault`는 새 상자 폭10% 변경을 검출해야 한다. `audit-balance-paving.py`는 Blender 원본을 독립적으로 다시 열어 비바닥 지문2,542개·324판석/기반 높이·복도 폭·내장 이미지6판정이다.

`run-balance-paving-case.cjs balance|counts|input|crate|coop`는 기존 실제 균형 여정15,3/4/5문 통과/복원4,PC/터치13,상자 접촉4,3브라우저 공동 실험5판정을 별도 증거 폴더에 남긴다. 옛 검사에서 고체 상자를 가로지르던 귀로는 이미 검증한 오른쪽 빈 통로를 사용하고 문/저장 판정은 유지한다. 정상 총61판정/지정 고장3종이다.

`capture-balance-paving.cjs after`는 문을 열린 상태로 준비한 건축12시점이다. 보존된 before/goal을 현재 제품으로 다시 만들지 않는다. `review-balance-paving.cjs`, `archive-balance-paving.cjs`로48장/두 폭·기존216자산·442빌드 해시를 대조한다. [초기 오류·비용·남은 벽/안내판 격차](../reports/2026-10-25/BALANCE_PAVING.md). 학교 기기/FPS/학생 재미 검사가 아니다.

## 균형·그림자·물의 보행 시야 · 2026-10-24

`node tools/probe-temple-camera.cjs after`는 세 첫 작업 공간까지 실제 이동/회전하고9요청 시점도 기록한다. `check-temple-camera.cjs after`가 몸9광선·연속 카메라0.30m·도착/예외7항목을 확인한다. 초기 배치/그림자 실패 복귀를 연속 이동과 분리한다. 독립 환경 광선은 주인공 자신/장착 소품을 제외하고 현재 보이는 메시를 매 프레임 갱신한다.

`probe-temple-camera.cjs fault-registration|fault-follow` 뒤 같은 인자의 `check-temple-camera.cjs`를 실행하면 각각 몸 시야2판정/시야·경로5판정이 실패해야 한다. `check-temple-camera-input.cjs`는 실제 PC E/W/마우스/Space와 터치 E/조이스틱/시점, 운반 상자 제외/내려놓기 복구/저장13판정이다. `check-balance-crate-contact.cjs`는 실제 상자 앞 막힘·상자 위 점프/발 높이·높이0 저장 재개/보행4판정이며, `--fault-body`는 첫 막힘 판정에서 실패해야 한다. native 입력 검사는 내려놓은 뒤9몸 표본의 환경 가림/화면 내 위치도 확인한다. 가로 resize 뒤 두 브라우저 프레임을 기다려 렌더하고 실제 캡처 픽셀로 빈 화면을 검출한다. 보존된 before/goal을 제품 설정으로 덮어쓰지 않는다.

`run-temple-camera-case.cjs balance|shadow|water|safety|moon|chronicle|separation`는 기존 어댑터와 판정을 별도 증거 폴더로 실행한다. `check-temple-camera-coop.cjs`는 임시 로컬 서버에서3브라우저의 공동 배치·개인 기록 분리를 확인한다. 관련116정상/3고장이며 물리적 학생 기기/FPS 검사가 아니다.

`probe-temple-camera.cjs replay-before|replay-after`는 보존한 이전 소스/제품 소스의 실제 입력을 재생해 같은 업데이트에 캔버스를 저장한다. `review-temple-camera.cjs`, `archive-temple-camera.cjs`로42이미지·기존216자산·441빌드를 대조한다. [원인·검사 초기 오류·비용과 남은 차이](../reports/2026-10-24/TEMPLE_CAMERA.md).

## 불 신전 바닥 접합 · 2026-10-24

`node tools/check-fire-junctions.cjs`는 실제 v04 GLB26메시의176개 광선으로 보행면 중복·지지 높이·저장·예외4항목을 확인한다. `--fault=old`는 기존 v03을 넣어46개 중복, `--fault=void`는 오른쪽 바닥을 내려70개 지지 오류를 검출해야 한다. 모델 누락/예외 실패는 검출로 세지 않는다.

`check-fire-junction-walk.cjs`는 입구부터 실제 컨트롤러 입력으로 양쪽 각6회 왕복·이동 점프를5항목으로 확인한다. `check-fire-junction-camera.cjs`는 기존10카메라 판정을 v04 실제 메시까지 포함해 별도 폴더에 기록한다. `run-fire-junctions-case.cjs adventure`는 기존 불 신전27입력 판정을 유지한다. 독립 `audit-fire-junctions.py`의9항목 포함55정상/2고장이다. 업데이트 수를 FPS로 부르지 않는다.

`capture-fire-junctions.cjs after`는 같은9고정 카메라를 기록한다. 제품 연결 전 before/goal을 현재 상태로 다시 만들지 않는다. `review-fire-junctions.cjs`, `archive-fire-junctions.cjs`는36이미지·31기존자산 해시·441빌드를 대조한다. [원인·초기 실패·비용·남은 차이](../reports/2026-10-24/FIRE_JUNCTIONS.md).

## 불 신전 기둥/카메라 · 2026-10-24

`node tools/check-fire-camera.cjs`는 입구부터 실제 걷기·연속 회전·운반/점프의 실제 GLB 시야, 저장/재획득, 마우스·키보드·터치10항목을 확인한다. `--fault=framing`은 원래 가림, `--fault=follow`는 경로 튐을 검출해야 한다. 집중 구간365/300/216프레임에서 몸9광선과 이동량을 매 프레임 센다. 학교 FPS 검사가 아니다.

`node tools/run-fire-camera-case.cjs adventure`는 기존 불 신전 입력27항목, `check-fire-camera-other-room.cjs`는 기존 그림자 전당45프레임 이동 검사를 다른 폴더에 기록한다. `measure-fire-camera-journey.cjs`는 같은 불 신전 여정의 각game.step 직전/직후 카메라 이동과 긴급 상태를 관찰한다. 촬영용 ft.view의 외부 위치 재설정을 업데이트 이동으로 세지 않는다. 전체5,998업데이트 관찰과 집중 GLB 몸 시야 검사 범위를 구분한다.

`probe-fire-camera.cjs before|goal|after`는 같은 보행/요청 시점을 비교하며 보정 후 실제 카메라 위치는 달라진다. before는 보존한 FireTrial 소스로 재현한다. `review-fire-camera.cjs`, `archive-fire-camera.cjs`로16이미지·31자산 해시·439빌드를 확인한다. [원인·초기 실패·비용·남은 차이](../reports/2026-10-24/FIRE_CAMERA.md).

## 불 신전 석조 벽 · 2026-10-24

`node tools/check-fire-masonry.cjs`는27개 벽 양면의 짝/홀수 단을108광선으로 읽고 실제 줄눈 후퇴·4종 질감/기본 정점색·저장/배경·브라우저 예외4항목을 검사한다. `--fault=layout`은 주조실을 기존 모델로, `--fault=color`는 정점색을 흰색으로 바꾸며 각각 해당 검사에서 실패해야 한다. 벽 앞 장식은 검사에서 제외하고 모델 미검출 실패는 인정하지 않는다.

`node tools/run-fire-masonry-case.cjs adventure`는 기존 자동 입력 여정27항목, `migration`은 구형 저장21항목을 별도 evidence/fire-masonry에 남긴다. `audit-fire-masonry.py`는 저장된 Blender 원본을 다시 열어27벽/1,017돌의 간격·엇갈림과 바닥 높이를 검증한다. `capture-fire-masonry.cjs before|goal|after`는 같은11시점을 기록한다. before는 보존한 이전 GLB를 재현하며, 제품 연결 후 과거 goal을 새 촬영처럼 덮어쓰지 않는다. `review-fire-masonry.cjs`, `archive-fire-masonry.cjs`로39이미지·기존27자산 해시·438파일 빌드를 확인한다. [실패 정정·비용·한계](../reports/2026-10-24/FIRE_MASONRY.md).

## 불 신전 칼데라 · 2026-10-24

`node tools/check-fire-atmosphere.cjs`는 메인 배경/안개 전달, 실제9절벽 경계, 아래 지형 높이/셰이더, 저장, 화질 전환/중복 설치, 예외6항목을 검사한다. `--fault=fog`, `--fault=bounds`는 해당 검사1개에서 실패해야 한다. `--fallback`은 절벽 요청을 차단하며 부분 배치를 남기지 않는5항목을 확인한다.

`node tools/run-fire-atmosphere-case.cjs adventure`는 기존 실제 입력27항목을 별도 증거 폴더에 남긴다. `layout-fire-caldera.py`는 Blender 편집 배치와 goal의 실제 정점 경계를 비교한다. `capture-fire-atmosphere.cjs before|goal|after`는 같은6시점을 기록하며 before는 저장한 이전 FireTrial/FireAdventure 소스로 재현한다. 제품 연결 후 goal은 기존 시안을 소급 수정하지 않도록 보존한다. `review-fire-atmosphere.cjs`, `archive-fire-atmosphere.cjs`로23이미지·38정상/2고장·434빌드 해시를 확인한다. [범위·실패·비용](../reports/2026-10-24/FIRE_ATMOSPHERE.md).

## 불 신전 판석 · 2026-10-24

`node tools/check-fire-paving.cjs`는 바닥 위 8cm에서 아래로 쏜 광장/전당 각12개 광선, 실제 보행 높이, 텍스처와 저장을 검사한다. `--fault=hub`, `--fault=sanctum`은 보존된 v01 모델로 바꾸며 해당 표면 검사에서 실패해야 한다. 노드 이름이 달라 모델을 찾지 못한 실패는 검출로 세지 않는다. 아카이브에서 각 고장 광선의 유효 높이와 돌출을 확인한다.

`node tools/run-fire-paving-case.cjs adventure`는 기존 실제 입력 여정27항목을 새 evidence/fire-paving/adventure에 기록한다. `audit-fire-paving.py`는 Blender에서 새 편집 원본의 판석/기반 높이와 장식 잔재를 측정한다. `capture-fire-paving.cjs before|goal|after`는 보존된 v01/새 art 모델/제품 모델을 같은6시점으로 촬영한다. 위치 준비 비교와 실제 입력 여정을 구분한다. `review-fire-paving.cjs`, `archive-fire-paving.cjs`로23이미지·고장검출·432파일 빌드 해시를 확인한다. [원인·초기 실패·비용과 한계](../reports/2026-10-24/FIRE_PAVING.md).

## 물 신전 표면 · 2026-10-24

`node tools/check-water-surface.cjs`는 보행면/받침 간격·팔찌 장식·장면별 그림자·저장·브라우저 오류 5항목을 확인한다. `--fault=floor`, `--fault=inset`, `--fault=shadow`는 각각 해당 항목에서 실패해야 한다. 사용자의 저장과 분리된 브라우저를 사용한다.

기존 실제 입력 검사는 `node tools/run-water-devices-case.cjs check-water-adventure.cjs reports/2026-10-24/evidence/water-surface/journey`와 `node tools/run-water-devices-case.cjs check-water-adventure-safety.cjs reports/2026-10-24/evidence/water-surface/safety`로 실행한다. 정상 총45항목이며 신전 진입 상태는 준비한다.

`capture-water-surface.cjs after`, `review-water-surface.cjs`, `archive-water-surface.cjs`로 세 카메라·17장/전체목록18장·430파일 빌드 해시를 확인한다. 아카이브 검사는 현 시점 빌드와 해당 증거에 대한 검사다. 현재 제품이 v02이므로 보존된 before/geometry-goal을 다시 생성해 이전 시안처럼 취급하지 않는다. [진단·비용·남은 차이](../reports/2026-10-24/WATER_SURFACE.md).

## 별의 기억 수호자 v02 · 2026-10-24

`run-chronicle-guardian-v02.cjs art`는 기존 봉인·저장·144카메라7판정을 유지하고 실제 버전/색/텍스처/삼각형4판정을 추가한다. `art --fallback`은 v02 요청을 차단해 원본 v01의 동작9판정을 확인한다. `art --break-texture`, `art --break-seals`는 지정 판정에서 실패해야 한다. normalScale은 고정 GLTFLoader의 미분 접선 처리에 따라(+.2,−.2)다. 초기 검사 가정 오류는 보존했다.

`run-chronicle-guardian-v02.cjs journey`는 기존 실제 입력 여정14판정을 새 증거 폴더에 기록한다. `audit-chronicle-guardian-v02.py`는 Blender에서 저장 원본을 독립적으로 열어6판정한다. 총40정상/2고장이다. `capture-chronicle-guardian-v02.cjs after`, `review-chronicle-guardian-v02.cjs`, `archive-chronicle-guardian-v02.cjs`로5카메라/20장/426빌드 해시를 확인한다. 현재 제품이 v02이므로 보존된 before/goal은 다시 생성하지 않는다. [검증 범위·실패·한계](../reports/2026-10-24/CHRONICLE_GUARDIAN_V02.md).

## 기억의 구슬·헌납 장치 · 2026-10-24

`check-sanctum-offerings.cjs`는 접지/문양/옛 면 제거/인스턴스/실제 이동·점프·집기·오답·헌납·되가져오기·복원14판정이다. `--fault=legacy|contact|signal`은 옛 면 재표시/구슬 부상/성공 신호 오류를 검출한다. `--fallback`은 실제 요청 차단3판정이다. `check-sanctum-offerings-touch.cjs`는 실제 터치 조이스틱·수첩·헌납과 두 폭7판정이다. `check-sanctum-offerings-compat.cjs`는 같은 씨앗의 이전 등록 경로와 현재 모델 사이 저장/운반4판정이며 준비 상태는 직접 생성한다.

`check-sanctum-offerings-records.cjs`와 `run-sanctum-offerings-journey.cjs`는 새 받침 사이 x1.1 통로를 실제 걸어 기존 읽기15/완주14판정을 유지한다. 저장7은 별도 폴더에 출력한다. 총64판정/지정3고장이다. `capture-sanctum-offerings.cjs after`는5카메라, `review-sanctum-offerings.cjs`는20장/두 폭, `archive-sanctum-offerings.cjs`는 고장·카메라·425빌드 해시를 확인한다. before/goal은 현재 코드로 재생성하지 않는다. [초기 수정과 비용](../reports/2026-10-24/SANCTUM_OFFERINGS.md).

## 기억의 전당 기록대 · 2026-10-24

`check-sanctum-records.cjs`는 실제 이동/읽기/잠긴 힌트/점프/운반 우선/저장/헌납15판정, `--fallback`은 요청 차단3판정입니다. `--fault=shell|floor|carrying`은 옛 판/바닥선 재노출과 운반 우선 해제를 검출합니다. `check-sanctum-records-touch.cjs`는 두 폭 실제 탭5판정입니다. 첫 세 문을 연 준비와 실제 입력 구간을 구분합니다. 저장 시각 상태는 import 직후, 운반 포즈는 실제 프레임의 표현 단계 뒤에 비교합니다.

기존 기록대13/터치5/완주14/저장7 포함62판정을 별도 증거에 기록했습니다. `capture-sanctum-records.cjs after`는5시점, `review-sanctum-records.cjs`는20장/두 폭, `archive-sanctum-records.cjs`는 지정3고장·카메라·422빌드 해시를 확인합니다. 현재 코드로 보존 before/goal을 재생성하지 않습니다. [초기 잘못된 가정과 범위](../reports/2026-10-24/SANCTUM_RECORDS.md).

## 작업실 그림자·반복 렌더 · 2026-10-24

`check-archive-render.cjs`는 공유기하/60방향 조회·실제 호출/픽셀·그림자 차분·네 화질을 렌더한 뒤 복귀8판정이다. `--fault=instance|filter|cache`는 인스턴스1m 이동·옛 필터·재질 갱신 생략을 검출한다. 같은 세션에서 렌더 설정을 실제로 바꾸며, shader를 갱신해야 픽셀 비교가 유효하다. 묶음은 화면 밖 조각을 추가 처리할 수 있으므로 모든 시점의 삼각형 수 동일을 가정하지 않는다.

`run-archive-render-case.cjs play|touch|light|journey`와 저장 검사의 별도 출력으로 총57판정을 확인했다. `capture-archive-render.cjs before|goal|after`의 보존 before/goal을 현재 코드로 덮어쓰지 않는다. `review-archive-render.cjs`는19장/두폭, `archive-archive-render.cjs`는3고장·카메라·이전GLB/Blender·현재422파일 해시를 대조한다. [측정 범위·초기 실패·한계](../reports/2026-10-24/ARCHIVE_RENDER.md).

## 다섯 기록 작업실 · 2026-10-24

`check-archive-hall.cjs`는 실제 이동/E·회전·수첩 표지·선택 이름·충돌/점프·오답/정답·저장/재시작14판정이다. `--fault=old|answers|motion|label`은 옛 면·정답 수 노출·회전 중단·이름판 가림을 각각 검출한다. `--fallback`은 모델 요청 차단3판정이다. `check-archive-hall-touch.cjs`는 실제 탭·조이스틱·수첩·두 폭7판정이다. 앞 두 방 완료 준비와 실제 조작 구간을 구분한다.

`run-archive-hall-journey.cjs`는 새 몸 충돌에 맞춘 접근/경유점으로 기존14판정을 유지한다. 기존 저장7/석문12를 별도 출력해 총57판정을 확인했다. `capture-archive-hall.cjs after`는5시점이며 before를 덮어쓰지 않는다. `review-archive-hall.cjs`는19장/두폭, `archive-archive-hall.cjs`는 지정4고장·카메라·빌드 해시를 대조한다. [초기 이름판 수정·비용·한계](../reports/2026-10-24/ARCHIVE_HALL.md).

## 갱도 기록대와 양개 석문 · 2026-10-24

`check-shaft-entry.cjs`는 기록 접근/잠긴 힌트·닫힌 문·개방 중 통과·역방향 점프/카메라·저장/재시작12판정이다. `--fault=veil|body`는 옛 면 재노출/몸 충돌 어긋남을 검출한다. `--fallback`은 실제 GLB 요청 차단3판정이다. `check-shaft-entry-touch.cjs`는 두 화면에서 실제 탭으로 읽고 닫기, 실제 조이스틱으로 문을 여는 통과 등6판정이다. 집중 검사의 앞방 완료/접근 위치 준비와 실제 이동 구간을 구분한다.

기존 여정14/저장7은 `run-chronicle-view-case.cjs`의 별도 출력으로 확인한다. `capture-shaft-entry.cjs after`는5시점과 실제 인스턴스·재질·기하·충돌 수를 기록한다. before는 덮어쓰지 않는다. `review-shaft-entry.cjs`는20이미지/두폭, `archive-shaft-entry.cjs`는42정상/2고장·목표 카메라·419빌드 해시를 확인한다. [초기 받침/홈 수정과 한계](../reports/2026-10-24/SHAFT_ENTRY.md).

## 낙석 갱도 v02 · 2026-10-24

`check-chronicle-shaft-v02.cjs`는 접지·천장 면 분리·예고/낙하·저장 복원·입력 회피/피격/점프/완료12판정이다. `--fault=warning|hit`은 예고 크기와 피격 복귀 연결을 각각 끊는다. `--fallback`은 실제 GLB 요청을 차단해3판정을 수행한다. `check-chronicle-shaft-touch.cjs`는 실제 터치 조이스틱과 두 화면5판정이다. 단일 낙석 검사는 생성 위치를 준비하며, 연속 생성 통과는 기존 여정 검사로 별도 확인한다.

`run-chronicle-shaft-case.cjs play|touch`는 기존 첫 방 검사를 이번 증거 폴더로 보낸다. `run-chronicle-view-case.cjs`로 여정14/저장7도 별도 출력한다. `capture-chronicle-shaft-v02.cjs after`는 다섯 고정 시점이며 before는 덮어쓰지 않는다. `review-chronicle-shaft-v02.cjs`는21이미지/두폭, `archive-chronicle-shaft-v02.cjs`는66정상·2지정고장·카메라·빌드 해시를 확인한다. 정면 가림과 초기 천장 겹침은 [보고서](../reports/2026-10-24/CHRONICLE_SHAFT_V02.md)에 명시한다.

## 시간 신전 주변 · 2026-10-24

`check-strata-surround.cjs`는 원경/난간·기존 읽기/운반19판정이다. `--fault=old-rock`은 옛 원경 재표시를 검출하고 `--fallback`은 실제 GLB 요청 차단 후 기존 배경/집기/저장3판정을 확인한다. `run-strata-surround-case.cjs play|touch`와 기존 여정/저장 래퍼로 합계68판정을 별도 폴더에 기록했다.

`capture-strata-surround.cjs after`는 입구/첫 방/전당11시점이다. before는 덮어쓰지 않는다. goal은 자동 런타임 등록을 제외한 임시 미리보기다. `review-strata-surround.cjs`는34이미지/두폭, `archive-strata-surround.cjs`는 카메라/검사/현재 빌드를 대조한다. [초기 실패와 범위](../reports/2026-10-24/STRATA_SURROUND.md).

## 낮은 기록대 · 2026-10-24

`check-strata-records.cjs`는 접근/읽기·잠긴 힌트·운반/점프·복원13판정, `--fallback`은3판정이다. `--fault=shell|hint`는 옛 판 노출/잠긴 내용 노출을 각각 검출한다. `check-strata-records-touch.cjs`는 테스트 입력으로 접근한 뒤 실제 탭·두 화면5판정이다. `run-strata-records-case.cjs play|touch`와 `run-chronicle-view-case.cjs`의 별도 출력으로 기존 퍼즐/엔딩/저장을 확인한다.

`capture-strata-records.cjs after`와 `review-strata-records.cjs`, `archive-strata-records.cjs`는 실제 화면·22장 갤러리·빌드를 대조한다. 보존된 before/goal은 덮어쓰지 않는다. [검사 가정 정정과 범위](../reports/2026-10-24/STRATA_RECORDS.md).

## 시간 신전 조명 · 2026-10-24

`capture-chronicle-light.cjs before|goal|after`는 첫 방 5시점과 전당 3시점을 기록한다. `goal`은 제작 전 임시 브라우저 설정으로 만든 조명 시안이다. 보존된 before/goal을 현재 제품 설정으로 다시 생성하지 않는다. `check-chronicle-light.cjs`는 광원/안개, 네 화질과 다른 장면의 기본값, 실제 슬롯 픽셀의 줄무늬, 바닥 그림자의 유무 차이, 차단막 재시작을 확인한다. `--fault=acne`는 옛 bias로 되돌려 지정 픽셀 검사가 실패하는지 확인한다. 이는 지정 평면 회귀 검사이며 전 공간 미술 판정이 아니다.

`run-chronicle-light-case.cjs play|touch`는 기존 입력 검사의 판정을 유지하고 출력만 별도 폴더에 기록한다. 엔딩/여섯 방 저장은 `run-chronicle-view-case.cjs`로 별도 실행한다. `review-chronicle-light.cjs`는 25이미지/PC·휴대폰 너비를 확인하고 `archive-chronicle-light.cjs`는 현재 결과·8카메라·원본/빌드 해시와 재사용 자산 보존을 대조한다. [검사 범위와 초기 실패](../reports/2026-10-24/CHRONICLE_LIGHT.md).

## 임시 선·표석 교정 · 2026-10-24

`check-strata-inlays.cjs`는 기존 석문 입력 검사에 옛 표시 39메시 숨김·서로 다른 네 번호·접지·석재 재질 검사를 더해 17판정을 수행한다. `--fault=lines`와 `--fault=number`는 각각 선 재표시·중복 숫자를 잡는지 확인한다. `run-strata-inlays-case.cjs touch|fallback`은 터치 8판정/실제 모델 요청 차단 대체 동작 4판정을 실행한다. `run-chronicle-view-case.cjs`로 엔딩 여정 14판정·여섯 방 저장 7판정을 별도 출력에 보관한다.

`capture-strata-inlays.cjs after`는 준비된 다섯 시점과 원래 문 장식의 행렬/충돌 제거를 기록한다. `before`는 제작 전 자료이므로 덮어쓰지 않는다. `review-strata-inlays.cjs`는 16이미지·두 화면 폭을 확인하며, `archive-strata-inlays.cjs`는 검사 결과·같은 카메라·현재 빌드 해시·기존 석문 원본 보존을 대조한다. [현재 결과와 제한](../reports/2026-10-24/STRATA_INLAYS.md). 이 검사는 그림의 아름다움이나 학교 기기 성능을 판정하지 않는다.

## 지층 석문 · 2026-10-24

`check-strata-portal.cjs`는 실제 달리기·점프·네 화석 운반·개방 통과/왕복 착지·기둥 충돌·저장 복원/재시작·이전 겹침 위치 13판정이다. `--fault=collision|visual`은 각각 닫힌 벽의 몸 충돌이나 화면 상승을 끊어 지정 실패를 확인한다. `--fallback`은 실제 새 GLB 요청을 차단하고 원래 돌판의 표시·몸/카메라·운반/통과·저장 12판정을 수행한다.

`run-chronicle-portal-case.cjs check-chronicle-evidence.cjs`는 이전 화석 검사 출력을 새 폴더로 보내고, 짧은 벽 틀 교체에 맞춰 코어 카메라4개와 새 문 카메라18개/고정 충돌9개를 요구한다. 나머지 형태/접지/실제 운반·오답·점프·구형 저장 판정은 유지한다. `check-chronicle-evidence-touch.cjs`를 같은 래퍼로 실행하면 기존 모바일6판정 뒤, 준비된 마지막 운반 위치에서 실제 탭·조이스틱 통과2판정을 추가한다. 터치 전체 퍼즐 완주로 해석하지 않는다. 시간 신전→엔딩14·여섯 방 저장7은 기존 `run-chronicle-view-case.cjs`의 별도 출력으로 실행한다.

`capture-chronicle-portal.cjs after`는 준비된 닫힘/열림의 같은6카메라와 실제 모델 인스턴스/재질/기하·전체 패스 호출을 기록한다. `before`와 Blender 목표는 제작 전 자료로 보존한다. `review-chronicle-portal.cjs`는21이미지와1280/390너비를 확인하고, `archive-chronicle-portal.cjs`는66정상/2고장·405원본/빌드 해시와 모델/기존 전당 원본을 확인해 보고서를 쓴다. [범위·초기 검사 오류·남은 차이](../reports/2026-10-24/CHRONICLE_PORTAL.md).

## 화석 관찰 장치 · 2026-10-24

`check-chronicle-evidence.cjs`는 현재 첫 방 모델 대응·접지·충돌·실제 점프/운반/오답 회수·구형 저장 12판정이다. `--fault=identity|ground`는 실제 모델을 바꾸거나 띄워 지정 assertion의 실패를 확인한다. 구형 저장 비교는 미술 등록을 제외한 이전 구조로 별도 방을 만들고, 양쪽 드릴 방향/운반/오답 필드를 복원한다. 개인 저장을 사용하지 않는다.

`check-chronicle-evidence-touch.cjs`는 실제 CDP 조이스틱으로 입구에서 표본까지 이동하고 실제 집기/꽂기 버튼과 세로/가로 HUD 6판정을 수행한다. 꽂는 위치만 준비하므로 모바일 전체 완주로 해석하지 않는다. `check-chronicle-evidence-fallback.cjs`는 모델 다운로드 차단 후 원형/실제 집기/저장 4판정이다. 기존 시간 신전 완주14·여섯 방 저장7은 `run-chronicle-view-case.cjs`의 별도 출력 폴더를 사용한다.

`capture-chronicle-evidence.cjs after|baseline-cost`는 같은 다섯 준비 카메라와 전체 렌더 패스 누적 비용을 기록한다. 기존 `before`와 `goal`은 제작 전 기록이므로 덮어쓰지 않는다. 초기 before의 calls=1은 마지막 후처리만 센 값으로 비용 근거에서 제외한다. `review-chronicle-evidence.cjs`는 Blender와 같은 세 카메라의 웹 모델 및 21장 갤러리를 확인한다. `archive-chronicle-evidence.cjs`는 기본 빌드 뒤 43정상·2고장·402입력/배포해시·기존 전당 원본 불변을 묶는다. `finish-chronicle-evidence.cjs`는 지정 고장·저장 회귀·비용/최종 캡처·갤러리를 순차 실행하며 실제 이동 검사는 별도다. [검증/초기 준비 오류/남은 공간 문제](../reports/2026-10-24/CHRONICLE_EVIDENCE.md).

## 좁은 조망·후면 조회 · 2026-10-24

`check-chronicle-framing.cjs`는 실제 터치 드래그로390×844/360×640/844×390의 조망/복귀·배우 발·얼굴/HUD·필수 버튼,3회 가로 스와이프·귀환 상태와 원래Mesh 조회114방향/318교차를 확인하는16판정이다. `--fault=aspect|facing|tree`는 각각 좁은 조망·회전 복귀·조회 결과를 실제 훼손하며 별도파일로 기록한다. `run-chronicle-framing-regressions.cjs view|existing|faults`는 기존작업시야9·회귀42·지정3고장을 검증한다. 원래쿼리는 `Mesh.prototype.raycast.call`로 독립 호출하며 입력 준비에는 수첩 보유를 포함한다.

`capture-chronicle-framing.cjs after|accelerated-baseline`은 고정seed와3동기갱신의6시점이다. accelerated-baseline은 이전3소스의 카메라를 유지하고 새삼각형조회만 적용한다. before/goal은 구현 전에 만든 자료이므로 현재소스로 덮어쓰지 않는다. resize뒤2RAF를 기다리고 실제aspect/GL상태를 확인한다. 초기120회후면지연·빈resize캡처·수첩없는준비오류는 따로 남긴다. CPU3표본은FPS가 아니다.

`build-chronicle-framing-review.cjs`/`check-chronicle-framing-review.cjs`는21이미지·6목표카메라·6가속대조카메라·두화면링크/가로넘침을 확인한다. `archive-chronicle-framing.cjs`는399원본/빌드해시·6런타임차이·원본/모델불변·67정상/3고장·그림자45프레임을 묶는다. [범위와 남은2가림](../reports/2026-10-24/CHRONICLE_FRAMING.md).

## 시간의 전당 작업 시야 · 2026-10-24

`check-chronicle-view.cjs`는 실제 휠/드래그·W/Space/E 운반, 준비된48시점의 독립9점 가림과 기본 크기/선택 조망9판정이다. `--fault=fill`, `--fault=profile`, `--fault=subject`로 고장을 주입한다. fill/profile/subject를 실제 삭제·변경한 지정 실패와 종료1을 확인했다. `check-chronicle-view-touch.cjs`는390×844/844×390의 실제 CDP 터치 조망/복귀·이동영역 비침범7판정이다. `run-chronicle-view-regressions.cjs`는 기존5그룹42판정의 별도 출력이며 전신 구도만 선택 조망으로 명시적으로 바꾼다. 제단 접근은 고체 바깥1.55m,교실은 기존 선택받침대 우회 경로를 사용한다. 개인 저장은 격리한다.

`capture-chronicle-view.cjs after`와 `capture-chronicle-view-context.cjs before/after`는7현재장면과앞세방3고정쌍을 만든다. 최초 before/goal은 구현 전 보존 자료이며 현재 코드로 무작정 재생성하지 않는다. `build-chronicle-view-review.cjs`/`check-chronicle-view-review.cjs`는33이미지·카메라/입력 대응·실제 목표 밝기·1280/390링크와가로넘침을 확인한다. 혼합 석재/하늘 영역의 근거 없는10%증가 기준을 제거하고 원래영역/수치를 유지했다.

`measure-chronicle-view.cjs`는 현재 네 조건의30준비+120RAF로,비교성능 향상이나학교기기 검사가 아니다. `archive-chronicle-view.cjs`는 build-web 뒤399원본/배포해시·6런타임차이·이전Blender/GLB불변·58판정/3고장·보완검사를 묶는다. 생성dist정리후 재감사하려면 빌드가 필요하다. [실제 범위/실패/남은 격차](../reports/2026-10-24/CHRONICLE_VIEW.md).

## 시간의 마지막 회랑 · 2026-10-24

`node tools/check-chronicle-court.cjs`는 새 전당/바닥·제단 삼각형과 발 높이, 독립 카메라 조회8광선, 실제 보행/점프, 새 컨트롤러의 옛 시각/체크포인트 복원, 새 표면 앞72카메라·오류의8판정이다. `run-chronicle-court-focused.cjs`는 정상 근거를 확인한 뒤 model/floor/camera/body/restore의5지정 실패와 exit1을 확인한다. `check-chronicle-court-touch.cjs`는 실제 터치 E 들기/바치기와 두 화면의 필수4HUD/오류6판정이며 `--break-action`으로 이벤트 없는 E 버튼을 검출한다.

`run-chronicle-court-regressions.cjs`/`run-chronicle-court-case.cjs`는 기존 수호자7·세 구간부터 소포까지 실제14·여섯 방 저장7을 별도 출력으로 실행한다. 새 전당 로드를 필수로 하고 제단의 접근점만 고체 바깥1.55m로 조정한다. 최초 래퍼 선언 오류와 응답하지 않은 저장 페이지는 보존했다. 후자는 해당 검사 브라우저를 닫아 실패를 남긴 뒤 저장 검사만 단독 실행했고7개가 통과했다. 전체 Goal/학교기기/모바일 완주로 세지 않는다.

`build-chronicle-court-blueprint.cjs`, `build-chronicle-court.py`는 도면/편집 원본/웹 복사본과 같은 카메라 목표를 만든다. `audit-chronicle-court-source.py`는 원본 재열기·655조각·열 발0/열 연속 심체의 실제 정점 대 설계 접촉 높이·12메시/19,840삼각형·네 상대512px표면·GLB 디코드 일치와 원본 SHA 불변을 확인한다. `render-chronicle-court-goals.py -- --only=side,rear`는 고정 원본을 저장/수출하지 않고 바꾼 검수 시점만 렌더한다. `capture-chronicle-court.cjs --baseline-replay`는395소스, `--after`는 현재 전당의 같은3시점이다. 최종 보강 원본/모델 SHA와 세 카메라의 근거는 builder가 만든 `goal-cameras.json`이며 이전 `goals-rerender.json`과 구분한다.

`measure-chronicle-court.cjs --before`와 현재 실행은 다른 자체 감사/Blender 종료 뒤 순차 실행한다. `summarize-chronicle-court-performance.cjs`는 네 쌍의 위치·카메라·버퍼 일치를 요구한다. `build-chronicle-court-review.cjs`/`check-chronicle-court-review.cjs`는19장/PC·폰/링크를, `archive-chronicle-court.cjs`는398런타임·42판정/6고장·원문/해시를 묶는다. [초기 실패·비용·미확인](../reports/2026-10-24/CHRONICLE_COURT.md).

## 물 장치·경사로·복귀 길 · 2026-10-23

`node tools/check-water-devices.cjs`는 새 모델 12종/옛 장치 16개 대체, 실제 카메라·팔찌·몸/바닥, 경사로 18삼각형과 발 높이, 실제 그릇 턱 점프·뒤쪽 복귀·수조 R/E/Q/얼린 저장·격자 착지·승강/천장·재시작의 14판정을 검사한다. `run-water-devices-focused.cjs`는 정상과 return/ramps/model/body/floor/lift/support/camera/ceiling/tank 10종의 지정 마지막 실패/종료1을 확인한다. 모델404는 기존 그릇과 실제35프레임 보행을 먼저 확인한다.

`run-water-devices-regressions.cjs`는 물21·저장터치19·앱저장7·건축9·카메라2의 58판정을 새 출력으로 실행한다. `run-water-devices-case.cjs`/`adapt-water-devices-check.cjs`는 물21/19에 새 장치 로드를 필수로 하고 새 고체의 앞/옆으로 실제 걷는 경로와 복원 위치의 안전한 조정을 검사한다. 격리 브라우저를 쓰며 개인 기록을 읽거나 초기화하지 않는다.

`build-water-devices.py`는 원본 조각과 합친 수출 복사본을 분리한다. `audit-water-devices-source.py`는 Blender에서 다시 열어 12원형/144조각·37웹메시/6,858삼각형·512px 상대 표면과 해시 불변을 확인한다. `capture-water-devices.cjs --baseline-replay`는 보존392소스, `--after`는 현재 자산을 사용해 같은12시점을 남긴다. `capture-water-device-states.cjs`는 실제 승강 피스톤의 PerspectiveCamera 제출과 R입력 얼음을 기록하며 준비된 채움 상태를 명시한다.

`build-water-devices-review.cjs`/`check-water-devices-review.cjs`는48장·PC/폰·필터/링크를 확인한다. 다른 자체 감사가 끝난 뒤 `measure-water-devices.cjs --before`, 같은 도구의 현재 버전을 순차 실행하고 `summarize-water-devices-performance.cjs`로8쌍의 좌표/카메라/버퍼 일치를 확인한다. ABBA/GPU메모리 검사가 아니며 학교기기·FPS 향상을 주장하지 않는다. `archive-water-devices.cjs`로395런타임과최종근거를묶는다. [초기 실패·검증과 한계](../reports/2026-10-23/WATER_DEVICES.md).

직전 장치 단계의 `render-water-devices-goals.py -- --only=condenser` 또는 `--only=hydraulic`은 고정 Blender 원본을 열어 선택한 목표만 다시 렌더한다. GLB를 다시 수출하거나 원본을 저장하지 않으며 전후 SHA와 새 카메라를 `goals-rerender.json`에 남긴다. 초기 빙벽/관문 가림을 고치면서 이전·현재 실제 캡처도 같은 방 안 시점으로 다시 찍었다. 카메라 일치 판정 외에 사람이 실제 이미지를 확인한 작업이다.

## 물의 신 화면 크기 디테일 · 2026-10-23

`node --experimental-vm-modules tools/check-screen-size-lod.cjs`는해석적투영/전환여유·화면크기·근접/뒤쪽·부모변환/안전한실패의6검사다. `check-water-deity-detail.cjs`는실제재질/UV/그림자/바닥·그리기제출·근접3방향픽셀일치·격리한원거리/후면과실제36입력보행의5검사다. `run-water-render-focused.cjs`는정상2그룹과buffer/hysteresis/near/model/material/geometry6고장의지정마지막실패/종료1을확인한다. 모델404는원래몸과실제보행을먼저확인한뒤정상로드게이트에서실패한다.

`run-water-render-regressions.cjs`는새출력으로물21·저장모바일19·앱저장7·건축9·카메라2를실행한다. `run-water-render-case.cjs`/`adapt-water-render-check.cjs`는물21/19가경량자산까지로드된상태임을필수확인한다. 구형건축도구의`BASE`출력경로도별도처리한다. 최초래퍼실패는보존했으며`--remaining`으로이미통과한그룹을다시돌리지않고남은검사를마쳤다.

`build-water-deity-lod.py`는원래모델바이트를보존하며별도Blender와GLB를만든다. `audit-water-deity-lod-source.py`는편집원본을재열어세메시의유효성·높이/바닥·파일불변을검사한다. Blender실행은`--background --python-exit-code 1 --python ...`로오류종료를확인한다. 초기무보호/중복면시안도`art/water-render/v01/`에남아있다.

`capture-water-render.cjs`/`--after`는같은12준비시점을새폴더에보존한다. `build-water-render-review.cjs`/`check-water-render-review.cjs`는47장·PC/390px/필터를확인한다. 다른브라우저/Blender와이미지분석을끝낸뒤`measure-water-render.cjs`를단독실행한다. 두화질/네공간의원본/자동ABBA32조건,각30준비+120RAF와전체유효GPU표본을보존한다. 최초비교중이미지정리가겹친결과도별도로남겼다. `archive-water-render.cjs`는69정상판정·6고장·32측정·47이미지와392런타임정확해시를묶는다. [추가다운로드와성능미확정·남은범위](../reports/2026-10-23/WATER_RENDER_DETAIL.md).

## 물의 네 건축 · 2026-10-23

`check-water-courts.cjs`는 실제 로드/교체·54바닥/깊이·282몸 경계·표식6개 비겹침·144원래 삼각형 대조·경사로 표시·네 공간 실제 중앙 보행·v3왕복·오류의9검사다. `check-water-courts-camera.cjs`는 입구96준비시점/몸통·손9표본의 실제 삼각형/화면 안 배치와 오류2개 및 같은 현재 모델의 카메라 결함 재현2장을 기록한다. `run-water-courts-focused.cjs`는 정상2그룹과 model/floor/pit/body/markers/camera/ramps/view8고장의 exit1·지정 마지막 실패를 확인한다. 모델 실패의 실제30입력 보행은 추가 `check-water-courts.cjs --fault=model` 재검사로 보강했다.

`run-water-courts-regressions.cjs`는 이전 근거를 보존한 새 출력에26그룹을 실행한다. `run-water-courts-case.cjs`/`adapt-water-courts-check.cjs`는 물 실제입력/저장·모바일이 원래 건축으로 먼저 실행되지 않도록 새 모델의 ready를 기다리고 필수로 확인한다. 기존21/19판정과 실제 이동은 유지한다. 이전 공통 준비/새 몸 형상·터치 배치의 적응도 함께 기록한다.

`build-water-courts.py`→`refine-water-courts-glacier.py`는 초기 평면/줄눈 원본을 보존한 제작 절차다. `audit-water-courts-source.py`는 Blender에서 실제 재열기·원본/수출 일치·512px4상대 표면·56발 높이/해시 불변을 확인한다. 숨긴 컬렉션은 메모리에서만 보이게 하고 행렬을 평가하며 파일은 저장하지 않는다. CLI는 `--background --python-exit-code 1 --python tools/audit-water-courts-source.py`로 오류 종료를 확인한다.

`capture-water-courts.cjs --baseline-replay`는 보존385소스로 같은12시점을 재생한다. 최초 셋째 방의 물 아래 준비 위치3장은 보존하고 안전한 앞 바닥으로 준비만 고쳤다. `--after`는 새 모델을 필수 확인한다. `build-water-courts-review.cjs`/`check-water-courts-review.cjs`는46장·PC/폰·필터/링크를 확인한다. 다른 자동 검사/Blender 종료 뒤 `measure-water-courts.cjs`를 단독 실행하고 `archive-water-courts.cjs`로388런타임과 최종 근거를 묶는다. [초기 검사 맹점·실측 회귀·남은 범위](../reports/2026-10-23/WATER_COURTS.md).

## 카메라 공간 조회 · 2026-10-23

`node --experimental-vm-modules tools/check-scene-ray-query.cjs`는 독립7검사다. 원래 Three.js의1,200무작위/120물체·near/far/레이어5조건·직접 인스턴스/부모 이동560질의·attribute 교체/원시 꼭짓점·목록/동거리/중복·사용자 정의 boolean/스키닝/모프 대체·후보 감소를 확인한다. `run-camera-query-faults.cjs`는 bounds/inside/instances/stale/vertices/identity/membership/order/fallback9고장의 지정 실패와 exit1을 검증한다.

`check-camera-query-browser.cjs`는 실제 모델·360독립 광선/UV·E 잡기/120프레임 왕복/손 접촉·표시/숨김 즉시 재구축·오류의5개다. `--fault=attach`는 실제 카메라 연결 해제를 마지막 왕복 조회 검사에서 검출해야 한다. `run-camera-query-regressions.cjs`는 이전 출력과 준비/판정을 보존한 새 폴더에서24그룹을 검사한다. 기존 any-hit6개는 `node --experimental-vm-modules tools/run-camera-check-case.cjs check-camera-anyhit.cjs reports/2026-10-23/evidence/camera-query/anyhit`로 실행해 이전 HUD 근거를 덮지 않는다.

`measure-camera-query-controlled.cjs`는 다른 자동 브라우저/Blender가 종료한 뒤 단독 실행한다. 테스트 전용 기존/공간분할 전환을 HTTP응답에만 넣고 원본 소스·실행 소스 해시를 보존한다. 35정지 준비를 마친 뒤 앞방 등불 각도를 맞추고 각 화질 ABBA/실제 왕복30준비+120RAF 전체150프레임의 배우·카메라·등불/판·호출/삼각형을 정확히 대조한다. 초기 조건 오류 세 실패도 보존했다. `capture-camera-query.cjs --after`/`build-camera-query-review.cjs`/`check-camera-query-review.cjs`는9고정쌍·보존한 실제 변경 전 유지 목표9장과 총29장/PC·폰·필터·링크를 확인한다. `archive-camera-query.cjs`는 각 최종 보고서와385런타임 소스/빌드 해시를 묶는다. [측정·초기 실패·남은 범위](../reports/2026-10-23/CAMERA_QUERY.md).

## 탐험 화면/정확한 가림 질의 · 2026-10-23

`node --experimental-vm-modules tools/check-camera-anyhit.cjs`는 독립6검사다. 원래 Three.js 삼각형과2400다양한질의·7near/far/레이어경계·6그리기/정점편집조건·576움직이는인스턴스·240전체거리/UV·직접월드/인스턴스수정60질의를 대조한다. `run-field-faults.cjs`는 any/far/layers/range/transform/stale6종의 지정 실패를 확인한다.

`check-field-hud.cjs`는 실제 수첩/지도/설정/음소거/길 안내·키보드/터치 밀기,5화면의 어절/사각형/9몸표본,실제 신전360광선,실제 팔찌획득/식히기/힌트/되돌리기와4버튼 최소40px의7검사다. 수첩/지도 소유와 앞 문은 준비하므로 전체 여정으로 부르지 않는다. `run-field-hud-faults.cjs`는 wrap/layout/map/water4종,별도 `run-field-check-case.cjs check-theatre-readability.cjs reports/2026-10-23/evidence/field-view/cache-fault --fault=cache`는 구도 캐시 고장이다. exit1과 마지막 지정 실패명을 모두 확인한다.

`run-field-regressions.cjs`는24그룹,`run-field-focused.cjs`는 물/수첩/판 입력/작업 시야/옛 그림자5그룹이다. 새 래퍼는 알림을 위로 고정하던 옛 준비를 어느 축으로든 실제7px 간격으로 바꾸며 실제 겹친 상자 고장도 검사한다. 초기13번째 HUD 실패는 initial-regressions에 보존한다. 문/저장/광학 판정은 유지한다.

`capture-field-view.cjs`의 최초 before와 `--after`는9고정쌍이다. `--revise-goals`는 보존한7원본을 격리 브라우저에 제공해 CSS 시안만 수정하고 before를 덮지 않는다. `capture-water-hud.cjs [--after]`는 팔찌를 실제 획득한 별도9쌍/목표다. 작은 목표 버튼은 실제 마감40px보다 작았음을 표기한다. `build-field-review.cjs`/`check-field-review.cjs`는60장·PC/폰/링크를 검사한다. `measure-field-view.cjs --before`의 원문은 변경 후 재실행해 덮지 않는다. 모든 자동브라우저/Blender 종료 뒤 인수 없는 현재 측정을 실행한다. [근거/잔차/한계](../reports/2026-10-23/FIELD_VIEW.md).


## 가림판 작업장 · 2026-10-23

`check-panel-workshop.cjs`는 12항목으로 실제 잡기/전후 입력·실제 밀대 삼각형과 손 소켓·스키닝 부츠 접지·클립 시간의 부호·양끝 정지·완전한 글자 그리기/힌트·모델 실패 대체를 확인한다. `check-panel-interactions.cjs`는 실제 키보드 수첩/점프와 복귀·두 관찰 구간 보행/충돌·390px 실제 터치 조이스틱 밀기/놓기 등 7항목이다. 앞 두 문과 수첩 소유는 준비하므로 범선부터 연속 플레이로 부르지 않는다.

`run-panel-faults.cjs`는 model/rail/text/foot/grip/reverse/freeze/endstop/carry 9종의 exit1과 지정된 마지막 실패명을 확인한다. 기존 8시야/48준비시점은 `run-panel-check-case.cjs check-theatre-readability.cjs reports/2026-10-23/evidence/panel-workshop/visibility`로 실행하며, 같은 래퍼의 별도 `visibility-cache --fault=cache`가 10번째 지정 고장이다. 래퍼는 옛 팔 길이 근거를 읽기만 하고 현재 저장/시야/문 판정을 유지한다.

`run-panel-regressions.cjs`는 기존 21그룹이며 실제13여정/19세 번째 방·v2/다른 신전·교실을 포함한다. 새 밀대가 고체이므로 판이 단계 완료로 놓이면 입력 도우미도 걷기를 멈춘다. 초기 무조건 걷기 실패와 수첩 오류/키보드 초점 준비 오류를 보존한다. 정상 검사를 원래 출력으로 직접 실행해 과거 근거를 덮지 않는다.

`capture-panel-workshop.cjs --baseline-legacy`의 before-valid는 새 등록만 끈 형상 재생이며 최초 before 원본을 대체하지 않는다. `--after`와 같은 배우/판/카메라/화각 6쌍을 만든다. Blender 목표6장은 별도 구성 렌더다. `audit-panel-source.py`로 원본125조각/상대512px2이미지를 재열어 읽는다. `build-panel-review.cjs`/`check-panel-review.cjs`는30장과PC/폰/링크를 확인한다. `measure-panel-workshop.cjs`는 다른 자동 브라우저/Blender 종료 뒤 현재 정지3시점+왕복 입력1시점×중간/최저8조건을 측정한다. [근거와 한계](../reports/2026-10-23/PANEL_WORKSHOP.md).


## 등불 작업장 시야·접촉 · 2026-10-23

`check-theatre-readability.cjs`는8항목이다. 실제앞관문/몸/8발모서리지지면,3회전크랭크보호범위,48 PC/폰시야의화면81/목표선72표본,사용자옆/뒤시점,정지캐시/즉시간격무효화,실제손접촉21표본·3정점팔길이/발위치를검사한다. `run-theatre-faults.cjs`는`portal|cap|framing|task|cache|crank|palm`7종이지정검사에서exit1이어야한다.

`run-theatre-regressions.cjs`는21그룹이며,캐시최적화뒤`--case=journey|actual-play|native|optical`4그룹을재검사했다. 출력은`reports/2026-10-23/evidence/theatre-readability/`다. `run-theatre-check-case.cjs`는앞준비/형상/저장래퍼를보존하고선택모델실패경로만실제v03관문/v02등불로갱신한다. 옛검사/저장은정확히v2/v3규칙을유지한다.

`build-theatre-portal.py`/`build-theatre-crank.py`는옛원본을보존한새편집원본/GLB,`render-theatre-workshop.py`는고정6시점구성목표,`audit-theatre-sources.py`는실제재열기/상대512px이미지검사다. `capture-theatre-readability.cjs`의6쌍은같은이전카메라이고새자동구도와구분한다. `build-theatre-review.cjs`/`check-theatre-review.cjs`는29장PC/폰/링크다. `measure-theatre-workshop.cjs --cache-comparison`은다른자동브라우저/Blender종료뒤고정시드·같은카메라/그리기의캐시A/B12조건을측정한다. `archive-theatre-workshop.cjs`가379빌드와모든근거/초기실패·자료정정을묶는다. [검증범위·남은차이](../reports/2026-10-23/THEATRE_READABILITY.md).

## 두 등불의 그림자 · 2026-10-23 검증

`check-twin-shadow.cjs`는14검사다. 실제 판/줄기 삼각형과 표시 그림자의30조건/69,120광선,64배치/103,168잘못된 조합,실제 픽셀 밝기,뒤 관문/지지면·표식,손잡이3접점,부분v3/옛v2와체크포인트/선택모델 실패 대체를 검사한다. `run-twin-faults.cjs`는`model|source|projection|portal|floor|spacing|hand|migration|alpha`9종이 지정된 마지막 검사에서exit1인지 확인한다.

`check-twin-play.cjs`는 앞 두 문을 준비한 뒤 실제 세 번째 방3난이도·잡은 채 실제 새로고침·손 동작·터치19개다. `run-twin-regressions.cjs`는19그룹이며 별도13항목 여정은 실제 범선→행성151.89m→보이는입장→세 방/수호자/구슬/귀환·복원이다. 새 세 번째 방은`[1,1,2]`와 실제놓기·손잡이E를 확인한다. `run-twin-check-case.cjs`/`adapt-twin-check.cjs`는 앞 래퍼의 형상/준비 보정을 보존하고 장치 형식을정확히`[2,2,3]`으로 검사한다. 옛 세 문제20항목은v2로 유지한다. `finalize-twin-regressions.cjs`는 보존한 천칭 내부4.2m 검사경로 실패 하나만 앞5.2m/오른쪽우회38항목 성공으로 연결한다.

`build-twin-shadow.py`/`repair-theatre-surround.py`/`audit-twin-sources.py`가 실제 편집 원본·v02뒤 관문/연장바닥·상대512px이미지를 다룬다. `capture-twin-shadow.cjs --after`는 준비된6시점,`build-twin-review.cjs`/`check-twin-review.cjs`는29장 PC/폰·문서 링크다. `measure-twin-shadow.cjs`는 다른 자동브라우저/Blender종료 뒤준비3시점×중간/최저6조건을 측정한다. `archive-twin-shadow.cjs`는14/19/13·19그룹/9고장·374런타임해시와 초기실패를 묶는다. 주인공216시야 검사는 퍼즐판 가독성검사가 아니며 앞기둥/손동작잔차·학생실기기/재미는남았다. [보고서](../reports/2026-10-22/TWIN_SHADOW.md).

## 달빛 세 회랑 · 2026-10-22

`check-moon-courts.cjs`는3건축/판석·38발/3기초·공유 기둥 몸·안전 패치/레일·12카메라 등록·저장v2·유효 위치216시야·닫힌 통로의 배우 이동·선택 자산 실패 대체·오류10개다. `--fault=model|floor|body|registration|signals|camera`는 지정된 마지막 검사에서 exit1이어야 한다. 카메라 시작을 실제 몸으로 밀어낸 좌표도 남긴다. 연속 여정과 닫힌 통로의 배우 이동 검사는 구분한다.

`run-moon-courts-regressions.cjs`는 새 건축10/마지막 전당11 포함18그룹과6지정고장을 새 폴더에 실행한다. `--case=journey|shade`로 각각 실제 전체 입력13/첫 방16검사를 재실행했다. `run-moon-courts-case.cjs`는 이전 읽기/준비 래퍼를 보존하며 상자형 벽의 실제 경계·여유를 경로/시야 준비에도 사용한다. 독립 광선은 숨긴 옛 건축을 제외하고 보이는 새 건축을 검사한다. `finalize-moon-courts-regressions.cjs`는 보존한 두 지정 형상 오류에 해당하는 성공 재검사만 연결한다. 실패를 일반적으로 무시하지 않는다.

`build-moon-courts.py`는1,472편집 조각/18웹메시·구성 목표9/부품6렌더다. `audit-moon-courts-source.py`는 실제 원본을 재열어4상대512px이미지·원본 수를 읽고 파일은 수정하지 않는다. `capture-moon-courts.cjs [--after]`의9쌍은 준비 시점이다. `build-moon-courts-review.cjs`/`check-moon-courts-review.cjs`로39장 PC/폰/문서 링크를 확인한다. `measure-moon-courts.cjs`는 다른 자동 브라우저/Blender 종료 뒤 해결 상태로 준비한 세 입구×중간/최저6조건을 측정한다. `archive-moon-courts.cjs`가368빌드와 현재 소스·실패/최종 근거를 보관한다. [범위·시안과 차이](../reports/2026-10-22/MOON_COURTS.md).

## 달그림자 마지막 전당 · 2026-10-22

`check-moon-optical-source.cjs`는 원시 GLB/159볼록 정점의10µm 대응,24상태54,720광선/서명/높이 관계5개다. `--offset-pieces`는 첫 정점 검사에서 exit1이어야 한다. `check-moon-sanctum.cjs`는 모델/바닥/공유기둥13·몸43상자/눈/저장/실제14,616광선/목표4,100선분/96카메라/실패 대체11개다. `--fault=model|projection|registration|floor|body|eyes|cache|boundary|camera`는 각 지정 검사에서 exit1이어야 하며 실패명도 대조한다. `check-moon-camera-motion.cjs`는 준비된 조작기 위치에서 실제45입력프레임·피치 변화/카메라 이동/광선을 확인한다.

`run-moon-regressions.cjs`는 현재16그룹과 위9고장을 최대2작업으로 실행한다. `run-moon-check-case.cjs`는 실제 실행 코드·자산 대기/경계 탐침/행성 접근 변환 이유를 함께 남기며 판정을 약하게 하지 않는다. 교실/무게 장치는 이전 받침 접근 변환을 재사용한다. `--case=journey` 성공 후 `finalize-moon-regressions.cjs`가 이전 입장 준비11검사 배치를 보존하고 실제행성151.89m/보이는 E입장13검사를 연결한다. 나머지 실패를 성공으로 바꾸는 도구가 아니다.

`build-moon-sanctum.py`는 원본739조각/GLB/부품9방향/구성 목표6장이다. `finalize-moon-source.py`는 상대512px4이미지·159정점 메타데이터와 기하 해시를 확인해 편집기 시야만 정돈한다. `capture-moon-sanctum.cjs [--after]`는6준비시점이고 실제여정은 별도다. `build-moon-review.cjs`/`check-moon-review.cjs`는33장·PC/폰/문서 링크를 검사한다. `measure-moon-sanctum.cjs`는 다른 자동브라우저·Blender 종료 뒤 현재 두시점×중간/최저4조건만 측정한다. `archive-moon-sanctum.cjs`가365런타임 파일·최종 근거를 고정한다. [초기실패/검사 범위/시안과 차이](../reports/2026-10-22/MOON_SANCTUM.md).

## 첫 천칭 선택/관찰 · 2026-10-22

`check-balance-onboarding.cjs`는 실제 받침/몸/라벨/선택과 v3→v4 원형 유지·재로드13개다. `--fault=model|label|body|layout|legacy`는 각 지정 검사에서 exit1이어야 한다. `check-balance-home-layout.cjs`는120순열/360선택 배치4개,`--fault=identity`는 혼합 배치 검사 실패다. `check-balance-coop-choice.cjs`는 같은1m 전면 거리/범위 밖/해제3개이며 `--legacy-range`는 첫 공유 거리 검사에서 실패한다.

`run-balance-onboarding-regressions.cjs`는11기존그룹과5장치/이관 고장을 새 출력에 남긴다. `--case=classroom`/`--case=legacy-balance`는 독립 재검사다. `finalize-balance-onboarding-regressions.cjs`는 보존한 두 초기 실패에 해당하는 성공 재검사만 검증해 연결한다. `run-balance-onboarding-case.cjs`는 실제 실행 코드/변환 이유를 함께 남기며 고체 받침 안의 옛 목표를 실제 전면/옆길로 바꾼다. 교실에는 실제4→3 선택과 세 브라우저 홈/외형 일치를 추가했다. 판정을 약하게 하거나 몸 충돌을 끄지 않는다.

`capture-balance-onboarding.cjs [--after]`는6준비시점,`build-balance-onboarding.py`는 원본/GLB/부품6·구성 목표6렌더다. `audit-balance-onboarding-source.py`는7메시/상대512px2텍스처 원본 재열기다. `build-balance-onboarding-review.cjs`/`check-balance-onboarding-review.cjs`는31장/PC·폰/문서 링크를 확인한다. 성능은 다른 브라우저/Blender 종료 뒤 `run-balance-onboarding-case.cjs measure-balance-mechanisms.cjs reports/2026-10-22/evidence/balance-onboarding/performance`로 현재6조건만 측정한다. `archive-balance-onboarding.cjs`가362파일과 최종 근거를 고정한다. [결과·초기 실패·한계](../reports/2026-10-22/BALANCE_ONBOARDING.md).

## 무게 신전 장치 · 2026-10-22

`check-balance-journey.cjs`는 새 범선→행성 실제 길→보이는 E입장→접시 높이 관찰/정렬→두 판/지레→대사 클릭/자동 퇴장·밀봉·재로드15개다. 신전 입장/완료를 준비하지 않으며 학생 재미나 다른 다섯 신전 완주 검증은 아니다. `check-balance-contact.cjs`는36배치의 실제 상자 정점/광선 평면2검사다. `--baseline`은 변경 전 측정 전용이므로 현재 버전에서 다시 실행해 기존 근거를 덮지 않는다. `check-balance-mechanisms.cjs`는 장치/수평/복원/42기둥 간격/72시야/안내판/보호 작업영역/옛 위치/실패 대체12검사다.

`run-balance-mechanism-regressions.cjs`는 기존8그룹과 고장7종을 새 보관함에 기록한다. `--normal-only`, `--faults-only`, `--case=counts`도 가능하다. `run-balance-check-case.cjs`가 실제 실행한 소스와 변경 이유를 함께 보존한다. 옛 균형 검사의 두 판 앞0.9m가 새 보호영역 안이므로1.2m로 우회하고 자산/로딩 완료를 기다리며 판정은 완화하지 않는다. 모델/counterrotate/collision/camera/restore는 장치 검사 `--fault=...`,foot/rotation은 접점 검사 `--fault=...`다. exit1뿐 아니라 마지막 지정 실패명을 확인한다.

`capture-balance-mechanisms.cjs [--after]`는 준비9시점,`build-balance-mechanisms.py`는 원본/GLB/목표·단독18렌더,`audit-balance-source.py`는 원본 재열기/이미지4상대 경로의 읽기 검사다. `build-balance-review.cjs`/`check-balance-review.cjs`로43장 PC·폰/모드를 확인한다. `measure-balance-mechanisms.cjs`는 다른 자동 브라우저/Blender 종료 뒤 단독6조건이며 평균·중앙값·느린 표본을 구분한다. [근거·초기 검사 오류·성능과 미완료](../reports/2026-10-22/BALANCE_MECHANISMS.md).

## 분리 신전 건축·수호자 · 2026-10-22

`node tools/check-sift-architecture.cjs`는 실제 모델/재질/기둥30지지점/몸 충돌/92광선의 원래 삼각형 대조/닫힌 문/눈·보상/96시야/구형·v3위치/실패 시 기존 모델 유지 등15개다. `check-sift-apron-save.cjs`는 넓어진 문 앞받침에서의 실제 이동→유효 체크포인트→새로고침4개다. `run-sift-architecture-regressions.cjs`는 이전 근거를 보존한 새 출력으로 기존12그룹과 지정 고장10종을 검사한다. `--normal-only`, `--faults-only`, `--case=journey`로 범위를 나눌 수 있다. 이번 시작 화면 대기 초과는 독립된11검사 재실행으로 확인하고 `finalize-sift-regressions.cjs`가 중단된 보고서를 보존한 채 해당 결과만 연결한다. 일반 실패를 성공으로 바꾸는 도구가 아니다.

고장은 `check-sift-architecture.cjs --fault=model|tint|floor|collision|apron|eyes|tree|checkpoint` 중 하나, 앞받침 저장은 `check-sift-apron-save.cjs --break-clamp`다. `check-sift-sign-camera.cjs`는 누락됐던 안내판24메시·마지막 방 옆길48시야·실제 이동/렌더의4검사이며 `--break-registration`은 지정된 등록 검사에서 실패해야 한다. 회귀 러너는 이 고장까지 총10종을 포함한다. exit1뿐 아니라 결과의 마지막 실패명이 지정 검사인지 확인한다. `capture-sift-architecture.cjs [--after]`의12쌍은 준비 캡처이며 연속 완주가 아니다. `build-sift-review.cjs`와 `check-sift-review.cjs`는53장/PC·폰/비교 모드·배치 도면을 확인한다. `measure-sift-architecture.cjs --compare-tree`는 같은 형상의 탐색A/B, 인수 없는 실행은 네 정지 입구/2화질이다. 성능은 다른 브라우저/Blender 종료 뒤 단독 측정한다. `finalize-sift-source.py`는 기존 원본의 열림 상태/상대 텍스처만 정돈한다. [측정·저장 실패 재현·한계](../reports/2026-10-22/SIFT_ARCHITECTURE.md).

## 분리 작업장 · 2026-10-22

`node tools/check-separation-journey.cjs`는 범선 윈치·소포·수첩·항해/착륙 뒤 **신전 입장을 준비**하고 세 방→수호자→구슬→도보 귀환/복원11개를 실제 Input 자동 운전으로 확인한다. `node tools/check-separation-readability.cjs`는 관찰·이관·손 소품·과정·카메라96시야·수첩 페이지14개 검사다. `--fault=sample`, `future`, `notes`, `tool`, `process`, `floor`, `camera`는 각 지정 검사에서 exit1이어야 한다. 결과의 마지막 실패 검사명을 확인하며 일반 오류를 고장 검출로 세지 않는다.

`run-separation-regressions.cjs`는 기존 기능12그룹의 결과를 새 보관함에 기록해 이전 근거를 보존한다. `--focused`는 분류·증발·그림자 카메라3그룹을 별도 기록한다. `capture-separation-journey.cjs [--after]`는 준비된 전후6시점 및 확대5장면으로 연속 완주 증명이 아니다. 다른 브라우저/Blender가 종료한 뒤 `measure-separation-journey.cjs`를 단독 실행하고, `build-separation-blueprint.cjs`, `build-separation-review.cjs`, `check-separation-review.cjs`로 도면/비교/폰 UI를 확인한다. [범위·실측·남은 차이](../reports/2026-10-22/SEPARATION_JOURNEY.md).

## 탐험 재구성 · 2026-10-22

그림자 연속 검사는 `node tools/check-shadow-journey.cjs`다. 범선의 실제 소포/수첩/항해/착륙 뒤 **신전 입장을 준비**하고, 이후 세 방·수호자·보상·도보 퇴장·복원11개를 확인한다. 행성 접근 보행이나 학생 재미를 검증한 범위는 아니다. `check-shadow-readability.cjs`는 실제 모델/바닥/광학 면/바퀴 접점·96시점 가림·이동·캐시 재검사9개다. `--break-model`, `--break-registration`, `--break-floor`, `--break-plane`, `--break-camera`, `--break-cache`는 각 지정 검사에서 exit1이어야 한다. `run-shadow-journey-regressions.cjs --focused`는 최신 입력/가시성/거울과 고장6종을, 인수 없이 실행하면 기존 신전/교실까지 검사한다. `capture-shadow-journey.cjs [--after]`는 준비된 전후 화면이며 실제 연속 입력과 구분한다. `measure-shadow-journey.cjs`는 다른 브라우저/Blender 작업이 끝난 뒤 따로 측정한다. [검증·초기 검사 수정·한계](../reports/2026-10-22/SHADOW_JOURNEY.md).

운반의 `node tools/check-adventure-actions.cjs`는 실제 E 들기/이동/회전/점프/놓기·빠른 재조작·복원/전환·수첩과 가까운 거울 손잡이를12개로 확인한다. 실제 삼각형과 스키닝된 손 메시를 각각 측정한다. `--break-socket`, `--break-held-zero`, `--break-follow`, `--break-interaction-result`는 지정된 검사에서 exit1이어야 한다. `node tools/run-adventure-action-regressions.cjs --actions-only`는 정상/고장4종의 종료 지점까지 대조하며, 인수 없이 실행하면 기존 신전/저장/교실 회귀도 진행한다. 자료는 `reports/2026-10-22/evidence/adventure-actions/`다. `audit-adventure-carry.cjs [--after]`의8종×3시점은 실제 메시를 준비한 스튜디오 비교이며 퍼즐 완주가 아니다. `measure-adventure-actions.cjs`는 다른 브라우저/Blender 작업 종료 후 따로 실행한다. [한계와 첫 검사 오탐 해결](../reports/2026-10-22/ADVENTURE_ACTIONS.md).

내부 방향의 `node tools/check-adventure-interiors.cjs`는7개 반사의 실제 선형 HDR 픽셀과6문양 모델/충돌·실제 첫 퍼즐 운반/문 통과·복원·동작 줄이기·최저 화질·황혼 등38개를 확인한다. `--break-environment`, `--break-glyph`, `--break-clearance`, `--break-witness-collision`, `--break-signal`, `--break-twilight`는 각각 지정한 검사에서 exit1이어야 한다. 자료는 `reports/2026-10-22/evidence/adventure-interiors/`에 둔다. `capture-adventure-interiors.cjs [--before]`는 seed와카메라가 같은28개 **준비 캡처**다. `measure-adventure-interiors.cjs`의7개 입구 성능은 다른 브라우저/Blender 작업이 없을 때 따로 측정하며 학생 기기나 모든 방의 성능으로 일반화하지 않는다. [검증·실패와 원본 보존](../reports/2026-10-22/ADVENTURE_INTERIORS.md).

5512 제작 서버와 `AUDIT_NODE_MODULES`를 준비한다. 실제 개인 저장과 격리된 Edge를 사용한다.

```powershell
node tools/check-adventure-motion.cjs
node tools/check-adventure-scenery.cjs
node tools/check-adventure-atmosphere.cjs
node tools/check-adventure-landmarks.cjs
node tools/check-adventure-world.cjs
node tools/check-navigator-locomotion.cjs
```

이동11개는 실제 입력 속도 곡선·아날로그·방향전환·점프·정지·수첩·전환·프레임율별 거리·실제 발 접지·얇은 벽 카메라를 검사한다. 암석10개는 실제 GLB 치수/재질과 두 경로 보행·E획득/저장·새 모델 충돌·실서비스 카메라 등록·세 시점·저화질이다. 대기9개는 실제 인스턴스 행렬의 뿌리 고정, 실제 WebGL 픽셀의 바람/구름 변화, 오버레이 정지·G 토글·품질·저장 불변을 확인한다. 카메라/구름 분리 화면은 진단용이며 실제 이동 경로를 대신하지 않는다.

아래 고장 주입은 검사 브라우저에서만 실행하며 **각각 exit1이 정상**이다.

```powershell
node tools/check-adventure-motion.cjs --break-inertia
node tools/check-adventure-motion.cjs --break-gait
node tools/check-adventure-motion.cjs --break-camera
node tools/check-adventure-scenery.cjs --break-collision
node tools/check-adventure-scenery.cjs --break-camera-index
node tools/check-adventure-atmosphere.cjs --break-wind
node tools/check-adventure-atmosphere.cjs --break-stable-roots
```

뿌리 주입은 기록 JSON을 바꾸는 대신 실제 그리는 인스턴스 행렬을 움직인다. `quality-check.cjs`의 옛 QuakeGate 조회도 현재 비동기 불 신전 로드/실제 상태 정지 검사로 갱신했다. 학생 실기기 FPS와 재미 검증은 별도다.

관측대/나무16개는 실제 GLB/공유 계약·기존 배치 불변·닫힌 지형 세분·착륙점부터의 보행·보이는 지면12점 접지·탁자 우회·E획득/저장·관측대 충돌·실제 나무 시험 배치의 점프 충돌·실제 잎 픽셀 가림·낮은 화질 그림자·구형 높이 저장 복원·실제23m 활공을 확인한다. 가지 시험 배치와 전체 경로 검사를 구분한다. 결과는 `reports/2026-10-22/evidence/adventure-landmarks/`에 남는다. 다음9종도 각각 exit1이 정상이다.

```powershell
node tools/check-adventure-landmarks.cjs --break-mast-collision
node tools/check-adventure-landmarks.cjs --break-branch-collision
node tools/check-adventure-landmarks.cjs --break-foliage-fade
node tools/check-adventure-landmarks.cjs --break-site-grade
node tools/check-adventure-landmarks.cjs --break-terrain-refine
node tools/check-adventure-landmarks.cjs --break-terrain-stitch
node tools/check-adventure-landmarks.cjs --break-config-load
node tools/check-adventure-landmarks.cjs --break-observatory-load
node tools/check-adventure-landmarks.cjs --break-downhill-glide
```

`node tools/measure-adventure-render.cjs`는 같은 시야의24/96/216/384구획·구형 나무를 **렌더만** 비교한다. `--current`는 현재 코드의 **게임 계산과 렌더를 함께** 측정한다. GPU/Blender/다른 브라우저 검사를 동시에 돌리지 않는다. `render-ab.json`과 `render-final.json`의 작업량이 다르므로 FPS를 섞어 비교하지 않는다. 학교 태블릿 검사를 대신하지 않는다. `check-expedition.cjs`의 뒤쪽 옛 온열기 퍼즐은 현재 직접 입장 정책과 달라 전체 통과 기준으로 사용하지 않는다. 현재 능선/활공은 위 검사, 물 내부는 전용 완주 검사를 쓴다.

행성/여섯 외관40개는 실제 새 GLB/치수/계약·기존 방향/기저/ID·지형 경계/접지·실제 흙길 정점·착륙점부터 여섯 입구의 실제 입력 왕복·E입장/출구 보행/퇴장·실제 기둥과 바위 접근 충돌·화질/저장을 확인한다. 마지막은 잠김을 먼저 확인하고 입장 검사만을 위해 보상을 준비한다. **여섯 내부 퍼즐 완주 검사가 아니다.** 닫힌 바위의 내부 복원3개는 실제 메시 광선으로 확인하는 별도 위치 복원 단위 검사이며 보행의 증거로 세지 않는다.

```powershell
node tools/check-adventure-world.cjs --break-portal-load
node tools/check-adventure-world.cjs --break-relief
node tools/check-adventure-world.cjs --break-path-paint
node tools/check-adventure-world.cjs --break-portal-collision
node tools/check-adventure-world.cjs --break-boulder-collision
node tools/check-adventure-world.cjs --break-interior-recovery
node tools/measure-adventure-render.cjs --world
```

앞6개는 각각 의도한 검사 실패/exit1이 정상이다. 마지막은 새 시야의 게임 계산 포함 측정이며 `evidence/adventure-world/render-final.json`에 기록한다. 이전 관측대 단계의 원자료를 덮지 않는다. `capture-adventure-world.cjs`와 `--before`는 **위치를 준비한 미술 캡처**다. before는 새 자산 계약과 바위를 차단한 대조군이며 실제 보행과 구분한다. 카메라 위 방향/실제 거리/화각을 기록한다. 잘못된 롤의 초기 준비 캡처는 `*-invalid-camera-fixture`에 보관하고 비교에서 제외한다.

퀘스트 안내: 로컬 서버 5512에서 `node tools/check-quest-guide.cjs`를 실행한다. PC·모바일 목표 전환과 토글, 저장 상태 불변, 오버레이, 닫힌 문·장애물 경로와 잠긴 사당 제외를 확인한다.

프로젝트 루트에서 실행한다. 브라우저 검사는 Playwright와 Edge가 있는 환경을 기준으로 한다. 다른 설치 경로를 사용할 때는 `AUDIT_NODE_MODULES`에 Playwright가 들어 있는 `node_modules` 경로를 지정한다. 기본 패키지 경로에 설치돼 있으면 이 환경변수는 필요 없다.

## 브라우저 없이 확인

```powershell
node --experimental-vm-modules tools/check-source.cjs
node tools/check-save.mjs
node tools/check-audio.cjs
node --experimental-vm-modules tools/check-state.cjs
```

| 도구 | 확인하는 것 |
|---|---|
| `check-source.cjs` | 소스 문법, 상대 import, 로컬 Three 모듈, 라이브러리 해시, 음악 파일 |
| `check-save.mjs` | 저장 왕복, 버전·입력 검사, 저장 차단, 백업·용량 실패 시 원본 보존 |
| `check-audio.cjs` | 모의 Audio/RAF로 음소거·음악 전환·설정 보존·음원 매핑 |
| `check-state.cjs` | 실제 THREE와 상태 모듈로 장치·채집·덫·요리·지도 복원. Canvas 호출은 계측용 대체 구현 사용 |

지도 복원 검사가 실제 실패를 잡는지 확인하는 명령은 다음과 같다. **이 명령만 exit 1이 정상이다.** 앱 파일을 바꾸지 않고 테스트 VM 안의 지도 그리기를 제거한다.

```powershell
node --experimental-vm-modules tools/check-state.cjs --break-map-restore
```

## 실제 브라우저 통합

### 앱 전체 마감 · 2026-10-21 최신

기존 소스·사용자 브라우저의 실제 기록을 수정하지 않는 격리 Edge 검사를 사용한다. 5512 제작 서버와 `AUDIT_NODE_MODULES`를 준비한다.

```powershell
node tools/check-notebook-pages.cjs
node tools/notebook-check.cjs
node tools/check-strata-journey.cjs
node tools/check-chronicle-art.cjs
node tools/check-app-progress.cjs
node tools/check-endflow.cjs
node tools/check-github-integration.cjs
node tools/check-quest-guide.cjs
```

수첩 페이지 19개는 360px·가로 화면·터치·글자 크기·모든 기록 접근·숨긴 새 기록·상태 보존을 검사한다. 지층 완주 14개는 오프닝과 앞선 다섯 구슬만 준비한 뒤 코어·낙석·문·헌납·각성·마지막 구슬·범선 귀환·소포 엔딩을 실제 입력으로 진행한다. 수호자 7개는 실제 GLB 바닥·높이·고정 문양·봉인의 의미·인출/복원·버전 1 시각 저장·144개 카메라와 기본 프레이밍을 확인한다. 여섯 방 동시 저장 7개는 들고 있는 물체와 모든 비활성 방·별도 컨트롤러가 재접속/전환 후 유지되는지 확인한다.

`check-notebook-pages.cjs --break-next`, `check-strata-journey.cjs --break-core-tip`, `check-chronicle-art.cjs --break-seals`는 각각 버튼·드릴 끝·봉인 ID를 검사 환경에서만 고장 낸다. **각 명령은 고장을 검출해 exit 1이어야 한다.** 정상 결과와 실패 주입 결과는 `reports/2026-10-21/evidence/app-completion/`에 따로 기록한다. A~X의 F는 직선형 네 사당만 검사하며 물·불의 완주는 아래 현재 전용 도구로 증명한다.

교실 서버는 `교실서버.cmd` 또는 `node server/app.cjs 5514 --share`로 실행한다. `check-classroom-server.cjs`, `check-coop.cjs`, `check-coop-balance.cjs`, `check-coop-balance-http.cjs`는 별도 임시 포트에서 정원·소유권·서버 판정·토큰 비공개·파일 제공 범위를 확인한다. `AUDIT_URL=http://교사PC주소:5514`를 지정하고 `check-coop-room-browser.cjs`를 실행하면 독립 브라우저 3개로 공동 상태·모든 문·수호자까지 실제 보행·원래 범선 복귀·개인 저장과 대화 격리를 검사한다. 세 대의 실제 학생 기기 성능·학교 와이파이 연결 시험과 구분한다.

`capture-app-review.cjs`는 1280×800 중간 화질로 실제 여덟 장면과 렌더 수치를 기록하고 `art/app-completion/review.html`을 만든다. 위치를 준비하는 검수 캡처이며 퍼즐 완주 검사로 세지 않는다. 이전의 `check-water-court.cjs`와 `check-shrine-progress.cjs`는 개편 전 퍼즐 형식의 역사적 회귀 도구다. 현재 물은 `check-water-adventure.cjs`, 불은 `check-fire-adventure.cjs`, 현재 전체 저장은 `check-app-progress.cjs`를 우선한다.

### 불의 신전 전체 · 2026-10-21

로컬 서버 5512와 `AUDIT_NODE_MODULES`를 준비한 뒤 아래 순서로 실행한다. 본편 검사가 실제 이동으로 얻은 전당 체크포인트를 만들며, 마지막 검사는 이 자료로 시제품의 대화 복원만 검사한다.

```powershell
node tools/check-fire-fracture.cjs
node tools/check-fire-foundry.cjs
node tools/check-fire-steam.cjs
node tools/check-fire-adventure.cjs
node tools/check-fire-migration.cjs
node tools/check-fire-sanctum.cjs
node tools/check-fire-adventure.cjs --break-reward
```

마지막 명령은 검사 브라우저에서 보상 커밋만 끊는다. **자동 퇴장·보상 검사에서 exit 1이 정상**이다. 그 외 여섯 도구는 33+33+37+27+21+12=163개를 검사한다. 실제 학생 재미·실기기 성능 검사와 구분한다. 새 코드의 결과는 `reports/2026-10-21/evidence/fire-adventure/`와 기존 각 방 evidence에 남는다.

본편은 `mumuplanet.progress.v1` 안의 불의 신전 v3 기록, 시제품은 별도 `mumuplanet.fire-trial.v3`을 사용한다. 실제 사용자 프로필을 테스트 자료로 사용하지 않는다. 기존 원문과 다른 신전 진행 보존도 검사한다. [완성 범위·측정·공통 검사 실패](../reports/2026-10-21/FIRE_ADVENTURE_COMPLETE.md)를 함께 읽는다.

### 팔찌·광선 · 2026-10-03

```powershell
node tools/check-water-bracelet-fx.cjs
node tools/check-water-bracelet-fx.cjs --break-wrist
node tools/capture-water-bracelet-model.cjs
```

첫 명령은 격리된 Edge에서 실제 이동·E 획득·Q/R 시전, 손목 밀착, 광선 시작·끝, 프레임별 밝기, 팔 복귀, 저장 불변, 회수·오버레이·퇴장, 저화질·동작 줄이기를 검사한다. 두 번째 명령은 검사 브라우저에서 팔찌를 본에서 떼고 0.5m 이동하므로 **exit 1이 정상**이다. 사용자 저장은 건드리지 않는다. 세 번째 명령은 실제 웹 모델 확대 캡처와 Blender 보존용 JSON을 만든다.

근거는 `reports/2026-10-03/evidence/water-bracelet/`에 저장한다. 확대 화면은 `/art/water-bracelet-web/preview.html`이다. 모바일 캡처는 화면 크기 검사이며 실제 태블릿의 GPU 성능 검증이 아니다.

### 현재 물 신전 · 2026-10-02 개편

5512 로컬 서버를 켜고 공통 `AUDIT_NODE_MODULES` 경로를 지정해 실행한다.

```powershell
node tools/check-water-adventure.cjs
node tools/check-water-adventure-safety.cjs
```

첫 검사는 입장만 준비하고 실제 이동·운반·점프·승강·변환으로 세 방과 신의 자동 퇴장을 확인한다. 해법 방향은 자동 조향하므로 학생 재미 검사와 구분한다. 두 번째는 구형 v1/v2 기록 10가지, 실제 운반 중 새로고침, 잘못된 저장의 원자적 거부, 키보드 반복, 모바일 버튼·수첩 정지·물 회수·요청 힌트·세 화면 크기를 확인한다. 결과와 게임 캡처는 `reports/2026-10-02/evidence/water-adventure/`에 저장한다.

첫 목표 단의 충돌 높이를 0.7u 높이는 고장 주입은 다음과 같다. **이 명령은 exit 1이 정상이다.** 파일과 개인 저장은 바꾸지 않으며, 보행이 막히는 오류가 `failure-injection.json`에 남아야 한다.

```powershell
node tools/check-water-adventure.cjs --break-first-step
```

아래의 `check-water-court.cjs` 설명은 구형 물 신전 검증의 보관 기록이다. 현재 물 신전에는 집수판·온도 손잡이·세 밸브가 없으므로 현재 완주를 검증할 때 사용하지 않는다.

### 공통 웹 기능과 과거 구간 검사

아래 도구들은 로컬 서버와 격리된 브라우저를 직접 열고 끝나면 닫는다. 개인 브라우저의 저장 기록은 사용하지 않는다.

```powershell
node tools/quality-check.cjs
node tools/check-endflow.cjs
node tools/check-traversal.cjs
node tools/check-waterway.cjs
```

`quality-check.cjs`는 외부 호스트를 전부 막고 시작·실제 소포까지 걷기·수첩·음향·정지·복구·엔딩을 확인한다. 엔딩과 사당 완료 상태는 별도로 준비하므로 일반 플레이 완주 검사와 구분한다. `check-endflow.cjs`는 엔딩 복원, 저장 차단·손상·백업 실패, 중단 대사를 다룬다.

`check-traversal.cjs`는 구면 보행, 공중 고도, 활공·착지·점프 버퍼·포즈·카메라를 검사하며 고도 보존 실패 주입을 포함한다. `check-waterway.cjs`는 두 단독 해법, 반사광 교차, 0°C 융해, 중간 저장, 장치 반환, 출구 충돌을 검사하며 융해 온도 실패 주입을 포함한다.

수첩의 화면 크기·빈/가득 찬 기록·폰트 차단·키보드·터치 검사는 실행 중인 정적 서버를 사용한다.

```powershell
node tools/serve-local.cjs 5500
```

다른 터미널에서:

```powershell
$env:AUDIT_URL = 'http://127.0.0.1:5500/'
node tools/notebook-check.cjs
node tools/check-waterway-browser.cjs
node tools/check-water-court.cjs
node tools/check-shrine-progress.cjs
node tools/check-mirror-gallery.cjs
node tools/check-shade-court.cjs
node tools/check-silhouette-court.cjs
node tools/check-shadow-sanctum.cjs
node tools/check-sieve-court.cjs
node tools/check-sort-court.cjs
node tools/check-evaporation-court.cjs
node tools/check-sift-sanctum.cjs
$env:EXPEDITION_URL = $env:AUDIT_URL
node tools/check-expedition.cjs
```

수첩 검사는 내장 M과 동일하게 개별 편지의 내부 스크롤을 높이 660px 미만에서 허용한다. 전체 종이와 다른 면은 해당 크기 기준으로 검사한다. 검사 결과는 `tmp/`에 생성된다. 최종 제출 당시의 결과와 화면은 [개선 보고서의 근거 폴더](../reports/2026-09-08/evidence/rebirth/)에 보존한다.

`check-expedition.cjs`는 연구실 완료 상태만 준비한 뒤, 내림판에서 능선·들길을 실제 입력으로 걷는다. 활공막 획득·활공·착지, 공중/가열 중 수첩 정지, 이어하기와 보행 고장 검출을 확인한다. 경로의 목표 방향은 자동 조향하므로 일반 사용자의 탐험 시간·길 찾기 이해도 측정과 구분한다.

`check-water-court.cjs`는 연구실 완료와 물 사당 입장만 준비한 뒤, 입구에서 실제 이동 입력으로 얼리기·미끄럼·좌우 회랑·다리·온도 퍼즐을 거쳐 구슬과 귀환 장치까지 진행한다. 3u 고도, 옆면 진입 차단, 위아래 상호작용, 재접속·재입장·옛 저장·손상 백업, 모바일 E·수첩을 검사한다. 높은 난이도에서 오른쪽 회랑부터도 진행한다. 이동 고도와 밸브 복원을 일부러 제거한 실행이 정상 검증 조건을 만족하지 못함을 확인한다. 내장 A~W의 실행과 검사 후 물 사당 상태 보존도 포함한다.

카메라의 반복 배치 메시 검사는 조각별 경계를 사용한다. 조각 사이 빈 공간과 실제 물체를 구별하고, 물체를 빈 곳으로 옮기면 점유를 검출하는지 함께 확인한다. 결과와 실제 캡처는 `tmp/water-court/`에 나온다. 게임 시뮬레이션을 빠르게 진행하므로 캡처 전에 시작 화면과 전환 섬광의 실제 애니메이션 종료를 기다린다.

`check-waterway-browser.cjs`는 퍼즐 앞 위치를 준비하고 장치 사이를 실제 입력으로 이동한다. 온열기와 거울 각각의 단독 해결, 중간/완료 저장, 이전 저장 호환, 물 사당 입출구, 터치 E 및 점프 홀드를 확인한다. 터치 검사는 Edge의 모바일 에뮬레이션이다. 새 기능 증거는 [대표 구간 근거 폴더](../reports/2026-09-08/evidence/expedition/)에 보존한다.

내장 전체 검사는 격리된 게임 화면의 개발자 콘솔에서 `game.loop.stop(); __selftest()`로 실행할 수 있다. `true`와 `ALL PASS`뿐 아니라 A~W 모든 그룹이 실행됐는지 확인한다. 검사 중에는 진행 기록 저장을 차단한다.

`check-shrine-progress.cjs`는 물 이외 다섯 사당의 저장을 검사한다. 첫 관문까지 실제 이동 입력으로 걷고, 추·체·화석을 들고 브라우저를 새로 연 뒤 장치까지 걸어서 놓는다. 후반 라운드·신전은 접근 상태를 준비한 뒤 장치의 실제 상호작용 메서드로 풀며, 단계마다 같은 씨앗의 새 방을 만들어 복원한다. 전체 사당을 일반 조작만으로 완주했다는 뜻은 아니다. 게임 시간은 수동 `step`과 자동 조향으로 제어한다.

이 검사는 중간 체질·물통 검사·기울어진 저울·낙석·용암 발판, 다섯 종류의 신전과 구슬, 손상 백업, 옛 완료 기록, 다섯 사당 동시 저장, 힌트·난이도·비활성 사당의 시간 정지도 다룬다. 복원 코드에서 손에 든 물건의 복원을 제거한 브라우저가 정상 조건을 만족하지 못하는지 확인한다. 내장 A~W가 진행 중인 사당들과 저장소를 바꾸지 않는지도 검사한다. 결과는 `tmp/shrine-progress/`, 제출 근거는 `reports/2026-09-08/evidence/shrine-progress/`다.

`check-mirror-gallery.cjs`는 개편 전에 실제 브라우저에서 저장한 `evidence/mirror-gallery/legacy-save.json`을 읽는다. 기존 각도·힌트·완료한 첫 관문을 복원한 뒤 새 형식으로 재저장하고 다시 연다. 연결 다리에서 거울방까지 실제 이동 입력으로 걸어 세 거울을 E로 돌리고 열린 문을 통과한다. 앞의 그림자 밟기 관문 완료와 출발 위치만 검사 준비용으로 설정한다. 전체 그림자 사당을 보행으로 완주하는 검사는 아니다.

8개 씨앗의 512가지 각도 조합, 세 번 반사의 필요성, 입사·반사각과 광선 연결, 실제 렌더 끝점, 잘못된 완료 값의 원자적 거부, 합법적인 보행 위치에서 144개 카메라 방향을 검사한다. 광선 경계 처리를 제거하거나 가까운 벽 앞 카메라 최소 거리를 옛 값으로 되돌린 실행이 각각 고장을 검출하는지도 확인한다. PC 수첩과 Edge 모바일 에뮬레이션의 터치 E·수첩을 포함한다. 전체 렌더 패스를 합산한 호출 수와 캡처는 `tmp/mirror-gallery/`에 나온다. 게임 시간만 수동 진행하며 전환 섬광과 브라우저 UI 프레임은 정상 종료시킨다.

`capture-mirror-baseline.cjs`는 개편 전 근거를 보존하기 위한 도구다. 기존 저장 파일이 있거나 이미 거울 회랑이 적용된 소스에서는 실행을 거부한다. 보존된 원본 `before.json`의 `calls:1`은 마지막 후처리 패스만 센 초기 측정 오류이므로 성능 비교에 쓰지 않는다.

`check-shade-court.cjs`는 개편 전 실제 저장을 읽어 등불의 회전 위치·노출량·힌트·안전한 재개 위치를 확인한다. 바닥 위 실제 삼각형을 내려다보는 광선과, 등불에서 바닥으로 향하는 광선의 기둥 충돌을 각각 검사한다. 두 결과를 안전 판정과 비교하며 다섯 위상의 9,590개 지점을 조사한다. 표시 메시만 1u 옮긴 브라우저가 불일치를 검출하는지도 확인한다.

보행은 기본 사당 입구에서 시작한다. 각 실행의 초기 난이도·등불 위상만 설정한 뒤, 등불이 실제로 움직이는 동안 보통 이동 속도 3.6u/s로 걷는다. 검사 전용 `shade-walk-planner.js`가 시간에 따른 그늘과 노출 여유를 고려해 자동 조향하며, 게임에는 경로나 정답 표시를 추가하지 않는다. 세 실행의 완주 시간은 사용자 플레이 시간이나 학습 효과가 아니다. 노출 경고·실패 복귀, 중간 저장, 완료 후 왕복, 기둥 충돌, 144개 카메라 방향, 모바일 수첩의 시간 정지도 검사한다. 결과는 `tmp/shade-court/`다.

`capture-shade-baseline.cjs`는 원본 화면·불일치 표본·이전 저장을 보존하는 도구다. 기존 근거를 덮어쓰지 않으며, 개편 후 소스로 원본을 다시 만들 수 없게 검사한다. 제출 근거는 `reports/2026-09-08/evidence/shade-court/`에 보존한다.

`check-silhouette-court.cjs`는 개편 전 저장에서 물체 거리·문제 순서·라운드·힌트·잡은 상태를 이관한다. 실제 판 꼭짓점을 투영해 크기 법칙과 비교하고, 화면 위 18,605개 지점에서 불투명 받침대 부품 전체의 광선 충돌과 표시 그림자를 독립적으로 비교한다. 화면 밖으로 커진 그림자의 잘림, 투영면과 문틀의 간격, 자동 정답 방지, 잘못된 목표 값의 원자적 거부도 확인한다.

앞의 두 관문 완료와 연결 다리 출발만 준비한 뒤, 난이도 0·3·5에서 이동 입력으로 걸어 손잡이를 잡고 세 번의 크기를 맞춰 출구를 지난다. 검사 도구는 정답 거리를 알고 조향한다. 잡기 간격의 저장·재접속, 손잡이에서 벗어났을 때 놓기, 실제 부품 충돌, 카메라 144시점과 앞 회랑 등불 32위상, 터치 잡기·놓기·수첩 정지를 포함한다. 세로·가로·PC 크기에서 긴 안내와 알림이 겹치지 않는지 조사하며 그림자 폭을 30% 줄이거나 예전 고정 알림 위치를 적용했을 때 고장이 검출되어야 한다. 출력은 `tmp/silhouette-court/`, 제출 근거는 `reports/2026-09-08/evidence/silhouette-court/`에 둔다.

`capture-silhouette-baseline.cjs`는 개편 전 실제 저장·화면·큐브의 투영 오차를 보존한 도구다. 이미 근거 파일이 있거나 개편이 적용된 소스에서는 실행을 거부한다.

`check-shadow-sanctum.cjs`는 개편 전 실제 신전의 중간 저장과 각성·구슬 낙하 중 저장을 읽는다. 방향 8개×높이 3개의 55,296개 바닥 표본에서 실제 수호상 부품의 광선 충돌, 표시 삼각형과 투영 계산을 비교한다. 24개 그림자의 구별, 높이를 올렸을 때 길이 감소, 목표의 외곽선, 바퀴 표시와 높이 가로대의 위치, PC 기본 입구 시점의 등불 가시성도 확인한다. 별도 브라우저에 표시 그림자만 0.8u 옮기는 오류를 주입해 검출해야 한다.

앞의 세 관문 완료와 연결 다리 출발만 준비한 뒤 난이도 0·3·5에서 실제 이동 입력으로 양쪽 손잡이까지 걷고 E로 조작한다. 방향·높이를 함께 맞춰야 풀리고, 깨어나는 수호상과 내려오는 구슬을 이어서 복원하며, 한 번 얻은 구슬은 중복 지급하지 않아야 한다. 완료 여부만 있는 옛 기록도 다룬다. 검사 도구가 정답을 알고 자동 조향하므로 전체 사당의 사용자 완주 검사와 구분한다. 수호상 충돌, 144개 카메라 시점, 모바일의 두 손잡이 터치와 각성·보상 중 수첩 정지도 포함한다. 결과는 `tmp/shadow-sanctum/`, 제출 근거는 `reports/2026-09-08/evidence/shadow-sanctum/`에 둔다.

`capture-shadow-sanctum-baseline.cjs`는 개편 전 실제 저장 두 개·화면·광학 불일치를 보존한다. 옛 불일치 표본은 원기둥 받침대와 몸통만 대상으로 하므로 옛 석상 전체의 오차율로 쓰지 않는다. 이미 근거가 있거나 개편된 소스에서는 다시 실행하지 못하게 막는다. 새 신전은 메시 구조 대신 의미를 기록하는 버전 2 형식이므로, `check-shrine-progress.cjs`의 손상 검사는 해당 형식에서 높이를 범위 밖으로 바꾸어 원자적 거부를 확인한다.

`check-sieve-court.cjs`는 개편 전 끼운 체·나뉜 재료 저장과, 아래 재료를 다시 올린 뒤 체를 들고 있는 저장을 읽는다. 체 살의 실제 행렬에서 간격을 재고 알갱이 메시의 경계 크기와 비교한다. 광선으로 구멍과 살을 구분하며, 21가지 재료·체 중간 상태의 위·아래 소속과 표시를 검사한다. 구멍만 절반으로 줄인 별도 브라우저에서 분리 기준과의 모순을 검출해야 한다.

입구부터 실제 이동 입력으로 세 주문·두 단계 재체질을 끝내고 문을 지난다. 검사 도구가 정답을 알고 조향한다. 새 저장 재접속, 복원된 체 사용, 찬 작업대 앞과 다른 곳에서 체 돌려놓기, 중복 소유 거부, 작업대·접시 충돌, 144개 카메라 시점, 모바일 E와 수첩 정지를 포함한다. 결과는 `tmp/sieve-court/`, 제출 근거는 `reports/2026-09-08/evidence/sieve-court/`에 보관한다. `check-shrine-progress.cjs`도 새 충돌에 맞게 선반·작업대의 중심 대신 실제 조작 지점으로 걸어간다.

`capture-sieve-baseline.cjs`는 기존 화면과 두 저장 기록을 보존한다. 이미 기록이 있거나 새 작업장이 적용된 소스에서는 실행을 거부한다. 실제 게임 서버가 실행 중이어야 한다.

## 성질로 나누기 작업장

`check-sort-court.cjs`는 공통 AUDIT_NODE_MODULES와 로컬 서버 설정을 사용한다. 개편 전 물속 검사 40% 진행 저장과 손·수조가 함께 점유된 저장을 새 모델로 이관한다. 여섯 부력 결과, 동일 형상·재질, 자석 반응, 중복 소유 거부, 반환, 새 저장 재접속을 검사한다. 가라앉는 방향을 뒤집은 별도 브라우저에서는 오류가 검출되어야 한다.

실제 보행 입력으로 시료 18회 관찰, 오분류 회수, 세 기준 해결과 문 통과를 수행한다. 검사 도구가 정답을 알고 조향한다. 144개 카메라 시점과 모바일 수첩 정지·E 꺼내기를 포함한다. 수첩 닫기 뒤 입력 보호 프레임과 다음 정상 프레임을 모두 진행한다. 출력은 `tmp/sort-court/`, 제출 근거는 `reports/2026-09-08/evidence/sort-court/`다. `capture-sort-baseline.cjs`는 개편 전 소스용이며 기존 증거를 덮어쓰지 않는다.

## 거름과 증발 작업장

`check-evaporation-court.cjs`는 공통 AUDIT_NODE_MODULES와 로컬 서버 설정을 사용한다. 개편 전 거른 물통을 내려놓은 저장과 들고 있는 저장을 이관한다. 다섯 혼합물 상태의 성분 표시와 모래·종이 면의 간격, 새 저장 재접속, 불가능한 소금 소유 거부를 확인한다. 소금 결정을 일부러 숨긴 별도 브라우저에서 표시 오류를 잡아야 한다.

실제 이동 입력으로 잘못 가열하기, 물로 초기화, 잘못된 거름 단계에서 반환, 다시 들기, 세 단계 완료와 문 통과를 수행한다. 자동 검사는 정답 순서를 알고 조향한다. 144개 카메라 시점, 모바일 수첩 정지와 E 가열을 포함한다. 출력은 `tmp/evaporation-court/`, 제출 근거는 `reports/2026-09-09/evidence/evaporation-court/`다. `capture-evaporation-baseline.cjs`는 개편 전 소스용이며 기존 증거를 덮어쓰지 않는다.

## 마지막 분리 신전

`check-sift-sanctum.cjs`는 공통 AUDIT_NODE_MODULES와 로컬 서버 설정을 사용한다. 개편 전 완성한 그릇과 두 단계 중간 진행, 든 화로를 복원한다. 아홉 가지 그릇 상태와 분리 결과의 공간 간격, 도구 소유권 검증, 새 저장 재접속을 검사한다. 재료를 겹치게 만든 별도 브라우저에서는 오류를 검출해야 한다.

실제 보행으로 잘못된 순서·잘못된 도구·중간 회수·다섯 정상 적용·눈 각성·구슬 획득과 중복 획득 방지를 확인한다. 정답은 검사 도구가 알고 조향한다. 144개 카메라 시점, 모바일 수첩 정지와 E 조합을 포함한다. 출력은 `tmp/sift-sanctum/`, 제출 근거는 `reports/2026-09-09/evidence/sift-sanctum/`다. 기준 캡처 도구는 개편 전 소스에서만 실행하며 원본 저장을 덮어쓰지 않는다.

공통 G·H 카메라 검사는 무작위 장치 내부를 출발점으로 삼지 않는다. 각 구간의 같은 깊이에서 원·캡슐 충돌 반경 밖 보행 지점을 고르고, 없으면 실패로 기록한다. 후퇴 85%·고체 내부 금지 기준을 유지한다.

## 체질 동작 연출

`check-sieve-motion.cjs`는 5512 서버와 공통 AUDIT_NODE_MODULES를 사용한다. 세 체에서 모든 낙하 입자가 실제 망의 빈 곳을 통과하는지, 큰 입자가 남는지, 프레임 간격에 따라 결과가 달라지지 않는지 검사한다. 중간 저장·다음 조작·재시작·수첩 정지·동작 줄이기와 고장 주입도 포함한다. `capture-sieve-motion.cjs`는 실제 렌더링을 고정 시점 WebM 영상으로 기록한다. 결과 위치는 `reports/2026-09-09/evidence/sieve-motion/`다.

## 균형의 사당 v02

`check-balance-temple.cjs`는 실제 보행으로 다섯 상자 정렬, 두 판 2:2 배치, 지지대 이동과 지레 수평, 마지막 문 통과, 자동 대사·퇴장·밀봉을 검사한다. `check-balance-mobile.cjs`는 3·4개 풀이, 모든 지지점의 비어 있지 않은 해법, 잘못된 정답 거부, 모바일 E·재접속·이전 기록 변환을 확인한다. 공통 AUDIT_NODE_MODULES와 5512 서버를 사용한다. 출력은 `reports/2026-09-09/evidence/balance-temple/`이다.

## 우주 범선 검사 상세

`check-starsail.cjs`는 공통 AUDIT_NODE_MODULES와 5512 로컬 서버를 사용한다. 실제 보행으로 윈치 회수·수첩 획득·항로 설정·행성 진입을 검사한다. 귀환·기존 저장·잘못된 저장·회수 중 저장 복원·모바일 E와 수첩·A~X·선실과 빈 갑판의 고체 구별·화질별 렌더링을 포함한다. 결과와 실제 화면은 `reports/2026-09-09/evidence/starsail/`에 기록한다. `quality-check.cjs`의 시작 동선도 윈치 회수 후 작업대로 이동한다.

## GitHub 통합 검사 상세

`check-github-integration.cjs`는 공통 AUDIT_NODE_MODULES와 5512 로컬 서버를 사용한다. DPR 2에서 화질별 실제 캔버스·후처리 크기, 창 크기 변경, 자동 하향·수동 고정, 사당 조명, 설정 중 일시 정지, PC·폰·가로 화면·태블릿 버튼 겹침과 터치·키보드 조작을 검사한다. A~X 실행 전후 전체 저장 스냅샷과 화질도 같아야 한다. 렌더링 크기 갱신을 일부러 끊으면 오류를 검출해야 한다. 결과는 `reports/2026-09-09/evidence/github-integration/`에 기록한다.


## 엔진 이전 자산 검사

`node tools/check-heritage-assets.cjs`는 5512 서버와 공통 `AUDIT_NODE_MODULES`를 사용한다. 원본 보존 해시, GLB 해시, 50개 모델의 WebGL 로드·유효 정점·그리기, 최종 노멀맵을 확인한다. 게임에서는 신 모델·외관·물 신전 E 진입·수첩 넘김·18번 여닫기 후 메인 WebGL 유지·G 풀 토글·저장·낮은 화질의 풀 자동 숨김을 확인한다. 테스트 브라우저의 기록은 실제 사용자 기록과 분리된다.

결과는 `reports/2026-10-02/evidence/asset-transfer/report.json`에 저장한다. `pass: true`만 전체 통과다. 장면 확인용 화면은 준비한 위치에서 촬영하며 퍼즐을 모두 직접 푼 증거는 아니다. `--runtime-only`는 해시 확인 후 이전에 검증한 모델 렌더링 목록을 재사용해 게임 연결만 다시 검사한다.

## 화산 신전 · 균열 회랑 시제품

현재 세 방 저장은 `mumuplanet.fire-trial.v2`다. 기존 두 방 v1과 회랑 키는 이관 입력으로 보존한다. 아래 회랑 검사도 새 묶음 저장에서 운반 상태를 읽고, 모바일 복원은 이전 회랑 형식의 실제 이관을 거친다.

`node tools/check-fire-fracture.cjs`는 5512 서버와 공통 `AUDIT_NODE_MODULES`를 사용한다. `/fire-trial.html`을 격리된 Edge에서 실행한다. 본편 기록을 표식으로 만들어 변경되지 않는지 확인하며 사용자의 브라우저 기록에는 접근하지 않는다.

입구 → 중앙 홀 → 균열 회랑을 실제 `Input`·`RoomActor` 이동으로 통과한다. 빈 고정구·한쪽 고정 실패, 운반과 배치, 추락·재도전, 수첩 정지, 양쪽 고정 후 시험, 실제 다리 횡단·잠금·홀 복귀, 운반 중 및 완료 후 새로고침을 검사한다. 검사 도구는 해법을 알고 조향한다. 장치로 순간 이동하거나 완료 상태를 만들어 정상 완주를 대신하지 않는다.

카메라 36시점의 고체 내부 진입·시험대 시야, 390×844·844×390·1024×768 HUD, 터치 문맥 버튼·점프·이동·수첩, 잘못된 기록과 저장 용량 초과도 포함한다. 모바일 검사는 터치 가능한 브라우저 에뮬레이션이며 실제 학생 기기 성능·재미 검토가 아니다.

결과와 실제 렌더는 `reports/2026-10-20/evidence/fire-fracture/`에 기록한다. 정상 결과는 `report.json`의 `pass: true`와 33개 통과다. `--smoke`는 입구 이동·자산·카메라만 확인한다. `--break-bridge`는 테스트 브라우저의 다리 충돌 높이만 일부러 잘못 바꾼다. 이때 실제 횡단 중 추락을 검출해 종료 코드 1이 나와야 하며, `failure-injection.json`에 원인이 남는다. 코드·사용자 저장·모델은 바꾸지 않는다.

## 화산 신전 · 용암 주조실 연속 플레이

`node tools/check-fire-foundry.cjs`는 같은 5512 서버·`AUDIT_NODE_MODULES`·격리 Edge를 사용한다. 새 게임에서 오른쪽 문에 접근해 잠금을 확인하고, 실제 입력으로 회랑을 완주해 문을 연 뒤 주조실까지 연속 진행한다. 수로 회전, 잘못된 흐름·한쪽 연결, 부분 충전과 새로고침, 열린 공급의 냉각 방지, 뜨거운 틀의 복귀, 재가열, 실제 돌길 횡단·잠금·홀 복귀를 검사한다.

두 방 기록을 적용하기 전 전체 검증·원본 이관 보존·보관/용량 실패를 확인한다. Blender 실측 바닥과 주입구 통행 여유, 카메라 36시점, 다리와 일치하는 황금 가루 경로, 실제 터치 밸브, 390×844·844×390·1024×768 표시도 포함한다. 정상 결과는 `reports/2026-10-20/evidence/fire-foundry/report.json`의 `pass: true`와 33개 통과다.

`--break-cold-floor`는 테스트 브라우저에서 굳은 길의 충돌 높이만 -3m로 바꾼다. 정상 경로를 걸어 횡단하다 추락을 검출해 종료 코드 1이 나와야 한다. `failure-injection.json`에 근거가 남는다. 학생 재미와 실제 기기 성능을 검증하는 도구는 아니다.

## 화산 신전 · 증기 승강실과 상층

`node tools/check-fire-steam.cjs`는 5512·공통 `AUDIT_NODE_MODULES`·격리 Edge를 사용한다. 입구에서 회랑·주조실을 실제 입력으로 완주해 북쪽 문을 열고 세 번째 방을 진행한다. 동력 분기, 다리 하강·잠금과 중간 복원, 빈 승강대의 첫 상승 거부, 실제 탑승·운행·점프·상층 하차, 호출과 왕복, 하층/상층 보행 구분을 확인한다.

37개 검사는 승강대와 승객의 컨트롤러 업데이트 전/후 발 높이, 실제 운행 중 새로고침, v1 원문·사본 보관과 저장 실패, 모순된 기록 거부, 상층 36개 카메라 시점, 높이에 맞는 황금 가루, 터치 E·수첩과 세 화면 크기를 포함한다. 결과는 `reports/2026-10-21/evidence/fire-steam/report.json`의 `pass: true`로 확인한다. 기존 두 도구는 각 33개를 계속 실행한다. 기능 검사와 학생 재미·실제 기기 성능은 별개다.

`--break-rider-transport`는 테스트 브라우저에서 승강대가 승객에게 전달한 이동량만 되돌린다. 기존 컨트롤러가 나중에 바닥 높이를 보정하기 **전** 발 높이 오차를 검출해 종료 코드 1이 나와야 한다. 정상 코드·사용자 기록은 바꾸지 않으며 `failure-injection.json`에 근거가 남는다.

## 작업대 시야 · 2026-10-26

범위는 균형·분리 첫 작업장과 입구다. [설계/83장 비교](../art/workspace-camera/v01/review.html), [검증과 한계](../reports/2026-10-26/WORKSPACE_CAMERA.md)를 함께 읽는다. 기존5512 서버와 `AUDIT_NODE_MODULES`의 Playwright를 사용하며 실제 개인 브라우저 저장을 사용하지 않는다. Windows의 검증 프로세스에만 다음 임시 경로를 지정한다. 전역 환경이나 자동 정리를 바꾸지 않는다.

```powershell
$env:TEMP = 'D:\mumumetro\tmp\browser-validation'
$env:TMP = $env:TEMP
node tools/probe-workspace-camera.cjs after
node tools/probe-workspace-camera.cjs after --portrait
node tools/probe-workspace-camera.cjs after --landscape
node tools/check-workspace-camera-views.cjs after
node tools/check-workspace-camera-views.cjs after-portrait
node tools/check-workspace-camera-views.cjs after-landscape
node tools/check-workspace-camera-controls.cjs
```

구도 검사는 입구만 준비하고 실제 컨트롤러 입력으로 접근한다. 검사기가 경로를 알고 `camYaw`를 조향하며, 걸어가는 도중 발 좌표를 직접 바꾸지 않는다. 본편 입력 검사와 구분한다. 장치 GPU 마스크·근거리 점유와 별도로 장치 경계8점/몸9표본을 확인한다. 옆/뒤에서 장치가 화면 밖인 값은 측정 불가다. 세로·가로는 실제 터치 컨텍스트다.

`run-workspace-camera-case.cjs input|balance|sift|shadow|coop`는 기존 검사의 조건을 유지하고 출력만 이번 근거 폴더로 격리한다. `input`은 실제 키보드/마우스/터치·운반·점프/놓기다. `balance`는 범선부터 실제 보행으로 진행하고, `sift`는 범선/착륙 후 신전 입구를 준비해 이후 연속 진행한다. `coop`는 교사 PC 서버 방식의3브라우저 공유 명령·문 통과 보행·개인 저장 분리이며 실제 학생 기기 시험이 아니다. `shadow`의 모델 대체 검사에서는 실제 GLB 요청이 차단됐는지도 센다.

고장 주입은 브라우저의 소스 응답 또는 검사 컨텍스트만 바꾸며 작업 트리/개인 저장을 수정하지 않는다.

```powershell
node tools/probe-workspace-camera.cjs after --fault=workspace
node tools/check-workspace-camera-views.cjs after-fault-workspace
node tools/probe-workspace-camera.cjs after --fault=follow
node tools/check-workspace-camera-views.cjs after-fault-follow
node tools/check-workspace-camera-controls.cjs --fault=late
```

두 `probe`는 고장 상태의 동선을 완주해 종료0이 될 수 있다. 뒤의 구도 판정은 의도한 가림/급이동으로 **종료1**이 나와야 한다. `--fault=late`는 현재 방에 다른 방 기둥이 들어가고 발 위치가 바뀌는 진단으로 종료1이어야 한다. 브라우저 예외·준비 실패를 검출 성공으로 세지 않는다.

`measure-workspace-camera.cjs`는 다른 캡처/Blender 작업이 끝난 뒤 단독 실행한다. 변경 전/후·두 방·정지/이동8경우에서30준비/120RAF를 기록한다. 목표 입력이 같아도 카메라/일부 발 경로는 달라져 FPS 향상의 인과 증명이 아니다. CPU step·제출·RAF·렌더 호출·JS 힙과 GPU 바이트를 구분한다.

`review-workspace-camera.cjs`는 비교/도면을, `archive-workspace-camera.cjs`는121항목·고장3종·30목표/제품 일치·이미지 링크·447기존파일/222자산/453빌드를 대조한다. 교실 결과는 모든 단언 후 기록되는5개 시나리오 문자열이며, 수집기는 별도의 참가/대기 근거도 확인한다. 기본 소스·저장·오디오 검사는 계속 별도로 실행한다.

`before`/`goal`은 보존한 기준/시제품 응답이다. 기존 `baseline.json`을 덮어쓰지 않는다. `install-workspace-camera.cjs`는 검사가 아니라 검증한6파일을 복사하는 도구이며, 현재 해시가 기준 또는 직전 설치와 같을 때만 실행한다. 일반 검증에서 반복 실행하지 않는다. Blender 원본과 현재 자산을 삭제하지 않는다.
