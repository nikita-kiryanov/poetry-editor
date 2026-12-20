#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
env_file="$script_dir/.env"

if [[ ! -f "$env_file" ]]; then
    echo "Error: .env file not found at $env_file" >&2
    exit 1
fi

while IFS='=' read -r key value; do
    [[ -z "$key" || "$key" == \#* ]] && continue
    key="$(echo "$key" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
    value="$(echo "$value" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
    export "$key=$value"
done < "$env_file"

for var in RemoteHost RemoteUser PemKey RemoteAppDir; do
    if [[ -z "${!var:-}" ]]; then
        echo "Error: Missing required .env variable: $var" >&2
        exit 1
    fi
done

repo_root="$(cd "$script_dir/.." && pwd)"

dirty="$(cd "$repo_root" && git status --porcelain)"
if [[ -n "$dirty" ]]; then
    echo "Warning: You have uncommitted changes that will NOT be included (git archive only packages committed content):" >&2
    echo "$dirty" >&2
fi

timestamp="$(date +%Y-%m-%d_%H-%M-%S)"
archive_name="writing_${timestamp}.zip"
local_archive="$(printf '%s' "${TMPDIR:-/tmp}" | sed 's:/*$:/:')${archive_name}"
remote_archive="/tmp/$archive_name"

echo "Archiving tracked files from $repo_root (HEAD)..."
(cd "$repo_root" && git archive --format=zip -o "$local_archive" HEAD)

echo "Uploading to ${RemoteHost}:${remote_archive}..."
scp -i "$PemKey" -o StrictHostKeyChecking=no "$local_archive" "${RemoteUser}@${RemoteHost}:${remote_archive}"

rm "$local_archive"

remote_staging="/tmp/writing_deploy_${timestamp}"

echo "Deploying to ${RemoteAppDir} on ${RemoteHost}..."

# Extracts the archive to a staging dir, then replaces only the app's code in the
# live directory -- client/, server/, shared/, and the top-level package and build
# files. Nothing else is touched, so .env, node_modules, and dist/ stay as they
# are until the steps below update them. Then it installs dependencies exactly as
# locked, rebuilds the client into dist/client (which the server serves), and
# restarts the service, if it exists, so the new server code runs.
# --delete on the directory syncs removes files that were deleted from the repo,
# not just overwrites what's present; it's safe here because each target is one
# of these directories in full, never a mix with other content.
remote_cmd=$(cat <<EOF
set -e
mkdir -p $remote_staging
unzip -q $remote_archive -d $remote_staging

sudo mkdir -p $RemoteAppDir
sudo rsync -a --delete $remote_staging/client/ $RemoteAppDir/client/
sudo rsync -a --delete $remote_staging/server/ $RemoteAppDir/server/
sudo rsync -a --delete $remote_staging/shared/ $RemoteAppDir/shared/
sudo cp $remote_staging/package.json $remote_staging/package-lock.json $remote_staging/vite.config.ts $RemoteAppDir/

cd $RemoteAppDir
sudo npm ci
sudo npm run build
if systemctl cat writing.service >/dev/null 2>&1; then
    sudo systemctl restart writing
    echo "Restarted writing service."
else
    echo "No writing systemd service found -- start the app manually."
fi

rm -rf $remote_staging $remote_archive
EOF
)

# -t allocates a pty so sudo can prompt for a password if it isn't
# passwordless for this user -- $RemoteAppDir (under /srv/www) isn't
# writable by $RemoteUser otherwise.
ssh -t -i "$PemKey" -o StrictHostKeyChecking=no "${RemoteUser}@${RemoteHost}" "$remote_cmd"

echo "Done. Deployed and rebuilt writing on ${RemoteHost}:${RemoteAppDir}"
