---
target: For visitors to India (/visitors/)
total_score: 18
max_score: 36
na_heuristics: 7
p0_count: 0
p1_count: 2
target_identity: "file:/Users/rajatg/Documents/Claude/Projects/civic sense/learncivicsense-website/src/pages/visitors/index.astro"
target_fingerprint: "sha256:3e555460e646fe84a87423ec9668556416ac2c267ff575fd8f495567978d6516"
target_path: /Users/rajatg/Documents/Claude/Projects/civic sense/learncivicsense-website/src/pages/visitors/index.astro
timestamp: 2026-12-11T21-23-56Z
slug: src-pages-visitors-index-astro
closed: true
---
Method: dual-agent (A: design review sub-agent · B: detector + browser evidence sub-agent)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | Status said three times (eyebrow, lede, amber note), only in roadmap terms ("Phase 4", "in design"); "nothing to read yet" never said plainly |
| 2 | Match System / Real World | 2 | Planning language in the hero: "reverse-direction module", "non-condescending", "Phase 4", "~6" |
| 3 | User Control and Freedom | 2 | One link in <main> (the Home crumb): no way back to /topics/, no way on |
| 4 | Consistency and Standards | 1 | Banned eyebrow, 64px icon tile, bordered card rows; h1 at x=152 vs crumb/h2 at x=72; h1 not clamped (41px on phones vs 32px on siblings); compass amber here, teal on /topics/ |
| 5 | Error Prevention | 3 | No inputs; rows look tappable and are not; phaseNote hardcodes "Phase 4" while the eyebrow reads the data |
| 6 | Recognition Rather Than Recall | 2 | Areas carry no link to the published topics that already cover the ground |
| 7 | Flexibility and Efficiency | n/a | A status surface with no task to speed up |
| 8 | Aesthetic and Minimalist Design | 2 | Three amber elements compete with the h1; ten boxed cards for two words and a count each |
| 9 | Error Recovery | 2 | The dead end is named but nothing to read meanwhile |
| 10 | Help and Documentation | 2 | Nothing explains the phase, invites suggestions, or says what exists already |
| **Total** | | **18/36** | **Acceptable, at the floor** |

## Design Specificity Verdict

**LLM assessment**: the pre-redesign template the rest of the site left behind. Tokens and type are right; structure matches no redesigned sibling (eyebrow, icon tile, card rows, no 4/8 grid, no facts line, roadmap language). It could be any SaaS "coming soon" roadmap with the names swapped.

**Deterministic scan**: 0 findings everywhere: static source and dist; real browser light 1280x800, 390x844, 768x1024; dark 1280x800 and 390x844. The issues are structural and verbal, which the detector does not judge. Two overlay hits were artefacts of the test method (an in-place theme switch mid-transition; the detector's own overlay glow on a second injection).

## Priority Issues

- **[P1] Dead end**: nothing to act on in <main>. Fix: a "Meanwhile" block with the library's India topics as links, and a way to suggest a lesson. (/impeccable onboard)
- **[P1] Copy for the team, status three times**: delete the eyebrow and the amber note, replace the taxonomy lede with the site's own sentence (the one /topics/ uses), stop passing the taxonomy description as meta/OG description. (/impeccable clarify)
- **[P2] Off-system structure**: rebuild on InfoLayout's grammar: crumb, h1 with the icon inline (topic page's .head-icon), lede on the measure, facts line, side-heading blocks on the 4/8 grid; "What the guide will cover" to keep the /topics/ link's promise. (/impeccable layout)
- **[P2] Rows look like buttons**: borderless hairline rows, unwritten areas in secondary text like coming-soon rows. (/impeccable distill)
- **[P2] Phone**: the tile takes its own row (h1 at y=245), counts wrap ("~10 lessons / planned"), 320px first screen is all hero. Fix: inline icon, clamped h1, nowrap counts. (/impeccable adapt)

## Persona Red Flags

Jordan (first-time foreign visitor): undefined "module", "Phase 4", "~6"; taps "Food and dining", nothing happens; nothing answers "what can I read before my trip?".
Sam (screen reader / keyboard): "Phase 4" read before the h1; "tilde 6 lessons planned"; one Tab from the crumb to the footer; the list has no accessible name.
Casey (mobile, from a shared link): first screen is tile, eyebrow, 41px h1, 5-line lede and a 2-line amber pill; no onward action in thumb reach.

## Minor Observations

Amber (status) doubles as the topic's identity. "Areas of focus" is corporate; the link promises "What the guide will cover". The 67-lesson total is never shown. visitors.phaseNote/areasHeading untranslated in bn, gu, ta, pa.

## Questions to Consider

- Should /visitors/ become a visitor-angled path through the 198 lessons that already exist?
- Do "Gender and social dynamics", "Class and economic dynamics" and "Religious and political sensitivity", listed with only a count, read as preparation or as warnings?
