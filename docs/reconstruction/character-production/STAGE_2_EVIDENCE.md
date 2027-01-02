# Stage 2 rendered evidence

These frames came from the actual exported GLBs in the Babylon.js showcase. They use studio lighting and a simplified pitch. The turnarounds use matched inspection angles and scale framing per species. The full-width lineup shows relative scale without per-species zoom.

- [Front lineup](stage2-evidence/lineup-front.jpg)
- [Side lineup](stage2-evidence/lineup-side.jpg)
- [Silhouette lineup](stage2-evidence/lineup-silhouette.jpg)
- [Twelve-franchise introduction video](stage2-evidence/franchise-roster.mp4)
- [Flamingo release, Eagle contact and celebration video](stage2-evidence/eagle-flamingo-pitch.mp4)

Each views sheet includes front, side, rear, three-quarter, athletic pose, keeper gloves, alternate shirt and all three LODs. Each expression sheet follows the eight option names from left to right, top to bottom.

| Species | Inspection | Expressions |
|---|---|---|
| Pigeon | [Views](stage2-evidence/pigeon-views.jpg) | [Expressions](stage2-evidence/pigeon-expressions.jpg) |
| Rooster | [Views](stage2-evidence/rooster-views.jpg) | [Expressions](stage2-evidence/rooster-expressions.jpg) |
| Eagle | [Views](stage2-evidence/eagle-views.jpg) | [Expressions](stage2-evidence/eagle-expressions.jpg) |
| Crow | [Views](stage2-evidence/crow-views.jpg) | [Expressions](stage2-evidence/crow-expressions.jpg) |
| Duck | [Views](stage2-evidence/duck-views.jpg) | [Expressions](stage2-evidence/duck-expressions.jpg) |
| Parrot | [Views](stage2-evidence/parrot-views.jpg) | [Expressions](stage2-evidence/parrot-expressions.jpg) |
| Owl | [Views](stage2-evidence/owl-views.jpg) | [Expressions](stage2-evidence/owl-expressions.jpg) |
| Peacock | [Views](stage2-evidence/peacock-views.jpg) | [Expressions](stage2-evidence/peacock-expressions.jpg) |
| Penguin | [Views](stage2-evidence/penguin-views.jpg) | [Expressions](stage2-evidence/penguin-expressions.jpg) |
| Flamingo | [Views](stage2-evidence/flamingo-views.jpg) | [Expressions](stage2-evidence/flamingo-expressions.jpg) |
| Sparrow | [Views](stage2-evidence/sparrow-views.jpg) | [Expressions](stage2-evidence/sparrow-expressions.jpg) |
| Ostrich | [Views](stage2-evidence/ostrich-views.jpg) | [Expressions](stage2-evidence/ostrich-expressions.jpg) |

| Study | Capture |
|---|---|
| Renderer overlays | [Wireframe](stage2-evidence/wireframe.jpg) · [Skeleton](stage2-evidence/skeleton.jpg) |
| Pitch markers | [Bowling release](stage2-evidence/release.jpg) · [Batting contact](stage2-evidence/contact.jpg) |
| Browser | [Desktop](stage2-evidence/desktop.jpg) · [Chromium touch emulation](stage2-evidence/touch.jpg) |
| Formation | [Two foreground](stage2-evidence/formation-2.jpg) · [Three cricketers](stage2-evidence/formation-3.jpg) · [Close fielders](stage2-evidence/formation-5.jpg) · [Eleven fielders](stage2-evidence/formation-11.jpg) · [Thirteen on field](stage2-evidence/formation-13.jpg) |
| Diagnostic data | [Browser samples](stage2-evidence/browser-metrics.json) · [Export measurements](stage2-evidence/catalog.json) |

To recapture, run the isolated Vite server and use the repository's Playwright Chromium from the repo root.

```sh
node experiments/production-character-showcase/capture-roster.mjs http://127.0.0.1:4193/ test-results/stage2-roster
```

Both videos are silent. The introduction edits together exported character views. The second video is rendered through the actual scripted study and sampled at fixed playback positions. Timing in both videos is independent of the interactive frame-time measurements.
