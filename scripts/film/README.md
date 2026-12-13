# Films

Case-study films are rendered, not screen-recorded. A scene is an HTML page that sets every
visual state as a pure function of time through `window.__render(t)`; the renderer seeks frame
by frame, screenshots and encodes. Footage inside a scene is always real: stills captured from the
running product, real Figma frames, or real captures. Never invent data in overlays.

- `stage.js`: browser runtime. Easing, `k(t, keys)` keyframes, `timeline`, the browser frame with
  camera moves (pan, zoom to a rect), crossfade and slide, cursor with click ripple, chapter label,
  ember progress hairline, title card, mono note.
- `director.js`: sequences stills inside one browser frame (`D.seg`, `D.move`, `D.click`), with a
  cursor anchored to page coordinates so it stays on target while the camera moves.
- `render.mjs`: renders a scene to `<out>.mp4` (1440x900), `<out>-960.mp4` and `<out>-poster.webp`.
- `sheet.mjs`: one frame per second of an mp4 as a contact sheet. Look at it before shipping.

## Re-render the Eventully film

```sh
# 1. Stills (needs the Eventully app on 127.0.0.1:5055 and no "Alex" account yet)
python -I scripts/film/eventully/reset_alex.py /home/user/cooluj/eventully-project/eventully.db
node scripts/film/eventully/capture.mjs --out /tmp/eventully-capture
node scripts/film/eventully/stills.mjs /tmp/eventully-capture   # WebP stills + boxes.js

# 2. Film and loop (fast checks first with --preview 12,20.5)
node scripts/film/render.mjs --scene scripts/film/eventully/film.html --out public/videos/eventully-film --duration 61.8 --poster 17.6
node scripts/film/render.mjs --scene scripts/film/eventully/loop.html --out public/videos/eventully-loop --duration 10 --poster 3
node scripts/film/sheet.mjs public/videos/eventully-film.mp4 /tmp/eventully-film-sheet.png
```

## Re-render the Superpowr film

Built only from captures and Figma frames already in `public/images/` (the live site is not reachable from here).

```sh
bash scripts/film/superpowr/prep.sh   # upscales the 450 px capture of the original homepage once
node scripts/film/render.mjs --scene scripts/film/superpowr/film.html --out public/videos/superpowr-film --duration 52.6 --poster 14
node scripts/film/render.mjs --scene scripts/film/superpowr/loop.html --out public/videos/superpowr-loop --duration 10 --poster 3.2
```

Budgets: desktop at most 8 MB, mobile at most 3 MB; `render.mjs` raises the crf one step at a time
until a file fits. Then update `src/data/films.ts` (durations, chapter times).

## Re-render the PainSights film

Everything inside the window is a real frame of the team's FigBuild 2026 Figma prototype
(`scripts/film/painsights/shots.js` lists them). Two extra frames, the flagged sample patient's profile and
report, come from the Figma file through `scripts/film/painsights/stills.sh`, which also makes
`painsights-scan-film.webp` (the laptop notch in `painsights-scan.webp` painted out; the UI is untouched).

```sh
node scripts/film/render.mjs --scene scripts/film/painsights/film.html --out public/videos/painsights-film --duration 51.6 --poster 31.25
node scripts/film/render.mjs --scene scripts/film/painsights/loop.html --out public/videos/painsights-loop --duration 10 --poster 2.6
node scripts/film/sheet.mjs public/videos/painsights-film.mp4 /tmp/painsights-film-sheet.png
```

## Re-render the Hands-free reading film

A motion explainer. The recorded test session is on YouTube and cannot be downloaded here, so the film
uses the team's three photos of the behavioral prototype (`public/images/ebook-*.webp`) and drawn
diagrams. All copy comes from `src/pages/HandsFreeReading.tsx`. `diagram.js` is the Wizard of Oz diagram
(reader, hidden teammate, projection) shared by the film and the loop.

```sh
node scripts/film/render.mjs --scene scripts/film/hands-free-reading/film.html --out public/videos/hands-free-reading-film --duration 44.6 --poster 15.8
node scripts/film/render.mjs --scene scripts/film/hands-free-reading/loop.html --out public/videos/hands-free-reading-loop --duration 10 --poster 2.2
node scripts/film/sheet.mjs public/videos/hands-free-reading-film.mp4 /tmp/hands-free-reading-film-sheet.png
```
