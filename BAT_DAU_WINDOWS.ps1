$ErrorActionPreference = 'Stop'
try {
    $appRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
    $liveDir = Join-Path $appRoot 'live'
    Write-Host 'TIEN MON - DANG CHUAN BI KHOI DONG...' -ForegroundColor Cyan
    function Find-NodeExe {
        $cmd = Get-Command node.exe -ErrorAction SilentlyContinue
        if ($cmd) { return $cmd.Source }
        $candidate = Join-Path $env:ProgramFiles 'nodejs\node.exe'
        if (Test-Path $candidate) { return $candidate }
        return $null
    }
    $nodeExe = Find-NodeExe
    $needsNode = -not $nodeExe
    if ($nodeExe) {
        $version = & $nodeExe -p 'parseInt(process.versions.node)'
        $needsNode = ([int]$version -lt 20)
    }
    if ($needsNode) {
        $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
        if (-not $winget) { throw 'May chua co Node.js 20+ va winget. Cai Node.js LTS tai https://nodejs.org/ roi bam lai BAT_DAU_WINDOWS.cmd.' }
        Write-Host 'Dang cai Node.js LTS. Windows co the hoi quyen cai dat...' -ForegroundColor Yellow
        & $winget.Source install --id OpenJS.NodeJS.LTS --exact --accept-package-agreements --accept-source-agreements
        if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne 3010) { throw 'Chua cai duoc Node.js. Cai Node.js LTS tai https://nodejs.org/ roi thu lai.' }
        $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:Path
        $nodeExe = Find-NodeExe
        if (-not $nodeExe) { throw 'Hay khoi dong lai Windows sau khi cai Node.js, sau do bam lai file bat dau.' }
    }
    $version = & $nodeExe -p 'parseInt(process.versions.node)'
    if ([int]$version -lt 20) { throw 'Node.js dang duoc chon qua cu. Cai Node.js LTS 20+ va mo lai file bat dau.' }
    $npmCmd = Join-Path (Split-Path -Parent $nodeExe) 'npm.cmd'
    if (-not (Test-Path $npmCmd)) { throw 'Thieu npm.cmd. Hay cai lai Node.js LTS voi tuy chon npm.' }
    $env:Path = (Split-Path -Parent $nodeExe) + ';' + $env:Path
    $lockFile = Join-Path $liveDir 'package-lock.json'
    $stamp = Join-Path $liveDir 'node_modules\.tienmon-lock'
    $hash = (Get-FileHash $lockFile -Algorithm SHA256).Hash
    $depsReady = (Test-Path $stamp) -and ((Get-Content $stamp -Raw).Trim() -eq $hash)
    if ($depsReady) {
        foreach ($pkg in @('ws','tiktok-live-connector','msedge-tts')) {
            if (-not (Test-Path (Join-Path $liveDir ('node_modules\'+$pkg+'\package.json')))) { $depsReady = $false }
        }
    }
    if (-not $depsReady) {
        Write-Host 'Dang cai thu vien, lan dau can Internet...' -ForegroundColor Yellow
        Push-Location $liveDir
        try {
            & $npmCmd ci --omit=dev --no-audit --no-fund
            if ($LASTEXITCODE -ne 0) { throw 'Tai thu vien that bai. Kiem tra Internet roi bam lai file bat dau.' }
            Set-Content -Path $stamp -Value $hash -Encoding ASCII
        } finally { Pop-Location }
    }

    # If Windows does not have a working default browser association, open a known
    # local browser executable. Failure to open a browser is NOT a server error.
    function Open-TienMonControl {
        param([Parameter(Mandatory=$true)][string]$Url)
        Write-Host ('Bang dieu khien: ' + $Url) -ForegroundColor Cyan
        try {
            Start-Process -FilePath $Url -ErrorAction Stop
            return $true
        } catch {
            Write-Host 'Windows khong mo duoc trinh duyet mac dinh. Dang thu Edge/Chrome/Firefox...' -ForegroundColor Yellow
        }
        $browserCandidates = @()
        foreach ($name in @('msedge.exe', 'chrome.exe', 'firefox.exe')) {
            $found = Get-Command $name -ErrorAction SilentlyContinue
            if ($found -and $found.Source) { $browserCandidates += $found.Source }
        }
        $roots = @(
            [Environment]::GetFolderPath('ProgramFiles'),
            [Environment]::GetFolderPath('ProgramFilesX86'),
            $env:LOCALAPPDATA
        )
        foreach ($root in $roots) {
            if (-not $root) { continue }
            foreach ($relative in @(
                'Microsoft\Edge\Application\msedge.exe',
                'Google\Chrome\Application\chrome.exe',
                'Mozilla Firefox\firefox.exe'
            )) {
                $browserCandidates += (Join-Path $root $relative)
            }
        }
        foreach ($browser in ($browserCandidates | Select-Object -Unique)) {
            if (-not (Test-Path -LiteralPath $browser -PathType Leaf)) { continue }
            try {
                Start-Process -FilePath $browser -ArgumentList @($Url) -ErrorAction Stop
                Write-Host ('Da mo bang dieu khien bang ' + (Split-Path $browser -Leaf)) -ForegroundColor Green
                return $true
            } catch {
                Write-Host ('Khong mo duoc ' + $browser + ': ' + $_.Exception.Message) -ForegroundColor Yellow
            }
        }
        Write-Host 'May chu dang chay. Hay mo Edge/Chrome va dan dia chi bang dieu khien in o tren.' -ForegroundColor Yellow
        Write-Host 'Co the sua ung dung trinh duyet mac dinh tai Windows Settings > Apps > Default apps.' -ForegroundColor Yellow
        return $false
    }

    # Reuse an already-running Tien Mon instance, otherwise select a free port.
    $chosenPort = 0
    foreach ($port in 8000..8020) {
        $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,$port)
        try { $listener.Start(); $listener.Stop(); $chosenPort = $port; break }
        catch {
            $listener.Stop()
            try {
                $existing = Invoke-WebRequest -Uri "http://127.0.0.1:$port/live/control.html" -UseBasicParsing -TimeoutSec 1
                if ($existing.Content -match 'id="bossFloor"' -and $existing.Content -match 'id="giftTuviRate"') {
                    $null = Open-TienMonControl "http://127.0.0.1:$port/live/control.html"
                    Write-Host 'Da mo bang dieu khien Tien Mon dang chay.' -ForegroundColor Green
                    exit 0
                }
            } catch { }
        }
    }
    if (-not $chosenPort) { throw 'Cac cong 8000-8020 deu ban. Dong bot ung dung va thu lai.' }
    $env:PORT = [string]$chosenPort
    $env:HOST = '127.0.0.1'
    Write-Host ('Dang khoi dong server Node.js: ' + $nodeExe) -ForegroundColor Cyan
    $server = Start-Process -FilePath $nodeExe -ArgumentList @('server.mjs') -WorkingDirectory $liveDir -PassThru
    $url = "http://127.0.0.1:$chosenPort/live/control.html"
    $ready = $false
    for ($i = 0; $i -lt 60; $i++) {
        if ($server.HasExited) { throw 'May chu da dung. Xem dong loi trong cua so may chu.' }
        try {
            $reply = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 1
            if ($reply.StatusCode -eq 200) { $ready = $true; break }
        } catch { }
        Start-Sleep -Milliseconds 250
    }
    if (-not $ready) { throw 'May chu chua san sang. Kiem tra cua so may chu roi mo dia chi duoc in o do.' }
    $null = Open-TienMonControl $url
    Write-Host 'DA MO BANG DIEU KHIEN. Giu cua so may chu de su dung.' -ForegroundColor Green
} catch {
    Write-Host ('LOI: ' + $_.Exception.Message) -ForegroundColor Red
    if ($_.InvocationInfo.ScriptLineNumber) { Write-Host ('Dong script: ' + $_.InvocationInfo.ScriptLineNumber) -ForegroundColor Yellow }
    try {
        if ($liveDir -and (Test-Path -LiteralPath $liveDir)) {
            $errorLog = Join-Path $liveDir 'startup-error.log'
            $when = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
            Add-Content -LiteralPath $errorLog -Value ('[' + $when + '] Dong ' + $_.InvocationInfo.ScriptLineNumber + ': ' + $_.Exception.GetType().Name + ' - ' + $_.Exception.Message) -Encoding UTF8
            Write-Host ('Nhat ky loi: ' + $errorLog) -ForegroundColor Yellow
        }
    } catch { }
    exit 1
}
