# Technical architecture proposal

## Phase 15.3A-R · Future authority boundaries

Proposed player rating manifests remain deterministic and versioned. Future multiplayer team assignment and cinematic toss require server-owned pre-match state with idempotent validation and resync. Realistic venues and broadcaster presentation consume existing events and coordinates. [Architecture impact](reconstruction/ARCHITECTURE_IMPACT.md)

## Phase 15.3A cartoon direction

Option A changes presentation design and isolated rig feasibility. The reconstruction consumes authoritative commands, events and positions, with the shipped gameplay stack preserved. [Compatibility review](reconstruction/ARCHITECTURE_IMPACT.md)

## Phase 15.3A reconstruction study

The isolated Blender → glTF → Babylon.js study lives under `experiments/reconstruction-slice/`. The design maps reconstructed presentation to existing commands, events and authoritative snapshots. Review the separation before authorizing production integration. [Architecture impact](reconstruction/ARCHITECTURE_IMPACT.md)

## Phase 15.2 · Gameplay and broadcast polish

Presentation reads `QuickMatch`, drill ticks and recorded evidence. `src/input/swipe.ts` filters primary-pointer gestures using distance, duration and direction thresholds. Practice and Quick Match route the resulting intent through their existing plan, and online uses the existing validated stroke and left/right commands. `src/characters/rig.ts` and `renderer.ts` ease joint poses and align the rotated bat at the simulation marker. Drill birds load with the player renderer on first use. `src/engine/tracking.ts` keeps reusable shot camera vectors. Replays retain the bounded frame format and one optional local blade marker per clip. The network wire format and server command validation remain the same.

## Phase 15.1 · Performance recovery

The entry point shares one AssetManager with the GameEngine. A startup lease overlaps the initial venue request with the engine module import. SceneManager retains its own lease while it owns a live ground. The sky batch uses the foreground depth surface. Bird uploads keep a per-actor typed position buffer and reusable joint vectors. These visual paths consume the same authoritative inputs and contact markers.

The optional `feather-packed-v1` WebSocket subprotocol transmits the public and per-seat snapshot fields as a versioned tuple. It uses an exact fixed-point representation for eligible pose coordinates and retains a full numeric frame fallback. A missed message needs no shared delta state. The legacy JSON shape, reconnect path and command protocol remain available. Authentication and gameplay validation are still server-owned.

The existing diagnostics panel can opt into a bounded performance recording. The export is assembled in the local browser. The frame samples cover active rendering and separate simulation time from scene rendering.

## Phase 15 · Rendering and transport

The common shell starts the practice ground. Quick Match, Character Showcase, Tournament Hub, Career, Local Multiplayer and Online Multiplayer load through their menu entry points. Career shares the showcase renderer and Quick Match engine on entry. Dynamic imports coalesce concurrent module requests. Stadium metadata retains reference-counted acquisition and abort handling. Renderers own and dispose their Babylon meshes, while a bounded character source cache reuses bind geometry.

Static stadium groups use frozen world transforms and one shared shader material. The ground shader skips grain work past its visible falloff. Graphics presets manage geometry detail, pose cadence and framebuffer limits with no simulation dependency. Near and distant pose scheduling uses hysteresis. The batter, bowler and gameplay contact actors update without that distant cadence. Optional adaptive resolution caps adjustments and waits for sustained recovery. Profiling uses a bounded frame ring and asynchronous GPU queries when available.

The v1 WebSocket message shapes and timing windows remain the same. The server builds common pose data once per publication and still sends role-specific controls separately. Clients can negotiate standard WebSocket compression for snapshots and replay clips. Both sides disable compression context takeover, and credentials and control messages travel outside compression. Clients without extension support still receive v1 JSON. Slow snapshot backpressure and the server's authoritative state recovery remain in effect.

## Phase 14 · Protocol and deployment

`server/start.ts` starts the independent Node TypeScript build from `dist-server/start.js`. `server/hub.ts` owns the HTTP health endpoint, origin gate, `ws` transport, guest sessions, room seats, queues, reconnect reservations, lifecycle and metrics. `server/match.ts` hosts the existing DOM-free `LocalMatch`, `QuickMatch` and `MatchManager` on a 120 Hz fixed step. The server TypeScript config excludes DOM libraries. No Babylon modules are part of the server graph.

Protocol v1 is JSON over WebSocket `/online`. `src/core/online/protocol.ts` validates exact field sets and bounded values. Client messages include guest negotiation, room operations, queue operations, ready, command, replay and ping. Server messages include session, lobby, start, snapshot, acknowledgment, commentary, card, clip, completion, errors and ping reply. The 20 Hz snapshot stream also sends immediate phase transitions and reconnect snapshots. Match ID, delivery ID, epoch and monotonically increasing snapshot sequence protect against crossing resets. The client smooths up to six frames and holds the last visual pose during stalls. The timing meter estimates the next server input opportunity from snapshot age and RTT. The client leaves the official score, ball and rule decisions to the server. The non-owning client receives no pending shot, effort or bowling aim from its opponent.

A command includes a match ID, phase, delivery ID, session sequence, unique command ID and requested server tick. The server permits a window of 48 ticks behind and 36 ticks ahead. It schedules at the requested tick or the next available tick and rechecks phase, delivery and role at dispatch. Commands never rewind the match. The shared router applies setting adjustments before fielding and running actions, then Power and play edges, with seat order as a stable tie-break. An accepted acknowledgment confirms dispatch of an intent. The next snapshot or event carries the physical and scoring outcome. Release and swing are mutually exclusive phase edges. The server publishes only authorized clip and scorecard data to occupied seats.

Guest and connection IDs use secure random UUIDs. A 32-byte resume credential is private to its seat, is accepted only when the old connection has detached, and rotates on resume. Invitation codes locate rooms. Membership and seat checks authorize mutations. Private hosts can change settings before the match. Public rooms use matched settings. Clients can change only their own franchise and ready state. The server limits clients, connections per source address, queue membership, message size, messages per second and commands per second. It drops stale visual snapshots during backpressure and closes slow connections at the hard buffer limit. Health reports status and protocol; shutdown logs aggregate metrics. The process does not log invitation codes or resume credentials.

