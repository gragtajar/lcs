// GoDaddy inserts its TCCL performance-monitoring loader into every HTML
// response, immediately before </html>: an inline <script> that queues
// `_trfd` settings and a <script src> from img1.wsimg.com (found by the first
// deploy, 2026-09-26; the snippet says opting out means contacting GoDaddy
// support). It is recognised this narrowly; any other difference between a
// served page and the build is a real difference.
export const HOST_INJECTION =
  /<script>'undefined'=== typeof _trfq \|\| \(window\._trfq = \[\]\);[^<]*<\/script><script src='https:\/\/img1\.wsimg\.com\/traffic-assets\/js\/tccl\.min\.js'><\/script>(?=<\/html>)/;

// The host's bot check. Since at least November 2026 the host sometimes answers
// requests from GitHub's runners (cloud addresses) with a JavaScript challenge
// page instead of the file asked for, status 200: title "One moment,
// please...", a script that tests for headless browsers and posts a hidden
// form with a `wsidchk` field, and a reload after 5 seconds. It is not the
// site, so nothing that sees it can tell what the site serves: the deploy's
// checks stop and say so (scripts/verify-deploy.mjs), the repair step skips
// (scripts/ci/repair-drift.sh), Live check reports the page as unreachable
// (scripts/live-check.mjs) and IndexNow leaves the page out
// (scripts/indexnow.mjs). Readers in a browser pass it; requests from this
// laptop have never seen it.
export function isHostChallenge(body) {
  const text = typeof body === 'string' ? body : Buffer.from(body).toString('utf8');
  return /<title>One moment, please\.\.\.<\/title>/.test(text) || /\bwsidchk\b/.test(text);
}
