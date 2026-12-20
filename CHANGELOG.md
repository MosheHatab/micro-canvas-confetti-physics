# Changelog

## 1.1.0

### Minor Changes

- 6aaf721: Fixes and performance:

  - Piece lifetimes (`ticks`, `duration`) now follow elapsed time, so bursts last as long on 120/144 Hz screens as on 60 Hz.
  - Each burst keeps its own options: launching a new burst no longer changes the physics, trails or heat map of pieces already in flight, and each burst culls against its own origin.
  - The canvas follows window resizes (including mobile URL-bar changes) mid-animation; before, pieces smeared outside the old area.
  - `zIndex` from the latest call is applied (it was fixed by the first call).
  - `confettiSequence(...).cancel()` now settles `promise`.
  - At most 1500 pieces are on screen across all bursts; the oldest are dropped first.
  - The render loop stops requesting frames when idle. Trails, drag, transforms and the debug heat map no longer allocate per piece per frame.

## 1.0.0

### Major Changes

- First stable public release on npm: [`micro-canvas-confetti-physics@1.0.0`](https://www.npmjs.com/package/micro-canvas-confetti-physics)
- Confetti-first public API: `confetti()`, `confetti.promise()`, presets, `duration` / `scalar` / `decay`, `burstRadius`, trails, `confetti.snapshot()`, `confettiSequence()`
- Zero-dependency ESM + CJS builds with TypeScript types and `./physics` subpath
- Live demo + TypeDoc API docs on GitHub Pages

### Notes

- Local `npm run publish:safe` disables provenance (OIDC provenance is for CI Trusted Publishing)
- Future versions: add a changeset → merge → Version Packages PR, or configure npm Trusted Publisher for `release.yml`

## 0.2.0

### Minor Changes

- Pages deploy ships TypeDoc under `/api/` via `npm run build:pages`
- Lighthouse CI workflow against the built Pages site
- Experimental v1+ modules under `src/planned/` (worker physics, OffscreenCanvas, spatial hash) — not in public API
- Confetti-native options: `duration`, `scalar`, `decay`, `trails`, `trailLength`, `createParticle`
- `burstRadius` — max travel distance from burst origin; pieces fade naturally when they cross it
- `spark` preset — micro 8-piece burst that ends in ~1s (default 80px reach)
- `confetti.snapshot()`, `confettiSequence()`, velocity heatmap debug
- IIFE CDN build (`npm run build:iife`), TypeDoc (`npm run docs`)
- Demo redesign: preset cards, duration/reach controls, Fredoka/Nunito typography
- `ROADMAP.md` and `src/planned/` stubs for v1+ worker/offscreen APIs
- JSDoc on public functions across `src/` and `scripts/`

### Fixed

- Demo presets stay selected when burst settings are tweaked (preset + overrides merge)
- Reach radius no longer stacks all pieces on the boundary ring

## 0.1.0

### Minor Changes

- Initial release of micro-canvas-confetti-physics
- Zero-dependency canvas confetti with custom 2D physics (gravity, drag, 3D wobble)
- `confetti()` and `confetti.promise()` API
- Preset bursts: celebration, subtle, cannon
- `prefers-reduced-motion` support
- ESM + CJS dual exports with TypeScript types
- `./physics` subpath for framework-agnostic engine
