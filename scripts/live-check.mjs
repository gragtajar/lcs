#!/usr/bin/env node
// Live check: is every page of learncivicsense.in whole right now?
//
// Deploys check every file byte for byte, but nothing looked at the site
// between deploys. On 18 November 2026 the host emptied one lesson page and it
// stayed blank for three weeks. The Live check workflow runs this every few
// hours: it fetches every page (the live sitemap, every page /topics/ links to,
// the info pages and the pages kept out of search), the sitemap itself, and
// every script, stylesheet and font those pages load (the islands' bundles and
// the scripts they import included), and sorts each address into one of three
// verdicts:
//
//   whole        200, not empty, and an HTML page ends with </html>
//   broken       empty, cut off, or missing (404/410): a deploy repairs this,
//                because Deploy production uploads again every file the live
//                site serves differently from the build (scripts/ci/repair-drift.sh)
//   unreachable  no answer, a timeout or a 5xx after three tries, or the
//                host's bot check instead of the page (scripts/host-injection.mjs):
//                a deploy would not help, so it is only reported
//
// When neither the sitemap nor /topics/ answers at all, the site is down for
// this machine and nothing else is fetched. From 25 to 28 December 2026 every
// run met that (the certificate had expired) and still ended green, so nobody
// knew. The bot check is not "down": the host answered.
//
// Usage:
//   node scripts/live-check.mjs [--origin https://learncivicsense.in] [--github]
// Exits 1 when anything is broken, or nothing could be read. With --github it
// always exits 0 and writes `broken` and `down` (true/false) and `summary` to
// $GITHUB_OUTPUT for the workflow, which decides.

import { appendFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { sitemapUrls } from './indexnow.mjs';
import { isHostChallenge } from './host-injection.mjs';

/**
 * Pages checked even when the sitemap or /topics/ cannot be read: those kept
 * out of search, and the info pages.
 */
export const EXTRA_PAGES = [
  '/',
  '/topics/',
  '/search/',
  '/visitors/',
  '/feedback/',
  '/about/',
  '/privacy/',
  '/terms/',
  '/404.html',
];

/** The site's own pages a page links to: /{topic}/ and /{topic}/{lesson}/. */
export function pageLinks(html) {
  return [
    ...new Set([...html.matchAll(/href="(\/[a-z0-9-]+\/(?:[a-z0-9-]+\/)?)"/g)].map((m) => m[1])),
  ];
}

/**
 * The site's own scripts, stylesheets and fonts a page loads, the islands'
 * bundles (component-url, renderer-url) included.
 */
export function assetLinks(html) {
  return [
    ...new Set(
      [
        ...html.matchAll(
          /(?:src|href|component-url|renderer-url)="(\/(?:_astro|fonts)\/[^"#?]+)"/g,
        ),
      ].map((m) => m[1]),
    ),
  ];
}

/** The scripts a script imports from /_astro/ (relative "./x.js" or absolute). */
export function importLinks(js) {
  return [
    ...new Set(
      [...js.matchAll(/["'](?:\.\/|\/_astro\/)([A-Za-z0-9_.-]+\.js)["']/g)].map(
        (m) => `/_astro/${m[1]}`,
      ),
    ),
  ];
}

/** Whether a served sitemap is whole: 200, not empty, ending in </urlset>. */
export function judgeSitemap(status, body, noAnswer) {
  if (status === 200 && isHostChallenge(body)) {
    return { verdict: 'unreachable', reason: "the host's bot check" };
  }
  const page = judge(status, body, false, noAnswer);
  if (page.verdict !== 'whole') return page;
  return /<\/urlset>\s*$/.test(body)
    ? page
    : { verdict: 'broken', reason: `cut off (${body.length} bytes, no </urlset>)` };
}

/** Why a request got no answer, from the error fetch() threw. */
export function noAnswerReason(error) {
  const code = error?.cause?.code ?? error?.code;
  if (code === 'CERT_HAS_EXPIRED') return 'no answer: its certificate has expired';
  if (error?.name === 'TimeoutError') return 'no answer in 30 s';
  return typeof code === 'string' ? `no answer: ${code}` : 'no answer';
}

/**
 * The verdict for one response. `status` is 0 when nothing answered, and
 * `noAnswer` then says why.
 * Returns { verdict: 'whole' | 'broken' | 'unreachable', reason }.
 */
export function judge(status, body, isPage, noAnswer = 'no answer') {
  if (status === 0 || status === 429 || status >= 500) {
    return { verdict: 'unreachable', reason: status ? `HTTP ${status}` : noAnswer };
  }
  if (status === 200 && isHostChallenge(body)) {
    return { verdict: 'unreachable', reason: "the host's bot check" };
  }
  if (status === 404 || status === 410) return { verdict: 'broken', reason: `HTTP ${status}` };
  if (status !== 200) return { verdict: 'broken', reason: `HTTP ${status}` };
  if (body.length === 0) return { verdict: 'broken', reason: 'empty (0 bytes)' };
  if (isPage && !/<\/html>/i.test(body)) {
    return { verdict: 'broken', reason: `cut off (${body.length} bytes, no </html>)` };
  }
  return { verdict: 'whole', reason: '' };
}

/**
 * Whether the site is down for this machine: every address got no answer or a
 * server error. The host's bot check and "too many requests" are answers: they
 * mean only that this machine cannot see the site. One address alone can be slow.
 */
export function isDown(responses) {
  return responses.every(
    ({ status, body }) => (status === 0 || status >= 500) && !isHostChallenge(body),
  );
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchText(url) {
  for (let attempt = 1; ; attempt++) {
    let status;
    let body = '';
    let noAnswer;
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': 'lcs-live-check' },
        signal: AbortSignal.timeout(30_000),
      });
      status = res.status;
      body = await res.text();
    } catch (error) {
      status = 0;
      noAnswer = noAnswerReason(error);
    }
    const retry = status === 0 || status === 429 || status >= 500;
    if (!retry || attempt >= 3) return { status, body, noAnswer };
    await sleep(2000 * attempt);
  }
}

async function inPool(items, fn, concurrency = 4) {
  const results = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i]);
      }
    }),
  );
  return results;
}

