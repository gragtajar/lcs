# ADR 013: The guide for visitors to India is a topic like the others

**Status:** Accepted
**Date:** 2026-12-16
**Relates to:** [ADR 006](./006-coming-soon-rendering.md) (coming-soon lessons), [ADR 011](./011-two-level-library.md) (two levels)

## Context

`/visitors/` was a placeholder outside the library: it listed what a guide for
visitors from abroad would cover, and was kept out of search engines. On
2026-12-14 the owner started writing it. The taxonomy now plans 64 lessons in
ten areas, and a daily task writes two a day. The first two, on tap water and
air quality, were published on 2026-12-15.

## Decision

- **The guide is a topic** (`NavCategory`, group `visitors`), read from
  `04-foreigners-to-india/visitors/lessons/`. Its lessons live at
  `/visitors/{lesson}/`. Everything built from the list of topics covers it
  without a special case: the homepage's counts and index, the sidebar,
  `/topics/`, the sitemaps, `llms.txt`, related links, share cards and
  structured data. The homepage's weekly rotation still features India's
  everyday topics only.
- **It closes the "In and around India" group** in every list of topics. A
  group of its own would hold one row with the group's own name.
- **Its page groups the lessons by area**, unlike other topic pages (ADR 011).
  In the taxonomy's order the first two lessons would sit below 52 still to
  come. Areas with something to read come first.
- **`/topics/` lists only its readable lessons**, and says how many more are
  being written.
- **Its coming-soon lessons stay out of the site's search** until they are
  published. Tried with them in, a search for "india" had 6 readable lessons
  in its first 20 results instead of 20, and "caste" found only a lesson that
  is not written yet. The few coming-soon lessons of other topics stay in.
- **"Up next" skips what cannot be read yet**, in the guide only: its lessons
  mostly point at ones still to come. Elsewhere it stays the first related
  lesson the author listed.
- **`/visitors/` is open to search engines**, now that it leads to lessons.
  Coming-soon lessons stay `noindex`, as everywhere.
- **It wears the brand teal** instead of an ink of its own. The ultramarine of
  its illustrations sits between the inks of air travel and online civic
  sense, too close to tell apart.

## Consequences

- A visitors lesson goes live like any other: `status: published`, a pull
  request, a deploy.
- As the guide fills up, the reasons for its own page and for the search rule
  fade. When few lessons are left to write, both can go.

## References

- `src/lib/content.ts` (`visitorsAreas`, `upNext`), `src/lib/topic-text.ts`
- `src/pages/visitors/index.astro`, `src/pages/[category]/[article].astro`,
  `src/pages/topics.astro`
