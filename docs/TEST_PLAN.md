# Verification plan

## Phase 15.3B · Stage 2 character roster

Run root lint, strict types, both builds, 269 headless cases, 13 standalone network cases and the 30-fixture parity driver. Run the Node model checks and Blender source audit, then review headed desktop and touch emulation. [Stage 2 roster report](reconstruction/character-production/STAGE_2_REPORT.md)

## Phase 15.3B Stage 1.1 · Corrective verification

Validate matching LOD markers, two-handed grip across all sampled phases, planted-foot intervals, atlas reuse, animation transitions, software browser rendering and resource recovery across repeated state switches. [Measurement and replay procedures](reconstruction/character-production/STAGE_1_1_REPORT.md)

## Phase 15.3B Stage 1 · Character checks

Check both Blender sources and six GLBs for required animations and sockets, normalized skin weights, UVs, single atlas, decreasing complexity and shared rig joint count. Headed desktop and landscape touch scenarios cover loading, orbit, playback, frozen marker distance, side-by-side comparison, quality, LOD and scene resource recovery. [Verification](reconstruction/character-production/VALIDATION.md)

## Phase 15.3A-R · Blueprint checks

Validate links, SVG diagram structure, all twelve reconciled roster entries, branch ancestry and executable tree equality. Future acceptance adds rating/format calibration, authoritative team exposure and lifecycle tests, idempotent toss/reconnect and equipment marker checks, without weakening gameplay or hardware gates. [Architecture compatibility](reconstruction/ARCHITECTURE_IMPACT.md)

## Phase 15.3A cartoon verification

Compare source and target refs, preserve baseline menu and batting screenshots and validate all local diagram and specification links. Exercise the isolated release, exact contact, flight follow, salute trigger, restart/miss and touch static-camera behavior. Continue treating screen captures and software WebGL results as presentation evidence. [Observed results](reconstruction/VERTICAL_SLICE_REPORT.md)

## Phase 15.3A isolated verification

Keep the root regression suite green. The experiment tests swipe classification, single contact and a no-input miss using its own deterministic study clock. Capture the release, bat-face contact and post-contact camera in headed Chromium. Check a landscape touch gesture and static-camera mode separately. Experimental results do not replace the production browser or hardware gates. [Prototype report](reconstruction/VERTICAL_SLICE_REPORT.md)

## Phase 15.2 · Gameplay and broadcast polish

Run a clean install, lint, strict client/tool/server type checks, headless tests, client and standalone server builds, the standalone online suite and the complete headed Playwright matrix. Compare 30 seeded matches across six difficulties with `tests/bench/optimization-parity.ts`. New coverage checks swipe direction, dead zones and cancellation boundaries, handed poses, transformed blade-centre alignment, camera easing, replay impact evidence, and presentation-independent scoring. Headed practice checks test a drag, a touch swipe in Chromium, both handed bearings and scene resources after exit. Existing online and local suites verify mode compatibility.

The existing attachment test now checks all three coordinates after transforming the authored blade centre and separately verifies the bat remains rotated. The earlier test expressed the same centre through a Y-only offset for the identity rotation. The release and glove constraints still run across all twelve species. No core, server, persistence or save code changed.

The final `b0c813b` runtime passed `npm ci`, lint, strict type checks, all 269 headless cases, both production builds and all 13 standalone network checks. The complete `npx playwright test --headed` run passed 96/96 in 30.6 minutes, 24 each on Chromium desktop, Chromium touch emulation, Firefox and WebKit. The earlier headed run was interrupted for a reduced-motion camera improvement and discarded as final evidence. The touch-focused run had already passed all five drill and match checks.

During development, the rotated bat initially failed the old identity-transform assertion. The replacement checks the full three-dimensional centre and the bat tilt. A broad camera-update edit failed type checking because two branches referenced the local scene before declaration. Those replay and online branches use their existing invalidation path. A focused rerun used new launch ports after an interrupted process kept the previous port occupied.

All 30 Phase 15.1 and Phase 15.2 fixtures produced byte-identical evidence. The paired output SHA-256 was `8627e0b38043d7c6b292d6e34c68fc827f0b9125666750bc564b5cbd0c6e3cbc`.

