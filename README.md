# Feather Cricket

## Graphics and performance

Settings includes Low, Standard and High quality and an optional **Adaptive 3D resolution** switch. Turning adaptation off fixes the resolution to the selected preset. The 3D scale follows the preset and the available framebuffer budget. Menu text and controls use normal browser resolution.

Open Engine diagnostics with **I** or the diagnostics button. The opt-in readout shows recent drawn frame intervals, scene and tick CPU time, GPU timing where available, resource counts and online timing. The diagnostics display starts closed. Choose **Start benchmark**, play, then reopen diagnostics and choose **Stop benchmark**. Expand **Benchmark results** to inspect the run or choose **Export JSON** to save it locally.

See the [performance report](docs/PERFORMANCE_REPORT.md) for before-and-after measurements and the device certification procedure.

## Online Multiplayer

Use Node 24. In one terminal run `npm ci` and `npm run dev:server`. In a second terminal run `npm run dev`. Open the app in two browser profiles or separate private browser contexts, then choose **Online Multiplayer**. Create a private room and share the invitation code, or queue with identical settings in both clients. Pick two different franchises and ready both seats. Space triggers the current bowling, batting or advance action. Touch controls and a keyboard guide are in the match HUD.

For a production build, run `npm run build` and `npm run start:server`. The static game is in `dist/` and the Node server in `dist-server/`. Serve the static site over HTTPS and forward WebSocket upgrades at the same origin’s `/online` endpoint to the Node process. Configure the exact HTTPS origin with `FEATHER_ORIGINS`. The server listens on loopback port 3014 by default and exposes `GET /health`. Vite development and preview already proxy this path locally. The static game and local saves load independently of the server.

See the [deployment and protocol notes](docs/ARCHITECTURE.md) for environment variables, proxy setup and the temporary guest policy.

**Different Birds. One Trophy.**  
Small Potato Studios · 3D arcade cricket for desktop and mobile browsers

Lead a bird franchise through a chase, time a drive, set a trap with spin or risk another run. The planned game pairs a shared cricket simulation with twelve species-specific powers and an optional Classic ruleset.

## Project status

**Phase 13 · Local Multiplayer** adds two-player cricket on one keyboard or touchscreen. Setup supports all twelve franchises, eight stadiums, pitch and weather, and Classic or Feather Power. Quick Match, Career, the Tournament Hub, Showcase and both practices remain available. [Acceptance evidence](docs/PROGRESS.md)

## Play locally with another person

Open **Local Multiplayer**, set each player's name and franchise, and choose **Shared keyboard** or **Pass and play**. Each profile can be remapped in setup. Conflicting keys are rejected. The toss winner chooses the opening innings. The bowler selects a delivery, aims and times the release. The batter sets a shot and times the swing. Once the ball is live, the batting player calls or cancels runs while the fielding player selects, moves and throws with a fielder.

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Start, release, swing or advance | Space | Enter |
| Aim or steer | W A S D | Arrows |
| Previous or next shot or delivery | Q / E | Comma / Period |
| Less or more effort | Z / X | Minus / Plus |
| Call or cancel a run | R / T | Left / Right bracket |
| Dive, catch, throw, switch target | V / C / B / G | Backslash / J / K / L |
| Select next fielder, use Feather Power | H / F | O / Slash |
| Pause | P or Escape | Semicolon or Escape |

Pass and play freezes the delivery at handoff. Acknowledge the named player, then use their touch controls. The fielding player acts first after contact, with an automatic running handoff after the initial fielding window. **Pass control** can switch the next action while the ball is live. The final scorecard offers highlight replays, rematch, reversed batting order and setup. Local play uses a separate match and leaves career and tournament progress untouched.

## Start a career

Open **Career**, choose a franchise and one of the twelve bird rigs, then create your player using the live preview. **Franchise** shows the roster slot you take, your match setup and the Tournament Hub. Career characters join their selected franchise for played tournament fixtures. **Training** opens drills that measure real shots, deliveries, catches, returns, running or a chase. Progress comes from completed training and authoritative results.

