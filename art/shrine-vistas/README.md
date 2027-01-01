# 여섯 사당 주변 풍경
## 사당에서 돌아오는 길 · 해안 장치와 시간의 문

[편집할 Blender 파일](afterglow.blend) · [제작 스크립트](afterglow.py) · [게임 화면 사진첩](../../reports/2026-12-31/afterglow/album.html)

**모형은 한 곳에 한 묶음씩 여섯 벌**이다. 사당에 들어가는 문, 구슬을 얻고 나서 달라지는 해안, 정화 뒤의 금빛 풍경은 진행 조건이 다르다. 이 묶음은 구슬에 반응한다. 정화를 미뤄도 볼 수 있다.

- 제비, 꽃, 움직이는 부품까지 48개 오브젝트다. 조립한 Blender 파일에서 가로로 세 곳씩 두 줄로 확인할 수 있다. `studies/traveller.blend`의 항해사 돌판을 읽는다. 이 원본도 보존한다.
- 웹에 내보낼 때는 조립용 위치를 적용하기 전에 각각의 회전축과 받침면을 원점에 둔다. 실제 위치는 `src/v2/stir.js`가 정한다. 해시계의 판과 뚜껑, 용광로 돌문과 손잡이, 종과 추, 시간의 바늘은 따로 움직인다.
- `Glaze`에는 색, `Finish`의 첫 값에는 돌과 나무 0, 금속 1, 빛이 드는 유리 2를 저장한다. 초승달 디딤돌의 윗면은 발이 닿는 높이, 일반 바닥은 아래쪽을 기준으로 한다. 블렌더와 게임의 축 변환은 `build.py`의 공통 함수를 쓴다.
- 입구의 꽃은 한 모델을 땅 높이에 맞춰 반복한다. 풀이 돌판과 겹치는 두 자리는 다른 들꽃의 난수 순서를 바꾸지 않고 비운다. 모래 언덕 여덟 곳은 실제 경사에 맞춰 게임에서 한 번에 그린다. 쇳조각을 주우면 가운데의 높이와 흙 색만 바꾼다. `Iron`은 종추를 감싸는 고리의 4분의 1이다. 네 조각이 모이면 한 바퀴를 이루고, 종을 울릴 때는 추와 함께 움직인다. `Trinket`은 자석에 붙지 않는 유리 장식이다.
- 가마의 세 디딤돌은 위층까지 높이 차를 약 1.07m로 나눈다. 마지막 냉각판 아래까지 석재 바닥이 이어진다. 상자는 안쪽 불꽃 무늬 선반에 놓고 여는 판정은 선반 밑에 선 캐릭터의 발을 기준으로 한다.
- 여섯 개를 모두 합쳐 134,692 삼각형, 압축 파일 합계 1,403,416바이트다. 한 곳은 36,000 삼각형 미만, 330KiB 미만, 여섯 곳은 1,400KiB 미만을 검사한다. 실제 화면에는 위치와 진행도에 따라 필요한 부품만 보인다.

### 다시 만들기