## Phase 15.1 · Recovery verification

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run build:server`, `npm test -- tests/integration/online.test.ts` and `npx playwright test --headed`. The single full headed run covers Chromium desktop, Chromium touch emulation, Firefox and WebKit. Run [performance workloads](PERFORMANCE_REPORT.md) separately.

The final clean install, lint, strict client/tool/server type checks, 264 headless cases, client and standalone server builds and 13 standalone network cases passed. A single headed run completed 92/92 in 27.6 minutes, with 23 each on Chromium desktop, Chromium touch emulation, Firefox and WebKit. The extra case in each project verifies local recording, its result summary and JSON export. The local match cases also verify that closing the panel releases its markup. The 30 seeded fixtures matched all three revisions.

Coverage adds a packed and legacy peer pair with exact pose and full resync, benchmark timing and idle exclusions, and actual JSON download during batting practice. Preserve the scene-reset, graphics, career and tournament save, team, replay, network and match assertions. Compare all 30 seeded gameplay fixtures across the three revisions.

The first targeted headed run passed seven of eight cases. The diagnostics panel had covered the zoom control. Restoring its previous scrolling height and placing the benchmark actions above the metrics fixed the issue. The two-test targeted rerun passed, with the camera assertion unchanged.

## Phase 15 · Optimization gate

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run build:server`, `npm test -- tests/integration/online.test.ts` and `npx playwright test --headed`. The complete browser command includes desktop Chromium, touch emulation, Firefox and WebKit in one run. Set `FEATHER_E2E_PORT` and `FEATHER_E2E_SERVER_PORT` when isolating browser runs on a single test host.

Coverage checks preference validation and compatibility, adaptive bounds and recovery, animation-distance hysteresis, exact per-delivery scorecards at distinct fixed-clock presentation frequencies, replay wrap order, lazy module loading and preset switching across reload. Retain existing scene-reset, stadium cycling, replay, tournament, career save, disconnect and reconnect checks. Execute the benchmarks from [Performance Report](PERFORMANCE_REPORT.md) separately.

An initial candidate check caught changing profile numbers in the stable resource-count block used by the existing 50-reload test. The readout now keeps timing above that resource block. The existing test assertion is unchanged. A later audit found that distinct cosmetic configurations could alias in the bind-geometry cache. The corrected key preserves captain markings and equipment colors. The earlier browser run was stopped after 21 passes so the entire matrix could run against the corrected build. An initial Xvfb launch used the wrong keymap path, and an initial Playwright invocation conflated file filters with the project option. Both invocations were corrected. The first network smoke run picked up an empty session lobby before the room-creation response. The benchmark now waits for a lobby with the expected room state and cleans up its child process if the driver disconnects.

The final clean checks passed 262 headless and 12 standalone network cases. The baseline passed 84/84 headed cases. The final uninterrupted candidate matrix passed 88/88 in 30.6 minutes, including the original 84 browser cases and one additional graphics case per project. Physical-device certification remains under A7.

