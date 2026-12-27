[CmdletBinding()]
param(
    [Parameter(Position=0)][string]$ProjectRoot='F:\Sacred_Fix42_Full_Source',
    [string]$PayloadRoot='',
    [switch]$RepairOnly
)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$transcribing=$false
$repairLog=$null
$exitCode=1
function Assert-RepairRelativePath([string]$Value) {
    $value=$Value.Replace('\','/')
    if([string]::IsNullOrWhiteSpace($value) -or $value.StartsWith('/') -or $value.Contains(':') -or
       $value.Split('/') -contains '..' -or $value.Split('/') -contains '.' -or $value.Split('/') -contains ''){throw "Invalid repair payload path: $value"}
    return $value
}
function Assert-RepairLocalPath([string]$Value,[string]$Root) {
    $at=$Value
    while(!(Test-Path -LiteralPath $at)){$at=Split-Path -Parent $at}
    while($at.Length -ge $Root.Length) {
        if(((Get-Item -LiteralPath $at -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw "Repair cannot use a linked file or folder: $at"}
        $at=Split-Path -Parent $at
        if(!$at){break}
    }
}
try {
    if([string]::IsNullOrWhiteSpace($PayloadRoot)) {
        $updateScriptPath=$PSCommandPath
        if([string]::IsNullOrWhiteSpace($updateScriptPath)){$updateScriptPath=$MyInvocation.MyCommand.Path}
        if([string]::IsNullOrWhiteSpace($updateScriptPath)){throw 'Cannot locate this updater. Run its extracted script or supply -PayloadRoot.'}
        $PayloadRoot=[IO.Path]::GetDirectoryName([IO.Path]::GetDirectoryName($updateScriptPath))
    }
    Write-Host 'OUROBOROS SC3 REPAIR 2'
    if(!(Test-Path -LiteralPath $ProjectRoot -PathType Container)){throw "Source folder not found: $ProjectRoot. Pass the correct source folder to REPAIR-AND-BUILD.cmd."}
    $root=(Get-Item -LiteralPath $ProjectRoot).FullName.TrimEnd('\','/')
    Write-Host ('Target source folder: '+$root)
    $payload=(Get-Item -LiteralPath $PayloadRoot).FullName.TrimEnd('\','/')
    $packagePath=Join-Path $root 'build-tools/FixedPackage.json'
    if(!(Test-Path -LiteralPath $packagePath -PathType Leaf) -or !(Test-Path -LiteralPath (Join-Path $root 'Build-AIO.ps1') -PathType Leaf)){throw 'The target is not a source build kit. No files changed.'}
    $current=Get-Content -LiteralPath $packagePath -Raw -Encoding UTF8 | ConvertFrom-Json
    if($current.version -cne 'Stability Candidate 3 (Fix 44)'){throw "This repair requires Stability Candidate 3 (Fix 44). Target is: $($current.version). No files changed."}
    if($env:OS -eq 'Windows_NT') {
        . (Join-Path $root 'build-tools/Build-Storage.ps1')
        $null=Assert-NonSystemPath $root
    }
    $repairLog=Join-Path $root 'OUROBOROS-SC3-REPAIR.log'
    Assert-RepairLocalPath $repairLog $root
    Start-Transcript -LiteralPath $repairLog -Force | Out-Null
    $transcribing=$true
    Write-Host 'OUROBOROS SC3 REPAIR 2'
    Write-Host ('Target source folder: '+$root)
    $manifest=Get-Content -LiteralPath (Join-Path $payload 'REPAIR-PAYLOAD.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    if($manifest.repair -cne 'SC3-R2'){throw 'Wrong repair payload version. Extract the complete updated repair ZIP.'}
    $entries=@($manifest.files)
    $paths=@{}
    # Verify the entire download before overwriting any source file.
    foreach($entry in $entries) {
        $relative=Assert-RepairRelativePath $entry.path
        if($paths.ContainsKey($relative)){throw "Duplicate repair payload path: $relative"}
        $paths[$relative]=$true
        $source=Join-Path $payload $relative
        $target=Join-Path $root $relative
        Assert-RepairLocalPath $source $payload
        Assert-RepairLocalPath $target $root
        if(!(Test-Path -LiteralPath $source -PathType Leaf)){throw "Missing repair file: $relative. Extract the complete ZIP before running the repair."}
        if((Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash -ine $entry.sha256){throw "Repair download check failed: $relative. No source files have been replaced."}
    }
    foreach($required in @('Build-AIO.ps1','build-tools/Repair-LegacyInstaller.ps1','build-tools/Stage-FixedPackage.ps1','build-tools/FixedPackage.json','SOURCE-MANIFEST.json')) {
        if(!$paths.ContainsKey($required)){throw "Incomplete repair payload: $required"}
    }
    $recovery=Join-Path $root ('build-recovery/sc3-repair2-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')+'-'+[guid]::NewGuid().ToString('N').Substring(0,8))
    Assert-RepairLocalPath $recovery $root
    $savedFiles=New-Object 'System.Collections.Generic.List[object]'
    $copied=0
    foreach($entry in $entries) {
        $source=Join-Path $payload $entry.path
        $target=Join-Path $root $entry.path
        if(Test-Path -LiteralPath $target -PathType Leaf) {
            $oldHash=(Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash
            if($oldHash -ieq $entry.sha256){continue}
            $saved=Join-Path $recovery ('files/'+$entry.path)
            $null=New-Item -ItemType Directory -Path (Split-Path -Parent $saved) -Force
            Copy-Item -LiteralPath $target -Destination $saved -ErrorAction Stop
            if((Get-FileHash -LiteralPath $saved -Algorithm SHA256).Hash -cne $oldHash){throw "Original file backup failed: $($entry.path)"}
            $savedFiles.Add([pscustomobject]@{path=$entry.path;sha256=$oldHash})
            $savedFiles | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $recovery 'REPLACED-FILES.json') -Encoding UTF8
        }
        $null=New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force
        Copy-Item -LiteralPath $source -Destination $target -Force -ErrorAction Stop
        if((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -ine $entry.sha256){throw "Installed repair file verification failed: $($entry.path)"}
        $copied++
    }
    Write-Host ("Verified repair payload; installed {0} changed or missing files." -f $copied)
    if($savedFiles.Count){Write-Host ('Replaced originals preserved in: '+$recovery)}
    . (Join-Path $root 'build-tools/Stage-FixedPackage.ps1')
    . (Join-Path $root 'build-tools/Repair-LegacyInstaller.ps1')
    $spec=Get-Content -LiteralPath (Join-Path $root 'build-tools/FixedPackage.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $result=Repair-LegacyInstaller $root $spec
    Assert-FomodTemplate $root $spec
    $builder=Join-Path $root 'Build-AIO.ps1'
    Write-Host ('Verified build script: '+$builder)
    Write-Host ('Builder SHA-256: '+(Get-FileHash -LiteralPath $builder -Algorithm SHA256).Hash)
    Write-Host 'INSTALLER REPAIR PASSED - legacy paths resolved and strict FOMOD validation passed.'
    $exitCode=0
} catch {
    Write-Host ('REPAIR FAILED: '+$_.Exception.Message)
    Write-Host 'Native compilation was not started.'
    if($repairLog){Write-Host ('Repair log: '+$repairLog)}
} finally {
    if($transcribing){Stop-Transcript | Out-Null}
}
if($exitCode -ne 0){exit $exitCode}
if($RepairOnly){Write-Host 'Repair-only check complete; native compilation was not requested.';exit 0}
# Use the normal launcher so startup logging, Ctrl+C/success checks and the
# final archive check remain identical to RUN-ME. Its --no-pause leaves the
# repair launcher responsible for keeping the window open.
Write-Host 'Starting the repaired native build...'
if($env:OS -ne 'Windows_NT'){Write-Host 'Native compilation requires Windows. Repair completed.';exit 1}
& (Join-Path $root 'BUILD-AIO.bat') '--no-pause'
exit $LASTEXITCODE
