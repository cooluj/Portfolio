# Ujjawal Agrawal · Portfolio

React + Vite + TypeScript, plain CSS on design tokens. Home, five case studies, and a design lab.

```
npm install
npm run dev          # local
npm run build        # copy check (no em dashes, banned phrases), typecheck, build
node scripts/lab-list.mjs   # regenerate LAB.md from the lab registry
```

- `/` home: hero, selected work, about, tools, timeline, contact
- `/work/eventully`, `/work/superpowr`, `/work/painsights`, `/work/hands-free-reading`, `/work/artisancrafts`
- `/lab` the design lab: every exploration of the site, numbered, switchable live

## The design lab

Every axis of the site is a dimension in `src/lab/registry.ts`: typography, colour, surface, hero, work layout,
page transition, scroll reveal, image treatment, cursor, structure, voice, case study layout, and stackable features.
The chosen option is written on `<html>` as `data-l-<dimension>="<id>"` (the default writes nothing), so each option
is a CSS block in `src/styles/lab/<dimension>.css` or a component in `src/lab/`. Selections persist in
localStorage and can be shared as `?lab=type:fraunces,theme:paper`. Press `L` on any page to open the panel.
The full numbered list is in [LAB.md](LAB.md).

To make an option the default, change `DEFAULTS` in `src/lab/registry.ts`.

The default portrait orbit is a lazy-loaded Three.js scene. When WebGL is unavailable, the same projected HTML project links and controls run over a CSS globe. Reduced motion disables automatic rotation and pointer/scroll parallax. The original spatial globe remains selectable in the lab. All work treatments share `src/data/portfolio.ts`, which follows the canonical case-study order.

Hosted on Vercel at https://ujjawalportfolio.com, deployed from this repository's default branch on every push
(`vercel.json` holds the SPA rewrite and cache headers). The old GitHub Pages address redirects here from `docs/`.

## Provenance

What each figure on the site is. Captures are screenshots of the real thing; mocks are built in JSX and CSS and say so in their caption.

- Eventully landing page and club directory (`eventully-landing.webp`, `eventully-directory.webp`): captures from a local run of the Eventully codebase.
- Eventully earlier design (`eventully-earlier.webp`): capture of the July 2026 rebuild, from the project's git history.
- Clubly preference survey and recommendation detail (`clubly-survey.webp`, `clubly-match.webp`): exports of high-fidelity Figma design explorations, not production interfaces. The recommendation score is prototype content.
- Eventully matching visualization: maximum scoring contributions verified against `matching.py` at Eventully-Project commit `3dd9465907fd303cacdb7e6a88d4377963e24ff3` (55 category points, up to 35 major points, 10 commitment points). Scores are heuristics, not probabilities.
- Eventully version one search box: mock, built in JSX and CSS on the case page. The first prototype was never deployed.
- Eventully "two paths" diagram and version-one mock: in-page components, not captures.
- Superpowr landing page before (`superpowr-landing-before.webp`): capture from the Wayback Machine archive of superpowr.ai, April 2026.
- Superpowr landing page after and dark mode (`superpowr-landing-after.webp`, `superpowr-dark.webp`): captures of the live superpowr.ai.
- Superpowr research plan (`superpowr-research-plan.webp`): export of deliverable 01 from the Superpowr Figma file. Participant counts in it are placeholders.
- PainSights scan result and patient queue (`painsights-scan.webp`, `painsights-queue.webp`): captures from the Figma prototype.
- PainSights EEG prop and team photo (`painsights-eeg.webp`, `painsights-team.webp`): photos from FigBuild 2026.
- PainSights body map and caseload: in-page mocks with illustrative readings, labeled as such.
- Hands-free reading setup, simulated reading environment and ceiling projection (`ebook-control-setup.webp`, `ebook-reading-environment.webp`, `ebook-ceiling-projection.webp`): original project photos supplied by Ujjawal. The video and findings come from the supplied project write-up and transcript. Recognition was simulated by a hidden teammate in a Wizard of Oz study with three participants.
- Portrait and photos on the home page: photos of Ujjawal.
- ArtisanCrafts homepage, cover crop, product detail and checkout (`artisan-*.webp`): exports of the actual capstone Figma prototype. Its buyer persona, makers, ratings, prices and sourcing claims are illustrative. The case study distinguishes design hypotheses and proposed validation from observed results.