Use **Equipment** to spend earned Plumes and inspect the equipped kit. **Dashboard** shows the next objective. **Saves** reports storage status and can export or import a local backup. Saves are local to this browser profile. When the browser denies storage, progress stays available until the page closes. Settings keep their existing local preference storage.

## Play a competition

Open **Tournament Hub** from the stadium. Pick the league or cup, then choose your franchise, format, difficulty, seed and playing rules. View Fixtures, Standings, Bracket or Player statistics as the season advances. **Simulate to my next fixture** plays the other teams through the same cricket engine. **Play fixture** opens the toss and normal batting, bowling and fielding controls. You can explicitly delegate your own fixtures to the same AI. Returning to the hub keeps each saved season available, including after reload when storage is available. **Restart competition** starts a fresh season with its original setup.

Choose **Super Over** for six legal balls and two wickets per side. Select your opening pair, preferred bowler and policy for tied matches. Choose **Six Challenge** for 6, 12 or 30 legal deliveries of spin, pace, yorkers, power hitting, precision or wind. Replay your setup to beat its saved best.

The league and cup use proposed points, qualification and tie-break policies. A3 and A5 remain open. A saved tournament restores its validated evidence journal, and an unfinished fixture returns to the toss. [Competition design](docs/GAME_DESIGN.md)

## Inspect the athletes

Open **Character Showcase** from the ground. Choose a bird and animation. Batting and keeping actions select equipment automatically. Switch the kit separately to test other combinations. Use Front, Side, Back, Orbit and Zoom to inspect the pose. Freeze holds the frame. The marker button jumps to the authored contact time and displays the tick offset. Back to stadium releases the character.

Quick Match uses the same rig system for all thirteen players. Franchise colours, numbers, captain bands and equipment use interim procedural art. See the [asset manifest](docs/ASSET_MANIFEST.md) for Blender interchange and [limitations](docs/KNOWN_ISSUES.md) for art review.

## Exercise the match engine

Run `npm test -- tests/unit/rules.test.ts tests/integration/match.test.ts` under Node 24. These scripted fixtures require no graphics or server. The [match tests](tests/integration/match.test.ts) include all five formats, regulation ties, repeated Super Overs and final-ball chases.

Create a MatchManager with a stable match ID, two teams containing ordered player IDs and eligible bowling IDs, and a versioned preset. Call setup, toss, confirm and startInnings. Each prepare returns the only active delivery context. Supply observations through fromPhysics or EvidenceRecorder, then resolve once. Use snapshot for the scorecard and replay for an isolated historical entry. Start the next innings only at INNINGS_BREAK. See [architecture](docs/ARCHITECTURE.md) and [proposed rules](docs/KNOWN_ISSUES.md).

## Play Quick Match

Choose **Select stadium** to preview all eight venues and tune the pitch, weather, wind and quality. Use the stadium, then confirm the toss. The camera menu offers six views. Pitch follows play automatically, and bowling aim uses the overhead view. The rules and scorecard still follow the selected format.

Open **Quick Match** and use **All franchises** to compare clubs. Pick a rival, kit, format, difficulty and assists. The rival changes strips automatically for contrast. **Rival XI** shows their lineup.

Use **Edit XI** to inspect a player, expand a reserve to replace a starter, or change leadership and keeper. **Confirm XI** saves the draft for this session. Switching your franchise restores its default XI. **Confirm XI & toss** accepts the displayed setup. The winner decides who bats first. A3 competition policy is pending.

Set **Feather Power** to **On** to use the selected franchise's ability. Press **F** or tap the ability when the meter is full and the action is eligible. Classic is the default.

- **Batting** · Select a stroke, aim with A/D or the arrow buttons and start the ball. Press Space or Swing when the marker reaches green. R queues a run, X cancels and turns back, V dives. A run call or cancellation overrides assistance for this ball.
- **Bowling** · Choose a variation and formation. Use Set field to move a ring, slip or deep fielder. Tap the map or use arrow keys outside the selector. Press Done. Tap the pitch or use arrows to set line and length. Set power and press Space twice, once to start and once to release in green. Very late releases can overstep.
- **Fielding** · Move the highlighted player with arrows or drag Move. C readies a catch, V dives or slides, E cycles automatic, striker and bowler ends, T queues a throw. Actions have touch buttons and can be armed during the incoming shot.
- **Match** · Space advances reviews and the innings break. Escape pauses. Scorecard pauses play and shows both batting and bowling figures. Choose Rematch from the final card or Exit match to return to the stadium. Matches are in memory.

