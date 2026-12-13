> **Parked, Dec 13.** Ujjawal likes the case studies as they are on the live site, so this redesign is on hold and `main` keeps the live case pages. The half-built implementation (type scale, grid, presenter fit, FilmPlayer, Walkthrough, Eventully rebuild) is saved on branch `claude/case-design-pass`. Nothing here is binding until he asks to resume.

# Case-study design system (binding)

Scope: `/work/{eventully,superpowr,painsights,hands-free-reading,artisancrafts}`. The home page, hero, orbit, lab and Codex's home styles are out of scope.
This spec merges two proposals: "cinematic product storytelling" and "the feature" (editorial information design). The direction combines the two: **real product media on big stages, laid out on a strict editorial grid, and presented as one idea per screen.** Where the proposals disagreed, the decision and its reason are stated inline as **Resolved**.

What we are fixing (both audits, measured on the current build):
1. No page uses the films, loops or 47 step stills.
2. Presenter mode skips material that sits between stops, and continuation steps open mid-headline.
3. Three layout systems grew up in parallel (Beat, Block, and the `.case-summary` / `.case-decision` panels), so five studies read like three authors. The fix keeps the best of each: the beat structure, the summary panel's at-a-glance idea and the decision panel's chosen-option treatment.
4. ArtisanCrafts redefines `--ember`.
5. Supporting text is 13 to 17px grey, which nobody in an interview room can read.

## Principles

1. **The product is the hero.** Each scene has one real medium (film, loop, capture, photo, document) at the largest size its pixels allow.
2. **One stop, one screen, one idea.** Each presenter stop fits 1440x900 and 1920x1080 with no inner scrolling, by construction.
3. **Headlines are spoken.** Ujjawal reads every headline aloud as written. Everything else is a lead or a caption.
4. **One meaning per color.** Ember means "the call, the evidence, where you are", and it means that on all five pages.
5. **Honesty travels with the media.** Every source and caveat sits in the caption's source tag, next to the thing it qualifies.
6. **Motion explains or it goes.** Motion is allowed only for change: step to step, before to after, scan to result.

---

## 1. Color

**Resolved: meaning stays ember, and identity is the product's tint, used sparingly.** The interviewer learns "ember = chosen / evidence / active" on the first study and reads the other four instantly ("the feature"). The products' own colors already arrive in the captures and films, so tinting kickers or decisions would add a second, competing code. Each study still gets its own world, but only through low-chroma surfaces and small marks ("cinematic").

| Token (on `.cs`) | Value | Contrast on #0a0a0a | Role |
|---|---|---|---|
| `--bg` | #0a0a0a | | page |
| `--fg` | #fafafa | 18.97 | headlines, figures |
| `--fg-2` | #d4d4d4 | 13.36 | leads, glance values |
| `--muted` | #a1a1a1 | 7.66 | body, captions |
| `--faint` | #8a8a8a | 5.73 | mono labels at 12px and up only; nothing dimmer is text |
| `--rule` | rgba(255,255,255,0.12) | | hairlines |
| `--rule-strong` | rgba(250,250,250,0.9) | | 1px rule that opens a table, decision or figure |
| `--data-base` | #3a3a3a | | tracks, unhighlighted bars |
| `--data-alt` | rgba(250,250,250,0.7) | | the road not taken |
| `--ember` | #ff6b35 (light mode #c2410c, 4.66 on #f4f3ef) | 6.98 | meaning |
| `--case` | per study, below | at least 8.9 | identity |
| `--case-stage` | `color-mix(in srgb, var(--case) 6%, #0a0a0a)` | | flat stage behind the cover medium and the film only |

Set `data-case="<slug>"` on `<article class="cs">`:

| Study | `--case` | Source |
|---|---|---|
| eventully | #b8a3e8 | product violet #7453fd, lightened |
| superpowr | #e3b84f (light mode #7d5b10) | the shipped gold (see `superpowr-dark.webp`) |
| painsights | #f3a59c | the prototype's pain glow |
| hands-free-reading | #d9b78f | lamplight sand, kept away from ember |
| artisancrafts | #adc9aa | product sage #91a18b, lightened |

**Superpowr is gold.** Codex's home cards gave each project its own accent, which is the idea this table builds on. For Superpowr the shipped product is gold (see `superpowr-dark.webp`), so the case page (this table) and the home card both use #e3b84f; Claude made that one-line change on the home card and logged it in `WORKING.md` for Codex to look over. The home count now reads five.

**Ember appears only here:**
1. The beat number in the kicker.
2. The chosen option: 3px top rule, the "Chosen" tag and its check.
3. The "Because" label.
4. One highlighted mark per figure (one bar, one row, one figure).
5. The active step tick in a walkthrough, and the active chapter fill in the film player.
6. The presenter progress track, the Present button dot, and the play button on hover and focus.
7. Link underline on hover and focus. At rest the underline is `--faint`.

Ember budget: one ember group per stop, about 2% of the viewport at most. Never on display text over 32px, except the single highlighted T8 figure.

