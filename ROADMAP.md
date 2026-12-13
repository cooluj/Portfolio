# Roadmap: make ujjawalportfolio.com unforgettable

Goal: anyone who opens the link, or watches Ujjawal present it in an interview, leaves certain they saw serious talent.
Order: content and presentability first, then visual craft, then the spectacular layer (the live 3D tunnel).
Every phase ships to the live site as it lands. Agents coordinate through `WORKING.md`.

---

## 0. Where the site is today (audit, Dec 13)

What works
- One coherent system: Schibsted Grotesk + IBM Plex Mono, a single ember accent, dark by default, sentence case.
- Four case studies with real artefacts: Eventully, Superpowr.ai, PainSights, Hands-free reading.
- Bespoke pieces nobody else has: the constellation hero, the Superpowr light/dark wipe, the PainSights body map, the design lab (116 variants, Shift+L).
- Clean engineering: zero console errors, zero overflow at 390 / 1440, every route verified live.

What holds it back
1. **Case studies read like documents, not presentations.** At 1440 the body copy is 18px, the section titles are 13px mono labels in a side column, and most blocks are three dense paragraphs. Scrolling through it in an interview, the eye has nothing to land on and the presenter has nothing to read aloud.
2. **No 30-second version.** A recruiter or interviewer cannot get problem, role, decision and result without reading the whole page.
3. **Decisions are buried in prose.** The most valuable thing a designer can show (the options, the tension, the call) is never visualised.
4. **Inconsistent structure across the four studies.** Different section names, different rhythms, different evidence formats; Hands-free reading is bolted onto the home page outside the work stack and missing from the constellation.
5. **Presenting is unsupported.** Hover states, the lab button, the custom cursor and the footer note all compete with the story on a shared screen; there is no way to step through a case study beat by beat.
6. **The video placeholder flashes white** before the YouTube embed loads, and it loads a third party on page open.
7. **No signature moment beyond the hero.** The site is careful; it is not yet jaw-dropping.

---

## 1. Phase A: content and presentability (now)

### A1. One case-study format for all four studies
Every case study becomes the same sequence of beats, so the presenter builds rhythm and the reader always knows where they are:

| Beat | What it is | Presenter says |
|---|---|---|
| Cover | Title, one-line promise, role / team / timeline / tools, hero capture | "This is X. I was the Y." |
| At a glance | Four short cells: **Problem, My role, What I did, Result** | the 30-second version |
| 01 Context | One statement headline, two sentences, one visual | the problem, in plain words |
| 02 Research | Methods + 2 to 3 insight cards | what we learned and how |
| 03 The call | A **Decision** panel: the tension, the options considered, the one chosen and why | the decision that mattered |
| 04 Design | Large visuals with short annotations | what it looks like and why |
| 05 Build | What I wrote, how it works (where true) | the "designer who builds" proof |
| 06 Evidence | What we observed, each claim labelled qualitative or measured | did it work |
| 07 Outcome | Where it is now, earlier vs now | what shipped |
| Reflection | What I would do next | what I learned |

Rules for every beat
- Headline is a full sentence a presenter can say verbatim (36 to 56px). The mono number + kicker sits above it.
- Body: at most two short paragraphs, about 60 words, 20px on desktop.
- One visual per beat, large, captioned in one line.
- First person, spoken rhythm. No jargon the interviewer has to decode.
- Only facts already on the site or in the resume. Unknowns are left out, never invented. No em dashes.

### A2. Presenter mode (the interview feature)
- A **Present** button in every case-study header, and Shift+P anywhere on a case study.
- In presenter mode: type scales up, the lab button, custom cursor, footer note and hover-only chrome hide; each beat fills the screen and snaps into place; Arrow keys, Space and Page Down move beat by beat; a quiet progress line shows `Eventully · 03 / 09 · The call`; Esc exits.
- Persists while moving between case studies, so a whole interview runs in it.
- Reduced motion: no smooth scroll, instant jumps.

