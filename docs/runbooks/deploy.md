# Deploy runbook

How `learncivicsense.in` reaches production, and what to do when a deploy is
red. The decision record is [ADR 008](../adrs/008-godaddy-cpanel-hosting.md).

## How a change reaches the live site

| Change                                    | What starts the deploy                             |
| ----------------------------------------- | -------------------------------------------------- |
| A pull request merged into `lcs`          | the push to `main` starts **Deploy production**    |
| A pull request merged into `lcs-content`  | **Content sync** notices and starts it (see below) |
| A pull request merged into `lcs-workflow` | the same, when a token can read that repo          |
| A live page found empty or cut off        | **Live check** starts it (see below)               |
| Anything else, or right now               | start it by hand (below)                           |

Every change to any of the three repos goes through a pull request. In `lcs`
the pull request runs **CI**, and `main` requires all seven checks: with
auto-merge on, GitHub merges the PR once every one is green
([branch-protection.md](./branch-protection.md)).

Content sync is scheduled every 15 minutes, but GitHub drops scheduled runs
under load: in September 2026 it ran every 2.5–6 hours (12 runs in 48 hours).
After a content or workflow merge, start a deploy by hand if it matters.

**Deploy production** then runs, in order:

1. **Checks** — the whole CI workflow again, on the merged commit: format,
   ESLint, Stylelint, TypeScript, unit tests with coverage, content lint, the
   build (with the ImageKit registry refreshed), E2E on desktop and mobile in
   light and dark, Lighthouse desktop and mobile, size-limit, and every branch
   of the feedback endpoint under PHP (nothing is emailed).
2. **Upload to GoDaddy (FTPS)** — the build from step 1, unchanged, plus the
   feedback form's private settings, written from the `FEEDBACK_EMAIL_TO`
   secret into `.lcs-private/` (never in the build, never served; ADR 012).
   Only changed files are uploaded. Before the upload it lists the pages the
   deploy adds, changes or removes, by comparing each page of the new sitemap
   with the live one (`scripts/indexnow.mjs plan`). After it, every served
   file is compared with the build and each one that is missing or differs is
   uploaded again (`scripts/ci/repair-drift.sh`): the upload action trusts its
   state file, so without this a file the host changed between deploys would
   stay broken. That step only reports; Verify production is the judge.
3. **Verify production** — every file served byte for byte, redirects (all
   331 addresses from before ADR 011 included), the site's 404 page (status 404) for missing addresses, the feedback endpoint's guards (without
   sending an email), hidden files and the private settings, headers,
   caching, gzip; then a browser pass on the live
   site on desktop and mobile in light and dark, with a screenshot of each key
   page (artifact `production-report`). Last, it sends the list of changed
   pages to Bing through IndexNow (`scripts/indexnow.mjs submit`; the key file
   is `public/<key>.txt`). A failed submission is a warning, never a red run:
   search engines still find changes through the sitemap.

A green run means the live site is the tested build and works. Deploys never
overlap, and a running upload is never cancelled.

## Start a deploy by hand

```bash
gh workflow run deploy.yml --repo gragtajar/lcs --ref main -f reason="Why"
```

Or Actions → Deploy production → Run workflow.

## See what is live

```bash
curl -s https://learncivicsense.in/build-info.json
```

`site`, `content` and `workflow` are the commits of the three repos the live
build came from; `lessons` counts planned and published lessons.

## When a deploy is red

Open the failed run and look at which job failed.

- **Checks** failed: nothing was uploaded; the live site is unchanged. Fix the
  cause in a pull request.
- **Upload** failed: the live site may be part old, part new. Re-run the
  workflow (Re-run failed jobs); the state file makes the retry upload only what
  is still missing. If it keeps failing, check the FTP secrets and that the
  account still works (cPanel → FTP Accounts).
- **Verify production** failed: the upload finished but the live site is not
  what was tested, or does not work. The log lists every file or check that
  failed, and the `production-report` artifact holds the Playwright report and
  screenshots. A single network flake passes on "Re-run failed jobs"; anything
  else needs a fix, or a rollback ([rollback.md](./rollback.md)).
