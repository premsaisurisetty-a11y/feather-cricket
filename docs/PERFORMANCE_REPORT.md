# Phase 1 · Engine observations

## Phase 2 production preview

Vite emitted index-nNoNzAhl.js at 1,037.63 kB minified and 253.74 kB gzip. The chunk warning remains. Practice adds a blade and ten ball/trail meshes sharing the stadium shader. Exit restores five inspection meshes. Software WebGL on a virtual display is functional test evidence only. Physical-device performance remains unmeasured.

**Build** · 0.1.0 · Windows, Node 24.14.1, Vite production preview on loopback. Headless WebGL2 with software rendering available. Playwright ran one browser worker at a time.

| View | Drawing buffer observed | Scene footprint at first inspection |
| --- | --- | --- |
| Chromium desktop | 1366 × 768 | 1 scene, 1 catalog entry, 5 meshes, 1 material, 0 textures |
| Chromium touch emulation | 844 × 390 | Same |
| Firefox | 1280 × 720 | Same |
| WebKit | 1280 × 720 | Same |

The desktop run repeated stadium disposal and loading 50 times. Each other project repeated five times. The scene, mesh, asset, material and texture counts matched baseline after reload. Stable counts cover the tracked resources. JS heap and GPU allocation peaks still require separate measurement.

The production entry chunk measures about 1,029 kB minified and 250 kB gzip. Vite reports the 500 kB chunk warning. Babylon.js is the sole production package. Measure core imports and startup on target devices before picking a splitting strategy. The render buffer caps at roughly 2.6 million pixels and device scale 1.75.

In the initial software-rendered Chromium run, the diagnostics sampled 5 FPS desktop and 18 FPS in touch emulation while continuously redrawing. The revised renderer redraws the static scene on demand. The final run recorded zero draws per second at rest while the clock continued. The tick rate is 120 Hz. Draws per second during idle time cannot establish moving-scene performance.

A7 remains open. Record physical desktop and handset models, browser, cold transfer, median and tail frame times during sustained camera movement, control latency, peak memory and thermal conditions. Review the 60 FPS desktop and 30 FPS mobile targets on confirmed hardware before accepting a device performance claim.
