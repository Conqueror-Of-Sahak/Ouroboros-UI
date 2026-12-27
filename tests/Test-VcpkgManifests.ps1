param([string]$ProjectRoot='')
if([string]::IsNullOrWhiteSpace($ProjectRoot)) {
    $validationScriptPath=$PSCommandPath
    if([string]::IsNullOrWhiteSpace($validationScriptPath)){$validationScriptPath=$MyInvocation.MyCommand.Path}
    if([string]::IsNullOrWhiteSpace($validationScriptPath)){throw 'Run this validation script from its extracted file, or supply -ProjectRoot.'}
    $ProjectRoot=[IO.Path]::GetDirectoryName([IO.Path]::GetDirectoryName($validationScriptPath))
}
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
. (Join-Path $ProjectRoot 'build-tools/Test-VcpkgManifests.ps1')
$temp=Join-Path ([IO.Path]::GetTempPath()) ('ouroboros-manifest-tests-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $temp | Out-Null
function Reset-Manifests {
    foreach($component in @('OuroborosHUD','OuroborosDialogue','GridInventory')) {
        $relative='native/'+$component+'/vcpkg.json'
        $target=Join-Path $temp $relative
        New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
        Copy-Item -LiteralPath (Join-Path $ProjectRoot $relative) -Destination $target -Force
    }
}
function Expect-Rejection([string]$Expected) {
    $rejected=$false
    try { Test-VcpkgManifests $temp } catch {
        if($_.Exception.Message -notlike $Expected){throw}
        $rejected=$true
    }
    if(!$rejected){throw "Invalid manifest was accepted: $Expected"}
}
function Change-Name([string]$Component,[string]$Name) {
    $path=Join-Path $temp ('native/'+$Component+'/vcpkg.json')
    $value=Get-Content -LiteralPath $path -Raw | ConvertFrom-Json
    $value.name=$Name
    $value | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $path -Encoding UTF8
}
try {
    Reset-Manifests
    Test-VcpkgManifests $temp
    Test-VcpkgManifests $temp
    Change-Name 'OuroborosHUD' 'Ouroboros-ouroboros-hud'
    Expect-Rejection '*Invalid vcpkg package name*OuroborosHUD*'
    Reset-Manifests
    Change-Name 'OuroborosDialogue' 'Uppercase-dialogue'
    Expect-Rejection '*Invalid vcpkg package name*OuroborosDialogue*'
    Reset-Manifests
    Change-Name 'GridInventory' 'con'
    Expect-Rejection '*Invalid vcpkg package name*GridInventory*'
    Reset-Manifests
    Set-Content -LiteralPath (Join-Path $temp 'native/OuroborosHUD/vcpkg.json') -Value '{broken' -Encoding UTF8
    Expect-Rejection '*Cannot parse native dependency manifest*'
    Reset-Manifests
    Remove-Item -LiteralPath (Join-Path $temp 'native/GridInventory/vcpkg.json')
    Expect-Rejection '*Missing native dependency manifest*GridInventory*'
    Write-Host 'PASS: valid manifests, repeat validation, uppercase names in two targets, reserved name, malformed JSON and missing file.'
} finally {
    Remove-Item -LiteralPath $temp -Recurse -Force
}
