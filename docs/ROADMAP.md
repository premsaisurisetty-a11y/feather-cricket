# Sequential development gates

## Phase 15.3B · Stage 2 character roster

Phase 15.3B Stage 2 enters owner review on the isolated roster branch. Continuous grip, art and physical-device gates remain open. Phase 15.3C, 15.3D and 16 remain unstarted. [Stage 2 roster report](reconstruction/character-production/STAGE_2_REPORT.md)

## Phase 15.3B · Stage 1.1 character recovery

The owner authorized technical correction of the existing Pigeon and Rooster only. Recovery covers grip and foot constraints, equipment, transitions, LOD and transfer. Explicit Stage 2 approval remains open. [Corrective report](reconstruction/character-production/STAGE_1_1_REPORT.md)

## Phase 15.3B · Stage 1 character pilots

Stage 1 authorizes only the original Pigeon and Rooster assets, source rig, cricket-motion feasibility and isolated review. Gate B7 requires separate owner approval of both characters. The other ten species, Phase 15.3C, Phase 16, A3–A7 and recovery/physical-device performance gates stay pending. [Pilot engineering report](reconstruction/character-production/STAGE_1_REPORT.md)

## Phase 15.3A-R · Realistic blueprint revision

The verified Phase 15.3A source is 552a859. The revised blueprint covers professional environments, gameplay technique, natural species attributes, allocation, coin toss, broadcast wireframes and feasibility. A3–A7, prior performance gates and owner acceptance remain open. [Implementation roadmap](reconstruction/IMPLEMENTATION_ROADMAP.md)

## Phase 15.3A · Option A cartoon revision

The owner selected original stylized cartoon birds, superseding Option B. Phase 15.3A continues on the existing reconstruction branch from verified `d091859`, with an isolated cartoon delivery study and eighteen specifications. Owner style and blueprint review remains open. Phase 15.3B, Phase 16 and A3–A7 remain separately gated. [Blueprint](reconstruction/README.md)

## Phase 15.3A · Earlier Option B study

The earlier brief selected Option B, athletic humanoid birds, and authorized original design and feasibility work from `d091859`. The deliverable is an isolated rigged delivery study, twelve original character concept sheets and a reconstruction blueprint. Exact primary-reference footage remains unverified. Production art, the Phase 15.1 and 15.2 recovery gates and A3–A7 remain open. Phases 15.3B through 15.3H each require separate authorization, as does Phase 16. [Reconstruction roadmap](reconstruction/IMPLEMENTATION_ROADMAP.md) · [Evidence](reconstruction/VERTICAL_SLICE_REPORT.md)

## Phase 15.2 · Gameplay and broadcast polish

The owner authorized gameplay and cinematic polish on `phase-15-2-gameplay-polish` from `8115dd9`. The technical gate covers headed regressions, seeded parity, gameplay captures and comparison against Phase 15.1. The regression suite and seeded parity passed. Gameplay feel awaits owner review and the desktop software performance regression remains open. The Phase 15 performance and A7 hardware gates are separate. A3–A7 remain open. Phase 16 requires its own authorization.

## Phase 15.1 · Corrective subphase

Implement Phase 15 recovery on the isolated branch. Gate A requires fresh functional verification. Gate B requires measured recovery or explicit owner approval of residual trade-offs. Gate C requires real-device certification. Gate A passed. Gate B remains open and Gate C is blocked under A7. Track the independent results in [Progress](PROGRESS.md) and [Performance Report](PERFORMANCE_REPORT.md). Phase 16 requires separate authorization.

## Phase 15 · Optimization

The owner authorized Phase 15 on verified Phase 14 commit `87d4a98e`. Track measured implementation status in [Progress](PROGRESS.md) and the physical-device gate in the [performance report](PERFORMANCE_REPORT.md). A3 through A7 remain pending. Phase 16 needs separate authorization.

## Phase 14 · Server-authoritative online play

The Phase 14 integration branch adds private and public online rooms, a fixed-tick server, versioned input and state synchronization, guest reconnection, online results and rematches. Its verification record is in [Progress](PROGRESS.md). A3, A4, A5 and A7 remain open. A6 still covers where and how to operate the service and what rulings apply to competitive disconnects. Phase 15 subsequently received separate approval.

**Phase 14 gate** · The owner authorized Phase 14 on the verified Phase 13 baseline. Track technical acceptance in [Progress](PROGRESS.md). A3 through A7 remain open as applicable.

