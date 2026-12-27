#!/usr/bin/env bash
# Forced command for the CI deploy key on the web host (see deploy/README.md).
# Takes a commit sha as the SSH command and a short-lived GitHub token on stdin.
# Both the compose file and the image come from GitHub at that commit, so a
# leaked key cannot run anything that is not already in the repository.
set -euo pipefail

REPO=j4ck3/hjackedotcom
IMAGE=ghcr.io/$REPO
DIR=/home/ubuntu/c/hemsida-hjacke

sha=${SSH_ORIGINAL_COMMAND:-}
if [[ ! $sha =~ ^[0-9a-f]{40}$ ]]; then
  echo "refusing ref: $sha" >&2
  exit 2
fi
IFS= read -r -t 10 token || [[ -n ${token:-} ]] || { echo "no token on stdin" >&2; exit 2; }

cd "$DIR"
exec 9>.deploy.lock
flock -w 300 9

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

curl -fsSL --max-filesize 65536 \
  -H @<(printf 'Authorization: Bearer %s\n' "$token") \
  -H 'Accept: application/vnd.github.raw+json' \
  "https://api.github.com/repos/$REPO/contents/compose.prod.yml?ref=$sha" |
  sed "s/GIT_SHA/$sha/" > "$tmp/compose.yml"

# -p is explicit so a rollback to the old GitLab-era file, which has no name, hits the same project.
compose() { docker compose -p hjackedotcom --project-directory "$DIR" "$@"; }
compose -f "$tmp/compose.yml" config -q

# Log in with a throwaway Docker config, so the token never stays on the host.
mkdir "$tmp/docker"
printf '%s' "$token" | DOCKER_CONFIG=$tmp/docker docker login ghcr.io -u github-actions --password-stdin >/dev/null 2>&1
DOCKER_CONFIG=$tmp/docker docker pull -q "$IMAGE:$sha"

cp compose.yml "$tmp/previous.yml"
cp "$tmp/compose.yml" compose.yml
if ! compose up -d --pull never --remove-orphans --wait --wait-timeout 90; then
  echo "deploy of $sha failed, restoring the previous version" >&2
  compose logs --tail 30 >&2 || true
  cp "$tmp/previous.yml" compose.yml
  compose up -d --pull never --remove-orphans --wait --wait-timeout 90
  exit 1
fi

# Keep the three newest images for a quick rollback.
docker images "$IMAGE" --format '{{.Tag}}' | tail -n +4 | while read -r tag; do
  docker rmi "$IMAGE:$tag" >/dev/null || true
done
compose ps
