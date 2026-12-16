---
name: Learn Civic Sense
description: A free reading library for civic sense in India.
colors:
  paper: '#fbfaf7'
  sheet: '#ffffff'
  sheet-alt: '#f2f0ec'
  ink: '#1b1a17'
  ink-secondary: '#57534b'
  ink-muted: '#706b65'
  hairline: '#e2dfda'
  primary: '#0e6e62'
  primary-hover: '#0a574d'
  primary-soft: '#e1efec'
  on-primary: '#ffffff'
  selection: '#cfe7e1'
  accent: '#a35304'
  accent-soft: '#f6e9db'
  warning: '#a35304'
  success: '#2e7d5b'
  on-status: '#ffffff'
  scrim: '#00000073'
  focus: '#0e6e62'
  logo-ink: '#232323'
  logo-paper: '#e8e8e7'
  dark-paper: '#171613'
  dark-sheet: '#22201d'
  dark-sheet-alt: '#2d2b27'
  dark-ink: '#eae7e3'
  dark-ink-secondary: '#b4b0aa'
  dark-ink-muted: '#96938c'
  dark-hairline: '#3a3833'
  dark-primary: '#6bb5a2'
  dark-primary-hover: '#7bc5b1'
  dark-primary-soft: '#173430'
  dark-on-primary: '#171613'
  dark-selection: '#2b4f48'
  dark-accent: '#e0a35c'
  dark-accent-soft: '#3a2c1b'
  dark-warning: '#e0a35c'
  dark-success: '#5bbe8c'
  dark-on-status: '#171613'
  dark-focus: '#6bb5a2'
  dark-logo-ink: '#e8e8e7'
  dark-logo-paper: '#232323'
typography:
  display:
    fontFamily: "Hind, 'Hind Fallback', system-ui, -apple-system, 'Segoe UI', roboto, sans-serif"
    fontSize: 'clamp(2.75rem, 1.6rem + 4vw, 4.25rem)'
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: '-0.03em'
  page-heading:
    fontFamily: "Hind, 'Hind Fallback', system-ui, sans-serif"
    fontSize: '2.5625rem'
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: '-0.022em'
  headline:
    fontFamily: "Hind, 'Hind Fallback', system-ui, sans-serif"
    fontSize: '2.0625rem'
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: '-0.022em'
  title:
    fontFamily: "Hind, 'Hind Fallback', system-ui, sans-serif"
    fontSize: '1.625rem'
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: '-0.012em'
  lede:
    fontFamily: "Hind, 'Hind Fallback', system-ui, sans-serif"
    fontSize: '1.3125rem'
    fontWeight: 400
    lineHeight: 1.5
  reading:
    fontFamily: "Hind, 'Hind Fallback', system-ui, sans-serif"
    fontSize: '1.125rem'
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Hind, 'Hind Fallback', system-ui, sans-serif"
    fontSize: '1.0625rem'
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Hind, 'Hind Fallback', system-ui, sans-serif"
    fontSize: '0.9375rem'
    fontWeight: 400
  meta:
    fontFamily: "Hind, 'Hind Fallback', system-ui, sans-serif"
    fontSize: '0.8125rem'
    fontWeight: 400
rounded:
  xs: '4px'
  sm: '6px'
  md: '10px'
  lg: '16px'
  full: '999px'
spacing:
  '1': '0.25rem'
  '2': '0.5rem'
  '3': '0.75rem'
  '4': '1rem'
  '5': '1.5rem'
  '6': '2rem'
  '7': '3rem'
  '8': '4rem'
components:
  topic-row:
    textColor: '{colors.ink}'
  coming-soon-chip:
    backgroundColor: '{colors.accent-soft}'
    textColor: '{colors.accent}'
    rounded: '{rounded.full}'
  search-field:
    backgroundColor: '{colors.sheet}'
    textColor: '{colors.ink}'
    rounded: '{rounded.md}'
  lesson-illustration:
    rounded: '{rounded.md}'
---

<!--
Recorded on 2026-12-12 from the code (src/styles/tokens.css, global.css and the
components) and the owner's design decisions from the redesign (Sept–Dec 2026),
without an interview. The tokens file is the source of truth: when a value
changes there, change it here. Dark values are listed as their own tokens
(dark-*); [data-theme='dark'] switches them. The 14 topic inks live only in
tokens.css (see Colors).
-->

# Design System: Learn Civic Sense

## Overview

A reading library, set like a quiet printed reference: one typeface for reading
and interface text, warm paper, ink in three strengths, hairline rules between rows, and
colour used for wayfinding rather than decoration. Pages lead with words; pictures are lesson
illustrations in one risograph style, never stock imagery or decoration.

