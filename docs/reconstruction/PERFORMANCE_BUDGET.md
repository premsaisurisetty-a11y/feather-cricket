# Reconstruction performance proposals

Phase 15.2 recorded 6.32 FPS in desktop software rendering and 13.75 FPS in touch emulation. These are historical observations under different render conditions. The retained targets are 60 FPS on agreed capable desktop devices and stable 30 FPS on supported mobile devices. A7 and the Phase 15.1 and 15.2 recovery gates remain open. [Baseline conditions](../PERFORMANCE_REPORT.md)

The following are proposed review budgets for a representative live delivery, subject to target-device evidence. CPU and GPU often overlap and each must stay within its own envelope. All figures use actual visible workload, including shadow passes where applicable.

| Measure | Mobile proposal | Desktop proposal |
| --- | ---: | ---: |
| Frame budget | 33.33 ms | 16.67 ms |
| CPU simulation and render submission p95 | ≤10 ms/frame | ≤6 ms/frame |
| GPU p95 with supported timestamp capture | ≤24 ms/frame | ≤12 ms/frame |
| Visible triangles | ≤140,000 | ≤240,000 |
| Submitted draws across passes | ≤75 | ≤115 |
| Foreground character | ≤14,000 triangles and 4 draws per player | ≤24,000 triangles and 6 draws per player |
| Skeleton | ≤48 deform bones nearby, ≤20 in distant rig | ≤55 nearby, ≤24 distant |
| Pose evaluation and skin preparation p95 | ≤2.5 ms/frame | ≤2 ms/frame |
| Resident scene textures incl. mips | ≤64 MiB | ≤128 MiB |
| Shadow work | One shared 1024² near pass, simple distant contact shadows | One shared 2048² near pass, second cascade only with headroom |
| Initial compressed shell | ≤400 KiB before optional modes | ≤400 KiB before optional modes |
| First active match assets | ≤3 MiB compressed on cold cache | ≤5 MiB compressed on cold cache |
| Asset readiness | ≤3 seconds after match request at 10 Mbit/s with 100 ms RTT | ≤2.5 seconds at 25 Mbit/s with 30 ms RTT |
| Cleanup | Scene owners return to baseline counts after 20 transitions. Reuse cache has an explicit byte limit and eviction test. | Same |

Measure cold and warm download waterfalls, shader compile, render submit and skinning separately. Record ball visibility, p50/p95/p99 frame time, 1% lows, draw calls and resident estimates across live bowling, a lofted contact, fielding, replay and return to setup. Run at least three repetitions per settings/device and include a ten-minute thermal soak. Compare low, standard and high scoring against the same deterministic fixtures. Preserve fixed authority and active contacts at every LOD. Keep hardware and software evidence separate.

Prefer measured mesh and material batching, texture atlases, appropriate render scale, limited shadows, and slower presentation updates for non-critical actors. Compare mesh compression and KTX2 decode paths on cheap and fast devices before adding a mandatory decoder. Prototype checks establish animation and contact feasibility. The prototype does not supply representative FPS, GPU or memory results.

## Cartoon-specific guardrails

The Phase 15.1 software record was 7.76 desktop FPS and 16.61 touch-emulated FPS; the Phase 15.2 desktop p95 interval was 283.3 ms. The new model cutaway is a separate scene, so results cannot be substituted for either baseline. Add a proposed budget of four materials maximum for a hero rig, two for nearby LOD, per-venue crowd draws ≤8, and idle non-critical rig evaluation 12–20 Hz. Batch static scenery with spatial boundaries for culling. Warm only the selected venue and teams, evict unused asset banks after state transitions and cap optional particles per effect. Verify disposal after repeated preview and replay exits. Target one 1024² shared palette/equipment family before adding atlas layers. Prototype material counts are tracked as risks and are outside the proposed hero limit.

## Realistic venue, toss and multiplayer envelope

Within the existing totals, propose ≤70k/125k visible venue triangles and ≤25/42 venue draws on mobile/desktop, with crowd included. Target ≤24/48 MiB resident venue textures and ≤48/96 MiB total mesh/skin/animation residency for the active match and toss. Use a tiled turf atlas with mips, per-sector occlusion and instanced distant crowds. Keep grass blades limited to representative near renders, with no expensive alpha carpet. Allocate one additional two-face atlas and a ≤1,200-triangle coin, with toss guests replacing hidden match actors instead of doubling visible rigs. Reuse the same camera and one optional reflection treatment. Time coin playback simultaneously with loading venue resources and use static fallback at Low.

Keep species rating resolution at lineup or approved context changes and measure ≤0.1 ms p95 per gameplay step for trait lookups. Allocate or resolve toss O(1) per action aside from the precomputed pair table. Measure added lobby/reset and reconnect payload under 1 KiB compressed per event and no added per-tick team/toss data. Version/refetch on resync with bounded retries. Compare duration, CPU/GPU p95, draw calls, triangles, materials, active actor sets and asset disposal across live ball, night, toss, replay and reconnect. A7 hardware acceptance and all quoted budgets remain unverified proposals.