저장소 루트에서 다음 명령을 차례로 실행한다. 첫 두 명령은 이 작업에서 만든 Blender 원본과 배포용 파일을 다시 쓴다. 파일을 바꾸지 않고 확인할 때는 마지막 명령만 사용한다.

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" --background --factory-startup --disable-autoexec -t 3 --python-exit-code 1 --python art/shrine-vistas/afterglow.py
node tools/pack-afterglow.mjs
node tools/pack-afterglow.mjs --check
```

원본 GLB는 `assets/models/shrine-vistas/awaken-*.glb`, gzip 묶음은 `assets/v2/rooms/awaken-*.bin`으로 둔다. `src/v2/afterglow.js`의 목록과 Blender 오브젝트 이름이 맞아야 한다. 화면에 보이는 부품을 교체하더라도 퍼즐 판정이나 저장값은 바꾸지 않는다.

## 세 번째 편집본 · 달의 수로와 네 회랑

[Blender 원본](valleys-iii.blend) · [게임 화면 비교](../../reports/2026-12-31/moon-garden/index.html) · [제작과 확인 기록](../../reports/2026-12-31/moon-garden/README.md)

줄등을 공유하던 그림자·체·세 모습·시간의 사당 네 곳을 다듬었다. 균형과 불의 사당, 해안의 입구 모형은 두 번째 편집본을 계속 사용한다.

- 그림자의 사당에는 등나무와 수로, 폭포, 다리의 진주등, 안내판과 돌아가는 문의 프레임을 만들었다. 다리의 금빛은 앞방 관문이 열렸을 때만 켜진다. 그림자 퍼즐의 바닥에는 이 효과가 닿지 않는다.
- 체의 사당은 풍차, 시간의 사당은 나선 화석, 세 모습의 사당은 물결 난간과 물방울 원판을 쓴다. 풍차 날개와 회전축은 같은 중심을 쓴다.
- Blender에서 `Glaze` 정점 색과 `Finish` UV를 보존한다. 첫 성분 4는 유백색 유리, 5는 잎, 6은 폭포, 7은 꽃송이, 8은 귀환문 풍경, 9는 다리 바닥, 10은 풍차 날개, 11은 진주등이다.
- 웹 모델은 부품당 원본 하나에 `stations` 배치 목록을 넣는다. 각 행은 x, y, z, Y축 회전각(라디안), 배율 순서다. Blender 원본에는 같은 형상을 공유하는 편집용 복제본이 보인다. 바깥쪽에 뺀 `_Far`는 원경용이고 안내판과 등불 수레 등은 게임에서 위치를 조정하는 부품이다.
- `src/v2/shrineVista.js`와 `shrineGallery.js`에서 배치와 재질을 다룬다. 안내판 글과 잠금 해제는 `moonRecords.js`가 퍼즐의 실제 상태를 읽어 그린다.
- `instruments.py`에서 거울 받침과 두 등불 장치의 부품 12종을 만든다. `moonInstruments.js`가 게임 안의 회전축, 실험 화면, 가림판 수레, 등불 머리에 끼운다. 거울의 배경은 방의 폭과 높이로 계산한 회랑이다. 광선과 그림자는 원래 퍼즐 계산 결과를 그대로 표시한다.
- 실험 장치 뒤쪽의 `NightWatch`에는 기둥 바깥을 감싼 올빼미와 안쪽 뒷판이 있다. 눈에는 진주등과 같은 마감을 써서 세 번째 다리와 함께 금빛으로 변한다. 정면에서는 부조를 그리지 않는다. 마지막 다리에서 신전을 볼 때는 화면, 진행등과 그 세공 부품이 함께 사라진다.

### 새 풍경 다시 만들기

모형을 다시 만들 때만 Python용 Zopfli가 필요하다. 아래 첫 줄은 이 폴더에서만 쓰는 압축 도구를 준비한다. 게임과 CI에서는 표준 gzip으로 압축을 푼다. 원래 GLB와 각 압축 해제 결과를 바이트 단위로 대조한다.

저장소 루트에서 실행한다. 한 곳만 손볼 때에는 Blender 내보내기 명령에 `-- shadow`, 패키징 명령에 `shadow`를 붙인다. 편집용 원본은 전체를 내보낼 때에만 `tmp/shrine-garden/valleys-iii.blend`에 저장된다. 이전 편집본의 수작업을 확인한 후 별도 이름으로 보관한다.

```powershell
uv pip install --python (Get-Command python).Source --target tmp/shrine-garden/encoder --no-deps --only-binary=:all: "zopfli==0.2.3.post1"
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background --factory-startup --python-exit-code 1 --python art/shrine-vistas/garden.py
node tools/pack-moon-garden.mjs
node tools/check-moon-garden.mjs
node tools/pack-shrine-models.mjs --check
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background --factory-startup --disable-autoexec 'tmp/shrine-garden/valleys-iii.blend' --python-exit-code 1 --python art/shrine-vistas/inspect_source.py
```

## 첫 번째와 두 번째 편집본

[두 번째 검수 화면](../../reports/2026-12-28/guardian-regalia/index.html) · [두 번째 편집본](valleys-ii.blend) · [첫 번째 검수 화면](../../reports/2026-12-28/shrine-vistas/index.html) · [첫 번째 편집본](valleys.blend)

두 번째 편집본에는 지붕 끝 금장과 종, 다리 장식, 계곡 사이의 암봉, 얼음과 화산 분출구를 추가했다. 아래 명령은 두 번째 편집본을 만든다.

Blender 5.2에서 생성한 웹 2.0용 모델이다. 첫 컬렉션에는 입구 여섯 개가 있고, 사당별 컬렉션에는 먼 산맥 `Range`, 중경의 계곡과 수로 `Vale`, 가까운 회랑 장식 `Court`가 있다. 뷰포트에서는 컬렉션끼리 겹치지 않도록 내보낸 뒤 위치를 옮겼다. 특정 오브젝트를 직접 GLB로 내보낼 때는 위치를 원점으로 되돌린 사본을 쓴다.

### 두 번째 편집본 재제작

이전 제작 절차로 여섯 풍경을 한꺼번에 내보내면 새 회랑 네 곳도 바뀐다. 두 번째 편집본을 다시 만든 경우 위의 세 번째 편집본 생성·압축·확인을 마지막에 실행한다.

저장소 루트에서 실행한다. 재생성하면 이 폴더의 편집본과 해당 GLB가 바뀌므로 직접 수정한 모델은 먼저 다른 이름으로 보존한다.

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background --factory-startup --python-exit-code 1 --python art/shrine-vistas/build.py
node tools/pack-shrine-models.mjs
node tools/pack-shrine-models.mjs --check
```

- 바닥은 웹에서 높이 0m다. 불 사당 제단만 3.2m다. Blender 좌표는 웹의 (x, −z, y)다.
- 정점 색은 Glaze에 저장한다. UV의 첫 성분 0은 돌, 1은 금속, 2는 발광 유리, 3은 흐르는 물과 용암에 쓴다.
- `src/v2/shrineVista.js`는 GLB의 이름과 위 속성을 읽는다. 해안의 탑과 기단은 현장 좌표와 충돌 영역을 맞추고, 부두는 기존 통로 폭을 쓴다. 별도 배경은 퍼즐의 광선 판정에서 뺐다.
- `src/v2/roomPacks.js`에 압축본을 등록한다. 압축을 읽지 못하면 GLB를 쓰고 모델도 없으면 기존 입구와 배경을 유지한다.
