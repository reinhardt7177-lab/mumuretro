# 서쪽 솔숲과 안개나루 등불

[게임 시점](road.jpg) · [숲길 근접](near.jpg) · [호수 근접](boat.jpg) · [Blender 원본](../../../art/fog-harbor/reed.blend)

## 화면 비교

플레이 화면은 로컬 Chrome에서 촬영했다. 근접 사진은 같은 게임 장면에서 검수용 카메라를 옮겨 찍었다. 시간에 따라 바람, 빛, 물등의 위치가 조금씩 달라진다.

| 구간 | 교체 전 | 교체 후 |
| --- | --- | --- |
| 서쪽 솔숲에서 돌문으로 | [이전](before-road.jpg) | [현재](road.jpg) |
| 매듭과 쪽지 | [이전](before-near.jpg) | [현재](near.jpg) |
| 비탈 받침 | [이전](before-hill.jpg) | [현재](hill.jpg) |
| 물고기 종과 반달 종 | [이전](before-arch.jpg) | [현재](arch.jpg) |
| 호수 물등 | [이전](before-boat.jpg) | [현재](boat.jpg) |

[휴대폰 세로](walk-390.jpg) · [휴대폰 가로](walk-844.jpg) · [태블릿 세로](walk-768.jpg) · [태블릿 가로](walk-1024.jpg) · [답신](return.jpg)

## 구현과 재현

- 길등 9개와 물등 10개가 청록 처마, 매듭, 밀봉한 쪽지와 창살 문양을 공유한다. 첫 길을 비추는 길등과 종 퍼즐 뒤 나타나는 물등은 따로 표시한다.
- 길등은 삼각형 2,464개에서 196개, 물등은 2,596개에서 236개로 바뀐다. 전환 거리는 플레이어 기준 기본 14m, 저부하 설정 9m다. 거리별로 같은 모델을 묶어 그린다. 물결은 수면 높이에 고정한다.
- 디딤돌과 폐허의 깨진 돌, 들꽃, 종 문양은 게임에서 정점 색상을 사용해 지형 및 돌문과 함께 생성한다. 기존 퀘스트 조건, 충돌, 저장 형식은 유지했다.
- Blender 5.2에서 [제작 스크립트](../../../art/fog-harbor/lamps.py)를 실행한 뒤 `node tools/pack-fog-lamps.mjs`로 묶는다. 다시 생성하면 원본도 갱신되므로 수동 수정분을 먼저 보존한다. 배포 모델은 212,208바이트다.

## 검사

[로컬 자동 검사 기록](checks.json) · 스마트폰 화면은 Chrome에서 크기와 터치 입력을 모사했다. 실기기 프레임은 측정하지 않았다.

```sh
node tools/check-fog-lamps.mjs
node tools/serve-local.cjs 5512
```

서버를 켜 두고 Playwright 사용이 가능한 별도 터미널에서 두 검사를 차례로 실행한다. 격리된 저장과 모의 방문자 집계 요청을 사용한다.

```sh
node tools/play-isolated.cjs tools/check-lantern-play.cjs
node tools/play-isolated.cjs tools/check-fog-harbor-play.cjs
```
