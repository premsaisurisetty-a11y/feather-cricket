# Decisions, risks and dependencies

## Phase 15.3B · Stage 2 character roster

Between-key supporting grip errors exceed 3 mm p95 on the ten new cover drives. Peacock exceeds the 14,000 mobile hero triangle target in batting kit. Clearance, art approval and physical-device performance remain open. [Stage 2 roster report](reconstruction/character-production/STAGE_2_REPORT.md)

## Phase 15.3B Stage 1.1 · Open technical risks

Physical-device performance, specialist cricket animation review, extreme equipment contact, optional decoder costs and Stage 2 approval remain open. [Corrective report](reconstruction/character-production/STAGE_1_1_REPORT.md)

## Phase 15.3B Stage 1 · Owner review and art handoff

Both pilots require visual review and a manual corrective art pass. Physical-device performance remains unverified. Alternative kit shading, extreme joint deformation and seamless motion interpolation need additional polish. [Stage 1 limitations](reconstruction/character-production/STAGE_1_REPORT.md)

## Phase 15.3A-R · Evidence and dependencies

Public storefront material was available for WCC2, WCC3 and Real Cricket. Public video playback could not be verified, and the exact MSD title remains unverified. Realistic venue budgets, the ratings migration, competitive allocation policy, toss timing and physical-device certification await separate review. [Reference register](reconstruction/REFERENCE_ANALYSIS.md)

## Phase 15.3A cartoon work remaining

Exact MSD footage remains unverified. The cartoon feasibility characters use a 15-joint shared rig and limited deformation. Production-quality sculpting, weight paint, expressive face controls, grip/reach validation, material reduction, art review and hardware tests remain pending. [Reconstruction report](reconstruction/VERTICAL_SLICE_REPORT.md)

## Phase 15.3A evidence and art gaps

Public searches did not yield traceable footage for the exact MSD reference title. Primary camera, controls, pacing and audio observations remain open. The isolated rig uses blockout weights and a scripted trajectory. Tailored weight paint, complete clips, production loading budgets, art approval and agreed-device validation remain pending. [Reference register](reconstruction/REFERENCE_ANALYSIS.md) · [Prototype report](reconstruction/VERTICAL_SLICE_REPORT.md)

## Phase 15.2 · Gameplay and broadcast polish

Gameplay feel and visual quality need owner playtest. Original assets and synthesized cues remain provisional under A4. Online remains snapshot-driven, so displayed contact depends on received samples. The local replay marker is stored only when the contact remains in the bounded ring. A7 and the Phase 15 software performance recovery gate stay open. Timed input, cricket policy, production hosting and rules retain their separate earlier approvals.

The five-trial SwiftShader comparison regressed in desktop p95 (233.3 to 283.3 ms) and median FPS in both viewports. Touch p95 improved from 133.3 to 116.7 ms. Full cold navigation to a playable match was slower while cold menu readiness improved. The graphics timings overlap across trials and the source of the desktop regression remains open.

On initial load, the inherited main-menu shortcuts can overlap the top of the wordmark before the first mode stylesheet loads. The live Quick Match HUD has its own compact layout. Practice drill clips still use the original interim bird geometry and require visual approval.

## Phase 15.1 · Recovery gates

The remote DNS blocker from the earlier preparation attempt did not recur. The local benchmark export and runtime corrections are implemented. Compare startup, rendering, memory and snapshot trade-offs in the [Performance Report](PERFORMANCE_REPORT.md). Software results depend on SwiftShader throughput, virtualized CPU scheduling and browser shader/cache behavior. The paired samples cannot establish rendering or timing on physical devices.

Final desktop software p95 was 233.3 ms versus Phase 14's 200.0 ms. Touch-emulated frame pacing and warm readiness remain slower than Phase 14 in these samples. Packed snapshots use less CPU than Phase 15 compressed snapshots at 32 rooms while using 36.9% more wire bandwidth. Five-minute loopback results cover cleanup and sampled heap behavior without resolving network performance on representative infrastructure. Post-GC local result heap grew by 1.12 MB from the first to the fifteenth match. A longer allocation profile is needed to attribute the trend.

A3–A7 remain pending. A7 is blocked on real Windows, Android and iOS measurements. Internet transport behavior, production capacity and competitive disconnect policy under A6 remain open.

## Phase 15 · Performance limits

A7 is blocked on access to the agreed physical desktops and mobile devices. Chromium SwiftShader under Xvfb and touch emulation provide regression evidence. Thermal behavior, battery drain, hardware GPU timing, orientation handling on real devices and sustained 60 or 30 FPS targets remain open.

