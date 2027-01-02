# Vertical-slice feasibility report

An isolated Babylon.js/WebGL study renders an athletic humanoid Pigeon batter and Rooster bowler on an original Feather Arena blockout. The proof covers a scripted run-up, release, bounce, timed drive and camera follow. The purpose is to verify handoff between animated markers, direction input and camera state.

| Model | Export | Deform joints | Triangles | Material groups |
| --- | ---: | ---: | ---: | ---: |
| Pigeon batter | 490,088 bytes | 15 | 11,460 | 11 |
| Rooster bowler | 401,756 bytes | 15 | 9,348 | 9 |

Blender 4.3.2 generated both original skinned meshes, clips and equipment. Both GLBs use ordinary uncompressed accessors. Draco support was unavailable in the installed Blender environment. The prototype build entry is 2,324.51 kB minified and 561.83 kB gzip, with additional lazy chunks and two 891,844-byte combined raw GLBs. Moving to a deliberately narrowed loader and asset-driven bundles is a production requirement to validate. The combined draw and GPU budgets remain unverified.

The local timeline is 120 Hz. Tick 102 uses the sampled hand at release. Tick 240 uses the bat-face marker if the window test succeeds. A separate input tick defines the timing grade. Camera tracking starts after a short hold. Static mode holds the original view even on confirmed contact. The markers are visual constraints, with the ball path scripted to demonstrate alignment. Live physics, a complete match and network behavior are outside this experiment.

| Rendered evidence | What to inspect |
| --- | --- |
| [Crease view](assets/crease.png) | Readable behind-batter sight line and both roles |
| [Release](assets/release.png) | Bowler’s extended delivery hand and release frame |
| [Contact](assets/contact.png) | Bat, ball and timing grade before the camera moves |
| [Follow](assets/follow.png) | Flight composition after the contact hold |
| [Mobile touch](assets/mobile.png) | Landscape control layout and static view after the swipe |

## Verification results

- The root lint, type checks, production client build and production server build passed. The headless suite passed 269/269 tests across 23 files. The standalone online integration rerun passed 13/13.
- The experiment build and its 3/3 focused tests passed. Vite warned about the size of both the existing graphics chunk and the experiment entry.
- Headed Chromium with software WebGL passed at 1280 × 720 and in landscape touch emulation at 844 × 390. A clock-controlled desktop delivery measured 0 m marker separation at release and contact, confirmed Perfect feedback, held the crease camera through contact, then followed the ball. Restarting without input produced a miss, with the crease camera held. A real emulated touch swipe selected the leg-side shot and registered Perfect while static camera stayed enabled. The first release check found a 0.10 m vertical offset in the scripted arc, corrected before the passing run.
- The current work changes no production game or server sources. The broader production browser suite was outside this run. Software-rendered evidence does not certify physical devices.

## Reproduction

From the repository, run `cd experiments/reconstruction-slice`, `npm ci`, `npm test`, `npm run build` and `npm run dev`. Start the delivery, choose a shot and commit at the green portion of the meter. Swipe directly on the field with touch or pointer, or use the Swing alternative. Select Static camera to keep a fixed frame. Regenerate the editable source assets with `blender -b --python author_models.py`.

Run the headed verification from the repository root after starting the study on port 4191. The root dependencies supply Playwright.

```sh
node experiments/reconstruction-slice/verify-browser.mjs http://127.0.0.1:4191/
```

The blockout uses rough sectional skinning, a restrained original kit and one animation per role. Final topology, UVs, sleeves and pads, facial controls, contact shadows, finger grips and species variations require manual authoring and review. The visual time profile and camera should be reviewed at normal playback speed. Performance certification requires separately agreed hardware. [Pipeline](ASSET_PIPELINE.md) · [Performance proposals](PERFORMANCE_BUDGET.md)
