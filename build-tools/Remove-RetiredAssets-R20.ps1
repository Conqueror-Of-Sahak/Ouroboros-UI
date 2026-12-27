$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$retired = Get-Content (Join-Path $PSScriptRoot 'RetiredAssets-R20.json') -Raw | ConvertFrom-Json
foreach ($relative in $retired) {
    $path = Join-Path $root $relative
    if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Force }
}
Write-Host 'R22: retired scrollbar arrows and superseded control atlas removed.'