Cold menu readiness and first match entry regressed in the paired profiled software sample. With diagnostics closed, desktop-size Standard p95 rose from 216.7 to 250.0 ms and touch-emulated p95 stayed near 117 ms. Online drawing retains the 30 Hz presentation cap. Browser network results describe loopback and application-delay workloads. Competitive timing acceptance, hosting, durable rooms and internet conditions remain under A6. Large Babylon graphics code is still required by the initial 3D ground. Measure it separately from opt-in modes and audio. Review the [performance report](PERFORMANCE_REPORT.md) for current figures.

## Phase 14 · Online limits and pending A6

Online play uses temporary guest sessions and in-memory rooms. It currently has no accounts, ranked queue, durable sessions, regional deployment or cross-process recovery. A full server restart ends hosted matches. The configurable development policy pauses during the grace period and marks an expired match abandoned with no winner. Competition owners must separately approve A6 rules for lobby, pre-toss, live delivery and innings-break disconnects, grace duration, retry, forfeiture and rematch behavior.

Clients interpolate the latest authoritative poses and estimate the release/swing meter from RTT. High latency and stalls can cause a timing command to reach the server after its intended phase. Data-plane limits and snapshots are tuned for local guest matches. Production load, real WAN behavior and physical-device certification need separate verification. A3, A4, A5 and A7 remain pending. No paid hosting or services were provisioned.

## Phase 13 · Local play limits

- Shared-keyboard play requires one keyboard or two keyboards presented by the operating system as a single input device. Physical key rollover can suppress some simultaneous combinations. Remap conflicting or unreliable keys. Key identity follows physical codes. Controller and remote play remain outside this phase.
- Pass and play masks the screen while the device is handed over. It relies on players cooperating when viewing or passing the physical device. Fielding and running split decision time into control windows. Keyboard mode allows both sides to act in parallel.
- The release indicator waits at its late limit until the bowler acts. The established fielding safety timeout still settles a ball if players leave it live. A live delivery has a shared neutral camera, a bowling target view and optional fixed angles. Physical display, keyboard and touch certification remain A7 work.
- Local matches use the shared franchise ratings, powers and competition rules. A3 and A5 remain pending. Existing art and audio are interim under A4. No new assets or hardware dependency were added.

## Phase 12 · Career and save limits

- This prototype stores one career and one season per competition. Records, Plumes and high scores are local to the browser profile. Browser eviction, private mode, quota and clearing site data can remove local progress. Export a backup when moving browser profiles. Storage denial shows session-only status. Stale tabs must reload before saving.
- Saved active tournament fixtures resume at the original toss. Standalone career matches and attempts award progression on completed results and restart when abandoned. The complete training history and tournament evidence can increase the envelope size. Tests use software graphics and emulated touch.
- Preview models and equipment recolors are interim art. Glasses are unavailable on the current Eagle and Peacock rigs. The venue pass unlocks Skycrest in career match setup. Player cards and trophies are collectible inventory entries. A4 approval remains open.
- The stage thresholds, compensation, roster selection policy, qualification, records categories and achievement thresholds are proposed under A3 and A5. A7 physical-device and storage certification remain open.

## Phase 11 · Competition limits

- A3 and A5 remain pending. Review group seeding, leg count, venue assignment, points, seeded final table tie-break, power eligibility and indefinitely repeated knockout Super Overs. The simulation has a finite tick budget to report a stalled headless fixture; the user can retry its uncommitted slot.
- The prototype supports fixed shorter match formats and the rules engine's abandonment outcome. Dynamic rain reductions, revised chase targets and DLS-style scoring are outside the current arcade rules. Exiting a live fixture cancels the incomplete attempt and preserves completed fixtures. A knockout abandonment requires a replay before advancing.
- Tournament statistics exclude tie-breaks and abandoned fixtures. A catch or run-out without an identified defensive player receives no individual fielding credit. The season keeps a local evidence journal and returns unfinished fixtures to the toss when restored.
- Phase 11 kept its bests and seasons in memory. Phase 12 adds local durability, validation and migration, subject to the storage limits above. Interim competition marks, trophy art and existing audio remain subject to A4. A7 device certification remains open.

## Phase 10 · Presentation limits

