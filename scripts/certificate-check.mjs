#!/usr/bin/env node
// Certificate check: how long is the live site's HTTPS certificate still good?
//
// The certificate is renewed by hand (docs/runbooks/deploy.md, "The HTTPS
// certificate"). On 25 December 2026 the previous one expired with nobody
// warned, and browsers refused the site until the 28th: it sends HSTS, so a
// returning reader cannot click past the warning. The Certificate check
// workflow runs this every day and turns red WARN_DAYS before the end.
//
// Every name the site answers on is checked by itself, because each could serve
// a different certificate. A certificate that cannot be read is a problem too:
// saying nothing is how the last one went unnoticed.
//
// Usage:
//   node scripts/certificate-check.mjs [--days 35] [--host name[:port]]...
// Exits 1 when any certificate is unusable, unreadable or close to its end.

import { connect } from 'node:tls';
import { pathToFileURL } from 'node:url';

export const HOSTS = ['learncivicsense.in', 'www.learncivicsense.in'];
// GitHub pauses schedules after 60 days without a push, so in a quiet repository
// a later warning could fall in the pause (docs/runbooks/deploy.md).
export const WARN_DAYS = 35;

const DAY_MS = 86_400_000;

/** "28 March 2027, 3:50 pm IST": the owner's clock, not the runner's. */
export function inIndia(date) {
  const text = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${text.replace(' at ', ', ')} IST`;
}

/**
 * The verdict for one certificate. `validTo` is null when it could not be read;
 * `error` is why it could not be read, or why it is not trusted.
 * Returns { ok, message }.
 */
export function judgeCertificate({ validTo, error }, now, warnDays = WARN_DAYS) {
  if (!validTo) return { ok: false, message: `could not be read (${error})` };
  const left = validTo.getTime() - now.getTime();
  const until = inIndia(validTo);
  if (left <= 0) return { ok: false, message: `expired on ${until}` };
  if (error) return { ok: false, message: `is not trusted (${error}); it ends on ${until}` };
  const days = Math.floor(left / DAY_MS);
  const message = `ends on ${until}, ${days} day${days === 1 ? '' : 's'} from now`;
  return { ok: left > warnDays * DAY_MS, message };
}

/** Reads the certificate a host serves, trusted or not. */
function readCertificate(host, port, timeoutMs = 20_000) {
  return new Promise((resolve) => {
    // Verification still runs and its result is reported (authorizationError);
    // it only must not end the connection, or an expired certificate could not
    // be read. Nothing is sent over this connection.
    const socket = connect({ host, port, servername: host, rejectUnauthorized: false });
    const done = (result) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs, () => done({ validTo: null, error: 'no answer' }));
    socket.once('error', (err) => done({ validTo: null, error: err.code ?? err.message }));
    socket.once('secureConnect', () => {
      const { valid_to: validTo } = socket.getPeerCertificate();
      if (!validTo) return done({ validTo: null, error: 'no certificate' });
      const reason = socket.authorizationError;
      done({
        validTo: new Date(validTo),
        error: socket.authorized ? '' : String(reason?.code ?? reason),
      });
    });
  });
}

async function readWithRetries(host, port) {
  for (let attempt = 1; ; attempt++) {
    const result = await readCertificate(host, port);
    if (result.validTo || attempt >= 3) return result;
    await new Promise((resolve) => setTimeout(resolve, 5000 * attempt));
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const values = (flag) => argv.flatMap((a, i) => (a === flag ? [argv[i + 1]] : []));
  const [days = String(WARN_DAYS)] = values('--days');
  if (!/^\d+$/.test(days)) {
    console.error(`--days needs a whole number, not "${days}"`);
    return 1;
  }
  const hosts = values('--host').length ? values('--host') : HOSTS;

  const results = await Promise.all(
    hosts.map(async (entry) => {
      const [host, port = '443'] = entry.split(':');
      const certificate = await readWithRetries(host, Number(port));
      return { host, ...judgeCertificate(certificate, new Date(), Number(days)) };
    }),
  );
  for (const { host, ok, message } of results) {
    const line = `The certificate of ${host} ${message}.`;
    if (ok) console.log(line);
    else if (process.env.GITHUB_ACTIONS) console.log(`::error title=Certificate::${line}`);
    else console.error(line);
  }
  if (results.every((r) => r.ok)) return 0;
  console.log('To renew it: docs/runbooks/deploy.md, "The HTTPS certificate".');
  return 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = await main();
}
