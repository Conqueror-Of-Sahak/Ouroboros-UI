param([string]$ProjectRoot)
$ErrorActionPreference='Stop'
# Isolated parameter binding reproduces the reported empty-script-root context.
$broken=[scriptblock]::Create('param([string]$PayloadRoot=(Split-Path -Parent $PSScriptRoot)); "BOUND"')
$reproduced=$false
try {& $broken | Out-Null} catch {$reproduced=$_.Exception.Message -match 'empty string'}
if(!$reproduced){throw 'The empty-root default-expression failure was not reproduced.'}
$files=@('build-tools/Apply-SC4-Update.ps1','build-tools/Validate-SourceInputs.ps1','tests/Test-LegacyInstaller.ps1','tests/Test-VcpkgManifests.ps1','Build-AIO.ps1')
foreach($relative in $files){
 $tokens=$null;$errors=$null
 $ast=[System.Management.Automation.Language.Parser]::ParseFile((Join-Path $ProjectRoot $relative),[ref]$tokens,[ref]$errors)
 if($errors.Count){throw "Parse failure: $relative"}
 $binding=[scriptblock]::Create($ast.ParamBlock.Extent.Text+"`n'BOUND'")
 $result=& $binding
 if($result -cne 'BOUND'){throw "Default binding failed: $relative"}
 Write-Output "PASS: empty-root default binding: $relative"
}
Write-Output 'Original error reproduced; all five repaired parameter blocks bind without script-path variables.'
