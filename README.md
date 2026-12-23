# SAT Math v1.0

A lightweight, mobile-first, offline SAT Math companion. [Open the app](https://gazalied.github.io/sat-math/). All generated questions and lessons are original; no affiliation with Microsoft or College Board. Bluebook remains the official test simulator.

## Learning

- **grind**: one question immediately; unlimited locally seeded variants, multiple-choice and exact rational free response, feedback, worked solutions, skip and flag; mixed, targeted, foundation, and review modes.
- **learn**: concise explanations, formulas, examples and practice for all 19 skills in four domains (5/3/7/4).
- **review**: prioritizes flagged and incorrect work, fresh variants, weak skills, and spaced retrieval.
- **progress**: first-attempt accuracy, skill/domain coverage, median active response time, recent answers and weaknesses. Mastery requires repeated correct independent work, medium/hard evidence and at least 24 hours between correct attempts. It is not an official SAT score or calibration.
- Settings provides copy, CSV, JSON backup, merge import and theme. Local browser storage holds records and the current question; no login, backend, analytics or AI API required. Export a backup before clearing browser storage or switching devices. A first successful HTTPS load installs assets; updates keep learning history.

## Design research

Inspired by the sibling [Music app](https://github.com/gazalied/music-app): Segoe UI and bundled OFL-licensed Selawik, content-first large lightweight text, lowercase pivots, a restrained own teal accent, flat actions, contrast-aware light/dark palettes. No Microsoft branding or copied screens.

Primary historical references: Microsoft's [Windows Phone Metro navigation, panorama and pivot](https://learn.microsoft.com/en-us/archive/msdn-magazine/2011/december/windows-phone-how-to-translate-common-design-principles-to-the-windows-phone), [Windows Phone panorama control (8/8.1)](https://learn.microsoft.com/en-us/previous-versions/windows/apps/ff941269(v=vs.105)), [theme animations](https://learn.microsoft.com/en-us/windows/apps/design/motion/xaml-animation), and [directional page transitions](https://learn.microsoft.com/en-us/windows/apps/design/motion/page-transitions). Pivots are peers (directional slide, shared title); lessons drill into detail (short entrance), question changes use a lighter translation. Circular app-bar glyphs, touch-friendly rows and native scrolling recall Windows Phone 8.1. Modern adaptations: accessible labels/keyboard, reduced motion, dynamic safe areas, desktop columns, touch-friendly math input, verifiable data export and offline service worker.

Curriculum: [College Board formal content domains](https://satsuite.collegeboard.org/higher-ed-professionals/sat-validity/content-domains) and [Student Question Bank skill descriptions](https://satsuite.collegeboard.org/practice/student-question-bank/math). The 19 categories match the formal 5+3+7+4 taxonomy.

## Tests

Run from repo root:
```sh
node tests/engine.mjs
node tests/adaptive.mjs
node tests/integration.mjs
```
Engine validation covers 57,000 deterministic generated cases, 14,250 independent prompt-derived mathematical checks, multiple-choice uniqueness, exact fractions, and 3,000 diagrams across the 57 starter templates. The adaptive test verifies first attempts, coverage, error review, difficulty and spaced retests, import validation. The integration test checks the assets and cache manifest plus an end-to-end simulated study record. Question difficulty is a local three-level estimate; the initial 57 templates do not exhaust all SAT question forms or simulate official adaptive scoring. A broader template library and richer graph formats remain possible future work. Desktop live-browser QA verified opening a real question, entering a numeric answer, worked feedback, the following MCQ, curriculum navigation, statistics, Settings and service-worker readiness; fresh-launch app bar corrected following QA. Mobile physical-device QA remains unverified. Browser and PWA support vary, especially storage eviction and offline on iOS; back up records regularly.

## Source layout

- `dist/engine.mjs`: deterministic question generation and exact answer check.
- `dist/adaptive.mjs`: study state, priority and mastery; validates imported records.
- `dist/curriculum.mjs`: learning content.
- `dist/app.mjs`, `index.html`, `style.css`: responsive UI.
- `dist/sw.js`, `manifest.webmanifest`: offline PWA.

Font files are Selawik, licensed under SIL OFL 1.1 (see dist/fonts/LICENSE.txt).