## Phase 14 · Online verification

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npx playwright test --headed`. The Playwright configuration starts the static production preview plus a loopback server. Set `FEATHER_E2E_PORT` to change the static port. The complete suite runs Chromium desktop, Chromium touch emulation, Firefox and WebKit.

The independent Node WebSocket integration suite verifies protocol schemas, versions and sizes, health and origin gating, guest negotiation, private joins, room permissions, compatible queues, cancellation, ready checks, command ownership and ordering, server timing, reconnection credential rotation, expiration, abandonment and cleanup. The host fixture drives two innings and verifies both scorecards and the server-held clip. The interpolation fixture verifies epoch transitions and stale snapshot rejection.

Browser cases open independent browser contexts, create and join a room, select franchises, play a match, reload one client to reclaim its seat, compare both results, inspect scorecards and request a reversed rematch. An isolated outage case checks that players can exit Online Multiplayer and open Batting Practice with no working WebSocket.

Run `npm test -- tests/integration/online.test.ts` for the standalone network suite and `npx playwright test --headed tests/e2e/online.spec.ts` for the focused browser suite. The separate benchmark uses real loopback WebSockets with controlled message delay and intentionally skipped snapshots. See [Performance Report](PERFORMANCE_REPORT.md).

The verified Phase 13 baseline passed 239 headless and 76 headed cases. On the Phase 14 candidate, dependency installation, lint, type checking and the production client and server builds passed. All 249 headless cases passed, including the 10 standalone online cases. The focused headed matrix passed 8/8 before the full headed matrix passed 84/84 in 25.6 minutes. Each browser project passed all 21 cases. Testing used loopback servers and Xvfb on Linux.

Initial browser checks exposed a late-command rejection under software rendering. The server now permits a bounded late window of 48 ticks and still applies input forward from the current tick. The online renderer is capped at 30 updates per second. The timing and reconnect fixtures were rerun after their setup and tick synchronization were corrected.

## Phase 13 · Local play gate

- Verify both default profiles, cross-profile collisions, rejected bindings, same-tick action order, duplicate-edge filtering, key release, focus, pointer cancellation and context reset.
- Exercise the toss, manual release and swing, running versus fielding ownership, both sides' powers, Classic, innings transitions, agreed reverse and before/after scorecard consistency. Compare complete authoritative matches at 30 and 144 Hz with changed input arrival order.
- Browser coverage completes shared-keyboard and touch-pass matches, uses real setup, remapping and timing controls, verifies private handoff, displays and replays the authoritative card and tests rematch, restart, reversal and exit. Retain the Quick Match, career and tournament regressions in all four headed projects.
- Measure routing, simulation ticks, frame pacing, meshes, replay and rematch heap in separate benchmarks. The final gate passed 239 headless and 76 headed cases. [Observed results](PROGRESS.md)

## Phase 12 · Career gate

- Cover all twelve species, names, appearance, roster roles, wicketkeeper compatibility, stats, initial equipment and cosmetic-only impact.
- Verify completed training, measured live drills, XP limits, rating caps, purchase deductions, equipment compatibility, all achievements, title evidence, one-time grants and a complete career through Feather Legend.
- Restore valid journals and profiles. Test version 1 migration, future-version rejection, missing references, invalid currency, backup recovery, denied storage and stale-tab revisions. Verify completed fixtures retain their original lineups.
- Run the complete headed suite on Chromium desktop, touch emulation, Firefox and WebKit. The added journey creates a custom player, trains, earns a stage, unlocks and equips a cosmetic, plays a career match and restores the same career and Cup after reload.
- Benchmark storage, journal growth, migration, browser UI, heap and release of preview resources separately. The final gate passed 230 headless and 68 headed cases. [Observed results](PROGRESS.md)

## Phase 11 · Tournament checks

- The headless tournament suite verifies seeded 66-fixture schedules, alternate legs, full league and cup completions, pool segregation, qualification, bracket progression, final uniqueness, active fixture ownership, cancelled and abandoned fixtures, duplicate results and restore via delivery replay. Numerical cases cover all-out quotas, reduced allocated overs, actual chasing balls, ties, abandonments and the exclusion of Super Overs. Fielding and player totals reconcile with the scorecard.
- Standalone Super Over tests use real MatchManager transitions for ties and successive repeat rounds. Six Challenge tests inspect each bowling, formation, pitch or wind modifier and ensure only legal deliveries use the allowance. Best scores require a completed registered innings.
- The browser suite covers all four competition cards, franchise selection, playing a live league fixture, standings and player statistics, deterministic delegation to the final, Cup group and knockout screens, two trophy ceremonies, restart, Super Over rematch, windy Six Challenge and a same-seed retry. It uses the visible delivery meter and authoritative controls. Chromium desktop uses keyboard entry and the touch project uses taps on the primary controls.
- Retain all 185 Phase 10 headless cases and all 56 Phase 10 browser cases. Run the expanded headed suite with Chromium desktop, touch emulation, Firefox and WebKit in a single run. Confirm cleanup via the stadium diagnostics after returning from a live fixture. The final gate passed 205 headless and 64 headed browser cases. [Observed results](PROGRESS.md)

## Phase 10 · Presentation

- Keep all 179 Phase 9 headless tests and all 52 browser cases. Verify settings validation, safe locked audio, event classifications, caption deduplication, scoreboard sources, awards, replay state and bounded memory, and lesson progression.
- Run targeted Chromium, touch, Firefox and WebKit coverage for splash, settings persistence, keyboard and touch inputs, lessons, both innings, captions and replay without score mutation. Run the complete headed matrix together after targeted tests.
- Test the difficult timing paths by advancing the existing simulation clock and observing its visible meter or screen transition. Preserve the real keyboard or pointer inputs and original assertions.
- Run the independent rendering comparison with the same viewport and fixed input schedule on Phase 9 and Phase 10. Report intervals and outcomes with presentation enabled and disabled. Keep A7 physical-device tests separate.

## Phase 9 · Stadium acceptance

- Verify all catalogue and home-ground references, six anchor positions per stadium, seven pitch presets, exact swept ellipse crossing, boundary saves and catches, bounded placement and deterministic wind and gusts.
- Complete a fixture at each venue, initialize all five formats there, compare a windy fixture at 30, 60 and 144 Hz, preserve a neutral reference scorecard and replay every recorded ball.
- The headed venue case previews all eight environments, checks pitch and weather controls, completes a windy Feather Power fixture and a dry Classic rematch, cycles camera anchors and checks the scene returns to five meshes. Preserve all 48 existing cases across Chromium, touch, Firefox and WebKit.
- Execute clean install, lint, typecheck, headless tests, build and headed browser tests. Run balance and renderer benchmarks separately. See [progress](PROGRESS.md), [performance](PERFORMANCE_REPORT.md) and [balance](BALANCE_REPORT.md).

## Phase 8 · Feather Power

- Unit trials cover versioned definitions, charge thresholds, duplicate delivery IDs, stale and invalid input, fixed-tick expiry, cooldown across innings IDs, physical launch outcomes, catch and slide limits, and no-ball and free-hit rewards.
- Integration completes Classic and enabled matches. Compare full snapshots at 30 Hz and 144 Hz, replay every recorded ball, verify reset, and check that the CPU earns charge and uses the same rules.
- The headed browser case charges Precision Delivery from live play, activates it with F or touch, observes cooldown, completes the card, changes franchise and completes a Classic rematch. Retain all 44 Phase 7 browser cases.
- Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npx playwright test --headed`. See [progress](PROGRESS.md) for observed results and the [performance report](PERFORMANCE_REPORT.md) for isolated measurements.