The owner fixed the ground rules when the redesign began (2026-09-22): variance
5, motion 2, density 5 on the taste-skill dials; Hind as the only typeface; no
serif anywhere; no GSAP; per-topic accent colours; three real elevation levels.
No "Creative North Star" has been named.

**Key Characteristics:**

- One family (Hind) at four weights, each with a job.
- Hairline rows and side-heading sections instead of cards.
- Each topic has its own ink; the brand teal is everything else.
- Light, dark and system themes, equal in care.
- Built for phones and slow connections first.

## Colors

The palette is warm neutrals on one OKLCH hue, a teal brand colour, an amber
for "not yet" and "not right", and fourteen topic inks.

### Primary

- **Brand teal** (primary): links, focus rings, the feedback form's send
  button, icons that belong to no topic, and the tick on the chosen menu item.
  Its hover is one step deeper in light mode and one step lighter in dark mode.
- **Soft teal** (primary-soft): the 3px ring around a focused field, and the
  tint of quote blocks in lessons, and the tint wherever a topic tint would be
  but no topic applies (the TL;DR box, the Up next card, the sidebar's current
  row).
- **Selection** (selection): a pale teal of its own for selected text.

### Secondary

- **Amber** has two jobs. As accent it marks what cannot be read yet: the
  coming-soon chip, the Hindi entry in the language menu. As warning (the
  same colour) it marks what is not right: a wrong quiz answer, the feedback
  form's error box. It never marks a topic or decorates. The tick or cross on a
  success or warning fill uses on-status: white in light mode, near-black in
  dark, where the fills are light.
- **Scrim**: black at 45% dims the page behind the search panel, in both
  themes.
- **No raw colours outside tokens.css**: Stylelint fails a hex value, a
  colour name or a colour function anywhere else.

### Neutral

- **Paper** (the page), **sheet** (raised surfaces such as the mission block
  and menus) and **sheet-alt** (insets): three real steps, in both themes.
- **Ink** for text, **ink-secondary** for ledes and things not yet readable,
  **ink-muted** for metadata and counts. Every pairing meets WCAG AA on every
  surface it sits on.
- **Hairline** for the rules between rows and sections. (A table's header rule
  is ink-secondary, and a section reached by its link draws a 2px teal rule.)

### Named Rules

