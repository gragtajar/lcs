#!/usr/bin/env node
// Live check: is every page of learncivicsense.in whole right now?
//
// Deploys check every file byte for byte, but nothing looked at the site
// between deploys. On 18 November 2026 the host emptied one lesson page and it
// stayed blank for three weeks. The Live check workflow runs this every few
// hours: it fetches every page (the live sitemap, every lesson listed on
// /topics/, and the pages kept out of search) and every script, stylesheet and
// font those pages load, and sorts each address into one of three verdicts:
//
//   whole        200, not empty, and an HTML page ends with </html>
//   broken       empty, cut off, or missing (404/410): a deploy repairs this,
//                because Deploy production uploads again every file the live
//                site serves differently from the build (scripts/ci/repair-drift.sh)
//   unreachable  no answer, a timeout or a 5xx after three tries, or the
//                host's bot check instead of the page (scripts/host-injection.mjs):
//                a deploy would not help, so it is only reported
//
// Usage:
//   node scripts/live-check.mjs [--origin https://learncivicsense.in] [--github]
// Exits 1 when anything is broken. With --github it always exits 0 and writes
// `broken` (true/false) and `summary` to $GITHUB_OUTPUT for the workflow.

import { appendFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { sitemapUrls } from './indexnow.mjs';
import { isHostChallenge } from './host-injection.mjs';

/** Pages that are in no sitemap (kept out of search) but must still work. */
export const EXTRA_PAGES = ['/', '/topics/', '/search/', '/visitors/', '/feedback/', '/404.html'];

/** Lesson addresses (/{topic}/{lesson}/) linked from the /topics/ page. */
export function lessonLinks(html) {
  return [...new Set([...html.matchAll(/href="(\/[a-z0-9-]+\/[a-z0-9-]+\/)"/g)].map((m) => m[1]))];
}

/** The site's own scripts, stylesheets and fonts a page loads. */
export function assetLinks(html) {
  return [
    ...new Set(
      [...html.matchAll(/(?:src|href)="(\/(?:_astro|fonts)\/[^"#?]+)"/g)].map((m) => m[1]),
    ),
  ];
}

/**
 * The verdict for one response. `status` is 0 when nothing answered.
 * Returns { verdict: 'whole' | 'broken' | 'unreachable', reason }.
 */
export function judge(status, body, isPage) {
  if (status === 0 || status === 429 || status >= 500) {
    return { verdict: 'unreachable', reason: status ? `HTTP ${status}` : 'no answer' };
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url) {
  for (let attempt = 1; ; attempt++) {
    let status = 0;
    let body = '';
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': 'lcs-live-check' },
        signal: AbortSignal.timeout(30_000),
      });
      status = res.status;
      body = await res.text();
    } catch {
      status = 0;
    }
    const retry = status === 0 || status === 429 || status >= 500;
    if (!retry || attempt >= 3) return { status, body };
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
  const blocked = isHostChallenge(sitemap.body) || isHostChallenge(topics.body);
  if (sitemap.status !== 200 || topics.status !== 200 || blocked) {
    const msg = blocked
      ? 'The host answered with its bot check instead of the sitemap or /topics/; this runner cannot see the site. Nothing was judged.'
      : `Could not read the sitemap (HTTP ${sitemap.status}) or /topics/ (HTTP ${topics.status}); the site may be down.`;
    console.log(github ? `::warning title=Live check::${msg}` : msg);
    if (github) {
      await appendFile(process.env.GITHUB_OUTPUT, `broken=false\nsummary=${msg}\n`);
      return 0;
    }
    return 1;
  }
  const pages = new Set(EXTRA_PAGES);
  for (const url of sitemapUrls(sitemap.body)) pages.add(new URL(url).pathname);
  for (const path of lessonLinks(topics.body)) pages.add(path);

  const pageList = [...pages].sort();
  const pageResults = await inPool(pageList, async (path) => {
    const { status, body } = await fetchText(withBust(path));
    return { path, ...judge(status, body, true), assets: status === 200 ? assetLinks(body) : [] };
  });
  const assetList = [...new Set(pageResults.flatMap((r) => r.assets))].sort();
  const assetResults = await inPool(assetList, async (path) => {
    const { status, body } = await fetchText(withBust(path));
    return { path, ...judge(status, body, false) };
  });

  const all = [...pageResults, ...assetResults];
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
      `broken=${broken.length > 0}\nsummary=${summary.slice(0, 900)}\n`,
    );
    return 0;
  }
  return broken.length ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = await main();
}
