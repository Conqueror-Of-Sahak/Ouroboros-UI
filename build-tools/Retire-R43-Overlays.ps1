# R43: retire shared files that older material overlays duplicated.
# Keep a reversible backup outside the runtime/installer payload.
function Move-R43InheritedOverlays([string]$ProjectRoot) {
    $root=[IO.Path]::GetFullPath($ProjectRoot)
    $manifest=Join-Path $root 'build-tools\R43-Retired-Overlays.json'
    if(!(Test-Path -LiteralPath $manifest -PathType Leaf)) {
        throw 'R43 overlay retirement list is missing. Extract the matching source update.'
    }
    $decoded=ConvertFrom-Json -InputObject (Get-Content -LiteralPath $manifest -Raw -Encoding UTF8)
    # PowerShell 5.1 may return JSON arrays as one nested object. Flatten
    # exactly one array level before validating; never stringify the full list.
    $entries=New-Object 'System.Collections.Generic.List[string]'
    foreach($entry in @($decoded)) {
        if($entry -is [System.Array]) {
            foreach($value in $entry) {
                if($value -isnot [string]) {throw 'R43 retirement entries must be strings.'}
                $entries.Add($value)
            }
        } else {
            if($entry -isnot [string]) {throw 'R43 retirement entries must be strings.'}
            $entries.Add($entry)
        }
    }
    if($entries.Count -eq 0) {throw 'R43 retirement list is empty.'}
    $allowed='^installer/options/material-(crimson-silver|ultra-silver)/PrismaUI/views/OuroborosDialogue/(index\.html|reference-(art|dialogue)-r37\.js|assets/OUROBOROS_REFERENCE_SERIF\.ttf)$'
    $stamp=[DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss-fffffff')
    $backupRoot=Join-Path $root ('build-tools\R43-retired-overlays\'+$stamp)
    # Validate every path before moving even one file. This is idempotent:
    # already retired files are absent and are not recreated or removed.
    foreach($relative in $entries) {
        if($relative -cnotmatch $allowed) {throw ('Unexpected R43 retirement path: '+$relative)}
    }
    $moved=0
    foreach($relative in $entries) {
        $source=Join-Path $root $relative
        if(!(Test-Path -LiteralPath $source -PathType Leaf)) {continue}
        $backup=Join-Path $backupRoot $relative
        $null=New-Item -ItemType Directory -Path ([IO.Path]::GetDirectoryName($backup)) -Force
        Move-Item -LiteralPath $source -Destination $backup -ErrorAction Stop
        $moved++
    }
    if($moved -gt 0) {
        Write-Host ('R43 upgrade: backed up '+$moved+' obsolete material overlay files to '+$backupRoot)
    }
}