**`--case` appears only here:**
1. A 24x3px identity bar before the cover kicker.
2. `--case-stage` behind the cover medium and the film.
3. The presenter bar's 6px title dot.
4. The next-case row: 3px top rule and title underline on hover, in the *next* study's tint.

`--case` never colors text, kickers, decisions, charts, buttons or gradients. Delete `.artisan-case { --ember: #abc2a4 }` and `.artisan-kicker` color overrides.

## 2. Type

Two families. On case pages Schibsted Grotesk uses weights **400, 500 and 600** only; 700, 800 and 900 are retired. IBM Plex Mono uses 500. **Resolved:** fewer weights read more editorial, and they match the home cards more closely than 800 does.

- Numbers use `font-variant-numeric: tabular-nums lining-nums`.
- T0 to T3 and T10 use `text-wrap: balance`. T4 to T6 use `text-wrap: pretty`.
- Declare tokens at `.cs` specificity, so lab type options cannot override them on case pages.

**Presenter (resolved):** delete `html[data-present] { font-size: 112.5% }`. At `min-width: 1024px`, `html[data-present] .cs` redefines each token to its height-based presenter value, so type fits the frame by construction. Below 1024px the presenter keeps the scroll tokens.

| Tier | Use | Scroll clamp | px 390 / 1440 / 1920 | Wt | Tracking | LH | Measure | Presenter | px 900h / 1080h |
|---|---|---|---|---|---|---|---|---|---|
| T0 Cover | case title | `clamp(2.75rem, 0.8rem + 8vw, 10rem)` | 44 / 128 / 160 | 600 | -0.05em | 0.92 | 1 line | `clamp(4.5rem, 11vh, 8.5rem)` | 99 / 119 |
| T0L Cover, long | titles over 14 characters (Hands-free reading) | `clamp(2.75rem, 0.6rem + 6.2vw, 7.5rem)` | 44 / 99 / 120 | 600 | -0.05em | 0.92 | 1 line at 1024 and up | `clamp(3.5rem, 8.5vh, 6.5rem)` | 77 / 92 |
| T1 Statement | beat headline | `clamp(2.125rem, 1.521rem + 2.476vw, 4.5rem)` | 34 / 60 / 72 | 600 | -0.032em | 1.04 | 20ch | `clamp(2.5rem, 7.2vh, 5.25rem)` | 65 / 78 |
| T2 Panel | decision question, figure title, comparison pair | `clamp(1.625rem, 1.393rem + 0.952vw, 2.75rem)` | 26 / 36 / 41 | 600 | -0.02em | 1.12 | 30ch | `clamp(2rem, 4.4vh, 3.25rem)` | 40 / 48 |
| T3 Item | option, step, insight title | `clamp(1.25rem, 1.157rem + 0.381vw, 1.625rem)` | 20 / 24 / 26 | 600 | -0.012em | 1.25 | 32ch | `clamp(1.5rem, 3vh, 1.875rem)` | 27 / 30 |
| T4 Lead | lead, glance value, evidence claim; `--fg-2` | `clamp(1.1875rem, 1.095rem + 0.381vw, 1.5625rem)` | 19 / 23 / 25 | 400 | 0 | 1.45 | 44ch | `clamp(1.5rem, 3.1vh, 2rem)` | 28 / 32 |
| T5 Body | option notes, step text; `--muted` | `clamp(1.0625rem, 1.024rem + 0.095vw, 1.1875rem)` | 17 / 18 / 19 | 400 | 0 | 1.55 | 60ch | `clamp(1.125rem, 2.2vh, 1.375rem)` | 20 / 22 |
| T6 Caption | captions, notes; **sans**; `--muted` | `clamp(0.875rem, 0.85rem + 0.1vw, 0.9375rem)` | 14 / 15 / 15 | 400 | 0 | 1.45 | 64ch | `1.125rem` | 18 |
| T7 Mono | kicker, labels, source tags; uppercase | `0.75rem`, `0.8125rem` at 1920 and up | 12 / 12 / 13 | 500 | 0.14em | 1.3 | | `0.875rem` | 14 |
| T8 Figure | real numbers only | `clamp(3rem, 1rem + 5vw, 7rem)` | 48 / 88 / 112 | 600 | -0.04em | 0.95 | | `clamp(4.5rem, 10vh, 7rem)` | 90 / 108 |
| T9 Cover lede | the cover promise; `--fg-2` | `clamp(1.3125rem, 1.104rem + 0.857vw, 2.125rem)` | 21 / 30 / 34 | 400 | -0.01em | 1.3 | 28ch | `clamp(1.5rem, 3.6vh, 2.25rem)` | 32 / 36 |
| T10 Pull | Because, quotes, reflection | `clamp(1.625rem, 1.3rem + 1.333vw, 3rem)` | 26 / 40 / 46 | 500 | -0.025em | 1.15 | 26ch | `clamp(2rem, 5vh, 3.5rem)` | 45 / 54 |

