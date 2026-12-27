$ErrorActionPreference = 'Stop'
$kitRoot = Split-Path -Parent $PSScriptRoot
$headerPath = Join-Path $kitRoot 'native\GridInventory\src\ui\OuroborosMenuTheme.h'
if (!(Test-Path -LiteralPath $headerPath) -or !(Test-Path -LiteralPath (Join-Path $kitRoot 'RUN-ME.bat'))) {
    throw 'Extract this repair into the existing Fix 30 folder, beside RUN-ME.bat, and replace matching files.'
}
if (!([IO.File]::ReadAllText($headerPath).Contains('#include "OuroborosXPState.h"'))) {
    throw 'The repaired OuroborosMenuTheme.h was not copied. Extract the repair again and replace matching files.'
}

# Stream the large self-contained preview as well as the small bundled one.
# Only the document head is buffered; embedded artwork and scripts are copied.
function Repair-Preview([string] $path) {
    if (!(Test-Path -LiteralPath $path)) { return }
    $temporary = $path + '.repair-' + [Guid]::NewGuid().ToString('N') + '.tmp'
    # Windows PowerShell can bind $null to an empty string for this .NET
    # string parameter. File.Replace rejects that as an invalid backup path.
    # Supply a real sibling backup path and retain the original preview.
    $backup = $path + '.before-dialogue-repair-' + [Guid]::NewGuid().ToString('N') + '.bak'
    $reader = $null
    $writer = $null
    try {
        $reader = [IO.StreamReader]::new($path, [Text.Encoding]::UTF8, $true)
        $prefix = [Text.StringBuilder]::new()
        $buffer = [char[]]::new(65536)
        while ($prefix.ToString().IndexOf('</head>', [StringComparison]::OrdinalIgnoreCase) -lt 0) {
            $count = $reader.Read($buffer, 0, $buffer.Length)
            if ($count -eq 0 -or $prefix.Length -gt 4194304) { throw "Cannot find the preview document head in $path" }
            [void] $prefix.Append($buffer, 0, $count)
        }
        $head = $prefix.ToString()
        if ($head.Contains('id="fix30-dialogue-size-repair"')) {
            Write-Host "Dialogue text already repaired: $path"
            return
        }
        $style = '<style id="fix30-dialogue-size-repair">#scene-dialogue .choice-list button{font-size:14px}</style>'
        $position = $head.IndexOf('</head>', [StringComparison]::OrdinalIgnoreCase)
        $head = $head.Insert($position, $style)
        $writer = [IO.StreamWriter]::new($temporary, $false, [Text.UTF8Encoding]::new($false))
        $writer.Write($head)
        while (($count = $reader.Read($buffer, 0, $buffer.Length)) -gt 0) {
            $writer.Write($buffer, 0, $count)
        }
        $writer.Dispose(); $writer = $null
        $reader.Dispose(); $reader = $null
        [IO.File]::Replace($temporary, $path, $backup)
        Write-Host "Dialogue choices now match the 14 px subtitle: $path"
    }
    finally {
        if ($null -ne $writer) { $writer.Dispose() }
        if ($null -ne $reader) { $reader.Dispose() }
        if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary -Force }
    }
}

Repair-Preview (Join-Path $kitRoot 'preview\Ouroboros_Fix_30_Preview.html')
Repair-Preview (Join-Path $kitRoot 'Ouroboros_Fix_30_Preview.html')
Write-Host 'Header dependency repaired. Starting the normal build; existing .build caches are retained.'
