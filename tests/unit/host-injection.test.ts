import { describe, it, expect } from 'vitest';
import { isHostChallenge, HOST_INJECTION } from '../../scripts/host-injection.mjs';
import { judge } from '../../scripts/live-check.mjs';

// The host's bot check (scripts/host-injection.mjs), as the 11 December 2026
// deploy's verification received it instead of /build-info.json, trimmed.
const CHALLENGE =
  '<!DOCTYPE html><html lang="en"><head><meta charset="utf8">' +
  '<script nonce="x">(function(){setTimeout(function(){window.location.reload();},5000);}())</script>' +
  '<title>One moment, please...</title></head><body><div id="b03lfb0pnodn"></div>' +
  "<script>var A='wsidchk',u='pdata';</script></body></html>";

describe("the host's bot check", () => {
  it('is recognised in the page the host serves instead of a file', () => {
    expect(isHostChallenge(CHALLENGE)).toBe(true);
    expect(isHostChallenge(Buffer.from(CHALLENGE))).toBe(true);
  });

  it('is not seen in the site’s own pages, files or GoDaddy’s usual script', () => {
    const page =
      '<!doctype html><html><head><title>One lesson — Learn Civic Sense</title></head><body></body></html>';
    expect(isHostChallenge(page)).toBe(false);
    expect(isHostChallenge('{"site":"abc","content":"def"}')).toBe(false);
    const injected = page.replace(
      '</html>',
      "<script>'undefined'=== typeof _trfq || (window._trfq = []);_trfd.push({})</script>" +
        "<script src='https://img1.wsimg.com/traffic-assets/js/tccl.min.js'></script></html>",
    );
    expect(HOST_INJECTION.test(injected)).toBe(true);
    expect(isHostChallenge(injected)).toBe(false);
  });

  it('makes Live check call the page unreachable, never whole or broken', () => {
    expect(judge(200, CHALLENGE, true)).toEqual({
      verdict: 'unreachable',
      reason: "the host's bot check",
    });
    expect(judge(200, CHALLENGE, false).verdict).toBe('unreachable');
  });
});
