param([int]$Port = 3000)
$ErrorActionPreference = 'Stop'
$projectRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$localUrl = "http://127.0.0.1:$Port/lab/3d?subject=chemistry&experiment=chemistry-free"
try {
  $existing = Invoke-WebRequest -Uri $localUrl -UseBasicParsing -Method Head -TimeoutSec 3
  if ($existing.StatusCode -eq 200) { Write-Output "Simlab is already responding: $localUrl"; exit 0 }
} catch {}
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot '.next/BUILD_ID'))) { throw 'Run npm run build before starting the local production server.' }
$logDirectory = Join-Path $projectRoot 'scratch'
New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null
$nodeExecutable = (Get-Command node -ErrorAction Stop).Source
$serverProcess = Start-Process -FilePath $nodeExecutable -ArgumentList @('node_modules/next/dist/bin/next', 'start', '--hostname', '0.0.0.0', '--port', "$Port") -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logDirectory 'local-server.stdout.log') -RedirectStandardError (Join-Path $logDirectory 'local-server.stderr.log') -PassThru
@{ pid = $serverProcess.Id; port = $Port; projectRoot = $projectRoot; startedAt = (Get-Date).ToString('o') } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $logDirectory 'local-server-process.json') -Encoding utf8
for ($attempt = 0; $attempt -lt 12; $attempt++) {
  Start-Sleep -Milliseconds 500
  if ($serverProcess.HasExited) { throw "Local server exited. Check scratch/local-server.stderr.log." }
  try {
    $response = Invoke-WebRequest -Uri $localUrl -UseBasicParsing -Method Head -TimeoutSec 2
    if ($response.StatusCode -eq 200) { Write-Output "Running in background, PID $($serverProcess.Id): $localUrl"; exit 0 }
  } catch {}
}
throw 'Server started but did not respond in time; check scratch/local-server.stdout.log.'
