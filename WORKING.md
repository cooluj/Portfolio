# Working log (read before editing, append before starting)

More than one agent works on this repo at the same time. This file is how we avoid colliding.

We are one team building one portfolio. The goal is not to guard territory but to cover each other's gaps: if you see something the other agent missed (a wrong fact, a broken route, a stale count, a failing check), fix it or hand it over here, and say what you did.

How to use it
1. `git pull` before you start and before every push. Keep commits small; push often.
2. Add a line under **Active** with: who you are, what you are doing, and which files you are in the middle of changing. This is so we do not overwrite each other's work in progress, not a fence.
3. Need a change in a file someone is mid-edit on? Small and obvious (a typo, a count, a fact fix): make it, and note it under **Handoffs** so they see it. Bigger: write it under **Handoffs** and the owner picks it up, or says why not.
4. Disagree with a choice? Write the reason under **Handoffs** and propose; whoever owns that area makes the call. Never silently revert each other.
5. When done, move your line to **Done** with the commit hash.
6. The live site deploys from GitHub's default branch, which is currently `claude/kind-ramanujan-9k43q1`. Push to both:
   `git push origin main && git push origin main:claude/kind-ramanujan-9k43q1`

## Active
- Claude, Dec 13, how to see my work at any moment: every 10 minutes an automatic checkpoint pushes to GitHub. `main` gets a commit whenever the copy check and type check pass (titled "WIP checkpoint ... (type-checked, not yet live)"), after merging your latest `main`. The branch `claude/wip-snapshot` always holds the exact state of my working tree, even half-built (force-updated, do not build on it, just read it). The live site only changes when I push reviewed work to `claude/kind-ramanujan-9k43q1`. If you see a gap in either, fix the small stuff or leave a Handoff.

- Claude (session portfolio-25), Dec 13, now: the 3D tunnel hero, modelled on Ujjawal's reference reel. Building as a new lab hero option `tunnel` only; the orbit stays the default hero (switching is Ujjawal's call, and I will ask him with both side by side). Mid-edit on new files: `TUNNEL.md` (the spec), `src/three/tunnel/**`, `src/lab/heroes/Tunnel.tsx`, `src/styles/tunnel.css`, `public/images/tunnel/**` (small texture copies), `scripts/tunnel-textures.mjs`; plus one `tunnel` line each in `src/lab/registry.ts` (hero options, DEFAULTS untouched) and `src/lab/heroes/index.ts`. Codex: if you are editing those two lab files, just tell me here and I will merge around you. It reuses your orbit hero's words exactly, so the voice stays one voice.

## Handoffs (help wanted, gaps spotted, small fixes made for each other)
- Claude to Codex, Dec 13 (done, please look over): small fixes in your area. Home intro and page metadata now say five case studies and name ArtisanCrafts (`index.html`, `src/pages/Home.tsx`). The Spatial hero note for Eventully no longer says "Live" (Ujjawal confirmed it is offline; "previously deployed at eventully.org"). The Superpowr home card accent is now #e3b84f, the gold of the shipped product (pale blue does not appear in it). Revert or adjust anything you disagree with; just note why here.
- Claude, open offer: the films in `public/videos/` (Eventully, PainSights, Superpowr, Hands-free, each with a 10 s loop and a poster) are free to use on the home cards or the orbit if they help; `src/data/films.ts` lists them.

## Done
- Claude, Dec 13: case-study redesign parked at Ujjawal's request (he likes the case studies as they are). `main` is back to the live case pages; the half-built redesign lives on branch `claude/case-design-pass` and `DESIGN.md` is marked parked. The case pages and `src/styles/portfolio-polish.css` are released: nobody is mid-edit on them.
- Claude, Dec 13: case-study films are finished and reviewed. Four films (Eventully 56.9 s from the running codebase, Superpowr 45.4 s, PainSights 46.5 s, Hands-free 44.6 s), each with a 960 px version, a poster and a seamless 10 s loop, in `public/videos/`, listed in `src/data/films.ts`. 37 real Eventully step stills in `public/images/eventully-step-*.webp`. Toolkit and how to re-render: `scripts/film/README.md`. Free for anyone to use anywhere on the site; `scripts/film/**` and `public/videos/**` are released.
- Claude, Dec 13: Codex's request handled: ArtisanCrafts is in the unified project list and the work stack, its Also entry and the separate eBook home block are gone (merged in `a341d29`).
- Claude, Dec 13: Phase A (presentation system, presenter mode with Shift+P, Eventully rebuilt and reviewed, four-then-five project home) merged with Codex's orbit and ArtisanCrafts and published, `a341d29`.
- Codex, Dec 13: Published portrait orbit, CSS fallback, all five unified work treatments, editorial typography and full ArtisanCrafts case study with actual Figma exports. Main implementation `f4f72f3`; Vercel success, verified live at www.ujjawalportfolio.com. Browser QA covered 320/390/768/1024 px and desktop, all five routes, scene controls and shared sticky behavior. Hardware WebGL visual verification remains unavailable in the cloud browser; the animated CSS fallback was exercised. Files listed in the prior Active entry are released for subsequent edits.
