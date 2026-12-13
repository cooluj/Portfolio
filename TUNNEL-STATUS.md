# Tunnel galaxy rebuild: shared work in progress

Branch: `codex/tunnel-galaxy-rebuild`. This branch is deliberately separate from the live Vercel branch, `claude/kind-ramanujan-9k43q1`.

## User's accepted direction

- Keep the ambitious full tunnel galaxy as the primary homepage entrance.
- Follow the reel's sequence: outside the project ring, fly through the tunnel toward the character, then enter the curved gallery as the character turns and walks.
- The character must be a continuous human mesh with convincing anatomy, clothing and animation. The primitive-built character was explicitly rejected and removed. A generic figure is not a likeness of Ujjawal.
- Approved character direction: `assets/character/approved-character-front.png`, derived from Ujjawal's illustrated portrait. Wavy black hair, black short-sleeve shirt, pale flared trousers with purple patterned trim, white sneakers. This PNG is modeling input, not a completed 3D mesh.
- Smooth motion, fast first paint, a keyboard route through the same stops, reduced-motion behavior and a designed fallback belong inside this version. Do not make the tunnel optional to avoid those requirements.

## Current implementation

- `src/visuals/gallery/GalleryEngine.ts`: shared Three.js world/camera, 26 image planes, curved gallery, studio lighting, modeled project sculptures and scroll cues. Initial galaxy ring / fly-through choreography is being refined.
- `RiggedAvatar.ts`: loading, normalization and idle/walk skeletal blending infrastructure. The actual approved character mesh is not yet available at `public/models/human-guide.glb`; do not substitute or label a stock asset as the user.
- `CanvasGeometryRenderer.ts`: one-canvas CPU fallback for the same 3D geometry, replacing the expensive SVG DOM renderer. Performance and visual QA still required.
- `src/lab/heroes/Gallery.tsx`: overlay, navigation, same-path stop controls and fast portrait fallback in progress.
- `src/lab/work/Exhibit.tsx`: editorial project entrances, word-by-word scroll reading, held compositions and a real before/after slider. Integration QA still required.
- `public/images/gallery/`: 15 real project-screen thumbnails, about 193 KB total.

## Character reconstruction

The approved character image has been prepared for genuine image-to-3D reconstruction. The first upload timed out; a longer official-client timeout is being tried. No custom mesh or rig is claimed complete. The temporary primitive character and stock guide asset were removed from the preview path.

## Content priority before Monday

First five: five-study count; remove Superpowr research-plan placeholder participant counts; consistent ArtisanCrafts research claims; one honest Eventully status; Hands-Free Reading individual role and accessibility framing.

Current Home/data edits derive the count from `caseStudies.length`, include all five studies in `featured`, identify ArtisanCrafts' persona and hypotheses as unvalidated, use previously deployed / currently offline Eventully status, and remove an unverified month from PainSights. These edits require integration and live verification.

Follow-up: shared at-a-glance blocks, real Superpowr process work, PainSights ethics/timeline, consistent templates and spelling, card overlap/animation fixes, and intentional styling or links for the three supporting projects.

## Ownership

- Root Codex: engine, actual character reconstruction/rig, camera choreography, Home/shared facts, integration and publication.
- Codex `tunnel_access`: Gallery.tsx, gallery-access.css, lightweight first-paint/fallback assets; keyboard and reduced-motion semantics. No engine edits or publication.
- Codex `priority_evidence`: new ResearchPlanExcerpt component/CSS and a source-backed minimal content patch/audit; does not edit externally claimed case pages.
- External Claude `portfolio-25`: case-study design, films, walkthroughs and case templates as recorded in WORKING.md. Preserve its work and integrate factual corrections with the latest source.

## Gaps for collaborators

1. Approved-character 3D reconstruction quality and a clean skinned rig.
2. Outside-ring to tunnel to room camera choreography, reviewed in motion.
3. Performance profiling on actual WebGL hardware; the cloud browser disables WebGL. No smoothness claim based solely on a screenshot.
4. Evidence fixes applied to the final case pages, with no invented research/metrics/individual responsibilities.
5. Responsive, keyboard, reduced-motion and live-deployment verification.
