# Phase 1 · Engine observations

## Phase 15.3B · Stage 2 character roster

Stage 2 uses isolated review workloads and SwiftShader. [Formation and budget results](reconstruction/character-production/ROSTER_PERFORMANCE_REPORT.md)

## Phase 15.3B Stage 1.1 · Paired character performance

Reduced lower LOD geometry, unique hero asset bytes and showcase entry transfer. Paired software results and budget handling remain separate from hardware acceptance. [Detailed before-and-after report](reconstruction/character-production/STAGE_1_1_PERFORMANCE.md)

## Phase 15.3B Stage 1 · Character showcase measurements

The pilot showcase tracks geometry counts, GLB sizes, materials, actual submitted draws, CPU scene-pose time and software-rendered FPS. The stage uses the existing foreground budgets and leaves device and gameplay performance gates open. [Pilot measurements](reconstruction/character-production/PERFORMANCE_REPORT.md)

## Phase 15.3A-R · Feasibility budgets

No new performance claims in this documentation phase. The 60 FPS capable-desktop and stable 30 FPS supported-mobile targets remain open. The revised budget includes realistic turf, crowds, lights, coin toss, assignment and attribute overhead. [Reconstruction budget](reconstruction/PERFORMANCE_BUDGET.md)

## Phase 15.2 · Gameplay and broadcast polish

The paired benchmark uses the Phase 15.1 production build at `8115dd9`, a Phase 15.2 production build, and the same seed 51 Easy Super Over workload. Run `tests/bench/optimization-browser.mjs` with `FEATHER_BENCH_PROFILE=0`. Use `FEATHER_BENCH_LARGE=1` for the 1366 × 768 CSS desktop viewport and `FEATHER_BENCH_TOUCH=1` for 844 × 390 touch emulation. Both use fixed Standard and SwiftShader. See below for the separate Phase 15.1 recovery history.

### Paired software-rendering results

Five fresh Chromium contexts per build and viewport supplied the production-default figures. Three trials ran baseline first and two ran candidate first. The host was the same Linux 6.18.64 workspace with an AMD EPYC 9V45 CPU, two CPUs of quota and Chromium 161 under Xvfb. Actual Standard framebuffers were 1229 × 691 and 760 × 351. The benchmark uses the same seeded Easy Super Over inputs and 6.5-second active-flow sampling interval. Idle screens and the optional profiling passes are separate.

| Measurement | Phase 15.1 | Phase 15.2 | Change |
| --- | ---: | ---: | ---: |
| Desktop software FPS | 7.76 | 6.32 | −18.6% |
| Desktop frame p50 / p95 / p99, ms | 133.3 / 233.3 / 350.0 | 150.0 / 283.3 / 333.4 | +12.5% / +21.4% / −4.7% |
| Touch-emulated software FPS | 16.61 | 13.75 | −17.2% |
| Touch frame p50 / p95 / p99, ms | 50.0 / 133.3 / 166.7 | 83.3 / 116.7 / 183.3 | +66.6% / −12.5% / +10.0% |
| Desktop cold menu, ms | 1210 | 1105 | −8.7% |
| Desktop warm menu, ms | 1647 | 1473 | −10.6% |
| Desktop navigation to playable, ms | 1602 | 1674 | +4.5% |
| Touch cold menu, ms | 744 | 705 | −5.3% |
| Touch warm menu, ms | 858 | 873 | +1.8% |
| Touch navigation to playable, ms | 1252 | 1326 | +5.9% |
| Cold transfer, KiB | 295.01 | 298.31 | +1.1% |
| Entry minified / gzip / Brotli, bytes | 43,838 / 17,334 / 15,481 | 45,589 / 18,050 / 16,034 | +4.0% / +4.1% / +3.6% |
| Last draw count, desktop / touch | 15 / 16 | 15 / 15 | 0% / −6.3% |
| Peak submitted triangles median, desktop / touch | 68,820 / 68,820 | 67,308 / 68,820 | −2.2% / 0% |
| Post-GC heap after Quick Match exit, desktop / touch, MiB | 11.89 / 12.02 | 11.92 / 12.12 | +0.03 / +0.10 MiB |

The browser collected 240 and 218 active intervals on desktop and 502 and 438 on touch for Phase 15.1 and 15.2 respectively. Desktop p95 sample ranges were 200.0–316.6 ms and 233.3–366.7 ms. Touch p95 ranges were 100.1–199.9 ms and 116.6–133.4 ms. Median observed actor pose CPU per desktop frame was 1.96 and 2.04 ms. One explicitly profiled run per build and viewport reported CPU render time of 4.10 → 3.10 ms on desktop and 3.20 → 2.70 ms in touch emulation. Its software GPU timer reported 65.9 → 149.5 ms and 73.1 → 46.1 ms respectively. These four instrumented readings are isolated observations. They do not identify the cause of the desktop frame-time regression. The default workload includes the revised camera framing.

Software performance acceptance remains open. The cold menu was quicker, but the first full match interaction was slower in both viewport medians and desktop p95 worsened. The 60 FPS desktop and stable 30 FPS mobile targets still require real hardware under A7.

### Match resource retention and network

The five-match shared-keyboard workload used `FEATHER_BENCH_MATCHES=5 node tests/bench/local-browser.mjs` against each fixed-Standard production preview. Phase 15.1 played 41.0 seconds of active match time and Phase 15.2 played 47.0 seconds. Post-GC heap at the first and fifth result was 14.96 to 15.61 MB on Phase 15.1, and 15.15 to 15.77 MB on Phase 15.2. Exit heap was 15.01 and 15.08 MB respectively. Both returned to one scene, five meshes, five geometries, one material, zero textures and zero replay bytes. Post-exit DOM nodes were 1,480 and 1,485. The five matches per build provide repeat-play evidence. A longer retention profile is still needed.

Each network build used one 60-second loopback sample at eight rooms and 16 clients. Build the same `tests/bench/online.ts` driver with Rolldown `--platform node --format esm --external ws` into `node_modules/.cache`. Run under Node with `--expose-gc`, and set `FEATHER_BENCH_SOCKET=packed FEATHER_ACTIVE_ROOMS=1 FEATHER_SOAK_ROOMS=8 FEATHER_SOAK_SECONDS=60 FEATHER_SOAK_ONLY=1`. The server and load generator run in separate processes.

| Metric | Phase 15.1 | Phase 15.2 |
| --- | ---: | ---: |
| Matches completed | 8 | 8 |
| Server ticks | 57,601 | 57,594 |
| Bandwidth per client, KiB/s | 18.49 | 18.49 |
| Server CPU, % of one core | 4.68 | 4.15 |
| Synchronous room tick CPU, ms | 0.02647 | 0.02322 |
| Server event-loop p95, ms | 10.68 | 10.67 |
| After-GC heap start → end, MiB | 9.80 → 11.30 | 9.75 → 11.33 |
| Slow frames | 0 | 0 |

Both runs released all rooms, connections and replay bytes at shutdown. The short samples do not establish production capacity. Wire shapes, input validation and the 120 Hz authority are unchanged.

## Phase 15.1 · Performance recovery

Comparison revisions are Phase 14 `87d4a98e`, Phase 15 `0a41abee` and the recovery runtime `783d359`. The Phase 15 build used its runtime-equivalent `f38ccb7` checkout. The source diff for the client, server, HTML, public assets and lockfile between those two Phase 15 commits was empty. Measurements use Node 24.22.3 on Linux 6.18.64, an AMD EPYC 9V45 virtualized workspace with two CPUs of quota, and a local production HTTP server. The network load generator and server use separate Node processes. Browser numbers are headed Chromium on Xvfb and SwiftShader. The Standard framebuffer was 1229 × 691 for the 1366 × 768 desktop viewport and 760 × 351 for 844 × 390 touch emulation. Adaptive scaling was off. No hardware GPU or physical device was sampled.

### Corrections and scope

- Babylon converts a plain position array to a fresh `Float32Array` before calling `bufferSubData` on each upload. Each actor now writes directly to a reusable typed position array. Constrained joints reuse shoulder, hand, middle and direction vectors. A separate NullEngine benchmark repeats the same 12-species pose workload and measures JavaScript processing. NullEngine does not exercise WebGL buffer upload.
- Foreground meshes now draw before the sky and retain the depth buffer for the sky pass. This gives the renderer the opportunity to reject hidden background fragments. Geometry, contact markers and animation cadence are unchanged. The full frame sample includes other runtime work, so it cannot isolate the sky reorder or establish shader compilation as the dominant cost.
- The original venue metadata request followed renderer import and initialization. The request now begins alongside the import. Resource Timing measures when each begins and ends. A single shared lease prevents duplicate fetches. This removes a dependency in the request chain, while menu and match readiness still include browser and renderer work.
- Online peers that negotiate `feather-packed-v1` receive independent complete snapshots. Named snapshot fields become a versioned tuple and 68 eligible three-decimal pose components become signed 24-bit values, encoded once per shared frame. Out-of-range or higher-precision frames use their number array. Packed snapshots bypass deflate. Legacy clients still receive version 1 JSON with negotiated compression. Client commands, validation, acknowledgments, pause and recovery use the existing authoritative 120 Hz path.
- Diagnostics add a 15-minute recording buffer, a frame graph in the existing HUD, interval percentiles, long-frame counts, actual reported framebuffer dimensions and effective quality, startup and first match loading, CPU times, resources and network statistics where connected. The browser writes the JSON download locally. Recording and diagnostics are opt-in.

### Reproduce the comparisons

