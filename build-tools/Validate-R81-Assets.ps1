param([string]$ProjectRoot=(Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference='Stop'
. (Join-Path $ProjectRoot 'build-tools/Assert-R81Assets.ps1')
Assert-R81Assets $ProjectRoot
