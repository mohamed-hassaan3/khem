#!/usr/bin/env bash
#
# Build and release one commit of KHEM on the VPS. Run as `khem`:
#
#   ssh khem@<ip> /srv/khem/current/deploy/deploy.sh          # main
#   ssh khem@<ip> /srv/khem/current/deploy/deploy.sh <branch>
#
# First deploy (no `current` yet): copy this file to the box and run it from
# anywhere — it only uses absolute paths.
#
# Each commit builds into its own releases/<sha> directory while the previous
# release keeps serving, so a failed install or build never touches the live
# site. Only a finished build is swapped in. If the new process does not answer
# within 90 s, `current` is pointed back at the previous release automatically.

set -euo pipefail

ROOT=/srv/khem
REPO="${ROOT}/repo"
REMOTE=git@github.com:mohamed-hassaan3/khem.git
BRANCH="${1:-main}"
KEEP=5
HEALTH_URL=http://127.0.0.1:3000/

log() { printf '[deploy %s] %s\n' "$(date -u +%H:%M:%S)" "$*"; }
die() { log "ERROR: $*"; exit 1; }

[[ "$(id -un)" == "khem" ]] || die "run as the khem user, not $(id -un)"
[[ -s "${ROOT}/shared/.env.production" ]] || die "${ROOT}/shared/.env.production is missing"

if [[ ! -d "${REPO}" ]]; then
  log "cloning ${REMOTE} (bare)"
  git clone --bare --quiet "${REMOTE}" "${REPO}"
fi

log "fetching ${BRANCH}"
git -C "${REPO}" fetch --quiet --prune origin "+refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}"
SHA="$(git -C "${REPO}" rev-parse "refs/remotes/origin/${BRANCH}")"
SHORT="${SHA:0:12}"
REL="${ROOT}/releases/${SHORT}"
# Only a real symlink counts as a previous release. On the first deploy there is
# no `current`, and `readlink -f` would still print the path itself — which the
# rollback below then pointed `current` at, making it a link to itself.
PREV=""
if [[ -L "${ROOT}/current" ]]; then
  PREV="$(readlink -f "${ROOT}/current" 2>/dev/null || true)"
  [[ -d "${PREV}" && "${PREV}" == "${ROOT}/releases/"* ]] || PREV=""
fi

if [[ "${PREV}" == "${REL}" ]]; then
  log "${SHORT} is already live; nothing to do"
  exit 0
fi

log "preparing release ${SHORT}"
rm -rf "${REL}"
mkdir -p "${REL}"
git -C "${REPO}" archive "${SHA}" | tar -x -C "${REL}"
echo "${SHA}" > "${REL}/.release"
ln -sfn "${ROOT}/shared/.env.production" "${REL}/.env.production"

cd "${REL}"
log "npm ci"
npm ci --no-audit --no-fund --loglevel=error
log "next build (NEXT_PUBLIC_* values are inlined now)"
# NEXT_DEPLOYMENT_ID = this commit. It is how a browser tab opened before this
# deploy learns that the server has moved on: Next tags every navigation
# response with the ID, and on a mismatch the client does a full page load.
# Without it, a stale tab's client navigations asked the new build for route
# data that does not exist and got empty 404s (Vercel sets this for you; a VPS
# has to). See node_modules/next/dist/docs/.../deploymentId.md.
NEXT_DEPLOYMENT_ID="${SHORT}" NODE_OPTIONS=--max-old-space-size=4096 NEXT_TELEMETRY_DISABLED=1 npm run build

# Keep the previous release's recent static assets reachable. A tab opened on
# the old build still lazy-loads its own content-hashed chunks; those names
# never collide with the new build's, so copying them in (without overwriting)
# lets the old tab keep working until it reloads. `cp -a` keeps mtimes, so a
# chunk older than 7 days is not carried forward again and the set stays small.
if [[ -n "${PREV}" && -d "${PREV}/.next/static" ]]; then
  log "carrying forward recent static assets from $(basename "${PREV}")"
  (cd "${PREV}/.next/static" && find . -type f -mtime -7 -print0 \
    | xargs -0 -r cp -an --parents -t "${REL}/.next/static/")
fi

switch_to() {
  ln -sfn "$1" "${ROOT}/current.next"
  mv -Tf "${ROOT}/current.next" "${ROOT}/current"
  pm2 startOrReload "${ROOT}/current/deploy/ecosystem.config.cjs" --update-env >/dev/null
}

healthy() {
  for _ in $(seq 1 45); do
    code="$(curl -s -o /dev/null -w '%{http_code}' -m 5 "${HEALTH_URL}" || true)"
    [[ "${code}" == "200" ]] && return 0
    sleep 2
  done
  return 1
}

log "switching current → ${SHORT}"
switch_to "${REL}"

if ! healthy; then
  log "health check FAILED for ${SHORT}"
  if [[ -n "${PREV}" ]]; then
    log "rolling back to $(basename "${PREV}")"
    switch_to "${PREV}"
    healthy && log "previous release is serving again" || log "previous release is ALSO unhealthy — check: pm2 logs khem"
  else
    log "no previous release to fall back to — check: pm2 logs khem"
  fi
  exit 1
fi

pm2 save --force >/dev/null
log "live: ${SHORT}"

# The release's schedule becomes the schedule (launch audit, D1). Installing it
# by hand after a deploy was a step that could be forgotten — a new job then
# silently never ran. This replaces only the `khem` user's crontab; root's
# Cloudflare-IP job lives in root's own crontab and is untouched. A crontab that
# fails to parse leaves the previous one in place and says so.
if crontab "${ROOT}/current/deploy/cron/khem.crontab"; then
  log "crontab installed ($(grep -c '\$CRON ' "${ROOT}/current/deploy/cron/khem.crontab") jobs)"
else
  log "crontab NOT installed — previous schedule kept; check deploy/cron/khem.crontab"
fi

# Keep the newest ${KEEP} releases, never the live one.
LIVE="$(readlink -f "${ROOT}/current")"
ls -1dt "${ROOT}"/releases/*/ 2>/dev/null | sed 's:/$::' | tail -n +$((KEEP + 1)) | while read -r old; do
  [[ "${old}" == "${LIVE}" ]] || rm -rf "${old}"
done
