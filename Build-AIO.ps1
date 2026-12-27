[CmdletBinding()]
param([string]$VcpkgRoot='', [string]$CMakePath='', [switch]$InventoryUpdateOnly, [Alias('InventoryR55','InventoryR56','InventoryR57','InventoryR58','InventoryR59','InventoryR60','InventoryR61','InventoryR62','InventoryR63')][switch]$InventoryR64)
$inventoryTargetOnly=$InventoryUpdateOnly -or $InventoryR64
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$projectRoot=''
$buildRoot=''
$storage=$null
$pendingZip=$null
$transcribing=$false
$locationPushed=$false
function Run([string]$Program,[string[]]$Arguments) {
  & $Program @Arguments
  if($LASTEXITCODE -ne 0) { throw "$Program exited with code $LASTEXITCODE" }
}
# R64: the complete and overlay builds share the same source-level regression gate.
$inventoryRegressionTargets=@(
  'OuroborosPortraitRulesTests','OuroborosRarityRulesTests','OuroborosTooltipLayoutTests','OuroborosTooltipModelRulesTests','OuroborosTooltipContentTests','OuroborosTooltipHeader80Tests',
  'OuroborosLootTests','OuroborosCompanionNavigationTests','OuroborosPartyRulesTests','OuroborosCharacterRulesTests',
  'OuroborosSpellArchiveTests','OuroborosBackdropTests','OuroborosAudioRulesTests','OuroborosProgressionTests',
  'OuroborosProgressionFlowTests','OuroborosPackingTests','OuroborosPageModelTests','OuroborosMenuSoundsTests',
  'OuroborosProfileTests','OuroborosInventoryViewportTests','OuroborosNordicFrameTests','OuroborosCarrySlotsTests','OuroborosSelectionTests','OuroborosLockedCellTests',
  'OuroborosXPStateTests','OuroborosPotionImageTests','OuroborosTextureMetricsTests','OuroborosNavigationTests',
  'OuroborosQuestNoticeTests','OuroborosMagicRulesTests','OuroborosLoadingScaleTests','OuroborosArtFitTests',
  'OuroborosGridIconFitTests','OuroborosFogMorphTests','OuroborosActionGateTests','OuroborosPerkPreviewTests',
  'OuroborosReferenceControlsTests','OuroborosLayoutTests','OuroborosModalOcclusionTests','OuroborosBookCoverFitTests','OuroborosJournalShaderTests',
  'OuroborosCoinPouchTests','OuroborosCarriedUnitsTests','OuroborosStackBulkTests'
)
function Test-InventoryBuild([string]$CMake,[string]$NativeBuild,[string]$Project) {
  Run $CMake (@('--build',$NativeBuild,'--config','Release','--target') + $inventoryRegressionTargets + @('--parallel','2'))
  foreach($name in $inventoryRegressionTargets) {
    $arguments=@()
    if($name -eq 'OuroborosMagicRulesTests'){$arguments=@((Join-Path $Project 'docs\qa42-magic\synthetic-font.swf'))}
    Run (Join-Path $NativeBuild ('Release\'+$name+'.exe')) $arguments
  }
}
function Require-Export([string]$DllPath,[string[]]$Required) {
  if(!(Test-Path -LiteralPath $DllPath)) {throw "Missing DLL: $DllPath"}
  $bytes=[IO.File]::ReadAllBytes($DllPath)
  function U16([int]$Offset) { [BitConverter]::ToUInt16($bytes,$Offset) }
  function U32([int]$Offset) { [BitConverter]::ToUInt32($bytes,$Offset) }
  $pe=U32 60
  if((U32 $pe) -ne 17744 -or (U16 ($pe+4)) -ne 34404) {throw "Not an x64 PE DLL: $DllPath"}
  $sections=U16 ($pe+6);$optional=$pe+24;$sectionTable=$optional+(U16 ($pe+20))
  if((U16 $optional) -ne 523) {throw "Not PE32+: $DllPath"}
  function Offset([uint32]$Rva) {
    for($s=0;$s -lt $sections;$s++) {
      $o=$sectionTable+$s*40;$va=U32 ($o+12);$len=[Math]::Max((U32 ($o+8)),(U32 ($o+16)))
      if($Rva -ge $va -and $Rva -lt $va+$len) {return [int]((U32 ($o+20))+$Rva-$va)}
    }
    throw "Invalid export RVA in $DllPath"
  }
  $export=Offset (U32 ($optional+112));$count=U32 ($export+24);$names=Offset (U32 ($export+32));$found=@()
  for($i=0;$i -lt $count;$i++) {
    $at=Offset (U32 ($names+4*$i));$end=$at
    while($end -lt $bytes.Length -and $bytes[$end] -ne 0) {$end++}
    $found += [Text.Encoding]::ASCII.GetString($bytes,$at,$end-$at)
  }
  foreach($name in $Required) {if($found -notcontains $name){throw "Required export $name missing in $DllPath"}}
}
try {
  # Resolve the executing file only after the script body starts. Never rely
  # on the launcher's working directory or a parameter-binding-time root.
  $buildScriptPath=$PSCommandPath
  if([string]::IsNullOrWhiteSpace($buildScriptPath)){$buildScriptPath=$MyInvocation.MyCommand.Path}
  if([string]::IsNullOrWhiteSpace($buildScriptPath)){throw 'Cannot locate Build-AIO.ps1. Run RUN-ME.bat from the fully extracted source kit.'}
  $projectRoot=[IO.Path]::GetDirectoryName($buildScriptPath)
  if($inventoryTargetOnly){throw 'R85 replaces shared menu assets. Run RUN-ME.bat for the complete build; older partial-update modes are retired.'}
  & (Join-Path $projectRoot 'build-tools\Retire-R77.ps1') -Project $projectRoot
  & (Join-Path $projectRoot 'build-tools\Retire-R78.ps1') -Project $projectRoot
  $buildRoot=Join-Path $projectRoot '.build'
  if($env:OS -ne 'Windows_NT'){throw 'Windows with Visual Studio 2022 C++ Build Tools is required.'}
  . (Join-Path $projectRoot 'build-tools\Build-Storage.ps1')
  # Validate the project location before writing any log, including direct use.
  $null=Assert-NonSystemPath $projectRoot
  Start-Transcript -Path (Join-Path $projectRoot 'BUILD-AIO.log') -Force
  $transcribing=$true
  Write-Host 'Checking build storage and required files...'
  $useLocalVcpkg = -not $VcpkgRoot
  $storage=Initialize-BuildStorage $projectRoot $VcpkgRoot
  $buildRoot=$storage.BuildRoot
  $nativeBuildRoot=$storage.NativeRoot
  $VcpkgRoot=$storage.VcpkgRoot
  Push-Location -LiteralPath $projectRoot
  $locationPushed=$true
  $packageManifest=Get-Content -LiteralPath (Join-Path $projectRoot 'build-tools\FixedPackage.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  # R20: remove retired decorative arrows even after an update overlays an older kit.
  if(!$inventoryTargetOnly -or $InventoryR64) {
    & (Join-Path $projectRoot 'build-tools\Remove-RetiredAssets-R53.ps1') -Project $projectRoot
  }
  if(!$inventoryTargetOnly) {
    $retiredPath = Join-Path $projectRoot 'build-tools/RetiredAssets-R20.json'
    foreach($relative in (Get-Content $retiredPath -Raw | ConvertFrom-Json)) {
      $retiredFile = Join-Path $projectRoot $relative
      if(Test-Path -LiteralPath $retiredFile){ Remove-Item -LiteralPath $retiredFile -Force }
    }
  }
  . (Join-Path $projectRoot 'build-tools/Assert-R81Assets.ps1')
  Assert-R81Assets $projectRoot
  if($packageManifest.version -ne 'R85 Recessed Inventory and Menu Parity'){
    throw ("Build/runtime version mismatch: this builder expects R85 Recessed Inventory and Menu Parity, but build-tools/FixedPackage.json says '{0}'. Extract and prepare the complete R85 full-source kit, then rerun." -f $packageManifest.version)
  }
  # R43: old identical web-view overlays now inherit the shared base.
  if(!$inventoryTargetOnly) {
    . (Join-Path $projectRoot 'build-tools\Retire-R43-Overlays.ps1')
    Move-R43InheritedOverlays $projectRoot
  }
  Write-Host ('Building Ouroboros UI - ' + $packageManifest.version)
  Write-Host ('Build folder: ' + $nativeBuildRoot)
  Write-Host ('Temporary files: ' + $env:TEMP)
  Write-Host ('New binary cache: ' + $env:VCPKG_DEFAULT_BINARY_CACHE)
  Write-Host ('Registry cache: ' + $env:X_VCPKG_REGISTRIES_CACHE)
  if($InventoryR64) {
    . (Join-Path $projectRoot 'build-tools\Inventory-Update-R64.ps1')
    Assert-InventoryUpdateInputs $projectRoot
  } elseif($InventoryUpdateOnly) {
    . (Join-Path $projectRoot 'build-tools\Stats-Update-R52.ps1')
    Assert-StatsUpdateInputs $projectRoot
  } else {
    . (Join-Path $projectRoot 'build-tools\Stage-FixedPackage.ps1')
    Write-Host 'Installer preflight: R85 Recessed Inventory and Menu Parity'
    Write-Host ('Build script: ' + $PSCommandPath)
    . (Join-Path $projectRoot 'build-tools\Repair-LegacyInstaller.ps1')
    $null=Repair-LegacyInstaller $projectRoot $packageManifest
    Assert-FomodTemplate $projectRoot $packageManifest
    . (Join-Path $projectRoot 'build-tools\Test-VcpkgManifests.ps1')
    Test-VcpkgManifests $projectRoot
    . (Join-Path $projectRoot 'build-tools\Prepare-VanillaFonts.ps1')
    . (Join-Path $projectRoot 'build-tools\Test-VanillaDragonScript.ps1')
    Test-VanillaDragonScript $projectRoot
    Prepare-VanillaFonts $projectRoot
    # Fail before compiling if a required authored asset or font was not copied.
    # DLLs are checked only after the native targets have built successfully.
    foreach($relative in $packageManifest.required) {
      if($relative -match '(?i)\.dll$'){continue}
      $found=$false
      foreach($component in $packageManifest.components) {
        $candidate=Join-Path (Join-Path $projectRoot ('runtime\'+$component)) $relative
        if(Test-Path -LiteralPath $candidate -PathType Leaf){$found=$true;break}
      }
      if(!$found){throw "Missing Ouroboros R85 runtime input: $relative. Extract the complete source kit into a fresh folder."}
    }
  }
  if(!$CMakePath) {
    $cmake=Get-Command cmake.exe -ErrorAction SilentlyContinue
    if($cmake){$CMakePath=$cmake.Source}
    else {
      $vswhere=Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
      if(Test-Path $vswhere) {
        $installation=& $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
        if($installation){$candidate=Join-Path $installation 'Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe';if(Test-Path $candidate){$CMakePath=$candidate}}
      }
    }
  }
  if(!$CMakePath){throw 'CMake 3.25+ is missing. Install the Visual Studio C++ CMake tools component.'}
  $git=(Get-Command git.exe -ErrorAction Stop).Source
  if($useLocalVcpkg){
    if(!(Test-Path (Join-Path $VcpkgRoot '.git'))) {Run $git @('clone','https://github.com/microsoft/vcpkg.git',$VcpkgRoot)}
    Run $git @('-C',$VcpkgRoot,'checkout','ddd0023b0eee70986e42ed49d9d4afb8098f212e')
  }
  $null=Assert-NonSystemPath $env:VCPKG_DOWNLOADS
  New-Item -ItemType Directory -Path $env:VCPKG_DOWNLOADS -Force | Out-Null
  if(!(Test-Path (Join-Path $VcpkgRoot 'vcpkg.exe'))){Run (Join-Path $VcpkgRoot 'bootstrap-vcpkg.bat') @('-disableMetrics')}
  $toolchain=Join-Path $VcpkgRoot 'scripts\buildsystems\vcpkg.cmake'
  if(!(Test-Path $toolchain)){throw 'VcpkgRoot does not contain the CMake toolchain.'}
  $jobs=@(
    @{Name='OuroborosHUD'; Target='OuroborosHUD'; Component='41-Ouroboros-HUD'},
    @{Name='OuroborosDialogue'; Target='OuroborosDialogue'; Component='45-Dialogue'}
  )
  $jobs+=@{Name='GridInventory'; Target='GridInventory'; Component='11-Crimson-Inventory'}
  if($InventoryR64){$jobs=@($jobs | Where-Object {$_.Target -in @('OuroborosHUD','GridInventory')})}
  elseif($InventoryUpdateOnly){$jobs=@($jobs | Where-Object {$_.Target -eq 'GridInventory'})}
  $nativeBuildHashes=@{}
  foreach($job in $jobs) {
    $source=Join-Path $projectRoot ('native\'+$job.Name);$build=Join-Path $nativeBuildRoot $job.Name
    $null=Assert-NonSystemPath $build
    $cache=Join-Path $build 'CMakeCache.txt'
    if(Test-Path -LiteralPath $cache) {
      $savedSource=Select-String -LiteralPath $cache -Pattern '^CMAKE_HOME_DIRECTORY:INTERNAL=(.*)$'
      $expectedSource=[IO.Path]::GetFullPath($source).Replace('\','/')
      if(!$savedSource -or $savedSource.Matches[0].Groups[1].Value -ine $expectedSource) {
        $stale=Join-Path $buildRoot ('old-configurations\'+$job.Name+'-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
        $null=Assert-NonSystemPath (Split-Path -Parent $stale)
        New-Item -ItemType Directory -Path (Split-Path -Parent $stale) -Force | Out-Null
        Move-Item -LiteralPath $build -Destination $stale
      }
    }
    $arguments=@('-S',$source,'-B',$build,'-G','Visual Studio 17 2022','-A','x64',"-DCMAKE_TOOLCHAIN_FILE=$toolchain",'-DVCPKG_TARGET_TRIPLET=x64-windows-static','-DENABLE_SKYRIM_SE=OFF','-DENABLE_SKYRIM_AE=ON','-DENABLE_SKYRIM_VR=OFF')
    if($job.Target -eq 'GridInventory') { $arguments+=@('-DMOD_ROOT=','-DGI_CAPTURE_DIAG=OFF') }
    # Reuse a relocated dependency SOURCE checkout only if it matches the pin.
    $cmakeSource=Get-Content -LiteralPath (Join-Path $source 'CMakeLists.txt') -Raw
    $pin=[regex]::Match($cmakeSource,'GIT_TAG\s+([0-9a-f]{40})').Groups[1].Value
    foreach($name in @($job.Name,'OuroborosHUD')) {
      $existingSource=Join-Path $buildRoot ($name+'\_deps\commonlibsse-src')
      if(Test-Path -LiteralPath (Join-Path $existingSource '.git')) {
        $null=Assert-NonSystemPath $existingSource
        $head=& $git -C $existingSource rev-parse HEAD
        if($LASTEXITCODE -eq 0 -and $head -eq $pin) {
          $changes=& $git -C $existingSource status --porcelain
          if($LASTEXITCODE -eq 0 -and -not $changes) {
            $arguments += ('-DFETCHCONTENT_SOURCE_DIR_COMMONLIBSSE='+$existingSource)
            break
          }
        }
      }
    }
    Run $CMakePath $arguments
    Run $CMakePath @('--build',$build,'--config','Release','--target',$job.Target,'--parallel','2')
    $dll=Join-Path $build ('Release\'+$job.Target+'.dll')
    Require-Export $dll @('SKSEPlugin_Load','SKSEPlugin_Version')
    if($job.Target -eq 'GridInventory') {
      Require-Export $dll @('OuroborosHUD_RequestPotionImageV1','OuroborosHUD_CopyPotionImageV1','OuroborosUI_PlaySoundV1','OuroborosUI_MainMenuReadyV1','OuroborosUI_TitleScreenV1','OuroborosUI_TitleClockV1','OuroborosUI_SeekTitleV1')
    }
    if($InventoryR64){
      if($job.Target -eq 'OuroborosHUD'){$hudUpdateDll=$dll;continue}
      Test-InventoryBuild $CMakePath $build $projectRoot
      Write-InventoryUpdate $projectRoot $buildRoot $dll $hudUpdateDll
      return
    }
    if($InventoryUpdateOnly){
      Write-StatsUpdateZip $projectRoot $buildRoot $dll
      return
    }
    $nativeBuildHashes[$job.Target+'.dll']=(Get-FileHash -LiteralPath $dll -Algorithm SHA256).Hash
    $destination=Join-Path $projectRoot ('runtime\'+$job.Component+'\SKSE\Plugins')
    New-Item -ItemType Directory -Path $destination -Force | Out-Null
    Copy-Item -LiteralPath $dll -Destination $destination -Force
  }
  # Engine-free C++ regression executables. No game or DLL loading is performed.
  Run $CMakePath @('--build',(Join-Path $nativeBuildRoot 'OuroborosDialogue'),'--config','Release','--target','DialoguePresentationTests','--parallel','2')
  Run (Join-Path $nativeBuildRoot 'OuroborosDialogue\Release\DialoguePresentationTests.exe') @()
  Run $CMakePath @('--build',(Join-Path $nativeBuildRoot 'OuroborosHUD'),'--config','Release','--target','OuroborosHUDRulesTests','OuroborosHUDPotionTests','OuroborosHUDPotionModelTests','OuroborosHUDNativeCompassTests','OuroborosHUDLiquidMotionTests','--parallel','2')
  Run (Join-Path $nativeBuildRoot 'OuroborosHUD\Release\OuroborosHUDRulesTests.exe') @()
  Run (Join-Path $nativeBuildRoot 'OuroborosHUD\Release\OuroborosHUDPotionTests.exe') @()
  Run (Join-Path $nativeBuildRoot 'OuroborosHUD\Release\OuroborosHUDPotionModelTests.exe') @()
  Run (Join-Path $nativeBuildRoot 'OuroborosHUD\Release\OuroborosHUDNativeCompassTests.exe') @()
  Run (Join-Path $nativeBuildRoot 'OuroborosHUD\Release\OuroborosHUDLiquidMotionTests.exe') @()
  Test-InventoryBuild $CMakePath (Join-Path $nativeBuildRoot 'GridInventory') $projectRoot
  $stage=Join-Path $buildRoot 'package'
  $null=Assert-NonSystemPath $stage
  if(Test-Path $stage){Remove-Item -LiteralPath $stage -Recurse -Force}
  New-Item -ItemType Directory -Path $stage | Out-Null
  $packageSpec=Stage-FixedPackage $projectRoot $stage
  $dataStage=Join-Path $stage $packageSpec.installer.baseFolder
  foreach($name in $nativeBuildHashes.Keys) {
    $packaged=Join-Path $dataStage ('SKSE\Plugins\'+$name)
    if((Get-FileHash -LiteralPath $packaged -Algorithm SHA256).Hash -ne $nativeBuildHashes[$name]) {
      throw "Native DLL staging mismatch: $name. No installable archive was created."
    }
  }
  Copy-Item (Join-Path $projectRoot 'START-HERE.txt') -Destination $dataStage
  $node=Get-Command node.exe -ErrorAction SilentlyContinue
  if($node){
    $frontendTests=@('--test')
    $frontendTests+=@('tests\title-audio-r18.test.cjs','tests\title-screen-r17.test.cjs','tests\dialogue.test.cjs','tests\fomod.test.cjs','tests\party-model.test.cjs','tests\coin-pouch.test.cjs','tests\special-storage-stats.test.cjs','tests\worn-equipment.test.cjs','tests\layout-audio-r71.test.cjs','tests\nordic-frame-r71.test.cjs','tests\hud-readability-r70.test.cjs','tests\inventory-tooltip-art.test.cjs','tests\caustics-r40.as2.cjs' | ForEach-Object {Join-Path $projectRoot $_})
    $frontendTests+=@('tests\tooltip-lifecycle-r79.test.cjs','tests\shared-navigation-r79.test.cjs','tests\locked-slots-preview-r79.test.cjs' | ForEach-Object {Join-Path $projectRoot $_})
    $frontendTests+=@(Get-ChildItem -LiteralPath (Join-Path $projectRoot 'native\OuroborosHUD\tests') -Filter '*.test.cjs' | Sort-Object Name | ForEach-Object {$_.FullName})
    Run $node.Source $frontendTests
  }
  $provenance=@{version=$packageSpec.version;packageType=$packageSpec.packageType;runtime='1.6.1170.0';nativeCompiled=$true;nativeBuildTargets=@($jobs | ForEach-Object {$_.Target});inGameTested=$false;utc=[DateTime]::UtcNow.ToString('o');files=@()}
  Get-ChildItem (Join-Path $dataStage 'SKSE\Plugins\*.dll') | ForEach-Object {$provenance.files+=@{name=$_.FullName.Substring($dataStage.Length+1);sha256=(Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}}
  $provenance | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $dataStage 'BUILD-INFO.json') -Encoding UTF8
  $dist=Assert-NonSystemPath (Join-Path $projectRoot 'dist');New-Item -ItemType Directory -Path $dist -Force | Out-Null
  $zip=Join-Path $dist $packageSpec.archive
  $pendingZip=$zip+'.building'
  if(Test-Path -LiteralPath $pendingZip){Remove-Item -LiteralPath $pendingZip -Force}
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [IO.Compression.ZipFile]::CreateFromDirectory($stage,$pendingZip,[IO.Compression.CompressionLevel]::Optimal,$false)
  # Give the archive its installable name only after all builds and checks pass
  # and compression finishes. An interrupted build cannot leave a partial ZIP.
  Move-Item -LiteralPath $pendingZip -Destination $zip -Force
  $pendingZip=$null
  Write-Host "SUCCESS: $zip"
  Write-Host 'Install this ZIP in MO2 as a new mod. Disable the previous Ouroboros UI AIO/fix mods.'
  Write-Host 'Choose Silver (recommended) or Crimson, then the independent HUD options. Menus use the fixed black leather background.'
  Write-Host 'All base features are included. Keep True Flasks NG enabled.'
} catch {
  $buildError=$_
  # Preserve the original failure location before Write-Error wraps the record.
  if($buildError.InvocationInfo.PositionMessage){Write-Host $buildError.InvocationInfo.PositionMessage}
  if($buildError.ScriptStackTrace){Write-Host ('Script stack: '+$buildError.ScriptStackTrace)}
  if($pendingZip -and (Test-Path -LiteralPath $pendingZip)) {
    Remove-Item -LiteralPath $pendingZip -Force -ErrorAction Continue
  }
  Write-Error $buildError -ErrorAction Continue
  exit 1
} finally {
  if($transcribing){Stop-Transcript}
  if($locationPushed){Pop-Location}
  if($null -ne $storage){Restore-BuildEnvironment $storage}
}