- The menu track and original procedural effects are provisional. Commentary uses caption text and an optional short event tone. Professional recordings and final asset approvals remain A4.
- Replay stores a bounded visual window of the last delivery and up to eight qualifying highlights. Long clips may begin after the run-up. The playback estimates motion between samples.
- Low and Standard use a smaller framebuffer. High retains full resolution. Hardware throughput, thermal load and accessibility still require A7 physical-device review. The Vite entry-size warning persists.
- Awards and pressure captions follow the current arcade rules. A3 competition policy remains open.

## Phase 9 · Environmental review

- Original geometry, 3D crowds, scoreboard digits, roofs, coastal water and weather are interim. Crowd motion is batched. Light rain is decorative. There are no licensed recordings or production ceremonies. Final art and audio approval remains A4.
- Wind and altitude are arcade approximations. Rain is visual and never changes scoring policy. Review environmental effects and pitch balance before A3 competition policy approval.
- Feather Arena software rendering slowed 21.4% in the one-match Phase 8 comparison. Oceanview Low outperformed Standard in the sampled workload. See [rendering evidence](PERFORMANCE_REPORT.md).
- Software and touch emulation cover technical behaviour. Physical visibility, sustained thermals and frame pacing still require A7 testing. The Vite large-entry warning persists.

## Phase 8 · Power playtest

- The interface uses original typographic symbols and CSS for active, charged and cooldown feedback. Phase 10 still needs final cues, effects and audio review.
- Test power recognition during fast fielding and batting on physical screens. Every fielding power requires a nearby live chance, and every shot power still depends on actual contact. Some activations can expire without affecting play.
- Balance decisions need more seeds, matchup diversity and human inputs. See [paired trials](BALANCE_REPORT.md). A3 competition policy, A4 production art and audio and A7 physical certification remain open.

## Phase 7 · Franchise review

- **Balance** · [2,112 games](BALANCE_REPORT.md) exposed a 7.95 percentage point spread between Ducks and Owls. Compare longer innings, more strokes, chance-normalized fielding and human play before tuning.
- **Presentation** · Provisional art shares the existing kit cut and animation library. Distant fielders omit digits. Brightness checks are a heuristic. Test colour perception, occlusion and readability on physical devices. Audio entries are pending working text only. A4 approval and Phase 10 recordings, mixing and playback remain outstanding.
- **Scope** · Ground assignments are provisional metadata. Feather Arena hosts all matches. Selected squads live in memory. Handedness, bowling arm, style, experience, form and confidence are profile information. No career progression or special powers have been added.
- **Performance** · [Measured costs](PERFORMANCE_REPORT.md) exclude GPU completion. Software frame pacing and timing-sensitive browser automation warrant continued review. A7 physical certification and A3 competition policy remain open.

## Phase 6 · Art and animation review

The procedural silhouettes, rigid segmented wings, single-weight geometry, jersey numbers and sports kit are interim art. A4 production modelling and artistic approval remain open. A constrained reach may stretch a wing for a distant edge or high catch. Hand overlap, helmet and crest intersections, foot sliding, bat clearance, dive height and loop seams need a character artist’s pass. The batting projection uses the authoritative blade at the impact tick, without reconstructing a sub-tick contact point. During a catch-up frame the first sampled marker gets visual priority. Frame timing can hide later poses. This has no effect on match outcomes.

The GLB exporter supplies rest-pose training geometry and named joint nodes. Runtime animation curves, constraint logic and equipment are in TypeScript. No external character loader or final deformation skin has been approved. Physical mobile frame pacing, sustained memory use and readability on small screens remain A7 checks. Existing A3 assumptions still apply.

## Phase 5 · Live-play assumptions

A3 remains open. Quick Match consumes feather-arcade-v1 unchanged. Review the following gameplay approximations before competitive use.

- Wide evidence currently samples a missed ball beyond the striker at 1.04 m lateral displacement or 2.1 m height. Front-foot evidence uses the moving release proxy and the 8.84 m crease. Bat reach is 0.35 m standing or 1.15 m diving. Keepers can stump advancing batters. The live proxies lack pad, body and self-wicket colliders. LBW, leg-bye and hit-wicket evidence remains supported in the rules fixtures.
- Manual fielding offers directional override, contextual action queues and automatic recovery. Without input the primary resumes pursuit after 1.5 seconds and a held return is sent after 165 ticks. Returns are capped at three throws and a 15-second live-field safety limit. Assisted calls stop at five runs. The CPU uses batting order as a temporary skill and matchup proxy. Balance and accessibility need playtesting.
- No final franchises, persistent saves or bird animation are included here. A7 device performance and the Vite entry warning remain open. Browser automation uses software graphics and emulated touch.

