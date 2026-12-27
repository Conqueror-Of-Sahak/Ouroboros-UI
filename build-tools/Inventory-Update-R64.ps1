# R64 overlay for an existing complete Ouroboros R60/R64 installation.
# Only freshly built native DLLs are packaged. The old filename remains an alias.
function Get-InventoryUpdateFiles([string]$Project) {
    $mapping=@{}
    $spec=Get-Content -LiteralPath (Join-Path $Project 'build-tools/FixedPackage.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    # Stage complete current art/font/movie sets so a generated frame or its
    # font cannot silently be absent. Native settings and HUD artwork are not
    # swept into this overlay. The current dialogue entrypoint includes the
    # modern CSS and renderer; PC-Preview HTML is not a game dependency.
    $trees=@(
        @{component='10-Ouroboros-Inventory';prefix='SKSE/Plugins/GridInventory_ink'},
        @{component='10-Ouroboros-Inventory';prefix='SKSE/Plugins/GridInventory_fonts'},
        @{component='15-Ouroboros-Menu-Theme';prefix='Interface'},
        @{component='20-Main-Menu';prefix='Interface'},
        @{component='30-Loading-Menu';prefix='Interface'},
        @{component='45-Dialogue';prefix='PrismaUI/views/OuroborosDialogue'}
    )
    foreach($tree in $trees){
        $component=Join-Path $Project ('runtime/'+$tree.component)
        $folder=Join-Path $component $tree.prefix
        if(!(Test-Path -LiteralPath $folder -PathType Container)){throw "Incomplete R64 source: $folder"}
        $root=(Get-Item -LiteralPath $component).FullName.TrimEnd('\','/')
        foreach($file in Get-ChildItem -LiteralPath $folder -File -Recurse){
            $relative=$file.FullName.Substring($root.Length+1).Replace('\','/')
            # Preserve the installed background setting; finish scripts are
            # staged by the explicit Silver/Crimson choice below.
            if($relative -in @('PrismaUI/views/OuroborosDialogue/background-option.js','PrismaUI/views/OuroborosDialogue/material-option.js')){continue}
            if($file.Extension -ieq '.dll'){throw "A prebuilt DLL is not an authored update input: $relative"}
            $mapping["base/$relative"]='runtime/'+$tree.component+'/'+$relative
        }
    }
    # Supply both sides of every finish override. When a finish does not own
    # a counterpart, take the current base winner, never an old installed file.
    $group=@($spec.installer.groups | Where-Object {$_.field -eq 'material'})[0]
    $paths=@($group.ini)+@($group.scripts)
    foreach($option in $group.options){$paths+=@($option.assetFiles)}
    $paths=@($paths | Sort-Object -Unique)
    foreach($option in $group.options){
        $name=$option.previewLabel
        foreach($asset in $paths){
            $source='installer/'+$option.source+'/'+$asset
            if(!(Test-Path -LiteralPath (Join-Path $Project $source) -PathType Leaf)){
                $source=$null
                foreach($component in $spec.components){
                    $candidate='runtime/'+$component+'/'+$asset
                    if(Test-Path -LiteralPath (Join-Path $Project $candidate) -PathType Leaf){$source=$candidate}
                }
                if(!$source){throw "Missing R64 material counterpart: $name/$asset"}
            }
            $mapping["options/$name/$asset"]=$source
        }
    }
    foreach($field in @('fog','bookcover')){
        $group=@($spec.installer.groups | Where-Object {$_.field -eq $field})[0]
        $mapping['base/'+$group.ini]='runtime/10-Ouroboros-Inventory/'+$group.ini
        foreach($choice in $group.options){
            $mapping[$choice.source+'/'+$group.ini]='installer/'+$choice.source+'/'+$group.ini
        }
    }
    foreach($file in @('DiabloLoot.ini','DiabloLoot_affixes.csv')){
        $mapping["options/compat-diablorim/SKSE/Plugins/$file"]="installer/options/compat-diablorim/SKSE/Plugins/$file"
    }
    foreach($file in @('info.xml','ModuleConfig.xml')){$mapping["fomod/$file"]="build-tools/R64-Update/fomod/$file"}
    $mapping['base/Docs/OuroborosUI/README-R64.txt']='README-R64.txt'
    return $mapping
}
function Assert-InventoryUpdateInputs([string]$Project){
    $mapping=Get-InventoryUpdateFiles $Project
    foreach($file in $mapping.Values){
        if(!(Test-Path -LiteralPath (Join-Path $Project $file) -PathType Leaf)){throw "Incomplete R64 Unified Inventory Header source. Missing $file"}
    }
    $required=@(
        'SKSE/Plugins/GridInventory_fonts/OUROBOROS_REFERENCE_SERIF.ttf',
        'PrismaUI/views/OuroborosDialogue/assets/OUROBOROS_REFERENCE_SERIF.ttf',
        'PrismaUI/views/OuroborosDialogue/modern-dialogue.css',
        'PrismaUI/views/OuroborosDialogue/book-cover-speech.js',
        'PrismaUI/views/OuroborosDialogue/book-cover-data.js',
        'PrismaUI/views/OuroborosDialogue/index.html',
        'Interface/Ouroboros/fonts_reference_r37.swf',
        'Interface/Ouroboros/ouroboros_theme.swf',
        'Interface/Ouroboros/book-covers/shared-silver-frame.swf',
        'Interface/Ouroboros/modern-arpg/main-world.jpg',
        'Interface/startmenu.swf','Interface/loadingmenu.swf'
    )
    foreach($prefix in @('SKSE/Plugins/GridInventory_ink/modern-arpg/','PrismaUI/views/OuroborosDialogue/assets/modern-arpg/')){
        foreach($name in @('tooltip-common-frame.png','tooltip-uncommon-frame.png','tooltip-rare-frame.png','tooltip-exquisite-frame.png','tooltip-gold-frame.png','leather-dark.png','shared-frame.png','stat-icons.png','arch-equipment.png','dragon-terminal.png')){$required+=$prefix+$name}
    }
    foreach($owner in @('SKSE/Plugins/GridInventory_ink/','Interface/Ouroboros/','PrismaUI/views/OuroborosDialogue/assets/')){
        foreach($rarity in @('common','uncommon','rare','exquisite','gold')){$required+=$owner+'concepts-r63/tooltips/'+$rarity+'.png'}
        foreach($font in @('ConceptRoman-Regular.ttf','ConceptRoman-Italic.ttf','ConceptRoman-Bold.ttf','ConceptRoman-Font-License.txt','ConceptSystemRoman-Regular.ttf','ConceptSystemRoman-Italic.ttf','ConceptSystemRoman-Font-License.txt')){$required+=$owner+'concepts-v2/'+$font}
    }
    foreach($file in $required){if(!$mapping.ContainsKey('base/'+$file)){throw "R64 update mapping omits required reference input: $file"}}
}
function Write-InventoryUpdate([string]$Project,[string]$Build,[string]$Dll,[string]$HudDll){
    $unique=[guid]::NewGuid().ToString('N')
    $stage=Join-Path $Build ('r63-update-'+$unique)
    $dist=Join-Path $Project 'dist'
    $zip=Join-Path $dist 'Ouroboros_R64_Unified_Inventory_Header_Game_Update.zip'
    $pending=Join-Path $dist ('Ouroboros_R64_'+$unique+'.building')
    try {
        $null=Assert-NonSystemPath $stage
        $null=New-Item -ItemType Directory -Path $stage,$dist -Force
        $mapping=Get-InventoryUpdateFiles $Project
        $mapping['base/SKSE/Plugins/GridInventory.dll']=$Dll
        $mapping['base/SKSE/Plugins/OuroborosHUD.dll']=$HudDll
        foreach($entry in $mapping.GetEnumerator()){
            $inputFile=$entry.Value
            if(![IO.Path]::IsPathRooted($inputFile)){$inputFile=Join-Path $Project $inputFile}
            $out=Join-Path $stage $entry.Key
            $null=New-Item -ItemType Directory -Path (Split-Path -Parent $out) -Force
            Copy-Item -LiteralPath $inputFile -Destination $out
        }
        $provenance=@{version='R64 Unified Inventory Header';packageType='inventory-update';nativeCompiled=$true;nativeBuildTargets=@('OuroborosHUD','GridInventory');inGameTested=$false;utc=[DateTime]::UtcNow.ToString('o');files=@()}
        foreach($native in @(@{name='GridInventory.dll';source=$Dll},@{name='OuroborosHUD.dll';source=$HudDll})){
            $relative='SKSE/Plugins/'+$native.name
            $hash=(Get-FileHash -LiteralPath $native.source -Algorithm SHA256).Hash.ToLowerInvariant()
            if((Get-FileHash -LiteralPath (Join-Path $stage ('base/'+$relative)) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $hash){throw "Native R64 staging mismatch: $relative"}
            $provenance.files+=@{name=$relative;sha256=$hash}
        }
        $record='base/R64-UPDATE-BUILD-INFO.json'
        $provenance | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $stage $record) -Encoding UTF8
        $mapping[$record]=$null
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        [IO.Compression.ZipFile]::CreateFromDirectory($stage,$pending,[IO.Compression.CompressionLevel]::Optimal,$false)
        $archive=[IO.Compression.ZipFile]::OpenRead($pending)
        try {
            $files=@($archive.Entries|ForEach-Object{$_.FullName.Replace('\','/')})
            foreach($required in $mapping.Keys){if($files -notcontains $required){throw "Missing staged entry $required"}}
            if($files.Count -ne $mapping.Count){throw 'Unexpected R64 game update entries.'}
        } finally {$archive.Dispose()}
        Move-Item -LiteralPath $pending -Destination $zip -Force
        Write-Host ("SUCCESS: {0}" -f $zip)
        Write-Host 'Install above the complete Ouroboros R60/R64 base. Select your finish, tab motion and book material.'
        Write-Host 'Native compilation completed. In-game testing has not been performed by this build script.'
    }finally{
        if(Test-Path -LiteralPath $pending){Remove-Item -LiteralPath $pending -Force}
        if(Test-Path -LiteralPath $stage){Remove-Item -LiteralPath $stage -Recurse -Force}
    }
}
