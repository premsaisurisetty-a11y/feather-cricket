# Animation studies, LOD and export

The Pigeon owns 18 clips and the Rooster 17. The shared studies cover idle, walk, run, turn, catch, captain stance, Heads/Tails call, watch coin, and winning/losing reactions. Pigeon adds stance, backlift, planted front foot, cover drive, defence, loft, follow-through and celebration. Rooster adds preparation, run-up, gather, delivery stride, fast delivery, follow-through and appeal. Primary pose keyframes define foot plants, pelvis compression, weight transfer and grip. Each clip is baked into its own glTF animation by Blender's NLA track export.

The cinematic study is scripted. At 36% of its playback the ball moves from the Rooster release socket. At 58% it passes through the blade marker in the Pigeon cover drive. Behind-batter and side-on bowling cameras frame those poses without moving authoritative positions. A short dead-ball Pigeon reaction follows. The ready, release and catch studies can be paused or scrubbed. The captain clips are gesture compatibility demonstrations. The future neutral official needs an approved original shirt, thumb/coin attachment markers, ground-walk poses, consistent eyelines and a stable call stance. No toss authority is implemented.

| LOD | Intended scene | Strategy |
| --- | --- | --- |
| 0 Close | Active batter/bowler, feature review and replay | Highest authored ring detail, 27-joint rig, facial controls and close cricket gear |
| 1 Field | Nearby fielder or keeper | Lower radial and face detail, same 27-joint name set and markers |
| 2 Wide | Boundary and large group frames | Reduced visible loops and 19 joints, with retained grips and release/contact sockets |

The explicit selector isolates transitions for review. A future game integration should use hysteresis and choose LOD per actor, keeping critical sockets and the active actor's motion consistent. It does not use visual LOD for gameplay, and the showcase does not implement automatic streaming thresholds. [Metrics and limits](PERFORMANCE_REPORT.md)

## Reproducible source and preview

From the repository root with Blender 4.3.2 available:

```powershell
blender -b -t 4 --python experiments/production-character-showcase/source/build_pilots.py
```

The generator writes both compressed editable blend files and the six GLBs. The source scenes pack the original 1024×1024 palette texture, organized meshes, UV layers, pose data, animations, named attachments and shared skeleton. Exports use GLB, metric units, Y-up, normalized skin weights and one embedded PNG per asset. Keep low tiers in the same coordinate system. UVs map into padded swatch cells with original fabric, feather and wood grain. Alpha cutouts and transparent feather geometry are avoided. No external mesh or texture decoder is required. Installed Blender lacked Draco support. Compression via Draco, Meshopt or KTX2 future variants needs load and visual comparisons on target devices before shipping.

With Node.js **24.x** and PowerShell from a clean directory:

```powershell
git clone https://github.com/premsaisurisetty-a11y/feather-cricket.git
Set-Location feather-cricket
git switch phase-15-3b-character-production
npm ci --prefix experiments/production-character-showcase
npm --prefix experiments/production-character-showcase run dev -- --host 127.0.0.1 --port 4193
```

Open **http://127.0.0.1:4193/**. No environment variables are required. The Stage 1 tests run with `npm --prefix experiments/production-character-showcase test`. The root browser harness requires the repository's Playwright dependencies and a Chromium install.
