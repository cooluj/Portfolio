# Ujjawal Agrawal's portfolio

Live at https://www.ujjawalportfolio.com (Vercel, deployed from this repo's default branch on every push).
Vite + React 18 + TypeScript + react-router 6, plain CSS on tokens. `three` is allowed for the 3D tunnel only, loaded with dynamic import so it stays out of the main bundle; no other new dependencies without asking.

## Rules that never change
- No em dashes anywhere (the build fails on U+2014). No "passionate", no "leverage". No emoji, sparkle icons, glassmorphism or purple-blue gradients. Sentence case.
- Never invent facts, numbers, quotes or dates about Ujjawal. Allowed facts come from the resume (`public/Ujjawal-Agrawal-Resume.pdf`), `src/data/*.ts` and `src/lab/copy.ts`. Anything unknown is left out or asked for.
- Typography is Schibsted Grotesk + IBM Plex Mono; one accent (`--ember`); dark by default.
- Everything keyboard operable with visible focus, reduced motion respected, no horizontal overflow at 390px, every listener and rAF cleaned up.
- Never touch any Superpowr repository. Everything lives here.

## Where things are
- Pages: `src/pages/{Home,Eventully,Superpowr,PainSights,Lab}.tsx`; shell: `src/components/{Layout,CaseShell}.tsx`.
- Data and copy: `src/data/home.ts` (featured, timeline, photos), `src/data/work.ts`, `src/data/spatial.ts`, `src/lab/copy.ts` (hero voices).
- Design lab: `src/lab/registry.ts` is the contract (dimensions, options, `DEFAULTS`). Each option is a CSS block in `src/styles/lab/<dimension>.css` or a component in `src/lab/heroes` / `src/lab/work` / `src/lab/features`. Selected options are written on `<html>` as `data-l-<dimension>`. `node scripts/lab-list.mjs` regenerates `LAB.md`. To change what visitors see, change `DEFAULTS`.
- Head and SEO: `index.html`, `src/components/useHead.ts`, `public/{robots.txt,sitemap.xml,og.png,favicon.svg}`.
- `docs/` is only a redirect from the old GitHub Pages address. `vercel.json` has the SPA rewrite and cache headers.

## Verify before pushing
`npm run build` (runs the copy check, tsc and vite). Then look at the real thing: `npx vite preview --port 4190` and Playwright from `/opt/node22/lib/node_modules/playwright` (contexts need `{ ignoreHTTPSErrors: true }` in the sandbox or web fonts will not load). Check every route at 1440 and 390 for errors and overflow, and the keyboard.

## Facts settled
- Email is `ujjawal-agrawal@outlook.com` everywhere (site and resume agree).
- Superpowr (confirmed by Ujjawal, Dec 13): he designed the redesign end to end and built it, shipping approved Figma designs as production-ready front-end components for the redesigned landing page and testing flow, working with leadership and engineering.
- Eventully is not live right now: keep "previously deployed at eventully.org". Footage comes from running the codebase (`cooluj/eventully-project`) locally.
- The 3D tunnel becomes the default home hero once it is reviewed; the constellation stays as a lab option.
- Metrics confirmed accurate by Ujjawal (Dec 13), label them founder-reported where the code cannot show them: Eventully served 2,000+ users, RSVPs and discovery for 200+ events, page load time cut 45% through query and asset optimization, ranks all 1,231 organizations in under 200 ms, 53 automated tests, role-based access across 3 user types with .edu-verified sign-up. Superpowr: 40+ production front-end components in React, TypeScript and Tailwind CSS, component duplication cut 35% through a reusable component system, 15+ features shipped through pull requests and code review. These replace the older "hundreds of students" line.
- No new uploads coming: build every film and animation from the repos, Figma files and captures already available.

- The 3D home hero is lit blue like the reference reel (Ujjawal, Dec 13: blue coloring, not orange): blue core, floor glow, rings and hero accents. The ember accent stays for the rest of the site.
- The character in the hero is Ujjawal himself, built from his approved image `assets/character/approved-character-front.png` (Ujjawal, Dec 13).
- Headliner and the HCDE 410 audit are parked for now (Ujjawal, Dec 13): do not add them to the site.

- Tunnel walls (Ujjawal, Dec 13, tested on his Mac at 6726a34: "that works, looks a lot better, keep it like that"): GIF loops from src/visuals/gallery/personalPanels.ts (66 entries) fill every slot of the opening mouth and three in four slots of each stretch, dealt four distinct loops per two-ring segment so every tile in view moves; case studies are the center pop-up windows. On laptops and desktops every loop in view plays as video (gifCap 999) and loops behind the camera pause; phones use the adaptive budget. Do not lower the desktop cap or change the dealing without his OK. A panel never shows as a black or blank square while loading.
- "Off the clock" lives only in its own section after "Tools and methods" (Ujjawal, said three times): nothing of it (teaser, link, chips) above #toolkit.
- Tunnel sound (Ujjawal, Dec 13): on by default, a bit quiet, no loud start; it starts at the first click or key press (browsers block sound before that) with a gentle fade-in; the bed is his own Roi (Videoclub) instrumental, slowed and reverbed, at public/audio/roi-instrumental-loop.m4a; a clear mute that is remembered.
- Spotify (Ujjawal, Dec 13): his top artists from the last four weeks, refreshed automatically (like Bumble's Spotify section in how it works, not in looks), shown inside Off the clock; his credentials stay server-side in Vercel env vars and his .env.local, never in the repo.

## Open questions only Ujjawal can answer
- Hands-free reading: his own role in the three-person team, and the HCDE course and quarter (pages keep neutral team wording until then). Were any participants recruited for motor or vision impairments (assumed no)?
- Superpowr: was any of the research plan run with candidates, or is it a plan only? Is there a WCAG audit or target level on record (pages say "worked to WCAG guidelines", no compliance claim)?
- Eventully: is "Earlier: the first full rebuild, July 2026" the right month? Is the work still ongoing while the public site is offline? (A free Render service named eventully still runs at eventully.onrender.com.)
- PainSights: did the FigBuild team run interviews or synthesis (the lab constellation links it to those methods)?
- Also entries: public links for Seattle Center, Pathfinder or Autonomous RC, if any.
- Canonical address: www.ujjawalportfolio.com (where it is served) or ujjawalportfolio.com (what index.html uses)?
- May the lab hero voices in src/lab/copy.ts be updated to past tense for Eventully and "built with engineering" for Superpowr?
- Whether the real old Superpowr testing flow exists as a capture (no upload coming; describe it in words).