These twelve are the only sizes inside `.cs`. Re-point `--t-statement`, `--t-panel` and `--t-item` in `caseshell.css`, and the `.cs-block > h2` and `.prose` sizes in `portfolio-polish.css`, to these tiers.

**Kicker:** `03` (ember) `·` (`--faint`) `The call` (`--muted`), all at T7. Nothing in a case study is smaller than 12px.

**Numbers:** write "1,231" with a comma. Prose says "about 30"; figures say "≈30".

## 3. Grid and spacing

| Viewport | Columns | Gap | Outer margin |
|---|---|---|---|
| under 768 | 4 | 16px | 20px (350px content at 390) |
| 768 to 1023 | 8 | 24px | 48px |
| 1024 to 1439 | 12 | 24px | 80px |
| 1440 and up | 12 | 32px | 96px; content max `96rem` (1536), centered |

Every row inside `.cs` is `display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); column-gap: var(--gap)`. Width comes from spans, never from a rem `max-width`.

| Span | Columns (12) | Width at 1440 / 1920 | Holds |
|---|---|---|---|
| `rail` | 1 to 2 | 181 / 229 | kicker in statements, row labels, "Because", chapter labels |
| `text` | 1 to 5 | 501 / 621 | headline and lead in a split scene |
| `head` | 3 to 10 | 811 / 1013 | headline in statement and exhibit-first scenes |
| `lead` | 3 to 8 | 608 / 754 | lead in a statement scene |
| `exhibit` | 6 to 12 | 715 / 882 | media in a split scene |
| `wide` | 3 to 12 | 1059 / 1307 | decisions, tables, figures |
| `full` | 1 to 12 | 1248 / 1536 | cover, films, comparison pairs |

At 8 columns every span is 1 to 8. At 4 columns every span is 1 to 4.

**Vertical rhythm.** All values sit on an 8px scale.

| Gap | 390 | 1440 | 1920 |
|---|---|---|---|
| Beat `padding-block: clamp(5rem, 3.51rem + 6.1vw, 10rem)` | 80 | 144 | 160 |
| Scene to scene inside a beat | 64 | 96 | 112 |
| Kicker to headline | 16 | 24 | 24 |
| Headline to lead (stacked) | 24 | 32 | 32 |
| Lead to exhibit | 48 | 64 | 64 |
| Exhibit to caption | 12 | 16 | 16 |
| Ruled list row | rule + 20 | rule + 24 | rule + 24 |

**Resolved:** no hairline between beats. Whitespace and the ember number separate beats. Rules belong to figures, tables and decisions.

## 4. Beats, scenes and builds

- A **beat** is a chapter (`03 · The call`).
- A beat holds 1 to 3 **scenes**.
- A scene is exactly one presenter stop.
- A scene with more than one exhibit uses **builds**: ArrowDown swaps the exhibit in place, and the headline does not move.

**Resolved:** these are the scene units from "cinematic" plus the in-place builds from "the feature". Together they retire block-by-block continuation reading in `Presenter.tsx` entirely, which removes the mid-headline cuts.

**Stops.** `STOPS = '.cs-head, .glance, .scene, .cs-reflect, .cs-next'`.
- Every direct child of `article.cs` is a stop, or a `.beat` whose children are all `.scene`.
- In development, log `console.warn` for anything else.
- Nothing may sit between stops. The BodyMap, `.artisan-cover`, `.case-summary`, `.ebook-cover`, `.ebook-summary` and `.theme-dock` move into scenes or are deleted.

**Builds.** `[data-build]` children of one `.builds` element.
- In presenter mode: each build crossfades over 240ms with `--expo`, at most 3 builds per scene (6 in a walkthrough), and the bar reads `Eventully · 03 / 08 · The call · 2/3`.
- In scroll mode, the same markup renders as a sticky walkthrough (section 6).

**Fit budget.** Usable height in presenter = `100svh - 56px bar - 48px top - 32px bottom`: **764px at 1440x900, 944px at 1920x1080**.
- The exhibit slot is at most `calc(100svh - 136px)` tall, minus the head row in exhibit-first scenes.
- A split scene's text column holds kicker 18 + 24 + a 4-line T1 (270) + 32 + a 6-line T4 (244) + 24 + a 2-line caption (52) = 664px, which fits.

| Scene type | Contains | Layout at 1100 and up | 390 |
|---|---|---|---|
| Statement | kicker, T1 headline, T4 lead, optional figure in `wide` | kicker in `rail` on the first baseline, headline `head`, lead `lead` | stacked |
| Split | kicker, headline, lead, one exhibit | text in `text`, exhibit in `exhibit`, centered on the text block | kicker, headline, lead, exhibit |
| Exhibit-first | kicker, one-line headline, one exhibit | headline `head`, exhibit `full` | stacked |
| Component | kicker + one Decision, glance, Evidence table or comparison pair | `wide` or `full` | stacked |

**Word limits:**

