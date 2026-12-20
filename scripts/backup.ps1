$ErrorActionPreference = "Stop"

$envFile = Join-Path $PSScriptRoot ".env"
if (-not (Test-Path $envFile)) {
    Write-Error ".env file not found at $envFile"
    exit 1
}

Get-Content $envFile | ForEach-Object {
    if ($_ -match '^\s*([^#\s][^=]*)=(.*)$') {
        Set-Variable -Name $Matches[1].Trim() -Value $Matches[2].Trim() -Scope Script
    }
}

foreach ($var in @("RemoteHost", "RemoteUser", "PemKey", "LocalDest")) {
    if (-not (Get-Variable -Name $var -Scope Script -ErrorAction SilentlyContinue)) {
        Write-Error "Missing required .env variable: $var"
        exit 1
    }
}

$timestamp  = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$backupName = "writing_$timestamp.backup"
$remoteTmp  = "/tmp/$backupName"

Write-Host "Creating backup on $RemoteHost..."

# Custom format, so it can be restored with pgAdmin or pg_restore. umask keeps
# the temp file private to this user while it's on the server.
$remoteCmd = "umask 077 && pg_dump -U postgres -Fc -f $remoteTmp writing"
ssh -i $PemKey -o StrictHostKeyChecking=no "${RemoteUser}@${RemoteHost}" $remoteCmd

if ($LASTEXITCODE -ne 0) {
    Write-Error "Remote backup failed."
    exit 1
}

if (-not (Test-Path $LocalDest)) {
    New-Item -ItemType Directory -Force $LocalDest | Out-Null
}

$localFile = Join-Path $LocalDest $backupName

Write-Host "Downloading $backupName..."
scp -i $PemKey -o StrictHostKeyChecking=no "${RemoteUser}@${RemoteHost}:${remoteTmp}" $localFile

if ($LASTEXITCODE -ne 0) {
    Write-Error "Download failed. The backup is still on the server at $remoteTmp"
    exit 1
}

Write-Host "Cleaning up remote temp file..."
ssh -i $PemKey -o StrictHostKeyChecking=no "${RemoteUser}@${RemoteHost}" "rm $remoteTmp"

Write-Host "Done. Backup saved to: $localFile"

Get-ChildItem -Path $LocalDest -Filter "writing_*.backup" |
    Sort-Object Name -Descending |
    Select-Object -Skip 3 |
    ForEach-Object {
        Write-Host "Removing old backup: $($_.Name)"
        Remove-Item $_.FullName
    }
