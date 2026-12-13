// Sentry in the browser. Used only when PUBLIC_SENTRY_DSN is set at build time
// (astro.config.mjs adds the integration, which finds this file by name).
//
// These are the settings the site had under Sentry 8, kept on purpose:
// Sentry 11's defaults would trace every page view, record 10% of all
// sessions, and collect more personal data than Sentry 8 did.
import * as Sentry from '@sentry/astro';

Sentry.init({
  dsn: import.meta.env.PUBLIC_SENTRY_DSN,
  environment: import.meta.env.MODE,
  tracesSampleRate: 0.1,
  integrations: [Sentry.browserTracingIntegration(), Sentry.replayIntegration()],
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0.1,
  // Sentry 11 collects user info (IP address), cookies, headers and bodies
  // unless told not to. This is the restrictive baseline Sentry documents as
  // matching Sentry 10's default, the behaviour the site had.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: {
      request: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
      response: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
    },
    httpBodies: [],
    urlQueryParams: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    graphQL: { document: false, variables: false },
  },
});
