# Roster performance and resource lifecycle

This isolated study ran on an AMD EPYC 9V45 Cloud allocation with three visible logical CPUs, Debian 13 and headed Playwright Chromium using ANGLE SwiftShader. The view was 1380×830 CSS pixels with scaled Low graphics, approximately 630×464 WebGL pixels and a single active browser viewport. Touch emulation was 844×390 CSS with DPR 1. These observations measure a software renderer. They leave the 60 FPS desktop and 30 FPS supported-mobile targets unresolved.

The driver measures 30 consecutive requestAnimationFrame intervals per workload during playback. These are short samples. CPU pose p95 times include the showcase's pose preparation and presentation plumbing. CPU submission p95 spans Babylon's render call. They exclude isolated GPU-time query measurements. Reported triangles are enabled character mesh indices. The scene uses a small inspection stage, so these figures are insufficient to approve whole-match budgets.

| Formation | Character triangles | Character mesh draws¹ | Scene draws | Joints | Pose p95 ms | Submit p95 ms | Interval p50 / p95 / p99 ms | Sample FPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 24626 | 6 | 9 | 54 | 0.4 | 0.8 | 116.7 / 266.6 / 266.6 | 8.30 |
| 3 | 31202 | 10 | 13 | 81 | 5.8 | 3.9 | 133.3 / 249.9 / 250.0 | 6.95 |
| 5 | 37850 | 11 | 14 | 135 | 0.5 | 2.3 | 116.7 / 216.6 / 383.3 | 7.38 |
| 11 | 50618 | 23 | 26 | 249 | 1.4 | 1.7 | 133.3 / 250.0 / 266.7 | 7.29 |
| 13 | 58284 | 31 | 34 | 287 | 1.1 | 2.2 | 133.3 / 216.6 / 216.6 | 7.29 |
| 12 | 25220 | 24 | 27 | 228 | 0.9 | 2.1 | 83.4 / 116.7 / 166.6 | 11.54 |

Return-to-Eagle diagnostics matched the starting single-actor counts after 66 selection and formation transitions. Both snapshots had 41 meshes, 1 skeleton, 30 groups, 13 materials and 5 texture objects. This comparison does not measure browser heap growth or listener allocation over long sessions.

¹ Character submissions count enabled GLB submeshes. Single-character player number decals can add two draws. The two pilot assets use their historic graphics. Character mesh and draw counts in the formation samples remained below the complete-scene targets, but representative device performance and visual density still need verification. In batting kit Peacock reaches 15,086 geometry triangles before the decals, exceeding the individual mobile target of 14,000. Visible dark/away kit markings and extreme formations should be included in future budget comparisons.

Each 1024² RGBA atlas would occupy approximately 5.33 MiB with mipmaps if uploaded without GPU compression. Two distinct hero atlas URLs imply approximately 10.67 MiB shared worst-case residency for one GPU copy of each. Actual renderer residency and duplicate uploads are unverified. The underlying scene texture object totals are available in the raw data. The showcase keeps active containers, one load generation in flight per selection, and a browser-managed HTTP cache. Formations may load multiple containers concurrently. LOD2 motion evaluation is capped around 15 Hz in a formation and direct scrubs update all actors. Returning to inspection disposes formation meshes, materials, skeletons, groups and decals.

Production build measurements show a 1.52 MB minified entry (388.6 kB estimated gzip), plus a 192.8 kB lazy glTF loader (45.8 kB gzip), separate shaders, first model and atlas. Vite warns about the entry chunk. Headed request inspection observed one GLB at startup, and the portrait gallery uses small JPEGs. A 400 KiB initial production shell target, active-match bandwidth and physical device timing still require verification on the future production integration.

[Raw final sample and per-LOD diagnostics](stage2-evidence/browser-metrics.json) · [Geometry and byte inventory](CHARACTER_ASSET_MANIFEST.md)
