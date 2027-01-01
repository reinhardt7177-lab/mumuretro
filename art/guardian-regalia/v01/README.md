# 수호자의 예복과 전신 조형 연구

[장식 편집본](regalia.blend) · [게임 화면 비교](../../../reports/2026-12-28/guardian-regalia/index.html) · [검수 기록](../../../reports/2026-12-28/guardian-regalia/README.md)

웹 게임에는 기존 수호자 몸체와 `apparel.py`로 만든 장식이 함께 나온다. Blender에서는 여섯 세트를 가로로 나열했다. 내보낼 때는 각 세트의 원점을 수호자와 맞춘다. 색과 문양은 `sheets/front.png`에서 가져오고, 폭과 깊이는 스킬의 첫 조형 결과 `model.json`에서 구한 비율을 섞었다. 그림자 사당은 높은 등불에서 두 모서리가 맞닿는 것을 막기 위해 게임에서 장식의 가로를 0.985배, 깊이를 1.04배로 맞춘다.

## 로컬에서 다시 만들기

Blender 5.2.1과 사용자 제공 blender-character 9판을 사용했다. 원본 ZIP을 풀어 아래 `$S`를 그 안의 scripts 폴더로 지정한다. 재생성 시 같은 이름의 편집본과 GLB가 갱신되므로 수작업 수정분은 별도 경로에 보관한다.

```powershell
$ErrorActionPreference='Stop'
$env:PYTHONDONTWRITEBYTECODE='1'
$S=(Resolve-Path 'art/recovered-2026-12-29/character-skill-1227/blender-character/scripts').Path
$A=(Resolve-Path 'art/guardian-regalia/v01').Path
function Invoke-CharacterStep($scriptName) {
 & 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' -b --factory-startup --disable-autoexec -t 6 --python-exit-code 1 -P $scriptName -- @args
 if($LASTEXITCODE){throw $scriptName}
}
Invoke-CharacterStep "$A/sculpt.py" $S
Invoke-CharacterStep "$A/apparel.py" $S
node tools/pack-shrine-models.mjs
node tools/pack-shrine-models.mjs --check
```

`sculpt.py`는 정면과 왼쪽을 기준으로 몸체 단면과 기준점을 맞추고 반대편과 뒤의 일부 가려진 위치를 비례와 대칭으로 추정한다. `picture.py`가 그림을 읽고 `fit.py`가 입체 조형과 기준점을 만든다. 모델은 조각상으로 처리해 인물용 얼굴 확대와 머리카락 절차는 쓰지 않았다.

## 전신 후보 검수

```powershell
foreach ($name in 'shadow','sift','balance','water','fire','strata') {
    Push-Location -LiteralPath "$A/$name"
    try {
        New-Item -ItemType Directory -Path masks -Force | Out-Null
        Invoke-CharacterStep "$S/paint.py" marks.json base.blend result.blend 1024 masks
        Invoke-CharacterStep "$S/grade.py" marks.json result.glb proof
    } finally { Pop-Location }
}
Invoke-CharacterStep "$A/refit.py" $S shadow sift
```

각 폴더의 `proof/angles.png`와 방향별 대조판을 새로 확인한 뒤 해당 파일의 `proof/inspect.json`을 토대로 `review.json`을 새로 작성한다. 확인하지 못한 항목은 false로 남긴다. 같은 폴더에서 `Invoke-CharacterStep "$S/grade.py" marks.json result.glb proof review.json`으로 다시 검수할 수 있다. 기존 검수표는 생성 당시 파일에만 맞는다. 이번 전신 작업본은 모두 미통과 상태로 보관한다.

## 웹 적용

- 게임용 장식은 `assets/models/guardian-regalia/dress-*.glb`와 공용 `glaze.jpg`를 쓴다. UV0의 첫 성분은 광선 판정을 위한 볼록 조각 번호, 두 번째는 재질 번호다. UV1은 문양 좌표다.
- `src/v2/keeperCourt.js`가 기존 얼굴과 동작을 유지하며 장식을 붙인다. 불러오기 실패 시 기존 수호자가 남는다. 그림자 사당의 장식은 실제 투영에도 들어간다.
- [건축과 풍경](../../shrine-vistas/README.md)은 별도 Blender 파일에서 관리한다.