1. Build each revision with `npm ci && npm run build` under Node 24 in its own worktree. Serve its Vite production preview on port 4175 and run the current branch's `tests/bench/optimization-browser.mjs` against it. Set `FEATHER_BENCH_DIST` to that build's `dist` path. Use `FEATHER_BENCH_PROFILE=0 FEATHER_BENCH_LARGE=1` for desktop or `FEATHER_BENCH_PROFILE=0 FEATHER_BENCH_TOUCH=1` for touch emulation. Keep the system otherwise idle. The three build orders are 14/15/15.1, 15.1/14/15 and 15/15.1/14, with two, two and one fresh contexts per build and viewport. Seed 51, Easy, Super Over and identical timing inputs drive a 6.5-second gameplay window. Each sample navigates cold through first match entry before a warm reload in the same context. Cold starts use fresh contexts in the same per-batch browser. Browser GPU and disk caches can still warm between contexts. Menu readiness measures an actionable menu control. Navigation-to-playable includes cold startup and match setup. The reported release is from the local HTTP preview.
2. For orthogonal pose and parity workloads run `node_modules/.bin/rolldown tests/bench/pose.ts --platform node --format esm --no-codeSplitting --file node_modules/.cache/pose.mjs`, then `node node_modules/.cache/pose.mjs`. Replace `pose` with `optimization-parity` for the seeded fixtures and compare full stdout with `diff -u`. Use the same drivers in each tree.
3. Run the local rematch resource workload against each preview using `FEATHER_BENCH_MATCHES=5 node tests/bench/local-browser.mjs` on the recovery tree. Record forced-GC heap, DOM counters, per-result replay size, and the engine's idle resource counts.
4. Bundle `tests/bench/online.ts` with Rolldown for Node and `--external ws` into `node_modules/.cache/online.mjs`. Run with `node --expose-gc node_modules/.cache/online.mjs`. Use the same driver and client-only `src/core/online/packed.ts` in baseline worktrees with their server code intact. Set `FEATHER_BENCH_SOCKET` to `plain`, `legacy`, `threshold`, `concurrency` or `packed`. The threshold variant uses 1400 bytes and the concurrency variant uses one deflate worker slot. Set `FEATHER_ACTIVE_ROOMS=1 FEATHER_SOAK_ONLY=1 FEATHER_SOAK_ROOMS=32 FEATHER_SOAK_SECONDS=15` for the transport screen. Use 60 seconds for paired active matches, then 300 seconds for separate candidate soaks at 1, 8 and 32 rooms. For the separate latency run, unset active and soak-only flags and use three seconds with one room. Timed commands, reconnect and skipped snapshots are application-delay tests. The sustained runs use loopback.


### Three-way browser results

Values are medians of five independent contexts per revision and viewport. The percentage column compares recovery with Phase 15. Browser FPS uses active frame intervals. Percentiles are calculated per run and then summarized by median. The workload presented 277 / 210 / 222 active desktop intervals and 636 / 598 / 577 touch-emulated intervals for Phases 14 / 15 / 15.1.

| Metric | Phase 14 | Phase 15 | Phase 15.1 | Change from Phase 15 | Recovery status |
| --- | ---: | ---: | ---: | ---: | --- |
| Desktop software FPS | 9.80 | 6.98 | 7.09 | +1.6% | Below Phase 14 |
| Desktop frame p50 / p95 / p99, ms | 100.0 / 200.0 / 300.0 | 133.4 / 316.5 / 349.9 | 133.4 / 233.3 / 283.4 | 0% / −26.3% / −19.0% | p95 still above Phase 14 |
| Touch-emulated software FPS | 18.86 | 19.54 | 17.91 | −8.3% | Below both comparisons |
| Touch frame p50 / p95 / p99, ms | 50.0 / 100.0 / 149.9 | 50.0 / 100.0 / 133.4 | 50.0 / 116.7 / 166.6 | 0% / +16.7% / +24.9% | Tail regressed |
| Desktop cold menu, ms | 1515 | 1402 | 1250 | −10.8% | Improved in this run |
| Desktop warm menu, ms | 1082 | 1348 | 1288 | −4.5% | Slower than Phase 14 |
| Desktop menu to playable, ms | 513 | 686 | 511 | −25.5% | Recovered |
| Desktop navigation to playable, ms | 2043 | 2067 | 1786 | −13.6% | Improved |
| Touch cold menu, ms | 1165 | 983 | 803 | −18.3% | Improved in this run |
| Touch warm menu, ms | 610 | 743 | 733 | −1.3% | Slower than Phase 14 |
| Touch menu to playable, ms | 405 | 603 | 453 | −24.9% | Slower than Phase 14 |
| Touch navigation to playable, ms | 1580 | 1591 | 1413 | −11.2% | Improved |
| Cold transfer per navigation, KiB | 333.67 | 293.18 | 294.50 | +0.5% | 11.7% below Phase 14 |
| Warm transfer per navigation, KiB | 1.76 | 4.10 | 4.10 | 0% | Above Phase 14 |
| Entry minified / gzip / Brotli, bytes | 1,231,049 / 327,042 / 262,389 | 39,580 / 15,640 / 13,961 | 42,807 / 16,882 / 15,060 | +8.2% / +7.9% / +7.9% | Phase 14 entry savings retained |
| Last draw count, desktop / touch | 15 / 16 | 15 / 16 | 15 / 16 | 0% | Stable |
| Peak submitted triangles | 68,820 | 68,820 | 68,820 | 0% | Stable |
| Sampled desktop scene pose cost, ms | 1.12 | 1.35 | 1.67 | +23.7% | Full scene cost remains open |
| Sampled touch scene pose cost, ms | 0.75 | 0.59 | 0.62 | +5.1% | Below Phase 14 |
| Post-GC desktop heap after exiting Quick Match, MiB | 11.81 | 11.83 | 11.86 | +0.3% | Comparable |

Desktop FPS ranges were 6.77–10.00, 5.88–7.64 and 6.67–7.99. Touch ranges were 17.95–22.31, 14.76–21.54 and 16.09–19.90. Desktop cold menu times ranged from 655–2080 ms, 991–1769 ms and 998–1297 ms. Touch cold times ranged from 416–1359 ms, 606–1250 ms and 525–1043 ms. The distributions overlap. These contemporary trials use a cold-match-first order and preserve the preceding phase's historical report separately.

The initial Phase 15 venue fetch started 251–1064 ms into desktop navigation. Recovery started it at 65–113 ms, while the engine chunk was still in flight on every trial. Desktop navigation-to-playable improved with the overall build. The timing data alone cannot isolate other contributors such as software shader and driver work. Smaller startup downloads alone did not predict cold readiness in the original trials, and moving backdrop work did not demonstrate recovery of touch frame pacing. This software data does not resolve the hardware FPS gate.

### Final-build timing confirmation

The final source build `0cd9cd9` received five additional runs per viewport after the full browser suite. Conditions and driver were the same as the interleaved comparison. This last block ran on its own, so timing drift between blocks remains possible. The desktop block collected 239 active intervals and the touch block collected 500.

| Metric | Phase 14 | Phase 15 | Final Phase 15.1 | Change from Phase 15 |
| --- | ---: | ---: | ---: | ---: |
| Desktop software FPS | 9.80 | 6.98 | 7.79 | +11.6% |
| Desktop frame p50 / p95 / p99, ms | 100.0 / 200.0 / 300.0 | 133.4 / 316.5 / 349.9 | 133.4 / 233.3 / 316.6 | 0% / −26.3% / −9.5% |
| Desktop cold menu, ms | 1515 | 1402 | 978 | −30.2% |
| Desktop warm menu, ms | 1082 | 1348 | 1445 | +7.2% |
| Desktop menu to playable, ms | 513 | 686 | 457 | −33.4% |
| Desktop navigation to playable, ms | 2043 | 2067 | 1474 | −28.7% |
| Touch-emulated software FPS | 18.86 | 19.54 | 15.24 | −22.0% |
| Touch frame p50 / p95 / p99, ms | 50.0 / 100.0 / 149.9 | 50.0 / 100.0 / 133.4 | 66.6 / 116.7 / 133.4 | +33.2% / +16.7% / 0% |
| Touch cold menu, ms | 1165 | 983 | 684 | −30.4% |
| Touch warm menu, ms | 610 | 743 | 762 | +2.5% |
| Touch menu to playable, ms | 405 | 603 | 526 | −12.7% |
| Touch navigation to playable, ms | 1580 | 1591 | 1185 | −25.5% |
| Cold transfer per navigation, KiB | 333.67 | 293.18 | 295.01 | +0.6% |

The final FPS ranges were 6.46–9.63 desktop and 13.54–18.06 with touch emulation. Cold menu ranged from 870–1555 ms and 598–753 ms respectively. The sampled desktop scene pose cost ranged from 0.91–1.49 ms with a 1.07 ms median despite the earlier block's 1.67 ms median. Touch pose cost ranged from 0.63–1.24 ms with a 0.99 ms median. These blocks show workload and scheduling variation and do not establish consistent full-scene pose recovery.

### Isolated character pose workload

Five warmed trials per build each drew 180 poses for all 12 bird species. Babylon NullEngine median microseconds per actor pose were 18.42 on Phase 14, 18.21 on Phase 15 and 17.13 on recovery. The ranges were 16.88–20.00, 17.64–21.60 and 15.66–22.17 respectively. Recovery's median was 5.9% lower than Phase 15 with overlapping variation. The workload isolates pose generation in JavaScript. It excludes browser GPU uploads and cannot account for the higher full-scene desktop pose cost.

### Online transport comparison

Each primary run played active deliveries for 60 seconds on loopback at 32 rooms and 64 clients. Phase 14 used uncompressed JSON, Phase 15 used its legacy compressed JSON and recovery used negotiated packed snapshots. These are one-run samples per revision. The same driver recorded server CPU separately from load-generator CPU.

