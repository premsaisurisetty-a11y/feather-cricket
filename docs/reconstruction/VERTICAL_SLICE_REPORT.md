# Phase 15.3A cartoon vertical-slice feasibility report (historical)

## Baseline and branch

The verified Phase 15.2 source is `d091859887666db8b7c94e85904bb6b5cc0b6508`. The existing reconstruction branch began at that commit and already contained the superseded Option B feasibility commit `3c8d418`. Both were verified against GitHub. The earlier Phase 15.3A cartoon revision built directly on that history. The unchanged production WebGL game was played before the revision, and the menu and batting practice were captured in headed Chromium.

[Phase 15.2 menu](assets/baseline/menu.png) · [Phase 15.2 batting practice](assets/baseline/batting.png)

## What was proven

The isolated Babylon.js study shows an original rounded Pigeon batter and a Rooster bowler with kit, pad, bat and release hand. It uses a colorful stylized Feather Arena blockout, behind-batter framing, a timed pointer swipe or Swing alternative, and a short front-camera flock salute after a Perfect result. Static camera mode leaves the gameplay view settled. The demo is silent.

| Model | GLB export | Deform joints | Triangles | Material groups |
| --- | ---: | ---: | ---: | ---: |
| Cartoon Pigeon | 650,836 bytes | 15 | 15,416 | 12 |
| Cartoon Rooster | 489,012 bytes | 15 | 11,556 | 11 |

Blender 4.3.2 generated both original skinned models from editable Python. The wings and legs use continuous geometry with blended joint weights, and the head has inset eyes, face contours and species-specific crest shapes. The GLBs use uncompressed accessors. The installed exporter did not have Draco support. The prototype entry measured 2,325.32 kB minified and 562.17 kB gzip, with lazy chunks and the two raw GLBs weighing 1,139,848 bytes combined. The hero material count and entry size need focused reduction. The small scene provides no representative GPU or mobile acceptance evidence.

The separate study clock advances at 120 Hz. Tick 102 samples the bowler’s release hand. At tick 240, the contact path uses the measured animated blade marker. The delayed camera tracks flight after the crease hold. The salute begins at tick 384 after an exact Perfect result. The scripted path intentionally demonstrates alignment. The authoritative game and its input grammar remain byte-identical.

| Rendered evidence | What to inspect |
| --- | --- |
| [Crease](assets/crease.png) | Behind-batter framing and cartoon silhouettes |
| [Release](assets/release.png) | Extended Rooster delivery hand |
| [Contact](assets/contact.png) | Blade meeting ball from gameplay view |
| [Follow](assets/follow.png) | Camera following a lofted shot |
| [Celebration](assets/celebration.png) | Pigeon’s front-view flock salute and kit |
| [Touch](assets/mobile.png) | Landscape swipe with static camera |
| [Silent gameplay recording](assets/gameplay-study.mp4) | Actual rendered bowl, contact, tracking and celebration, captured using the controlled study clock |

## Verification and reproduction

Root lint, type checking, production client and server builds, 269 headless tests and 13 standalone network checks passed. The 30 seeded gameplay fixtures matched the exact Phase 15.2 source in all six difficulty groups. The isolated build and 3 timing tests passed. Headed Chromium desktop at 1280 × 720 and landscape touch emulation at 844 × 390 passed. In the desktop test, release and bat-face separation both measured 0 m on their marker ticks. A perfect loft followed the ball and reached the celebration. Restarting without input produced a miss. A touch swipe selected the leg-side shot and preserved static framing. The full production browser matrix was not rerun for this isolated presentation-only revision.

From `experiments/reconstruction-slice`, run `npm ci`, `npm test`, `npm run build` and `npm run dev -- --port 4191`. From the root with Playwright browser dependencies installed, run `node experiments/reconstruction-slice/verify-browser.mjs` against the running study. Regenerate assets with `blender -b --python author_models.py`.

The prototype has one clip sequence per role, basic facial geometry, limited glove grip, a sparse venue and simple contact shadows. The generated meshes convey the new proportions and do not have production topology, facial controls, full kit, manually polished poses, texture atlases or LODs. The twelve roster sheets are original art specifications and require an artist to translate them into production-ready models. [Asset pipeline](ASSET_PIPELINE.md) · [Performance proposals](PERFORMANCE_BUDGET.md)

## Phase 15.3A-R boundary

Everything above records the preserved Phase 15.3A Option A prototype and its observed results. The new realistic venue, authentic match presentation, species balance, team allocation and 3D toss are designs awaiting implementation approval. This phase adds no executable study and changes no prototype or game source. The existing playable evidence remains available.
