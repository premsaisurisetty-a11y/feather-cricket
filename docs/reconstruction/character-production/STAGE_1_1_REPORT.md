# Phase 15.3B Stage 1.1 · Character recovery

## Executive summary

The Pigeon and Rooster keep their Stage 1 silhouettes, head dimensions, species features, franchise kits and Option A cartoon identity. Recovery focuses on continuous two-hand batting constraint, foot-contact solving, presentation transitions, shell fit and lower asset cost. Both editable Blender masters and three GLBs per pilot are included. The production simulation, prior playable prototype, ratings, franchise allocation and toss authority are outside this patch.

The target branch was created directly from the verified Stage 1 commit `fc683529f23f1a64b16425684dc3d1d876c09258` on `phase-15-3b-character-production`. [Historical Stage 1 report](STAGE_1_REPORT.md) · [Active creative direction](../REALISTIC_CRICKET_DIRECTION.md)

## Correction register

| Area | Recovery |
| --- | --- |
| Pigeon grip | Solve one bat origin inside both arms' reach. Solve each bent wing against its handle target, inherit handle roll, correct quaternion hemisphere continuity and bake the semantic motions frame by frame. The primary and secondary points stay 112 mm apart. |
| Planting | Solve feet to the intended ankle targets and lower the pelvis within reach before solving legs. Pin the cover-drive foot and delivery front foot through the measured intervals. Add explicit sole markers and create a planned travel curve for the walk/run gait. |
| Rooster delivery | Raise the release wing, keep a stable forward plant and use a closer reach-informed release pose. Accelerate the showcase root into the gather and finish travel before release. Ball and release remain connected by a visual marker. |
| Transition | Sample constraint-sensitive phases at each authored frame and avoid quaternion sign flips. Blend pose when manually changing clips over 180 ms, with an immediate path for reduced motion and exact scrubs. Preserve phase, zoom and view on an LOD change. |
| Equipment | Draw grille bars farther ahead of the beak and slightly lower, bring batting glove volume closer to the handle, slim pads above the shoe and retain original realistic silhouettes. Preserve hard-weighted socks, helmet and padding. |
| Rig and uniform | Retain 27 hero and 19 distant joints. Distribute cuff-root weight partly through the chest, remove surfaces fully covered by the jersey, use fitted cuff rings and omit small details in lower LODs. |
| Expression | Preserve eight expressions, smooth the brow and jaw offsets, and lower the upper contour selectively for concentration. No morph buffers or extra joints are required. The distant face stays neutral. |
| Playback | Normal, half and quarter speed. Existing orbit, side-on and behind-the-batter views remain. The pitch study is a scripted visual sequence. |

### Marker and plant measurements

The independent reader reconstructs transforms from exported GLB channels at 120 samples/s. It uses the first authored sample time of each clip and computes distances in meters, reported as mm. Each batting run measures seven clips and 1,243 combined samples per build.

| Grip error | Stage 1 | Stage 1.1 | Target |
| --- | ---: | ---: | --- |
| Primary p95 / worst | 0 / 0 mm | 0 / 0 mm | ≤2 mm at critical poses |
| Secondary median | 16.97 mm | 0.083 mm | — |
| Secondary p95 | 96.83 mm | 1.94 mm | — |
| Secondary worst | 130.78 mm | 10.21 mm | Residual between baked keys |
| Secondary exact cover-drive key | 0.0003 mm | 0.0005 mm | ≤3 mm |
| Secondary exact defensive key | 0.0004 mm | 0.0006 mm | ≤3 mm |
| Secondary exact lofted key | 13.504 mm | 0.0006 mm | ≤3 mm |

The historical Stage 1 browser recorded 9.4 mm around cover-drive contact. The independent reader reproduces the exact authored key near zero even in Stage 1. Async HUD sampling and the normalized slider can sample slightly different times. The across-clip distribution and the lofted strike key reveal the reproducible prior defect. The corrected live inspector sampled about 0.83 mm near the cover drive. Exact scripted release and contact ball placement matched their visual markers. Primary markers share the same rigid hand transform, so their zero separation is an attachment check, independent of solver quality.

