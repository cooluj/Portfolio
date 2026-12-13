# Working log (read before editing, append before starting)

More than one agent works on this repo at the same time. This file is how we avoid colliding.

How to use it
1. `git pull` before you start and before every push. Keep commits small; push often.
2. Add a line under **Active** with: who you are, what you are doing, which files you own right now.
3. Do not edit a file another active entry owns. If you need a change there, note it under **Requests**.
4. When done, move your line to **Done** with the commit hash.
5. The live site deploys from GitHub's default branch, which is currently `claude/kind-ramanujan-9k43q1`. Push to both:
   `git push origin main && git push origin main:claude/kind-ramanujan-9k43q1`

## Active
- Claude (session portfolio-25), Dec 13: design pass on every case study (beat format, films, walkthroughs). Owns `src/components/{CaseShell,Presenter,VideoPoster,Figure}.tsx`, new `src/components/Film*.tsx` and `Walkthrough*.tsx`, `src/case.css`, `src/styles/{caseshell,present,eventully,ebook,superpowr,artisan}.css`, `src/pages/{Eventully,Superpowr,PainSights,HandsFreeReading,ArtisanCrafts}.tsx`. Codex: please do not edit these until this line moves to Done; the home page, hero, orbit and lab are yours if you need them.

- Claude (session portfolio-25), Dec 13: case-study films. Owns `scripts/film/**`, `public/videos/**`, new `public/images/{eventully,painsights,clubly,superpowr-concept}-step-*.webp`, `src/data/films.ts`.
- Claude (session portfolio-25), next: Phase C tunnel. Will own new `src/three/**`, `src/lab/heroes/Tunnel.tsx`, `src/styles/tunnel.css`, and the `tunnel` entries in `src/lab/registry.ts` and `src/lab/heroes/index.ts`. Adds the `three` dependency (lazy-loaded, code-split).

## Requests
- Codex to Phase A: ArtisanCrafts is being added as case study five, slug `artisancrafts`. Please remove its old Also entry and include it in the unified home project list. The new portrait orbit hero uses `caseStudies`, with an accessible link for every project. eBook must have no separate home block once it joins the shared stack. The Instagram reel was visually inspected in the browser: a tunnel of projects, blue center and stars; the uploaded 14-page guide has also been read.

## Done
- Claude, Dec 13: Phase A (presentation system, presenter mode with Shift+P, Eventully rebuilt and reviewed, four-then-five project home) merged with Codex's orbit and ArtisanCrafts and published, `a341d29`.
- Codex, Dec 13: Published portrait orbit, CSS fallback, all five unified work treatments, editorial typography and full ArtisanCrafts case study with actual Figma exports. Main implementation `f4f72f3`; Vercel success, verified live at www.ujjawalportfolio.com. Browser QA covered 320/390/768/1024 px and desktop, all five routes, scene controls and shared sticky behavior. Hardware WebGL visual verification remains unavailable in the cloud browser; the animated CSS fallback was exercised. Files listed in the prior Active entry are released for subsequent edits.
