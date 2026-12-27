# This target uses the full builder's checked x64 plugin and pinned toolchain.
function Assert-StatsUpdateInputs([string]$Project) {
  $runtime = Join-Path $Project 'runtime\10-Ouroboros-Inventory\SKSE\Plugins'
  foreach($name in @('reference-panel.png','labels.png','fill-health.png','fill-magicka.png','fill-stamina.png','fill-xp.png')) {
    $path = Join-Path $runtime ('GridInventory_ink\r52\'+$name)
    if(!(Test-Path -LiteralPath $path -PathType Leaf)){throw "Incomplete R52 update. Missing $path"}
  }
  foreach($mode in @('soft','deep')){
    $path=Join-Path $runtime ('GridInventory_ink\r52\'+$mode+'\reference-panel.png')
    if(!(Test-Path -LiteralPath $path -PathType Leaf)){throw "Incomplete R52 update. Missing $path"}
  }
}
function Write-StatsUpdateZip([string]$Project,[string]$Build,[string]$Dll) {
  $session=[guid]::NewGuid().ToString('N')
  $stage=Join-Path $Build ('stats-update-'+$session)
  $plugins=Join-Path $stage 'SKSE\Plugins'
  $runtime=Join-Path $Project 'runtime\10-Ouroboros-Inventory\SKSE\Plugins'
  $dist=Join-Path $Project 'dist'
  $zip=Join-Path $dist 'Ouroboros_R52_Game_Update.zip'
  $pending=Join-Path $dist ('Ouroboros_R52_'+$session+'.building')
  try {
    $null=Assert-NonSystemPath $stage
    New-Item -ItemType Directory -Path $plugins,$dist -Force | Out-Null
    $ink=New-Item -ItemType Directory -Path (Join-Path $plugins 'GridInventory_ink')
    $fonts=New-Item -ItemType Directory -Path (Join-Path $plugins 'GridInventory_fonts')
    Copy-Item -LiteralPath $Dll -Destination (Join-Path $plugins 'GridInventory.dll')
    Copy-Item -LiteralPath (Join-Path $runtime 'GridInventory_ink\r52') -Destination $ink.FullName -Recurse
    Copy-Item -LiteralPath (Join-Path $runtime 'GridInventory_fonts\OUROBOROS_REFERENCE_SERIF.ttf') -Destination $fonts.FullName
    Copy-Item -LiteralPath (Join-Path $runtime 'GridInventory_fonts\DejaVu-LICENSE.txt') -Destination $fonts.FullName
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::CreateFromDirectory($stage,$pending,[IO.Compression.CompressionLevel]::Optimal,$false)
    $archive=[IO.Compression.ZipFile]::OpenRead($pending)
    try {
      $files=@($archive.Entries | ForEach-Object {$_.FullName.Replace('\','/')})
      foreach($required in @('SKSE/Plugins/GridInventory.dll','SKSE/Plugins/GridInventory_ink/r52/labels.png','SKSE/Plugins/GridInventory_ink/r52/deep/reference-panel.png','SKSE/Plugins/GridInventory_fonts/OUROBOROS_REFERENCE_SERIF.ttf')){
        if($files -notcontains $required){throw "Missing built update entry: $required"}
      }
    } finally {$archive.Dispose()}
    Move-Item -LiteralPath $pending -Destination $zip -Force
    Write-Host ("SUCCESS. Install {0} as a separate mod after R51." -f $zip)
  } finally {
    if(Test-Path -LiteralPath $pending){Remove-Item -LiteralPath $pending -Force}
    if(Test-Path -LiteralPath $stage){Remove-Item -LiteralPath $stage -Recurse -Force}
  }
}
