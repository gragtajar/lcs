#!/usr/bin/env bash
# Re-uploads every file the live site serves differently from the build.
#
# The upload action (SamKirkland/FTP-Deploy-Action) trusts the state file it
# keeps on the server: it uploads a file only when the build changes it. A file
# that changes on the server outside a deploy is never uploaded again. On
# 18 November 2026 the host emptied one lesson page
# (/traffic/how-to-parallel-park-without-occupying-two-slots/), and every later
# deploy left it empty. So after each upload, the Deploy workflow runs this:
#
#   1. compare every file in dist/ with the served one (scripts/verify-deploy.mjs
#      --no-policy, which already allows GoDaddy's injected script);
#   2. upload again, over FTPS, each file that is missing or differs;
#   3. compare again.
#
# Verify production repeats the full check afterwards, so a failure here is
# reported, not hidden.
#
# Needs FTP_SERVER, FTP_USERNAME and FTP_PASSWORD, and dist/ from the upload.

set -euo pipefail

list="${RUNNER_TEMP:-/tmp}/repair-list.txt"

# Exit 3: no real mismatch, but the host answered some requests with its bot
# check (scripts/host-injection.mjs), so there is nothing to upload; skip, and
# let Verify production report. Exit 1 lists only real mismatches (answers that
# were the site), so they are uploaded even when other answers were the bot
# check.
status=0
node scripts/verify-deploy.mjs --dist dist --no-policy --repair-list "$list" || status=$?
if [ "$status" -eq 0 ]; then
  echo "Every file is served as built; nothing to repair."
  exit 0
fi
if [ "$status" -eq 3 ]; then
  echo "::warning title=Repair skipped::The host answered with its bot check, so the live files could not be compared; nothing was uploaded again."
  exit 0
fi

if [ ! -s "$list" ]; then
  echo "::error title=Repair::The file check failed, but not on a file an upload can fix (see the problems above)."
  exit 1
fi

count=$(wc -l <"$list" | tr -d ' ')
echo "::warning title=Repaired files::${count} file(s) were missing or served with different bytes; uploading them again."

# Same rule as the upload step: the host's certificate names
# *.prod.phx3.secureserver.net, so it can be verified only when FTP_SERVER is
# that name. Either way the session is encrypted (--ssl-reqd).
tls=(--ssl-reqd)
case "$FTP_SERVER" in
  *.secureserver.net) ;;
  *) tls+=(--insecure) ;;
esac

# The credentials go in a config file only this job can read, not on curl's
# command line, where any process on the runner could see them.
cfg="${RUNNER_TEMP:-/tmp}/repair-ftp.conf"
(
  umask 077
  esc() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'; }
  printf 'user = "%s"\n' "$(esc "${FTP_USERNAME}:${FTP_PASSWORD}")" >"$cfg"
)
trap 'rm -f "$cfg"' EXIT

failed=0
while IFS= read -r rel; do
  [ -n "$rel" ] || continue
  echo "  uploading again: /${rel}"
  # The FTP account's home directory is the web root, so dist/<rel> goes to
  # <rel> there (a single slash after the host is relative to that directory).
  # One failed upload does not stop the others; the check below judges.
  if ! curl --silent --show-error --fail "${tls[@]}" --ftp-create-dirs \
    --config "$cfg" --upload-file "dist/${rel}" "ftp://${FTP_SERVER}/${rel}"; then
    echo "::warning title=Repair::Could not upload /${rel} again."
    failed=$((failed + 1))
  fi
done <"$list"
[ "$failed" -eq 0 ] || echo "${failed} upload(s) failed; checking what the site serves now."

echo "Checking again after the repair:"
status=0
node scripts/verify-deploy.mjs --dist dist --no-policy || status=$?
if [ "$status" -eq 3 ]; then
  echo "::warning title=Repair unconfirmed::The host answered the check after the repair with its bot check; Verify production checks again."
  exit 0
fi
exit "$status"
