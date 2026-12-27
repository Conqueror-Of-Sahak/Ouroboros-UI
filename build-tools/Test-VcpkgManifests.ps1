# Validate names before downloading tools or asking CMake to configure a target.
# PowerShell's ordinary -match is case-insensitive; -cnotmatch is intentional.
function Test-VcpkgManifests([string]$ProjectRoot) {
    $components = @('OuroborosHUD', 'OuroborosDialogue', 'GridInventory')
    $seen = @{}
    foreach ($component in $components) {
        $relative = 'native/' + $component + '/vcpkg.json'
        $path = Join-Path $ProjectRoot $relative
        if (!(Test-Path -LiteralPath $path -PathType Leaf)) {
            throw "Missing native dependency manifest: $relative"
        }
        try {
            $manifest = Get-Content -LiteralPath $path -Raw -Encoding UTF8 -ErrorAction Stop | ConvertFrom-Json -ErrorAction Stop
        } catch {
            throw "Cannot parse native dependency manifest $relative : $($_.Exception.Message)"
        }
        if ($null -eq $manifest) { throw "Empty native dependency manifest: $relative" }
        $property = $manifest.PSObject.Properties['name']
        if ($null -eq $property -or $property.Value -isnot [string]) {
            throw "Missing string package name in $relative"
        }
        $name = $property.Value
        if ($name -cnotmatch '^[a-z0-9]+(-[a-z0-9]+)*$' -or
            $name -cmatch '^(core|default|con|prn|aux|nul|com[0-9]|lpt[0-9])$') {
            throw "Invalid vcpkg package name '$name' in $relative. Use lowercase ASCII letters, digits and single hyphens; reserved names are not allowed."
        }
        if ($seen.ContainsKey($name)) { throw "Duplicate native package name '$name' in $relative" }
        $seen[$name] = $true
    }
    Write-Host ('Native dependency manifest names verified: ' + $components.Count + '.')
}
