# Phase 7 franchise balance study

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
