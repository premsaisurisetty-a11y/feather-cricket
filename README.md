# Feather Cricket

**Different Birds. One Trophy.**  
Small Potato Studios · 3D arcade cricket for desktop and mobile browsers

Lead a bird franchise through a chase, time a drive, set a trap with spin or risk another run. The planned game pairs a shared cricket simulation with twelve species-specific powers and an optional Classic ruleset.

## Project status

**Phase 1 · Core Engine** opens Feather Arena for camera and engine testing. Use a WebGL2 browser. The owner approved A1 and A2 for this milestone. [Acceptance evidence](docs/PROGRESS.md)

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
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
```

The build runs strict type checks. Playwright serves dist on loopback port 4174. Use a browser-capable environment with WebGL2 available. After testing, npm run preview serves the production output locally. See the [test plan](docs/TEST_PLAN.md) for coverage and the [license ledger](docs/ASSET_LICENSES.md) for dependency details.
