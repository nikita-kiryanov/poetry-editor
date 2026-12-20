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

foreach ($var in @("RemoteHost", "RemoteUser", "PemKey", "RemoteAppDir")) {
    if (-not (Get-Variable -Name $var -Scope Script -ErrorAction SilentlyContinue)) {
        Write-Error "Missing required .env variable: $var"
        exit 1
    }
}

$repoRoot = Split-Path $PSScriptRoot -Parent

Push-Location $repoRoot
$dirty = git status --porcelain
Pop-Location
if ($dirty) {
    Write-Warning "You have uncommitted changes that will NOT be included (git archive only packages committed content):"
    Write-Host $dirty
}

$timestamp     = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$archiveName   = "writing_$timestamp.zip"
$localArchive  = Join-Path $env:TEMP $archiveName
$remoteArchive = "/tmp/$archiveName"

Write-Host "Archiving tracked files from $repoRoot (HEAD)..."
Push-Location $repoRoot
git archive --format=zip -o $localArchive HEAD
Pop-Location

Write-Host "Uploading to ${RemoteHost}:${remoteArchive}..."
scp -i $PemKey -o StrictHostKeyChecking=no $localArchive "${RemoteUser}@${RemoteHost}:${remoteArchive}"

if ($LASTEXITCODE -ne 0) {
    Write-Error "Upload failed."
    exit 1
}

Remove-Item $localArchive

$remoteStaging = "/tmp/writing_deploy_$timestamp"

Write-Host "Deploying to ${RemoteAppDir} on ${RemoteHost}..."

# Extracts the archive to a staging dir, then replaces only the app's code in the
# live directory -- client/, server/, shared/, and the top-level package and build
# files. Nothing else is touched, so .env, node_modules, and dist/ stay as they
# are until the steps below update them. Then it installs dependencies exactly as
# locked, rebuilds the client into dist/client (which the server serves), and
# restarts the service, if it exists, so the new server code runs.
# --delete on the directory syncs removes files that were deleted from the repo,
# not just overwrites what's present; it's safe here because each target is one
# of these directories in full, never a mix with other content.
$remoteCmd = @"
set -e
mkdir -p $remoteStaging
unzip -q $remoteArchive -d $remoteStaging

sudo mkdir -p $RemoteAppDir
sudo rsync -a --delete $remoteStaging/client/ $RemoteAppDir/client/
sudo rsync -a --delete $remoteStaging/server/ $RemoteAppDir/server/
sudo rsync -a --delete $remoteStaging/shared/ $RemoteAppDir/shared/
sudo cp $remoteStaging/package.json $remoteStaging/package-lock.json $remoteStaging/vite.config.ts $RemoteAppDir/

cd $RemoteAppDir
sudo npm ci
sudo npm run build
if systemctl cat writing.service >/dev/null 2>&1; then
    sudo systemctl restart writing
    echo "Restarted writing service."
else
    echo "No writing systemd service found -- start the app manually."
fi

rm -rf $remoteStaging $remoteArchive
"@

# The remote shell is Linux and only treats `n as a line ending, so the CRLF
# this here-string picks up from the file must be normalized to LF before
# being sent over -- otherwise each line keeps a trailing `r that corrupts
# commands and paths.
$remoteCmd = $remoteCmd -replace "`r`n", "`n"

# -t allocates a pty so sudo can prompt for a password if it isn't
# passwordless for this user -- $RemoteAppDir (under /srv/www) isn't
# writable by $RemoteUser otherwise.
ssh -t -i $PemKey -o StrictHostKeyChecking=no "${RemoteUser}@${RemoteHost}" $remoteCmd

if ($LASTEXITCODE -ne 0) {
    Write-Error "Remote deploy failed."
    exit 1
}

Write-Host "Done. Deployed and rebuilt writing on ${RemoteHost}:${RemoteAppDir}"
