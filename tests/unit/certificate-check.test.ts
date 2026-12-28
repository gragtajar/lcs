import { describe, it, expect } from 'vitest';
import { HOSTS, WARN_DAYS, inIndia, judgeCertificate } from '../../scripts/certificate-check.mjs';

// Certificate check (scripts/certificate-check.mjs, run every day by
// .github/workflows/certificate.yml) warns before the live certificate ends.

describe('Certificate check', () => {
  // The certificate installed on 28 December 2026.
  const validTo = new Date('2027-03-28T10:20:28Z');
  const daysBefore = (days: number) => new Date(validTo.getTime() - days * 86_400_000);

  it('is quiet until 21 days are left, then warns until it is renewed', () => {
    expect(WARN_DAYS).toBe(21);
    expect(judgeCertificate({ validTo, error: '' }, daysBefore(89)).ok).toBe(true);
    expect(judgeCertificate({ validTo, error: '' }, daysBefore(21.01)).ok).toBe(true);
    expect(judgeCertificate({ validTo, error: '' }, daysBefore(21)).ok).toBe(false);
    expect(judgeCertificate({ validTo, error: '' }, daysBefore(1)).ok).toBe(false);
  });

  it('says when it ends, in Indian time, and how many days that leaves', () => {
    expect(inIndia(validTo)).toBe('28 March 2027, 3:50 pm IST');
    expect(judgeCertificate({ validTo, error: '' }, daysBefore(20.5)).message).toBe(
      'ends on 28 March 2027, 3:50 pm IST, 20 days from now',
    );
    expect(judgeCertificate({ validTo, error: '' }, daysBefore(1.5)).message).toContain(
      '1 day from',
    );
  });

  it('calls an expired certificate expired, whatever else is wrong with it', () => {
    const verdict = judgeCertificate({ validTo, error: 'CERT_HAS_EXPIRED' }, daysBefore(-1));
    expect(verdict).toEqual({ ok: false, message: 'expired on 28 March 2027, 3:50 pm IST' });
  });

  it('fails on a certificate browsers would refuse, and on one it cannot read', () => {
    const wrongName = { validTo, error: 'ERR_TLS_CERT_ALTNAME_INVALID' };
    expect(judgeCertificate(wrongName, daysBefore(80)).ok).toBe(false);
    expect(judgeCertificate({ validTo: null, error: 'no answer' }, daysBefore(80))).toEqual({
      ok: false,
      message: 'could not be read (no answer)',
    });
  });

  it('reads both addresses', () => {
    expect(HOSTS).toEqual(['learncivicsense.in', 'www.learncivicsense.in']);
  });
});
