# Portfolio release · December 12, 2026 (Pacific)

Published at https://www.ujjawalportfolio.com/ from commit `f4f72f31836fa2afc25825877a8677ecd7326ca9`.

## What changed

- A stronger personal introduction with Ujjawal's real portrait at the center of an animated project globe. Five real HTML project links orbit the scene; pause, rotate and wireframe controls remain keyboard accessible.
- A lazy Three.js renderer with an animated CSS globe fallback when WebGL is unavailable. Reduced motion disables automatic rotation and pointer/scroll parallax. Animation pauses off screen and when the document is hidden.
- All ten work layouts share the same five-project collection. Hands-free reading and ArtisanCrafts now join the same sticky scroll stack as Eventully, Superpowr and PainSights. On narrow screens, cards remain in natural document flow and retain reveal animations.
- A complete ArtisanCrafts case study covering the course brief, design persona, discovery, trust, checkout, visual choices, trade-offs and proposed validation. Screens are actual Figma exports. Prototype data and untested hypotheses are explicitly identified.
- Larger case-study section headings, stronger work-card typography, improved image framing and responsive scene spacing.

## Verification

| Check | Observed result |
| --- | --- |
| Copy policy, strict TypeScript, Vite production build | Passed |
| All five case-study routes at a 320 px frame | No horizontal overflow; no broken loaded images |
| Homepage at 320, 390, 768, 1024 px and desktop | Visually reviewed; overlap and narrow-title issues corrected |
| Orbit pause, rotation and wireframe | Operated successfully in CSS fallback |
| Mobile orbit clearance | All five cards clear the central portrait at the checked paused position |
| Live release | Vercel reported success; actual deployed asset names matched the production build |
| Live route and shared stack | New homepage and ArtisanCrafts opened; all five cards used sticky positioning on desktop, including eBook |

The cloud browser disables WebGL. The hardware renderer compiles and shares the same projection/interaction engine, but its rendered appearance was not visually exercised here. Reduced-motion handling was reviewed in source; no media emulation API was available. Vite reports a size warning for the lazy 3D chunk (about 131 KB gzip).

## Source evidence

ArtisanCrafts uses the capstone file `sHDOwDL5KibuqUGIvdLora`: homepage `47:7`, product detail `47:2076`, checkout `47:3782`, and the project summary `47:4472`. No participant counts, research results, conversion gains or launch claims were inferred from these designs.