| Metric | Phase 14 | Phase 15 | Phase 15.1 | Change from Phase 15 |
| --- | ---: | ---: | ---: | ---: |
| Wire KiB/s per client | 24.52 | 13.53 | 18.52 | +36.9% |
| Server CPU, % of one core | 8.29 | 18.00 | 8.14 | −54.8% |
| Synchronous room tick CPU, ms | 0.01436 | 0.01333 | 0.01385 | +3.9% |
| Server event-loop p95, ms | 10.77 | 10.81 | 10.78 | −0.3% |
| Server ticks in 60 s | 230,377 | 230,361 | 230,412 | +0.02% |
| Complete matches | 32 | 32 | 32 | 0% |
| Server heap change after collection, KiB | +592.91 | +569.48 | +2,027.47 | +1,457.99 KiB |
| 200 ms delay, general command ack p95, ms | 309.35 | 311.64 | 311.63 | <0.1% |

Packed snapshots retained a 24.5% bandwidth saving versus Phase 14 with process CPU close to Phase 14 in this workload. The Phase 15 bandwidth saving was larger. The short-run heap increase is an observed retention difference. Memory stability requires checking the extended run and the cleanup counters separately. All three runs closed with zero rooms, connections and replay bytes.

The transport screen changed one option at a time on the recovery server. Each row is one 15-second active-fielding sample at 32 rooms and 64 clients, before a full match could finish. All five stayed near 120 ticks per room per second and closed with no remaining rooms or connections.

| Snapshot transport | Wire KiB/s per client | Server CPU, % of one core | Heap growth after collection, KiB | Event-loop p95, ms |
| --- | ---: | ---: | ---: | ---: |
| Plain uncompressed | 24.25 | 10.71 | 1789 | 10.77 |
| Existing deflate at 512 bytes, four slots | 13.25 | 20.18 | 1789 | 10.78 |
| Deflate threshold raised to 1400 bytes | 24.25 | 10.43 | 1841 | 10.75 |
| Deflate concurrency lowered to one slot | 13.26 | 23.97 | 1777 | 10.85 |
| Packed with deflate bypassed | 18.30 | 9.77 | 1829 | 10.69 |

The existing deflate path increased process CPU versus plain JSON under the same server and workload. Raising the threshold removed the wire savings. A single slot retained the wire savings and increased CPU in this sample. Packed snapshots were selected because they retained savings over plain JSON without the large CPU cost of deflate. The extra bytes versus Phase 15 and the software graphics regressions keep Gate B open pending further work or owner approval of the measured trade-offs.

| Added RTT | Ack p95 Phase 14, ms | Ack p95 Phase 15, ms | Ack p95 recovery, ms | Recovery release / swing ack, ms |
| --- | ---: | ---: | ---: | ---: |
| 0 ms | 9.92 | 8.88 | 11.65 | 15.46 / 8.10 |
| 50 ms | 85.79 | 86.30 | 83.59 | 84.91 / 78.27 |
| 100 ms | 160.75 | 160.34 | 162.02 | 159.20 / 156.33 |
| 150 ms | 235.12 | 236.59 | 235.71 | 227.14 / 230.28 |
| 200 ms | 309.35 | 311.64 | 311.63 | 300.27 / 305.79 |
| 100 ms with jitter, skips and stall | 185.47 | 185.31 | 184.96 | 154.49 / 140.18 |

Each condition issued 12 general commands, one timed release and one timed swing per revision. Timed commands were accepted and both clients agreed on the scorecard. All three builds recovered from the 500 ms receive stall in the jitter-and-skips case and accepted a resumed seat. These are application-delay and loopback results, without transport-level WAN emulation or physical input-to-paint timings.

### Sustained packed server runs

Three serial five-minute loopback runs exercised real deliveries, fielding commands and automatic online rematches. Server heap was sampled after collection at the start, each minute and the end. The load generator ran in a separate process.

| Rooms / clients | Matches completed | Server ticks | Wire KiB/s per client | CPU, % of one core | Event-loop p95, ms | Post-GC heap by minute, MiB |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1 / 2 | 6 | 35,994 | 18.55 | 1.63 | 10.49 | 9.12, 10.25, 10.42, 10.50, 10.49, 10.53 |
| 8 / 16 | 48 | 287,913 | 18.55 | 2.83 | 10.63 | 9.74, 11.31, 11.54, 11.68, 11.53, 11.76 |
| 32 / 64 | 192 | 1,151,699 | 18.55 | 7.02 | 10.79 | 10.89, 12.83, 12.33, 12.77, 11.53, 11.97 |

The three sampled schedules recorded zero slow frames and 6 / 49 / 215 rejected commands respectively under scripted play. These counters include commands attempted as play changes phase. Each shutdown reported zero connections, rooms and replay bytes. Heap increased during warm-up and fluctuated after the first minute. The runs do not establish production capacity or long-duration leak freedom. The first transport-screen invocation looked for the Phase 15 pose bundle in the wrong checkout. Using each comparison tree's cache resolved it and all five transport variants ran.

### Local rematch resources

Each revision played five complete shared-keyboard matches in one Chromium context. This workload used scripted simulation time for inputs and wall time for rendering. Play across the five matches took 34.9 / 40.4 / 38.6 seconds for Phase 14 / 15 / the first recovery runtime. After forced garbage collection, heap across the five result cards grew from 14.90 to 15.53 MB on Phase 14, 14.92 to 15.63 MB on Phase 15 and 14.88 to 15.59 MB on the initial recovery build. Replay storage was 85.1–85.7 kB per sampled result. The idle diagnostics recovered to a single scene and no recorded replay after exit. These sampled heap trends do not establish sustained stability.

The first recovery build still held the last hidden Local Multiplayer panel after leaving. Its post-exit document had 2,570 DOM nodes and 171 listeners, versus 1,448 nodes and 154 listeners before opening the lazy mode. The exit path now clears the closed panel's children while retaining the deliberate mode cache and delegated controls. The final five-match rerun took 41.6 seconds of play. It started at 1,463 nodes and ended at 1,481 after exit, versus 2,570 after exit on the first recovery build. Listener counts were 154 before mode entry and 171 after exit on both recovery builds, consistent with the mode's retained delegated listeners and browser resources. The final ground reported one scene, five meshes, five geometries, one material, zero textures and zero replay bytes. Post-GC heap was 15.04 MB after exit, compared with 15.01 MB before the panel correction. The DOM fix removes the hidden match tree. The repeat workload does not demonstrate a reduction in total retained heap.

An additional final-build run completed 15 local matches in 121.1 seconds of active play. Post-GC result heap was 15.11 MB after the first match, 15.68 MB after the fifth, 16.02 MB after the tenth and 16.23 MB after the fifteenth. Replay stayed between 85,136 and 85,680 bytes per result. Exit returned to 15.53 MB, 1,480 DOM nodes versus 1,463 before entry, one scene, five meshes, one material, zero textures and zero replay bytes. This accounts for retained DOM and scene resources. The remaining upward result-heap trend has no confirmed allocation root cause and merits a longer allocation profile before claiming stability.

### Seeded gameplay parity

The complete driver outputs match byte-for-byte for 30 seeded fixtures over the six difficulties. The common SHA-256 was `8627e0b38043d7c6b292d6e34c68fc827f0b9125666750bc564b5cbd0c6e3cbc`. Rendering and packed transport do not enter the rules or save code.

### Functional verification

The correction passed clean dependency installation, lint, strict type checks, 264 headless cases, 13 standalone network cases, both production builds and 92 headed browser cases. The headed run took 27.6 minutes and completed Chromium desktop, touch emulation, Firefox and WebKit in a single invocation. The initial diagnostics overlay regression was fixed and rerun before the complete matrix. The largest Vite graphics chunk still triggers the 500 kB build warning and is 614.04 kB minified. The final entry is 43,838 bytes minified, 17,334 gzip and 15,481 Brotli.

### Owner-assisted A7 procedure

1. On a real Windows 11 desktop or laptop, install Node.js 24, Git, and current Chromium or Edge. Checkout the recovery commit and run `npm ci` and `npm run build`. Run `npm run preview -- --host 127.0.0.1 --port 4175` for testing on that computer. Visit `http://127.0.0.1:4175` in a normal browser window with hardware acceleration enabled.
2. For Android and iOS, bind the preview to `0.0.0.0` on the same trusted private LAN. On the phone open the Windows host's private IPv4 address on port 4175 in current Chrome on Android or Safari on iOS. Permit inbound access only on the Windows private network profile and stop the server after testing. Put the phone in landscape. Also test touch input after an orientation change and foreground return.
3. Record exact model, CPU, GPU, RAM, OS and browser build, refresh rate, native resolution, power mode, starting temperature and preset. Use Standard at fixed scale for comparison, then Low and High as appropriate to the agreed device. Collect five cold navigations using fresh profiles or cleared site cache and five warm reloads. Record both menu readiness and first match readiness. Use regular graphics settings throughout each recording.
4. Open **Engine diagnostics** with **I** or the diagnostics button. Press **Start benchmark**, close the panel and play the same Quick Match setup on each device. Use Easy, Super Over, the same two teams and venue and successive rematches for up to 15 minutes. Play both innings and use real controls, replays and rematches. Reopen diagnostics, press **Stop benchmark** if still recording, then **Export JSON**. Repeat for each agreed preset. Keep JSON per run and note observed input response, thermal state, battery use, interruptions and background changes.
5. Compare the recorded active FPS and interval tails with the 60 FPS capable-desktop and stable 30 FPS supported-mobile targets. The approximate frame budgets are 16.67 ms and 33.33 ms. Send the JSON and device observations for the certification record. Agree exact device models and what counts as sustained performance before using the results to close A7. A7 is blocked while this hardware evidence is unavailable.

## Phase 15 · Optimization workload and device certification

The controlled browser comparison uses headed Chromium with SwiftShader at 844 × 390 CSS pixels, one browser context at a time. Start a production preview on port 4175 and run `node tests/bench/optimization-browser.mjs`. Each build gets three fresh browser contexts with a warm repeat in the same context. The driver uses the initial Quick Match seed of 51, chooses Easy and Super Over, opens the diagnostics and drives the live timing controls. It records local navigation and resource transfer sizes, Chrome script time, an active frame sample, submitted triangles and JavaScript heap after forced collection and exit. Keep adaptive scaling off for fixed-preset comparisons. Record actual user interaction separately on physical devices. Headed Chromium reports RAF cadence, which includes the software rendering and normal browser work.

