import { describe, it, expect } from 'vitest';
import {
  isDown,
  judge,
  judgeSitemap,
  pageLinks,
  assetLinks,
  importLinks,
  noAnswerReason,
  EXTRA_PAGES,
} from '../../scripts/live-check.mjs';

// Live check (scripts/live-check.mjs, run by .github/workflows/live-check.yml)
// decides whether a live page is whole, broken (a deploy repairs it) or
// unreachable (a deploy would not help, so it never starts one).

describe('Live check', () => {
  const page = '<!doctype html><html><body><h1>Lesson</h1></body></html>';

  it('calls a complete page whole, even with the host script after it', () => {
    expect(judge(200, page, true).verdict).toBe('whole');
    expect(
      judge(200, page.replace('</html>', '<script src="x"></script></html>'), true).verdict,
    ).toBe('whole');
  });

  it('calls an empty, cut-off or missing page broken', () => {
    // The parallel-parking lesson on 11 December 2026: status 200, 0 bytes.
    expect(judge(200, '', true)).toEqual({ verdict: 'broken', reason: 'empty (0 bytes)' });
    expect(judge(200, page.slice(0, 30), true).verdict).toBe('broken');
    expect(judge(404, 'Page not found', true).verdict).toBe('broken');
    expect(judge(410, '', true).verdict).toBe('broken');
  });

  it('never calls a slow or failing host broken, so it never redeploys for it', () => {
    expect(judge(0, '', true).verdict).toBe('unreachable');
    expect(judge(503, '', true).verdict).toBe('unreachable');
    expect(judge(429, '', true).verdict).toBe('unreachable');
  });

  it('calls the site down only when no address answered or every one is a server error', () => {
    const none = { status: 0, body: '' };
    // 25 to 28 December 2026: the certificate had expired, so nothing answered.
    expect(isDown([none, none])).toBe(true);
    expect(isDown([none, { status: 503, body: 'Service Unavailable' }])).toBe(true);
    // One address alone can be slow.
    expect(isDown([none, { status: 200, body: page }])).toBe(false);
    expect(isDown([none, { status: 404, body: '' }])).toBe(false);
    // Answers that hide the site from this machine only.
    const challenge = { status: 200, body: '<title>One moment, please...</title>' };
    expect(isDown([challenge, challenge])).toBe(false);
    expect(isDown([none, challenge])).toBe(false);
    expect(isDown([none, { status: 429, body: '' }])).toBe(false);
  });

  it('says why nothing answered', () => {
    const failed = (code: string) =>
      Object.assign(new TypeError('fetch failed'), { cause: { code } });
    expect(noAnswerReason(failed('CERT_HAS_EXPIRED'))).toBe(
      'no answer: its certificate has expired',
    );
    expect(noAnswerReason(failed('ECONNREFUSED'))).toBe('no answer: ECONNREFUSED');
    expect(noAnswerReason(new DOMException('x', 'TimeoutError'))).toBe('no answer in 30 s');
    expect(noAnswerReason(undefined)).toBe('no answer');
    expect(judge(0, '', true, 'no answer: ECONNREFUSED').reason).toBe('no answer: ECONNREFUSED');
    expect(judgeSitemap(0, '', 'no answer in 30 s').reason).toBe('no answer in 30 s');
    expect(judgeSitemap(0, '').reason).toBe('no answer');
  });

  it('needs only bytes from a script, stylesheet or font', () => {
    expect(judge(200, 'body{}', false).verdict).toBe('whole');
    expect(judge(200, '', false).verdict).toBe('broken');
  });

  it('finds every page linked from /topics/ and the files a page loads', () => {
    const topics =
      '<a href="/traffic/the-case-against-honking/">x</a><a href="/traffic/">t</a>' +
      '<a href="/about/">a</a><a href="/traffic/the-case-against-honking/">again</a>' +
      '<a href="https://example.com/x/">out</a><a href="/traffic/#top">anchor</a>';
    expect(pageLinks(topics)).toEqual([
      '/traffic/the-case-against-honking/',
      '/traffic/',
      '/about/',
    ]);
    const html =
      '<link rel="stylesheet" href="/_astro/index.Ab1.css"><script type="module" src="/_astro/page.Cd2.js"></script>' +
      '<link rel="preload" href="/fonts/hind-400.woff2"><img src="https://ik.imagekit.io/civic/x.png">';
    expect(assetLinks(html)).toEqual([
      '/_astro/index.Ab1.css',
      '/_astro/page.Cd2.js',
      '/fonts/hind-400.woff2',
    ]);
  });

  it("also loads the islands' bundles and the scripts they import", () => {
    const island =
      '<astro-island component-url="/_astro/SearchOverlay.Ab1.js" renderer-url="/_astro/client.Cd2.js"></astro-island>';
    expect(assetLinks(island)).toEqual(['/_astro/SearchOverlay.Ab1.js', '/_astro/client.Cd2.js']);
    const js =
      'import{a as b}from"./hooks.module.Dk1.js";import("./search.CE8.js");x="/_astro/p.Z9.js"';
    expect(importLinks(js)).toEqual([
      '/_astro/hooks.module.Dk1.js',
      '/_astro/search.CE8.js',
      '/_astro/p.Z9.js',
    ]);
  });

  it('calls an empty, cut-off or missing sitemap broken, and the bot check unreachable', () => {
    const xml = '<?xml version="1.0"?><urlset><url><loc>https://x/</loc></url></urlset>\n';
    expect(judgeSitemap(200, xml).verdict).toBe('whole');
    expect(judgeSitemap(200, '').verdict).toBe('broken');
    expect(judgeSitemap(200, xml.slice(0, 40)).verdict).toBe('broken');
    expect(judgeSitemap(404, 'Not found').verdict).toBe('broken');
    expect(judgeSitemap(200, '<title>One moment, please...</title>').verdict).toBe('unreachable');
    expect(judgeSitemap(0, '').verdict).toBe('unreachable');
  });

  it('also checks the pages kept out of search', () => {
    expect(EXTRA_PAGES).toEqual(
      expect.arrayContaining(['/', '/search/', '/visitors/', '/about/', '/terms/', '/404.html']),
    );
  });
});
