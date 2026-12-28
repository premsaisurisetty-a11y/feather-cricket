# Changelog

## Unreleased · Phase 4 Cricket Rules Engine

- Added a headless match controller, timed facts, physics evidence adapter, delivery decisions, innings and scorecards. Versioned five proposed competition presets and configurable tie-breaks.
- Added 41 headless cases covering decisions, lifecycle and deterministic replay, plus a standalone Node benchmark. Lint, strict typing, 96 headless cases, 32 browser cases and production build passed. The [progress report](PROGRESS.md) records the initial browser failure and isolated rerun.
- Preserved the complete design brief, practice modes and existing browser bundle. Owner approval remains open on [A3](KNOWN_ISSUES.md).

## Unreleased · Phase 3 Bowling System

- Added twelve seeded deliveries, a projected pitch target, power and release controls, configurable attributes and stamina, tracking cameras and a practice history.
- Extended the shared ball integrator with pre-bounce swing, bounce response and exact floor observations. Preserved scripted batting and its timing windows.
- Added 22 headless checks and two journeys on each browser project. Final verification passed lint, strict typing, 55 Vitest and 32 Playwright checks and the production build. See [evidence](PROGRESS.md).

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