## Phase 7 · Franchise acceptance

1. Start at eb125068f6cbb9ee9af2aa7fcac3500b00adff95. Use Node 24 and run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, then `npx playwright test --headed` with the configured browsers. The original 152 headless and 40 browser cases remain in the suite.
2. The new unit suite checks identity uniqueness, all skills, leader membership, keeper eligibility, reserve replacements, quotas, all 132 ordered fixtures × five formats × two strips, kit brightness and species. Integration cases finish matches at all six levels, assert card ownership, verify isolation on restart and compare scores across cosmetic changes.
3. The gallery browser case visits all twelve crests, opens both squads, attempts invalid leadership, changes captain and keeper, starts Giants vs Guardians, drives the HUD through both innings, checks names, switches sides and verifies five meshes after exit. The same case runs on Chromium, touch emulation, Firefox and WebKit. Existing cases cover showcase, practice modes, manual controls and context cleanup.
4. Repeat the [controlled trial](BALANCE_REPORT.md) and [software benchmark](PERFORMANCE_REPORT.md) separately. Check both kits on physical screens, close camera readability, and colour-vision accessibility before production approval. Record defects and reruns in [progress](PROGRESS.md).

## Phase 6 · Bird validation

- tests/unit/birds.test.ts exercises every species, profile and action, validates finite geometry, indices, kits, invalid mappings, scaling and transitions, and instantiates independent renderers under Babylon NullEngine. It compares constrained grip and bat positions, checks disposal, observes throw, catch, running, release and impact ticks in a seeded match, and reconciles the complete snapshot with the unobserved fixture.
- tests/e2e/birds.spec.ts visits all species, checks the action list, camera controls, kit and marker display, starts two matches and checks 21 active and five resting meshes. The unchanged Quick Match journey plays both innings and restarts. Retain all 36 previous tests in the four-project matrix.
- Inspect training silhouettes under one jersey colour. Review stance, equipment and head clearance on short and tall models. Import all twelve files per the [manifest](ASSET_MANIFEST.md). Perform sustained physical-device checks separately from automated browser and [benchmark](PERFORMANCE_REPORT.md) runs. See [progress](PROGRESS.md) for results.

