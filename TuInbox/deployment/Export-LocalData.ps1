param([string]$Destination)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$dataRoot = Join-Path $projectRoot 'server\App_Data'
if (-not (Test-Path -LiteralPath (Join-Path $dataRoot 'inbox.db'))) { throw 'Local database not found.' }
$running = Get-CimInstance Win32_Process | Where-Object { $_.Name -in @('dotnet.exe','TuInbox.exe') -and $_.CommandLine -and ($_.CommandLine.Contains($projectRoot) -or $_.CommandLine.Contains('TuInbox.dll')) }
if ($running) { throw 'Stop Tu Space with Ctrl+C before exporting private data.' }
$lockPath=Join-Path $dataRoot 'instance.lock'
try { $lock=[IO.File]::Open($lockPath,[IO.FileMode]::OpenOrCreate,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None); $lock.Dispose() }
catch { throw 'Tu Space is running. Stop it with Ctrl+C before exporting private data.' }
if (-not $Destination) { $Destination = Join-Path $projectRoot ('backups\tuspace-private-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.tar.gz') }
$Destination = [IO.Path]::GetFullPath($Destination)
if (Test-Path -LiteralPath $Destination) { throw 'Destination already exists.' }
New-Item -ItemType Directory -Path (Split-Path -Parent $Destination) -Force | Out-Null
& tar -C $dataRoot -czf $Destination .
if ($LASTEXITCODE -ne 0) { throw 'Data export failed.' }
Write-Host ('Private backup: ' + $Destination)
Write-Host 'This contains accounts, encrypted API keys and the key ring. Transfer privately to your server.'