### Server configuration

| Variable | Default | Use |
| --- | --- | --- |
| `FEATHER_HOST` | `127.0.0.1` | Private bind address |
| `FEATHER_PORT` | `3014` | HTTP and WebSocket port |
| `FEATHER_ORIGINS` | Local Vite origins on ports 3000, 4174 and 5173 | Comma-separated exact web origins |
| `FEATHER_GRACE_MS` | `30000` | Seat reservation for a temporary disconnect |
| `FEATHER_IDLE_MS` | `1200000` | Room inactivity limit |
| `FEATHER_MAX_CLIENTS` | `128` | Process connection cap |
| `FEATHER_MAX_PER_IP` | `12` | Direct peer-address cap |
| `FEATHER_PROXY_TARGET` | `http://127.0.0.1:3014` | Vite development and preview upstream |

For deployment, use a reverse proxy that serves `dist/` over HTTPS and passes the original Origin and WebSocket Upgrade headers to the private server. Use your deployment's exact HTTPS origin. Restrict direct access to the Node listener and configure connection and upgrade limits at the proxy. The Node address cap uses the actual TCP peer and applies to the proxy as a whole when one is present. Allow the optional health probe from internal infrastructure. Configure process supervision and preserve room affinity for the lifetime of each match. Guest sessions, queue entries, rooms and replay evidence exist in memory on one process and disappear on shutdown. Durable recovery, shared storage, ranked play and hosting require a separate decision.

## Phase 13 · Shared-device input

- `LocalInputRouter` validates two disjoint maps of physical key codes. It owns held keys, action edges, pointer ownership and queued semantic intents. Context changes invalidate queued intents and contacts. A held key cannot fire across the new role until it is released. Blur and visibility changes clear active input. Browsers keep native keyboard behavior for focused form controls.
- `LocalMatch` derives the batting, bowling, toss and review owners from Quick Match and MatchManager. Commands are collected for the next fixed tick and dispatched by action order. Shot, delivery and field settings apply before activation and release or swing. Field and running actions use their respective owners. A pass-and-play handoff freezes authoritative ticks until acknowledged.
- Quick Match uses a human-versus-human flag for explicit batting, bowling and running. Each franchise retains its existing PowerMeter and match rules. The local release window waits for a real command. Fielding keeps the existing actors and collisions. The local adapter routes selected movement and manual catches and throws to those actors.
- GameEngine applies the input callback before the existing single Quick Match step. The lazy local interface reads the match snapshot and shares the scorecard formatter and replay recorder. Pause, handoff, restart, scorecard and replay do not change scores. The local interface has no SaveManager, career progression or tournament dependency.

## Phase 12 · Career and saves

- The career profile owns a stable player identity, a selected franchise and an explicit replacement slot. Quick Match receives a scoped player profile. Lineup, running, fielding and bowling use the scoped lookup and shared ratings. The franchise catalog stays immutable. Rendering reads a separate cosmetic configuration. The career interface is lazy-loaded.
- Progression reads terminal scorecards, adjudicated fielding and spin evidence, completed training traces and confirmed tournament champions. A bounded reward receipt is keyed by match, tournament final, attempt, achievement, stage or purchase identity. Duplicate evidence cannot advance XP, inventory or totals. Regulation player statistics and personal records are kept as aggregate figures.
- `feather-cricket` IndexedDB contains a single `progress` store. Version 2 envelopes hold one career, League and Cup evidence journals, challenge bests and a revision. Writes use one transaction for current and backup. Revision checks reject concurrent stale writes. Pending checkpoints can coalesce while one transaction is in flight. Settings remain under the existing localStorage authority.
- The loader validates typed content IDs, references and receipt totals, then replays each tournament journal through MatchManager. A v1 envelope migrates by adding the challenge records collection. A raw Phase 11 tournament journal can also be imported. Unsupported future versions are preserved for export. Corrupt data falls back to the previous valid transaction when available. Interrupted transactions leave the previous commit intact. An unfinished fixture returns to the toss.
- Tournament fixtures keep the custom lineup used that day in their evidence record, allowing the player to gain skills or captaincy without changing old results. Storage denial keeps the current page usable with explicit session-only status. The save UI exports JSON and validates imports before changing the current save.


## Phase 11 · Competition boundaries

- `core/tournaments/config.ts` validates versioned proposals, selects fixture venues and builds Quick Match with the franchise XIs and an existing rules preset. The schedule rotates seeded entries through round-robin pools, with byes for odd-sized groups. Fixture IDs encode competition seed, stage, round and slot within a season. The last group result unlocks the bracket, and each knockout round must finish before the next appears.
- `TournamentManager` binds a played fixture to the exact activated Quick Match and consumes its terminal MatchManager snapshot. Delegated and non-player fixtures run Quick Match with both sides controlled by the existing AI. A lazy browser worker performs fixed steps and returns delivery evidence. The main thread re-adjudicates the evidence through MatchManager before committing. Leaving or stopping terminates the worker and releases its unfinished fixture.
- `stats.ts` derives results and player totals from terminal scorecards. Overs use integer legal-ball counts. Catch or run-out credit follows the wicket event at the adjudicated dead tick. A direct hit credits the thrower. A ball carried to a wicket credits the player who breaks it. MatchManager validates defending XI membership. Legacy evidence without a fielder still adjudicates with no individual fielding credit.
- `tournament-state-v1` exports rules, seed, selected franchise, an ordered evidence journal and an optional active fixture ID. Restore reconstructs the schedule, replays the delivery contexts, validates each result and derives tables, statistics and champion. It rejects stale IDs, duplicate results, illegal transitions and unsupported versions. An unfinished fixture restarts from its seeded toss. Profile storage, backups and migration are Phase 12 scope.
- The Hub lazily opens one match with the Phase 10 introduction, broadcast, replay and scorecard. Six Challenge reads its completed first innings at the authoritative innings break. Scenario modifiers configure existing bowling and venue inputs. Session bests are indexed separately from tournament records.

