# 무무 행성 · 전투 조작 화면 검수

사당 안의 회피·검·총·마법 네 버튼과 야외의 활·필살기까지 같은 청록 바탕과 황동 테두리로 통일했습니다. 아이콘과 기술명을 가운데 맞추고 단축키와 탄약, 충전 게이지의 자리를 분리했습니다. 모바일은 기술명과 아이콘을 우선합니다.

![여신전 조작](balance-key-1280-720-controls.png)

![야외 조작](field-key-1280-720-controls.png)

## 실제 화면

| 전투 | 화면 |
| --- | --- |
| 균형 | [1280×720](balance-key-1280-720.jpg) · [761×481](balance-key-761-481.jpg) |
| 그림자 | [터치](shadow-touch-390-844.jpg) |
| 분리 | [PC](sift-key-1280-720.jpg) |
| 물 | [세로](water-touch-390-844.jpg) · [가로](water-touch-844-390.jpg) |
| 불꽃 | [터치](fire-touch-390-844.jpg) |
| 시간 | [PC](strata-key-1280-720.jpg) |
| 야외 훈련 | [PC](field-key-1280-720.jpg) · [세로](field-touch-390-844.jpg) · [작은 창](field-key-512-384.jpg) · [짧은 가로](field-touch-422-195.jpg) |
| 루미라 | [PC](moon-key-1280-720.jpg) · [짧은 가로](moon-touch-482-320.jpg) |

## 확인 방법

- 검과 회피, 별총 연사와 속사, 충전 마법을 실제 브라우저 입력으로 확인했습니다. 터치로 회오리 베기·서리 가르기·제비 베기·별내림까지 실행하고 연습 메뉴를 양방향으로 넘겼습니다.

- [레이아웃 측정값](layout.json)은 Chrome에서 전투 종류와 화면 크기를 조합한 58개 사례입니다. 여신 6명, 야외 훈련, 루미라전의 버튼 304개를 측정했습니다. 가장 작은 버튼은 짧은 변이 44 CSS 픽셀이었습니다. 위치와 글자 정렬, 탄약 표시 간격, 다른 조작과 겹침, 버튼 중심을 눌렀을 때의 대상을 확인했습니다.
- 1280×720, 1024×768, 768×1024, 390×844, 844×390과 각각의 절반 크기를 포함합니다. 모바일은 PC에서 터치 입력과 화면 크기를 모사했습니다. 모든 여신에 모든 해상도를 조합한 전수 검사와 실기기 검사는 이번 범위에 포함하지 않았습니다.
- [저장소 검사](checks.json) 67개를 로컬에서 통과했습니다. 브라우저 검사는 실제 저장과 방문자 집계를 분리해 실행했습니다.

```powershell
node tools/play-isolated.cjs tools/check-combat-ui.cjs
node tools/play-isolated.cjs tools/check-arena-controls.cjs
node tools/play-isolated.cjs tools/check-arena-controls.cjs --touch
node tools/play-isolated.cjs tools/check-arsenal-play.cjs
$env:VIEWPORT='390x844'
node tools/play-isolated.cjs tools/check-arsenal-play.cjs --quick --touch
node tools/play-isolated.cjs tools/check-arts-play.cjs --touch
```
