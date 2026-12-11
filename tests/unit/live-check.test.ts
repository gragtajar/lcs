import { describe, it, expect } from 'vitest';
import { judge, lessonLinks, assetLinks, EXTRA_PAGES } from '../../scripts/live-check.mjs';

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

  it('needs only bytes from a script, stylesheet or font', () => {
    expect(judge(200, 'body{}', false).verdict).toBe('whole');
    expect(judge(200, '', false).verdict).toBe('broken');
  });

  it('finds every lesson linked from /topics/ and the files a page loads', () => {
    const topics =
      '<a href="/traffic/the-case-against-honking/">x</a><a href="/traffic/">t</a>' +
      '<a href="/about/">a</a><a href="/traffic/the-case-against-honking/">again</a>';
    expect(lessonLinks(topics)).toEqual(['/traffic/the-case-against-honking/']);
    const html =
      '<link rel="stylesheet" href="/_astro/index.Ab1.css"><script type="module" src="/_astro/page.Cd2.js"></script>' +
      '<link rel="preload" href="/fonts/hind-400.woff2"><img src="https://ik.imagekit.io/civic/x.png">';
    expect(assetLinks(html)).toEqual([
      '/_astro/index.Ab1.css',
      '/_astro/page.Cd2.js',
      '/fonts/hind-400.woff2',
    ]);
  });

  it('also checks the pages kept out of search', () => {
    expect(EXTRA_PAGES).toEqual(
      expect.arrayContaining(['/', '/search/', '/visitors/', '/404.html']),
    );
  });
});
