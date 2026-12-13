# Films

Case-study films are rendered, not screen-recorded. A scene is an HTML page that sets every
visual state as a pure function of time through `window.__render(t)`; the renderer seeks frame
by frame, screenshots and encodes. Footage inside a scene is always real: stills captured from the
running product, real Figma frames, or real captures. Never invent data in overlays.

- `stage.js`: browser runtime. Easing, `k(t, keys)` keyframes, `timeline`, the browser frame with
  camera moves (pan, zoom to a rect), slide, cursor with click ripple, chapter label,
  ember progress hairline, title card, mono note. The stage is flat #0a0a0a (a radial vignette banded
  after encoding). One title grammar for every film: `S.title` at 150 for openers and 128 for closers,
  with long names fitted to a cap width (`maxW`).
- `director.js`: sequences stills inside one browser frame (`D.seg`, `D.move`, `D.click`), with a
  cursor anchored to page coordinates so it stays on target while the camera moves. A state change
  on the same page is a hard cut timed to the click; a page change dips the viewport (not the chrome)
  through #121212 over 8 frames. Two stills are never double-exposed.

House rules the scenes follow: mono overlay text at least 15 px at 1440 (10 px in the 960 file); zoom
rects end on whitespace, never mid-word; no zoom centred on conflicting or placeholder content without
its disclosure on screen; chapter dips hold full black for at most 10 frames.
- `render.mjs`: renders a scene to `<out>.mp4` (1440x900), `<out>-960.mp4` and `<out>-poster.webp`.
- `sheet.mjs`: one frame per second of an mp4 as a contact sheet. Look at it before shipping.

## Re-render the Eventully film

```sh
# 1. Stills (needs the Eventully app on 127.0.0.1:5055 and no "Alex" account yet)
python -I scripts/film/eventully/reset_alex.py /home/user/cooluj/eventully-project/eventully.db
node scripts/film/eventully/capture.mjs --out /tmp/eventully-capture
node scripts/film/eventully/stills.mjs /tmp/eventully-capture   # WebP stills + boxes.js

# 2. Film and loop (fast checks first with --preview 12,20.5)
node scripts/film/render.mjs --scene scripts/film/eventully/film.html --out public/videos/eventully-film --duration 56.9 --poster 17.9 --workers 2 --crf 20 --crf-mobile 16 --max-mb 10 --max-mb-mobile 8  # 960 at about 940 kbps
# Tunnel pop-up loop: landing, matches, join, RSVP, dashboard; dips back into the landing at the wrap.
node scripts/film/render.mjs --scene scripts/film/eventully/loop.html --out public/videos/eventully-loop --duration 10 --poster 1.2 --workers 2 --crf 20 --crf-mobile 20 --max-mb 3 --max-mb-mobile 1.5
node scripts/film/sheet.mjs public/videos/eventully-film.mp4 /tmp/eventully-film-sheet.png
```

## Re-render the Superpowr film

Built only from captures and Figma frames already in `public/images/` (the live site is not reachable from here).
The original homepage capture is only 450 px wide, so it is shown as a card at about that size (540 to 600 px),
never blown up to fill the frame, and wipes to the redesign at full frame.

```sh
bash scripts/film/superpowr/prep.sh   # a bicubic 4x of the 450 px capture, used only as a smoother card source
node scripts/film/render.mjs --scene scripts/film/superpowr/film.html --out public/videos/superpowr-film --duration 45.4 --poster 11 --workers 2 --crf 19 --crf-mobile 15 --max-mb 9 --max-mb-mobile 6
node scripts/film/render.mjs --scene scripts/film/superpowr/loop.html --out public/videos/superpowr-loop --duration 10 --poster 0 --workers 2 --crf 18 --crf-mobile 17 --max-mb 3 --max-mb-mobile 1.6
```

Budgets: desktop at most 8 MB, mobile at most 3 MB, crf 21 to 24. `render.mjs` raises the crf one step at a
time up to 24 and fails loudly if a file still does not fit: then shorten the film or calm its camera.
Then update `src/data/films.ts` (durations, chapter times).

## Re-render the PainSights film

Everything inside the window is a real frame of the team's FigBuild 2026 Figma prototype
(`scripts/film/painsights/shots.js` lists them). Two extra frames, the flagged sample patient's profile and
report, come from the Figma file through `scripts/film/painsights/stills.sh`, which also makes
`painsights-scan-film.webp` (the laptop notch in `painsights-scan.webp` painted out; the UI is untouched).
The prototype's sample values differ between screens (the report is a template: a different age, condition and
pain level than the profile), so the film tells the prototype's flow rather than one patient's story, never
zooms onto those fields, and shows "Report template from the prototype; sample values differ from the profile"
during the report.

```sh
node scripts/film/render.mjs --scene scripts/film/painsights/film.html --out public/videos/painsights-film --duration 46.5 --poster 31.25 --workers 2 --crf 19 --crf-mobile 15 --max-mb 9 --max-mb-mobile 6  # 960 at about 940 kbps
# Tunnel pop-up loop: pain map, Generate report, the report, queue, profile, ready to scan; Start scan cuts to the first frame.
node scripts/film/render.mjs --scene scripts/film/painsights/loop.html --out public/videos/painsights-loop --duration 10 --poster 1.6 --workers 2 --crf 18 --crf-mobile 18 --max-mb 3 --max-mb-mobile 1.5
node scripts/film/sheet.mjs public/videos/painsights-film.mp4 /tmp/painsights-film-sheet.png
```

## Re-render the Hands-free reading film

A motion explainer. The recorded test session is on YouTube and cannot be downloaded here, so the film
uses the team's three photos of the behavioral prototype (`public/images/ebook-*.webp`) and drawn
diagrams. All copy comes from `src/pages/HandsFreeReading.tsx`. `diagram.js` is the Wizard of Oz diagram
(reader, hidden teammate, projection) used by the film; the loop is built from the three photos alone.

```sh
node scripts/film/render.mjs --scene scripts/film/hands-free-reading/film.html --out public/videos/hands-free-reading-film --duration 44.6 --poster 15.8 --workers 2 --crf 17 --crf-mobile 13 --max-mb 12 --max-mb-mobile 8  # 960 at about 920 kbps
# Tunnel pop-up loop: the projection, the reader's spot, the iPad tap, a whip to the projector lens, a pan along the covers (straddles the wrap).
node scripts/film/render.mjs --scene scripts/film/hands-free-reading/loop.html --out public/videos/hands-free-reading-loop --duration 10 --poster 8.75 --workers 2 --crf 20 --crf-mobile 20 --max-mb 3 --max-mb-mobile 1.5
node scripts/film/sheet.mjs public/videos/hands-free-reading-film.mp4 /tmp/hands-free-reading-film-sheet.png
```

## Render the ArtisanCrafts loop

A tunnel pop-up loop only (no case-page film). Built from the three actual Figma screens the case page already shows
(`public/images/artisan-home.webp`, `artisan-product.webp`, `artisan-checkout.webp`, 1280 px wide 1x exports): the
homepage hero, Featured Products and a click on the ceramic bowl; the product page's price, maker and Add to Cart, then
materials and craft process; the cart, checkout's steps and order summary. The wordmark click cuts back to the homepage at the wrap.

```sh
node scripts/film/render.mjs --scene scripts/film/artisancrafts/loop.html --out public/videos/artisancrafts-loop --duration 10 --poster 4.1 --workers 2 --crf 17 --crf-mobile 18 --max-mb 3 --max-mb-mobile 1.5
```
