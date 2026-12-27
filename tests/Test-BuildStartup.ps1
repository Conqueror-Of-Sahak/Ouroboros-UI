param([string]$ProjectRoot='')
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
if([string]::IsNullOrWhiteSpace($ProjectRoot)){$ProjectRoot=Split-Path -Parent $PSScriptRoot}
$packageManifest=Get-Content -LiteralPath (Join-Path $ProjectRoot 'build-tools/FixedPackage.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$tokens=$null;$errors=$null
$ast=[System.Management.Automation.Language.Parser]::ParseFile((Join-Path $ProjectRoot 'Build-AIO.ps1'),[ref]$tokens,[ref]$errors)
if($errors.Count){throw 'Build-AIO.ps1 has PowerShell syntax errors.'}
$guards=@($ast.FindAll({param($node)
    $node -is [System.Management.Automation.Language.IfStatementAst] -and
    $node.Clauses[0].Item1.Extent.Text -match '^\$packageManifest\.version\s+-ne\s+'
},$true))
if($guards.Count -ne 1){throw 'Expected one explicit build/runtime compatibility guard.'}
$guard=[scriptblock]::Create($guards[0].Extent.Text)
& $guard
Write-Output ('PASS: actual builder guard accepts '+$packageManifest.version)
$current=$packageManifest.version
foreach($version in @('Stability Candidate 4 (Fix 59)','Stability Candidate 4 (Fix 60)','Stability Candidate 4 (Fix 61)','Stability Candidate 4 (Fix 63)','Stability Candidate 3 (Fix 44)','')) {
    $packageManifest.version=$version
    $rejected=$false
    try {& $guard} catch {$rejected=$true}
    if(!$rejected){throw "Mismatched runtime was accepted: $version"}
}
$packageManifest.version=$current
Write-Output 'PASS: stale, future, unrelated and empty runtime versions are rejected.'
$launcher=Get-Content -LiteralPath (Join-Path $ProjectRoot 'RUN-ME.bat') -Raw
foreach($prefix in @('title ','echo ')) {
    if(($launcher -split '\r?\n') -cnotcontains ($prefix+'Ouroboros UI - '+$current)) {throw 'RUN-ME.bat banner does not match the runtime.'}
}
Write-Output 'PASS: RUN-ME.bat title and banner match the manifest.'
. (Join-Path $ProjectRoot 'build-tools/Stage-FixedPackage.ps1')
. (Join-Path $ProjectRoot 'build-tools/Repair-LegacyInstaller.ps1')
foreach($group in $packageManifest.installer.groups) {
    foreach($choice in $group.options){$null=Get-InstallerExpectedSettings $group $choice.id}
}
Write-Output 'PASS: all current choices resolve their own setting types; SWF and INI groups do not require script fields.'
$badGroup=[pscustomobject]@{field='layout'}
$rejected=$false
try {$null=Get-InstallerExpectedSettings $badGroup 'bars'} catch {
    if($_.Exception.Message -notlike "Installer group 'layout' requires a 'script' path*"){throw}
    $rejected=$true
}
if(!$rejected){throw 'Malformed script-based group was accepted.'}
$rejected=$false
try {$null=Get-InstallerExpectedSettings ([pscustomobject]@{field='unknown'}) 'x'} catch {
    if($_.Exception.Message -notlike "Unsupported installer group 'unknown'*"){throw}
    $rejected=$true
}
if(!$rejected){throw 'Unknown setting group was accepted.'}
Write-Output 'PASS: malformed and unsupported groups identify the exact setting instead of a generic property error.'
$result=Repair-LegacyInstaller $ProjectRoot $packageManifest
if($result.moved -ne 0 -or $result.restored -ne 0){throw 'Clean shipped source unexpectedly needed migration.'}
Write-Output 'PASS: all nine current option groups pass legacy repair without modifying clean source.'
Assert-FomodTemplate $ProjectRoot $packageManifest
Write-Output 'PASS: actual startup version guard, launcher, repair and FOMOD preflight. Native compilation not run.'
