import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sentry from '@sentry/astro';

// learncivicsense.in — Astro config.
// Zero-JS by default. Preact only for the few interactive islands.
//
// Sentry is conditionally included only when PUBLIC_SENTRY_DSN is set, so
// local dev and forked CI builds don't drag in the Sentry runtime. Source-map
// upload needs SENTRY_AUTH_TOKEN as well. No deploy sets either today, and the
// privacy page says there is no error tracking: setting them changes what the
// site collects, so update src/pages/privacy.astro (and the CSP's connect-src)
// in the same change.
//
// Sentry 11 takes only build-time options here. The runtime ones (DSN, sample
// rates, what data is collected) are in sentry.client.config.ts and
// sentry.server.config.ts, which the integration finds by name.

const SENTRY_DSN = process.env.PUBLIC_SENTRY_DSN;
const SENTRY_AUTH_TOKEN = process.env.SENTRY_AUTH_TOKEN;

const integrations = [preact()];

if (SENTRY_DSN) {
  integrations.push(
    sentry({
      project: 'learncivicsense',
      authToken: SENTRY_AUTH_TOKEN,
      // The build plugin otherwise sends Sentry anonymous usage data.
      telemetry: false,
    }),
  );
}

export default defineConfig({
  site: 'https://learncivicsense.in',
  output: 'static',
  integrations,
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'viewport',
  },
  build: {
    inlineStylesheets: 'auto',
  },
  compressHTML: true,
  vite: {
    build: {
      // Vite 8 minifies CSS with Lightning CSS, which rewrites syntax for the
      // newest browsers unless told otherwise: media queries became range syntax
      // (`width>=768px`), which Safari before 16.4 ignores, losing every
      // responsive rule on older iPhones. These are Vite's earlier defaults.
      cssTarget: ['chrome87', 'edge88', 'firefox78', 'safari14'],
    },
  },
});
