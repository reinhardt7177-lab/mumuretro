# 첫 교전에서 멈칫하던 구간

처음 적이 나타날 때 캐릭터와 공격 예고가 한동안 멈추는 현상을 줄였다. 비교한 구간은 **전투 단추가 처음 보인 뒤 60프레임**이다. 첫 페이지를 여는 데 걸린 시간과는 구분한다.

## 재현과 원인 확인

[첫 교전 검사](../../tools/check-first-clash.cjs)는 새 Chrome 프로필에서 준비 화면을 열고 약 1.3초 뒤 키보드 또는 터치로 전투에 들어간다. 매 프레임의 시작 간격과 실행 시간, 실제 입력 시각을 분리해 기록한다. `--trace`를 주면 WebGL의 셰이더 연결과 버퍼 전송, 프레임 지연을 일으킨 긴 작업도 함께 수집한다.

처음 루미라를 깨웠을 때 가장 긴 간격은 199.9ms였다. 같은 실험에서 소리를 끄면 183.2ms, 렌더링을 몇 프레임 미루면 약 185ms였다. 전투 단추만 숨긴 경우에도 181.2ms였다. 적 이름·생명·공격 예고가 들어간 상단 표시를 숨긴 경우에는 27.4ms로 내려갔다. 이 실험은 최초 배치와 글자 그리기가 큰 영향을 준다는 근거다. 개별 글꼴이나 드라이버의 소요 시간까지 특정하지는 않았다.

[시작 화면](../../index.html)이 가리고 있는 동안 실제 전투창의 대표적인 숫자, 한글, 하트와 테두리를 한 번 그린다. 준비 중인 전투창은 `inert`로 입력과 접근성 트리에서 빠진다. [플레이 시작](../../src/v2/play.js) 때 현재 상태로 먼저 교체한다. [화면 스타일](../../assets/v2/expedition.css)에서 좁은 화면의 조종간 뒤 흐림도 줄였다. 생명이 여덟 칸일 때는 하트를 한 줄에 유지하고 적 이름을 짧게 표시한다.

## 이 컴퓨터에서 측정한 예

| 전투와 CSS 화면 | 입력 | 수정 전 최장 간격 | 수정 후 최장 간격 |
| --- | --- | ---: | ---: |
| 루미라 1280×720, 추적 켬 | E | 199.9ms | 32.8ms |
| 무기 연습 1280×720 | E | 115.2ms | 28.9ms |
| 역풍의 편지 195×422, DPR 2 | 터치 | 117.5ms | 25.8ms |
| 루미라 195×422, DPR 2 | 터치 | 95.3ms | 17.1ms |

별도 반복에서 1280×720 루미라의 최장 간격은 31.5~53.2ms였다. 422×195 역풍의 편지에서는 80.6ms까지 나왔다. 이 수치는 한 컴퓨터의 개별 실행 결과다. 작은 화면은 데스크톱 Chrome의 터치·화면 크기 에뮬레이션으로 확인했다. 다른 프로그램의 부하, 캡처 및 장치에 따라 달라질 수 있다.

## 같은 조건으로 검사하기

`node tools/serve-local.cjs 5512`로 서버를 먼저 실행한다. 브라우저의 Playwright 경로는 [검사 환경](../../tools/TESTING.md)을 따른다.

```powershell
$env:AUDIT_URL = 'http://127.0.0.1:5512'
node tools/play-isolated.cjs tools/check-first-clash.cjs boss --trace --check
node tools/play-isolated.cjs tools/check-first-clash.cjs spar=arsenal --check
node tools/play-isolated.cjs tools/check-travel-ui.cjs --hearts --images combat boss sparring
$env:VIEWPORT = '195x422'
$env:DPR = '2'
node tools/play-isolated.cjs tools/check-first-clash.cjs spar=relay --touch --images
```

실행마다 만든 `tmp/clash-*` 아래의 수치와 장면을 비교한다. `--check`는 첫 구간에서 90ms 이상인 프레임이 있는지 검사한다. 여러 브라우저를 동시에 돌려서 나온 결과로 게임의 평상시 프레임을 평가하지 않는다.