Run `tests/bench/optimization-parity.ts` from both source trees with the project's Rolldown binary and compare stdout with `diff -u`. To compare the network, run `tests/bench/online.ts` from each source tree with the same `FEATHER_SOAK_SECONDS`. The measured server runs in a separate child process from the load generator. Use `--external ws` when bundling the driver to `node_modules/.cache/` and pass `--expose-gc` to Node. The harness measures wire bytes, serialization and simulation time, scheduler delay, the server's CPU and post-collection heap, and complete matches and rematches where the run reaches those states. Round-trip delay and snapshot skips are applied at the harness boundary.

### Paired results

Tests used Node 24.22.3 and Chromium 161.0.8219.4 on Linux 6.18.64 with Xvfb and SwiftShader. The x86-64 workspace reported an AMD EPYC 9V45 with a two-CPU cgroup quota. Standard quality used 1229 × 691 and 760 × 351 framebuffers at the desktop and touch-emulation viewports. The software measurements below are medians unless stated otherwise. There are no hardware samples. The proposed cold-transfer budget is a recommendation for later review.

| Metric | Phase 14 | Phase 15 | Change | Conditions and sample size | Target | Status |
| --- | ---: | ---: | ---: | --- | --- | --- |
| Desktop viewport active FPS, profiler on | 8.48 | 7.24 | -14.6% | SwiftShader, 3 trials | 60 physical | Hardware unverified |
| Desktop viewport p50 frame interval, ms | 116.60 | 133.30 | +14.3% | SwiftShader, 3 trials | Physical A7 | Software value |
| Desktop viewport p95 frame interval, ms | 200.00 | 216.70 | +8.3% | SwiftShader, 3 trials | Physical A7 | Software value |
| Desktop viewport p99 frame interval, ms | 233.40 | 300.00 | +28.5% | SwiftShader, 3 trials | Physical A7 | Software value |
| Desktop viewport cold menu, ms | 823.7 | 1,390.3 | +68.8% | SwiftShader, 3 trials | Reduce | Regressed |
| Desktop viewport warm menu, ms | 933.8 | 693.5 | -25.7% | SwiftShader, 3 trials | Reduce | Improved |
| Desktop viewport first match interactions, ms | 694.6 | 858.9 | +23.7% | SwiftShader, 3 trials | Reduce | Regressed |
| Desktop viewport cold JS execution, ms | 197.02 | 49.59 | -74.8% | SwiftShader, 3 trials | Reduce | Improved |
| Desktop viewport pose CPU, ms per rendered frame | 1.063 | 1.941 | +82.6% | SwiftShader, 3 trials | Reduce | Regressed |
| Desktop viewport last draw count | 15 | 15 | +0.0% | SwiftShader, 3 trials | Retain visibility | Comparable |
| Touch emulation active FPS, profiler on | 19.44 | 17.58 | -9.5% | SwiftShader, 3 trials | 30 physical | Hardware unverified |
| Touch emulation p50 frame interval, ms | 50.00 | 50.00 | +0.0% | SwiftShader, 3 trials | Physical A7 | Software value |
| Touch emulation p95 frame interval, ms | 100.00 | 116.70 | +16.7% | SwiftShader, 3 trials | Physical A7 | Software value |
| Touch emulation p99 frame interval, ms | 133.30 | 150.00 | +12.5% | SwiftShader, 3 trials | Physical A7 | Software value |
| Touch emulation cold menu, ms | 489.1 | 675.4 | +38.1% | SwiftShader, 3 trials | Reduce | Regressed |
| Touch emulation warm menu, ms | 452.9 | 579.0 | +27.8% | SwiftShader, 3 trials | Reduce | Regressed |
| Touch emulation first match interactions, ms | 310.5 | 459.0 | +47.8% | SwiftShader, 3 trials | Reduce | Regressed |
| Touch emulation cold JS execution, ms | 94.59 | 15.67 | -83.4% | SwiftShader, 3 trials | Reduce | Improved |
| Touch emulation pose CPU, ms per rendered frame | 1.083 | 0.868 | -19.9% | SwiftShader, 3 trials | Reduce | Improved |
| Touch emulation last draw count | 15 | 16 | +6.7% | SwiftShader, 3 trials | Retain visibility | Comparable |
| Cold startup transfer, KiB | 333.67 | 293.18 | -12.1% | Local production HTTP, 3 trials per viewport | ≤350 proposed | Pass against proposal |
| Warm startup transfer, KiB | 1.76 | 4.10 | +133.3% | Same HTTP cache and contexts, 3 trials | Reduce | Regressed |
| Entry file, bytes | 1,231,049 | 39,580 | -96.8% | Production Vite output, 1 build each | Reduce | Improved |
| Entry file, gzip | 327,042 | 15,640 | -95.2% | Production Vite output, 1 build each | Reduce | Improved |
| Entry file, brotli | 262,389 | 13,961 | -94.7% | Production Vite output, 1 build each | Reduce | Improved |
| Peak submitted triangles | 68,820 | 68,820 | +0.0% | SwiftShader, 3 trials | Preserve geometry | Stable |
| Heap after third local match and exit, MiB | 14.14 | 14.04 | -0.7% | Post-GC, 1 initial match plus 2 rematches | Stable | Comparable |
| Replay bytes per sampled local result | 85,408 | 85,408 | +0.0% | 3 match results per build | Preserve bounded replay | Stable |
| Quick Match simulation, µs/tick | 2.886 | 2.688 | -6.9% | Headless, 4 × 25 matches per build | Reduce | Improved |
| AI batting choice, µs | 28.27 | 25.83 | -8.6% | Headless, 3,000 calls per build | Reduce | Improved |
| Wire bandwidth, KiB/s per client | 22.44 | 12.02 | -46.4% | 32 rooms and 64 clients, 60 s per build | Lower | Improved |
| Server ticks in window | 230,432 | 230,432 | +0.0% | 32 rooms and 64 clients, 60 s per build | Near 230,400 | Stable |
| Synchronous room tick CPU, ms | 0.00904 | 0.00669 | -26.0% | 32 rooms and 64 clients, 60 s per build | Lower | Improved |
| Server process CPU, % of one core | 5.19 | 12.78 | +146.2% | 32 rooms and 64 clients, 60 s per build | Lower | Regressed |
| Server event-loop p95, ms | 10.56 | 10.76 | +1.9% | 32 rooms and 64 clients, 60 s per build | Stable | Comparable |
| Command acknowledgment p95 at 200 ms RTT, ms | 312.09 | 309.43 | -0.9% | 12 non-timed commands per build | Comparable | Comparable |
| Physical desktop and mobile FPS | Unverified | Unverified | — | 0 agreed physical devices | 60 FPS desktop, 30 FPS mobile | A7 blocked |

Cold browser runs varied with initialization and software shader compilation. Splitting the entry reduced transfer and script work while moving some loading cost to asynchronous startup and first mode entry. Remaining graphics modules still take part in the first stadium draw. The Vite warning applies to the largest Babylon-heavy chunk. Candidate GL timer samples reported 87.8–116.8 ms at desktop size and 23.1–26.6 ms in touch emulation. The Phase 14 browser supplied no equivalent GPU timer readout, so those GPU timings have no baseline comparison.

The three-match local workload returned to one scene, five meshes, five geometries, zero runtime textures and zero replay bytes on both builds. The final sampled result retained 85,408 replay bytes per build. The configured recorder upper bound remains 413,440 frame bytes for its ring, eight archived clips and a distinct latest delivery. Post-GC heaps for the three Phase 14 results were 14.93, 15.29 and 15.39 MB. Phase 15 recorded 14.92, 15.10 and 15.31 MB. The sequence captures warm caches and evidence under a short repeat workload.

The same career fixture produced a 30,054-byte career record and 1,279,604-byte combined export on both builds. League and Cup evidence remained 983,033 and 266,501 bytes. One sample per build measured serialization at 3.8 → 7.3 ms, restore at 83.5 → 89.1 ms and migration at 108.5 → 79.4 ms. The save architecture and schema are unchanged. The single timing sample does not establish persistence gains or regressions.

### Network condition and soak details

The 60-second tests at 1, 8 and 32 rooms measured the match server in a separate process. The server completed nearly 120 fixed ticks per room per second. The first driver exercised delivery inputs and sustained snapshot emission. It did not finish its scripted matches during those samples. The separate active-fielding sample supplements it with throw attempts and rematches. Negotiated compression roughly halved wire throughput while increasing total server CPU at the largest tested load. The synchronous pose and serialization path became cheaper. Neither build reported a slow scheduler frame, and shutdown released the sockets, rooms and replay bytes. These loopback samples do not establish production capacity.

| Added RTT | Ack p95 Phase 14, ms | Ack p95 Phase 15, ms | Phase 15 release / swing ack, ms | Outcome |
| --- | ---: | ---: | ---: | --- |
| 0 ms | 8.9 | 11.7 | 9.1 / 11.0 | Both timing commands accepted and scores agreed |
| 50 ms | 87.8 | 87.1 | 76.4 / 79.2 | Both timing commands accepted and scores agreed |
| 100 ms | 161.2 | 159.8 | 159.2 / 154.3 | Both timing commands accepted and scores agreed |
| 150 ms | 234.4 | 235.3 | 223.7 / 230.7 | Both timing commands accepted and scores agreed |
| 200 ms | 312.1 | 309.4 | 303.6 / 303.1 | Both timing commands accepted and scores agreed |
| 100 ms with jitter and skips | 182.6 | 184.7 | 156.2 / 149.7 | Both timing commands accepted and scores agreed |