## Phase 5 · Physical matches

Use the same six verification commands as Phase 3. Keep benchmarks in [the separate performance procedure](PERFORMANCE_REPORT.md). The outcomes are recorded in [progress](PROGRESS.md).

| Fixture | Required evidence |
| --- | --- |
| tests/unit/field.test.ts | One to four runs, return after crossing, diving through a turn, break timing and correct runner, eight restricted formations, forecast isolation, separation, catch height, drops, saves, keeper stumping, short, long and relay throws |
| tests/integration/quick.test.ts and tests/quickFixture.ts | Both innings in each format including early wins and all-out finishes. Seeded chase, defense and tie. Identical histories at 30, 60 and 144 Hz. Unique scoring contexts, synchronized totals, bowler changes, extras, free hits, pause and field constraints. Compare 200 decisions per tier for timing, accuracy and delivery variety. Change later inputs after perception and compare decisions |
| tests/e2e/quick.spec.ts | Play a Super Over with manual options in each project. Go through toss, pause, scorecard, batting, run commands, break, map, release, catch, dive, return and target commands, result and rematch setup. Exit to both practice modes and verify inspector mesh count. Time is controlled through performance.now with the production loop. Keep the prior 32 tests unchanged |

Manual follow-up on hardware should include held directional controls during a chase, interrupted gestures, a close second run with a dive, background during flight, sustained T20 play and scorecard scrolling on small screens. Track A3 and A7 separately.

## Phase 4 acceptance suite

The final run passed 96/96 Vitest and 32/32 Playwright checks. See [results](PROGRESS.md). Use Node 24 without a graphics context for the following tests. Run all Phase 1–3 tests unchanged as regressions.

| Fixture | Acceptance evidence |
| --- | --- |
| tests/unit/rules.test.ts | Six dismissals across legal, protected and dead events. Stumping on a wide, no-ball priority, LBW order, keeper exception, catch control, crossing, overthrows, penalty, field limits and a measured physics bounce. Reject malformed ordering, stale IDs and invalid run evidence |
| tests/integration/match.test.ts | Complete 1, 2, 5, 10 and 20 overs per side. Exercise 0.5 extensions, over changes, quotas, maiden, fall and partnership credits, chase by wide or last-ball six, regulation tie, capped and repeated Super Overs, abandonment and replay isolation. Reproduce 20 seeded short and quick fixtures twice and reconcile runs, extras, legal balls, partnerships, wickets and bowling charges |
| tests/bench/rules.ts | Measure full command throughput and post-GC heap across independent matches. See [performance report](PERFORMANCE_REPORT.md) |

Scripted match facts do not assert playable fielding. A3 decisions and limitations are listed in [known issues](KNOWN_ISSUES.md).

## Phase 3 acceptance suite

| Fixture | Checks |
| --- | --- |
| tests/unit/bowling.test.ts | Per-preset parameter, first-contact and replay assertions. Compare twelve signatures for seeds 1, 73 and 12345 and compare a shared target. Check swing, spin, yorker, bouncer, slower ball, power, all timing grades, fatigue, recovery, prediction, projection, limits, invalid transitions, expiry, pause, duplicate input, reset, exit, swept stumps and batting compatibility. Replay the same tick inputs at 30, 60 and 144 Hz |
| tests/e2e/bowling.spec.ts | Use a controlled clock for a perfect yorker, pause, review, restart and three mode disposal cycles. A second real-time test uses only pointer or touch to drag, lock power and release a leg spinner. Run both in each existing browser project |
| Regression | Preserve the Phase 1 engine, asset and ground suites and Phase 2 batting suites. Check resource counts after exiting drills and on repeated reloads |

Run npm ci, npm run lint, npm run typecheck, npm test, npm run build and npx playwright test --headed on a WebGL2-capable display. See [progress](PROGRESS.md) for measured results. On physical phones repeat swipe then tap at both power extremes, background during release and measure input lag and sustained frame pacing.

**Phase 3 result** · 55/55 Vitest and 32/32 Playwright passed. See [observed results](PROGRESS.md).

