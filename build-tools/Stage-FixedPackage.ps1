# Fix62 preflight repair R2. Ship together with Repair-LegacyInstaller.ps1.
# The full mod is required. Layout, character and material choices are separate.
# Material may replace only its explicit skin-art allowlist and three settings.
# This validator uses Windows PowerShell only; no Python is needed to build.
function Assert-InstallerPath([string]$Value) {
    $normal=$Value.Replace('\','/')
    if([string]::IsNullOrWhiteSpace($normal) -or $normal.StartsWith('/') -or $normal.Contains(':') -or
       $normal.Split('/') -contains '' -or $normal.Split('/') -contains '.' -or $normal.Split('/') -contains '..') {
        throw "Unsafe installer path: $Value"
    }
    return $normal
}
function Assert-XmlChildren($Node,[string[]]$Expected,[string]$Context) {
    # LocalName avoids PowerShell's XML adapter shadowing Name with a name
    # attribute (installStep/plugin) or the metadata's <Name> child element.
    $actual=@($Node.ChildNodes | Where-Object {$_.NodeType -eq 'Element'} | ForEach-Object {$_.LocalName})
    if(($actual -join '|') -cne ($Expected -join '|')){throw "Unexpected installer $Context"}
}
function Assert-XmlAttributes($Node,[hashtable]$Expected,[string]$Context) {
    if($Node.Attributes.Count -ne $Expected.Count){throw "Unexpected installer $Context attributes"}
    foreach($key in $Expected.Keys) {
        if($Node.GetAttribute($key) -cne [string]$Expected[$key]){throw "Invalid installer $Context : $key"}
    }
}
function Get-InstallerFileMap([string]$Folder,[string[]]$IgnoredPrefixes=@()) {
    $files=@{}
    if(Test-Path -LiteralPath $Folder -PathType Container) {
        $prefix=(Get-Item -LiteralPath $Folder).FullName.TrimEnd('\','/')
        foreach($file in Get-ChildItem -LiteralPath $Folder -File -Recurse -Force) {
            $key=$file.FullName.Substring($prefix.Length+1).Replace('\','/').ToLowerInvariant()
            $skip=$false
            foreach($retired in $IgnoredPrefixes){if($key.StartsWith($retired)){$skip=$true;break}}
            if($skip){continue}
            if($file.Name.StartsWith('.') -or $file.Extension -ieq '.writing'){throw "Unfinished build file in package: $key"}
            if($files.ContainsKey($key)){throw "Case-colliding installer path: $key"}
            $files[$key]=$file.FullName
        }
    }
    return $files
}
function Get-InstallerSettingPath($Group,[string]$Name) {
    $property=$Group.PSObject.Properties[$Name]
    if($null -eq $property -or $property.Value -isnot [string] -or [string]::IsNullOrWhiteSpace($property.Value)) {
        throw "Installer group '$($Group.field)' requires a '$Name' path in build-tools/FixedPackage.json. Apply the complete matching Fix62 update."
    }
    return Assert-InstallerPath $property.Value
}
function Get-InstallerExpectedSettings($Group,[string]$Value) {
    $settings=@{}
    if($Group.field -ceq 'maintext') {
        if($Group.movie -cne 'Interface/Ouroboros/main_menu_text.swf'){throw 'Unexpected main-menu text movie path.'}
        $choice=@($Group.options | Where-Object {$_.id -ceq $Value})[0]
        $settings[$Group.movie.ToLowerInvariant()]=[string]$choice.movieBase64
    } elseif($Group.field -ceq 'background') {
        $choice=@($Group.options | Where-Object {$_.id -ceq $Value})[0]
        $settings[$Group.ini.ToLowerInvariant()]="[Background]`nTransparency=$($choice.transparency)`n"
        $opacity=((100-[double]$choice.transparency)/100).ToString('0.##',[Globalization.CultureInfo]::InvariantCulture)
        $settings[(Get-InstallerSettingPath $Group 'script').ToLowerInvariant()]="window.OuroborosBackgroundOpacity = $opacity;`n"
    } elseif($Group.field -ceq 'material') {
        $settings['skse/plugins/ouroboroscrimsonmaterial.ini']="[Material]`nTheme=$Value`n"
        foreach($path in @('prismaui/views/ouroboroshud/material-option.js','prismaui/views/ouroborosdialogue/material-option.js')) {
            $settings[$path]="window.OuroborosCrimsonMaterial = '$Value';`n"
        }
    } elseif($Group.field -cin @('camera','time','pose','fog','bookcover')) {
        $choice=@($Group.options | Where-Object {$_.id -ceq $Value})
        if($choice.Count -ne 1){throw 'Unknown native setting choice.'}
        $settings[(Assert-InstallerPath $Group.ini).ToLowerInvariant()]=[string]$choice[0].content
    } elseif($Group.field -cin @('layout','character')) {
        $key=(Get-InstallerSettingPath $Group 'script').ToLowerInvariant()
        $settings[$key]="window.OuroborosHUDOptions = window.OuroborosHUDOptions || {};`nwindow.OuroborosHUDOptions.$($Group.field) = '$Value';`n"
        if($Group.field -ceq 'layout') {
            if($Group.movie -cne 'Interface/Ouroboros/hud_layout.swf'){throw 'Unexpected HUD layout movie path.'}
            $choice=@($Group.options | Where-Object {$_.id -ceq $Value})[0]
            $settings[$Group.movie.ToLowerInvariant()]=[string]$choice.movieBase64
        }
    } else {throw "Unsupported installer group '$($Group.field)'. Apply matching Fix62 build-tools and FixedPackage.json files."}
    return $settings
}
function Read-InstallerSetting([string]$Path,[string]$Key) {
    if($Key -cin @('interface/ouroboros/hud_layout.swf','interface/ouroboros/main_menu_text.swf')) {
        return [Convert]::ToBase64String([IO.File]::ReadAllBytes($Path))
    }
    return [IO.File]::ReadAllText($Path).Replace("`r`n","`n")
}
function Assert-MaterialAssetPath([string]$Value) {
    $key=(Assert-InstallerPath $Value).ToLowerInvariant()
    $allowed=($key.StartsWith('skse/plugins/gridinventory_ink/') -and $key.EndsWith('.png')) -or
        ($key.StartsWith('prismaui/views/ouroboroshud/assets/') -and $key.EndsWith('.png')) -or
        ($key.StartsWith('prismaui/views/ouroborosdialogue/assets/') -and ($key.EndsWith('.png') -or $key.EndsWith('.svg'))) -or
        ($key.StartsWith('interface/ouroboros/') -and $key.EndsWith('.swf')) -or
        ($key -cin @('interface/startmenu.swf','interface/loadingmenu.swf','interface/ouroboros/modern-arpg/main-world.jpg','interface/ouroboroshud/compass-backdrop.swf','interface/infinityui/hudmenu/hudmoviebaseinstance/questitemlist.swf','prismaui/views/ouroborosdialogue/dialogue.css','prismaui/views/ouroboroshud/hud-design.css','prismaui/views/ouroborosdialogue/assets/ouroboros-ironbound-regular.ttf'))
    if(!$allowed){throw "Material asset must be approved PNG/SVG/SWF artwork, the exact R61 main world image, or the exact Ironbound font: $Value"}
    return $key
}
function Assert-FomodTemplate([string]$ProjectRoot,$Spec,[string]$PackageRoot='') {
    if($Spec.packageType -cne 'fomod'){throw 'This build requires the FOMOD package manifest.'}
    $components=@('00-Documentation','10-Ouroboros-Inventory','11-Crimson-Inventory','15-Ouroboros-Menu-Theme','20-Main-Menu','30-Loading-Menu','41-Ouroboros-HUD','45-Dialogue')
    if(($Spec.components -join '|') -cne ($components -join '|')){throw 'All existing base components must remain required in order.'}
    $install=$Spec.installer
    $baseName=Assert-InstallerPath $install.baseFolder
    $source=if($PackageRoot){$PackageRoot}else{Join-Path $ProjectRoot $install.source}
    [xml]$xml=Get-Content -LiteralPath (Join-Path $source 'fomod\ModuleConfig.xml') -Raw -Encoding UTF8
    $config=$xml.DocumentElement
    if($config.LocalName -cne 'config'){throw 'Invalid FOMOD root.'}
    Assert-XmlChildren $config @('moduleName','moduleDependencies','requiredInstallFiles','installSteps') 'sections'
    if($config.SelectSingleNode('moduleName').InnerText -cne ('Ouroboros UI - '+$Spec.version)){throw 'FOMOD version mismatch.'}
    $required=$config.SelectSingleNode('requiredInstallFiles')
    Assert-XmlChildren $required @('folder') 'required base'
    Assert-XmlAttributes $required.SelectSingleNode('folder') @{source=$baseName;destination='';priority=[string]$install.basePriority} 'required base'
    $steps=$config.SelectSingleNode('installSteps')
    Assert-XmlAttributes $steps @{order='Explicit'} 'step order'
    $allStepNodes=@($steps.SelectNodes('installStep'))
    [xml]$compat=Get-Content -LiteralPath (Join-Path $ProjectRoot 'build-tools/Compatibility-Fomod.xml') -Raw -Encoding UTF8
    if($config.SelectSingleNode('moduleDependencies').OuterXml -cne $compat.compatibility.moduleDependencies.OuterXml -or
       $allStepNodes[0].OuterXml -cne $compat.compatibility.installStep.OuterXml){throw 'Compatibility detection/requirement contract mismatch.'}
    $stepNodes=@($allStepNodes | Select-Object -Skip 1)
    $pages=@(@{group=$install.groups[2];material='';name=$install.groups[2].step})
    foreach($index in (0..($install.groups.Count-1) | Where-Object {$_ -ne 2})) {
        $group=$install.groups[$index]
        $materialChoices=@($install.groups[2].options | Where-Object {$_.id -ceq $install.groups[2].default})+@($install.groups[2].options | Where-Object {$_.id -cne $install.groups[2].default})
        foreach($materialChoice in $materialChoices) {
            $material=$materialChoice.id;$label=$materialChoice.previewLabel
            $pages+=@{group=$group;material=$material;name=$group.step+' - '+$label}
        }
    }
    Assert-XmlChildren $steps (@('installStep')+@($pages | ForEach-Object {'installStep'})) 'material-first themed pages'
    if(@($install.groups).Count -ne 7 -or $install.groups[0].field -cne 'layout' -or $install.groups[1].field -cne 'character' -or $install.groups[2].field -cne 'material' -or
       @($install.groups[0].options).Count -ne 2 -or @($install.groups[1].options).Count -ne 3 -or @($install.groups[2].options).Count -ne 2){throw 'Expected independent 2 x 3 x 2 choices.'}
    if(($install.groups[0].options.id -join '|') -cne 'bars|orb' -or ($install.groups[1].options.id -join '|') -cne 'dragon|paladin|kawa' -or
       ($install.groups[2].options.id -join '|') -cne 'ultra-silver|crimson' -or
       $install.groups[0].default -cne 'bars' -or $install.groups[1].default -cne 'dragon' -or $install.groups[2].default -cne 'ultra-silver'){throw 'HUD/material choices/defaults mismatch.'}
    if($install.groups[0].script -cne 'PrismaUI/views/OuroborosHUD/hud-layout-option.js' -or
       $install.groups[1].script -cne 'PrismaUI/views/OuroborosHUD/hud-artwork-option.js'){throw 'HUD option script contract mismatch.'}
    if($install.groups[0].script -ieq $install.groups[1].script){throw 'Layout and artwork must use separate scripts.'}
    if($install.groups[2].ini -cne 'SKSE/Plugins/OuroborosCrimsonMaterial.ini' -or
       ($install.groups[2].scripts -join '|') -cne 'PrismaUI/views/OuroborosHUD/material-option.js|PrismaUI/views/OuroborosDialogue/material-option.js'){throw 'Shared native/HUD/dialogue material contract mismatch.'}
    if(($install.groups.field -join '|') -cne 'layout|character|material|camera|time|pose|maintext' -or
       ($install.groups[3].options.id -join '|') -cne 'player|current' -or
       ($install.groups[4].options.id -join '|') -cne 'live|paused' -or
       ($install.groups[5].options.id -join '|') -cne 'star|off'){throw 'Native option groups mismatch.'}
    if(($install.groups[6].options.id -join '|') -cne 'journey|road|veil|embers|poe|off' -or $install.groups[6].default -cne 'journey') {throw 'Main-menu text choices mismatch.'}
    $settingFiles=@{}
    foreach($group in $install.groups) {
        foreach($key in (Get-InstallerExpectedSettings $group $group.default).Keys) {
            if($settingFiles.ContainsKey($key)){throw 'Independent options share a setting file.'}
            $settingFiles[$key]=$true
        }
    }
    $expectedFiles=@{'fomod/moduleconfig.xml'=$true;'fomod/info.xml'=$true}
    $compatFiles=Get-InstallerFileMap (Join-Path $source 'options/compat-diablorim')
    if($compatFiles.Count -ne 2 -or !$compatFiles.ContainsKey('skse/plugins/diabloloot.ini') -or !$compatFiles.ContainsKey('skse/plugins/diabloloot_affixes.csv')){throw 'Unexpected optional loot files.'}
    foreach($key in $compatFiles.Keys){$expectedFiles['options/compat-diablorim/'+$key]=$true}
    $optionSetsByField=@{}
    for($i=0;$i -lt $pages.Count;$i++) {
        $page=$pages[$i];$group=$page.group;$material=$page.material;$step=$stepNodes[$i]
        Assert-XmlAttributes $step @{name=$page.name} 'page'
        $sections=@();if($material){$sections+='visible'};$sections+='optionalFileGroups'
        Assert-XmlChildren $step $sections 'page sections'
        if($material) {
            $visible=$step.SelectSingleNode('visible')
            Assert-XmlAttributes $visible @{} 'theme visibility'
            Assert-XmlChildren $visible @('flagDependency') 'theme visibility'
            Assert-XmlAttributes $visible.SelectSingleNode('flagDependency') @{flag=$install.groups[2].flag;value=$material} 'selected material'
        }
        $holder=$step.SelectSingleNode('optionalFileGroups')
        Assert-XmlAttributes $holder @{order='Explicit'} 'group order'
        Assert-XmlChildren $holder @('group') 'page groups'
        $groupNode=$holder.SelectSingleNode('group')
        Assert-XmlAttributes $groupNode @{name=$group.name;type='SelectExactlyOne'} 'exclusive selection'
        Assert-XmlChildren $groupNode @('plugins') 'group sections'
        $plugins=$groupNode.SelectSingleNode('plugins')
        Assert-XmlAttributes $plugins @{order='Explicit'} 'option order'
        $pluginNodes=@($plugins.SelectNodes('plugin'))
        if($pluginNodes.Count -ne @($group.options).Count){throw 'FOMOD option count mismatch.'}
        Assert-XmlChildren $plugins @($group.options | ForEach-Object {'plugin'}) 'options'
        if(@($group.options | Where-Object {$_.id -ceq $group.default}).Count -ne 1){throw 'Each group requires exactly one default.'}
        if($group.priority -le $install.basePriority){throw 'Option priorities must override base defaults.'}
        $set=@()
        $displayChoices=@($group.options)
        if($group.field -ceq 'material'){$displayChoices=@($group.options | Where-Object {$_.id -ceq $group.default})+@($group.options | Where-Object {$_.id -cne $group.default})}
        for($j=0;$j -lt $pluginNodes.Count;$j++) {
            $choice=$displayChoices[$j];$plugin=$pluginNodes[$j]
            Assert-XmlAttributes $plugin @{name=$choice.name} 'option'
            $tags=@('description','image','files','conditionFlags','typeDescriptor')
            Assert-XmlChildren $plugin $tags 'option sections'
            $description=$choice.description
            if($material -and $choice.PSObject.Properties['descriptions']) {
                $customDescription=$choice.descriptions.PSObject.Properties[$material]
                if($customDescription){$description=$customDescription.Value}
            }
            if($plugin.SelectSingleNode('description').InnerText -cne $description){throw 'FOMOD option description mismatch.'}
            $preview=Assert-InstallerPath $plugin.SelectSingleNode('image').GetAttribute('path')
            $expectedPreview=if($material){$choice.images.PSObject.Properties[$material].Value}else{$choice.image}
            $previewTheme=if($material){$material}else{$choice.id}
            $previewPrefix=if($group.field -ceq 'bookcover'){'fomod/images/book-covers/'}else{'fomod/images/fix62/'+$previewTheme+'/'}
            if($preview -cne $expectedPreview -or !$preview.StartsWith($previewPrefix)){throw 'FOMOD artwork preview path/theme mismatch.'}
            if(!(Test-Path -LiteralPath (Join-Path $source $preview) -PathType Leaf)){throw "Missing artwork preview: $preview"}
            $expectedFiles[$preview.ToLowerInvariant()]=$true
            $files=$plugin.SelectSingleNode('files');Assert-XmlChildren $files @('folder') 'option files'
            $folder=$files.SelectSingleNode('folder')
            $optionSource=Assert-InstallerPath $folder.GetAttribute('source')
            Assert-XmlAttributes $folder @{source=$choice.source.Replace('/','\');destination='';priority=[string]$group.priority} 'option mapping'
            $flags=$plugin.SelectSingleNode('conditionFlags');Assert-XmlChildren $flags @('flag') 'option flags'
            $flag=$flags.SelectSingleNode('flag');Assert-XmlAttributes $flag @{name=$group.flag} 'option flag'
            if($flag.InnerText -cne $choice.id){throw 'FOMOD option flag mismatch.'}
            $descriptor=$plugin.SelectSingleNode('typeDescriptor');Assert-XmlChildren $descriptor @('type') 'option type'
            $type=if($choice.id -ceq $group.default){'Recommended'}else{'Optional'}
            Assert-XmlAttributes $descriptor.SelectSingleNode('type') @{name=$type} 'option default'
            $payload=Get-InstallerFileMap (Join-Path $source $optionSource)
            $settings=Get-InstallerExpectedSettings $group $choice.id
            $allowed=@{}
            foreach($key in $settings.Keys){$allowed[$key]=$true}
            if($group.field -ceq 'material') {
                $assets=@($choice.assetFiles)
                if($assets.Count -eq 0){throw 'Each material must declare its authored artwork.'}
                foreach($asset in $assets) {
                    $key=Assert-MaterialAssetPath $asset
                    if($allowed.ContainsKey($key)){throw "Duplicate material asset/setting path: $asset"}
                    $allowed[$key]=$true
                    if($PackageRoot -and !(Test-Path -LiteralPath (Join-Path (Join-Path $PackageRoot $baseName) $asset) -PathType Leaf)){throw "Material overlay requires matching base artwork: $asset"}
                }
            }
            if($payload.Count -ne $allowed.Count){throw "Option contains unexpected or missing setting/artwork files: $optionSource"}
            foreach($key in $payload.Keys) {
                if(!$allowed.ContainsKey($key)){throw "Option contains an undeclared file: $optionSource/$key"}
                $expectedFiles[$optionSource.ToLowerInvariant()+'/'+$key]=$true
            }
            foreach($key in $settings.Keys) {
                $actual=Read-InstallerSetting $payload[$key] $key
                if($actual -cne $settings[$key]){throw "Option changes more than its own field: $optionSource/$key"}
            }
            $set+=@{id=$choice.id;priority=$group.priority;payload=$payload;settings=$settings}
        }
        $optionSetsByField[$group.field]=$set
    }
    $optionSets=@();foreach($group in $install.groups){$optionSets+=,@($optionSetsByField[$group.field])}
    [xml]$info=Get-Content -LiteralPath (Join-Path $source 'fomod\info.xml') -Raw -Encoding UTF8
    if($info.DocumentElement.LocalName -cne 'fomod' -or $info.DocumentElement.SelectSingleNode('Version').InnerText -cne $Spec.packageVersion){throw 'FOMOD metadata version mismatch.'}
    # A source update is merged over older checkouts. Historical art can stay in the
    # checkout. Only declared editions are copied, and the finished archive is checked strictly.
    $ignored=@()
    if(!$PackageRoot){$ignored=@('options/material-crimson-silver/','fomod/images/fix62/crimson-silver/')}
    $actualFiles=Get-InstallerFileMap $source $ignored
    $templateFiles=@($actualFiles.Keys | Where-Object {!$PackageRoot -or !$_.StartsWith($baseName.ToLowerInvariant()+'/')})
    if($templateFiles.Count -ne $expectedFiles.Count){throw 'Unexpected or missing installer payload files.'}
    foreach($key in $templateFiles){if(!$expectedFiles.ContainsKey($key)){throw "Unexpected installer payload: $key"}}
    if($PackageRoot) {
        $baseFiles=Get-InstallerFileMap (Join-Path $PackageRoot $baseName)
        $index=Get-Content -LiteralPath $baseFiles['prismaui/views/ouroboroshud/index.html'] -Raw -Encoding UTF8
        $names=@([regex]::Matches($index,'<script\b[^>]*\bsrc=["'']([^"'']+)') | ForEach-Object {$_.Groups[1].Value.Split('?')[0].Split('/')[-1]})
        $previous=-1
        foreach($name in @('hud-options.js','hud-layout-option.js','hud-artwork-option.js','material-option.js','hud.js')) {
            $at=[Array]::IndexOf($names,$name)
            if(@($names | Where-Object {$_ -ceq $name}).Count -ne 1 -or $at -le $previous){throw 'HUD options must load exactly once before hud.js, in defaults/layout/artwork/material order.'}
            $previous=$at
        }
        $dialogue=Get-Content -LiteralPath $baseFiles['prismaui/views/ouroborosdialogue/index.html'] -Raw -Encoding UTF8
        $dialogueNames=@([regex]::Matches($dialogue,'<script\b[^>]*\bsrc=["'']([^"'']+)') | ForEach-Object {$_.Groups[1].Value.Split('?')[0].Split('/')[-1]})
        if(@($dialogueNames | Where-Object {$_ -ceq 'material-option.js'}).Count -ne 1 -or
           @($dialogueNames | Where-Object {$_ -ceq 'dialogue.js'}).Count -ne 1 -or
           [Array]::IndexOf($dialogueNames,'material-option.js') -ge [Array]::IndexOf($dialogueNames,'dialogue.js')){throw 'Dialogue material setting must load exactly once before dialogue.js.'}
        $count=0
        foreach($layout in $optionSets[0]) {foreach($artwork in $optionSets[1]) {foreach($material in $optionSets[2]) {foreach($camera in $optionSets[3]) {foreach($time in $optionSets[4]) {foreach($pose in $optionSets[5]) {foreach($maintext in $optionSets[6]) {
            $installed=$baseFiles.Clone()
            $overrides=@{}
            foreach($option in @($layout,$artwork,$material,$camera,$time,$pose,$maintext) | Sort-Object priority) {
                foreach($key in $option.payload.Keys) {
                    if(!$baseFiles.ContainsKey($key)){throw "Missing corresponding required-base setting/artwork file: $key"}
                    if($overrides.ContainsKey($key)){throw "Independent options attempted to override the same file: $key"}
                    $installed[$key]=$option.payload[$key]
                    $overrides[$key]=$true
                }
            }
            foreach($option in @($layout,$artwork,$material,$camera,$time,$pose,$maintext)) {
                foreach($key in $option.payload.Keys) {
                    if($installed[$key] -cne $option.payload[$key]){throw 'Independent selection lost file precedence.'}
                }
                foreach($key in $option.settings.Keys) {
                    if((Read-InstallerSetting $installed[$key] $key) -cne $option.settings[$key]){throw 'Selected setting does not match its option.'}
                }
            }
            foreach($key in $baseFiles.Keys) {
                if(!$overrides.ContainsKey($key) -and $installed[$key] -cne $baseFiles[$key]){throw "Selection modified an undeclared base file: $key"}
            }
            $count++
        }}}}}}}
        $expectedCount=1;foreach($group in $install.groups){$expectedCount*=@($group.options).Count}
        if($count -ne $expectedCount){throw "All $expectedCount installations must validate."}
        Write-Host "FOMOD validated: all $count choices preserve independent settings and undeclared base files."
    }
}
function Stage-FixedPackage([string]$ProjectRoot,[string]$Stage) {
    . (Join-Path $ProjectRoot 'build-tools/Assert-R81Assets.ps1')
    Assert-R81Assets $ProjectRoot
    $spec=Get-Content -LiteralPath (Join-Path $ProjectRoot 'build-tools\FixedPackage.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    Assert-FomodTemplate $ProjectRoot $spec
    if(@(Get-ChildItem -LiteralPath $Stage -Force).Count -ne 0){throw 'Package staging folder must be empty.'}
    $base=Join-Path $Stage $spec.installer.baseFolder
    New-Item -ItemType Directory -Path $base -Force | Out-Null
    # Component order intentionally gives the freshly built inventory DLL priority.
    foreach($component in $spec.components) {
        $source=Join-Path $ProjectRoot ('runtime\'+$component)
        if(!(Test-Path -LiteralPath $source -PathType Container)){throw "Missing component: $component"}
        Get-ChildItem -LiteralPath $source -Force | Copy-Item -Destination $base -Recurse -Force
    }
    foreach($relative in $spec.required) {
        if(!(Test-Path -LiteralPath (Join-Path $base $relative) -PathType Leaf)){throw "Missing packaged file: $relative"}
    }
    foreach($forbidden in @('fomod','PrismaUI\views\TrueFlasksNG','SKSE\Plugins\TrueFlasksNG.dll')) {
        if(Test-Path -LiteralPath (Join-Path $base $forbidden)){throw "Unexpected conflicting component: $forbidden"}
    }
    # Only our three freshly built plugins belong in this package. Do not
    # blacklist a current DLL while also requiring it (the SC1 rename bug).
    $nativeNames=@('GridInventory.dll','OuroborosHUD.dll','OuroborosDialogue.dll')
    foreach($plugin in Get-ChildItem -LiteralPath (Join-Path $base 'SKSE/Plugins') -Filter '*.dll' -File -Recurse) {
        if($plugin.Name -cnotin $nativeNames -or $plugin.Directory.FullName -ne (Get-Item (Join-Path $base 'SKSE/Plugins')).FullName) {
            throw "Unexpected native plugin in package: $($plugin.Name)"
        }
    }
    $hud=Get-Content -LiteralPath (Join-Path $base 'SKSE\Plugins\OuroborosHUD.ini') -Raw
    if($hud -notmatch '(?m)^SuppressOriginalFlasks=0\s*$' -or $hud -notmatch '(?m)^WheelKeys=0\s*$') {
        throw 'True Flasks NG must retain its own widget and hotkeys.'
    }
    $expected=Join-Path $ProjectRoot 'runtime\11-Crimson-Inventory\SKSE\Plugins\GridInventory.dll'
    $actual=Join-Path $base 'SKSE\Plugins\GridInventory.dll'
    if((Get-FileHash -LiteralPath $expected).Hash -ne (Get-FileHash -LiteralPath $actual).Hash){throw 'Inventory DLL staging mismatch.'}
    $installer=Join-Path $ProjectRoot $spec.installer.source
    $fomod=New-Item -ItemType Directory -Path (Join-Path $Stage 'fomod')
    foreach($file in @('ModuleConfig.xml','info.xml')){Copy-Item -LiteralPath (Join-Path (Join-Path $installer 'fomod') $file) -Destination $fomod.FullName}
    $images=New-Item -ItemType Directory -Path (Join-Path $fomod.FullName 'images/fix62') -Force
    foreach($material in $spec.installer.groups[2].options) {
        Copy-Item -LiteralPath (Join-Path $installer ('fomod/images/fix62/'+$material.id)) -Destination $images.FullName -Recurse
    }
    $options=New-Item -ItemType Directory -Path (Join-Path $Stage 'options')
    foreach($group in $spec.installer.groups){foreach($choice in $group.options){
        Copy-Item -LiteralPath (Join-Path $installer (Assert-InstallerPath $choice.source)) -Destination $options.FullName -Recurse
    }}
    Copy-Item -LiteralPath (Join-Path $installer 'options/compat-diablorim') -Destination $options.FullName -Recurse
    Assert-FomodTemplate $ProjectRoot $spec $Stage
    return $spec
}
