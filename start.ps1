param([switch]$StayOpen, [switch]$RestartApi)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'
$logs = Join-Path $root '.logs'
New-Item -ItemType Directory -Path $logs -Force | Out-Null
$python = Join-Path $backend '.venv\Scripts\python.exe'
if (!(Test-Path -LiteralPath $python)) { $python = Join-Path $root '..\backend\.venv\Scripts\python.exe' }
if (!(Test-Path -LiteralPath $python)) { throw 'Create backend/.venv and install backend/requirements.txt first.' }
$python = (Resolve-Path -LiteralPath $python).Path
$vite = Join-Path $frontend 'node_modules\vite\bin\vite.js'
if (!(Test-Path -LiteralPath $vite)) { $vite = Join-Path $root '..\frontend\node_modules\vite\bin\vite.js' }
if (!(Test-Path -LiteralPath $vite)) { throw 'Install the frontend dependencies with npm install first.' }
$vite = (Resolve-Path -LiteralPath $vite).Path
New-Item -ItemType Directory -Path (Join-Path $frontend 'node_modules') -Force | Out-Null
function Test-CyberShieldPort([int]$Port) {
  $probe = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
  try {
    $probe.ExclusiveAddressUse = $true
    $probe.Start()
    return $false
  } catch [System.Net.Sockets.SocketException] {
    if ($_.Exception.SocketErrorCode -eq 'AddressAlreadyInUse') { return $true }
    throw
  } finally {
    $probe.Stop()
  }
}
if ($RestartApi) {
  $state = Get-Content -Raw -LiteralPath (Join-Path $logs 'pids.json') | ConvertFrom-Json
  if (Test-CyberShieldPort 8780) {
    $listener = Get-NetTCPConnection -State Listen -LocalAddress 127.0.0.1 -LocalPort 8780
    $worker = Get-CimInstance Win32_Process -Filter "ProcessId = $($listener.OwningProcess)"
    $schema = Invoke-RestMethod 'http://127.0.0.1:8780/openapi.json' -TimeoutSec 5
    if ($schema.info.title -ne 'CyberShield AI' -or
        $state.api -notin @($worker.ProcessId,$worker.ParentProcessId) -or
        $worker.CommandLine -notmatch 'uvicorn main:app --host 127\.0\.0\.1 --port 8780\s*$') {
      throw 'Cannot verify the CyberShield API process. No services were stopped.'
    }
    Stop-Process -Id $worker.ProcessId -ErrorAction Stop
    foreach ($attempt in 1..50) {
      if (!(Test-CyberShieldPort 8780)) { break }
      Start-Sleep -Milliseconds 200
    }
  }
}
$ports = if ($RestartApi) { 8780 } else { 8780,5180 }
foreach($port in $ports) {
  if (Test-CyberShieldPort $port) { throw "Port $port is already in use. Stop the conflicting service first." }
}
$logName = if ($RestartApi) { 'api-' + [guid]::NewGuid().ToString('N') } else { 'api' }
$api = Start-Process -FilePath $python -ArgumentList '-m','uvicorn','main:app','--host','127.0.0.1','--port','8780' -WorkingDirectory $backend -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs "$logName.out.log") -RedirectStandardError (Join-Path $logs "$logName.err.log") -PassThru
if ($RestartApi) {
  $state.api = $api.Id
  $state | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $logs 'pids.json')
  foreach ($attempt in 1..30) {
    Start-Sleep -Milliseconds 400
    try { $updated = Invoke-RestMethod 'http://127.0.0.1:8780/openapi.json' -TimeoutSec 2 } catch { continue }
    if ($updated.paths.'/api/assistant' -and $updated.paths.'/api/file-report') {
      Write-Host 'CyberShield API updated. Refresh the dashboard.'
      if ($StayOpen) { $api.WaitForExit() }
      return
    }
  }
  throw "Check .logs/$logName.err.log for API startup errors."
}
$ui = Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList "`"$vite`"",'--host','127.0.0.1','--port','5180','--strictPort' -WorkingDirectory $frontend -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'ui.out.log') -RedirectStandardError (Join-Path $logs 'ui.err.log') -PassThru
@{api=$api.Id; ui=$ui.Id} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $logs 'pids.json')
Write-Host "CyberShield AI: http://127.0.0.1:5180 (API: http://127.0.0.1:8780/api/health)"
Write-Host 'Processes started. Review .logs/ if either service is unavailable.'
if ($StayOpen) {
  Write-Host 'Press Ctrl+C to end this launcher session.'
  Wait-Process -Id $api.Id,$ui.Id
}