**Phase 2 baseline** · Phase 2 passed 33/33 Vitest and 24/24 Playwright checks. See [environment and commands](PROGRESS.md).

## Phase 2 acceptance suite

Run the Phase 1 checks below plus both practice suites against the production build. See [results](PROGRESS.md).

| Fixture | Acceptance evidence |
| --- | --- |
| tests/unit/practice.test.ts | Compare all 14 outcomes and final state at 30, 60 and 144 Hz for fixed tick inputs. Mirror left and right, check every grade endpoint, vary aim, power, surface and batter. Test spin signs and bounce on four scripts, a fast moving-blade sweep before stumps, grazing, rolling to rest, and ground just before, at and after rope crossing. |
| tests/e2e/practice.spec.ts | On each project select a loft, pause mid-flight, resume, time a six, miss early and stop a block. Drive real controls with a controlled performance clock and actual animation frames. Inspect hit.png and verify five inspection meshes on exit. |
| tests/e2e/ground.spec.ts | Retain the original five journeys per browser, including a touch swipe immediately followed by zoom and the desktop 50-reload check. |

On hardware, repeat at normal speed with the aid disabled. Check visibility of the ball behind the blade, swipe then swing, resize and suspend during flight. Record sustained frame pacing and physical touch latency under A7.

## Phase 1 acceptance suite

Run the [README commands](../README.md) in order against a clean installation. The npm build script includes the strict client and test projects. The test server uses the static dist directory.

| Evidence | Checks |
| --- | --- |
| tests/unit/engine.test.ts | Seven cases for camera limits and reset, catalog validation, pause nesting, bounded catch-up and exact 120 ticks over one second at 30, 60 and 120 Hz |
| tests/integration/assets.test.ts | Three cases for shared requests, release idempotence, stale cancellation and retry after failure |
| tests/e2e/ground.spec.ts | Five cases per project. Inspect actual WebGL2 pixels for turf, pitch and wicket colors. Inject a failed asset and reload while counting live resources. Simulate tab visibility and manual pause. Exercise camera movement, zoom, reset, rotation, resize and keyboard or touch controls. Fail the first WebGL2 context request and recover on retry |

Use one worker for software WebGL. Chromium desktop runs 50 disposal cycles and each other project runs five. Save pitch screenshots in test-results. Retain failure traces. Chromium touch uses emulated touch points. Simulated visibility changes exercise event handling. Keep physical device and operating system suspension checks in the broader matrix below. See [observed results](PROGRESS.md).

## Phase 0 document checks

Inventory the workspace including hidden entries. Confirm the two root Markdown files and seven requested docs are nonempty. Compare the embedded brief with the supplied attachment after normalizing line endings and outer whitespace. Check every relative Markdown link and local heading target. Count consecutive roadmap IDs 0 through 17. Verify no implementation or package artifacts were added. Record findings in [progress](PROGRESS.md).

## Execution strategy after approval

Use Vitest in a DOM-free environment for simulation, content validators and save migrations. Exercise typed adapters and the complete match loop in integration tests. Use Playwright for browser journeys against production output. Run types, lint, unit, integration, build and relevant end-to-end suites before closing each phase. Retain seeds, inputs, rule versions, tick traces, device details and failure screenshots. A skipped required case keeps its gate open.

### Domain fixtures

