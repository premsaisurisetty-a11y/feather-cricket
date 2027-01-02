# Phase 7 franchise balance study

## Phase 15.3A-R · Prospective ratings and allocation

The current measured balance remains unchanged. Future trials must separate role and species effects, preserve equal seat exposure, report confidence on head-to-head results and compare allocation policies by format and mode. [Balance design](reconstruction/PLAYER_BALANCE_DESIGN.md)

## Phase 15 · Deterministic comparison

The AI batting selector reuses the same computed fielder angles across stroke candidates. Candidate order, scoring weights and random calls retain the previous sequence. For the Phase 14 and Phase 15 comparison, 30 Quick Cricket fixtures across all six difficulties used seeds 1–5, two venue conditions and Classic and Feather Power. The checkpoint hashed elapsed ticks and every authoritative final match snapshot, including delivery history. Each difficulty produced an identical digest. Headless regression also compares complete snapshots at 30, 60, 120 and 144 Hz presentation schedules.

## Phase 14 · Network play

Online matches use the same franchise ratings, physics, Power charge and competition presets as shared-device play. The development matchmaker groups requested settings and does not calculate skill ratings or compensate scores for ping. The 120 Hz match owner uses a bounded timing window for both seats. Differences between seats under asymmetric latency need human playtesting before a competitive rollout. The loopback timing samples in [Performance Report](PERFORMANCE_REPORT.md) measure feedback and jitter and establish no competitive balance result.

## Phase 13 · Human control

Both sides use the same input eligibility rules, and neither receives batting, bowling or running decisions from the AI. Club ratings and earned Feather Power still affect existing gameplay. Headless matched inputs verify identical match snapshots at two frame schedules with changed same-tick input arrival order. This checks ordering and parity of control, while human matchup and physical-device balance remain separate playtests.

## Phase 12 · Career balancing

Career play uses the existing 1–100 rating model. Training increases one relevant rating by one or two points. Completed match evidence can increase power, pace, stamina, agility, reaction or throwing. Cosmetic purchases and configuration have no rating effect. The progression tests reach Feather Legend with successful training, completed supervised fixtures and a League title. This verifies reachability under the proposed thresholds. Human pacing, role balance and gameplay effects across a long career remain A5 playtests.

## Phase 11 · Seeded competition samples

The isolated competition benchmark played 245 Quick Cricket fixtures across three complete League seasons and two complete Cups. Conditions follow the proposed home and seed-assigned venue policies. Both sides used the existing Normal AI, franchise ratings and the same seed within each Classic/Power pair. Runs and wickets below are regulation totals. Tie-break action does not enter the standings or player leaderboards.

| Competition | Seed | Playing rules | Fixtures | Champion | Runs | Wickets |
| --- | ---: | --- | ---: | --- | ---: | ---: |
| League | 51 | Classic | 69 | Sparrow Superstars | 931 | 336 |
| League | 51 | Feather Power | 69 | Sparrow Superstars | 920 | 334 |
| Cup | 51 | Classic | 19 | Owl Guardians | 242 | 91 |
| Cup | 51 | Feather Power | 19 | Owl Guardians | 258 | 92 |
| League | 761 | Classic | 69 | Eagle Titans | 1,006 | 353 |

These samples establish that complete seasons progress using actual play and that changing the seed or enabling powers can change aggregate outcomes. Five short AI seasons are insufficient to infer human balance or sign off A3 or A5. Keep qualification, venue assignment, format length and power eligibility in the next competition policy review. [Benchmark method](PERFORMANCE_REPORT.md)

## Phase 10 · Score preservation

Broadcast fields read the cricket snapshot. Captions, awards, cameras and replay never award runs or wickets. The presentation tests compare score displays before and after replay skip and verify that recording leaves the original match snapshot intact. Performance samples compare the same control schedule across builds and preference settings. Phase 10 does not rebalance clubs or playing conditions.

## Phase 9 · Venue comparison

Each of the eight venues played twelve Quick Cricket fixtures. Six seeds (13, 51, 307, 512, 614 and 1379) ran with Classic and Feather Power using the same two squads, default Normal difficulty, ideal straight drives and centred release. The human fixture never pressed power. The AI could spend earned charge in enabled fixtures. Totals include both innings. Changes compare the winner or tie to the same fixture at Feather Arena.

