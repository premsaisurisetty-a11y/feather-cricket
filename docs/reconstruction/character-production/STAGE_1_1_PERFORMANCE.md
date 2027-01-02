# Stage 1.1 asset and runtime measurements

## Comparable asset measurements

Raw sizes are GLB bytes. Roles are Pigeon batting and Rooster bowling uniform. Gear variants and dormant meshes count in total triangles. The browser loads the selected model, not all LODs at startup.

| Asset | Raw GLB before → after | Total triangles before → after | Role-visible before → after |
| --- | ---: | ---: | ---: |
| Pigeon LOD0 | 1,534,872 → 1,127,132 | 15,082 → 13,866 | 13,978 → 12,762 |
| Pigeon LOD1 | 1,386,452 → 857,888 | 11,234 → 6,858 | 10,482 → 6,394 |
| Pigeon LOD2 | 1,091,192 → 583,384 | 6,618 → 3,082 | 6,186 → 2,858 |
| Rooster LOD0 | 1,561,284 → 1,155,448 | 16,270 → 15,054 | 12,138 → 11,850 |
| Rooster LOD1 | 1,397,472 → 859,140 | 12,010 → 7,322 | 9,238 → 5,390 |
| Rooster LOD2 | 1,089,820 → 577,260 | 6,942 → 3,250 | 4,938 → 2,222 |

The optional Rooster batting loadout falls from 15,166 to 13,950 triangles at LOD0. At LOD2 its 3,026 triangles exceed the approximately 3,000 guidance by 26. Both default roles fit their intended tiers. Geometry cuts preserve the original silhouette radii, torso rings outside the jersey and the shaft/grille outline. Smaller cross-sections, hidden geometry removal and simpler distant eyes and pads provide the reductions. Both heroes retain two materials. Joint counts are 27 for LOD0/1 and 19 for LOD2.

Stage 1 embeds a 346,792-byte 1024² PNG in every GLB. Stage 1.1 externalizes the identical original image as one browser-cacheable sidecar. Before, both hero GLBs are 3,096,156 raw bytes. After, the two GLBs and one shared PNG total 2,629,372 raw bytes, a 15.1% reduction. Full-match 3 MiB compressed mobile and 5 MiB desktop targets remain open because venue, loader, match assets and network storage are outside that sum. An RGBA8 1024² texture with mips is nominally 5.33 MiB. Actual GPU residency per renderer allocation is unavailable. The same PNG URL avoids repeated transfer when the HTTP cache is used. It does not assert cross-container GPU deduplication.

The showcase now registers only the core glTF 2.0 loader, dynamically. The entry falls from about 652.61 kB gzip to about 380 kB gzip before lazy chunks. The glTF loader and later shader chunks are needed for a model and remain separate requests. The narrow loader uses the standard roughness response and does not register the optional KHR_materials_specular override used by Blender. Review material highlights in the matched captures. Initial shell and full first-asset readiness must be measured separately. Geometry and animation remain uncompressed GLB binary and compatible with browsers that need no optional decoder. This stage's full-rate movement samples increase the amount of useful key data on some clips. The disk and wire savings derive primarily from avoiding repeated atlas bytes, fewer vertices and the narrow loader path.

### Compression decision

The comparable offline raw/gzip variants use gzip level 9, with PNG included once for the corrected pair. The local benchmark server sends uncompressed bodies so actual raw/cache transfer and theoretical HTTP compression are separate. Compare optional codecs before integration. Draco requires its decoder and does not address the animation bank. Meshopt can reduce mesh and animation streams, but its WASM bootstrap and decode time have not been measured in the showcase. KTX2/Basis could reduce resident texture footprint on supported GPU formats, with target-device transcode costs still unmeasured. The two-hero package compresses from 1,334,138 bytes before to 929,728 bytes after at gzip level 9, a 30.3% reduction. Thirty local Node zlib decode and byte-for-byte round trips gave exploratory median times of 8.07 ms and 3.05 ms. Software host load was uncontrolled for this microbenchmark and these are not browser image, mesh or GPU decode times. Keep the lossless PNG and native GLB path for this stage. Defer runtime animation/equipment banks until their first-action cost and cache eviction policy can be measured. No decoder is mandatory.


## Paired Chromium software runs