| Suite | Setup and expected result |
| --- | --- |
| Clock and pause | Replay one seeded input tape at 30, 60, 120 and irregular frame rates. Compare same-runtime authoritative events at equal ticks. Pause during run-up, contact and return. Resume without hidden ticks, buffered swing or duplicate reward |
| Physics | Sweep a fast ball across the bat and stumps in one tick. Earliest impact wins. Test grazing, pitch friction, bounce, spin direction, wind, roll to rest, first ground on rope, short bounce then rope and clean carry. Verify four versus six |
| Batting | Table all 14 strokes, mirrored hands, timing window endpoints and all six grades. Vary contact offset, angle and power independently. A perfect block can stay inside the rope. A miss cannot earn bat runs |
| Bowling | Sweep 12 choices and target extremes. Hold seed constant while changing release error, accuracy, power and stamina. Check foot faults, length distribution and assistance visibility |
| Running and fielding | One, two, three and cancelled calls, turn-back, dive, missed throw, relay and either broken end. Ground the bat one tick before and after removal. Check correct dismissed runner, occupied ends, catch before bounce, failed dive, cover and manual controls |
| AI | Change a future input and assert identical earlier decisions. Record perception delay, shot error, delivery diversity and risk during chases across six levels and paired seeds. Verify identical physics for equal inputs |
| Content and powers | Validate IDs, required fields, references, leadership, 1–100 bounds, 12 rosters of at least 11 starters and eight playable stadiums. Test each power at 0, 99 and 100, wrong phase, repeat activation, illegal ball, expiry, reset and Classic |
| Tournament | Each pair meets once under proposed league preset. Confirm group isolation, equal points, qualification, playoffs and winner. A side scoring 60 in 48 balls all out in ten overs and conceding 61 in 54 has NRR 6 − 61/9. Reprocessing fixture leaves table unchanged |
| Progression | Test training and objective thresholds on both sides of every stage, awards, grant deduplication, equipment fit, high score partitions and achievement near misses. Reload each version, unknown future data, invalid references, quota failure and concurrent writes |
| Playback | Collect six, four, wicket, diving catch, near run-out, ability and winning clips. Seek, change angle, slow and skip. Compare pre/post simulation, PRNG, result and save revisions |

### Rules regression cases

Use integer balls and compare team score, strike, ends, wickets, extras, individual credits, free hit, next phase and target together. Run table-driven cases for all six dismissals under ordinary balls, wides, no-balls, free hits and combinations.

- At 0.5 overs a single changes ends twice including the over. A double changes strike only at the over. At 0.5 a wide leaves 0.5. A no-ball hit for four adds five and leaves 0.5. The next wide carries the free hit. A bowled free hit on the next legal ball ends the over with the wicket intact.
- Test byes, qualifying and ineligible leg byes, simultaneous wide and no-ball evidence, run-out during free hit, stumping on wide, caught after crossing, LBW projection, hit wicket during stroke and crease grounding before throw. Check team totals against summed bat and extra categories.
- Test consecutive over refusal, powerplay placement, bowling quota exhaustion, all out before quota, wicket on last legal ball, winning wide, chase on final ball, tied scores, accepted tie and repeated Super Overs. Each of 1, 2, 5, 10 and 20 overs must terminate.
- Reject early scoring, duplicate resolution and late actions after match end. Restart during replay, quit during break and inject a failed scene transition. Confirm one result ID and no lingering input listeners.

### Browser, networking and release

| Area | Method and pass condition |
| --- | --- |
| Rendering | Chromium, Firefox and WebKit desktop runs plus physical Android Chrome and iOS Safari. Exercise 1366×768, 1920×1080, 667×375 and 844×390, safe areas, rotation and resizing. Verify a visible field, unobstructed ball and usable controls. Check unsupported WebGL2 recovery |
| Interaction | Complete a chase and defense with default and rebound keys, mouse, taps and swipes. Cancel a pointer, blur the tab, suspend audio and resume. Test keyboard focus order, labels, contrast, subtitles, reduced motion and every screen in section 22 |
| Resilience | Delay and fail an asset, retry, switch teams mid-load, deny storage and disable multiplayer. Verify error visibility, released resources and standalone match completion. Test repeated scene changes, 50 restarts and a full 20-over soak |
| Shared device | Two profiles take both roles. Confirm handoff obscures private actions, suppresses the previous input and attributes results to the correct side |
| Network | Run two isolated browser contexts against a test room. Inject delay, jitter, dropped connection, late input and duplicate acknowledgements. Verify resync, seat expiry, single result, authorization, size bounds, rate limiting and rejection of client scores |
| Performance | Record device, OS, browser, resolution, preset, cold transfer sizes, load time, frame-time percentiles, input latency, peak memory and resource counts after disposal. Profile a packed ground and replay on all four presets. Agree target hardware and thresholds before sign-off |
| Publishing | Exercise authorized test environments for host pause, cancellation, interruption, completion and duplicate callbacks. Assert zero placements during active play and no host calls on standalone |

For every release map section 39 to passing build IDs, logs and manual checks. Retest fixes on affected browser families and keep regressions in the smallest applicable suite. Record performance evidence and asset clearance in the release checklist.
