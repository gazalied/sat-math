# SAT Math v1.1

A lightweight, mobile-first, offline SAT Math companion. [Open the app](https://gazalied.github.io/sat-math/). All generated questions and lessons are original; no affiliation with Microsoft or College Board. Bluebook remains the official test simulator.

## v1.1 — Phone-only grinding

- Finger, stylus or mouse scratchpad, with undo/redo, whole-stroke eraser, undoable clear, responsive canvas and autosave per immutable question ID. Local JSON backups include scratchpads and only import missing drawings.
- Self-contained scientific calculator: order of operations, parentheses, exact rational arithmetic, decimals, powers, square/cube roots, logs, trig/inverse trigo (degrees/radians), factorial, constants and local history; use result in answer. Safe expression parser, no external API or dynamic code evaluation. A full graphing calculator is deferred: bundling third-party graphing engines would require licensing and offline verification; this version has independently generated question graphs and tables instead.
- Four pivots and compact bottom App Bar; handwriting and calculator are inline optional work surfaces. The ellipsis reveals flag, copy and one-step hints. Hint-assisted answers are separately recorded and never contribute to independent accuracy or mastery. 
- Native MathML for fractions, powers and simple radicals with styled focal equations and semantic data tables. Unsupported complex expressions remain selectable text.
- A 190-template library (57 original legacy templates + 133 new named reasoning families, 10 per skill), with independently validated parameter generation. The app uses local foundation/medium/hard levels, **not** official SAT difficulty calibration. Adaptive mixed remains the default; SAT-weighted mode rotates the official approximate 35/35/15/15 domain mix. 
- All historic v1 IDs reconstruct from the unchanged original engine. New v2 IDs encode immutable template IDs and seeds. Existing learning storage identifier is unchanged; records, flags, theme and in-flight questions persist. Import merges without deleting existing data; exact same question version+ID is deduplicated. LocalStorage remains deliberate for simplicity and immediate first paint; IndexedDB may improve large histories, but a risky migration was not necessary for this release. Export regularly because browser quota and eviction differ by device.

### Redesign rationale

The original Xbox Music 8.1 collection and now-playing screens differentiated content with typography, restrained color and visible App Bar actions rather than uniform cards. Calendar's week grid and Settings' grouped labels used clean alignment/density, and the calculator used a dark flat keypad with clear operations. Historical references reviewed: Microsoft [Metro principles](https://learn.microsoft.com/en-us/archive/msdn-magazine/2012/january/windows-phone-design-your-windows-phone-apps-to-sell), [Panorama/Pivot/App Bar](https://learn.microsoft.com/en-us/archive/msdn-magazine/2011/december/windows-phone-how-to-translate-common-design-principles-to-the-windows-phone), [App Bar overflow](https://learn.microsoft.com/en-us/previous-versions/windows/apps/ff626638(v=vs.105)), [Microsoft's Windows Phone 8.1 Calendar](https://blogs.windows.com/devices/2014/04/17/windows-phone-8-1-calendar/), and historical Xbox Music/Settings/calculator screenshots from Softpedia, Windows Central and All About Windows Phone (image search; article direct fetch limitations). Instead of reproducing a Microsoft proprietary screen, the app uses an original teal-tinted mathematical stage, emphasized active pivot, outline tool glyphs, direct choice feedback, horizontal touch-driven transitions, per-pivot scroll restoration, and responsive canvas. 
The official [SAT Math overview](https://satsuite.collegeboard.org/sat/whats-on-the-test/math/overview) permits calculator use throughout Math; the [domain proportions and skill descriptions](https://satsuite.collegeboard.org/practice/student-question-bank/math) inform the practice scope.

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
node tests/engine-v2.mjs
node tests/extra-algebra.mjs
node tests/extra-advanced.mjs
node tests/extra-psda.mjs
node tests/extra-geometry.mjs
node tests/calculator.mjs
node tests/scratchpad.mjs
```
Legacy validation covers 57,000 generated cases and 14,250 independent prompt-derived mathematical checks. v2 wrapper validation covers 190,000 cases (1,000 seeds per template), including 125,750 MCQ and 64,250 student-produced answers, 6,000 diagram and 7,000 table cases; version reconstruction, distinct answer choices and exact rational checks pass. Separate new-domain suites include 14,000 Algebra prompt-derived checks, 21,504 Advanced Math seeded checks, 49,000 PSDA structural trials (7,000 independent math checks), and 5,600 Geometry independent math checks. Calculator has 2,214 parser and numerical cases plus UI-state tests; scratchpad has nine automated groups. The adaptive test verifies first attempts, coverage, error review, difficulty and spaced retests, import validation. The integration test checks the assets and cache manifest plus an end-to-end simulated study record. Question difficulty is a local three-level estimate; even 190 families do not exhaust all SAT question forms or simulate official adaptive scoring. This release adds 133 named families; richer graph formats and psychometric difficulty calibration remain future work. v1.1 local headless Chromium QA passed at 320, 390 and 1440 CSS px, including actual emulated touch stroke/persistence, rotation, calculator input/result insertion, assisted stats, historical v1 question reload, offline navigation and both tools with networking disabled, and visual inspection of narrow fractions and tables. Physical mobile hardware remains unverified. The optional browser test is `CHROMIUM_PATH=/path/to/chromium node tests/browser-v11.cjs` with Playwright available, not a runtime dependency. Browser and PWA support vary, especially storage eviction and offline on iOS; back up records regularly.

## Source layout

- `dist/engine.mjs`: deterministic question generation and exact answer check.
- `dist/adaptive.mjs`: study state, priority and mastery; validates imported records.
- `dist/curriculum.mjs`: learning content.
- `dist/app.mjs`, `index.html`, `style.css`: responsive UI.
- `dist/sw.js`, `manifest.webmanifest`: offline PWA.

Font files are Selawik, licensed under SIL OFL 1.1 (see dist/fonts/LICENSE.txt).
