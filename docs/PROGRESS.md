# Development progress

## Phase 1 · Core Engine · 2026-12-28 · 0.1.0

**Status** · The automated Phase 1 gate passed. The owner authorized A1 and A2 and requested a stop at Phase 1. Phase 2 awaits a separate instruction.

1. **Implemented**. A standalone production client opens Feather Arena in WebGL2. It renders two wickets with bails, creases, field, stands and floodlights. Three camera presets support orbit, zoom, reset and resize. Engine diagnostics, pause, visibility handling, catalog validation, retry and scene disposal work through the client UI.
2. **Created**. Local Git metadata, .gitignore, index.html, package.json, package-lock.json, tsconfig.json, tsconfig.tools.json, eslint.config.js, vite.config.ts, playwright.config.ts, public/{arena.json,mark.svg}, src/{main.ts,style.css}, src/camera/orbit.ts, src/core/clock.ts, src/engine/{assets,game,scene}.ts, src/input/controls.ts, src/stadiums/{arena,geometry,pitch}.ts, tests/unit/engine.test.ts, tests/integration/assets.test.ts, tests/e2e/ground.spec.ts and docs/{CHANGELOG,ASSET_LICENSES,PERFORMANCE_REPORT,RELEASE_CHECKLIST}.md.
3. **Modified**. README.md, AGENTS.md and docs/{ARCHITECTURE,PROGRESS,ROADMAP,KNOWN_ISSUES,TEST_PLAN,ASSET_MANIFEST}.md. The original studio brief remains in GAME_DESIGN.md.
4. **Executed**. npm ci --ignore-scripts, npm run lint, npm run typecheck, npm test, npm run build and Playwright test --reporter=list against the production preview. See [coverage](TEST_PLAN.md).
5. **Results**. Clean setup succeeded. Lint and strict types passed. Vitest passed 10/10 in two files. Vite built index-DGgNITnb.js with a chunk warning. Playwright passed 20/20 in 6.2 minutes. All four projects passed all five cases. Screenshots reside in test-results under each project's pitch.png. The Windows sandbox prevented Firefox from launching. It ran in the standard user environment. Initial failures exposed the clock rounding and asynchronous shader readiness bugs, both fixed and retested.
6. **Issues**. Physical Android and iOS, GPU memory and sustained motion performance await hardware validation. See [risks](KNOWN_ISSUES.md).
7. **Temporary assets**. Studio-authored practice ground, seating, flags, pavilion, pitch, stumps and identity art. [Inventory](ASSET_MANIFEST.md)
8. **Measurements**. One scene, one asset entry, five meshes, one material and zero textures after 50 desktop reloads. Main JS measured 1,028.56 kB minified and 249.51 kB gzip. [Performance report](PERFORMANCE_REPORT.md)
9. **Remaining dependencies**. Owner selection of representative devices under A7 and the later decisions in the approval register. The standalone scene runs locally without host services.
10. **Next milestone**. Phase 2 Batting and Physics, pending user direction. The Phase 1 build ends at camera inspection.

## Phase 0 · Architecture and Planning

**Status** · Phase 0 document checks passed. Phase 1 awaits explicit owner approval of A1 and A2.

1. **Work completed**. Inspected the workspace, preserved the studio brief, proposed the module and dependency design, defined milestones, test fixtures, asset handling and approval decisions. Gameplay implementation has yet to begin.
2. **Files created**. [AGENTS.md](../AGENTS.md), [README.md](../README.md), [GAME_DESIGN.md](GAME_DESIGN.md), [ARCHITECTURE.md](ARCHITECTURE.md), [ROADMAP.md](ROADMAP.md), [PROGRESS.md](PROGRESS.md), [TEST_PLAN.md](TEST_PLAN.md), [KNOWN_ISSUES.md](KNOWN_ISSUES.md) and [ASSET_MANIFEST.md](ASSET_MANIFEST.md).
3. **Existing files modified**. None. Initial inspection with Get-ChildItem -Force found zero entries. Git status reported no repository. Node v24.14.1 and npm 11.11.0 were available.
4. **Checks executed**. Workspace inventory, environment inspection and document verification per [test plan](TEST_PLAN.md).
5. **Results**. Node assertions passed for the nine-file inventory, nonempty content, 34 local link references, all 40 original sections matching the supplied text after newline normalization and all 18 consecutive phase gates. Application suites begin with the first executable milestone.
6. **Known issues**. See [decisions and risks](KNOWN_ISSUES.md). Hardware, competition presets, rights, backend and publishing decisions remain open.
7. **Temporary assets**. None. Proposed development proxies are tracked in the [manifest](ASSET_MANIFEST.md).
8. **Performance observations**. No build or target hardware measurements. Frame rates and simulation frequency are design targets.
9. **Dependencies**. Architecture and Phase 1 tools await owner approval. No project packages installed.
10. **Next milestone**. Phase 1 Core Engine after approval. Establish the build, render a practice ground, verify controls, loading, camera, diagnostics and resource cleanup.

## Subsequent entries

Append a dated report for each phase using the ten fields above. Include the build identifier, commands, evidence locations, failures, deferred decisions and gate status. Preserve earlier observations when updating current status.
