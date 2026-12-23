param([string]$Clang='clang++')
$ErrorActionPreference='Stop'
if (!(Get-Command $Clang -ErrorAction SilentlyContinue)) {
    # Unity Hub이 함께 설치한 clang도 같은 일을 한다.
    $found = Get-ChildItem -Path (Join-Path $env:ProgramFiles 'Unity/Hub/Editor/*/Editor/Data/PlaybackEngines/WebGLSupport/BuildTools/Emscripten/llvm/clang++.exe') -ErrorAction SilentlyContinue | Select-Object -First 1
    if (!$found) { throw 'clang++를 찾지 못했다. -Clang으로 경로를 알려 준다.' }
    $Clang = $found.FullName
}
$dest = Join-Path $PSScriptRoot '../../assets/v2/terrain.wasm'
$obj = Join-Path ([IO.Path]::GetTempPath()) ("mumu-terrain-" + [guid]::NewGuid() + ".o")
$linker = Join-Path (Split-Path (Get-Command $Clang).Source) 'wasm-ld.exe'
try {
    # -ffp-contract=off: 곱셈과 덧셈을 합치면 마지막 비트가 달라진다.
    & $Clang --target=wasm32-unknown-unknown -std=c++17 -O3 -ffp-contract=off -ffreestanding -nostdlib -fno-exceptions -fno-rtti -fvisibility=hidden -c (Join-Path $PSScriptRoot 'terrain.cpp') -o $obj
    if ($LASTEXITCODE) { throw 'C++ compilation failed' }
    & $linker --no-entry --export-dynamic --strip-all --initial-memory=1048576 -z stack-size=65536 $obj -o $dest
    if ($LASTEXITCODE) { throw 'WASM link failed' }
} finally {
    if (Test-Path -LiteralPath $obj) { Remove-Item -LiteralPath $obj }
}
Get-Item $dest | Select-Object Name, Length