| Element | Limit |
|---|---|
| Headline | 12 words / 70 characters, a full spoken sentence |
| Lead | 40 words (30 in exhibit-first scenes), one paragraph |
| Build lead | 25 words; replaces the scene lead while the build shows |
| Decision option note | 22 words |
| Because | 35 words |
| Walkthrough step | 25 words |
| Evidence claim | 18 words |
| Caption | 20 words after the tag |
| Reflection | 30 words in T10 |
| Visible copy per stop, captions excluded | 80 words |

A second paragraph may appear only in scroll mode, at T5, marked `data-present-hide`.

**Split a scene when any of these is true:**
- it has 2 or more exhibits that are not a comparison pair (use builds)
- it has a component and a medium
- a list runs over 4 items or a table over 4 rows
- it fails the fit budget

Rewrite copy before splitting. Never separate a headline from its first exhibit.

**Stop targets:** Eventully 15 or fewer (19 today). Superpowr, PainSights and ArtisanCrafts 12 or fewer. Hands-free 11 or fewer.

## 5. Media

Every medium goes through one `<Figure kind>` and declares exactly one kind. Page-specific frames (`.artisan-screen`, `.artisan-browser`, `.ebook-setup`) and the grey `.cs-fig.fit` stage are deleted.

| Kind | For | Radius (under 768 / 768+) | Border | Background | Shadow | Chrome |
|---|---|---|---|---|---|---|
| `capture` | product screens, Figma frames | 8 / 12px | 1px rgba(255,255,255,0.12) | #111 (load only) | `0 24px 64px -24px rgba(0,0,0,0.7)` | none |
| `film` | films and loops | 8 / 12px | 1px rgba(255,255,255,0.12) | #000 | same | none (films carry their own) |
| `document` | research plan, PainSights report | 4px | none | its own paper | `0 30px 60px -30px rgba(0,0,0,0.8)` | crop window, see below |
| `photo` | headset, team, ceiling, setup, environment | 4px | none | none | none | none; `object-fit: cover` to 16:9, 3:2 or 4:5 |
| `figure` | coded charts, decisions, tables | 0 | 1px `--rule-strong` top rule and a T7 title | none | none | none |

**Resolved:** no fake browser bar. Both proposals drew one, but it repeats the caption's source tag, eats 28 to 32px of every presenter budget, and is the same template look as the `.artisan-browser` we are deleting. The source tag in the caption is the single label.

**Stage.** `.stage` sits only behind the cover medium and the film player.
- background `--case-stage`, flat
- radius 16px under 768, 24px from 768
- padding `clamp(1rem, 0.5rem + 2vw, 3rem)`

Photos, documents and in-beat captures never sit on a stage or a card.

**Captions.** Every medium gets one, below it and left-aligned to its edge: `[T7 TAG]` + two spaces + a T6 sentence.
- Tags come from a closed list: `LOCAL RUN`, `LIVE SITE`, `FIGMA PROTOTYPE`, `FIGMA CONCEPT`, `FIGMA`, `PHOTO`, `DOCUMENT`, `FILM`, `ILLUSTRATIVE`, `PROTOTYPE CONTENT`, `PERSONA`, `PROPOSED`.
- Keep existing honesty wording word for word, for example "Participant counts in it are placeholders." and "The score is prototype content, not a measured result."
- Long `.beat-note` paragraphs become caption tags.

**Tall media** (directory full 2880x5722, `artisan-home`, `artisan-product`, `artisan-checkout`, PainSights reports, Superpowr concept 01/06/07/08) are never shown at full height. They get a 16:10 crop window, `object-position: top`, with a 64px fade to `--bg` at the bottom and a T7 "View full page" button. The button opens a `<dialog>` lightbox: Esc closes it, and focus returns to the button. Inside a walkthrough the window pans instead (section 6).

**Heights:**
- Scroll mode: `min(72svh, 760px)`.
- Presenter: `calc(100svh - 136px)`.
- Wide-and-short captures (the Clubly match card) take their natural height at span width and are never letterboxed.

**Resolution caps.** Never display above 1.25x natural width:

| Image | Natural width | Max display width |
|---|---|---|
| `superpowr-landing-before` | 450 | 560 (so BeforeAfter lives in `exhibit`, capped at 560) |
| `painsights-team` | 365 | 300 |
| `painsights-eeg` | 660 | 520 |
| `ebook-reading-environment` | 472 | 320 |

The 2880px Eventully stills and `ebook-ceiling-projection` may go `full`. Films load `srcMobile` below 900px.

**Counts:**
- One medium visible per stop.
- A side-by-side pair only for a true comparison (before and after, earlier and now, two halves of one setup), at equal height.
- 3 or more media become a walkthrough.
- No image twice on a page.
- One autoplaying loop per page.
- One playing video on screen.

## 6. Film, loops and motion

**Motion tokens:** `--expo: cubic-bezier(0.16, 1, 0.3, 1)`; durations 200ms (state), 320ms (crossfade), 560ms (entrance), 700ms (count).

**Cover loop.** Uses `loops[slug]` for Eventully, Superpowr and PainSights. Hands-free keeps its photo on the cover and uses its loop in beat 02.
- Markup: `<video muted playsinline loop preload="metadata" poster width height>`, with `srcMobile` below 900px.
- It autoplays only when **all** of these hold:
  - not `prefersReducedMotion()`
  - not `navigator.connection?.saveData`
  - 25% or more of it is in view (IntersectionObserver)
