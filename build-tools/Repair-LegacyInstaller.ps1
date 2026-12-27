# Fix62 preflight repair R2. Ship together with Stage-FixedPackage.ps1.
# Overlaying a renamed source kit does not remove the previous option paths.
# Move only aliases of declared payload files out of the installer. Unknown
# files still fail Assert-FomodTemplate; current files always take precedence.
# Requires Stage-FixedPackage.ps1. Compatible with Windows PowerShell 5.1.
function Repair-LegacyInstaller([string]$ProjectRoot,$Spec) {
    $root=(Get-Item -LiteralPath $ProjectRoot).FullName.TrimEnd('\','/')
    $installer=Join-Path $root (Assert-InstallerPath $Spec.installer.source)
    $plan=New-Object 'System.Collections.Generic.List[object]'
    $claims=@{}
    $sourceHashes=$null
    foreach($group in $Spec.installer.groups) {
        foreach($choice in $group.options) {
            $option=Assert-InstallerPath $choice.source
            $folder=Join-Path $installer $option
            $payload=Get-InstallerFileMap $folder
            $settings=Get-InstallerExpectedSettings $group $choice.id
            $allowed=@{}
            # Use the current setting contract: background has both INI and JS,
            # while companion text is a binary SWF and has no script property.
            $paths=@($settings.Keys)
            if($group.field -ceq 'material'){$paths+=@($choice.assetFiles)}
            foreach($path in $paths) {
                $safe=Assert-InstallerPath $path
                $allowed[$safe.ToLowerInvariant()]=$safe
            }
            foreach($oldKey in @($payload.Keys | Sort-Object)) {
                # These names occur only in the source-upgrade compatibility
                # reader. No legacy global names enter the generated settings.
                $newKey=[regex]::Replace($oldKey,'(?i)sarahsacred|sacred','ouroboros')
                if($newKey -ceq $oldKey -or !$allowed.ContainsKey($newKey)){continue}
                $source=$payload[$oldKey]
                $target=Join-Path $folder $allowed[$newKey]
                if($payload.ContainsKey($newKey)){$target=$payload[$newKey]}
                $relative=$source.Substring($root.Length+1).Replace('\','/')
                $canonical=$target.Substring($root.Length+1).Replace('\','/')
                $hash=(Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant()
                $action='archive-duplicate'
                if(!$payload.ContainsKey($newKey)) {
                    if($settings.ContainsKey($newKey)) {
                        $action='restore-setting'
                    } else {
                        # A renamed image can be reused only if it is exactly
                        # the current authored input, never a stale lookalike.
                        if($null -eq $sourceHashes) {
                            $sourceHashes=@{}
                            $manifest=Get-Content -LiteralPath (Join-Path $root 'SOURCE-MANIFEST.json') -Raw -Encoding UTF8 | ConvertFrom-Json
                            foreach($entry in $manifest.files){$sourceHashes[$entry.path.Replace('\','/').ToLowerInvariant()]=$entry.sha256}
                        }
                        if(!$sourceHashes.ContainsKey($canonical.ToLowerInvariant()) -or
                           $hash -ine $sourceHashes[$canonical.ToLowerInvariant()]) {
                            throw "Cannot safely restore renamed artwork: $canonical. Its old copy is not the current artwork. Extract the matching complete Ouroboros source/update; no legacy files have been moved."
                        }
                        $action='restore-artwork'
                    }
                }
                # Reject junctions/symlinks before moving anything. This routine
                # must stay inside this source kit, including its recovery copy.
                foreach($checkPath in @($source,$target)) {
                    while(!(Test-Path -LiteralPath $checkPath)){$checkPath=Split-Path -Parent $checkPath}
                    $parent=Get-Item -LiteralPath $checkPath -Force
                    while($parent.FullName.TrimEnd('\','/') -ine $root) {
                        if(($parent.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw "Linked legacy installer path cannot be migrated: $relative"}
                        if($parent -is [IO.FileInfo]){$parent=$parent.Directory}else{$parent=$parent.Parent}
                        if($null -eq $parent){throw "Legacy installer path left the source root: $relative"}
                    }
                }
                $claim=$canonical.ToLowerInvariant()
                if($claims.ContainsKey($claim) -and $action -eq 'restore-artwork' -and $claims[$claim] -ne $hash) {
                    throw "Conflicting legacy artwork copies for $canonical; no legacy files have been moved."
                }
                $claims[$claim]=$hash
                $plan.Add([pscustomobject]@{source=$source;target=$target;original=$relative;canonical=$canonical;action=$action;sha256=$hash;setting=if($settings.ContainsKey($newKey)){$settings[$newKey]}else{$null}})
            }
        }
    }
    # Preserve retired fog files in the same recovery archive as renamed files.
    foreach($retired in @('options/fog-white/SKSE/Plugins/OuroborosFog.ini',
        'fomod/images/fix62/crimson/fog-white.png','fomod/images/fix62/ultra-silver/fog-white.png',
        'fomod/images/fix62/crimson-silver/fog-white.png')) {
        $old=Join-Path $installer $retired
        if(!(Test-Path -LiteralPath $old -PathType Leaf)){continue}
        $entry=Get-Item -LiteralPath $old -Force
        for($parent=$entry;$parent.FullName -ine $root;) {
            if(($parent.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw "Linked obsolete installer path: $retired"}
            if($parent -is [IO.FileInfo]){$parent=$parent.Directory}else{$parent=$parent.Parent}
            if($null -eq $parent){throw "Obsolete installer path left the source root: $retired"}
        }
        $rel=$entry.FullName.Substring($root.Length+1).Replace('\','/')
        $plan.Add([pscustomobject]@{source=$old;target=$old;original=$rel;canonical=$rel;action='archive-retired';sha256=(Get-FileHash -LiteralPath $old -Algorithm SHA256).Hash.ToLowerInvariant();setting=$null})
    }
    if($plan.Count -eq 0){return [pscustomobject]@{moved=0;restored=0;backup=''}}
    $recovery=Join-Path $root 'build-recovery'
    if(Test-Path -LiteralPath $recovery) {
        if(((Get-Item -LiteralPath $recovery -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw 'The build-recovery folder must not be a link.'}
    }
    $backup=Join-Path $recovery ('legacy-installer-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')+'-'+[guid]::NewGuid().ToString('N').Substring(0,8))
    $null=New-Item -ItemType Directory -Path $backup
    $journal=[ordered]@{version=1;state='planned';utc=[DateTime]::UtcNow.ToString('o');files=@($plan | Select-Object original,canonical,action,sha256)}
    $journalPath=Join-Path $backup 'RECOVERY.json'
    $journal | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $journalPath -Encoding UTF8
    $restored=0
    foreach($item in $plan) {
        # Make the verified recovery copy before changing either active path.
        $saved=Join-Path $backup $item.original
        $null=New-Item -ItemType Directory -Path (Split-Path -Parent $saved) -Force
        Copy-Item -LiteralPath $item.source -Destination $saved -ErrorAction Stop
        if((Get-FileHash -LiteralPath $saved -Algorithm SHA256).Hash -ine $item.sha256){throw "Recovery copy verification failed: $($item.original)"}
        if(!(Test-Path -LiteralPath $item.target -PathType Leaf)) {
            $null=New-Item -ItemType Directory -Path (Split-Path -Parent $item.target) -Force
            if($item.action -eq 'restore-setting') {
                if($item.canonical.Replace('\','/') -imatch '/interface/ouroboros/(hud_layout|main_menu_text)\.swf$') {
                    [IO.File]::WriteAllBytes($item.target,[Convert]::FromBase64String($item.setting))
                } else {
                    [IO.File]::WriteAllText($item.target,$item.setting,(New-Object Text.UTF8Encoding $false))
                }
            } else {
                Copy-Item -LiteralPath $saved -Destination $item.target -ErrorAction Stop
                if((Get-FileHash -LiteralPath $item.target -Algorithm SHA256).Hash -ine $item.sha256){throw "Restored artwork verification failed: $($item.canonical)"}
            }
            $restored++
        }
        Remove-Item -LiteralPath $item.source -ErrorAction Stop
        # Prune only empty parents of a moved file, stopping at the installer.
        $parent=Split-Path -Parent $item.source
        while($parent.Length -gt $installer.Length -and @(Get-ChildItem -LiteralPath $parent -Force).Count -eq 0) {
            Remove-Item -LiteralPath $parent -ErrorAction Stop
            $parent=Split-Path -Parent $parent
        }
    }
    $journal.state='complete'
    $journal | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $journalPath -Encoding UTF8
    Write-Host ("Repaired {0} legacy installer files; restored {1} current paths." -f $plan.Count,$restored)
    Write-Host ('Original files preserved in: '+$backup)
    return [pscustomobject]@{moved=$plan.Count;restored=$restored;backup=$backup}
}