## Phase 10 · UI, broadcast and replay

- `src/presentation/preferences.ts` validates local non-sensitive preferences. `shell.ts` owns the title splash, settings, credits and interactive lesson controller. Original practice and match entry points remain the actions that launch lessons.
- `broadcast.ts` reads the Quick Match snapshot, delivery adjudication and physical evidence. Caption selection is deterministic from the delivery index and clips are deduplicated by delivery ID. Awards derive from existing scorecard figures. Neither captions nor replays submit rule events.
- `replay.ts` packs ball position and 13 players' positions, orientation and action phase into Float32 samples. Every fifth fixed tick records one frame. The 152-frame ring keeps up to roughly six seconds of the delivery. Archives retain up to eight highlights plus the latest delivery. The numeric-buffer allocation is bounded below 0.42 MB including the work ring. The engine pauses the live clock and renders stored samples through its existing meshes. Replays preserve kit and player IDs and need no physics rerun.
- `audio.ts` resumes an audio context after a trusted gesture. Master and four independent channels apply validated gain. The menu track is lazy-loaded and the temporary cue synthesizer limits concurrent voices. Caption text and event tones are independent. The audio system never dispatches controls.
- Broadcast accents use the current kit, existing rigs and lightweight CSS. Standard and Low render fewer pixels, the night palette and stadium geometry are preserved, and idle Quick Match views redraw only for input, transitions or a short celebration. Diagnostics report last HUD and scene CPU intervals and retained replay bytes.

## Phase 9 · Venue and physics

- `core/venues.ts` stores eight typed venues with validated stable IDs, franchise home grounds, quality profiles and camera anchors. `core/environment.ts` owns boundary, surface and wind data. The existing Phase 1 arena JSON lease still handles initial boot and retry. Additional venues use geometry generated from the bundled catalogue.
- `ball.advance` solves ellipse crossings by scaling the swept segment into a unit circle. The rope mesh samples the same axes 192 times. Placement, field movement, boundary saves and catch eligibility use the same inside test. The placement map shows the selected ellipse. Existing 27.4 m fielding restrictions remain circular.
- Batting forecasts, live deliveries, field prediction, returns and boundary checks share the same integrator and conditions. The strip uses its selected impact coefficients inside 1.525 × 11.4 m half widths. Bounce coefficients span 0.49–0.72, pace retention 0.83–0.95 and lateral spin response 0.45–0.79. Outside the strip, grip spans 0.80–0.98 and rolling deceleration 3–7 m/s². Scoring still comes from the Phase 4 rules engine.
- Wind applies a horizontal velocity term proportional to drag and the chosen wind vector. 0° blows toward positive field length and 90° toward positive width. Gusts vary by seeded harmonics evaluated on the ball's simulation ticks, never wall time. Forecasts clone that tick counter. Altitude reduces drag by 2.6% per kilometre within the supported 0–3,000 m range. The release solver aims for calm conditions, so wind and altitude can move the realised landing.
- `SceneManager` builds and disposes five static mesh batches. Each replacement completes before the previous batch is disposed. Spectators share batched silhouettes and vertex animation, with kit tint uniforms and bursts following wickets and boundaries. Digital signage and the runs display use the single existing shader. Low quality uses fewer sectors and crowd samples and suppresses motion. Lighting changes palette and brightness without shadows or post-processing.
- `venuePanel.ts` holds the draft and applies a fixture seed and validated configuration at the toss. Simulation stays independent of Babylon and DOM state. Venue names and settings are displayed alongside, outside the rules-owned scorecard history.

## Phase 8 · Deterministic franchise abilities

- `core/power/abilities.ts` defines versioned data and discriminated modifiers. `meter.ts` owns per-side charge, eligibility response, expiry, cooldown and use counts. QuickMatch supplies the acting player and phase from the current lineup, field and rules context. The browser and CPU call the same activation path.
- A successful activation spends 100 immediately and binds the acting player and effect to the authoritative delivery ID. Bat and bowl modifiers apply on the next eligible swing or release in that delivery. Ground and aerial effects use elapsed simulation ticks. Review ends any remaining effect. Cooldown counts two subsequent resolved deliveries, including extras and across an innings break.
- Each delivery is credited once after MatchManager resolves the recorded facts. A contacted Perfect or Good swing grants 40 or 30. Completed runs grant 20 each up to 40. A legal landing within 0.75 m grants 28. A credited wicket grants 40 and a credited catch grants another 16. An eligible recorded defensive stop grants 18. Charge caps at 100. Outcomes after the adjudicated dead-ball tick are excluded from batting charge. A protected catch cannot earn wicket charge.
- Existing practice contact, release generation, field reach and running movement consume bounded parameters. A seam power caps the final pace multiplier at 1.15. Enhanced spin caps its multiplier at 1.55. The ball integrator, scoring, field limits and dismissal logic still own outcomes.
- The CPU considers rate, wickets, score, recent scoring, available deliveries, distance and difficulty. Decisions use fixed inputs and share the charge ledger. Classic bypasses charge, modifier dispatch and CPU activation. Meter and feedback state are outside match replay and scorecards.

## Phase 7 · Selection to scorecard