- It pauses when it leaves the view and when `document.hidden`. Every observer and listener is removed on unmount.
- **Pause control:** always visible, a 44px-tall pill inside the frame, 12px from the bottom-right corner.
  - `rgba(10,10,10,0.72)` with a 1px rgba(255,255,255,0.3) border, no blur
  - a 14px icon plus the visible T7 label "Pause" or "Play"
  - `aria-pressed`; a 2px #fafafa focus ring at 2px offset
  - next in tab order after the cover facts
  - a user pause sticks: no auto-resume on re-entry, kept in `sessionStorage` (try/catch)
- Under reduced motion, the poster shows with the control reading "Play".
- **Resolved:** no scroll-linked scaling of the cover stage. It explains nothing.

**Film player, "The tour".** It is its own beat right after At a glance, with T2 heading "The 62-second tour" (from `duration`, rounded: 62, 53, 52, 45).
- **Resolved:** early, not after Outcome. A recruiter who never scrolls far still sees the product move, and in presenter mode it costs Ujjawal one ArrowDown to skip.
- Frame: `film` on a `.stage` in `full`, 16:10.
- `preload="none"`. Never autoplays. No volume control, because the films have no audio; the caption ends "No sound."
- Poster with a 72px play disc: `rgba(10,10,10,0.75)` with a #fafafa icon, turning ember with a #0a0a0a icon on hover and focus. Label "Play the tour, 1:02".
- **Control bar** sits *below* the frame (48px) so it never covers the product. It holds:
  - play/pause
  - a segmented chapter rail that doubles as the scrubber: one button per `chapters` entry, width proportional to its duration, 2px `--data-base` track filling `--fg`, the active segment filling ember
  - time `0:12 / 1:02` in T7 tabular
  - fullscreen
- Chapter labels (T7: `0:17 Matches`) sit under the segments at 1100 and up. Below that only the active one shows.
- Keys:
  - Space and Enter toggle when focus is in the player.
  - Left and Right seek 5s on the rail.
  - Home and End jump to the ends.
  - ArrowDown and PageDown are never captured. In presenter mode they advance and **pause** the film.
- At the end the film returns to the poster with "Replay".

**Walkthrough** (`<Walkthrough steps={stills[...]}>`, also the scroll form of builds).
- **At 1100 and up:**
  - Steps in columns 1 to 4. A sticky stage in columns 5 to 12 at `top: calc(50svh - stageH / 2)`, where `stageH = min(calc(100svh - 160px), colWidth8 / 1.6)`.
  - Each step is `min-height: 72svh` and holds a T7 counter `03 / 06`, a T3 name from `still.label`, and one T5 sentence that only restates what the still shows.
  - The active step is chosen by IntersectionObserver with `rootMargin: '-45% 0px -45% 0px'`. Stacked images crossfade over 320ms.
  - Inactive step text is `--faint`. The active step gets a 2px ember tick.
- **Below 1100:** each step shows its still inline, then its text, with no sticky.
- **Tall stills** pan `object-position-y` from 0% to 100% across the step, with `animation-timeline: view()` and a JS fallback from the same observer. Under reduced motion they stay at the top, with "View full page".
- **Accessibility:**
  - Steps are an `<ol>`, each focusable.
  - The inline images carry the manifest `alt`.
  - The sticky copy is `aria-hidden`.
- **Presenter:** each step is a build.
- **Limits:** 6 steps maximum, and one walkthrough per beat.

**Resolved: no pinned 200 to 300svh scroll scenes.** They cost reading time in scroll mode and three dead presses in presenter mode. Signature moments (section 7) are figures and builds.

**Entrances:**
- opacity 0 to 1 and `translateY(16px)` to 0 over 560ms, staggered 60ms (kicker, headline, lead, exhibit)
- fires once at 15% visibility
- **no blur filter** (remove `filter` from `.rv` on case routes)

**Cover:**
- the title rises as one line inside a mask over 640ms
- the lede follows at +120ms, the facts at +200ms, the medium at +280ms
- remove `SplitTitle` per-letter rise and the `Digit` rolling counter

**Counting and presenter:**
- T8 figures count up once over 700ms through `CountUp`. Final values show under reduced motion and in presenter mode.
- Presenter stop-to-stop scroll uses `--expo` over 520ms.
- Under reduced motion every change is instant.

## 7. Components and the five studies

**Cover.** Rows are numbered top to bottom.

At 1024 and up:
1. `← All work` on the left, Present on the right. The `kbd` hint shows only at 1024 and up.
2. Identity bar, then `CASE STUDY 01 / 05` in T7 `--faint`, static.
3. Title at T0 (T0L if over 14 characters) in `full`.
4. Columns 1 to 4 hold the T9 lede (up to 12 words) and a ruled fact list (T7 label over a T5 value, at most 4 rows). Columns 5 to 12 hold the medium on its stage, at 16:10.

