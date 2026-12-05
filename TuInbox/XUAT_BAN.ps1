$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$outputRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'outputs')).TrimEnd('\')
$publishRoot = Join-Path $outputRoot 'publish'
$stagingRoot = Join-Path $outputRoot '.publish-staging'
New-Item -ItemType Directory -Path $outputRoot -Force | Out-Null

function Assert-GeneratedDirectory([string]$Path) {
    $full = [IO.Path]::GetFullPath($Path).TrimEnd('\')
    if ((Split-Path -Parent $full) -ne $outputRoot -or
        (Split-Path -Leaf $full) -notin @('publish', '.publish-staging')) {
        throw 'Unexpected publish target.'
    }
    $cursor = $full
    while ($cursor) {
        if ((Test-Path -LiteralPath $cursor) -and
            ((Get-Item -LiteralPath $cursor -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            throw 'Refusing a publish path containing a reparse point.'
        }
        $cursor = Split-Path -Parent $cursor
    }
    if (Test-Path -LiteralPath $full) {
        $entries = @(Get-ChildItem -LiteralPath $full -Recurse -Force)
        if (@($entries | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }).Count) {
            throw 'Refusing a publish directory containing reparse points.'
        }
        if (@($entries | Where-Object { $_.Name -eq 'App_Data' -or $_.Name -eq '.env' -or $_.Name -like '*.db*' }).Count) {
            throw 'Private data found in publish output. Move it to persistent storage before exporting.'
        }
    }
}

function Remove-GeneratedDirectory([string]$Path) {
    Assert-GeneratedDirectory $Path
    if (Test-Path -LiteralPath $Path) {
        Remove-Item -LiteralPath $Path -Recurse -Force -ErrorAction Stop
    }
}

# One current release: build separately, then replace publish; never create previous-publish copies.
Assert-GeneratedDirectory $publishRoot
Remove-GeneratedDirectory $stagingRoot
try {
    dotnet publish server/TuInbox.csproj -c Release -p:PublishProfile=Windows -o $stagingRoot
    if ($LASTEXITCODE -ne 0) { throw 'Publish failed. Current release was kept.' }
    Assert-GeneratedDirectory $stagingRoot
    if (-not (Test-Path -LiteralPath (Join-Path $stagingRoot 'TuInbox.dll'))) {
        throw 'Published application is missing.'
    }
    Remove-GeneratedDirectory $publishRoot
    Move-Item -LiteralPath $stagingRoot -Destination $publishRoot

    $archive = Join-Path $outputRoot 'TuSpace.zip'
    Compress-Archive -Path (Join-Path $publishRoot '*') -DestinationPath $archive -Force
    Write-Host ('Current Windows x64 release (runtime included): ' + $archive)
    Write-Host 'Development entry point: TuSpace.sln. This package is the compiled deployment output of that solution.'
} finally {
    Remove-GeneratedDirectory $stagingRoot
}
Write-Host 'Private data is excluded. Use deployment/Export-LocalData.ps1 separately to migrate existing accounts.'