- `core/teams/clubs.ts` binds a stable club ID and player prefix to the corresponding Phase 6 species, SVG, strips, sport identity, ground and pending cue records. Type-only rig imports keep Babylon and the DOM out of the domain.
- `players.ts` builds repeatable profiles from the fixed club and slot order. Keep those indices stable when extending the catalogue. IDs survive substitutions. Team ratings average the relevant skills across the XI, with bowling limited to specialists and all-rounders. Summaries are informational.
- `lineup.ts` validates the catalogue at load. It constructs ordered teams and calls the existing competition validator with the selected preset. Quotas and consecutive-over feasibility remain in the rules layer. The opposition changes shirt if the weighted RGB brightness gap is under 0.30 and its other kit improves it. A contrast bib handles residual gaps below 0.25.
- `franchises.ts` keeps a draft separate from the accepted XI. QuickMatch copies that XI before creating MatchManager. Live play and scorecards resolve player IDs through the same directory. Only MatchManager awards runs and wickets.
- Each rating uses e = clamp((rating − 70) / 30, −1, 1). Contact timing changes by at most two 120 Hz ticks, stroke power by 6.5%, edge tolerance by 9%, with up to 10% further tolerance on blocks. Practice defaults stay neutral. Pace changes by up to 6.5%, swing and spin by 14%, release accuracy by 0.08 around 0.90, composure by 0.07 around 0.90 and recovery by one point around three.
- Agility scales pursuit by up to 8%, reaction shifts delay by up to four ticks, catching changes probability by at most six percentage points before clamping and throwing scales miss distance by up to 15%. Running speed varies by up to 6.5% and fatigue by 12%. Skill checks, collision and running evidence still apply.
- QuickView resolves each actor by player ID and consumes presentation data without changing world-space physics. Visual targets are transformed into scaled model space. See [rendering measurements](PERFORMANCE_REPORT.md).

## Phase 6 · Character presentation

- src/characters/rig.ts defines 25 ordered joints, metre offsets, species proportions, attachment checks and a procedural pose library. Retargeting reuses local rotations on different rest lengths. Mixer captures the displayed pose on state changes and interpolates over 14 ticks. The root belongs to the renderer. The simulation owns world coordinates.
- model.ts generates vertex-coloured local primitives grouped by joint. renderer.ts composes parent matrices and applies one rigid joint per vertex into an independent dynamic position buffer. Constrained shoulder and elbow links reach the observed grip. Beak, eyelids, crest and tail move independently. Each actor uses a single mesh and shares the stadium shader. A bounded 32-entry template cache reuses authored geometry. Matrices, poses and output buffers are reused within each instance. Disposal releases scene meshes and their buffers.
- match.ts maps existing player IDs, actions, turns, release age, shot markers, field ownership, throw and catch evidence to poses. The frame loop samples cues at simulation steps and holds the first cue across catch-up ticks. The display projects the local blade or hand onto the sampled target. Contact time is tick 60 in clip space. The projection never writes to the ball, collision bounds, snapshot, inputs or scoring.
- show.ts and panel.ts run inspection from the same Clock with independent preview time. QuickView uses lower detail for nine ordinary fielders and limits distant repeated poses to approximately 10 Hz. Actor meshes persist across deliveries when the same player holds the slot. Changing sides or leaving the mode releases them.

## Phase 5 · Live delivery path

- GameEngine calls QuickMatch.step on the existing Clock at 120 Hz. The UI issues discrete commands. Overlapping visibility, pause and scorecard reasons stop the same clock. Preparation, review, break and result are stationary. SceneManager creates the transient QuickView for each batting side and disposes it on exit. Presentation reads poses, phase and cached scorecards. It never resolves a delivery.
- src/core/quick/game.ts asks MatchManager for one eligible bowler and context per ball. Bowling handles run-up and generates release velocity. Practice accepts that same mutable ball and applies swept blade contact. Fielding continues advance on it, including ballistic throws. Prediction uses private copies. The ordered DeliveryFacts timeline reserves ten integer slots per simulation tick for contact, runner movement, fielding, grounding, wicket and dead-ball evidence. A single guarded resolve updates history and the read-only UI projection. There is no second score accumulator.
- field.ts samples projected flight and rolling motion for up to four seconds. It ranks arrival, reach, recovery, speed and catch difficulty, selects a primary and backup, and keeps cover at the wickets. A holder may approach a wicket, throw directly or relay through a nearby midpoint player. Throw velocity inverts the existing drag and gravity step. Break evidence samples both runners. running.ts owns independent bat reach, pace, fatigue, grounding, crossing, turns and return movement.
- ai.ts uses a seeded 32-bit generator. The UI starts at seed 51 and advances by 1,000 per toss. Batting gets observed ball state after a 27 to 7 tick delay, the field and match situation. It projects bounce and rates all fourteen strokes. Bowling chooses from twelve profiles using the order, rate, recent runs, stamina, placement and previous delivery. Field reaction ranges from 40 to 10 ticks. Randomness influences execution and control. MatchManager alone decides the score and outcome.

## Phase 4 · Rules domain

All Phase 4 modules live in src/core/rules. Quick Match and the Node tests consume these modules.

| Module | Responsibility |
| --- | --- |
| competition.ts | Validate feather-arcade-v1, unique roster IDs, batting order, field limits, quotas and capacity. Integers hold balls. Notation uses quotient and remainder |
| facts.ts and adapter.ts | MatchManager supplies context. EvidenceRecorder accepts measured blade, ground and crossing events plus explicit release, break and umpiring facts. A Stumps label needs separately established cause, fairness, end and timing. Four and Six labels only record a crossing |
| adjudication.ts | Resolve legality, extras, protected dismissals, crossing and end changes. Return a decision without editing the score |
| innings.ts | The sole score writer, apply, credits batters, bowlers, partnerships, falls, maidens, history and the team. It checks the total against batter runs plus extras. Project rates, notation and remaining field restrictions on read |
| match.ts | Control the toss, confirmation, innings, authorized delivery, transitions, interruption, tie-breaks and final result. Copies isolate configuration, history, returned decisions and snapshots |

### Delivery contract

Each match owns its innings IDs, one-based delivery sequence including illegal balls and a single result ID. The active context fixes all participants, the free-hit bit and the next ID. Validate a complete batch before committing. Stale context, duplicate delivery, invalid transitions or scoring after the result throw. Replaying a known ID returns a copy without submitting a command. A caller can pause and resume or abandon, including at an innings break.

