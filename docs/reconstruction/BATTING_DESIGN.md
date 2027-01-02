# One-swipe batting proposal

Watch the run-up and delivery from a stable rear offset. During the legal batting window, a decisive swipe selects a compatible stroke and commits it once. The renderer holds the pose at authority contact, then coverage follows the ball. Running, fielding and scoring resolve through the existing match.

## Recognition and fallback

- Capture the primary pointer only on the active batting canvas. Exclude HUD, overlay, replay, fielding and paused play. Discard secondary input and reset on cancel, resize, blur, hidden or phase transition.
- Lock bearing at first stable threshold crossing. Start with 4.7% of the short viewport edge, clamped to 30–60 CSS px, and a maximum 550 ms from touch down. Keep a dead band near sector borders. Measure input timestamp locally and commit on the next legal tick. A tap focuses or selects.
- Convert camera-space bearing to pitch-space direction through the locked gameplay camera and batter handedness. Initial sectors: up loft, down defend, side swipe off/leg; diagonals map straight, cover, on-drive, flick, cut or pull when the known line/height permits. Keep the explicit shot picker for late cut, reverse sweep, scoop, hook and overrides. Show the resolved stroke immediately.
- Use Space or the accessible Commit shot button with the selected shot, and preserve native dropdown and keyboard aim controls. Never derive power, grades or result from swipe speed.

| Context | Existing route | Approval boundary |
| --- | --- | --- |
| Offline, practice, Quick Match and competition modes | Build existing Plan and invoke existing swing or play once in a fixed-tick input adapter. Retain current grades, lead, powers, physics and ratings. | Test seeded parity, Classic, Feather Power and manual variants. |
| Shared device | Compile only under the active seat and handoff rules. | Verify seat ownership and cancellation during handoff. |
| Online | Wire protocol sends stroke/aim and swing separately. Keep explicit pick and swing until an atomic validated command is designed. | Version, ack semantics, stale/duplicate rejection and rollout need owner approval. |

The prototype uses illustrative thresholds and an isolated scripted timeline. It provides no evidence of network latency or a production outcome. The shipped route retains current lead, legality, physical collision and timing [table](../../src/core/timing.ts). Run a controlled user test comparing existing and swipe-only paths from both handednesses, using identical deliveries and actual mobile latency.

```mermaid
flowchart LR
    A[Bowler runs in] --> B[Read delivery]
    B --> C[Single swipe or selected stroke and swing]
    C --> D[Snapshot heading and submit swing]
    D --> E[Authority resolves contact]
    E --> F[Fielding and running]
    F --> G[Score and next ball]
```

The ball line and length used for stroke suggestions come from information already visible at the commit boundary. Keep advanced aim available through keyboard, mouse and touch. A canceled pointer, sideways drift below the dead zone, or second pointer never commits a stroke. Preserve existing timing grades, protected contact, edges and score handling.

## Authentic play refinements

Classify length and line into stroke-compatible options at the same authoritative input boundary. Aim toward available gaps, choose grounded or lofted arc, and reserve front-foot defence for fuller deliveries and back-foot defence for a ball rising short. Preserve early/late timing, legal misses and edges through the existing contact logic. Show the run decision and both creases after contact. Start mobile swipe as a presentation adapter that emits one compatible stroke and one timestamped commit. Any change to envelope, timing grades, ball response or scoring requires explicit approval.