## Play bowling practice

Open **Bowling practice**. For a first attempt, select Yorker, keep the default target and set power to 75%. Watch the marker during the run-up and release in the centre of the green band.

| Step | Mouse or touch | Keyboard |
| --- | --- | --- |
| Choose | Use the delivery menu | 1–9 then 0, minus and equals in menu order |
| Aim | Tap or drag on the pitch, or press Aim for the preset | Arrows or WASD move the blue ring. Space accepts the preset for aiming |
| Confirm | Lock target | Space |
| Power | Drag the slider, then press Run up | Up/right or W/D increases by 5 points. Down/left or S/A decreases. Space locks power |
| Timing | Press Release in the moving window | Space |
| Review | Open Last six, then Next ball | Space advances when ready. Escape pauses |

Guide toggles the projected perfect flight. The red ring marks the first bounce. Read the target error in metres and the launch speed in km/h. Maximum power increases spread and costs 18 stamina, with 3 restored on Next ball. Reset practice restores full stamina and clears history. Exit bowling returns to the inspector. Physical wicket contacts have no dismissal or innings effect.

## Play batting practice

1. Open **Batting practice**. Choose a scripted delivery, stroke, power and handedness. Start with Medium and Straight drive.
2. Use A/D, the arrow buttons or a horizontal swipe to adjust aim. W selects Lofted drive and S selects Defensive block. Use the stroke menu for all 14 options.
3. Press Space or tap Bowl. Press Space again or tap Swing as the marker reaches green. The meter can be hidden. Timing, contact and the final outcome appear separately.
4. Use Next or Space to repeat. Escape pauses. Exit practice returns to the camera controls below.

Four and Six describe rope crossings in a drill. The game keeps no innings, dismissals or match score here.

## Run locally

Use Node 24 and npm 11. From the project directory run the following once for dependencies, then start the loopback development server.

```sh
npm ci --ignore-scripts
npm run dev
```

Open the local URL Vite prints. On Windows PowerShell you can use npm.cmd for each command.

| Action | Controls |
| --- | --- |
| Orbit | Drag, swipe, arrow keys or WASD |
| Zoom | Wheel, pinch, + and − buttons, or = and − keys |
| Switch view | Pitch, Wicket and Aerial buttons or 1, 2 and 3 |
| Reset active view | Circular arrow or R |
| Pause and resume | Pause button or Escape |
| Inspect resources or reload the scene | Pulse icon or I, then Reload stadium |

## Review guide

| Document | Decision or reference |
| --- | --- |
| [Game design](docs/GAME_DESIGN.md) | Full studio specification, controls, modes and design defaults |
| [Architecture](docs/ARCHITECTURE.md) | Repository layout, dependency proposal, interfaces, state and data flows |
| [Roadmap](docs/ROADMAP.md) | Phase 0–17 deliverables and acceptance gates |
| [Test plan](docs/TEST_PLAN.md) | Test cases, fixtures, browser coverage and evidence |
| [Known issues](docs/KNOWN_ISSUES.md) | Risks, owner decisions and when they become blocking |
| [Asset manifest](docs/ASSET_MANIFEST.md) | Art, sound, rights and acquisition plan |
| [Progress](docs/PROGRESS.md) | Inspection, verification and handoff |
| [Contributor instructions](AGENTS.md) | Development constraints and reporting |

## Verify the production build

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
```

The build runs strict type checks. Playwright serves dist on loopback port 4174. Use a browser-capable environment with WebGL2 available. After testing, npm run preview serves the production output locally. See the [test plan](docs/TEST_PLAN.md) for coverage and the [license ledger](docs/ASSET_LICENSES.md) for dependency details.
