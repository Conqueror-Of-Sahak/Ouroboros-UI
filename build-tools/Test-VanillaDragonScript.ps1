function Test-VanillaDragonScript([string]$ProjectRoot) {
    # This deliberately synthetic single-font fixture is never installed.
    $folder=Join-Path $ProjectRoot '.build\dragon-font-test'
    New-Item -ItemType Directory -Path $folder -Force | Out-Null
    $fixture=Join-Path $ProjectRoot 'docs\qa42-magic\synthetic-font.swf'
    $target=Join-Path $folder 'extracted.swf'
    [byte[]]$source=[IO.File]::ReadAllBytes($fixture)
    Export-VanillaDragonScript $fixture $target
    [byte[]]$result=[IO.File]::ReadAllBytes($target)
    $start=8+[int][Math]::Ceiling((5+4*($source[8] -shr 3))/8.0)+4
    $originalTag=[Convert]::ToBase64String($source,$start,$source.Length-$start-2)
    $extractedTag=[Convert]::ToBase64String($result,$start,$result.Length-$start-4)
    if($originalTag -cne $extractedTag){throw 'Original dragon font tag was modified during extraction.'}
    $invalid=Join-Path $folder 'invalid.swf'
    [IO.File]::WriteAllBytes($invalid,$source[0..($source.Length-5)])
    $rejected=$false
    try {Export-VanillaDragonScript $invalid $target} catch {$rejected=$true}
    if(!$rejected){throw 'Truncated font library was accepted.'}
    Remove-Item -LiteralPath $folder -Recurse -Force
    Write-Host 'Original font-tag preservation and truncation checks passed.'
}
