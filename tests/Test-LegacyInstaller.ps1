param([string]$ProjectRoot='')
if([string]::IsNullOrWhiteSpace($ProjectRoot)) {
    $validationScriptPath=$PSCommandPath
    if([string]::IsNullOrWhiteSpace($validationScriptPath)){$validationScriptPath=$MyInvocation.MyCommand.Path}
    if([string]::IsNullOrWhiteSpace($validationScriptPath)){throw 'Run this validation script from its extracted file, or supply -ProjectRoot.'}
    $ProjectRoot=[IO.Path]::GetDirectoryName([IO.Path]::GetDirectoryName($validationScriptPath))
}
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
. (Join-Path $ProjectRoot 'build-tools/Stage-FixedPackage.ps1')
. (Join-Path $ProjectRoot 'build-tools/Repair-LegacyInstaller.ps1')
$temp=Join-Path ([IO.Path]::GetTempPath()) ('ouroboros-upgrade-tests-'+[guid]::NewGuid().ToString('N'))
$null=New-Item -ItemType Directory -Path $temp
$script:passes=0
function Check([bool]$Result,[string]$Message) {if(!$Result){throw $Message}}
function Put([string]$Path,[string]$Text) {
    $null=New-Item -ItemType Directory -Path (Split-Path -Parent $Path) -Force
    [IO.File]::WriteAllText($Path,$Text,(New-Object Text.UTF8Encoding $false))
}
function Fixture {
    $root=Join-Path $temp ([guid]::NewGuid().ToString('N'))
    $spec=Get-Content -LiteralPath (Join-Path $ProjectRoot 'build-tools/FixedPackage.json') -Raw | ConvertFrom-Json
    $asset='PrismaUI/views/OuroborosHUD/assets/upgrade-fixture.png'
    $spec.installer.groups[2].options[1].assetFiles=@($asset)
    $installer=Join-Path $root $spec.installer.source
    $null=New-Item -ItemType Directory -Path (Join-Path $installer 'fomod') -Force
    foreach($name in @('ModuleConfig.xml','info.xml')){Copy-Item -LiteralPath (Join-Path $ProjectRoot ('installer/fomod/'+$name)) -Destination (Join-Path $installer ('fomod/'+$name))}
    foreach($group in $spec.installer.groups) {
        foreach($choice in $group.options) {
            foreach($entry in (Get-InstallerExpectedSettings $group $choice.id).GetEnumerator()) {
                $setting=Join-Path (Join-Path $installer $choice.source) $entry.Key
                if($entry.Key.EndsWith('.swf')) {
                    $null=New-Item -ItemType Directory -Path (Split-Path -Parent $setting) -Force
                    [IO.File]::WriteAllBytes($setting,[Convert]::FromBase64String($entry.Value))
                } else {Put $setting $entry.Value}
            }
            foreach($image in $choice.images.PSObject.Properties){Put (Join-Path $installer $image.Value) 'preview-path fixture, not shipped artwork'}
        }
    }
    $assetPath=Join-Path $installer ('options/material-crimson-silver/'+$asset.ToLowerInvariant())
    Put $assetPath 'fixture artwork bytes, not an image shipped to the user'
    @{files=@(@{path=$assetPath.Substring($root.Length+1).Replace('\','/');sha256=(Get-FileHash -LiteralPath $assetPath).Hash})} | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $root 'SOURCE-MANIFEST.json') -Encoding UTF8
    Assert-FomodTemplate $root $spec
    return @{root=$root;spec=$spec;installer=$installer;asset=$assetPath}
}
function Legacy([string]$Path,[string]$Alias='sarahsacred',[switch]$KeepCurrent) {
    $old=[regex]::Replace($Path.Substring($f.root.Length+1),'(?i)ouroboros',$Alias)
    $old=Join-Path $f.root $old
    $null=New-Item -ItemType Directory -Path (Split-Path -Parent $old) -Force
    Copy-Item -LiteralPath $Path -Destination $old
    if(!$KeepCurrent){Remove-Item -LiteralPath $Path}
    return $old
}
function Rejection([scriptblock]$Action,[string]$Message) {
    $rejected=$false
    try {& $Action} catch {if($_.Exception.Message -notlike $Message){throw};$rejected=$true}
    Check $rejected ('Expected rejection: '+$Message)
}
function Pass([string]$Name){$script:passes++;Write-Host ('PASS: '+$Name)}
try {
    $f=Fixture
    $result=Repair-LegacyInstaller $f.root $f.spec
    Check ($result.moved -eq 0 -and !(Test-Path (Join-Path $f.root 'build-recovery'))) 'Clean sources must not change.'
    Pass 'clean source is a no-op'

    $f=Fixture
    $path=Join-Path $f.installer 'options/layout-bars/prismaui/views/ouroboroshud/hud-layout-option.js'
    $old=Legacy $path
    Put $old "window.SarahSacredHUDOptions = window.SarahSacredHUDOptions || {};`nwindow.SarahSacredHUDOptions.layout = 'bars';`n"
    $originalHash=(Get-FileHash $old).Hash
    Rejection {Assert-FomodTemplate $f.root $f.spec} '*Option contains an undeclared file*options/layout-bars/prismaui/views/sarahsacredhud/hud-layout-option.js*'
    $result=Repair-LegacyInstaller $f.root $f.spec
    Assert-FomodTemplate $f.root $f.spec
    Check ($result.moved -eq 1 -and $result.restored -eq 1) 'Reported failure must restore one option.'
    $saved=Join-Path $result.backup $old.Substring($f.root.Length+1)
    Check ((Get-FileHash $saved).Hash -eq $originalHash) 'Backup changed original bytes.'
    Check (!(Test-Path $old)) 'Old active option still exists.'
    $again=Repair-LegacyInstaller $f.root $f.spec
    Check ($again.moved -eq 0) 'Repeated repair must be a no-op.'
    Pass 'exact reported error, canonical global names, verified backup, repeat run'

    $f=Fixture
    $paths=@(Get-ChildItem (Join-Path $f.installer 'options') -File -Recurse | Where-Object {$_.Extension -cin @('.js','.ini')})
    foreach($file in $paths){$null=Legacy $file.FullName 'SaRaHsAcReD'}
    $result=Repair-LegacyInstaller $f.root $f.spec
    Assert-FomodTemplate $f.root $f.spec
    Check ($result.moved -eq $paths.Count -and $result.restored -eq $paths.Count) 'Every renamed setting must be restored.'
    Pass 'all current text settings, including background INI and mixed-case aliases'

    $f=Fixture
    $path=Join-Path $f.installer 'options/maintext-journey/interface/ouroboros/main_menu_text.swf'
    $originalHash=(Get-FileHash $path).Hash
    $old=Legacy $path
    $result=Repair-LegacyInstaller $f.root $f.spec
    Assert-FomodTemplate $f.root $f.spec
    Check ($result.restored -eq 1 -and (Get-FileHash $path).Hash -eq $originalHash) 'Companion-text SWF must be restored as identical binary bytes.'
    Pass 'main-menu poetry choice restores binary SWF, not Base64 text'

    $f=Fixture
    $path=Join-Path $f.installer 'options/layout-orb/prismaui/views/ouroboroshud/hud-layout-option.js'
    $currentHash=(Get-FileHash $path).Hash
    $old=Legacy $path -KeepCurrent
    Put $old 'obsolete contents that must never replace the current choice'
    $null=Legacy $path 'sacred' -KeepCurrent
    $result=Repair-LegacyInstaller $f.root $f.spec
    Assert-FomodTemplate $f.root $f.spec
    Check ($result.moved -eq 2 -and $result.restored -eq 0 -and (Get-FileHash $path).Hash -eq $currentHash) 'Current settings must win over both aliases.'
    Pass 'duplicate aliases preserve the canonical option'

    $f=Fixture
    $old=Legacy $f.asset
    $result=Repair-LegacyInstaller $f.root $f.spec
    Assert-FomodTemplate $f.root $f.spec
    Check ($result.restored -eq 1) 'Verified renamed artwork was not restored.'
    Pass 'missing material artwork restored only with an exact source hash'

    $f=Fixture
    $old=Legacy $f.asset
    Put $old 'stale artwork'
    $oldSetting=Legacy (Join-Path $f.installer 'options/layout-bars/prismaui/views/ouroboroshud/hud-layout-option.js')
    Rejection {Repair-LegacyInstaller $f.root $f.spec} '*Cannot safely restore renamed artwork*'
    Check ((Test-Path $old) -and (Test-Path $oldSetting) -and !(Test-Path (Join-Path $f.root 'build-recovery'))) 'Failed preflight moved original files.'
    Pass 'stale missing artwork fails before any mutation'

    $f=Fixture
    $currentHash=(Get-FileHash $f.asset).Hash
    $old=Legacy $f.asset -KeepCurrent
    Put $old 'stale artwork'
    $result=Repair-LegacyInstaller $f.root $f.spec
    Assert-FomodTemplate $f.root $f.spec
    Check ($result.restored -eq 0 -and (Get-FileHash $f.asset).Hash -eq $currentHash) 'Current artwork was replaced.'
    Pass 'current material artwork wins over obsolete copies'

    $f=Fixture
    $unknown=Join-Path $f.installer 'options/layout-bars/prismaui/views/sarahsacredhud/custom-extra.js'
    Put $unknown 'unknown extra file'
    $result=Repair-LegacyInstaller $f.root $f.spec
    Check ($result.moved -eq 0 -and (Test-Path $unknown)) 'Unknown files must remain for strict validation.'
    Rejection {Assert-FomodTemplate $f.root $f.spec} '*Option contains unexpected or missing*'
    Pass 'unknown legacy files are not silently accepted or removed'

    $f=Fixture
    $path=Join-Path $f.installer 'options/layout-bars/prismaui/views/ouroboroshud/hud-layout-option.js'
    $old=Legacy $path -KeepCurrent
    Put $path 'unexpected canonical edit'
    $null=Repair-LegacyInstaller $f.root $f.spec
    Rejection {Assert-FomodTemplate $f.root $f.spec} '*Option changes more than its own field*'
    Pass 'canonical content validation remains strict'

    $f=Fixture
    $path=Join-Path $f.installer 'options/layout-bars/prismaui/views/ouroboroshud/hud-layout-option.js'
    $old=Legacy $path
    $cache=Join-Path $f.root '.build/binary-cache/preserve.bin'
    $runtime=Join-Path $f.root 'runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/hud.js'
    Put $cache 'cached dependency'
    Put $runtime 'current HUD'
    $null=Repair-LegacyInstaller $f.root $f.spec
    Check (([IO.File]::ReadAllText($cache) -ceq 'cached dependency') -and ([IO.File]::ReadAllText($runtime) -ceq 'current HUD')) 'Repair changed caches or runtime.'
    Pass 'build caches and runtime files remain untouched'

    $builder=Get-Content -LiteralPath (Join-Path $ProjectRoot 'Build-AIO.ps1') -Raw
    Check ($builder.IndexOf('Repair-LegacyInstaller $projectRoot $packageManifest') -ge 0 -and
           $builder.IndexOf('Repair-LegacyInstaller $projectRoot $packageManifest') -lt $builder.IndexOf('Assert-FomodTemplate $projectRoot $packageManifest')) 'Builder must repair before validation.'
    Pass 'build entry point repairs before its first installer validation'
    Write-Host ("PASS: {0} legacy installer upgrade scenarios." -f $script:passes)
} finally {
    Remove-Item -LiteralPath $temp -Recurse -Force
}