### A3. Rewrite the four case studies into the format
- **Eventully** (the one presented in interviews) is the reference: problem from personal experience; research (survey, about 30 student interviews, about 30 officers); the call (AI-first prompt vs structured discovery, with why); Clubly design; the explainable matcher (55 / 35 / 10); two paths into one directory; officer tools and the architecture; usability testing with 20+ students; outcome.
- **Superpowr.ai**: two drop-offs, the question that drove research, the rebuild, before/after landing page, the theme switch as live proof of the light/dark work, outcome without invented metrics.
- **PainSights**: the reframe (pain is only self-reported), the speculative leap, designing for the clinician, the workflow, team and role.
- **Hands-free reading**: the comfort question, Wizard of Oz method, two inputs with two jobs, findings with honest mixed results, next iteration.

### A4. Home page tells one story
- Hands-free reading joins the work stack as the fourth project (no separate block) and the constellation gains its node and themes.
- Section copy tightened; nothing on the home page that a presenter would skip.

### A5b. A fifth case study: Headliner (research that became a product)
- Source: `cooluj/hcde-410-final` (the Spotify affinity vs popularity audit: personal affinity found 4 of 8 attended artists in its top 10, precision@10 0.40 vs 0.10 for global popularity; 3 of 8 attended artists missing from the 1.1M-artist popularity dataset) and `cooluj/headliner` (HCDE 438: React + Vite, Spotify PKCE sign-in, Firestore, demo data fallback, Seattle shows, concert history).
- Story: the audit showed popularity misses the small-venue shows people actually attend; Headliner is the product that follows from it. Filmed from the running app in demo mode. Facts only from the two READMEs and the code, including the honest AI-use note and what was stubbed.

### A5. Video and media
- YouTube becomes a click-to-play poster (no white flash, no third-party request until played).

---

## 2. Phase B: visual craft
- Case-study typography scale tuned for 1280 to 1920 screens and projectors; consistent figure frames (device chrome for product captures, paper for documents).
- Section transitions: a thin progress spine per case study; beat numbers that count as you scroll.
- Image audit: every capture crisp at 2x, consistent crops, no duplicate images within a page.
- Motion pass: entrance timing consistent, nothing that delays reading.

---

## 3. Phase C: the spectacular layer (live 3D tunnel)
Following the live-3D guide: one fixed canvas behind the story, geometry from code, scroll directs the camera, no video files.
- **Tunnel**: a scroll-driven flight through a tunnel of light and hairline rings; the four projects arrive as framed panels you pass through; the camera eases between cues pinned to page sections (frame by size, not distance, so phones and monitors match).
- Lit like a studio (PMREM environment from a softbox and two strip lights), one ember accent, bloom on glints only, film grain.
- Loaded lazily and code-split so the first paint stays light; adaptive quality (pixel ratio cap, fps fallback); static fallback for reduced motion and weak GPUs.
- Lands first as a lab option, becomes the default only once it beats the current hero on desktop and phone.
- Optional second use: a short warp transition when entering a case study.

---

## 4. Phase D: proof and polish loops
- Every phase: build, Playwright walk of every route at 390, 1440 and 1920, keyboard pass, reduced motion, live-domain check.
- Independent review panels (recruiter, design director, front-end lead, accessibility) after A and after C; fix everything verified.
- Talk track: a page-by-page script for a ten-minute interview walkthrough (`TALK-TRACK.md`).

---

## Open questions for Ujjawal (saved, not blocking)
- One true sentence on exactly what he coded at Superpowr (the resume says "ship approved Figma designs as production-ready front-end components with leadership"; the site uses that wording until told otherwise).
- Whether a capture of the old Superpowr testing flow exists.
- Whether eventully.org is live again (the site currently says "previously deployed").
- The Instagram reel could not be opened from the build environment; the PDF guide was used instead.
