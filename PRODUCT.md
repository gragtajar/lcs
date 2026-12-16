# Product

<!-- impeccable:product-schema 1 -->

<!--
Written on 2026-12-12 without an interview, at the owner's request: every
statement below comes from a document or decision that already exists, named
under each section. Where nothing written answers a question, it is listed
as open rather than guessed. Update this file when those sources change.
-->

## Platform

web

## Users

- **Who the site speaks to**: everyone, "across cultures, backgrounds, ages,
  nationalities, and genders". Civic sense is "a set of practical habits for
  sharing public space respectfully", not a national trait or a deficit.
  _Source: the homepage's and About's "Who this is for" (the owner chose the
  homepage's words for both, 2026-09-29)._
- **Who the lessons are written for**, in priority order: urban Indian adults
  (18–45: office-goers, commuters, restaurant patrons, parents, drivers);
  school and college students (11–22); first-time international travellers
  (pre-trip preparation); returning NRIs and recent migrants. The primary use
  is daily life at home; the secondary use is preparing for a trip abroad.
  _Source: lcs-content `00-blueprint/01-mission.md`._
- **Not designed for**: civic-sense influencers looking for material,
  officials looking for ammunition, Western audiences looking to feel
  superior, trolls looking for ammunition against any community.
  _Source: `01-mission.md`._

## Product Purpose

A free reading library for civic sense: short lessons drawn from everyday
public-space situations (roads, transport, queues, markets, monuments, the
internet), each teaching one habit and citing the law, the research and the
lived experience behind it. "The reading is the entire product."
_Source: About page; `WEBSITE-BUILD-SPEC.md` §1._

Success is behaviour, not traffic: a reader finds a lesson relevant to their
next 24 hours, finishes it able to name one micro-action, a teacher can use a
lesson in a 10-minute slot unchanged, a first-time traveller to the UK can
finish a pre-trip pack in under 30 minutes. Page views, viral shares and
government endorsement are explicitly not the measure.
_Source: `01-mission.md`._

## Positioning

- **A translator of civic norms, not a remedial school.** Forward: Indians
  navigating domestic and global public spaces. Reverse (in progress): foreign
  visitors navigating Indian civic culture without condescension.
  _Source: `01-mission.md` ("Our two-way bridge"); /visitors/; ADR 013._
- **India-rooted, world-applicable.** India is the starting point and most of
  the casework; the principles are universal.
  _Source: homepage facts line; About ("Why India-rooted?")._
- **Pride, not shame.** "Indians are not uncivic. Indians are uncivic-ed.
  Nobody taught us." It fills the gap "without lecturing, shaming, or
  moralizing".
  _Source: `01-mission.md`; `02-voice-and-tone.md`._

## Operating Context

- The site is designed for phones first (primary viewport 360px) and desktop
  second, and specified to be usable on 2G data. No data says how readers
  actually arrive: the site has no analytics. _Source: `WEBSITE-BUILD-SPEC.md`
  §2._
- No login, no accounts, no comments, no ads, free to read.
  _Source: About; footer; `WEBSITE-BUILD-SPEC.md` §1; the owner dropped
  comments on 2026-12-12._
- Lessons are written and edited in the content repo (lcs-content), checked by
  `lint.py` and the editorial checklists in lcs-workflow
  (`04-auto-lint/lint.py`, `05-editorial-checklists.md`), and published to the
  static site by a deploy. _Source: lcs-workflow; `.github/workflows/ci.yml`
  (the Content lint job runs `lint.py`); `docs/runbooks/deploy.md`._

## Capabilities and Constraints

- **Library**: 15 topics (11 on everyday India, 3 for trips abroad, and a
  guide for visitors to India); 275 lessons planned, 200 published
  (16 Dec 2026). The guide grows by two lessons a day.
  Formats: scenario, comparison, rule. _Source: `/build-info.json`;
  `01-taxonomy/taxonomy.json`; `00-blueprint/03-format-model.md`._
- **Reading features**: TL;DR, sources, a short quiz per lesson that teaches
  through feedback ("no quizzes with grades, no streaks, no points"), sharing,
  site search, light/dark/system theme. _Source: About; the site._
- **Feedback**: a form that emails the owner; it asks for no name or address,
  so no one can be replied to. _Source: `public/feedback.php`; ADR 012._
- **Language**: English today; Hindi is listed as coming soon, and Hindi and
  Marathi adaptations are in progress. _Source: the language menu; the owner
  (2026-12-12, work in progress)._
- **Privacy**: no analytics, no error tracking switched on, no cookies of the
  site's own; anything new from another site needs the privacy page and the
  Content-Security-Policy updated. _Source: `src/pages/privacy.astro`;
  `scripts/csp.mjs`._
- **Search engines**: pages with nothing to read yet (coming-soon lessons,
  /search/, /feedback/) stay out of search; all crawlers, AI
  crawlers included, are welcome by choice (2026-11-07). _Source:
  `public/robots.txt`; `src/lib/sitemap.ts`._
- **Hosting**: static files on GoDaddy web hosting (cPanel), deployed from
  GitHub Actions. _Source: ADR 008._
- **Open (undecided in any document)**: how behaviour change will be measured
  ("we will eventually instrument the platform", `01-mission.md`), now that
  the site has no analytics; when the Hindi site ships.

## Brand Commitments

- **Name**: Learn Civic Sense, everywhere the site names itself; the domain
  where an address is meant. _Source: owner's decision, 2026-09-27._
- **Logo**: the owner's hand-inked frame and figure, `src/assets/logo.svg`,
  used as supplied. _Source: owner, 2026-10-08._
- **No one is named as running the site.** _Source: owner's decision,
  2026-11-07._
- **The lessons are free to reuse** under CC BY-SA 4.0. _Source:
  `src/pages/terms.astro`._
- **Voice** (house rules for every word on the site): second person; active
  voice; short sentences (12–18 words on average); concrete nouns; Indian
  English by default ("queue", "lift", "petrol pump"); no em dashes; no
  exclamation marks; no emoji in text; confident, not bossy; practical before
  philosophical; honest about systems; humour only when true. Never preachy,
  self-flagellating, Western-tinged, patronising, bureaucratic or
  influencer-speak. _Source: `00-blueprint/02-voice-and-tone.md`._

## Evidence on Hand

- 200 published lessons in lcs-content; 197 list their sources (government
  rules, peer-reviewed research, civic-society reports), and three
  (queue-001, queue-002, queue-009) list none yet.
- 198 lesson illustrations on ImageKit, one for every published lesson but the
  visitors guide's first two, in one style (`IMAGES-README.md`, lcs-content).
- No testimonials, reader numbers, press, partnerships or endorsements exist.
  Do not invent them; the site collects no analytics that could supply
  numbers.

## Product Principles

1. **Behaviour over shame.** Teach what to do; never compare India
   unfavourably as a baseline or blame a culture, region, religion or caste.
2. **One specific action.** A lesson ends with something specific to do, never
   a vague call to be a better citizen: scenario and comparison lessons with
   "Try this next time", rule lessons with a "Quick reference".
3. **Defensible or absent.** Recommend nothing that research, law or
   first-person observation cannot back, and cite it so readers can check.
4. **Honest about systems.** Say when the system is broken before asking for
   individual action.
5. **Free and respectful.** No dark patterns, no intrusive tracking, no
   monetisation-driven choices; every lesson can be challenged.

_Source: `01-mission.md` (editorial guardrails; what we owe our users);
`03-format-model.md` (how each format ends)._

## Accessibility & Inclusion

- Readable on low-end phones and slow connections (360px viewport, 2G
  budget). _Source: `WEBSITE-BUILD-SPEC.md` §2._
- Text contrast meets WCAG AA in both themes, and motion respects
  `prefers-reduced-motion`. Keyboard focus shows a ring on links, buttons and
  most fields; the top bar's search field draws none of its own. _Source:
  `src/styles/tokens.css`, `src/styles/global.css`,
  `src/components/TopBar.astro`._
- The test for every lesson: "would my Tamil grandmother and my Gujarati
  cousin both nod at this?" _Source: `01-mission.md`._
