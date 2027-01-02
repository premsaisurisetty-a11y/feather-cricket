# Stage 1 asset and measurement report

These are software-rendered showcase results and exported-asset measurements. Keep the existing 60 FPS capable-desktop and stable 30 FPS supported-mobile targets. Neither is hardware-certified by this phase. Phase 15.1/15.2 and A7 remain open. [Reconstruction budgets](../PERFORMANCE_BUDGET.md)

| GLB | File bytes | GLB vertices | Total triangles | Role-visible triangles | Joints | Clips |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Pigeon LOD 0 | 1,534,872 | 10,601 | 15,082 | 13,978 (batting) | 27 | 18 |
| Pigeon LOD 1 | 1,386,452 | 8,213 | 11,234 | 10,482 (batting) | 27 | 18 |
| Pigeon LOD 2 | 1,091,192 | 5,157 | 6,618 | 6,186 (batting) | 19 | 18 |
| Rooster LOD 0 | 1,561,284 | 11,397 | 16,270 | 12,138 (bowling uniform) | 27 | 17 |
| Rooster LOD 1 | 1,397,472 | 8,757 | 12,010 | 9,238 (bowling uniform) | 27 | 17 |
| Rooster LOD 2 | 1,089,820 | 5,405 | 6,942 | 4,938 (bowling uniform) | 19 | 17 |

Both hero assets use two opaque materials and one embedded 1024² PNG of 346,792 bytes. The studio atlas evaluation groups jersey color masks, feather tone, shaft/grain, padding and metal swatches. An RGBA8 atlas with full mips has a nominal GPU texture footprint of 5.33 MiB per instance. The renderer may share image uploads within one asset or duplicate the texture across separately loaded hero containers. This is a format estimate, not measured texture residency. [Actual exported palette atlas](assets/palette-atlas.png)

Main role triangle counts fit the mobile foreground budget of 14,000 and both fit desktop 24,000. The optional Rooster batting kit combination is 15,166 visible triangles, above the mobile target. Nearby and distant meshes also exceed the earlier 5–7k and 2–3k LOD guidance. Preserve the old targets and manually retopologize gear and silhouette-bearing vertex loops. The two hero GLBs total 3,096,156 raw bytes before renderer scripts or ground assets. The mobile active-match download budget therefore requires asset selection, measured compression and split ownership before integration. The showcase fetches the selected LOD on demand and disposes the replaced container.

The built showcase entry was 652.61 kB gzip before lazy chunks. It is a review tool with the general glTF loader and full diagnostics. Production needs narrower loader registration, partitioned animation banks and an explicit matched-venue download measurement before integration.

## Browser observations

Headed Chromium on Debian, WebGL2 via SwiftShader, desktop viewport 1320 × 830 and touch emulation 844 × 390, both at Standard unless stated. Counts come from Babylon's draw counter and active character submeshes, with one sample window of about 0.8 seconds per check. The scene uses a simple ground shadow mesh per character and no shadow-map pass. Those shadows and all visible field props are included in scene draws. Character submissions listed below refer to the corresponding opaque character submeshes in the single color pass. Production shadow techniques are unmeasured.

| Workload | Character submissions | Actual scene draws | CPU pose p95 | Observed software FPS |
| --- | ---: | ---: | ---: | ---: |
| Desktop Pigeon batting LOD0 | 4 | 6 | 0.3 ms | 7 |
| Desktop Rooster uniform LOD0 | 2 | 4 | 0.2 ms | 6 |
| Desktop two-pilot pitch study, frozen at contact | 6 | 37 | 0.3 ms | 7 |
| Touch landscape Pigeon LOD0, initial | 4 | 6 | 0.5 ms | 24 |
| Touch after rotation / zoom | 4 | 6 | 0.2 ms | 15 / 14 |

The CPU times measure the update block before scene render, including animation seeking, face and stage housekeeping. They do not include submit or GPU time. This is a small sample of software rendering and several test windows are on paused poses. Live character animation, long-duration texture residency, video memory, dynamic shadow cost and hardware frame pacing remain unverified. Scene counts returned from 45 meshes, 13 materials and 7 textures in the pitch study to 39, 11 and 4 after returning to a single character. [Raw browser samples](assets/browser-metrics.json)
