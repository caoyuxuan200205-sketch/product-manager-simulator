$ErrorActionPreference = 'Stop'
$gameRoot = Split-Path -Parent $PSScriptRoot
$gameUrl = 'http://127.0.0.1:8765/dist/index.html'
$gameRunning = $false
try {
    $gameResponse = Invoke-WebRequest -Uri $gameUrl -UseBasicParsing -TimeoutSec 2
    $gameRunning = $gameResponse.StatusCode -eq 200 -and $gameResponse.Content.Contains('id="game-loading"')
    if (-not $gameRunning) { throw 'The port is serving another page.' }
} catch {
    $gameRunning = $false
}
if (-not $gameRunning) {
    $gamePython = Get-Command python -ErrorAction Stop
    $gameLogs = Join-Path $gameRoot 'outputs'
    New-Item -ItemType Directory -Path $gameLogs -Force | Out-Null
    Start-Process -FilePath $gamePython.Source -ArgumentList @('-m', 'http.server', '8765', '--bind', '127.0.0.1') -WorkingDirectory $gameRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $gameLogs 'game-server.stdout.log') -RedirectStandardError (Join-Path $gameLogs 'game-server.stderr.log') | Out-Null
    for ($gameAttempt = 0; $gameAttempt -lt 20; $gameAttempt++) {
        Start-Sleep -Milliseconds 250
        try {
            $gameResponse = Invoke-WebRequest -Uri $gameUrl -UseBasicParsing -TimeoutSec 2
            if ($gameResponse.StatusCode -eq 200 -and $gameResponse.Content.Contains('id="game-loading"')) { $gameRunning = $true; break }
        } catch {}
    }
}
if (-not $gameRunning) { throw 'Game server could not start. Check outputs/game-server.stderr.log and port 8765.' }
Start-Process $gameUrl
Write-Output "Game opened: $gameUrl"