| Venue | Matches | User wins | Ties | Runs | Wickets | Fours | Sixes | Catches | Changed results |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Feather Arena | 12 | 0 | 2 | 144 | 110 | 16 | 0 | 90 | 0 |
| Frostwing Stadium | 12 | 0 | 2 | 144 | 110 | 16 | 0 | 90 | 0 |
| Golden Dunes Arena | 12 | 8 | 0 | 86 | 122 | 4 | 0 | 100 | 8 |
| Neon Nest Stadium | 12 | 2 | 0 | 136 | 118 | 16 | 0 | 90 | 4 |
| Emerald Bowl | 12 | 4 | 0 | 170 | 124 | 18 | 0 | 100 | 4 |
| Oceanview Oval | 12 | 2 | 0 | 134 | 128 | 12 | 0 | 94 | 4 |
| Skycrest Arena | 12 | 2 | 2 | 169 | 119 | 19 | 0 | 96 | 6 |
| Royal Feather Dome | 12 | 2 | 1 | 105 | 109 | 10 | 0 | 93 | 5 |

Ground size, pitch, outfield and wind vary together under venue defaults. This sample captures the whole venue effect under one input style. It cannot isolate individual parameters or establish fair competitive settings. The seeded comparisons also do not assess player adjustment to visibility, ground size or breeze. Verify with broader human play before changing A3.

Reproduce after install with `npx tsc --ignoreConfig --target es2022 --module commonjs --strict --skipLibCheck --outDir /tmp/fc9-bench tests/bench/venues.ts` and `node /tmp/fc9-bench/tests/bench/venues.js`.

## Phase 8 · Paired Classic and Feather Power trials

Ran 144 matched pairs (288 complete matches). Each pair used the same lineup, opponent, seed and human input schedule. Each club occupied the controlled side in 12 pairs. Each regime rotated to a different opponent. Seeds were 51, 307 and 1379. Equal conditions within each pair included the same toss choice, difficulty and standard arena.

| Format | Difficulty | Shot | Manual bowling | Controlled activation policy |
| --- | --- | --- | --- | --- |
| Super Over | Easy | Straight drive | Yorker | First eligible moment |
| Quick Cricket | Normal | Lofted drive | Spin | Wicket or chase pressure, or six deliveries remaining |
| Short Match | Hard | Defensive block | Yorker | First eligible moment |
| Short Match | Expert | Cover drive | Spin | No manual activation, CPU still eligible |

Scores are controlled-side minimum, quartiles and maximum. Wins and ties count matches. Wickets, boundaries, catches, completed running events and run-outs include both sides. Applied counts effects observed in a launch, contact, run or successful fielding action. This counts application to simulation inputs. It does not prove the ability was decisive. Cooldown counts subsequent deliveries served under cooldown.

| Mode | Matches | Wins | Ties | Scores | Wickets | Boundaries | Catches | Run events | Run-outs | Activations | Applied | Invalid | Cooldown balls |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Classic | 144 | 74 | 17 | 1/5/7/38/62 | 827 | 706 | 479 | 1378 | 20 | 0 | 0 | 0 | 0 |
| Feather Power | 144 | 71 | 17 | 1/5/7/38/62 | 812 | 725 | 464 | 1417 | 18 | 702 | 465 | 0 | 1355 |

| Controlled club | Classic wins | Enabled wins | Controlled activations | Applied |
| --- | ---: | ---: | ---: | ---: |
| united | 6 | 5 | 7 | 7 |
| challengers | 5 | 6 | 33 | 5 |
| titans | 7 | 6 | 26 | 1 |
| strikers | 6 | 6 | 9 | 9 |
| dynamos | 7 | 6 | 27 | 22 |
| rangers | 6 | 6 | 8 | 8 |
| guardians | 4 | 5 | 33 | 0 |
| emperors | 5 | 5 | 33 | 27 |
| warriors | 7 | 6 | 25 | 2 |
| royals | 6 | 6 | 27 | 27 |
| stars | 8 | 8 | 8 | 8 |
| giants | 7 | 6 | 20 | 20 |

The winner or tie classification changed in 8 pairs. The total controlled-side score change was +25 across 144 pairs. The enabled policy reduced the controlled win rate from 51.39% to 49.31%. Owl's extra timing window never applied under this schedule, which always swung on the target tick for the player. The batting contact test exercises the widened window directly. Eagles and Penguins had few applied effects relative to activations. Human tests should sample harder catches and genuine slide opportunities. The small repeated cohorts and differences in timing, shot choices and oppositional use leave individual effects uncertain.