Use integer timestamps within each delivery. The producer must preserve sub-tick order using finer integer units where available. Events arrive chronologically. At a genuine tie the order is dead ball, ground, bat, body, crease evidence, attempt, throw, penalty, direct ball break, catch, other breaks, LBW, boundary and run completion. Equal priority retains input order. Thus simultaneous bat and pad favour bat, grounding beats a break and a bounce beats catch control. An explicit dead marker closes every batch. Events at or after it cannot score. A dead marker at release voids the ball. A terminal decision can close play sooner.

Pair every completed run with an attempt. For a run-out, give the broken end, explicit unsafe grounding and whether the runners crossed in the unfinished run. Completed runs stand. Catch control cancels provisional runs and restores original ends. For an overthrow, supply the throw instant and whether the runners had crossed then. Bat boundaries use post-contact ground history. Non-bat boundary awards are four. A direct allowance replaces lesser running awards. Overthrows add four to qualifying runs at the throw. The explicit five-run penalty event credits the batting team.

The release evidence supplies the number outside the circle. Excess is a no-ball. No-ball supersedes wide and bat or person contact revokes wide. Free-hit protection continues over illegal deliveries. Only run-out is possible on no-ball or free hit, with the direct keeper exception. A fair controlled catch needs bat contact before ground. LBW requires first interception by the person, eligible pitching and impact lines, shot evidence and a projected hit. The event producer supplies these judgments. No geometric projection or appeal simulation is inferred.

### Transitions and credits

MATCH_SETUP → TOSS → TEAM_CONFIRMATION → INNINGS_START → DELIVERY_PREPARATION → DELIVERY_ACTIVE. Resolution executes DELIVERY_RESOLUTION and SCORE_UPDATE atomically. The trace records WICKET_REPLACEMENT and OVER_COMPLETE when applicable before preparation. End conditions take priority and lead to INNINGS_COMPLETE then INNINGS_BREAK or MATCH_COMPLETE → RESULTS. The last chasing side starts the next tie-break pair. Scores and quotas reset per innings.

Bat runs, wides and no-ball awards charge the bowler. Byes, leg byes and team penalties do not. Balls faced include delivered no-balls and exclude wides and void balls by preset convention. Only six legal balls close an over. Maidens require no charged runs in a complete over. Bowler eligibility reserves enough future alternating slots to finish within quotas. Required rate uses six times runs needed divided by remaining legal balls. Rates are projected without rounding. Completed innings have no required rate.

## Phase 3 bowling practice

- **Configuration and launch**. src/core/delivery.ts separates style, full-effort pace, initial line, length, lateral swing, spin and bounce response. Bowler attributes comprise pace, accuracy, swing, spin, stamina, composure, recovery and a release point in metres. Validate ranges at entry. The default profile releases at (0.42, 2.14, 9), with a lateral grip offset for finger or wrist spin.
- **Targeting**. pitchPoint intersects the targeting camera ray with the pitch plane using shared camera parameters. The bowler looks down negative Z. Screen left is positive X. Clamp X to ±1.25 m and Z to −9.5 through −1 m. The UI reports these coordinates before and after release.
- **Determinism**. src/core/bowling.ts advances one step per existing 120 Hz Clock tick. After 72 run-up ticks, the marker reaches centre on window tick 54 and expires on tick 108. Both drills share src/core/timing.ts. Absolute offsets of 0–2 are Perfect, 3–6 Good and 7–12 Early or Late. Larger errors are Too Early or Too Late. A seed of 73 plus completed deliveries drives two deterministic samples per launch. A guide does not advance the seed.
- **Physics**. A unit-velocity probe uses the same flightVelocity as advance in src/core/ball.ts. Integrate through the fractional step at the requested length and solve for initial vertical and lateral velocity. Measure the initial velocity norm × 3.6 for km/h. Swing ends at bounce. The first exact floor intersection is captured before advancing the rest of that tick. Swept stumps, rest, boundary, passing −12 m or a 300-tick safety cap terminate flight.
- **State**. IDLE → DELIVERY_SELECTION → TARGET_SELECTION → POWER_SELECTION → RUN_UP → RELEASE_WINDOW → BALL_RELEASED → BALL_IN_FLIGHT → DELIVERY_RESOLUTION → FEEDBACK → READY_FOR_NEXT_DELIVERY. Only the release window can spend stamina. Only resolution updates totals. Next restores configurable energy and returns to selection. Reset starts a fresh session. Exit returns to IDLE. Pausing freezes simulation and timing.
- **Presentation**. src/bowlingPanel.ts maps pointer and keyboard input, manages UI and reads drill state. GameEngine suspends inspector movement during a drill. SceneManager owns the temporary BowlingView in src/engine/bowling.ts. Timed interpolation moves the camera between target, run-up, flight and review. The domain imports no browser or renderer modules. Wicket contacts stay local to practice.

## Phase 2 implementation

The shared Clock supplies 120 ticks per second. src/core/ball.ts advances metres and seconds with Y up and the striker at negative Z. Each tick applies drag, gravity and spin, then compares segment fractions for ground, moving blade, wicket and circular rope. The blade and wicket use radius-expanded boxes. After bounce or impact, the remaining fraction advances with the new velocity. Ground wins a rope tie. Rolling friction brings the ball to rest.

src/core/practice.ts owns one delivery. A copy follows the same surface and script to predict the blade crossing. The ideal command precedes that tick by 18 ticks. Only the first valid swing locks. A hit resets ground history so the incoming pitch bounce cannot turn a clean carry into four. Practice defaults to a balanced batter and standard surface. Technical and soft profiles are headless tuning fixtures.

src/practicePanel.ts maps input and displays outcomes. GameEngine advances the drill only while active. BattingView reads the simulation pose and marker and owns transient meshes. Returning to inspection disposes them. Babylon.js, DOM events, render cadence and camera motion do not enter the simulation. The later MatchManager will own scoring and rule decisions.

**Approved for Phase 1** · A1 and A2 · See [approval register](KNOWN_ISSUES.md).

## Phase 1 implementation

