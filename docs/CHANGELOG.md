# Changelog

## Phase 15.3B · Stage 2 character roster

Added ten original cartoon birds, retained the two pilot asset sets, and added franchise and player selectors, home/away kits, gallery, formation study and a dedicated preview route. [Stage 2 roster report](reconstruction/character-production/STAGE_2_REPORT.md)

## Phase 15.3B Stage 1.1 · Pilot recovery

Corrected animated grip, planted motion, role-ready LODs and shared texture storage. Added pose blending, speed selection and comparative render evidence to the isolated showcase. [Corrective report](reconstruction/character-production/STAGE_1_1_REPORT.md)

## Phase 15.3B Stage 1

Added two editable character pilots, six GLBs, an isolated inspection showcase and an authentic-cricket pose and marker study. [Pilot report](reconstruction/character-production/STAGE_1_REPORT.md)

## Phase 15.3A-R · Realistic reconstruction blueprint

Revised the environment, mechanics, animation and broadcast direction for authentic professional cricket with cartoon birds. Added species and player balance proposals, automatic multiplayer allocation and authoritative cinematic toss. The existing game and playable prototype are preserved. [Blueprint](reconstruction/README.md)

## Phase 15.3A · Option A revision

- Adopted original stylized cartoon birds and replaced the Option B prototype on the same branch.
- Added twelve four-view expression sheets, full desktop/mobile wireframes and original graphics, fielding and audio specifications.
- Captured the cartoon release, strike, ball-follow transition and flock salute. [Evidence](reconstruction/VERTICAL_SLICE_REPORT.md)

## Phase 15.3A · Reconstruction design

- Recorded the selected original athletic humanoid bird direction and prepared twelve species studies.
- Defined the planned input, animation, cameras, HUD, assets, venue art and performance budgets.
- Added a standalone skinned delivery feasibility study and evidence. [Design package](reconstruction/README.md)

## Phase 15.2 · Gameplay and broadcast polish

- Add directional aiming, loft and block gestures, with separate timing inputs.
- Ease the original bird poses and add rendered batters and bowlers to practice.
- Improve sight lines and ball tracking, show partnership and result cues, and select replay framing from evidence.
- Add original procedural contact, release and crowd effects through the existing mixer.

## Phase 15.1 · Performance recovery

- Reuse typed vertex upload buffers and constrained-joint vectors across character poses.
- Submit the sky after the foreground with its depth buffer and overlap initial stadium metadata loading with renderer download.
- Negotiate complete compact online poses with a legacy JSON fallback and full resynchronization.
- Record gameplay frame intervals and simulation and drawing costs from diagnostics. Export a bounded report to local JSON.
- Release the hidden Local Multiplayer match tree on exit.
- Add compact-wire, timing and browser-export coverage plus comparative browser, pose, resource and network workloads.

## Phase 15 · Optimization

- Load match, showcase and tournament resources when their modes open.
- Refine quality presets with bounded adaptive resolution and opt-in frame, GPU, resource and network diagnostics.
- Reduce distant pose work, ground shader work, replay copies and repeated HUD updates.
- Share public snapshot construction and compress negotiated visual messages while retaining the v1 resync and fallback path.
- Add deterministic parity, graphics and standalone performance workloads.

## Phase 14 · Online Multiplayer

- Added an independent Node server and a versioned WebSocket protocol for fixed-step human-versus-human matches.
- Added compatible public matchmaking, private invitations, lobby configuration, server-validated readiness, guest reconnect, scorecards, highlights and reversed rematches.
- Added a snapshot-rendered online HUD with keyboard and touch controls, authoritative timing acknowledgments and clear offline fallback.
- Added loopback WebSocket tests, two-context browser coverage and standalone timing and lifecycle benchmarks.

## Unreleased · Phase 13 Local Multiplayer

- Added two-human Quick Match with player names, franchise, venue, surface, weather and rule selection.
- Added independent remappable profiles, fixed-tick command dispatch, shared-keyboard play, private pass-and-play handoffs and manual running and fielding.
- Added separate player power meters, local scorecards and highlights, confirm exit and restart, same-setup rematch and reversed batting order. Local play leaves saved progress untouched.

## Unreleased · Phase 12 Career and Progression

- Added a custom cricketer creator with twelve species, live 3D preview, a franchise XI slot and seven evidence-driven career stages.
- Added eleven interactive drills, match and tournament progression, rating development, ten achievements, Plumes and cosmetic equipment.
- Added IndexedDB current and recovery saves, migration, backup import and export, shared season and challenge restoration, and storage-denial feedback.
- Preserved Quick Match and the Phase 11 competition presentation. Career content and the renderer use the same simulation and original rules.

## Unreleased · Phase 11 Tournament Systems

- Added the 12-franchise Feather Premier League, Feather World Cup, standalone Super Over and Six Challenge to the Tournament Hub.
- Added seeded group schedules and knockout brackets, live and delegated fixtures, regulation NRR and player statistics, results, champion trophies and validated versioned session state.
- Added original competition marks, six physics-backed challenge variants, session bests and one-click retries. Retained the shared match presentation, replay and cricket rules.
- Added headless competition and browser journeys. See [verification and measured results](PROGRESS.md). A3, A4, A5 and A7 remain pending.

## Unreleased · Phase 10 Presentation