At 1440x900 the medium runs from about y=360 to 873, so **the product is in the first screen**. A portrait medium (ArtisanCrafts) uses columns 8 to 12 at 4:5.

Presenter: title, lede and a 2x2 fact grid in columns 1 to 5, and the medium in columns 6 to 12.

At 390: title, lede, the medium, then a 2x2 fact grid.

**At a glance** (one component; replaces the `.glance` 2x2, `.case-summary` and `.ebook-summary`).
- A ruled table in `full`, headed "At a glance" in T7 with a `--rule-strong` line. Drop "The 30-second version".
- Optional figure strip above the rows: 2 to 4 T8 figures with T7 units, separated by 1px vertical rules.
- Four rows: Problem / My role / What I did / Result.
  - Each row has a T7 label in `rail` and a T4 value in columns 3 to 10.
  - The Result row puts its evidence tag in columns 11 to 12.
- One stop. It fills about 470px at 1440.

**Decision** (ruled, no card).
- T2 question in `head`. Options are columns in `wide`, split by 1px `--rule` with a centered T7 "or".
- The chosen column has a 3px ember top rule, "✓ Chosen" in ember and a `--fg` title. Unchosen titles are `--data-alt`.
- Optional `thumb`: a 16:10 still, 120px tall, above the option title.
- "Because": a T7 ember label in `rail`, then a T10 sentence in columns 3 to 10.

**Evidence table.** One T4 claim per row, with the tag in `rail`.

| Tag | Style |
|---|---|
| `Measured` | solid #fafafa pill with #0a0a0a text; nothing qualifies today |
| `Observed in testing` | 1px solid rgba(250,250,250,0.45) |
| `Founder-reported` / `Self-reported` | 1px dashed |
| `Prototype content` / `Illustrative` | 1px dotted, `--faint` text |

A one-line legend appears at the first use on a page.

**Comparison pair.** Two `full` halves at T2 or as two media at equal height. The favored side gets a 1px `--fg` top rule. No cards.

**Next case.** A `full` row:
- a 3px top rule in the next study's `--case`
- T7 "Next case study"
- the title at T1, with its underline in the next study's tint on hover and focus
- the next study's loop poster (ArtisanCrafts: its cover) at 16:10 in columns 8 to 12, in color, not grayscale

### Per study

Content comes only from the current page files, `src/data/*.ts`, CLAUDE.md and the resume. Every number below is already on the site.

**Eventully** (15 stops)

Cover:
- Loop `loops.eventully`.
- Facts: Founder, product designer and developer · June 2024 to now · Flask and Tailwind CSS · Previously deployed at eventully.org.

Glance:
- Figures: **1,231** UW organizations · **≈30** student interviews · **≈30** club officers · **20+** students in usability testing.

Beats:
- **Tour** `films.eventully` (7 chapters).
- **01 Context:** one statement scene with Discovery / Participation as its comparison figure.
- **02 Research:** statement with the three insights as 3 ruled T3/T5 columns, no cards.
- **03 The call:** Decision, then the **signature** as a separate scene.
- **04 Design:** Clubly walkthrough 03, 04, 05, 06, 08. Tag `FIGMA PROTOTYPE`; scores are prototype content.
- **05 Build:** 55 / 35 / 10 bar in `wide`. Labels as on the page: Category alignment, Major-related keywords, Commitment keywords. The 55 segment is ember. Build 2 is `step-10-matches`, with "Inspect the matching code".
- **06 Beyond discovery:** officer walkthrough 26, 28, 30, 32, 36, 37. The current insight cards become step copy. Architecture becomes a 3-row table build. The lead is cut to 40 words.
- **07 Evidence:** flow comparison pair, then the evidence table. The 47-word note becomes a caption tag.
- **08 Outcome:** `eventully-earlier` and `eventully-landing` as a pair.

Then Reflection (30 words or fewer) and Next.

**Signature, "Two ways to narrow 1,231".** A proportional bar figure in `wide`:

| Bar | Count | Share | Still |
|---|---|---|---|
| Directory | 1,231 | 100% | `step-20` |
| Guided preferences, one test profile | 408 | 33.1% | `step-10` |
| Search and filter, Arts/Creative + "design" | 21 | 1.7%, the ember bar | `step-23` |

Each bar label is a build showing its still. Caption, verbatim: `LOCAL RUN  Counts from a local run with a seeded directory and a test account; they show the two paths, not a measured effect.`

**Superpowr.ai** (11 stops)

Cover:
- Loop `loops.superpowr`.
- Facts: Product Design & Development Intern · June to September 2026 · Shipped to production at superpowr.ai.

Glance (built from current paragraphs):
- No figure strip.
- The Result row ends "The metrics are not mine to publish."