The client entry point in src/main.ts wires GameEngine, SceneManager, AssetManager, Controls, Orbit and Clock. The latter two use presentation-independent numbers. The Clock advances camera controls at 120 Hz and limits work to 16 ticks per callback. Absolute timestamps avoid fractional frame drift. A gap exceeding one second resets the wall-time origin. Hidden tabs and manual pauses have independent reasons.

The scene consumes a validated version 1 catalog and five static geometry batches with one custom shader. It waits for asynchronous shader readiness, renders a first frame and draws again when input, view selection, resume or resize invalidates the image. The diagnostics counter reports actual redraws, including zero when idle. Later moving entities will need to invalidate the scene every active frame. No match simulation runs in this build.

The implementation pins the [resolved packages](ASSET_LICENSES.md) in package-lock.json. Use the [verified commands](../README.md) for this build. Remaining module contracts below describe future work.

## Repository and build

One private npm repository. Start with a single Vite client and a shared TypeScript domain. Introduce a separate server entry point at Phase 14. Keep imports one way. Client and server depend on shared contracts and simulation. Domain code depends only on data and pure functions. The browser composition root constructs the production adapters. Tests supply clocks, input streams, assets and storage doubles.

```text
AGENTS.md  README.md  docs/
index.html  package.json  package-lock.json  tsconfig.json  vite.config.ts
eslint.config.js  playwright.config.ts
public/
  assets/{birds,stadiums,animations,equipment,textures,audio,logos,ui}/
  icons/
src/
  main.ts
  core/  types/  config/  data/  utils/
  engine/  characters/  animation/  stadiums/  camera/
  input/  audio/  replay/  ui/  platform/
  match/  physics/  ai/
  gameplay/{batting,bowling,fielding,running,abilities,rules}/
  tournaments/  career/  progression/  customization/  persistence/
  multiplayer/
server/
  rooms/  transport/  matchmaking/  validation/
tests/
  unit/  integration/  e2e/  fixtures/
```

Create each directory with its first consumer. Reserve public files for distributable content. Keep editable art sources and contracts outside the published bundle. Use a validated asset catalog to resolve IDs relative to the hosting base path. Keep settings, match rules and balance data separate.

## Dependency plan

Inspection found Node v24.14.1 and npm 11.11.0 locally. Proposed baseline is Node 24 and npm 11. Verify compatibility, license metadata and transitive dependencies before installation. Resolve compatible stable versions at the approved milestone, pin exact direct versions, commit the lockfile and use npm ci for repeat builds. No package versions have been resolved.

| First use | Proposed packages or API | Purpose and boundary |
| --- | --- | --- |
| 1 | @babylonjs/core | Modular ESM imports, WebGL2 engine, scene, meshes, materials, cameras and instrumentation |
| 1 | typescript, vite, @types/node | Development dependencies for strict compilation, local server and static production output |
| 1 | eslint, @eslint/js, typescript-eslint, vitest, @playwright/test | Development dependencies for lint, headless logic tests and browser tests. Approve browser binary downloads with tooling |
| 6 | @babylonjs/loaders | Load approved glTF/GLB rigs and animations on demand. Match the core version |
| 10–12 | Web Audio, IndexedDB, localStorage | Native sound mixing, transactional saves and lightweight preferences |
| 14 | Node, ws, @types/ws | Proposed WebSocket transport and typed server with custom authoritative rooms. Browser uses native WebSocket. Evaluate Colyseus before committing to the room implementation |
| 14+ | PostgreSQL and pg if persistent competitive records are approved | Server-only durable results, optional accounts and cloud save metadata |
| 15–16 | Optional WebGPU, texture decoders, Havok, host SDKs | Only after measured benefit, rights review and applicable approvals. Core ball simulation stays custom |

Proposed package fields are private true, type module, license UNLICENSED pending studio terms, engines.node 24.x and packageManager npm@11.11.0. Use ES2022, ESNext modules, bundler resolution, strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes, isolatedModules, noEmit and consistent casing. Separate DOM client, DOM-free simulation and Node tool/server type environments. Restrict imports with ESLint. Avoid mixing Node types into browser gameplay.

| Planned npm script | Action |
| --- | --- |
| dev / preview | vite / vite preview on loopback |
| typecheck | tsc --noEmit for each applicable project |
| lint | eslint with zero warnings |
| test | vitest run on unit and integration suites |
| test:e2e | playwright test against a built preview |
| build | typecheck then vite build, output dist/ |
| build:server / start:server | Phase 14 separate Node compilation and start, excluded from static client |

## Runtime contracts

Names below specify responsibilities and intended TypeScript signatures. Inputs and outputs are readonly data unless a service explicitly owns a resource. Validate untrusted values at entry. Use stable IDs for teams, players, competitions, grounds, matches, innings and deliveries. A delivery sequence includes illegal balls. A tick is a monotonic simulation step.