Reproduce with Node 24 using `npx tsc --ignoreConfig --target es2022 --module commonjs --strict --skipLibCheck --outDir /tmp/power8 tests/bench/power.ts`, then `node /tmp/power8/tests/bench/power.js`. See the [fixture](../tests/powerFixture.ts) and [aggregation](../tests/bench/power.ts).

## Controlled trial

We played 2,112 complete Super Overs with the production QuickMatch and scoring engine. Each club made 352 appearances against eleven opponents, 16 seeds per ordered match-up, with both user and CPU roles. The same 16 seeds apply to every pairing. These seeds give the user the toss and the fixture chooses to bat. The user plays a straight drive on the target tick and releases at age 54. Normal difficulty, default XIs, assists, 57 m rope, standard pitch and 120 Hz fixed input were held constant. CPU choices and field outcomes follow the seeded simulation.

Bat and conceded are runs off the bat and bowler-charged runs respectively per six legal balls. BW counts bowler-credited dismissals. Catches and run-outs count successful fielding outcomes, including assisted play. Each distribution lists minimum, lower quartile, median, upper quartile and maximum using floor ranks. Win percentage includes tied games in the denominator.

| Club ID | Played | Won | Tied | Win % | Bat | Conceded | BW | Catches | Run-outs | Scores | Wickets lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| united | 352 | 143 | 88 | 40.63 | 3.24 | 3.1 | 511 | 380 | 1 | 0/1/2/4/10 | 0/1/2/2/2 |
| challengers | 352 | 131 | 91 | 37.22 | 2.84 | 3.11 | 537 | 371 | 0 | 0/1/1/3/9 | 0/1/2/2/2 |
| titans | 352 | 134 | 87 | 38.07 | 3.16 | 3.08 | 515 | 371 | 0 | 0/1/1/4/9 | 0/1/2/2/2 |
| strikers | 352 | 127 | 94 | 36.08 | 2.84 | 3 | 536 | 372 | 0 | 0/1/1/3/9 | 0/1/2/2/2 |
| dynamos | 352 | 145 | 85 | 41.19 | 3.33 | 2.94 | 537 | 390 | 0 | 0/1/1/4/9 | 0/1/2/2/2 |
| rangers | 352 | 133 | 89 | 37.78 | 3.06 | 3.06 | 538 | 368 | 0 | 0/1/1/4/9 | 0/1/2/2/2 |
| guardians | 352 | 117 | 95 | 33.24 | 3.03 | 3.26 | 509 | 360 | 0 | 0/1/1/4/9 | 0/1/2/2/2 |
| emperors | 352 | 120 | 97 | 34.09 | 2.87 | 3.08 | 515 | 370 | 0 | 0/1/1/3/9 | 0/1/2/2/2 |
| warriors | 352 | 120 | 92 | 34.09 | 2.96 | 3.18 | 501 | 353 | 6 | 0/1/1/4/9 | 0/1/2/2/2 |
| royals | 352 | 141 | 88 | 40.06 | 3.18 | 3.03 | 518 | 364 | 0 | 0/1/1/4/9 | 0/1/2/2/2 |
| stars | 352 | 134 | 90 | 38.07 | 3.26 | 3.14 | 534 | 381 | 1 | 0/1/2/4/9 | 0/1/2/2/2 |
| giants | 352 | 121 | 96 | 34.38 | 2.89 | 3.16 | 523 | 377 | 0 | 0/1/1/4/9 | 0/1/2/2/2 |

## Playtest priorities

Duck Dynamos led Owl Guardians by 7.95 percentage points. Compare the Ducks' scoring and the Owls' runs conceded with varied shots, longer spells and real users before tuning. The Penguins had the fewest catches but recorded six of the eight run-outs. Test ground recovery and chances per catch separately. Fielding counts depend on the chances offered.

The 546 ties, very low median scores and two-wicket limit compress results. Shared seeds and repeated inputs mean appearances are correlated. A single over samples few batters and bowlers. The range is a playtest flag. This study cannot establish statistical significance or general franchise parity.

## Reproduce with Node 24 after npm ci

```sh
npx tsc --ignoreConfig --target es2022 --module commonjs --types node --strict --skipLibCheck --outDir /tmp/stats7 tests/bench/balance.ts
node /tmp/stats7/tests/bench/balance.js
```

The benchmark prints the table rows. See [the fixture](../tests/quickFixture.ts) and [seed list and aggregation](../tests/bench/balance.ts).