Beats:
- **Tour** `films.superpowr`.
- **01 Two drop-offs:** comparison pair, front door / main room.
- **02 The question:** split with the T10 pull "At which step does the ten-minute assessment promise stop being believed?" beside `superpowr-research-plan` as a `document` crop. Caption: participant counts are placeholders.
- **03 The rebuild:** split, approach lead (40 words or fewer) beside BeforeAfter in `exhibit`, capped at 560px. The handle is a 2px `--fg` line with a 36px `--fg` ring; delete the #ffe600 ring. Range input keyboard operable, 5% per arrow. Caption keeps "the old flow is not archived".
- **04 The concept:** walkthrough 02, 03, 04, 09, 10, tag `FIGMA CONCEPT`. The rail note reads that it is not the shipped site and that stats, quotes and names are placeholders.
- **05 Modes and access:** the **signature**.
- **06 Outcome:** statement, live link.

Then Reflection and Next.

**Signature, "Both modes shipped".** `superpowr-dark` as a capture in `exhibit`, and beside it two 56px pills, Dark and Light. They run the existing circular View Transition from the pressed button. This replaces `.theme-dock`.

**PainSights** (12 stops)

Cover:
- Loop `loops.painsights`. Caption keeps "prototype content".
- Facts: FigBuild 2026 · Ian Simmons, Aryan Taywade, Ujjawal Agrawal · Dashboard design and hi-fi Figma prototype; presented at FigBuild · Devpost, Prototype links.

Glance:
- No figure strip.

Beats:
- **Tour** `films.painsights`.
- **01 The reframe:** statement. The figure sets "sharp", "dull" and "a number out of ten" in T2 `--data-alt` against one T2 `--fg` line, the HMW.
- **02 The speculative leap:** split with `painsights-eeg` as a `photo`, 520px or less.
- **03 The scan:** the **signature**.
- **04 The call:** Decision with thumbs. Options: Simple pain map (still 06), Anatomy view (still 07), and Color-coded severity (still 05, chosen). Because: "in triage the reading has to land at a glance."
- **05 For the clinician:** comparison pair, patient / clinician. Then a 2-build split with stills 09 and 10.
- **06 Team:** `painsights-team` photo (300px or less) beside names and tools.

Then Reflection and Next.

**Signature, "The scan".** A walkthrough following the flagged sample patient: 01, 11, 04, 05, 12 (12 is a top crop).
- At 04 to 05, a 2px ember line sweeps the frame top to bottom over 700ms while 05 crossfades in.
- Under reduced motion there is no sweep, only a swap.
- Tag `FIGMA PROTOTYPE  One sample patient; names and readings are prototype content.`

**Resolved:** remove `BodyMap` and `Caseload` from this page. The real prototype frames now show the reading, and an illustration beside the real thing reads as filler.

**Hands-free reading** (11 stops)

Cover:
- `ebook-ceiling-projection` as a 16:9 `photo` on the stage. **Resolved:** no tilt effect.
- Title at T0L.
- Facts: HCDE studio, team behavioral prototype · Two weeks · Wizard of Oz, three participants · Original project page (link).

Glance:
- Figures **2** weeks · **3** participants · **2** input modes.
- **Resolved:** the role row is labelled **Team** and reads "Veronique Gunawan, Kaitlyn Liu and Ujjawal Agrawal". Ujjawal's individual role is not on record; ask him.

Beats:
- **Tour** `films['hands-free-reading']`, then the recorded session as `VideoPoster` (click to play, youtubeId `32cEmziZfrg`) as a build.
- **01 The need:** statement.
- **02 The illusion:** the **signature**.
- **03 Two inputs, two jobs:** comparison pair, voice / gesture.
- **04 Findings:** statement "Comfort was promising. Interest was mixed." The two quotes are T10 with their timestamp links. Then the evidence table with 3 rows.
- **05 Next iteration:** a 4-row ruled table, tag `PROPOSED`.

Then Reflection and Next.

**Signature, "What the reader saw / what was really happening".** Builds in `full`:
1. The ceiling projection, labelled `WHAT THE READER SAW`.
2. `ebook-control-setup` beside `ebook-reading-environment` (320px or less), labelled `WHAT WAS REALLY HAPPENING`, with a Reader / Hidden teammate / Projection strip.
3. `loops['hands-free-reading']`, this page's one autoplaying loop, with the same pause control.

**ArtisanCrafts** (11 stops, no film)

Cover:
- `artisan-cover` as a 4:5 capture, flat, with no tilt.
- Lede "A more human way to shop handmade."
- Facts: IBM UX Design capstone · 2026 · Interactive Figma prototype · Course concept, not a launched store.

Glance:
- The four `.case-summary` cells move into the shared component.
- No figures.

Beats:
- **01 The brief:** the three principles as 3 ruled columns.
- **02 The buyer:** T10 quote and lead. Tag `PERSONA`, keeping "fictional design persona".
- **03 Discovery:** walkthrough panning `artisan-home` past its three doorways, then the trade-off as a Decision.
- **04 Proof beside the product:** the **signature**.
- **05 Checkout:** a 5-step flow strip, then `artisan-checkout` in a crop window and the swatch strip.
- **06 Next questions:** 3 ruled rows and the prototype link.

Then Reflection and Next.