- Added the studio splash, settings, credits, lessons, broadcast score strip, event captions, audio controls and match awards.
- Added a standalone playback clock, alternate replay views, slow motion, skip and seven evidence-based highlight categories.
- Preserved authoritative scoring while improving idle redraw work and quality-dependent framebuffer size.

## Unreleased · Phase 9 Stadiums

- Added eight selectable and playable stadiums with live previews, home grounds, three quality levels and six match camera anchors.
- Added validated elliptical ropes, pitch and outfield profiles, deterministic wind and gusts, altitude drag, weather presentation and venue scorecards.
- Added batched bird crowds, score and sign effects, lifecycle tests, seeded environment trials and cross-browser venue play.

## Unreleased · Phase 8 Feather Power

- Added twelve franchise abilities, explicit keyboard and touch activation, per-side event charge, deterministic cooldowns, AI use and a Classic quick match option.
- Connected effects to existing swing, ball launch, movement and interception inputs. Added HUD cues and paired simulation and browser verification.

## Unreleased · Phase 7 Complete Teams

- Replaced the temporary Quick Match sides with twelve clubs, 132 starters and 48 reserves. Added roster inspection, lineup changes, leaders, contrast-aware strips and named scorecards.
- Connected bounded player skills to live actions and added identity-aware equipment and reactions. Reduced redundant off-camera pose updates.
- Added franchise tests, a [seeded balance study](BALANCE_REPORT.md) and [software rendering comparison](PERFORMANCE_REPORT.md). Art remains interim. Audio references are inactive.

## Unreleased · Phase 6 Bird Character System

- Added twelve original interim species, three body profiles, 25-joint rigid rigs, 53 named actions, equipment and a Character Showcase. Added an offline GLB exporter and verified Blender import.
- Replaced Quick Match box players with independent animated athletes. Bat and ball cues read the existing simulation. Preserved practice, AI, physics and scoring. Native range controls now retain their arrow keys.
- Added 17 headless checks and a four-project showcase journey. See [verification](PROGRESS.md) for the initial missed bowling window and full rerun. The [benchmark](PERFORMANCE_REPORT.md) records lower software frame cadence and higher cached heap.

## Unreleased · Phase 5 Fielding and AI

- Added Quick Match, toss, assisted or manual play, two temporary sides, six difficulty levels, eight field presets, a placement editor, scorecards and rematches. Reused the 120 Hz simulation, batting, bowling and unchanged Phase 4 adjudication.
- Added thirteen procedural player proxies, live ball tracking, keeper and fielder interactions, run calls, dives, target selection and keyboard and touch controls.
- Added 39 headless tests and a full-match browser journey in four projects. Clean install, lint, type checking, 135 headless tests, 36 headed tests and production build passed. See [measurements](PERFORMANCE_REPORT.md) and [assumptions](KNOWN_ISSUES.md).

## Unreleased · Phase 4 Cricket Rules Engine

- Added a headless match controller, timed facts, physics evidence adapter, delivery decisions, innings and scorecards. Versioned five proposed competition presets and configurable tie-breaks.
- Added 41 headless cases covering decisions, lifecycle and deterministic replay, plus a standalone Node benchmark. Lint, strict typing, 96 headless cases, 32 browser cases and production build passed. The [progress report](PROGRESS.md) records the initial browser failure and isolated rerun.
- Preserved the complete design brief, practice modes and existing browser bundle. Owner approval remains open on [A3](KNOWN_ISSUES.md).

## Unreleased · Phase 3 Bowling System

- Added twelve seeded deliveries, a projected pitch target, power and release controls, configurable attributes and stamina, tracking cameras and a practice history.
- Extended the shared ball integrator with pre-bounce swing, bounce response and exact floor observations. Preserved scripted batting and its timing windows.
- Added 22 headless checks and two journeys on each browser project. Final verification passed lint, strict typing, 55 Vitest and 32 Playwright checks and the production build. See [evidence](PROGRESS.md).

**Verification** · Phase 2 passed lint, strict type checking, 33 Vitest cases, 24 Playwright cases and the production build with a chunk-size warning.

## Unreleased · Phase 2 Batting and Physics

- Added an offline 120 Hz arcade drill with four scripted balls, 14 strokes, six timing grades, mirrored hands, aim, power and an optional timing bar.
- Added swept blade and wicket checks, spin, bounce, drag, rolling friction, contact labels, four/six detection, tracking, trails and hit pulses.
- Preserved camera inspection and fixed lost touch activation after a swipe. Added headless and production-browser regression coverage.
- Match rules, bowling controls and all later milestones remain scheduled separately.

## 0.1.0 · Phase 1 Core Engine

- Added strict TypeScript, modular Babylon.js WebGL2 rendering, a Vite static build, ESLint, Vitest and Playwright.
- Built a camera inspection scene for Feather Arena with instanced-looking seating batched into a shared stadium mesh, a marked strip and both wickets.
- Added three camera presets, drag, keyboard, swipe, pinch, wheel, reset, pause and an engine diagnostics panel.
- Added shared asset loading with cancellation, validation, retry, scene cleanup, background suspension and resize handling.
- Fixed accumulated timing error at frame boundaries and a WebKit readiness failure during shader compilation.

## Phase 0 · Design baseline

Captured the full studio brief, technical proposal, sequential roadmap, test strategy and rights decisions.
