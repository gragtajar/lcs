# Observability setup runbook

How to wire up the two observability surfaces this site can use — error
monitoring and uptime — from blank account to receiving signal. The site has no
analytics: Cloudflare Web Analytics and Amplitude were removed on 2026-12-12.

Both are on the free tier of their respective products. Total cost: $0.

---

## 1. Sentry (client-side JS errors in islands)

**Why this one:** the interactive islands (ThemeMenu, SearchOverlay,
SearchPage, TableOfContents, LessonQuiz) are the only places where runtime
errors can happen. Sentry catches them with the actual user's stack trace.

Free tier: 5,000 events/month, 30-day retention. Plenty for our traffic.

### Setup

1. Sentry → **Create Project** → Platform: **Astro** → name `learncivicsense`.
2. Copy the **DSN** from project Settings.
3. Generate an **Auth Token** at Settings → Account → User Auth Tokens.
   Scopes needed: `project:releases`, `project:write` (for source-map upload).
4. Add repo secrets:
   - `PUBLIC_SENTRY_DSN` — the DSN from step 2 (public: the browser sees it)
   - `SENTRY_AUTH_TOKEN` — the token from step 3

   Then pass both to the build step's `env:` in `.github/workflows/ci.yml`;
   no workflow passes them today.

5. In the same change, update the privacy page (it says the site has no error
   tracking) and add Sentry's ingest host to the CSP's `connect-src` in
   `scripts/csp.mjs` (today `'self'` only, which would block the reports).
6. (Locally, optional) copy to `.env` for testing source maps.
7. Trigger a deploy. `astro.config.mjs` adds the Sentry integration when
   `PUBLIC_SENTRY_DSN` is set, and uploads source maps when
   `SENTRY_AUTH_TOKEN` is also set. Sample rates and what data is collected
   are in `sentry.client.config.ts` and `sentry.server.config.ts`: Sentry 11
   takes no runtime options in `astro.config.mjs`, and its defaults collect
   more (IP addresses, cookies, request bodies) than the site's settings
   allow.

### Verifying

Visit a production page in the browser console, run:
`throw new Error('sentry smoke test ' + Date.now())`. The error should
appear in the Sentry dashboard within a minute, with file/line resolved via
source maps.

### Alerting

Sentry → Alerts → Create alert. Recommended:

- New error type ever observed → email immediately.
- Existing error type fires ≥10 events in 1 hour → email + (optional) Slack.

---

## 2. BetterStack (uptime + status page)

**Why this one:** the build can be green and the site can still be down
(DNS misconfigured, deploy never reached the host, etc). External pings
are the only way to know.

Free tier: 10 monitors, 3-minute checks, unlimited team members, public
status page included.

### Setup

1. BetterStack → **Uptime → Monitors → Add monitor**.
2. Add four monitors (the canonical surfaces of the site):
   - `https://learncivicsense.in/` — homepage
   - `https://learncivicsense.in/traffic/the-case-against-honking/` — canonical article
   - `https://learncivicsense.in/search/` — search page
   - `https://learncivicsense.in/sitemap-index.xml` — signals build health
3. For each monitor: check interval 3 minutes, alert on 2 consecutive failures.
4. Notification channels: at least email. Slack/SMS optional.

### Status page (optional, recommended)

BetterStack → Status pages → Create. Subdomain: `status.learncivicsense.in`.
Add the four monitors above. Publish.

### Verifying

Take the site offline (block your IP, or just visit the BetterStack incident
page during a planned deploy). Confirm email arrives within ~7 minutes
(2 failed checks × 3min interval + alert latency).

---

## Removing observability entirely

Drop these env vars (locally + in CI). Next build ships without any of them.
The site is fully functional without them; it's just less observable.