**Signature, "Proof beside the product".** `artisan-product` as a capture in `exhibit`, with 5 numbered markers: 1 Maker identity, 2 Materials, 3 Dimensions, 4 Craft process, 5 Shipping and returns cues.
- Each marker is a 24px circle with a 1px `--fg` ring and a T7 number, joined by a 1px `--rule-strong` leader to its label in `text`.
- Positions are stored as percentages of the image.
- In presenter mode each marker is a build that dims the others to 30%.
- The illustrative-content note stays word for word as a caption tag.

## 8. Remove

- **Shared:** `.cs-fig.fit` grey stage; `.cs-next-thumb` grayscale; `.beat` border-top; the glance subtitle and its `--fg` rule; `Digit`; `SplitTitle`; the `.rv` blur; the `.cs-meta` four-column bordered `dl`; `--lead-drop`; the 112.5% presenter bump; block-by-block reading in `Presenter.tsx`; `Block` and the `.cs-block` sticky-h2 layout once all five are on Beat; card fills on `.decision`, `.decision-opt`, `.insight`, `.ev-*` panels, `.paths`, `.who`, `.ebook-*` grids and `.artisan-persona`.
- **On `/work/*` below 768:** the floating LAB chip, hidden from case CSS without touching `src/lab/**`.
- **Eventully:** `.ev-methods` bordered `dl`; Insights card grids; vertical `.ev-system` cards; the static landing cover; the duplicate `eventully-landing`; the abstract two-paths diagram, which the signature replaces.
- **Superpowr:** `.theme-dock`; the 4-paragraph approach prose; "03 Design artifacts" (no visual); `.flowline` cards; inline flex in ThemeSwitch.
- **PainSights:** `BodyMap`; `Caseload`; the `.steps` table; `.who` cards; every inline `style={{}}`; the 22rem photo column.
- **Hands-free:** the YouTube `<iframe>`; `.ebook-nav`; `.ebook-video-link`; the duplicate "Open the video on YouTube"; `.ebook-findings` cards; `.ebook-iterations` chrome; the `.ebook-original` row (its link moves to the cover facts).
- **ArtisanCrafts:** `.artisan-cover` with its tilt and serif headline; `.case-summary` with its blue gradient tint; `.case-decision`; `.artisan-nav`; `.artisan-browser`; `.artisan-persona-mark`; `.artisan-principles` and `.artisan-validation` cards; `.artisan-note` (repeated 4 times); `.artisan-decision-pair`; `--ember: #abc2a4`.

## 9. Open questions for Ujjawal

- His individual role on Hands-free reading.
- One true sentence on what he coded at Superpowr.
- Whether a full-resolution capture of the original Superpowr homepage exists (only 450px today).
- Whether eventully.org is live again.

---

## Review checklist (score each page: pass / fail per line)

**Color**
1. Ember appears only in the 7 allowed places, at most one ember group per stop.
2. `--case` appears only as the identity bar, the stage, the presenter dot and the next-case rule; never on text, kickers or decisions.
3. No gradients, no glass or blur, no emoji or sparkle icons, no `--ember` override on the page.

**Type**

4. Every text size inside `.cs` maps to one of T0 to T10; nothing is below 12px; weights are only 400, 500 and 600.
5. Presenter mode has no root font bump; at 1440x900 a T1 headline measures about 65px and T4 about 28px.

**Grid**

6. Widths come from named spans. No horizontal overflow at 390, 1440 or 1920.
7. No hairline between beats. No card fills around options, insights or panels.

**Story and presenter**

8. Every headline is 12 words or fewer and reads aloud as a sentence. Every lead is 40 words or fewer.
9. Every direct child of `article.cs` is a stop. The dev warning is silent.
10. In presenter mode at 1440x900 and 1920x1080, every stop fits within `100svh - 56px` with no inner scrolling, and no step opens mid-headline.
11. Stop count is at or under the study's target, and builds show `n/m` in the bar.

**Media**

12. One medium per stop, except true comparison pairs.
13. Every medium has a caption with a tag from the closed list, and existing honesty wording is kept word for word.
14. No image is shown above 1.25x its natural width. No image repeats on the page. Tall media use a crop window or a pan.
15. The cover shows the product within the first 900px at 1440.

**Films and motion**

16. The film never autoplays. Its controls sit below the frame, chapters seek, and ArrowDown is never captured.
17. At most one autoplaying loop. It is muted, has a visible Pause control, pauses offscreen and on a hidden tab, and does not autoplay under reduced motion.
18. Under reduced motion: no autoplay, no sweep, instant crossfades, final numbers shown.
19. Entrances have no blur, no per-letter titles and no rolling digits.

**Accessibility and craft**

20. Every control is keyboard operable with a visible focus ring: play, pause, chapters, BeforeAfter, theme pills, View full page, markers, Present.
21. Every listener, observer and rAF is removed on unmount. Zero console errors on every route.
22. Every fact is traceable to CLAUDE.md, a page file, `src/data/*.ts` or the resume. No em dashes and no banned words. Sentence case.
