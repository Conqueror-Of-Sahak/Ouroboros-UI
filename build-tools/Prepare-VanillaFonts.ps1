# Extract the real game fonts for ImGui/PrismaUI, which cannot read Scaleform
# font libraries directly. Nothing is installed globally or written to C:.
function Export-VanillaDragonScript([string]$Source,[string]$Destination) {
    # Preserve the original DefineFont2/3 tag byte for byte, isolated from loose
    # font replacements. Only the surrounding SWF container is rebuilt.
    [byte[]]$bytes=[IO.File]::ReadAllBytes($Source)
    if($bytes.Length -lt 12){throw 'Truncated vanilla font library.'}
    $expected=[BitConverter]::ToUInt32($bytes,4)
    if($expected -lt 12 -or $expected -gt 32MB){throw 'Invalid vanilla font library size.'}
    $signature=[Text.Encoding]::ASCII.GetString($bytes,0,3)
    if($signature -eq 'CWS' -or $signature -eq 'CFX') {
        if($bytes.Length -lt 14){throw 'Truncated compressed font library.'}
        $inputStream=[IO.MemoryStream]::new($bytes,$false)
        $inputStream.Position=10 # SWF header and the two-byte zlib header
        $inflate=[IO.Compression.DeflateStream]::new($inputStream,[IO.Compression.CompressionMode]::Decompress)
        try {
            $expanded=New-Object byte[] $expected
            [Array]::Copy($bytes,0,$expanded,0,8)
            $used=8
            while($used -lt $expected) {
                $read=$inflate.Read($expanded,$used,$expected-$used)
                if($read -eq 0){break};$used+=$read
            }
            if($used -ne $expected -or $inflate.ReadByte() -ne -1){throw 'Expanded font size mismatch.'}
            $bytes=$expanded
        } finally {$inflate.Dispose();$inputStream.Dispose()}
    } elseif($signature -ne 'FWS' -and $signature -ne 'GFX') {throw 'Unsupported vanilla font library.'}
    if($bytes.Length -ne $expected){throw 'Vanilla font size mismatch.'}
    $rectBytes=[int][Math]::Ceiling((5+4*($bytes[8] -shr 3))/8.0)
    $headerEnd=8+$rectBytes+4
    if($headerEnd -gt $bytes.Length){throw 'Truncated font movie header.'}
    $at=$headerEnd;$found=$false
    while($at+2 -le $bytes.Length) {
        $start=$at;$tag=[BitConverter]::ToUInt16($bytes,$at);$at+=2
        $type=$tag -shr 6;$length=[int64]($tag -band 63)
        if($length -eq 63) {
            if($at+4 -gt $bytes.Length){throw 'Truncated font tag length.'}
            $length=[BitConverter]::ToUInt32($bytes,$at);$at+=4
        }
        if($length -gt $bytes.Length-$at){throw 'Invalid font tag bounds.'}
        if(($type -eq 48 -or $type -eq 75) -and $length -ge 5) {
            $nameLength=$bytes[$at+4]
            if(5+$nameLength -gt $length){throw 'Invalid original font name.'}
            $name=[Text.Encoding]::ASCII.GetString($bytes,$at+5,$nameLength).TrimEnd([char]0)
            if($name -ceq 'Dragon_script') {
                $total=$headerEnd+($at+$length-$start)+4
                $result=New-Object byte[] $total
                [Array]::Copy($bytes,0,$result,0,$headerEnd)
                $result[0]=70;$result[1]=87;$result[2]=83
                [Array]::Copy([BitConverter]::GetBytes([uint32]$total),0,$result,4,4)
                $result[$headerEnd-2]=1;$result[$headerEnd-1]=0
                [Array]::Copy($bytes,$start,$result,$headerEnd,$at+$length-$start)
                $result[$total-4]=64 # ShowFrame, then End
                [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($Destination)) | Out-Null
                [IO.File]::WriteAllBytes($Destination,$result)
                $found=$true;break
            }
        }
        if($type -eq 0){break};$at+=$length
    }
    if(!$found){throw 'Original Dragon_script was not found in the base-game font archive.'}
}
function Prepare-VanillaFonts([string]$ProjectRoot) {
    $cache=Assert-NonSystemPath (Join-Path $ProjectRoot '.build\vanilla-fonts')
    $fontDir=Join-Path $ProjectRoot 'runtime\10-Ouroboros-Inventory\SKSE\Plugins\GridInventory_fonts'
    $hudDir=Join-Path $ProjectRoot 'runtime\41-Ouroboros-HUD\PrismaUI\views\OuroborosHUD\assets'
    $dragon=Join-Path $ProjectRoot 'runtime\15-Ouroboros-Menu-Theme\Interface\Ouroboros\dragon_script.swf'
    $names=@('SKYRIM_UI.TTF','SKYRIM_UI_BOLD.TTF')
    $stamp=Join-Path $cache 'fonts-verified.json'
    $ready=$false
    if(Test-Path -LiteralPath $stamp) {
        try {
            $saved=Get-Content -LiteralPath $stamp -Raw | ConvertFrom-Json
            $ready=$saved.schema -eq 2
            foreach($name in $names) {
                $path=Join-Path $fontDir $name
                if(!(Test-Path -LiteralPath $path) -or (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ine $saved.$name) {$ready=$false}
            }
            if(!(Test-Path -LiteralPath $dragon) -or (Get-FileHash -LiteralPath $dragon -Algorithm SHA256).Hash -ine $saved.dragonScript){$ready=$false}
        } catch {$ready=$false}
    }
    if(!$ready) {
        Write-Host 'Preparing vanilla Skyrim fonts for inventory and HUD (once; cached on F:)...'
        New-Item -ItemType Directory -Path $cache -Force | Out-Null
        $archive=$null
        $savedPath=Join-Path $cache 'GAME-ARCHIVE.txt'
        if(Test-Path -LiteralPath $savedPath) {
            $candidate=(Get-Content -LiteralPath $savedPath -Raw).Trim()
            if(Test-Path -LiteralPath $candidate -PathType Leaf){$archive=$candidate}
        }
        $roots=@()
        if($env:SKYRIM_GAME_PATH){$roots+=$env:SKYRIM_GAME_PATH}
        foreach($key in @('HKLM:\SOFTWARE\WOW6432Node\Bethesda Softworks\Skyrim Special Edition','HKLM:\SOFTWARE\Bethesda Softworks\Skyrim Special Edition')) {
            $value=Get-ItemProperty -LiteralPath $key -Name 'Installed Path' -ErrorAction SilentlyContinue
            if($null -ne $value){$roots+=$value.'Installed Path'}
        }
        $steam=Get-ItemProperty -LiteralPath 'HKCU:\SOFTWARE\Valve\Steam' -Name SteamPath -ErrorAction SilentlyContinue
        if($null -ne $steam) {
            $libraries=@($steam.SteamPath)
            $vdf=Join-Path $steam.SteamPath 'steamapps\libraryfolders.vdf'
            if(Test-Path -LiteralPath $vdf) {
                foreach($match in [regex]::Matches((Get-Content -LiteralPath $vdf -Raw),'"path"\s+"([^"]+)"')) {
                    $libraries+=$match.Groups[1].Value.Replace('\\','\')
                }
            }
            foreach($library in $libraries){$roots+=Join-Path $library 'steamapps\common\Skyrim Special Edition'}
        }
        foreach($root in $roots) {
            if(!$root){continue}
            $candidate=Join-Path $root 'Data\Skyrim - Interface.bsa'
            if(!$archive -and (Test-Path -LiteralPath $candidate -PathType Leaf)){$archive=$candidate}
        }
        if(!$archive) {
            Add-Type -AssemblyName System.Windows.Forms
            $pick=New-Object System.Windows.Forms.OpenFileDialog
            try {
                $pick.Title='Select Skyrim Special Edition\Data\Skyrim - Interface.bsa'
                $pick.Filter='Skyrim interface archive (Skyrim - Interface.bsa)|Skyrim - Interface.bsa'
                $pick.CheckFileExists=$true
                if($pick.ShowDialog() -ne [Windows.Forms.DialogResult]::OK){throw 'Select Skyrim - Interface.bsa so the original font can be extracted.'}
                $archive=$pick.FileName
            } finally {$pick.Dispose()}
        }
        [IO.File]::WriteAllText($savedPath,$archive)
        $downloads=Join-Path $cache 'downloads'
        New-Item -ItemType Directory -Path $downloads -Force | Out-Null
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        function Get-FontTool([string]$Url,[string]$Name,[string]$Hash,[string]$Folder) {
            $zip=Join-Path $downloads $Name
            if(!(Test-Path -LiteralPath $zip) -or (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ine $Hash) {
                Write-Host ('Downloading font tool to F: '+$Name)
                $partial=$zip+'.partial'
                $client=New-Object Net.WebClient
                try {
                    [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
                    $client.Headers.Add('User-Agent','Ouroboros-Font-Preparation')
                    $client.DownloadFile($Url,$partial)
                    if((Get-FileHash -LiteralPath $partial -Algorithm SHA256).Hash -ine $Hash){throw ('Font tool checksum mismatch: '+$Name)}
                    Move-Item -LiteralPath $partial -Destination $zip -Force
                } finally {$client.Dispose()}
            }
            $destination=Join-Path $cache $Folder
            $verified=Join-Path $destination '.extracted-sha256'
            if(!(Test-Path -LiteralPath $verified) -or (Get-Content -LiteralPath $verified -Raw).Trim() -ine $Hash) {
                if(Test-Path -LiteralPath $destination){Remove-Item -LiteralPath $destination -Recurse -Force}
                [IO.Compression.ZipFile]::ExtractToDirectory($zip,$destination)
                [IO.File]::WriteAllText($verified,$Hash)
            }
            return $destination
        }
        $javaRoot=Get-FontTool 'https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.15%2B6/OpenJDK17U-jre_x64_windows_hotspot_17.0.15_6.zip' 'OpenJDK17U-jre_x64_windows_hotspot_17.0.15_6.zip' '4380136495b1aebf10593a94c98babd632155e5ace3fa5b1a1a3b79d6fbe2e99' 'java'
        $ffdec=Get-FontTool 'https://github.com/jindrapetrik/jpexs-decompiler/releases/download/version26.3.0/ffdec_26.3.0.zip' 'ffdec_26.3.0.zip' '35f4930eb7c380afe66f2117f90b006deac0631473ad7500bb39c78f68645ecd' 'ffdec'
        $java=Join-Path $javaRoot 'jdk-17.0.15+6-jre\bin\java.exe'
        if(!(Test-Path -LiteralPath $java)){throw 'The portable Java font tool is missing.'}
        $bridge=Join-Path $ProjectRoot 'build-tools\font-bridge\VanillaFontBridge.jar'
        $swf=Join-Path $cache 'fonts_en.swf'
        $export=Join-Path $cache 'export'
        if(Test-Path -LiteralPath $export){Remove-Item -LiteralPath $export -Recurse -Force}
        $profile=Join-Path $cache 'profile'
        New-Item -ItemType Directory -Path $profile -Force | Out-Null
        $savedAppData=$env:APPDATA;$savedLocalAppData=$env:LOCALAPPDATA
        try {
            $env:APPDATA=$profile;$env:LOCALAPPDATA=$profile
            $javaArgs=@('-Djava.awt.headless=true',('-Duser.home='+$profile),('-Djava.io.tmpdir='+$env:TEMP),'-XX:-UsePerfData')
            & $java @javaArgs -jar $bridge extract $archive $swf
            if($LASTEXITCODE -ne 0){throw 'Reading the vanilla Skyrim font archive failed.'}
            Export-VanillaDragonScript $swf $dragon
            & $java @javaArgs -jar (Join-Path $ffdec 'ffdec.jar') -format 'font:ttf' -export font $export $swf
            if($LASTEXITCODE -ne 0){throw 'Exporting the vanilla Skyrim font failed.'}
            & $java @javaArgs -jar $bridge install $export $fontDir
            if($LASTEXITCODE -ne 0){throw 'The exported fonts did not match vanilla Futura.'}
        } finally {$env:APPDATA=$savedAppData;$env:LOCALAPPDATA=$savedLocalAppData}
        $saved=@{schema=2;sourceArchive=$archive;dragonScript=(Get-FileHash -LiteralPath $dragon -Algorithm SHA256).Hash}
        foreach($name in $names){$saved[$name]=(Get-FileHash -LiteralPath (Join-Path $fontDir $name) -Algorithm SHA256).Hash}
        $saved | ConvertTo-Json | Set-Content -LiteralPath $stamp -Encoding UTF8
    }
    New-Item -ItemType Directory -Path $hudDir -Force | Out-Null
    foreach($name in $names){Copy-Item -LiteralPath (Join-Path $fontDir $name) -Destination (Join-Path $hudDir $name) -Force}
    Write-Host 'Vanilla Skyrim fonts ready. Dialogue and main menu keep Ouroboros text.'
}