| Module | Interface | Ownership and invariant |
| --- | --- | --- |
| GameEngine | boot(config), frame(now), suspend(reason), resume(reason), dispose() | Own canvas, clock, subscriptions and lifecycle. Release once |
| SceneManager | enter(sceneId, signal), render(view, alpha), exit() | Switch menu, stadium and ceremony scenes. Ignore stale asynchronous loads |
| AssetManager | acquire(id, signal) → Promise of handle, release(handle) | Deduplicate loads, check catalog versions, reference-count shared resources, expose recovery |
| InputManager | bind(profile), sample(tick) → Intent[], reset() | Convert keyboard, pointer, swipe and touch to sequenced intents. Clear held input on blur |
| MatchManager | create(spec, seed), step(state, intents) → {state, events}, snapshot(state) | Own legal transitions, command ordering and delivery identity |
| CricketRulesEngine | adjudicate(score, facts, preset) → {score, decisions} | Sole writer of innings totals, strike, eligibility, result and statistical credits |
| BallPhysicsSystem | advance(ball, environment, colliders, dt) → {ball, contacts} | Integrate flight, bounce, impact, rolling, returns and crossings |
| BattingSystem | plan(stroke, aim, intent, tick, batter) → Swing, contact(swing, ball) → Impact | Compute active bat geometry, timing grade, edge, launch and control |
| BowlingSystem | lock(selection, power, release, bowler, pitch) → Delivery | Compute release pose, foot fault, speed, deviation, swing and spin |
| FieldingSystem | assign(field, forecast) → Assignments, move(assignments, tick) → FieldActions | Primary, backup, receiver, dive, catch, relay and return |
| RunningSystem | advance(pair, call, tick) → RunningFacts | Track ends, crossings, grounding, cancellation, fatigue and dives |
| FeatherPowerSystem | request(side, play), apply(event, meters, preset) → Effects | Validate charge, activation, cooldown and phase. Classic returns neutral modifiers |
| AIManager | decide(observation, skill, rng) → Intent[] | Same action vocabulary as players. See only available information and observable history |
| TeamManager | get(teamId), validateXI(ids, captain, deputy) | Franchise kit, ability, ground, style and roster references |
| PlayerManager | profile(id), effectiveRatings(id, form, fatigue) → Ratings | Validate section 6 fields and 1–100 ratings. Separate persistent profile from match condition |
| StadiumManager | resolve(id, overrides) → {environment, sceneSpec} | Freeze playable dimensions and surface for a match. Visual quality affects scene only |
| AnimationManager | pose(rig, view, markers, alpha) | Share skeletons, blend actions, align contact, release, catches and celebrations |
| CameraManager | select(event, preferences), sample(view, alpha) → Pose | Maintain safe sight lines, reduced motion, broadcast cuts and replay angles |
| AudioManager | unlock(), play(event), mix(settings), suspend(), dispose() | User gesture startup, four buses, commentary priority, subtitle cues and interruption |
| ReplayManager | record(frame, events), clip(eventId), seek(clip, tick) → View | Bounded snapshot buffer, highlight retention, isolated playback |
| TournamentManager | new(rules, seed, franchise), activate(id), commit(game), export(), restore(state) | Seeded fixtures, validated results, group tables, brackets, regulation player leaders and champion |
| CareerManager | create(profile), train(skill), advance(result, goals) → Career | Team choice, stages, objective evaluation, captaincy, awards and Hall of Fame |
| Customization | fit(rig, items, inventory) → Appearance | Check slots and compatible proportions. Hit volumes come from simulation |
| ProgressionManager | award(resultId, events, profile) → Grant | Idempotent XP, cosmetic currency, unlocks, achievements and high scores |
| SaveManager | load(slot), migrate(raw), commit(version, changes) → Receipt | Schema validation, conflict detection, atomic writes and recovery |
| MultiplayerManager | queue(), host(), join(code), send(intent), reconnect(token), leave() | Optional client transport, acknowledgements, reconciliation and connection UI |
| PlatformAdapter | loading(progress), gameplay(active), break(kind), onVisibility(handler), dispose() | Standalone, Poki and CrazyGames adapters. Expose only available placements |
| UIManager | present(view, events), dispatch(action) | Accessible menus, tutorial, HUD, scorecards, mode dashboards and error recovery |

## Authoritative data flow

1. Resolve immutable MatchSpec with format, team and XI IDs, ground, toss, preset, assists, difficulty, input ownership, content versions and seed. Separate gameplay randomness by subsystem from cosmetic randomness. Persist seed and decision history for local diagnosis.
2. Advance at a proposed 120 Hz using a monotonic accumulator. One tick equals 1/120 second. Sample timestamped intents once, order by tick, side and sequence, reject stale or phase-invalid actions, then update abilities, AI decisions, actors, ball contacts and rules. Vary render cadence independently. Cap catch-up work per frame and retain outstanding ticks. Suspend offline play on prolonged interruption and reset wall-clock origin on resume.
3. Use metres, seconds and a right-handed coordinate system with Y up, Z along the pitch and origin at its centre. Transform for striker end and handedness at input and display boundaries. Store velocity, spin, previous position, last touch, bat/body contact, ground history and live/dead status.
4. Integrate gravity, drag and lateral swing. Find earliest swept sphere contact with moving bat, pitch, player, wicket or boundary within each tick. Resolve the contact normal, surface response and remaining time, with a bounded iteration count and a diagnostic for unresolved contacts. Compare catch control, ground contact, crease grounding, wicket breaking and crossing by sub-tick time. Specify exact-tie rulings in the rules fixtures.
5. Build an ordered DeliveryFacts record from physical events. Include release legality, wide eligibility, bat and pad contact, projected wicket line, completed runs, ends, boundary type, dismissal evidence and timestamps. Stop play immediately on a winning award or dead ball. Commit once by match, innings and delivery ID. Produce one score revision and immutable event IDs for HUD, statistics, sound and replay.
6. Render interpolated snapshots. A late frame cannot move the contact marker. Replays consume recorded transforms, marker times and events on a separate clock. Keep a rolling buffer and retain compact event clips under a measured memory cap. Pin simulation, content and rules versions. Use snapshots for playback across differing runtimes.

## State machine

| From | Trigger and destination |
| --- | --- |
| BOOT | Ready → MAIN_MENU. Critical load failure → retry or recover to menu |
| MAIN_MENU | Mode chosen → TEAM_SELECTION → STADIUM_SELECTION → MATCH_SETUP. Competition presets supply locked selections |
| MATCH_SETUP | Valid settings → TOSS → decision and confirmed XI → PLAYER_INTRODUCTION → DELIVERY_PREPARATION |
| DELIVERY_PREPARATION | Eligible bowler and legal field, optional power, delivery locked → BOWLER_RUN_UP |
| BOWLER_RUN_UP | Release marker → BALL_RELEASED → BATTER_INTERACTION |
| BATTER_INTERACTION | Contact → BALL_IN_PLAY. Miss → keeper or FIELDING. Dead ball → DELIVERY_RESOLUTION |
| BALL_IN_PLAY | Return attempt → FIELDING. Boundary or other dead ball → DELIVERY_RESOLUTION |
| FIELDING | Runs, collection and throws continue until dead → DELIVERY_RESOLUTION |
| DELIVERY_RESOLUTION | Unique decision → SCORE_UPDATE. Duplicate ID → ignore |
| SCORE_UPDATE | Innings end takes priority → INNINGS_COMPLETE. Otherwise sixth legal ball → OVER_COMPLETE → DELIVERY_PREPARATION. Otherwise → DELIVERY_PREPARATION |
| INNINGS_COMPLETE | First side or tie-break required → INNINGS_BREAK → PLAYER_INTRODUCTION with new innings. Decided or accepted tie → MATCH_COMPLETE |
| MATCH_COMPLETE | Seal result once → RESULTS with highlights, awards and scorecard → new match or MAIN_MENU |

