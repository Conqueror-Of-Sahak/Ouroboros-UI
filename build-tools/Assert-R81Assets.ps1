# Current original artwork is the only allowed menu artwork. No restoration.
function Assert-R81Assets([string]$ProjectRoot) {
    $spec=Get-Content -LiteralPath (Join-Path $ProjectRoot 'authoring/original-assets-r81.json') -Raw | ConvertFrom-Json
    $retired=Get-Content -LiteralPath (Join-Path $ProjectRoot 'authoring/retired-assets-r81.json') -Raw | ConvertFrom-Json
    foreach($row in $retired.files) {
        if(Test-Path -LiteralPath (Join-Path $ProjectRoot $row.path)) {throw "Retired asset returned: $($row.path). Apply the R81 cleanup before building."}
    }
    foreach($property in $spec.assets.PSObject.Properties) {
        $asset=$property.Value
        if(!$asset.PSObject.Properties['sha256']){continue}
        foreach($owner in @('runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink','runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros')) {
            $path=Join-Path (Join-Path $ProjectRoot $owner) $asset.asset
            if(!(Test-Path -LiteralPath $path -PathType Leaf)){throw "Missing original artwork: $path"}
            if((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ine $asset.sha256){throw "Artwork differs from the approved original: $path"}
        }
    }
    # Dialogue owns a third copy of the fixed background, outside the native
    # and Scaleform asset folders checked above.
    $dialogueLeather=Join-Path $ProjectRoot 'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/r81/menu-leather.png'
    if(!(Test-Path -LiteralPath $dialogueLeather -PathType Leaf)){throw "Missing original dialogue background: $dialogueLeather"}
    if((Get-FileHash -LiteralPath $dialogueLeather -Algorithm SHA256).Hash -ine $spec.assets.'menu-leather'.sha256){throw 'Dialogue background differs from the approved black leather.'}
    # These movies are delivered precompiled. Never refresh their hashes in
    # a native build: a missing or altered movie must stop packaging.
    $movieSpec=Get-Content -LiteralPath (Join-Path $ProjectRoot 'build-tools/R81RuntimeAssets.json') -Raw | ConvertFrom-Json
    $movieNames=@('r81/menu-assets.swf','r81/auxiliary-chrome.swf','r81/menu-material.swf','book-covers/ash-silver.swf','ouroboros_theme.swf')
    foreach($property in $spec.assets.PSObject.Properties) {
        if($property.Name.StartsWith('quest-') -and $property.Name -ne 'quest-book'){$movieNames+=('r81/'+$property.Name+'.swf')}
    }
    $wanted=@($movieNames | ForEach-Object {'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/'+$_} | Sort-Object)
    $recorded=@($movieSpec.files | ForEach-Object {$_.path} | Sort-Object)
    if($movieSpec.revision -ne 81 -or ($wanted -join '|') -cne ($recorded -join '|')){throw 'Compiled R81 movie manifest does not cover exactly the current menu dependencies.'}
    foreach($row in $movieSpec.files) {
        $path=Join-Path $ProjectRoot $row.path
        if(!(Test-Path -LiteralPath $path -PathType Leaf)){throw "Missing compiled R81 movie: $($row.path)"}
        if((Get-Item -LiteralPath $path).Length -ne $row.bytes -or (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ine $row.sha256){throw "Compiled R81 movie changed: $($row.path)"}
    }
    if($spec.revision -ge 82) {
        $r82=Get-Content -LiteralPath (Join-Path $ProjectRoot 'build-tools/R82AuthoredAssets.json') -Raw | ConvertFrom-Json
        $r82Names=@('r82/system-chrome.swf','r81/menu-assets.swf','r81/menu-material.swf','book-covers/ash-silver.swf')
        foreach($property in $spec.assets.PSObject.Properties) {
            $asset=$property.Value
            if(!$asset.asset.StartsWith('r82/') -and !$asset.asset.StartsWith('r85/')){continue}
            if(($asset.size | Measure-Object -Maximum).Maximum -ne 2048){throw "Menu texture is not a 2K export: $($property.Name)"}
            $movie=[IO.Path]::ChangeExtension($asset.asset,'.swf')
            if($spec.revision -ge 85 -and $asset.movie -cne $movie){throw "Active texture has a stale movie path: $($property.Name)"}
            $r82Names+=$movie
            if($property.Name.StartsWith('quest-') -and $property.Name -ne 'quest-book'){$r82Names+=('r81/'+$property.Name+'.swf')}
        }
        $r82Wanted=@($r82Names | ForEach-Object {'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/'+$_} | Sort-Object)
        $r82Recorded=@($r82.files | ForEach-Object {$_.path} | Sort-Object)
        if($r82.revision -ne $spec.revision -or ($r82Wanted -join '|') -cne ($r82Recorded -join '|')){throw 'Compiled libraries do not cover the current menu art and revision.'}
        foreach($row in $r82.files) {
            $path=Join-Path $ProjectRoot $row.path
            if(!(Test-Path -LiteralPath $path -PathType Leaf)){throw "Missing R82 compiled library: $($row.path)"}
            if((Get-Item -LiteralPath $path).Length -ne $row.bytes -or (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ine $row.sha256){throw "R82 compiled library changed: $($row.path)"}
            foreach($dependency in $row.assets) {
                $current=$spec.assets.PSObject.Properties[$dependency.key].Value
                if($null -eq $current -or $dependency.png -cne $current.asset -or $dependency.sha256 -cne $current.sha256){throw "Stale R82 image dependency: $($row.path)"}
            }
        }
    }
    $badHashes=@{}
    foreach($row in $retired.files){if(!$row.PSObject.Properties['blockHash'] -or $row.blockHash -ne $false){$badHashes[$row.sha256.ToLowerInvariant()]=$true}}
    foreach($folder in @('runtime','PC-Preview','installer')) {
        foreach($file in Get-ChildItem -LiteralPath (Join-Path $ProjectRoot $folder) -Recurse -File) {
            if($file.Extension.ToLowerInvariant() -notin @('.png','.jpg','.jpeg','.svg','.webp','.bmp','.dds','.tga','.gif','.swf')){continue}
            $hash=(Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
            if($badHashes.ContainsKey($hash)){throw "Retired artwork returned under another name: $($file.FullName)"}
        }
    }
    Write-Host 'Menu artwork gate passed: original artwork, dialogue background and compiled movies verified; retired paths and renamed copies absent.'
}