- **"Host bot check"** (Verify production ends with exit code 3): no real
  problem was found, but the host answered some of GitHub's requests with its
  bot check instead of the site, so those could not be verified (see Known
  host behaviour). The upload itself is fine. Re-run the failed job later; a
  new runner usually gets through. Real problems are always listed (exit 1),
  even when some answers were the bot check.
- **Connect timeout** (`ConnectTimeoutError` in the log): the host refused
  connections from that runner (seen twice on 11 Dec, for HTTP and for FTPS).
  Re-run the failed job.

Content sync tries each content state once. If a content deploy failed, fix the
cause and re-run the deploy by hand; the next sync check continues from there.

## Live check

Deploys check every file, but between deploys only **Live check**
(`.github/workflows/live-check.yml`, or by hand) looks at the site. It is
scheduled every 6 hours, but GitHub skips scheduled runs under load: in its
first 33 hours it ran once on schedule (Content sync, scheduled every 15
minutes, ran 3 times in the same hours). It fetches the sitemap, every page in
it, every page `/topics/` links to, the info pages and the pages kept out of
search, and every script, stylesheet and font they load, the islands' bundles
and the scripts they import included (`scripts/live-check.mjs`).

- A page (or the sitemap) that is empty, cut off or missing starts **Deploy
  production**, which uploads it again, and the Live check run turns red.
- When any address does not answer (timeout, 5xx), a deploy would not fix it. A
  second GitHub machine tries again two minutes later, and the run turns red
  (**The site does not answer**) if an address fails there too. The message names
  the addresses and the reason, "its certificate has expired" included. Two
  machines, because the host sometimes ignores one GitHub address: before the
  outage below that happened once in 30 runs. In the 24 runs that saw the site,
  every address answered.
- After 10 addresses without an answer the run stops fetching, so it can report
  before its time limit even when the host hangs.
- The host's bot check never turns the run red, and a run that met it does not
  count missing answers: it says nothing about the site. **Such a run is green
  without having seen the site** (5 of the first 39).

To run it on this machine: `node scripts/live-check.mjs` (exit 1 when anything
is broken or does not answer).

## The HTTPS certificate

The certificate covers `learncivicsense.in` and `www.learncivicsense.in`, comes
from Let's Encrypt and lasts 90 days. **It does not renew itself.** The owner
renews it with CertSage, a password-protected page on the server that is not in
this repo; a deploy never touches it, and it must not be deleted.

**Certificate check** (`.github/workflows/certificate.yml`,
`scripts/certificate-check.mjs`) reads the live certificate of both addresses
every day and turns red from 35 days before it ends until it is renewed. It also
turns red for a certificate browsers would refuse, and when it cannot read one.
By hand: `node scripts/certificate-check.mjs`. To see what a warning looks like,
start the workflow from the Actions tab with a large number of days.

- To renew: run CertSage for both names, then run the check again.
- GitHub reports a red run to the account that last changed the workflow's
  schedule. Whether that arrives by email is that account's own setting.
- GitHub pauses scheduled workflows in a public repository after 60 days without
  activity, this one and Live check included. The warning starts 55 days after a
  renewal, so it comes before the pause only if something was merged later than
  5 days before that renewal. In a quieter repository it never comes: keep a
  calendar reminder too, and after renewing look in the Actions tab that both
  workflows are still on.

What happened in December 2026: the host's own ZeroSSL certificate was not
renewed and expired on the 25th at 5:29 am IST. The site sends HSTS, so browsers
refused it with no way past the warning. All nine Live check runs until the 28th
got no answer and still ended green, because "no answer" was only a warning. The
owner installed the Let's Encrypt certificate on the 28th.

## Known host behaviour

- The host replaces the body of every error **Apache** generates with its own
  13-byte text and ignores `ErrorDocument` (ADR 008). So every address the site
  has no page for is rewritten to `404.php`, which sends the site's 404 page
  with status 404 (ADR 010); verification checks this on every deploy.
