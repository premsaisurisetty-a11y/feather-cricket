# Stage 2 · Complete character roster

The isolated showcase adds ten original cartoon character asset sets to the approved Pigeon and Rooster foundation. The twelve existing franchises and their 180 player identities can be inspected in the browser. The new assets are review candidates. Owner art approval, continuous deformation quality and physical-device performance are open.

The target branch is `phase-15-3b-stage-2-complete-character-roster`. Its parent is the exact requested `838004c23ef8a62ec1dca7728fc403d2f0e7b442` from `phase-15-3b-stage-1-1-character-recovery`. The source branch's later `ed4afe3` Vercel configuration was inspected separately. This phase packages its own `/character-roster/` route. Production and branch previews have separate deployments.

| Area | Report |
|---|---|
| Species, silhouettes, kits and poses | [Complete roster specifications](COMPLETE_ROSTER_SPECIFICATIONS.md) |
| Editable master and GLB inventory | [Asset manifest](CHARACTER_ASSET_MANIFEST.md) |
| Franchise and player mapping | [Appearance mapping](PLAYER_APPEARANCE_MAPPING.md) |
| Rest proportions, skinning and expressions | [Shared rig compatibility](SHARED_RIG_COMPATIBILITY.md) |
| Equipment and contacts | [Equipment compatibility](EQUIPMENT_COMPATIBILITY.md) |
| Motion studies and foot planting | [Animation retargeting](ANIMATION_RETARGETING_REPORT.md) |
| Formation workloads, draw calls and lifecycle | [Performance report](ROSTER_PERFORMANCE_REPORT.md) |
| Regression checks and gates | [Validation](ROSTER_VALIDATION_REPORT.md) |
| Captures and videos | [Rendered evidence](STAGE_2_EVIDENCE.md) |

Production client, server, match data, deterministic simulation, earlier prototypes and pilot binaries are preserved. The proposed franchise traits exist only as gallery copy. A3–A7 remain open.

## Review locally on Windows

Use Git, Node.js 24.x and PowerShell. The showcase has its own lockfile and runs without a game server or environment variables.

```powershell
git clone --branch phase-15-3b-stage-2-complete-character-roster https://github.com/premsaisurisetty-a11y/feather-cricket.git
Set-Location feather-cricket/experiments/production-character-showcase
node --version
npm ci
npm run dev -- --host 127.0.0.1 --port 4193 --strictPort
```

Open [http://127.0.0.1:4193/](http://127.0.0.1:4193/). For an existing checkout, run `git fetch origin` and `git switch phase-15-3b-stage-2-complete-character-roster` before changing into the showcase directory. Preserve any local edits when switching.

Select a franchise, then a player, kit and LOD. Inspect joints and equipment before running the pitch study. The formation selector loads multiple actors when requested. The browser offers keyboard-accessible selectors and touch-accessible orbit, zoom and transport controls.

## Readiness

Review the roster against S2 and S10 before requesting the next stage. Resolve the measured between-key grip outliers, peacock geometry and crest clearance, avatar leg and glove deformation review, and representative physical-device testing before production acceptance. Phase 15.3C remains unstarted.