Headed Chromium 161.0.8219.4 on Debian GNU/Linux 13.7, AMD EPYC 9V45 host, WebGL2 via ANGLE Vulkan SwiftShader Subzero. Desktop viewport 1120 × 720, render resolution 729 × 618. Touch-emulated landscape viewport 844 × 390, render resolution 550 × 318. Device scale 1 and Standard quality. Each build ran three new contexts per viewport, with cold load, warm reload and about 3.4 seconds of continuously sampled Pigeon LOD0 Cover drive. The benchmark applies the same repeated timeline to both apps, updating approximately 90–100 times per repetition. Values below are medians of the three per-viewport results.

| Measurement | Desktop Stage 1 → 1.1 | Touch Stage 1 → 1.1 |
| --- | ---: | ---: |
| Software FPS | 7.74 → 8.25 | 15.92 → 15.90 |
| Frame time p50 | 116.7 → 116.7 ms | 66.7 → 66.6 ms |
| Frame time p95 | 216.7 → 216.8 ms | 116.6 → 116.6 ms |
| Frame time p99 | 266.7 → 300.0 ms | 183.3 → 116.7 ms |
| Reported pose CPU p95 | 0.2 → 0.3 ms | 0.3 → 0.3 ms |
| Cold readiness | 915 → 906 ms | 867 → 810 ms |
| Warm readiness | 904 → 860 ms | 833 → 832 ms |
| Cold resource transfer | 4,573,528 → 3,434,206 bytes | 4,573,528 → 3,611,709 bytes |
| Warm resource transfer | 0 → 0 bytes | 0 → 0 bytes |
| Pigeon character submissions / total scene draws | 4 / 6 → 4 / 6 | 4 / 6 → 4 / 6 |
| Pigeon visible triangles | 13,978 → 12,762 | 13,978 → 12,762 |

Touch Stage 1 runs were 15.92, 16.80 and 5.51 FPS. Stage 1.1 runs were 13.57, 15.90 and 17.40 FPS. Desktop runs were 9.02, 7.74 and 7.70 before, and 8.34, 7.74 and 8.25 after. A three-run result is sensitive to host scheduling and has no thermal component. Readiness includes the first sampled diagnostics after asset load. Resource transfer sums Resource Timing entries other than the document, and HTTP 304 or cache reuse may report zero attributable bytes. Raw cold transfer was approximately 21–25% lower. The measurements support a smaller transfer, with no consistent software frame-time win. The 30/60 FPS hardware gates remain unresolved.

The scene uses explicit contact-shadow geometry. No dynamic shadow-map pass is active. Pigeon emits four character submissions and Rooster two in the default roles. The pitch with both pilots shows six character submissions within 37 total scene draws, with visible geometry falling from 26,116 to 24,612 triangles. The app disposes replaced containers and retains no custom decoded model cache. After 34 switches, Rooster inspection returned to 39 meshes, 11 materials, four textures, one skeleton and 17 animation groups, matching its starting resource counts. Browser HTTP asset caching is intentional. This is a live-object count check, not a long-running heap or GPU memory audit. [Browser samples](recovery-evidence/browser-metrics.json) · [Paired before](recovery-evidence/runtime-before.json) · [Paired after](recovery-evidence/runtime-after.json)

Run `node experiments/production-character-showcase/benchmark.mjs http://127.0.0.1:4194/baseline/ result.json` for each build served by the same static HTTP server. The baseline build is the exact Stage 1 commit and the corrected build is the isolated Stage 1.1 experiment.

### Optional GPU-query pass

Separate instrumented builds added Babylon’s WebGL2 time query support and measured host wall time around scene rendering. Those builds ran the same repeated animation workload, resolution and three repetitions. The software timer is elapsed time on SwiftShader through ANGLE. Samples return asynchronously and the counter records only completed queries. Submit time includes the JavaScript scene render call and any synchronous software driver wait. Instrumentation changes the frame workload, so these figures are separate from the normal-build frame and transfer table.

| Viewport | Returned query samples before → after | Timer p95 before → after | CPU scene-render submit p95 before → after |
| --- | ---: | ---: | ---: |
| Desktop | 17 → 24 | 252.80 → 109.17 ms | 7.00 → 3.50 ms |
| Touch | 35 → 45 | 100.78 → 72.63 ms | 5.10 → 4.70 ms |

P95 values are medians of per-run p95. The number of software GPU samples is limited and timings are variable. For reproduction, use separate instrumented copies that import Babylon’s abstract time query module and the engine query extension, enable the engine GPU-frame counter, expose its count/current nanoseconds and CPU scene-render duration, and run the same benchmark. No GPU occupancy, memory residency or physical-device performance is inferred. [GPU before](recovery-evidence/gpu-before.json) · [GPU after](recovery-evidence/gpu-after.json)