The owner approves the architecture before Phase 1 starts. From Phase 1 onward each gate requires the [test plan](TEST_PLAN.md), passing regressions, a progress report and resolution of blocking defects. Keep inactive modes out of the visible menu until usable. Phase 10 supplies the shared shell. Later modes supply their own functional screens.

| Phase | Deliverable | Minimum acceptance evidence |
| --- | --- | --- |
| 0 Architecture and Planning | Inspect workspace, preserve requirements, define boundaries, approvals and tests | Nine requested documents, full brief comparison, valid links, phase coverage and baseline report. Record approval separately |
| 1 Core Engine | Scaffold, asset handles, camera, inputs, practice stadium, diagnostics | Clean install, lint, types, tests and production build pass. WebGL2 renders pitch and wickets, camera follows controls, resize, pause, retry and repeated disposal work on desktop and touch |
| 2 Batting and Physics | Fixed-step flight and all 14 strokes against scripted balls | Reproduce contacts across frame rates, grade all timing windows, distinguish miss, edge, block, carry, four and six. Pass swept collision cases |
| 3 Bowling | Twelve delivery selections, target, power and release | Mouse, keyboard and touch can complete the sequence. Verify aim error, stamina and distinct bounce or movement profiles in recorded trials |
| 4 Cricket Rules | Headless match lifecycle, umpiring and scorecard | All five formats complete from toss to result with scripted facts. Pass six dismissal types, extras, free hits, limits, tie and duplicate-event fixtures |
| 5 Fielding and AI | Live Quick Match with six difficulties, manual and assisted running and fielding | Finish both innings batting and bowling against AI. Verify assignments, returns, catches, dives, cancellation and close run-outs. Compare seeded difficulty cohorts |
| 6 Bird Character System | Reusable rigs and species adaptations | All twelve silhouettes readable. Review every section 20 action and contact marker with tall and short rigs. Validate player configuration and loading |
| 7 Complete Teams | Data-driven squads and franchise presentation | Twelve selectable teams, 132 unique starters minimum, leaders, profiles, statistics, crests, kits, home grounds, intros, celebrations, chants and anthems mapped and exercised |
| 8 Feather Power | Twelve context-specific powers and Classic switch | Each ability has paired on/off tests, cost, eligibility, cooldown and feedback. No forced scoring or dismissal. Classic matches neutral fixtures |
| 9 Stadiums | Eight playable grounds and environment presets | Audit every section 7 structure and camera anchor, play on every pitch, compare environmental effects and verify unload on switches |
| 10 Presentation | UI, cameras, audio, tutorial, replays and Quick Match polish | Complete Quick Match by keyboard and touch from splash through awards. Verify seven highlight triggers, commentary, independent mixing, accessibility and identical score after replay |
| 11 Tournament Systems | League, World Cup, Super Over and Six Challenge | Advance all fixtures, standings, player stats, playoffs and trophy. Verify tie resolution, NRR and challenge modifiers. Emit resumable competition state for Phase 12 |
| 12 Career and Progression | Creation, training, customization, rewards, achievements, persistence | Reach Feather Legend via valid events, test all ten named achievements, resume competitions and career across reload, validate equipment neutrality and recover old saves |
| 13 Local Multiplayer | Two control profiles and shared-device handoff | Play both sides on keyboard and touch, confirm private selection and role changes, clear held input and finish a rematch |
| 14 Online Multiplayer | Server rooms, lobby, queue, codes, reconnection and validation | Two clients converge on one server result under delay and reconnect. Reject malformed, stale and excessive input. Offline build works with server down |
| 15 Optimization | Asset, rendering, memory and latency passes | Record device and download budgets. Demonstrate desktop 60 FPS and supported mobile 30 FPS targets on agreed devices, stable resource counts and equivalent scoring at each preset |
| 16 Platform Integration | Standalone and authorized host builds | Standalone passes without host services. Each approved integration passes host lifecycle, failed placement, pause and single-reward tests. Record outstanding host approvals explicitly |
| 17 Final Quality Assurance | Release candidate, accessibility, tuning and distribution review | All section 39 criteria evidenced, all 24 screen paths exercised, cross-browser matrix complete, licenses cleared, no dead controls or temporary release content. Record sign-off and rollback build |

## Documentation lifecycle

Phase 0 establishes the nine files in section 40. At Phase 1 create docs/CHANGELOG.md, docs/ASSET_LICENSES.md, docs/PERFORMANCE_REPORT.md and docs/RELEASE_CHECKLIST.md alongside the first build, dependency ledger and measurements. Maintain all thirteen from then on. Link each gate to test evidence, named affected files, outstanding dependencies and the next decision in [progress](PROGRESS.md).