## A3 · Proposed competition policy for owner review

The Phase 4 implementation supplies a selectable, versioned proposal. Authorizing development did not approve tournament rules.

**References reviewed**

- [MCC Laws of Cricket, 2017 Code, third edition 2022](https://www.lords.org/getmedia/81bd1d01-c7e7-42f6-ac70-80473a050c32/Laws-of-Cricket-2017-Code-3rd-Edition-2022_1.docx) via the [official edition index](https://www.lords.org/mcc/the-laws-of-cricket). Laws 16–23 cover outcomes, overs, scoring, boundaries, dead balls and extras. Laws 29–30 and 32–39 cover wicket evidence, grounds and dismissals. This is a pinned reference edition.
- [ECB Vitality Blast Men's Competition 2026 playing conditions](https://resources.ecb.co.uk/ecb/document/2026/04/10/7da170f6-0d52-4f5a-86a8-b49bfda334b5/Vitality-Blast-Men-s-Competition-2026.pdf) via [ECB professional county regulations](https://www.ecb.co.uk/about/policies/regulations/professional-county-cricket). Clauses 13.3, 16.7, 21.5 and 28 inform quotas, two-wicket tie-break innings, free hits and T20 field restrictions. The ICC conditions index returned HTTP 403 during review. No ICC certification or full Laws compliance is claimed.

**Owner choices still open**

1. Approve or amend [format limits](GAME_DESIGN.md), integer powerplay lengths for shortened formats, two outside early and five thereafter, field breaches as no-balls, and the ban on consecutive overs. The proposal scales bowler quota by rounding one fifth up. Smaller rosters cap wickets at lineup size minus one.
2. Confirm one-run wide and no-ball awards, free hits for all no-balls, balls-faced convention, automatic decisions without appeals, and the [event priority and evidence contract](ARCHITECTURE.md). The supported penalty is one explicit five-run batting-side award per delivery. Sanction detection and awards to the fielding side remain outside this preset.
3. Decide which competitions accept ties, cap repeat rounds or require a winner. Default zero extra rounds accepts a tie. A positive integer permits that many additional pairs, while repeat continues until a winner or abandonment. A new pair reverses starting order, resets eligibility and uses six balls and two wickets per side. This replaces the Blast countback procedure. Phase 11 supplies a proposed tournament default for review.

**Limits**. Input supplies toss outcome, contact classification, wide eligibility, catch fairness, projection and crease evidence. The engine supports the six planned dismissals. Weather target revisions, mid-innings substitutions, short-run adjudication, misconduct proceedings and complete international playing conditions are outside this arcade proposal. Pause preserves play. Abandonment records its own outcome without a winner. Retained history grows with the number of deliveries and repeat rounds. Phase 5 supplies live evidence within the limits above.

## Phase 3 observations

- The practice solver uses arcade acceleration, a flat pitch, an enlarged visible ball and expanded wicket bounds. A physical hit has no official consequence. No opponent is present.
- The timing window is tick-based. Slow rendering can make it harder to see the centre. The guide assumes a perfect release. Late or fatigued deliveries may land outside the selectable area.
- Early landscape framing obscured the shortest target behind the controls. The revised overhead camera shares its projection constants with pitch input. Retain the target conversion and mobile drag tests.
- Browser results use software WebGL and emulated touch. Physical devices, sustained battery and GPU use, and long-session memory trends remain open under A7. The entry chunk still triggers Vite's size warning.

## Phase 2 observations

- **Resolved touch regression**. On Linux headed Chromium at 844 × 390 a swipe could suppress the next synthesized click. Four instrumented zoom attempts left distance at 15.70 despite pointer events. Handling touchend once for zoom and swing restored 13.51 in four repeats. Desktop and keyboard retain native clicks. Keep the original rotate/zoom journey.
- **Practice approximations**. The blade and wicket use expanded box volumes and the displayed ball is enlarged for visibility. Four and Six use the centre crossing the catalog radius with a ground-first tie. Review geometry and adjudication before rules sign-off. Scripts do not simulate a bowler's inputs.
- **Coverage limits**. Virtual-display WebGL and touch emulation do not establish mobile GPU, battery, latency or sustained frame-rate targets. A7 remains open. The Vite entry chunk still exceeds the warning threshold.

## Phase 1 observations

- **Startup cost**. The 0.1.0 production build emits a Vite chunk warning for the Babylon.js entry bundle. Measure cold startup on A7 devices and review lazy imports before increasing the asset budget. See the [performance report](PERFORMANCE_REPORT.md).
- **Browser coverage**. Firefox startup failed inside the Windows sandbox. The standard user environment passed all Firefox cases. Playwright requires a working WebGL2 backend. Chromium touch emulation covers landscape gestures and viewport changes. Physical Android and iOS certification is outstanding.
- **Resolved defects**. An initial timing test yielded 119 ticks in one second. Absolute integer timestamp differences now produce 120 at all three fixture rates. The first WebKit build prematurely rejected loading while shaders compiled. Bounded readiness polling now precedes the first frame. Re-run engine.test.ts and ground.spec.ts for either regression.

Phase 0 identified planning risks. Runtime defects require a build to reproduce. Track future defects with build, device, steps, expected and actual behavior, severity, owner and regression case.

## Owner approval register

The owner approved A1 and A2 for Phase 1. A3–A8 remain open at the listed gates. The owner has authorized development through Phase 11 in separate milestone requests.

| ID | Decision and recommendation | Needed by |
| --- | --- | --- |
| A1 | Approve the [architecture](ARCHITECTURE.md) including one shared TypeScript simulation, DOM UI, WebGL2 Babylon.js presentation, a standalone static client and a separate authoritative Node service later | Before Phase 1 |
| A2 | Approve private npm scaffolding, the Phase 1 runtime and development tools in the dependency table, browser test downloads and studio-created temporary geometry. Review exact resolved versions and license ledger at setup | Before Phase 1 |
| A3 | Reference review complete. Owner decision pending on feather-arcade-v1 limits, exceptions and tie policy above | Before Phase 4 rules sign-off |
| A4 | Select in-house or commissioned models, animations, logos, music, voice talent, fonts and sound. Approve any external terms, fees, attribution and distribution rights per [manifest](ASSET_MANIFEST.md). Approve GLB loader dependency | Before relevant acquisition or Phase 6 import |
| A5 | Confirm proposed league playoffs, Cup seeding, points, tie-breaks, achievement definitions and unlock pacing. Decide how earned access interacts with local competition | Phases 11–12 |
| A6 | Approve production server host, regions, traffic budget, retention, accounts, grace period, disconnect, forfeiture and reconnection rulings. Approve database hosting and operational costs if needed | Before Phase 14 provisioning |
| A7 | Select target desktop and physical phones, minimum browser coverage and download caps. Review optional WebGPU, compression codecs or Havok only with measured gains and licensing checks | Identify test devices in Phase 1, finalize budgets by Phase 15 |
| A8 | Authorize each Poki and CrazyGames agreement, SDK, ad format, consent flow, release destination and commercial terms separately. Verify current official integration instructions before use | Before Phase 16 integration and publication |

No paid service, SDK integration, external content license or publishing commitment has been made.

## Risk controls

| Risk | Consequence | Mitigation and proof |
| --- | --- | --- |
| Empty folder lacks Git history | Harder rollback | Establish source control and ignore generated, secret and private files during approved setup. Preserve lockfile and milestone changes |
| Contact and animation drift | A visible hit scores as a miss | One tick timeline, swept tests, slow playback and marker overlays in Phase 2 |
| Delivery exceptions cascade | Incorrect chases and player credits | One adjudication path with hand-calculated fixtures and duplicate resolution checks in Phase 4 |
| Fixed-step workload on phones | Delayed input or simulation lag | Profile tick cost in Phase 1, review 120 Hz candidate in Phase 2, tune before freezing replays. Adapt graphics independently |
| Bird proportions and flight | Unreachable catches or unfair reach | Bound reach, validate rigs at both extremes and compare species fixtures in Phases 5–8 |
| Solo art and audio workload | Late or mismatched content | Reuse skeletons and stadium kit, batch validation and record per-item clearance. Preserve all franchise and ground targets |
| Browser storage loss | Missing career or duplicate grants | Validate migrations, receipts, backup and visible session-only status. Simulate interrupted writes in Phase 12 |
| Network delay and disconnects | Unfair delivery timing or split results | Server deadlines, bounded input buffer, snapshots and two-client fault tests in Phase 14 |
| Host restrictions or SDK failure | Stalled matches or unauthorized placements | Independent standalone build, approved break points, adapter timeouts and callback tests in Phase 16 |
| Unmeasured target devices | Unsupported performance claims | Baseline real hardware early and repeat full-match measurements before final quality sign-off |
