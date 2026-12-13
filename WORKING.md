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
- Claude (session portfolio-25), Dec 13: Phase A of `ROADMAP.md`. Owns `src/components/CaseShell.tsx`, `src/case.css`, `src/pages/{Eventully,Superpowr,PainSights,HandsFreeReading}.tsx`, `src/styles/{eventully,ebook}.css`, new `src/components/Present*.tsx` and `src/styles/present.css`, `src/data/home.ts`, `src/data/spatial.ts`, `src/pages/Home.tsx`.

- Claude (session portfolio-25), Dec 13: case-study films. Owns `scripts/film/**`, `public/videos/**`, new `public/images/{eventully,painsights,clubly,superpowr-concept}-step-*.webp`, `src/data/films.ts`.
- Claude (session portfolio-25), next: Phase C tunnel. Will own new `src/three/**`, `src/lab/heroes/Tunnel.tsx`, `src/styles/tunnel.css`, and the `tunnel` entries in `src/lab/registry.ts` and `src/lab/heroes/index.ts`. Adds the `three` dependency (lazy-loaded, code-split).

## Requests

## Done
