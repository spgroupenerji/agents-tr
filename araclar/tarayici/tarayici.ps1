# Windows giriş noktası: bütün iş tek uygulamada, tarayici.mjs içinde yürütülür.
# Kullanım: tarayici.ps1 ac [--ayri] [--sahib kimlik] [--port N] | tarayici.ps1 kapat --pid N [--sahib kimlik] | tarayici.ps1 durum | tarayici.ps1 ab [--oturum ad] <agent-browser komutu> | tarayici.ps1 cd [--oturum ad] <chrome-devtools komutu>
param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Argumanlar)

$ErrorActionPreference = 'Stop'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error 'Node.js bulunamadı. Node.js 22.13 ya da üzeri kurulu olmalı ve PATH içinde görünmeli.'
    exit 1
}
& node (Join-Path $PSScriptRoot 'tarayici.mjs') @Argumanlar
exit $LASTEXITCODE
