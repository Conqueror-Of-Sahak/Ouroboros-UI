# Windows PowerShell 5.1 compatible. No Python or external archiver required.
param(
    [string]$SourceRoot = (Split-Path -Parent $PSScriptRoot),
    [string]$Manifest,
    [switch]$CheckOnly
)
$ErrorActionPreference = 'Stop'
if(Test-Path -LiteralPath (Join-Path $SourceRoot 'authoring/original-assets-r81.json')){throw 'This R80 restoration tool is retired for R81. It would restore superseded assets. Use the complete R81 source.'}
$SourceRoot = [IO.Path]::GetFullPath($SourceRoot).TrimEnd('\', '/')
if (-not $Manifest) { $Manifest = Join-Path (Split-Path -Parent $SourceRoot) 'R80-SOURCE-RECONSTRUCTION.json' }
$spec = Get-Content -LiteralPath $Manifest -Raw -Encoding UTF8 | ConvertFrom-Json
if ($spec.format -ne 1 -or $spec.revision -ne 80) { throw 'Unsupported reconstruction manifest.' }
function Resolve-SourcePath([string]$Relative) {
    if (-not $Relative -or $Relative.Contains(':') -or $Relative.Contains('\') -or [IO.Path]::IsPathRooted($Relative)) {
        throw "Invalid source path: $Relative"
    }
    $full = [IO.Path]::GetFullPath((Join-Path $SourceRoot $Relative))
    if (-not $full.StartsWith($SourceRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Path escapes the source folder: $Relative"
    }
    return $full
}
$checked = @{}
$missing = New-Object 'System.Collections.Generic.List[object]'
$problems = New-Object 'System.Collections.Generic.List[string]'
foreach ($row in $spec.files) {
    $source = Resolve-SourcePath $row.source
    $target = Resolve-SourcePath $row.path
    foreach ($file in @($source, $target)) {
        if (-not $checked.ContainsKey($file)) {
            if (Test-Path -LiteralPath $file -PathType Leaf) {
                $checked[$file] = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant()
            } else { $checked[$file] = $null }
        }
    }
    if ($checked[$source] -ne $row.sha256) { $problems.Add("Missing or damaged source; extract all four parts: $($row.source)") }
    if (Test-Path -LiteralPath $target) {
        if ($checked[$target] -ne $row.sha256) { $problems.Add("Existing file differs; nothing will be overwritten: $($row.path)") }
    } else { $missing.Add(@{source=$source;target=$target}) }
}
if ($problems.Count) { throw ("No files changed.`r`n" + (($problems | Select-Object -Unique) -join "`r`n")) }
Write-Host ("Verified {0} source files across all four download parts." -f $spec.files.Count)
if ($CheckOnly) { Write-Host ("{0} byte-identical files would be restored." -f $missing.Count); return }
foreach ($entry in $missing) {
    [IO.Directory]::CreateDirectory((Split-Path -Parent $entry.target)) | Out-Null
    [IO.File]::Copy($entry.source, $entry.target, $false)
}
Write-Host ("Restored {0} duplicate files. The source tree is complete." -f $missing.Count)
