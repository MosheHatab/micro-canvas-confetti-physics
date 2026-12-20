---
"micro-canvas-confetti-physics": minor
---

Fixes and performance:

- Piece lifetimes (`ticks`, `duration`) now follow elapsed time, so bursts last as long on 120/144 Hz screens as on 60 Hz.
- Each burst keeps its own options: launching a new burst no longer changes the physics, trails or heat map of pieces already in flight, and each burst culls against its own origin.
- The canvas follows window resizes (including mobile URL-bar changes) mid-animation; before, pieces smeared outside the old area.
- `zIndex` from the latest call is applied (it was fixed by the first call).
- `confettiSequence(...).cancel()` now settles `promise`.
- At most 1500 pieces are on screen across all bursts; the oldest are dropped first.
- The render loop stops requesting frames when idle. Trails, drag, transforms and the debug heat map no longer allocate per piece per frame.
