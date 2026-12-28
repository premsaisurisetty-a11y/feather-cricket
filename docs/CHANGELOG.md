# Changelog

**Verification** · Phase 2 passed lint, strict type checking, 33 Vitest cases, 24 Playwright cases and the production build with a chunk-size warning.

## Unreleased · Phase 2 Batting and Physics

- Added an offline 120 Hz arcade drill with four scripted balls, 14 strokes, six timing grades, mirrored hands, aim, power and an optional timing bar.
- Added swept blade and wicket checks, spin, bounce, drag, rolling friction, contact labels, four/six detection, tracking, trails and hit pulses.
- Preserved camera inspection and fixed lost touch activation after a swipe. Added headless and production-browser regression coverage.
- Match rules, bowling controls and all later milestones remain scheduled separately.

## 0.1.0 · Phase 1 Core Engine

- Added strict TypeScript, modular Babylon.js WebGL2 rendering, a Vite static build, ESLint, Vitest and Playwright.
- Built a camera inspection scene for Feather Arena with instanced-looking seating batched into a shared stadium mesh, a marked strip and both wickets.
- Added three camera presets, drag, keyboard, swipe, pinch, wheel, reset, pause and an engine diagnostics panel.
- Added shared asset loading with cancellation, validation, retry, scene cleanup, background suspension and resize handling.
- Fixed accumulated timing error at frame boundaries and a WebKit readiness failure during shader compilation.

## Phase 0 · Design baseline

Captured the full studio brief, technical proposal, sequential roadmap, test strategy and rights decisions.