async function main() {
  const argv = process.argv.slice(2);
  const i = argv.indexOf('--origin');
  const origin = (i >= 0 ? argv[i + 1] : 'https://learncivicsense.in').replace(/\/+$/, '');
  const github = argv.includes('--github');
  const bust = `live-check=${process.env.GITHUB_RUN_ID ?? Date.now()}`;
  const withBust = (path) => `${origin}${path}${path.includes('?') ? '&' : '?'}${bust}`;

  const sitemap = await fetchText(withBust('/sitemap-0.xml'));
  const topics = await fetchText(withBust('/topics/'));
  const sitemapResult = {
    path: '/sitemap-0.xml',
    ...judgeSitemap(sitemap.status, sitemap.body, sitemap.noAnswer),
  };
  const topicsResult = {
    path: '/topics/',
    ...judge(topics.status, topics.body, true, topics.noAnswer),
  };
  // Nothing answering at all, or only the host's bot check: this runner cannot
  // see the site, and a deploy would not change that.
  if (sitemapResult.verdict === 'unreachable' && topicsResult.verdict === 'unreachable') {
    const down = isDown([sitemap, topics]);
    const msg = `Neither the sitemap (${sitemapResult.reason}) nor /topics/ (${topicsResult.reason}) could be read from this runner; nothing was judged.`;
    console.log(github ? `::warning title=Live check::${msg}` : msg);
    if (github) {
      await appendFile(process.env.GITHUB_OUTPUT, `broken=false\ndown=${down}\nsummary=${msg}\n`);
      return 0;
    }
    return 1;
  }
  // An empty, cut-off or missing sitemap or /topics/ is broken like any page;
  // the pages they would list are still checked from EXTRA_PAGES.
  const pages = new Set(EXTRA_PAGES);
  if (sitemapResult.verdict === 'whole') {
    for (const url of sitemapUrls(sitemap.body)) pages.add(new URL(url).pathname);
  }
  if (topicsResult.verdict === 'whole') {
    for (const path of pageLinks(topics.body)) pages.add(path);
  }

  const pageList = [...pages].sort();
  const pageResults = await inPool(pageList, async (path) => {
    if (path === '/topics/') return { ...topicsResult, assets: assetLinks(topics.body) };
    const { status, body, noAnswer } = await fetchText(withBust(path));
    return {
      path,
      ...judge(status, body, true, noAnswer),
      assets: status === 200 ? assetLinks(body) : [],
    };
  });
  // Every file the pages load, then the scripts those import, until none is new.
  const seen = new Set();
  const assetResults = [];
  let queue = [...new Set(pageResults.flatMap((r) => r.assets))];
  while (queue.length) {
    queue.forEach((a) => seen.add(a));
    const results = await inPool(queue.sort(), async (path) => {
      const { status, body, noAnswer } = await fetchText(withBust(path));
      const imports = status === 200 && path.endsWith('.js') ? importLinks(body) : [];
      return { path, ...judge(status, body, false, noAnswer), imports };
    });
    assetResults.push(...results);
    queue = [...new Set(results.flatMap((r) => r.imports))].filter((a) => !seen.has(a));
  }
  const assetList = assetResults.map((r) => r.path);

  const all = [sitemapResult, ...pageResults, ...assetResults];
  const broken = all.filter((r) => r.verdict === 'broken');
  const unreachable = all.filter((r) => r.verdict === 'unreachable');
  console.log(
    `Checked ${pageList.length} pages and ${assetList.length} files: ${all.length - broken.length - unreachable.length} whole, ${broken.length} broken, ${unreachable.length} unreachable.`,
  );
  for (const r of broken) console.log(`  broken: ${r.path} (${r.reason})`);
  for (const r of unreachable) console.log(`  unreachable: ${r.path} (${r.reason})`);
  if (github && unreachable.length) {
    console.log(
      `::warning title=Live check::${unreachable.length} address(es) did not answer; not a reason to deploy.`,
    );
  }

  const summary = broken.length
    ? `${broken.length} broken: ${broken.map((r) => r.path).join(', ')}`
    : 'every page whole';
  if (github) {
    await appendFile(
      process.env.GITHUB_OUTPUT,
      `broken=${broken.length > 0}\ndown=false\nsummary=${summary.slice(0, 900)}\n`,
    );
    return 0;
  }
  return broken.length ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = await main();
}