**The Topic Ink Rule.** Each of the 14 topics carries an ink and a soft tint
(`data-cluster` on any ancestor sets `--cluster-ink` and `--cluster-soft`; the
brand teal is the fallback, and the colour of the visitors guide, the 15th
topic). All 14 inks share one OKLCH lightness per theme and nearly one chroma
(Universal core's is lower), so no topic shouts louder than another. Every ink
is at least 4.6:1 on its soft tint, 5.1:1 on the page and the sheet, and 4.66:1
on sheet-alt. Use the ink for a topic's icon, its format word and its hover,
never for body text.

**The Amber Rule.** Amber means "not yet" or "not right". A finished, correct
thing is never amber.

## Typography

**Family:** Hind, self-hosted at 400, 500, 600 and 700 (Latin), with a metric-
matched fallback so the swap does not reflow. No serif and no second display
face: headings speak through weight 700, negative tracking and the scale. Only
keyboard hints and code use the system monospace.

### Hierarchy

- **Display** (homepage only, 44–68px): weight 700, tracking −0.03em: the
  site's one display moment.
- **Page heading** (41px): weight 700, leading 1.08, tracking −0.022em,
  balanced wrapping. Most pages clamp it to 32px on phones and lessons to
  28px; /search/ keeps 41px.
- **Headline** (33px): section headings (h2), same voice as the page heading.
- **Title** (26px, weight 600): side-heading block names and subheads.
- **Lede** (21px): the sentence under a heading, on the reading measure.
  Lesson-row titles use this size at weight 600.
- **Reading** (18px): lesson bodies and About, Privacy, Terms.
- **Body** (17px): interface text; topic and lesson index row titles at
  weight 500.
- **Label** (15px): most counts, facts lines (the homepage's at weight 500), a
  lesson's meta line and dates; the sidebar's topic rows at weight 500.
- **Meta** (13px): footer fine print, chips, tooltips and the sidebar's counts.

Above body, the role scale steps ×1.25 (21, 26, 33, 41, 52px); reading (18px)
is a step of its own for long prose. Body text sits on a measure of about 70
characters (54ch of Hind).

### Named Rules

**The No-Eyebrow Rule.** Nothing sits above a heading: no kicker, no
uppercase label, no phase badge. The heading carries its own weight.

**The Drawn-Arrow Rule.** Arrows and chevrons are SVG icons, never typed
glyphs: Hind's Latin subset has no "→", so a typed one renders in a fallback
face.

## Layout

- **Container**: 1200px wide with 16px side gutters on phones.
- **The 4/8 grid**: from 960px, a section's name sits on the left third and its
  content on the right two thirds (homepage clusters, /topics/, About, Privacy,
  Terms, /visitors/). Below 960px they stack.
- **Lesson page**: a reading column of 640px (40rem), with a 240px table of
  contents beside it from 1024px. Narrow pages (/search/, /feedback/) are
  760px wide.
- **Rhythm**: tight inside a group, generous between groups; more space above
  a heading than below it.
- **Breakpoints**: 559px (lesson rows switch to their phone layout), 640px
  (phones; the homepage's secondary lesson rows go side by side above it),
  768px (the topic index and the /topics/ jump list go to two columns), 960px
  (the side-heading grid), 1024px (the lesson's table of contents).
- **Targets**: rows and most controls are at least 44px tall. The top bar's
  buttons look smaller (38px theme and language buttons, a 35px search button
  on phones), but each takes taps across an invisible area of at least 44×44px
  that never overlaps its neighbour's.

### Named Rules

**The Hairline Rule.** Lists are rows separated by 1px hairlines, edge to edge
in their column, never boxed cards. A row is either wholly a link (title and
count together) or plainly not one.

## Elevation & Depth

Mostly flat: hierarchy comes from paper, sheet and hairlines. Three elevation
levels exist for things that float, each with an offset and a soft blur:

- **Level 1**: resting containers that need a lift (the search field).
- **Level 2**: raised or hovered things, menus.
- **Level 3**: overlays: the search panel, the topic drawer.

In light mode the shadows are tinted with the ink colour. In dark mode they
are pure black and each level adds a faint light ring, since shadows barely
show on a dark page.

## Shapes

Gently rounded, with smaller radii on smaller things: 4px for the focus
outline drawn around a list row; 6px for small controls (menu items, tooltips,
the "Show N more" button); 10px for fields, the send button and lesson
illustrations; 16px for the Up next card and the search panel; fully round for
chips and circular icon buttons (the theme button, the language button on
phones, share icons, quiz letters). Lesson illustrations are 16:9.

## Components

### Buttons

Few; actions are mostly links. The feedback form's send button is filled brand
teal with on-primary text (white in light mode, near-black in dark) and 10px
corners. Secondary buttons are hairline-bordered: "Show N more" on /search/
with 6px corners, "Send more feedback" with 10px. Every button moves 1px down
when pressed and shows the focus ring.

### Chips

The coming-soon chip: amber text on the amber tint, fully round, small. No
other chips: a lesson's format is a plain word in its topic's ink.

### Cards / Containers

No cards as page structure. Containers are side-heading sections between
hairlines; the mission block on the homepage sits on the sheet colour.

### Inputs / Fields

The search field: a hairline-bordered field on the sheet colour at level-1
elevation, 10px corners, with a magnifier that turns into a loading spinner
when a search is still running after 150ms. On focus its border turns teal
and a 3px soft-teal ring appears.

### Navigation

A sticky 60px top bar with a frosted backdrop (blur 8px, saturate 180%): the
logo and name, the search trigger, the language menu and the theme menu
(Light, Dark, System). Breadcrumbs lead back from topic and lesson pages,
/topics/, About, Privacy, Terms and /visitors/ (not from /search/, /feedback/
or the 404 page). The footer holds About, Feedback, Privacy and Terms.

### Lesson Row

A hairline row: the title (21px, weight 600), an excerpt, and "Format · N min
read", with the lesson's illustration on the right, up to 240px wide (16:9).
On phones (up to 559px) the title runs full width and the picture sits beside
the excerpt and meta line, 40% wide. Pictures load as the reader scrolls.
Until one arrives, its frame shows a blurred 24px preview of it, inlined in
the page (about 140 characters); so do the lesson page's picture and a
homepage topic's lead picture. Where there is no preview, the frame shows the
plain tint.

## Do's and Don'ts

### Do:

- Do give each topic's icon, format word and hover its own ink.
- Do keep lesson text on the reading measure, at the reading size.
- Do use hairline rows for lists, and make the whole row the link.
- Do design light, dark and system together, and check both.
- Do keep focus rings visible and targets at least 44px.

### Don't:

- Don't add a second typeface, a serif, or a display face.
- Don't put an eyebrow, kicker or badge above a heading.
- Don't box rows as cards, or style plain text so it looks tappable.
- Don't use amber for anything but "not yet" and "not right".
- Don't add motion libraries or decorative animation; respect reduced motion.
- Don't load anything from another site without updating the privacy page and
  the Content-Security-Policy.