Each delay case ran 12 general commands and one timed release and swing per build. The jitter case dropped every eighth visual sample and included a 500 ms TCP receive stall before a full resync. Both builds recovered and the two clients in each case converged on the same authoritative score. Reconnection followed each case. The client indicates a sent input before the acknowledgment. This report measures acknowledgment latency and scores separately, and leaves physical input-to-paint measurement open.

### Production-default frame pacing

A second isolated set kept the profiler closed during gameplay. The median of three samples per build is reported below. Diagnostic numbers were read only after collecting the frame intervals.

| Metric | Phase 14 | Phase 15 | Change | Conditions and sample size | Target | Status |
| --- | ---: | ---: | ---: | --- | --- | --- |
| Desktop viewport FPS | 7.62 | 7.23 | −5.1% | SwiftShader, Standard, 3 per build | 60 on physical desktop | Software regressed, A7 unverified |
| Desktop p50 / p95 / p99, ms | 133.3 / 216.7 / 283.4 | 149.9 / 250.0 / 266.7 | +12.5% / +15.4% / −5.9% | 146 / 152 active intervals | 16.67 ms on physical desktop | Software p95 regressed |
| Touch-emulated FPS | 19.33 | 19.64 | +1.6% | SwiftShader, Standard, 3 per build | 30 on supported phones | Comparable, A7 unverified |
| Touch p50 / p95 / p99, ms | 49.9 / 116.6 / 149.9 | 50.0 / 116.7 / 150.0 | +0.2% / +0.1% / +0.1% | 355 / 369 active intervals | 33.33 ms on physical phones | Comparable |
| Active-fielding bandwidth, KiB/s per client | 24.52 | 13.49 | −45.0% | 8 rooms, 16 clients, 60 s per build | Reduce | Improved |
| Active-fielding matches completed | 8 | 8 | 0% | Same 60 s workload | Preserve match completion | Pass |
| Active-fielding server CPU, % of one core | 4.04 | 6.04 | +49.5% | Same 60 s workload | Lower | Regressed |

The unprofiled desktop repetitions ranged from 7.14 to 8.94 FPS on Phase 14 and 5.38 to 11.66 FPS on Phase 15. The touch ranges were 16.19–19.90 and 16.46–21.56 FPS. Diagnostics overhead alone cannot account for the desktop median regression. At the large Standard framebuffer, submitted triangle counts stayed at the same peak and the candidate software GPU timer reported roughly 88–117 ms of draw time. Shader and raster cost merit further profiling on a representative GPU. Online picture updates retain the 30 Hz cap used in Phase 14. The authoritative server runs at 120 Hz.

Use `FEATHER_BENCH_PROFILE=0` for the default-path comparison, `FEATHER_BENCH_LARGE=1` for the desktop viewport and `FEATHER_BENCH_TOUCH=1` for the touch viewport. Use `FEATHER_ACTIVE_ROOMS=1 FEATHER_SOAK_SECONDS=60` for the active-fielding server variant. The fixed-setup load scenarios used the same settings and actions on both revisions, with seeds assigned by the server.

### Graphics presets

| Setting | Low | Standard | High |
| --- | --- | --- | --- |
| Fixed scale relative to DPR and pixel cap | 0.72 | 0.90 | 1.00 |
| Minimum adaptive scale | 0.50 | 0.64 | 0.77 |
| DPR cap and pixel budget before scaling | 1.25 and 1.10 Mpx | 1.50 and 2.10 Mpx | 1.75 and 2.60 Mpx |
| Near / far ordinary fielder pose interval | 8 / 16 ticks | 5 / 12 ticks | 4 / 8 ticks |
| Spectator density multiplier on authored venue | 0.45 | 0.80 | 1.00 |
| Ground grain | Broad layer | Broad and fine layers | Broad, fine and pitch-wear layers |

Contact participants use the full pose path. Geometry caps follow the venue presets. Lighting and shadows use the existing stylized stadium shaders, the context requests WebGL antialiasing, and the game has no runtime texture packs or postprocessing stack. Replay effects and weather visuals still follow the existing presentation and venue settings. The adaptive algorithm uses a visible frame budget of 33.3 ms in Low and 16.7 ms in Standard and High, with a 33.3 ms target during online presentation. These are adjustment settings. They do not certify achieved FPS.

### A7 physical certification

| Device class | Workload and preset | Status |
| --- | --- | --- |
| Capable desktop or laptop | Native display, High and Standard, mouse and keyboard | Awaiting agreed device |
| Integrated-graphics laptop | Native display, Standard and Low | Awaiting agreed device |
| Budget Android | Landscape, Low and adaptive, touch | Awaiting agreed device |
| Mid-range Android | Landscape, Standard and adaptive, touch | Awaiting agreed device |
| Higher-performance Android | Landscape, High and Standard, touch | Awaiting agreed device |
| Supported iOS device | Landscape Safari, Standard and Low, touch | Awaiting agreed device |

For each agreed device record model, CPU, GPU, RAM, OS, browser build, display refresh rate, resolution, framebuffer, power mode and starting temperature. Measure three cold and three warm starts. Play seeded two-innings fixtures for 15 minutes at each chosen setting, including multiple venues, background and foreground transitions, orientation changes and a rematch. Capture frame p50/p95/p99, FPS, input-to-visible response, heap and renderer resources where supported. Record battery change and the thermal state at start and finish. Compare against the official 16.67 ms desktop and 33.33 ms mobile frame budgets. The three-start and 15-minute sampling plan is a proposed procedure. Software rendering and touch emulation cannot resolve A7.


## Phase 14 · Online server and snapshot latency

The Node loopback benchmark ran on Node 24.22.3 in a Cloud workspace reporting an AMD EPYC 9V45 CPU and a two-CPU cgroup quota. It measured three seconds per scale after room creation, toss and run-up, using real WebSockets and the 120 Hz scheduler. The per-room CPU figure includes the match host and snapshot serialization. The retained heap figure includes the benchmark clients in the same process and amortizes startup allocations.

| Rooms | Active clients | Room ticks | Snapshots | Mean ms per room tick | KiB/s per client | Mixed heap KiB per room | Shutdown ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2 | 360 | 120 | 0.15009 | 21.38 | 1381 | 1.20 |
| 8 | 16 | 2,880 | 976 | 0.03096 | 21.73 | 187 | 0.67 |
| 32 | 64 | 11,520 | 3,840 | 0.02481 | 21.38 | 62 | 1.15 |

All three samples reported zero slow scheduler frames and zero retained rooms, connections and replay bytes after shutdown. Packet schema validation averaged 4.13 μs over 100,000 type-checked packets. Reconnect plus first resynchronized snapshot took 1.76–6.54 ms in the five local repetitions. The test caps allowed 64 clients from one address for the largest sample. These short tests do not establish production capacity or validate a hosting target.

Each delay case made 12 eligible non-timed gameplay commands. The harness added half the selected delay in each direction for the measured round trip. Snapshot delay is the harness delay from socket receipt to client delivery. The final case also delays snapshots by a cyclic adjustment of up to 28 ms in either direction and skips every eighth snapshot to model application-visible loss. Real WebSockets use ordered TCP, so this case exercises recovery from delayed, missing or stale visual samples at the application boundary.

| Added RTT | Measured RTT p50 / p95 ms | Snapshot delay p50 / p95 ms | Command feedback p50 / p95 ms | Snapshot jitter estimate ms | Older samples dropped |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0 ms | 1.3 / 2.76 | 0 / 0 | 9.14 / 41.10 | 2.23 | 0 |
| 50 ms | 70.39 / 76.15 | 26.30 / 39.68 | 99.96 / 103.09 | 15.26 | 0 |
| 100 ms | 103.34 / 108.65 | 50.42 / 60.62 | 159.41 / 186.91 | 7.20 | 0 |
| 200 ms | 201.35 / 206.49 | 100.21 / 130.94 | 304.24 / 311.49 | 26.40 | 0 |
| 100 ms with jitter and skips | 101.52 / 131.60 | 50.49 / 91.31 | 160.53 / 201.36 | 22.39 | 8 |

All 60 measured commands were accepted. The client holds or interpolates confirmed poses and makes zero authoritative corrections because it does not predict physical outcomes. The snapshot harness observed p95 ball displacement of 3.18–5.22 m between successive rendered sample poses during live motion. That figure includes ordinary ball travel and is not prediction error. A 200 ms path plus browser stalls can make the timing window materially harder even when a non-timed command succeeds. Competitive calibration and physical device measurements remain open.

The independent headed Chromium benchmark used two browser contexts at 844 × 390 CSS pixels with 760 × 351 framebuffers on Linux Xvfb with SwiftShader. Across two five-second samples from delivery setup through release, the clients recorded 36 and 37 animation-frame intervals. The median intervals were 133.3 and 133.4 ms. Both p95 intervals were 183.4 ms, and p99 was 183.4 and 200 ms. This software-rendered dual-client sample was visibly slow and leaves physical-device pacing under A7. After exit, diagnostics reported one scene, five meshes, five draw calls and zero replay bytes.

Reproduce the Node sample with `npx rolldown tests/bench/online.ts --platform node --format esm --external ws --file ./node_modules/.cache/feather-online-bench.mjs` followed by `node --expose-gc ./node_modules/.cache/feather-online-bench.mjs`. For the headed browser measurement, serve the built game and local server on port 4174 and run `node tests/bench/online-browser.mjs`.

## Phase 13 · Local routing, frame pacing and rematch cleanup

Benchmarks ran separately from regression testing. The Node input microbenchmark submitted two actions from different players and drained them on one fixed tick. It processed 180,000 two-player batches in 45.69 ms, or 0.254 μs per batch. The second benchmark used 40 completed seeded Local Quick Cricket fixtures after five warm-up matches. Across 479,713 ticks, the local gate and router averaged 0.186 μs per tick. The existing simulation averaged 2.131 μs per tick. The routing figure is about 8.7% of simulation time in this sample. There is one authoritative game step per tick. These samples exclude rendering and browser event delivery.