Pause and replay are overlays holding the resume state. Block live offline input and suspend simulation and audio during pause. Resume after all pause reasons clear. Restart creates a fresh match ID and releases old listeners. Quit abandons the uncommitted match. Recover a failed load from the last valid checkpoint. Online visibility loss suspends local presentation and starts resync while authority stays on the server. Allow manual and commercial breaks only at synchronized safe points online.

## Intent mapping and presentation

Follow section 23 defaults. A/D or swipe selects an angle, W/S or a tap selects intent, Space or the shot button queues a swing. R/X run or cancel. E requests power and Escape pauses. Bowling uses aim coordinates and two Space presses or taps for power and release. Map 1–9 and a second bank to the delivery menu. Convert to canonical SelectStroke, Aim, Swing, SelectDelivery, LockPower, Release, Run, CancelRun, Dive, Catch, Throw and ActivatePower intents. Keep menu navigation and pause in the application layer. Reject conflicting bindings and offer restore defaults.

Use HTML controls for all 24 screen paths in section 22. Project scores, recent balls, rates, target, participant figures, charge and timing from the authoritative view. Pair species icons with labels, support focus restoration, contrast, subtitles and reduced camera movement. Use section 21 camera presets selected by play state. Prioritize an uninterrupted live batting view over cinematic cuts.

## Cricket, AI and content

- Evaluate no-ball before wide. Record penalty and other runs separately. A no-ball and a wide each add their configured penalty without using a legal ball. Carry free hit across illegal balls. On no-ball or free hit only run-out among the six supported dismissals can stand. On an ordinary wide allow stumped, hit wicket and run-out. Check LBW contact order, impact, pitch, offered shot and projected wicket intersection. Track byes, qualifying leg byes and bat runs separately. Attribute bowler runs and wickets independently of the team total.
- Apply physical end changes and wicket replacement before over-end rotation. A caught striker's replacement takes the striker's end before any over swap. Track bowler workload, consecutive overs, field restrictions and over counts using integer legal balls. Handle chase completion during extras and completed runs. Store format-specific exceptions in named presets with tests.
- Forecast landing and interception from observable state. Minimize travel plus reaction time among reachable fielders. Reserve backup and wicket cover. Cap flight by species and stamina. Compare return time to both runners' grounding times for throws and run calls. Apply manual inputs within the same reach limits.
- AI samples delayed observations. Rank stroke sectors by open space, reachable trajectory, wicket cost and required rate. Choose deliveries using form, field, recent variation, pressure and weaknesses. Difficulty adjusts perception delay, precision, planning depth and help. Record seeded choices for fairness tests.
- Define each team in data with species rig, palette, logo, kits, leadership, ground, roster, statistics, intro, celebration, chant, anthem and ability ID. Bind the twelve powers in sections 5 and 15 to bounded running, impact, catch, spin, defense, acceleration, timing, direction, slide, line or pace parameters. Validate meter and cooldown on both sides. Cosmetic equipment has no access to ratings.
- Stadium records pair a shared modular bowl with local backdrop, crowd density, signage, pitch, weather, wind, lighting, dimensions and camera anchors. Use instancing, pooled effects, LOD, compressed atlases and lazy team/ground bundles. Reduce resolution, shadows, particles and crowd detail first. Profile Low through Ultra before choosing budgets.

## Competition and saves

League proposal uses a single round robin of 66 fixtures then top-four playoffs. Cup proposal uses two groups of six then semifinals and final. Version the schedule, points, tie-breakers and qualification rules. Simulate other fixtures with seeded domain logic stripped of presentation. Compute net run rate as six times total runs for divided by balls faced minus six times runs against divided by balls bowled. Use full quota for all-out sides, actual balls for successful chases, exclude tie-breaks, handle empty denominators and round only for display.

Store preferences in localStorage and versioned profile, inventory, records, high scores, career, tournaments, match stats and unlocks in IndexedDB. Validate schema and references, migrate one version at a time on a copy, and preserve the last good record. Reject newer unsupported versions without overwriting. Commit fixture advancement, result ID, rewards and profile revision in one transaction. On conflict reload before retry. On quota or storage denial retain session progress, show save status and allow retry. Keep a corrupted record available for recovery.

## Online and platform boundaries

Deploy the static client independently. Lazy-load online code on lobby entry. A Node room owns the MatchManager, hidden seed and fixed ticks. Pair compatible builds and rules via a public queue or an expiring invitation. Exchange typed join, ready, intent, acknowledgement, snapshot, event, reconnect and leave messages. Bound message size, validate shape, membership, side, sequence, action window and rate before dispatch. The client sends intent only. Use secure WebSockets in production and ephemeral session credentials.

Estimate clock offset with round trips. Buffer inputs with a bounded server window, interpolate remote motion and reconcile predictions from acknowledged ticks. On a gap request a full revision plus subsequent events. Hold a disconnected seat for a configured grace period, authenticate its reconnect and replace stale connections. Resolve timeout once by approved competition policy. Keep online records separate from local saves. Persist competitive results by unique match ID if durable storage is approved.

Standalone emits local lifecycle events and exposes no ad placement. Approved host adapters translate loading, gameplay, visibility and break events. Check eligibility at a menu or innings break, acquire a pause reason before the call and release it on cancellation, failure or completion. Grant a reward once after verified completion. Keep credentials and commercial configuration outside the simulation. Review current official documentation at integration time.
