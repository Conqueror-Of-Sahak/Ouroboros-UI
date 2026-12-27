param([string]$SourceRoot = $PSScriptRoot)

# Windows PowerShell 5.1. No downloads and no replacement of existing files.
Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'

function Test-MissingException([System.Exception]$Exception) {
    $current = $Exception
    while ($null -ne $current) {
        if ($current -is [System.IO.FileNotFoundException] -or $current -is [System.IO.DirectoryNotFoundException]) { return $true }
        $current = $current.InnerException
    }
    return $false
}

function Assert-SafePath([string]$Path, [switch]$AllowMissing, [switch]$Directory) {
    $full = [System.IO.Path]::GetFullPath($Path)
    $chain = New-Object 'System.Collections.Generic.List[string]'
    $current = $full
    while (-not [string]::IsNullOrEmpty($current)) {
        $chain.Insert(0, $current)
        $current = [System.IO.Path]::GetDirectoryName($current)
    }
    for ($i = 0; $i -lt $chain.Count; $i++) {
        $part = $chain[$i]
        try { $attributes = [System.IO.File]::GetAttributes($part) }
        catch {
            if (Test-MissingException $_.Exception) {
                if ($AllowMissing) { return $false }
                throw "Missing source file: $full. Extract all ZIP parts into the same fresh folder."
            }
            throw
        }
        if (($attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) {
            throw "A link or redirected folder cannot be used: $part"
        }
        $isDirectory = ($attributes -band [System.IO.FileAttributes]::Directory) -ne 0
        if ($i -lt $chain.Count - 1 -or $Directory) {
            if (-not $isDirectory) { throw "A folder is required here: $part" }
        } elseif ($isDirectory -or ($attributes -band [System.IO.FileAttributes]::Device) -ne 0) {
            throw "A regular file is required here: $part"
        }
    }
    return $true
}

function Get-SafeRelativePath($Value) {
    if ($Value -isnot [string] -or [string]::IsNullOrEmpty($Value)) { throw 'The source inventory contains an empty or invalid path.' }
    if ($Value.Contains('\') -or $Value.Contains(':') -or $Value.StartsWith('/') -or [System.IO.Path]::IsPathRooted($Value)) {
        throw "Unsafe path in source inventory: $Value"
    }
    foreach ($part in $Value.Split('/')) {
        if ([string]::IsNullOrEmpty($part) -or $part -eq '.' -or $part -eq '..' -or $part.EndsWith(' ') -or $part.EndsWith('.') -or $part -match '^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)' -or $part -match '[<>"|?*]') {
            throw "Unsafe path in source inventory: $Value"
        }
        foreach ($character in $part.ToCharArray()) {
            if ([int]$character -lt 32) { throw "Unsafe path in source inventory: $Value" }
        }
    }
    return $Value
}

function Join-SourcePath([string]$Root, [string]$Relative) {
    return [System.IO.Path]::Combine($Root, $Relative.Replace('/', [System.IO.Path]::DirectorySeparatorChar))
}

function Get-Inventory([string]$Root) {
    $manifest = Join-SourcePath $Root 'SOURCE-INVENTORY.json'
    [void](Assert-SafePath $manifest)
    try { $data = Get-Content -LiteralPath $manifest -Raw -Encoding UTF8 | ConvertFrom-Json }
    catch { throw 'SOURCE-INVENTORY.json cannot be read. Extract all ZIP parts again.' }
    if ($null -eq $data.PSObject.Properties['revision'] -or $data.revision -ne 85 -or $null -eq $data.PSObject.Properties['files'] -or $data.files -isnot [Array] -or $data.files.Count -eq 0) {
        throw 'SOURCE-INVENTORY.json is not a complete R85 source inventory.'
    }
    $entries = New-Object 'System.Collections.Generic.List[object]'
    $byPath = New-Object 'System.Collections.Generic.Dictionary[string,object]' ([System.StringComparer]::OrdinalIgnoreCase)
    foreach ($raw in $data.files) {
        foreach ($field in @('path','source_path','bytes','sha256')) {
            if ($null -eq $raw -or $null -eq $raw.PSObject.Properties[$field]) { throw 'The source inventory contains an invalid file entry.' }
        }
        $path = Get-SafeRelativePath $raw.path
        $source = Get-SafeRelativePath $raw.source_path
        if ($path -ieq 'SOURCE-INVENTORY.json' -or $source -ieq 'SOURCE-INVENTORY.json') { throw 'The source inventory must not list itself as a source file.' }
        if (($raw.bytes -isnot [int] -and $raw.bytes -isnot [long]) -or $raw.bytes -lt 0 -or $raw.sha256 -isnot [string] -or $raw.sha256 -notmatch '^[0-9a-fA-F]{64}$') {
            throw "Invalid size or checksum in source inventory: $path"
        }
        if ($byPath.ContainsKey($path)) { throw "Two source entries use the same Windows path: $path" }
        $row = [pscustomobject]@{ path = $path; source_path = $source; bytes = [long]$raw.bytes; sha256 = $raw.sha256.ToLowerInvariant() }
        $entries.Add($row)
        $byPath.Add($path, $row)
    }
    foreach ($row in $entries) {
        if (-not $byPath.ContainsKey($row.source_path)) { throw "The inventory has no complete source entry for: $($row.source_path)" }
        $canonical = $byPath[$row.source_path]
        if ($canonical.path -cne $row.source_path -or $canonical.source_path -cne $canonical.path) { throw "The inventory has no complete source entry for: $($row.source_path)" }
        if ($canonical.bytes -ne $row.bytes -or $canonical.sha256 -cne $row.sha256) { throw "Conflicting checksums in source inventory: $($row.path)" }
    }
    return ,$entries
}

function Get-Stamp([string]$Path) {
    $info = New-Object System.IO.FileInfo($Path)
    $info.Refresh()
    return [pscustomobject]@{ bytes = $info.Length; key = ($Path + '|' + $info.Length + '|' + $info.LastWriteTimeUtc.Ticks) }
}

function Get-CheckedHash([string]$Path, $Cache) {
    [void](Assert-SafePath $Path)
    $before = Get-Stamp $Path
    if (-not $Cache.ContainsKey($before.key)) {
        $stream = $null
        $algorithm = $null
        try {
            # A read-only shared handle prevents writes/deletion during hashing.
            $stream = [System.IO.File]::Open($Path, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::Read)
            $algorithm = [System.Security.Cryptography.SHA256]::Create()
            $hash = ([System.BitConverter]::ToString($algorithm.ComputeHash($stream))).Replace('-', '').ToLowerInvariant()
        } finally {
            if ($null -ne $stream) { $stream.Dispose() }
            if ($null -ne $algorithm) { $algorithm.Dispose() }
        }
        [void](Assert-SafePath $Path)
        $after = Get-Stamp $Path
        if ($before.key -cne $after.key) { throw "This file changed while it was being checked: $Path. Close other programs and try again." }
        $Cache.Add($before.key, [pscustomobject]@{ bytes = $before.bytes; sha256 = $hash })
    }
    return $Cache[$before.key]
}

function Assert-RowHash([string]$Path, $Row, $Cache, [string]$Description) {
    $actual = Get-CheckedHash $Path $Cache
    if ($actual.bytes -ne $Row.bytes -or $actual.sha256 -cne $Row.sha256) {
        throw "$Description`: $($Row.path). Keep any edits and extract the package into a fresh folder."
    }
}

function Ensure-Parent([string]$Path) {
    $chain = New-Object 'System.Collections.Generic.List[string]'
    $current = [System.IO.Path]::GetFullPath($Path)
    while (-not [string]::IsNullOrEmpty($current)) {
        $chain.Insert(0, $current)
        $current = [System.IO.Path]::GetDirectoryName($current)
    }
    foreach ($part in $chain) {
        if (-not (Assert-SafePath $part -AllowMissing -Directory)) { [void][System.IO.Directory]::CreateDirectory($part) }
        [void](Assert-SafePath $part -Directory)
    }
}

function Copy-Missing([string]$Root, $Row, $Cache) {
    $source = Join-SourcePath $Root $Row.source_path
    $destination = Join-SourcePath $Root $Row.path
    Assert-RowHash $source $Row $Cache 'A source file does not match the package'
    if (Assert-SafePath $destination -AllowMissing) {
        Assert-RowHash $destination $Row $Cache 'An existing file differs from the package'
        return $false
    }
    $parent = [System.IO.Path]::GetDirectoryName($destination)
    Ensure-Parent $parent
    [void](Assert-SafePath $source)
    $temp = [System.IO.Path]::Combine($parent, '.ouroboros-r85-' + [System.Guid]::NewGuid().ToString('N') + '.tmp')
    try {
        $inputStream = $null
        $outputStream = $null
        try {
            $inputStream = [System.IO.File]::Open($source, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::Read)
            $outputStream = [System.IO.File]::Open($temp, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None)
            $inputStream.CopyTo($outputStream)
            $outputStream.Flush($true)
        } finally {
            if ($null -ne $outputStream) { $outputStream.Dispose() }
            if ($null -ne $inputStream) { $inputStream.Dispose() }
        }
        $tempCache = New-Object 'System.Collections.Generic.Dictionary[string,object]' ([System.StringComparer]::OrdinalIgnoreCase)
        Assert-RowHash $temp $Row $tempCache 'A copied source file did not verify'
        [void](Assert-SafePath $parent -Directory)
        if (Assert-SafePath $destination -AllowMissing) {
            Assert-RowHash $destination $Row $Cache 'An existing file differs from the package'
            return $false
        }
        try {
            # File.Move has no overwrite flag on .NET Framework: the commit
            # fails if another process created the destination in the meantime.
            [System.IO.File]::Move($temp, $destination)
        } catch {
            if (Assert-SafePath $destination -AllowMissing) {
                Assert-RowHash $destination $Row $Cache 'An existing file differs from the package'
                return $false
            }
            throw
        }
        return $true
    } finally {
        if ([System.IO.File]::Exists($temp)) { [System.IO.File]::Delete($temp) }
    }
}

function Show-SourceProgress([string]$Stage, [int]$Done, [int]$Total) {
    if ($Done -eq 1 -or $Done % 100 -eq 0 -or $Done -eq $Total) {
        Write-Progress -Activity 'Preparing complete Ouroboros R85 source' -Status "$Stage source files: $Done / $Total" -PercentComplete ([int](100.0 * $Done / [Math]::Max(1, $Total)))
    }
}

function Invoke-PrepareSource([string]$Root) {
    [void](Assert-SafePath $Root -Directory)
    $entries = Get-Inventory $Root
    $cache = New-Object 'System.Collections.Generic.Dictionary[string,object]' ([System.StringComparer]::OrdinalIgnoreCase)
    $sources = New-Object 'System.Collections.Generic.Dictionary[string,object]' ([System.StringComparer]::OrdinalIgnoreCase)
    $missing = New-Object 'System.Collections.Generic.List[object]'
    $existing = New-Object 'System.Collections.Generic.List[object]'
    # Locate every required file first. No files are copied during preflight.
    foreach ($row in $entries) {
        if (-not $sources.ContainsKey($row.source_path)) { $sources.Add($row.source_path, $row) }
        [void](Assert-SafePath (Join-SourcePath $Root $row.source_path))
        if (Assert-SafePath (Join-SourcePath $Root $row.path) -AllowMissing) { $existing.Add($row) }
        else { $missing.Add($row) }
    }
    $count = 0
    $total = $sources.Count + $existing.Count
    foreach ($pair in $sources.GetEnumerator()) {
        Assert-RowHash (Join-SourcePath $Root $pair.Key) $pair.Value $cache 'A source file does not match the package'
        $count++
        Show-SourceProgress 'Checking' $count $total
    }
    foreach ($row in $existing) {
        Assert-RowHash (Join-SourcePath $Root $row.path) $row $cache 'An existing file differs from the package'
        $count++
        Show-SourceProgress 'Checking' $count $total
    }
    # Every canonical and existing destination hash has passed before copying.
    $created = 0
    $count = 0
    foreach ($row in $missing) {
        if (Copy-Missing $Root $row $cache) { $created++ }
        $count++
        Show-SourceProgress 'Preparing' $count $missing.Count
    }
    $count = 0
    foreach ($row in $entries) {
        Assert-RowHash (Join-SourcePath $Root $row.path) $row $cache 'A source file did not verify'
        $count++
        Show-SourceProgress 'Verifying' $count $entries.Count
    }
    return [pscustomobject]@{ verified_files = $entries.Count; created_files = $created }
}

try {
    $root = [System.IO.Path]::GetFullPath($SourceRoot)
    Write-Host 'Checking all extracted source parts before preparing files...'
    $result = Invoke-PrepareSource $root
    Write-Progress -Activity 'Preparing complete Ouroboros R85 source' -Completed
    Write-Host ("Ready. All {0:N0} source files are verified." -f $result.verified_files)
    Write-Host 'Open PC-Preview\START.html to preview, or run RUN-ME.bat to build.'
    exit 0
} catch {
    Write-Progress -Activity 'Preparing complete Ouroboros R85 source' -Completed
    Write-Host ("Source preparation stopped: " + $_.Exception.Message) -ForegroundColor Red
    Write-Host 'Existing source files were not replaced. Correct the issue, then run this again.'
    exit 1
}
