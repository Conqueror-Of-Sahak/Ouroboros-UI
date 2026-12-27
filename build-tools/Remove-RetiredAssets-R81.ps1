param([string]$ProjectRoot=(Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath($ProjectRoot).TrimEnd('\','/')
$spec=Get-Content -LiteralPath (Join-Path $root 'authoring/retired-assets-r81.json') -Raw | ConvertFrom-Json
$plan=@()
foreach($row in $spec.files) {
    $path=[IO.Path]::GetFullPath((Join-Path $root $row.path))
    if(!$path.StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Retirement path escaped the project.'}
    if(!(Test-Path -LiteralPath $path -PathType Leaf)){continue}
    if((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint){throw "Linked retirement path rejected: $path"}
    if((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ine $row.sha256){throw "Retired file has local modifications; left untouched: $path"}
    $plan+=@($path)
}
foreach($path in $plan){Remove-Item -LiteralPath $path -Force}
Write-Host ("Removed {0} exact retired files. Current artwork and modified files were not deleted." -f $plan.Count)
