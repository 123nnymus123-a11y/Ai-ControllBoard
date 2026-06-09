$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$webRoot = Join-Path $repoRoot "apps\web"
$nextCachePath = Join-Path $webRoot ".next"

Write-Host "[reset-web-dev] Repo root: $repoRoot"
Write-Host "[reset-web-dev] Web root:  $webRoot"

if (-not (Test-Path $webRoot)) {
  throw "[reset-web-dev] apps\\web was not found."
}

# Stop only Next.js processes launched from this repository.
$nextProcesses = Get-CimInstance Win32_Process | Where-Object {
  $_.CommandLine -and
  $_.CommandLine.Contains($repoRoot) -and
  $_.CommandLine -match "next[\\/]dist[\\/]server[\\/]lib[\\/]start-server\.js|next[\\/]dist[\\/]bin[\\/]next"
}

# Also discover stale listeners on common dev ports that belong to this repo.
$listenerPids = @(3000, 3001) |
  ForEach-Object {
    Get-NetTCPConnection -LocalPort $_ -State Listen -ErrorAction SilentlyContinue |
      Select-Object -ExpandProperty OwningProcess
  } |
  Where-Object { $_ } |
  Sort-Object -Unique

if ($listenerPids.Count -gt 0) {
  $listenerProcesses = $listenerPids |
    ForEach-Object { Get-CimInstance Win32_Process -Filter "ProcessId=$_" -ErrorAction SilentlyContinue } |
    Where-Object {
      $_ -and $_.CommandLine -and
      $_.CommandLine.Contains($repoRoot) -and
      $_.CommandLine -match "next[\\/]dist[\\/]server[\\/]lib[\\/]start-server\.js|next[\\/]dist[\\/]bin[\\/]next"
    }

  if ($listenerProcesses.Count -gt 0) {
    $nextProcesses = @($nextProcesses + $listenerProcesses | Sort-Object ProcessId -Unique)
  }
}

if ($nextProcesses.Count -gt 0) {
  foreach ($process in $nextProcesses) {
    try {
      Stop-Process -Id $process.ProcessId -Force -ErrorAction Stop
      Write-Host "[reset-web-dev] Stopped PID $($process.ProcessId)"
    } catch {
      Write-Warning "[reset-web-dev] Failed to stop PID $($process.ProcessId): $($_.Exception.Message)"
    }
  }
} else {
  Write-Host "[reset-web-dev] No matching Next.js process found for this repo."
}

if (Test-Path $nextCachePath) {
  Write-Host "[reset-web-dev] Removing $nextCachePath"
  Remove-Item -Recurse -Force $nextCachePath
} else {
  Write-Host "[reset-web-dev] No .next cache to remove."
}

$nodeCommand = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCommand) {
  throw "[reset-web-dev] Node was not found in PATH."
}

$nextBinMatch = Get-ChildItem (Join-Path $repoRoot "node_modules\\.pnpm\\next@*\\node_modules\\next\\dist\\bin\\next") -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $nextBinMatch) {
  throw "[reset-web-dev] Could not find local Next.js binary under node_modules/.pnpm."
}

Set-Location $webRoot
Write-Host "[reset-web-dev] Starting clean Next dev server..."
& $nodeCommand.Source $nextBinMatch.FullName dev --port 3000