- GoDaddy **injects a monitoring script into every HTML page** (before
  `</html>`: an inline `_trfd` queue plus
  `img1.wsimg.com/traffic-assets/js/tccl.min.js`), which sets `_tccl_visitor`,
  `_tccl_visit` and `_scc_session` cookies and beacons to
  `csp.secureserver.net`. Its own comment says opting out is done by contacting
  GoDaddy hosting support. Verification recognises exactly this injection and
  shows a warning on each run; anything else that differs from the build fails.
- Since some time between 16 and 28 December 2026 the host redirects plain HTTP
  to HTTPS itself, before `.htaccess` is read. It keeps the host name, so
  `http://www.learncivicsense.in/` now takes two steps
  (`https://www.learncivicsense.in/`, then the apex) instead of one. It is
  probably cPanel's "Force HTTPS Redirect" (Domains). It leaves the folders
  certificates are renewed through alone. Verification accepts either way.
- Mail that PHP sends from this host lands in Gmail's spam folder, both from
  the server's own address and as `feedback@learncivicsense.in` (the domain
  has no SPF or DKIM records; tested in PR #37). Feedback emails therefore go
  out from the server's own address with the subject `[Learn Civic Sense
feedback] …`, and the owner's Gmail filter on that subject ("Never send it
  to Spam") keeps them in the inbox.
- The FTP certificate is issued to `*.prod.phx3.secureserver.net`. With
  `FTP_SERVER` = `learncivicsense.in` the upload uses `security: loose`
  (encrypted, server not verified); set `FTP_SERVER` to
  `p3plzcpnl505141.prod.phx3.secureserver.net` and it verifies the certificate.
- The host has a **bot check**. Since at least November 2026 it sometimes
  answers requests from GitHub's runners with a JavaScript challenge page
  (status 200, title "One moment, please...", a hidden `wsidchk` form, a
  reload after 5 seconds) instead of the file. Readers in a browser pass it,
  and requests from the owner's laptop have never seen it. It explains Content
  sync's timeouts (11 and 20 Nov) and its JSON error on 9 Dec, and a Verify
  production run that waited 25 minutes on 11 Dec. Every request the deploy
  scripts and Live check make now times out after 30 s, and they recognise the
  bot check (`isHostChallenge` in `scripts/host-injection.mjs`): verification
  never counts it as a problem and ends with exit code 3 when it was the only
  one; the repair step still uploads files with real mismatches and skips
  otherwise; Live check reports "unreachable"; IndexNow leaves those pages out.
  Content sync does not handle it yet. Asking
  GoDaddy support to stop challenging GitHub's addresses, or a CDN in front of
  the host, would remove it.
- Files can change on the server between deploys. On 18 November 2026 the
  host emptied one lesson page (`/traffic/how-to-parallel-park-without-occupying-two-slots/`
  served 0 bytes with status 200); the cause is unknown. Every later deploy
  left it empty until the repair step and Live check above were added.
- The FTP account's home directory is the web root. Never delete `.well-known`
  (certificate renewal) or `.ftpquota`. The deploy never touches files it did
  not upload.

## Secrets (repo `gragtajar/lcs` → Settings → Secrets → Actions)

| Secret                 | Used for                                                  |
| ---------------------- | --------------------------------------------------------- |
| `FTP_SERVER`           | FTP host                                                  |
| `FTP_USERNAME`         | FTP account                                               |
| `FTP_PASSWORD`         | FTP password                                              |
| `CONTENT_REPO_TOKEN`   | cloning `lcs-content`; Content sync                       |
| `IMAGEKIT_PRIVATE_KEY` | refreshing the article-image registry at build time       |
| `WORKFLOW_REPO_TOKEN`  | optional: cloning `lcs-workflow` (manifest, content lint) |
| `FEEDBACK_EMAIL_TO`    | the address feedback is emailed to (ADR 012)              |
