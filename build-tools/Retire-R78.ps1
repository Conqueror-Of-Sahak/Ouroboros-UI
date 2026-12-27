param([Parameter(Mandatory=$true)][string]$Project)
$manifest=Join-Path $Project 'docs\qa-r78\retired-files.json'
if(!(Test-Path -LiteralPath $manifest)){throw 'Missing R78 retirement manifest.'}
$root=[IO.Path]::GetFullPath($Project).TrimEnd('\')+'\'
foreach($record in (Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json).removed){
 $file=[IO.Path]::GetFullPath((Join-Path $root $record.path))
 if(!$file.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)){throw 'Invalid retirement path.'}
 if(Test-Path -LiteralPath $file -PathType Leaf){
  if((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -eq $record.sha256){Remove-Item -LiteralPath $file}
  else {Write-Warning ("Preserved modified legacy file: "+$record.path)}
 }
}
