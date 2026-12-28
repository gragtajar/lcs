# Lighthouse CI

`@lhci/cli` has its own package here, apart from the site's `package.json`.

It pulls in Lighthouse and Puppeteer, about 250 packages the site itself never
uses. Until version 0.18 their dependency chain carried advisories that no
upgrade cleared, and installed with the site they failed the weekly `npm audit`
gate. Version 0.18.0 has none (28 December 2026).

It stays apart so that a new advisory here, which only a new release of
Lighthouse CI can clear, does not block the gate for everything that builds and
ships the site. The CI job that runs it holds none of the site's secrets and
only loads the static build into the runner's own Chrome on localhost. The gate
does not cover this folder: to look, run `npm audit --prefix tools/lhci`.

The version is pinned exactly; the lockfile pins the rest. Run it locally with:

```bash
npm ci --prefix tools/lhci
npm run build
npm run lhci            # desktop: lighthouserc.json
npm run lhci:mobile     # mobile: lighthouserc.mobile.json
```
