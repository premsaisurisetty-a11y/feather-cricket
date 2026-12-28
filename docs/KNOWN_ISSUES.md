# Decisions, risks and dependencies

## Phase 3 observations

- The practice solver uses arcade acceleration, a flat pitch, an enlarged visible ball and expanded wicket bounds. A physical hit has no official consequence. No opponent is present.
- The timing window is tick-based. Slow rendering can make it harder to see the centre. The guide assumes a perfect release. Late or fatigued deliveries may land outside the selectable area.
- Early landscape framing obscured the shortest target behind the controls. The revised overhead camera shares its projection constants with pitch input. Retain the target conversion and mobile drag tests.
- Browser results use software WebGL and emulated touch. Physical devices, sustained battery and GPU use, and long-session memory trends remain open under A7. The entry chunk still triggers Vite's size warning.

## Phase 2 observations

- **Resolved touch regression**. On Linux headed Chromium at 844 × 390 a swipe could suppress the next synthesized click. Four instrumented zoom attempts left distance at 15.70 despite pointer events. Handling touchend once for zoom and swing restored 13.51 in four repeats. Desktop and keyboard retain native clicks. Keep the original rotate/zoom journey.
- **Practice approximations**. The blade and wicket use expanded box volumes and the displayed ball is enlarged for visibility. Four and Six use the centre crossing the catalog radius with a ground-first tie. Review geometry and adjudication before rules sign-off. Scripts do not simulate a bowler's inputs.
- **Coverage limits**. Virtual-display WebGL and touch emulation do not establish mobile GPU, battery, latency or sustained frame-rate targets. A7 remains open. The Vite entry chunk still exceeds the warning threshold.

## Phase 1 observations

- **Startup cost**. The 0.1.0 production build emits a Vite chunk warning for the Babylon.js entry bundle. Measure cold startup on A7 devices and review lazy imports before increasing the asset budget. See the [performance report](PERFORMANCE_REPORT.md).
- **Browser coverage**. Firefox startup failed inside the Windows sandbox. The standard user environment passed all Firefox cases. Playwright requires a working WebGL2 backend. Chromium touch emulation covers landscape gestures and viewport changes. Physical Android and iOS certification is outstanding.
- **Resolved defects**. An initial timing test yielded 119 ticks in one second. Absolute integer timestamp differences now produce 120 at all three fixture rates. The first WebKit build prematurely rejected loading while shaders compiled. Bounded readiness polling now precedes the first frame. Re-run engine.test.ts and ground.spec.ts for either regression.

Phase 0 identified planning risks. Runtime defects require a build to reproduce. Track future defects with build, device, steps, expected and actual behavior, severity, owner and regression case.

## Owner approval register

The owner approved A1 and A2 for Phase 1. A3–A8 remain open at the listed gates. The owner subsequently authorized Phases 2 and 3 independently.

| ID | Decision and recommendation | Needed by |
| --- | --- | --- |
| A1 | Approve the [architecture](ARCHITECTURE.md) including one shared TypeScript simulation, DOM UI, WebGL2 Babylon.js presentation, a standalone static client and a separate authoritative Node service later | Before Phase 1 |
| A2 | Approve private npm scaffolding, the Phase 1 runtime and development tools in the dependency table, browser test downloads and studio-created temporary geometry. Review exact resolved versions and license ledger at setup | Before Phase 1 |
| A3 | Confirm arcade presets for over limits, free hits, restricted fields, tie-break wickets and exceptions. Review competition rules against a selected rules edition before acceptance | Before Phase 4 rules sign-off |
| A4 | Select in-house or commissioned models, animations, logos, music, voice talent, fonts and sound. Approve any external terms, fees, attribution and distribution rights per [manifest](ASSET_MANIFEST.md). Approve GLB loader dependency | Before relevant acquisition or Phase 6 import |
| A5 | Confirm proposed league playoffs, Cup seeding, points, tie-breaks, achievement definitions and unlock pacing. Decide how earned access interacts with local competition | Phases 11–12 |
| A6 | Select ws with custom rooms or Colyseus, server host, regions, traffic budget, retention, account policy, reconnection timeout and disconnect ruling. Approve PostgreSQL, database hosting and operational costs if needed | Before Phase 14 provisioning |
| A7 | Select target desktop and physical phones, minimum browser coverage and download caps. Review optional WebGPU, compression codecs or Havok only with measured gains and licensing checks | Identify test devices in Phase 1, finalize budgets by Phase 15 |
| A8 | Authorize each Poki and CrazyGames agreement, SDK, ad format, consent flow, release destination and commercial terms separately. Verify current official integration instructions before use | Before Phase 16 integration and publication |

No paid service, SDK integration, external content license or publishing commitment has been made.

## Risk controls

| Risk | Consequence | Mitigation and proof |
| --- | --- | --- |
| Empty folder lacks Git history | Harder rollback | Establish source control and ignore generated, secret and private files during approved setup. Preserve lockfile and milestone changes |
| Contact and animation drift | A visible hit scores as a miss | One tick timeline, swept tests, slow playback and marker overlays in Phase 2 |
| Delivery exceptions cascade | Incorrect chases and player credits | One adjudication path with hand-calculated fixtures and duplicate resolution checks in Phase 4 |
| Fixed-step workload on phones | Delayed input or simulation lag | Profile tick cost in Phase 1, review 120 Hz candidate in Phase 2, tune before freezing replays. Adapt graphics independently |
| Bird proportions and flight | Unreachable catches or unfair reach | Bound reach, validate rigs at both extremes and compare species fixtures in Phases 5–8 |
| Solo art and audio workload | Late or mismatched content | Reuse skeletons and stadium kit, batch validation and record per-item clearance. Preserve all franchise and ground targets |
| Browser storage loss | Missing career or duplicate grants | Validate migrations, receipts, backup and visible session-only status. Simulate interrupted writes in Phase 12 |
| Network delay and disconnects | Unfair delivery timing or split results | Server deadlines, bounded input buffer, snapshots and two-client fault tests in Phase 14 |
| Host restrictions or SDK failure | Stalled matches or unauthorized placements | Independent standalone build, approved break points, adapter timeouts and callback tests in Phase 16 |
| Unmeasured target devices | Unsupported performance claims | Baseline real hardware early and repeat full-match measurements before final quality sign-off |
