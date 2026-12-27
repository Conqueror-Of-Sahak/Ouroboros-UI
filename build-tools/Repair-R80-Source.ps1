# Restore files omitted by the original R80 deduplicated delivery.
# Existing files, including local code edits, are never overwritten.
param([string]$SourceRoot = (Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference = 'Stop'
if(Test-Path -LiteralPath (Join-Path $SourceRoot 'authoring/original-assets-r81.json')){throw 'This R80 restoration tool is retired for R81. It would restore superseded assets. Use the complete R81 source.'}
$SourceRoot = [IO.Path]::GetFullPath($SourceRoot).TrimEnd('\', '/')
if (-not (Test-Path -LiteralPath (Join-Path $SourceRoot 'PC-Preview') -PathType Container)) {
    throw 'Extract this repair into your Ouroboros_UI_R80 folder, beside PC-Preview, then run REPAIR-PREVIEW.bat.'
}
$manifest = Join-Path $PSScriptRoot 'R80-Original-Source.json'
$spec = Get-Content -LiteralPath $manifest -Raw -Encoding UTF8 | ConvertFrom-Json
if ($spec.format -ne 1 -or $spec.revision -ne 80) { throw 'Unsupported R80 repair map.' }
function Resolve-RepairPath([string]$Relative) {
    if (-not $Relative -or $Relative.Contains(':') -or $Relative.Contains('\') -or [IO.Path]::IsPathRooted($Relative)) {
        throw "Invalid source path: $Relative"
    }
    $full = [IO.Path]::GetFullPath((Join-Path $SourceRoot $Relative))
    if (-not $full.StartsWith($SourceRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Path escapes the source folder: $Relative"
    }
    return $full
}
$hashes = @{}
$pending = New-Object 'System.Collections.Generic.List[object]'
$problems = New-Object 'System.Collections.Generic.List[string]'
foreach ($row in $spec.files) {
    $target = Resolve-RepairPath $row.path
    if (Test-Path -LiteralPath $target -PathType Leaf) { continue }
    if (Test-Path -LiteralPath $target) { $problems.Add("A folder occupies a required file path: $($row.path)"); continue }
    $source = Resolve-RepairPath $row.source
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) {
        $problems.Add("Missing from the original extraction: $($row.source). Extract all four source parts first.")
        continue
    }
    if (-not $hashes.ContainsKey($source)) {
        $hashes[$source] = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant()
    }
    if ($hashes[$source] -ne $row.sha256) {
        $problems.Add("Cannot restore $($row.path): its shared source differs from the original R80 file. Existing files have been preserved.")
        continue
    }
    $pending.Add(@{source=$source;target=$target})
}
if ($problems.Count) { throw ("No files changed.`r`n" + (($problems | Select-Object -Unique) -join "`r`n")) }
foreach ($entry in $pending) {
    [IO.Directory]::CreateDirectory((Split-Path -Parent $entry.target)) | Out-Null
    [IO.File]::Copy($entry.source, $entry.target, $false)
}
Write-Host ("Restored {0} missing files. Existing files were left unchanged." -f $pending.Count)
Write-Host 'Refresh the preview browser tab. No mod build is required for this repair.'