The headed browser benchmark used Chromium SwiftShader on Linux Xvfb at 844 × 390 with a 760 × 351 framebuffer. It played three Super Over fixtures on the same setup, entering two rematches. The scripted inputs released and returned the ball through the UI. The benchmark advanced simulation time with the visible timing band and measured intervals between real browser callbacks.

| Local fixture | Active frame samples | p50 / p95 / p99 interval | Result meshes | Replay bytes | Heap after GC |
| --- | ---: | --- | ---: | ---: | ---: |
| First match | 101 | 71.4 / 86.8 / 88.4 ms | 21 | 85,408 | 14,901,780 bytes |
| First rematch | 101 | 73.6 / 84.6 / 86.6 ms | 21 | 85,408 | 15,132,884 bytes |
| Second rematch | 127 | 72.6 / 84.0 / 87.6 ms | 21 | 85,408 | 15,334,444 bytes |

Replay storage stayed flat across the three samples. The stadium returned to one scene, five meshes, zero textures and zero replay bytes on exit. Heap after GC rose from 9.36 MB on cold entry to 14.81 MB after exit. That retained amount includes the browser renderer's warmed code and assets. Three matches do not establish a long-run memory trend. The reported frame intervals reflect this software-rendered workload. Physical keyboard, touch, frame pacing and device certification remain A7 work.

The entry bundle measured 1,229.73 kB minified and 328.45 kB gzip. This is up 1.84 kB and 0.57 kB from Phase 12. The lazy local code measured 31.65 kB minified and 10.90 kB gzip. Its CSS measured 4.41 kB minified and 1.57 kB gzip. The prior main-chunk warning remains.

Reproduce headless with `npx rolldown tests/bench/local.ts --platform node --format esm --file /tmp/feather-local.mjs` and `node /tmp/feather-local.mjs`. Serve the production build on port 4175 and run `node tests/bench/local-browser.mjs` for the browser sample.


## Phase 12 · Career storage and interface

Measurements ran separately from regression testing. Node 24.22.3 built a career with 150 measured successful training attempts and all twelve items, plus complete Classic League and Cup seasons at seed 51. The career envelope without the seasons was 30,054 bytes. The combined envelope was 1,279,604 bytes JSON and 81,922 bytes gzip as an offline size measurement. The production store uses structured records.

| Journal | After one fixture | After ten fixtures | Complete |
| --- | ---: | ---: | ---: |
| Premier League, 69 fixtures | 14,798 bytes | 143,740 bytes | 983,033 bytes |
| World Cup, 19 fixtures | 14,644 bytes | 137,249 bytes | 266,501 bytes |

Serialization took 3.64 ms, validated restore took 82.30 ms and v1-to-v2 migration with both evidence journals took 84.82 ms. The Node process reported 5.40 MB before the sample and 17.76 MB after GC with original, restored and migrated data retained.

A headed Chromium SwiftShader run on Linux Xvfb at 844 × 390 measured 220.1 ms from confirming a fresh career through detecting the IndexedDB save confirmation on the next frame. The current profile held 1,056 bytes of JSON. Chromium estimated 73,728 allocated bytes under IndexedDB for that test origin. Reloading and opening the Career interface took 20.8 ms through the restored status. Switching to Skills and the next animation frame took 16.4 ms. Main JavaScript heap after GC was 9.35 MB at entry and 9.76 MB after restoration. On exit, diagnostics showed one scene, five meshes, zero textures and zero replay bytes. The timings include UI work and browser frame scheduling on this environment. An earlier candidate sample measured 257.2 ms for save and 19.2 ms for restore.

The production entry measured 1,227.89 kB minified and 327.88 kB gzip, up 25.17 kB and 9.37 kB from Phase 11. The lazy career bundle was 16.14 kB minified and 6.21 kB gzip, with 2.18 kB of lazy CSS. The large-entry warning persists. Browser quotas vary by device, profile and origin and may change under storage pressure. A7 remains pending.

Reproduce the headless sample with `npx rolldown tests/bench/career.ts --platform node --format esm --file /tmp/feather-career.mjs` and `node --expose-gc /tmp/feather-career.mjs`. Serve the production build on port 4175 and run `node tests/bench/career-browser.mjs` for the browser sample.


## Phase 11 · Tournament throughput and lifecycle

Benchmarks ran separately from regression testing in Node 24.22.3 and headed Chromium SwiftShader on Linux Xvfb. All five headless seasons used the default Quick Cricket format and Normal difficulty with both sides AI-controlled. Initialization includes configuration validation and initial fixture generation. The per-fixture commit timing includes re-adjudicating the evidence and reading the standings. State sizes include the versioned JSON evidence journal and gzip compression measured offline. Browser play keeps the state in memory.

| Season, seed, rules | Fixtures | Init ms | Fixtures/s | Commit and table ms/fixture | Restore ms | JSON bytes | Gzip bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| League, 51, Classic | 69 | 0.70 | 35.07 | 0.95 | 48.51 | 983,033 | 62,292 |
| League, 51, Power | 69 | 0.32 | 33.85 | 0.83 | 46.96 | 989,862 | 62,718 |
| Cup, 51, Classic | 19 | 0.18 | 28.06 | 0.86 | 14.42 | 266,501 | 17,466 |
| Cup, 51, Power | 19 | 0.13 | 31.06 | 0.86 | 14.46 | 266,427 | 17,505 |
| League, 761, Classic | 69 | 0.28 | 31.66 | 0.96 | 45.78 | 995,938 | 63,018 |

The Node process measured 4.77 MB heap before its first season, 11.89–12.01 MB with a completed league plus JSON retained, 7.92–7.94 MB for the Cup equivalents, and 6.25 MB after the five samples and GC. This includes warmed module and engine data.

In the 844 × 390 browser sample, opening a new league from setup to the next animation frame took 7.8 ms. Delegating all 69 fixtures took 2.06 s. Over 124 animation intervals during the batch, p50 was 16.7 ms, p95 was 19.6 ms, and the maximum was 33.5 ms. Chromium delivered no long-task observations in that sample. Main-target JavaScript heap after GC measured 9.36 MB on entry, 11.52 MB after the final, 11.56 MB back at the stadium with the completed season intentionally available, and 10.27 MB after restarting the season. These figures exclude worker and GPU memory. Back at the stadium, diagnostics showed one scene, five meshes, zero textures and zero replay bytes. The worker terminates when the batch completes or the user leaves. Match scenes are opened individually.

The Vite entry is 1,202.72 kB minified and 318.51 kB gzip, up 29.17 kB and 10.51 kB from Phase 10. The on-demand worker is 65.70 kB minified and 25.79 kB gzip. The entry-size warning persists. The browser figures measure Hub work during a software-rendered session. A7 physical-device certification and sustained live-match performance are outside this sample.

Reproduce headless with `npx rolldown tests/bench/tournaments.ts --platform node --format esm --file /tmp/feather-tournaments.mjs`, then `node --expose-gc /tmp/feather-tournaments.mjs`. Serve the production build on port 4175 and run `node tests/bench/tournament-browser.mjs` for the separate headed sample.

## Phase 10 · Broadcast performance

Before presentation changes, the Phase 9 baseline showed a slow software rendering path with approximately 0.53 ms of character pose CPU work and no large change in mesh count. That pointed to measuring the rest of the draw and UI workload. The implementation kept the stadium and species assets, reduced the Standard framebuffer to 90% linear scale and Low to 72%, updated tint uniforms only on change, and stopped redundant idle and paused-replay redraws. No post-processing or new stadium render passes were added.

Rebuilt the Phase 9 reference and Phase 10 candidate and used headed Chromium SwiftShader on the same Linux Xvfb display at 844 × 390. The first Hard Quick Cricket match in each process used the same teams, toss seed and menu inputs. Timing inputs follow the visible threshold, so delivery counts may differ as frames land on different ticks. Standard was selected throughout. Phase 10's Standard framebuffer uses a smaller backing resolution. The benchmark ran separately from browser regressions.

| Build | Balls | Callbacks/s | p50/p95/p99 ms | Framebuffer | Pose ms/frame | HUD ms | Scene ms | Audio ms | Result draws | Result meshes | Replay bytes | Load s | Exit meshes | Exit JS heap bytes |
| --- | ---: | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Phase 9 archive | 24 | 11.16 | 88.8/164.2/220.4 | 844 × 390 | 0.711 | — | — | — | 10 | 21 | — | 0.57 | 5 | 17,654,652 |
| Phase 10 broadcast off | 17 | 12.06 | 82.8/155.9/209.6 | 760 × 351 | 0.674 | 0.265 | 1.805 | 0.200 | 10 | 21 | 0 | 0.93 | 5 | 17,317,156 |
| Phase 10 broadcast on | 17 | 13.83 | 69.0/128.2/174.0 | 760 × 351 | 0.591 | 0.228 | 1.591 | 0.000 | 10 | 21 | 136816 | 0.52 | 5 | 18,444,492 |

Broadcast-on measured +23.9% callback throughput versus Phase 9 and +14.7% versus broadcast-off in the first-match samples. HUD and scene CPU timings are means over active match frames, excluding asynchronous GPU completion. Audio time covers scheduling the last cue, excluding ongoing device-side processing and music decode. The broadcast-on rematch measured 13.61 callbacks/s and retained 172,720 bytes of replay data at its result. After exit it retained zero replay bytes and five meshes. Broadcast-on exit heap follows two matches. The Phase 9 and broadcast-off exits follow one. Cue scheduling sometimes fell below timer resolution. These short observations cannot establish long-session stability or physical-device performance.

The Vite entry changed from 1,151.10 kB minified and 299.97 kB gzip to 1,173.55 kB and 308.00 kB. The 96 kbps menu MP3 is a separate lazy-loaded asset. The existing chunk warning remains. See [the benchmark driver](../tests/bench/power-browser.mjs). A7 remains open.

