param([string]$Clang='clang++',[string]$Rust='rustc')
$ErrorActionPreference='Stop'
$dest = Join-Path $PSScriptRoot '../../assets/v2/landscape.wasm'
$obj = Join-Path ([IO.Path]::GetTempPath()) ("mumu-grove-" + [guid]::NewGuid() + ".o")
try {
    & $Clang --target=wasm32-unknown-unknown -std=c++17 -O3 -ffreestanding -nostdlib -fno-exceptions -fno-rtti -c (Join-Path $PSScriptRoot 'grove.cpp') -o $obj
    if ($LASTEXITCODE) { throw "C++ compilation failed" }
    & $Rust --edition=2021 --target wasm32-unknown-unknown --crate-type cdylib -C opt-level=3 -C panic=abort -C strip=symbols -C "link-arg=$obj" (Join-Path $PSScriptRoot 'landscape.rs') -o $dest
    if ($LASTEXITCODE) { throw "Rust link failed" }
} finally {
    if (Test-Path -LiteralPath $obj) { Remove-Item -LiteralPath $obj }
}
