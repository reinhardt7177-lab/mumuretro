# 사당 뒤에 깨어나는 무무 행성 Implementation Plan

> Superpowers의 executing-plans 방식으로 현재 프로젝트에서 순차 실행하고 마지막에 독립 검토한다.

**Goal** 여섯 사당의 변화와 지운 답, 여신 정화, 새 질문과 출항을 실제 걸을 수 있는 한 여정에 연결한다.

**Architecture** 저장은 기존 journey와 coast를 사용한다. 지형·퍼즐·목적지 계산을 표현과 분리한다. 기존 장치와 같은 좌표를 쓰는 Blender 부품만 필요할 때 불러온다.

**Tech Stack** Three.js r160, ES modules, Blender 5.2, Node, Chrome.

**Spec** [의견서](../../../reports/2026-12-31/studio-review/CODEX-REVIEW.md)와 적용 요청. 사용자가 선택한 첫 자동 착륙, 항해 중 정비 4곳, 마지막 숫자 고리, 여섯 구슬·여신, 선택 길 안내, 통합 저장을 보존한다.

## Global Constraints

기존 로컬 변경을 그대로 두고 같은 작업 폴더에서 구현한다. 사용자 저장과 방문자 집계는 건드리지 않는다. 라이브 배포나 커밋은 포함하지 않는다. 모든 UI는 기기별 가용 공간과 터치, 키보드, 패드, 움직임 줄이기를 고려한다. 브라우저는 play-isolated 도구로 한 번에 하나만 실행한다.

## Review Focus

- 구슬만 받은 상태와 정화를 마친 상태가 혼동되거나 기존 정화 보상이 사라지지 않아야 한다.
- 해안 이변이 이미 깨어난 상태, 정화 미룸, 건너뛰기, 수동 지도 핀과 재진입을 확인한다.
- 정비를 건너뛸 때, 미리 했을 때, 구식 갑판 저장, 종장 중간 저장, 항로와 엽서가 보전돼야 한다.
- 전투 코치는 위험 표시와 터치 대상을 가리지 않으며 마법 회복을 고려한다.
- 여섯 번째 사당의 변화는 여섯 구슬을 얻은 시점부터 즉시 나타나고 후일담에도 남으며 선택 퀘스트와 충돌하지 않아야 한다.

### Task 1: 지도와 정화
- [x] tools/check-afterglow.mjs의 map 검사로 세 상태와 특수 목적지를 구별한다.
- [x] src/v2/atlas.js에서 사당 표시와 장소 목록을 같은 함수로 그린다. play.js의 지도, 수첩과 입구, index.html과 assets/v2의 크기를 연동한다.
- [x] 정화 시작·귀환 선택이 기존 저장·재도전에 연결되는지 확인한다. 구슬 선저장을 확인한 다음 사용자가 고른다.
- [x] node tools/check-afterglow.mjs map 및 지도·입구 조작을 검증한다.

### Task 2: 이변과 수첩
- [x] tools/check-afterglow.mjs trail에서 120개 사당 순서, 아직 열지 않은 곁길, 수동 핀 복구와 시간의 문 우선을 검증한다.
- [x] src/v2/itinerary.js와 여행 수첩에 해안 흔적·소문 경로, 세 번째 구슬의 변화, 마지막 새 수첩과의 연결을 추가한다. play.js에서 적용·취소와 저장을 연결하고 시스템 문체를 통일한다.
- [x] node tools/check-afterglow.mjs trail 및 기존 경로·저장 검사 후 실제 획득과 복원을 확인한다.

### Task 3: 항해 중 정비
- [x] tools/check-afterglow.mjs voyage로 32가지 엔진 복원과 4 + 1 제약, 구식 기록을 먼저 검증한다.
- [x] src/v2/engine.js, starship.js, play.js와 수첩에서 항해 중 첫 네 장치 정비·부분 저장과 종장 마지막 조작을 연결한다.
- [x] node tools/check-afterglow.mjs voyage 및 기존 엔진·종장 검사 후 범선 조작을 확인한다.

### Task 4: 첫 전투 안내
- [x] tools/check-afterglow.mjs lesson에서 눈벽·바람·공중 결정·마법과 회복 조건, 숨길 시점을 먼저 검사한다.
- [x] src/v2/moonLesson.js와 play.js에 본편 전용 짧은 안내와 실제 입력 강조를 연결한다. 보스 규칙과 무기 조합은 보전한다.
- [x] node tools/check-afterglow.mjs lesson 및 기존 전투 검사 후 브라우저에서 입력·가림을 확인한다.

### Task 5: 여섯 장소와 Blender
- [x] tools/check-afterglow.mjs world로 다섯 해안과 시간의 장면, 저용량 모델 및 비동기 교체 실패 시 기존 놀이 유지를 확인한다.
- [x] art/shrine-vistas에서 여행자 돌판을 포함한 여섯 장치와 변화의 표지를 만들고 asset을 검증·압축한다.
- [x] src/v2/stirred.js와 scenes.js, 시간의 눈언덕과 해안에 장면을 붙인다. 원본 바닥·동작 축과 길을 지킨다. 색, 실루엣, 움직임과 새 행동으로 장소를 구별한다.
- [x] node tools/check-afterglow.mjs world 및 여섯 위치의 플레이 화면, 동작, 재접속과 실패 대체를 확인한다.

### Task 6: 실제 플레이와 최종 검증
- [x] tools/play-isolated.cjs로 실제 이동·입력·새로고침, 여섯 사당과 후일담, 데스크톱·세로·가로·태블릿·확대·저화질을 확인한다.
- [x] 판정 오류와 화면 겹침을 고친 뒤 전체 CI의 명령, 빌드, 저장, 음원과 포장 결과를 확인한다.
- [x] reports/2026-12-31/afterglow, SECOND_BRAIN.md, tools/TESTING.md에 사진과 정량 근거, 재현 방법을 남기고 검토한다.