## Phase 9 · Stadium rendering

Measured separately from the regression suite. Archived Phase 8 build and Phase 9 build were served in turn on port 4175, using the same headed Chromium SwiftShader and Linux Xvfb display at 844 × 390. One Hard Quick Cricket match per row used the same two sides and the same release and swing thresholds. The live callbacks can land on different ticks. The match sample is small and each venue uses different playing conditions.

| Build and venue | Balls | Active callbacks | Callbacks/s | p95 ms | Pose ms/frame | Result draws | Result meshes | Exit meshes | Exit JS bytes after GC |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Phase 8 Feather Arena | 17 | 1012 | 19.16 | 82.2 | 0.527 | 10 | 21 | 5 | 16,141,944 |
| Phase 9 Feather Arena | 20 | 838 | 15.06 | 100.0 | 0.526 | 11 | 21 | 5 | 17,326,228 |
| Phase 9 Oceanview Standard | 20 | 860 | 16.36 | 88.8 | 0.498 | 15 | 21 | 5 | 18,001,324 |
| Phase 9 Oceanview Low | 20 | 1031 | 18.57 | 84.8 | 0.482 | 11 | 21 | 5 | 17,395,792 |

Feather Arena throughput fell 21.4% in this sample and p95 interval rose 17.8 ms. Pose timing was effectively flat, with one additional draw in the result snapshot. We moved crowd tint and signage to vertex shading and reduced flagship seat geometry before the final run. Oceanview Low measured 13.5% higher throughput than Standard in a separate match with reduced static geometry and spectator work. The sample does not isolate the cost of individual GPU features or control the ball count. Draw counts are result snapshots. No new textures, independent crowd rigs, per-frame static buffer uploads or new material passes were used. Scene switches disposed the previous five mesh groups after creating replacements. Exit memory includes retained engine and template caches. This is software-rendering evidence.

The entry bundle grew from 1,133.82 kB minified and 292.77 kB gzip to 1,151.10 kB minified and 299.97 kB gzip. The prior chunk warning persists. The independent [headless venue study](BALANCE_REPORT.md) advanced 820,586 fixed simulation ticks across 96 fixtures. Device certification remains open under A7.

Reproduce with `node tests/bench/power-browser.mjs off 1` for both Feather Arena builds and `node tests/bench/power-browser.mjs off 1 oceanview Standard` or `node tests/bench/power-browser.mjs off 1 oceanview Low` for the variants.

## Phase 8 · Feather Power

The isolated headless study ran the same 144 seeded pairs from the [balance report](BALANCE_REPORT.md). Simulation and policy processing averaged 3.40 μs/tick in Classic and 3.35 μs/tick with powers enabled, including outcome and delivery mix. This measures the full tick rather than attributing the difference to a specific method. It excludes Babylon, browser layout and audio.

Rendered the archived Phase 7 build and the new build in the same headed Chromium SwiftShader session environment on Linux Xvfb at 844 × 390. In each configuration, the browser played two Hard Quick Cricket matches with Flamingo Royals against Crow Strikers. The driver made the same choices in all conditions and activated Precision Delivery when eligible in enabled games. Release and swing use the live HUD on the first frame after the threshold. This causes ball and frame counts to vary. The active HUD was visible during 262 of the measured callbacks after 5 player activations.

| Build and mode | Balls | Active callbacks | Active seconds | Callbacks/s | p95 ms by match | Mean pose ms/frame | Result draws | Result meshes | Exit JS bytes after GC |
| --- | ---: | ---: | ---: | ---: | --- | ---: | --- | --- | ---: |
| Phase 7 reference | 44 | 2790 | 136.13 | 20.49 | 80.9/83.0 | 0.502 | 11/12 | 21/21 | 18,326,360 |
| Phase 8 Classic | 36 | 2364 | 113.17 | 20.89 | 84.1/78.5 | 0.463 | 10/10 | 21/21 | 17,313,292 |
| Phase 8 Feather Power | 41 | 2550 | 124.71 | 20.45 | 82.1/79.7 | 0.440 | 10/12 | 21/21 | 18,709,448 |

In this workload, Classic changed callback cadence by +1.9% versus Phase 7 and enabling powers changed it by -2.1% versus Phase 8 Classic. The two-match samples are small. Short matches, different delivery mixes and host variability limit inference. The earlier 20.87 callbacks/s used a different workload and is recorded below. All builds returned to five scene meshes after exit. Effects used DOM and CSS without additional geometry or particle systems.

The minified Vite entry grew from 1,124.24 to 1,133.82 kB, or 289.51 to 292.77 kB gzip. The existing chunk warning remains. A7 physical-device verification remains open.

Serve each production build on port 4175 and run `node tests/bench/power-browser.mjs off 2` or `node tests/bench/power-browser.mjs on 2` separately from browser regression runs. The Phase 7 build supports the off command. Use the [paired fixture](../tests/bench/power.ts) for headless timing.

## Phase 7 · Franchise rendering

The pooled active callback rate improved from 20.52 to 20.87/s (+1.7%). Mean final-innings character work changed from 0.607 to 0.428 ms/frame (-29.5%). Three short matches cannot separate host variability, delivery mix and visual differences. Physical certification is open under A7.

We rebuilt eb12506 before the changes, then measured the Phase 7 production build on the same Linux Xvfb display using headed Chromium SwiftShader at 844 × 390. Run npm run build, serve dist with Vite preview on 127.0.0.1 port 4175, then run `node tests/bench/browser.mjs` separately from test workloads. It inspects all twelve species and drives three Super Overs with the default sides. The old temporary sides and new Pigeon/Chicken sides produce different ball counts. Wall-clock observations include active run-up, batting and fielding. Callback cadence is a pacing proxy. The preliminary Phase 7 measurement (17.11/s) overlapped other checks and was excluded from this comparison.

### Phase 6 fresh baseline

| Match | Balls | Active callbacks | Active seconds | Callbacks/s | Pose ms/frame | Result draws | Post-GC JS bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 10 | 590 | 30.027 | 19.65 | 0.696 | 15 | 17,119,856 |
| 2 | 7 | 499 | 24.413 | 20.44 | 0.560 | 14 | 17,352,172 |
| 3 | 7 | 540 | 24.962 | 21.63 | 0.566 | 11 | 17,412,320 |

### Phase 7 isolated run

| Match | Balls | Active callbacks | Active seconds | Callbacks/s | Pose ms/frame | Result draws | Post-GC JS bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 5 | 514 | 22.914 | 22.43 | 0.413 | 14 | 17,629,396 |
| 2 | 9 | 684 | 33.920 | 20.16 | 0.438 | 14 | 18,371,184 |
| 3 | 8 | 570 | 27.887 | 20.44 | 0.433 | 11 | 18,417,772 |

The renderer updates a position buffer per posed actor. Each mesh retains its own mutable positions. The bounded 32-entry cache shares source geometry across compatible appearances, excluding player ID, world scale and distant numbers. Outfielders outside the camera skip redundant evaluation and buffer writes. Nearby and distant outfield poses use five- and twelve-tick intervals respectively, with exceptions for changed actions, contact cues and holders. The bowler, keeper and batters retain full updates. One shared material and 21 match meshes remain. Draw counts are result samples and vary with camera and visibility. After exit both runs returned to five meshes and geometries. Post-GC exit heap changed from 16,907,264 to 17,943,144 bytes with templates retained. This sample does not establish long-session memory stability.

The Vite entry grew from 1,110.43 to 1,124.24 kB minified and from 283.30 to 289.51 kB gzip. The chunk warning remains. There are no new audio or model downloads.

## Phase 6 · Procedural birds

Run `npm run build`, preview on port 4175 and execute `node tests/bench/browser.mjs` on a headed display, separately from test workloads. This expanded Phase 5 benchmark opens the showcase first, constructs all twelve species, then plays three Super Overs at 844 × 390. The host used Xvfb and Chromium SwiftShader. Inputs are submitted on animation frames, so delivery counts vary.

| Match | Balls | Active callbacks | Active seconds | Callbacks/s | Pose ms/frame | Draws at result | Post-GC JS heap bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 10 | 521 | 30.541 | 17.1 | 0.611 | 15 | 17,121,968 |
| 2 | 8 | 589 | 32.847 | 17.9 | 0.619 | 12 | 17,345,740 |
| 3 | 6 | 399 | 22.354 | 17.8 | 0.605 | 14 | 17,426,292 |

Pose timing sums CPU pose evaluation, rigid transformations and vertex buffer submissions across actors, averaged over the final innings view. It excludes GPU completion. Prior to camera culling, all three result frames used 19 draws. Culling reduced draw counts. The measured callback rate still fell from the Phase 5 30.1–32.6 range. Treat that as a regression on this host. Investigate GPU transformation and update bandwidth on representative physical devices before A7 acceptance.

The scene used one material, one scene and zero textures. Mesh and geometry counts were 5 in the stadium, 6 in the showcase, 21 in matches (13 player meshes) and 5 after exit. JS heap after forced collections measured 9,187,296 bytes initially, 13,511,512 after inspection and 16,914,232 after exit. The last result was 304,324 bytes above the first. Templates remain cached. This sample does not establish long-session stability or GPU memory usage.

The twelve cold showcase builds measured 1.1–32.9 ms each, median 3.6 ms. Training geometry ranged from 3,300 to 5,520 vertices. Character files downloaded separately at runtime total zero bytes. The procedural source is bundled. Vite entry index-n4T3J0br.js was 1,110.43 kB minified and 283.30 kB gzip, up 9.48 kB gzip over Phase 5. The existing chunk warning remains. Offline GLBs are excluded.

## Phase 5 · Quick Match measurements

Node 24.22.3 on the Cloud Linux host. Run separately from Playwright. Compile into a temporary CommonJS directory outside the project.

