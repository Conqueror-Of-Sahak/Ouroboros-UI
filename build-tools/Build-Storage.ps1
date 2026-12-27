# Storage configuration shared by the build and the drive-migration launcher.
# Windows PowerShell 5.1 compatible. Changes apply to this process and its children.
function Assert-NonSystemPath([string]$Path) {
    if ($Path -notmatch '^[A-Za-z]:[\\/]') { throw ('Use an absolute local drive path: ' + $Path) }
    $full = [IO.Path]::GetFullPath($Path)
    $drive = [IO.Path]::GetPathRoot($full).TrimEnd('\')
    if ($full.TrimEnd('\') -ieq $drive) { throw 'Use a dedicated build-kit folder, not a drive root.' }
    if ($drive -ieq 'C:' -or $drive -ieq $env:SystemDrive) {
        throw ('Build storage must be off C: and the Windows drive. Use the moved kit on F:. Path: ' + $full)
    }
    if (-not (Test-Path -LiteralPath ($drive + '\') -PathType Container)) { throw ('Drive is unavailable: ' + $drive) }
    # Do not silently follow a directory junction back onto C:.
    $ancestor = $full
    while ($ancestor) {
        if (Test-Path -LiteralPath $ancestor) {
            $item = Get-Item -LiteralPath $ancestor -Force
            if (-not $item.PSIsContainer) { throw ('A storage folder is a file: ' + $ancestor) }
            if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
                throw ('Use a normal folder, not a junction or symbolic link: ' + $ancestor)
            }
        }
        $ancestor = Split-Path -Parent $ancestor
    }
    return $full.TrimEnd('\')
}

function ConvertTo-CachePath([string]$Path) {
    return $Path.Replace('`','``').Replace(',','`,').Replace(';','`;')
}

function Get-BuildTempFolder([string]$VariableName, [string]$Fallback) {
    $configured = [Environment]::GetEnvironmentVariable($VariableName,'Process')
    if ($configured -match '^D:[\\/]') {
        return (Assert-NonSystemPath $configured)
    }
    return (Assert-NonSystemPath $Fallback)
}

function Initialize-BuildStorage([string]$ProjectPath, [string]$DependencyPath = '') {
    $project = Assert-NonSystemPath $ProjectPath
    $build = Assert-NonSystemPath (Join-Path $project '.build')
    if (-not $DependencyPath) { $DependencyPath = Join-Path $build 'vcpkg' }
    $DependencyPath = Assert-NonSystemPath $DependencyPath
    # Use a fresh native-build subtree after relocation: old CMake projects hold
    # absolute paths to C:. The existing vcpkg checkout/downloads remain reusable.
    $native = Join-Path $build 'native-off-c'
    # Amanj already keeps Windows temporary folders on D:. Preserve those paths.
    $temp = Get-BuildTempFolder 'TEMP' 'D:\OuroborosTemp'
    $tmp = Get-BuildTempFolder 'TMP' $temp
    $tmpdir = Get-BuildTempFolder 'TMPDIR' $temp
    $archives = Join-Path $build 'binary-cache'
    $downloads = Join-Path $DependencyPath 'downloads'
    $registries = Join-Path $build 'registry-cache'
    $debugLogs = Join-Path $build 'msbuild-logs'
    $nuget = Join-Path $build 'nuget-packages'
    $nugetHttp = Join-Path $build 'nuget-http-cache'
    foreach ($folder in @($build,$native,$temp,$tmp,$tmpdir,$archives,$registries,$debugLogs,$nuget,$nugetHttp)) {
        $null = Assert-NonSystemPath $folder
        New-Item -ItemType Directory -Path $folder -Force | Out-Null
    }
    # Avoid creating an empty vcpkg directory before git clone.
    if (Test-Path -LiteralPath $DependencyPath) {
        $null = Assert-NonSystemPath $downloads
        New-Item -ItemType Directory -Path $downloads -Force | Out-Null
    }
    $cacheSources = 'clear;files,' + (ConvertTo-CachePath $archives) + ',readwrite'
    # Reuse existing shared archives read-only; all NEW archives go to this kit.
    if ($env:LOCALAPPDATA) {
        $legacy = Join-Path $env:LOCALAPPDATA 'vcpkg\archives'
        if (Test-Path -LiteralPath $legacy -PathType Container) {
            $cacheSources += ';files,' + (ConvertTo-CachePath $legacy) + ',read'
        }
    }
    $values = @{
        TEMP=$temp; TMP=$tmp; TMPDIR=$tmpdir;
        VCPKG_ROOT=$DependencyPath;
        VCPKG_DOWNLOADS=$downloads;
        VCPKG_DEFAULT_BINARY_CACHE=$archives;
        VCPKG_BINARY_SOURCES=$cacheSources;
        X_VCPKG_REGISTRIES_CACHE=$registries;
        X_VCPKG_ASSET_SOURCES='clear';
        VCPKG_DISABLE_METRICS='1';
        MSBUILDDEBUGPATH=$debugLogs;
        MSBUILDDISABLENODEREUSE='1';
        VSCMD_SKIP_SENDTELEMETRY='1';
        NUGET_PACKAGES=$nuget;
        NUGET_HTTP_CACHE_PATH=$nugetHttp;
        VCPKG_KEEP_ENV_VARS='TEMP;TMP;TMPDIR;MSBUILDDEBUGPATH;NUGET_PACKAGES;NUGET_HTTP_CACHE_PATH'
    }
    $previous = @{}
    foreach ($key in $values.Keys) {
        $previous[$key] = [Environment]::GetEnvironmentVariable($key,'Process')
        [Environment]::SetEnvironmentVariable($key,[string]$values[$key],'Process')
    }
    return [pscustomobject]@{ProjectRoot=$project;BuildRoot=$build;NativeRoot=$native;VcpkgRoot=$DependencyPath;PreviousEnvironment=$previous}
}

function Restore-BuildEnvironment($Storage) {
    if ($null -eq $Storage) { return }
    foreach ($key in $Storage.PreviousEnvironment.Keys) {
        [Environment]::SetEnvironmentVariable($key,$Storage.PreviousEnvironment[$key],'Process')
    }
}
