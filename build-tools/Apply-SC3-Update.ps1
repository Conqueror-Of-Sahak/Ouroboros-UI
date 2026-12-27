[CmdletBinding()]
param(
    [Parameter(Position=0)][string]$ProjectRoot='F:\Ouroboros_UI_Source',
    [string]$PayloadRoot='',
    [switch]$UpdateOnly
)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$transcribing=$false
$repairLog=$null
$exitCode=1
function Assert-RepairRelativePath([string]$Value) {
    $value=$Value.Replace('\','/')
    if([string]::IsNullOrWhiteSpace($value) -or $value.StartsWith('/') -or $value.Contains(':') -or
       $value.Split('/') -contains '..' -or $value.Split('/') -contains '.' -or $value.Split('/') -contains ''){throw "Invalid update payload path: $value"}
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
    Write-Host 'OUROBOROS UI - CANDIDATE 3 UPDATE'
    if(!(Test-Path -LiteralPath $ProjectRoot -PathType Container)){throw "Source folder not found: $ProjectRoot. Pass the correct source folder to UPDATE-AND-BUILD.cmd."}
    $root=(Get-Item -LiteralPath $ProjectRoot).FullName.TrimEnd('\','/')
    Write-Host ('Target source folder: '+$root)
    $payload=(Get-Item -LiteralPath $PayloadRoot).FullName.TrimEnd('\','/')
    $packagePath=Join-Path $root 'build-tools/FixedPackage.json'
    if(!(Test-Path -LiteralPath $packagePath -PathType Leaf) -or !(Test-Path -LiteralPath (Join-Path $root 'Build-AIO.ps1') -PathType Leaf)){throw 'The target is not a source build kit. No files changed.'}
    $current=Get-Content -LiteralPath $packagePath -Raw -Encoding UTF8 | ConvertFrom-Json
    $supported=@('Stability Candidate 1 (Fix 42)','Stability Candidate 2 (Fix 43)','Stability Candidate 3 (Fix 44)')
    if($current.version -cnotin $supported){throw "This update requires an existing Ouroboros Candidate 1, 2 or 3 source kit. Target is: $($current.version). No files changed."}
    if($env:OS -eq 'Windows_NT') {
        . (Join-Path $root 'build-tools/Build-Storage.ps1')
        $null=Assert-NonSystemPath $root
    }
    $repairLog=Join-Path $root 'OUROBOROS-SC3-UPDATE.log'
    Assert-RepairLocalPath $repairLog $root
    Start-Transcript -LiteralPath $repairLog -Force | Out-Null
    $transcribing=$true
    Write-Host 'OUROBOROS UI - CANDIDATE 3 UPDATE'
    Write-Host ('Target source folder: '+$root)
    Write-Host ('Starting source version: '+$current.version)
    $manifest=Get-Content -LiteralPath (Join-Path $payload 'UPDATE-PAYLOAD.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    if($manifest.release -cne 'SC3-CONSOLIDATED-1'){throw 'Wrong update payload version. Extract the complete consolidated update ZIP.'}
    $entries=@($manifest.files)
    $paths=@{}
    # Verify the entire download before overwriting any source file.
    foreach($entry in $entries) {
        $relative=Assert-RepairRelativePath $entry.path
        if($paths.ContainsKey($relative)){throw "Duplicate update payload path: $relative"}
        $paths[$relative]=$true
        $source=Join-Path $payload $relative
        $target=Join-Path $root $relative
        Assert-RepairLocalPath $source $payload
        Assert-RepairLocalPath $target $root
        if(!(Test-Path -LiteralPath $source -PathType Leaf)){throw "Missing update file: $relative. Extract the complete ZIP before running the repair."}
        if((Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash -ine $entry.sha256){throw "Update download check failed: $relative. No source files have been replaced."}
    }
    foreach($required in @('Build-AIO.ps1','RUN-ME.bat','BUILD-AIO.bat','build-tools/Repair-LegacyInstaller.ps1','build-tools/Stage-FixedPackage.ps1','build-tools/FixedPackage.json','SOURCE-MANIFEST.json')) {
        if(!$paths.ContainsKey($required)){throw "Incomplete update payload: $required"}
    }
    $incoming=Get-Content -LiteralPath (Join-Path $payload 'build-tools/FixedPackage.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    if($incoming.version -cne 'Stability Candidate 3 (Fix 44)'){throw 'The update payload does not contain the Candidate 3 runtime manifest.'}
    $incomingBuilder=Get-Content -LiteralPath (Join-Path $payload 'Build-AIO.ps1') -Raw -Encoding UTF8
    if(!$incomingBuilder.Contains("'Stability Candidate 3 (Fix 44)'")){throw 'The update builder and runtime manifest do not match.'}
    $recovery=Join-Path $root ('build-recovery/sc3-update-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')+'-'+[guid]::NewGuid().ToString('N').Substring(0,8))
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
        if((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -ine $entry.sha256){throw "Installed update file verification failed: $($entry.path)"}
        $copied++
    }
    Write-Host ("Verified update payload; installed {0} changed or missing files." -f $copied)
    if($savedFiles.Count){Write-Host ('Replaced originals preserved in: '+$recovery)}
    . (Join-Path $root 'build-tools/Stage-FixedPackage.ps1')
    . (Join-Path $root 'build-tools/Repair-LegacyInstaller.ps1')
    $spec=Get-Content -LiteralPath (Join-Path $root 'build-tools/FixedPackage.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $result=Repair-LegacyInstaller $root $spec
    Assert-FomodTemplate $root $spec
    . (Join-Path $root 'build-tools/Test-VcpkgManifests.ps1')
    Test-VcpkgManifests $root
    $builder=Join-Path $root 'Build-AIO.ps1'
    Write-Host ('Verified build script: '+$builder)
    Write-Host ('Builder SHA-256: '+(Get-FileHash -LiteralPath $builder -Algorithm SHA256).Hash)
    $builderText=Get-Content -LiteralPath $builder -Raw
    $launcherText=Get-Content -LiteralPath (Join-Path $root 'RUN-ME.bat') -Raw
    if($spec.version -cne 'Stability Candidate 3 (Fix 44)' -or !$builderText.Contains("'Stability Candidate 3 (Fix 44)'") -or !$launcherText.Contains('Stability Candidate 3')){throw 'Installed launcher, builder and runtime manifest are not all Candidate 3.'}
    Write-Host 'UPDATE VERIFIED: launcher, builder, runtime manifest and installer identify Candidate 3.'
    $exitCode=0
} catch {
    Write-Host ('UPDATE FAILED: '+$_.Exception.Message)
    Write-Host 'Native compilation was not started.'
    if($repairLog){Write-Host ('Update log: '+$repairLog)}
} finally {
    if($transcribing){Stop-Transcript | Out-Null}
}
if($exitCode -ne 0){exit $exitCode}
if($UpdateOnly){Write-Host 'Update-only check complete; native compilation was not requested.';exit 0}
# Use the normal launcher so startup logging, Ctrl+C/success checks and the
# final archive check remain identical to RUN-ME. Its --no-pause leaves the
# repair launcher responsible for keeping the window open.
Write-Host 'Starting the Candidate 3 native build...'
if($env:OS -ne 'Windows_NT'){Write-Host 'Native compilation requires Windows. Update completed.';exit 1}
& (Join-Path $root 'BUILD-AIO.bat') '--no-pause'
exit $LASTEXITCODE