```sh
npx tsc --ignoreConfig --target es2022 --module commonjs --types node --strict --skipLibCheck --outDir /tmp/quick-bench tests/bench/quick.ts
node --expose-gc /tmp/quick-bench/tests/bench/quick.js
```

After five warm-ups, four batches of 25 Normal Quick Cricket matches replayed seeds 0 through 24 with fixed batting and bowling inputs. Each batch produced 210,265 ticks and 527 deliveries. Elapsed times were 545.90, 527.31, 752.77 and 665.04 ms. The aggregate **3.08 µs per simulation tick** includes setup, clock, prediction, AI, fielding, rules and snapshots. Isolated calls after 100 warm-ups averaged 59.62 µs for a batting decision, 0.74 µs for a bowling decision and 39.53 µs for a field prediction over 3,000 trials each on a fixed input. Post-GC Node heap in bytes was 5,734,320 warm, then 6,048,096 / 6,036,824 / 6,044,120 / 5,985,576.

### Browser

Use `npm run preview -- --host 127.0.0.1 --port 4175` with the production build, then run `node tests/bench/browser.mjs` on a headed display. The harness uses actual animation frames, clicks the green timing region and collects JavaScript heap through Chromium DevTools. The measurements preceded a singular result label and slider keyboard fix. The final build size below includes those edits.

| Completed Super Over | Deliveries | Active rAF samples | Active seconds | Callbacks/s | Post-GC heap bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 10 | 916 | 30.392 | 30.1 | 11,850,344 |
| 2 | 7 | 768 | 24.811 | 31.0 | 12,043,780 |
| 3 | 7 | 826 | 25.302 | 32.6 | 12,178,608 |

Headed Chromium with SwiftShader, Xvfb, 844 × 390. Active samples include run-up, batting and fielding. JavaScript heap started at 9,148,132 bytes and returned to 11,558,316 after exit. The first to third result increased by 328,264 bytes. These short samples cannot exclude leaks or establish GPU memory use. Meshes moved from 5 to 35 and back to 5 with one scene and one material throughout. Idle exit recorded zero draws per second. Callback cadence is a software rendering observation. Physical desktop and handset targets remain unverified under A7.

Vite entry index-CuCKZ2S5.js measured 1,092.11 kB minified and 273.82 kB gzip. The large chunk warning remains. This is 15.26 kB gzip above the Phase 4 entry.

## Phase 4 · Headless scoring workload

The existing Vite entry remains index-DB43BwlU.js, 1,050.36 kB minified and 258.56 kB gzip, including the previous chunk warning. No rules code is pulled into practice. No GPU, DOM or server is required for this benchmark.

Run from the repository root after npm ci with Node 24. The output path is a temporary directory outside the ESM package.

```sh
npx tsc --ignoreConfig --target es2022 --module commonjs --types node --strict --skipLibCheck --outDir /tmp/feather-bench tests/bench/rules.ts
node --expose-gc /tmp/feather-bench/tests/bench/rules.js
```

After 50 warm-up matches, five batches of 100 Feather T20 matches yielded 1,000 innings and 120,000 legal deliveries. Each innings used a single every third delivery and otherwise dots. Each pair ended tied. Timings include setup, validation, cloned facts, adjudication, score updates, retained history within a match and result resolution. Full snapshot exports and forced collections are outside the timer.

| Run | Elapsed | Deliveries per second |
| --- | ---: | ---: |
| Concurrent browser workload | 1,338.12 ms | 89,678 |
| Isolated Node 24.22.3 | 911.35 ms | 131,673 |

Post-GC heap in the isolated run measured 4,294,008 bytes after warm-up and 4,406,256, 4,424,200, 4,435,368, 4,421,304 and 4,445,048 bytes after successive batches. The last four samples spanned about 24 kB. This supports bounded behaviour when completed matches are released in this workload. One retained match still stores its full delivery and transition history. Indefinitely repeated tie-breaks, extreme illegal-ball sequences and long-lived archives need separate budgets. Avoid sharing this benchmark with timing-sensitive browser checks.

## Phase 3 production preview

Measured on Debian 13 with Node 24.22.3. These observations describe the cloud test machine.

| Check | Observation |
| --- | --- |
| Entry JavaScript | Vite index-DB43BwlU.js, 1,050.36 kB minified and 258.56 kB gzip. Relative to Phase 2 the increases were 12.73 kB and 4.82 kB. The 500 kB warning remains |
| Simulation | After 1,200 warm-up deliveries, 12,000 fresh sessions cycling the 12 presets at 75% power and centre release took 357.8 ms. Those included 3,186,154 state ticks and 1,002,154 flight ticks, about 29.8 microseconds per complete drill on this run |
| Active rendering | Chromium software WebGL2 at 844 × 390 under Xvfb. Over 24 live deliveries cycling the menu twice, 1,435 animation callbacks in 56.75 s averaged 25.3 per second. The concurrent browser suite shared the display and introduced contention. This measures animation callbacks during active drills, not GPU throughput |
| Scene | Inspection used five meshes. Balls 1, 6, 12, 18 and 24 each had 32. After exit the original five remained. All samples had one scene, one asset entry, one material and zero textures |
| JavaScript heap | CDP Runtime.getHeapUsage after HeapProfiler.collectGarbage measured 9.06 MB in initial inspection, 11.47 after ball 1, 11.75 after 6, 11.97 after 12, 12.01 after 18, 12.05 after 24 and 12.21 after exit. Heap stayed above the cold baseline despite mesh disposal. Repeat over longer sessions before drawing leak conclusions |

A separate 12-delivery run after the browser suite finished recorded 1,085 animation callbacks in 27.36 seconds, or 39.7 per second, at the same resolution. The scene again went from five to 32 to five meshes. Post-collection JavaScript heap measured 9.06 MB before entry, 11.47 MB after ball one, 11.84 MB after six, 11.94 MB after twelve and 12.06 MB after exit.

The benchmark compiled src/core/bowling.ts and its imports to CommonJS using the locked TypeScript compiler. It used monotonically increasing seeds, ran to the ready state and timed the batch via performance.now. The browser probe used default power, actual render callbacks and a release attempt when the indicator first reached 49%. Diagnostic sampling intervals were excluded from the callback rate.

The lockfile and runtime dependencies are unchanged. The additional code shares gravity, aerodynamic updates, collision detection, the sphere generator and the stadium shader. The view preallocates 24 ball/guide meshes and reuses them across deliveries. History retains six entries. Asset splitting remains a later profiling decision. Physical phone frame times, driver memory and thermal behaviour have not been measured.

### Recorded trajectory examples

With fresh energy, 75% power, centre release and the delivery's zero-based index as seed, these are physical measurements from the same benchmark. X and Y are the final coordinates at wicket contact or termination beyond the stumps.

| Selection | km/h | First bounce Z (m) | Final X (m) | Final Y (m) |
| --- | ---: | ---: | ---: | ---: |
| Fast | 139.4 | −5.82 | −0.14 | 0.50 |
| Medium | 108.5 | −5.63 | −0.14 | 0.57 |
| In-swing | 122.3 | −6.84 | −0.18 | 0.61 |
| Out-swing | 118.7 | −6.75 | −0.04 | 0.43 |
| Off-spin | 81.3 | −5.46 | 0.58 | 0.88 |
| Leg-spin | 77.9 | −5.27 | −1.19 | 0.93 |
| Yorker | 132.1 | −9.23 | −0.02 | 0.11 |
| Bouncer | 137.1 | −1.79 | −0.42 | 1.80 |
| Slower | 91.4 | −6.40 | −0.08 | 0.45 |
| Full length | 122.0 | −7.91 | −0.06 | 0.29 |
| Good length | 118.9 | −5.22 | −0.14 | 0.59 |
| Short length | 115.9 | −3.12 | −0.31 | 1.15 |

The automated comparison additionally uses identical seeds across all selections and checks opposite movement, guide agreement, stamina and common-target separation.

## Phase 2 production preview

Vite emitted index-nNoNzAhl.js at 1,037.63 kB minified and 253.74 kB gzip. The chunk warning remains. Practice adds a blade and ten ball/trail meshes sharing the stadium shader. Exit restores five inspection meshes. Software WebGL on a virtual display is functional test evidence only. Physical-device performance remains unmeasured.

**Build** · 0.1.0 · Windows, Node 24.14.1, Vite production preview on loopback. Headless WebGL2 with software rendering available. Playwright ran one browser worker at a time.

| View | Drawing buffer observed | Scene footprint at first inspection |
| --- | --- | --- |
| Chromium desktop | 1366 × 768 | 1 scene, 1 catalog entry, 5 meshes, 1 material, 0 textures |
| Chromium touch emulation | 844 × 390 | Same |
| Firefox | 1280 × 720 | Same |
| WebKit | 1280 × 720 | Same |

The desktop run repeated stadium disposal and loading 50 times. Each other project repeated five times. The scene, mesh, asset, material and texture counts matched baseline after reload. Stable counts cover the tracked resources. JS heap and GPU allocation peaks still require separate measurement.

The production entry chunk measures about 1,029 kB minified and 250 kB gzip. Vite reports the 500 kB chunk warning. Babylon.js is the sole production package. Measure core imports and startup on target devices before picking a splitting strategy. The render buffer caps at roughly 2.6 million pixels and device scale 1.75.

In the initial software-rendered Chromium run, the diagnostics sampled 5 FPS desktop and 18 FPS in touch emulation while continuously redrawing. The revised renderer redraws the static scene on demand. The final run recorded zero draws per second at rest while the clock continued. The tick rate is 120 Hz. Draws per second during idle time cannot establish moving-scene performance.

A7 remains open. Record physical desktop and handset models, browser, cold transfer, median and tail frame times during sustained camera movement, control latency, peak memory and thermal conditions. Review the 60 FPS desktop and 30 FPS mobile targets on confirmed hardware before accepting a device performance claim.