| Plant interval, maximum horizontal excursion | Stage 1 | Stage 1.1 |
| --- | ---: | ---: |
| Cover drive front foot, keys 21–42 | 43.32 mm | 0.0001 mm |
| Cover drive back foot, keys 1–42 | 36.06 mm | 0.10 mm |
| Fast delivery front foot, keys 65–89 | 7.54 mm | <0.0001 mm |
| Walk left stance, root advance compensated | 93.52 mm | 0.087 mm |
| Run left stance, root advance compensated | 79.33 mm | 0.17 mm |

Gait compensation is an analysis of the intentional in-place clips using 0.42 m stance travel for walk and 0.56 m for run. It is separate from the demo's root movement and the game. The delivery front-foot vertical excursion fell from 40.31 mm to 0.0002 mm. The back-foot roll still moves about 5 mm vertically by design. Full field locomotion, curved turns, extreme wrist twisting and shoe/ground continuity outside those windows still need a manual animator. [Before data](recovery-evidence/poses-before.json) · [After data](recovery-evidence/poses-after.json)

## Verification

Root lint, strict type checks, production client and server builds, 269 headless cases and 13 network checks passed. All 30 seeded parity fixtures matched Stage 1. Eleven isolated export and correction tests passed, including the shared texture, socket structure, exact LOD marker alignment and performance budgets. Headed desktop Chromium and landscape touch verified asset loading, clip transitions, orbit and zoom, settings, contact and release, and 34 resource lifecycle transitions. The corrected portal route also passed a direct quarter-speed and marker check. The full production Playwright matrix and physical-device tests were not rerun for this isolated stage.

## Owner review

[Corrected character showcase](https://f49510fc387081918b6b93318a4f9f1f--3000--preview.chatgpt.site/character-recovery/) · [Before-and-after evidence](STAGE_1_1_EVIDENCE.md) · [Asset and runtime results](STAGE_1_1_PERFORMANCE.md)

On the Vercel Preview for the recovery branch, open **/character-recovery/** to review the corrected pilots. The root path serves the base game. The branch Vercel build packages both outputs into one artifact.

On Windows with Node.js 24.x and PowerShell:

```powershell
git clone https://github.com/premsaisurisetty-a11y/feather-cricket.git
Set-Location feather-cricket
git switch phase-15-3b-stage-1-1-character-recovery
npm ci --prefix experiments/production-character-showcase
npm --prefix experiments/production-character-showcase run dev -- --host 127.0.0.1 --port 4193
```

Open **http://127.0.0.1:4193/**. No environment variables are required. Run **Pitch study** and select 1×, ½× or ¼×. Inspection mode offers the two original retained pilots and the prior Phase 15.3A comparison.

Regenerate with Blender 4.3.2 via `blender -b -t 4 --python experiments/production-character-showcase/source/build_pilots.py`. Offline source renders use `blender -b -t 4 --python experiments/production-character-showcase/source/render_pilots.py` to write corrected studio renders alongside new evidence only. Run `node experiments/production-character-showcase/measure-poses.mjs` from the root for the current export or pass a directory containing all six GLBs. Use Node 24 and the pinned package lock. The historical Stage 1 browser evidence remains unchanged.

## Acceptance and manual work

| Gate | Status |
| --- | --- |
| R1 Visual preservation | Matched views provided for owner review. |
| R2 Grip and equipment | Critical grip tolerance met. Noncritical between-key error, grille/jaw extremes and glove/handle penetration still need a visual pass. |
| R3 Animation | Planted intervals improved and runtime blend available. Specialist cricket technique and curved, accelerating gait in gameplay remain open. |
| R4 Geometry and LOD | Default roles and all hero configurations meet the geometry limits. Rooster wide LOD with optional batting gear exceeds the guidance by 26 triangles. |
| R5 Asset transfer | Smaller comparable character assets and deferred loader measured. Full first-match budget remains open. |
| R6 Runtime | Paired software observations, no physical-device certification. |
| R7 Regression | Source trees protected and deterministic fixtures verified. |
| R8 Owner acceptance | Explicit review of the corrected pilots and separate Stage 2 approval pending. |

Recommended corrective work before scaling the roster includes a specialist bowling review, wrist roll cleanup mid-sweep, contact-space animation retarget review, texture GPU residency testing and real-device load and frame pacing. Stage 2 is not ready to start without R8 and agreement on the remaining art and performance risks. A3–A7 and prior performance gates remain open.
