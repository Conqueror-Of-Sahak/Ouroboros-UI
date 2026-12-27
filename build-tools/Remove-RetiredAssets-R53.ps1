param([string]$Project = (Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference = 'Stop'
$root = (Get-Item -LiteralPath $Project).FullName
$removed = 0; $absent = 0; $preserved = 0
$pauseRetired = @('PC-Preview/art-r53/ledger.jpg','authoring/theme/OuroborosLeaf53.as','tests/journal_paper_r53.as2.cjs')
$fogRetired = @('runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r52/panel-fog.png','runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r52/panel-vapor.png')
$baseRetired = @('runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r56/stats-binding.png','runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r56/stats-interlace.png')
foreach ($revision in @('R53','R54','R55','R57')) {
    $manifest = Get-Content -Raw -LiteralPath (Join-Path $root ("build-tools\RetiredAssets-"+$revision+".json")) | ConvertFrom-Json
    if ($revision -eq 'R53' -and ($manifest.schema -ne 'R53 asset audit v1' -or $manifest.baseline -ne 'R52')) { throw 'Unexpected R53 cleanup manifest.' }
    if ($revision -eq 'R54' -and ($manifest.schema -ne 'R54 pause cleanup v1' -or $manifest.baseline -ne 'R53')) { throw 'Unexpected R54 cleanup manifest.' }
    if ($revision -eq 'R55' -and ($manifest.schema -ne 'R55 fog cleanup v1' -or $manifest.baseline -ne 'R54')) { throw 'Unexpected R55 cleanup manifest.' }
    if ($revision -eq 'R57' -and ($manifest.schema -ne 'R57 stats base cleanup v1' -or $manifest.baseline -ne 'R56')) { throw 'Unexpected R57 cleanup manifest.' }
    foreach ($entry in $manifest.assets.PSObject.Properties) {
        $name = $entry.Name
        if ($revision -eq 'R53') {
            if ($name -cnotmatch '^(?:PC-Preview/preview-assets/(?:ultra-r12/)?(?:button-r15-)?[a-f0-9]{24}\.(?:png|svg|jpg|jpeg|gif|webp|woff2?|mp3|wav)|docs/previous-packaging/retired-pose-art/fix37-(?:hand-spell-)?(?:crimson|silver)_(?:female|male)\.png)$') { throw "Invalid cleanup path $name" }
        } elseif ($revision -eq 'R54' -and $pauseRetired -cnotcontains $name) { throw "Invalid pause cleanup path $name" }
          elseif ($revision -eq 'R55' -and $fogRetired -cnotcontains $name) { throw "Invalid fog cleanup path $name" }
          elseif ($revision -eq 'R57' -and $baseRetired -cnotcontains $name) { throw "Invalid stats cleanup path $name" }
        $path = $root
        $unsafe = $false
        foreach ($part in $name.Split('/')) {
            $path = Join-Path $path $part
            if (Test-Path -LiteralPath $path) {
                if ((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { $unsafe = $true; break }
            }
        }
        if ($unsafe) { $preserved++; Write-Host "Kept link $name"; continue }
        if (!(Test-Path -LiteralPath $path -PathType Leaf)) { $absent++; continue }
        $item = Get-Item -LiteralPath $path
        if ($item.Length -ne $entry.Value.bytes -or (Get-FileHash -Algorithm SHA256 -LiteralPath $path).Hash -ine $entry.Value.sha256) { $preserved++; Write-Host "Kept modified file $name"; continue }
        Remove-Item -LiteralPath $path
        $removed++
    }
}
Write-Host ("Source cleanup: {0} removed, {1} already absent, {2} modified or linked files kept." -f $removed,$absent,$preserved)
