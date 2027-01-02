# Character asset pipeline

1. Draw front, profile, rear and play-camera silhouettes against the shared cartoon body band, shoe sole and head scale. Check beak clearance under a helmet, finger grip, knee pads and neck mobility.
2. Sculpt one continuous rounded cartoon silhouette in a neutral A pose and retopologize shoulder, elbow, wrist, hip, knee and ankle loops. Separate equipment shells from skin. Author body, plumage and team palette masks as atlas regions.
3. Use one metre-scale humanoid deformation skeleton with named anchors and shared rest orientation. Bake facial flight, jaw and eyelid controls only as supported tracks. Keep optional feather and face detail separate from play-critical bones.
4. Weight paint and review both tall and short species at full stride, low sweep, keeper squat, arm overhead and bat contact. Use corrective joints only after testing topology and weights.
5. IK places feet and both hands. The leading hand owns the bat and the trailing hand targets the handle socket. Bake controls into deformation tracks and named markers. Retarget with leg-length correction and verify left-handed poses and socket orientation.
6. Export glTF 2.0 binary with clips, inverse bind matrices, normalized weights, play-camera markers and unit scale. Import via Babylon loader with an asset manifest and assert sockets, vertex groups, animation ranges and material draws.
7. Weight LOD skins from the same skeleton. Thin-instance identical rigid scenery and background crowd. Independent player poses need individual skin state or a benchmarked baked-animation stream.
8. Version the source Blender scenes, scripts and textures with an export manifest. Profile GPU formats, KTX2 fallback and meshopt/Draco decode independently before choosing compression.

| Proposed budget per visible player | LOD0 hero | LOD1 nearby | LOD2 distant |
| --- | ---: | ---: | ---: |
| Triangles | 10–14k | 5–7k | 2–3k |
| Visible material draws | ≤4 | ≤3 | ≤2 |
| Influences per vertex | ≤4 | ≤4 | 2–4 |
| Pose evaluation | Every presented frame | ≥30 Hz near play | 12–20 Hz, away from timing-critical actors |

Start with one shared 1024² body atlas and one shared 1024² kit/equipment family. Split per-team masks from species feather masks. Track download bytes and resident GPU texture bytes separately. See [Performance budget](PERFORMANCE_BUDGET.md).

## Feasibility and manual work

Blender 4.3.2 exported two separate blockouts with one common 15-bone topology, skin data, hand and blade landmarks and baked actions. Its loader lives in an isolated experiment. The new prototype uses continuous wing and leg sleeves with blended elbow and knee weights. Sparse joints, rigid facial and equipment parts, visible seams and extra material groups are feasibility trade-offs. Production needs an artist for sculpt, deform topology, skin blending, fabric, eyelids, fingers and gear fit. It also needs an animator for foot plants, believable grips, spin mechanics, locomotion and species corrective tracks. Keep original source files and verify the exported result on Babylon and physical devices.

## Shared cartoon rig assessment

A core root, hips, chest, head, arm, forearm, grip, upper leg, shin and foot rig can drive the roster. Production needs shared two-hand and ground IK with socket offsets, plus optional neck chains for Flamingo and Ostrich, flexible combs and tails, and mask/blink curves. A folded Peacock fan stays outside collision and unfolds only after the delivery. Keep the short-limb lunge and pads visible in Duck, Penguin and Owl. Fixture the tallest, shortest and widest before freezing the common rig. Use sparse animation tracks, key cleanup and rotation quantization only after measuring marker error and load time. Measure atlas residency, transfer and compile costs separately. Pair lazy GLB load with bounded cache, release scene owners on exit, and test repeated disposal. Keep the original Python generators, source rigs and original material art.

## Professional venue and equipment authoring

The Option A rig and original drawing requirements remain. Production artists need team kit tailoring, manual gloves and equipment sockets, facial shape keys and recorded cricket-reference pose reviews. Model Feather Arena from a cricket-scale block plan, with realistic materials, structural roof and bowl references, texture-atlas and KTX2 evaluation, natural turf/crease detailing and an original calibrated ball, bat and wicket kit. Build two coin face textures and a shallow bevel, then hand-author contact and deterministic settle poses. Bake far stadium detail and use reusable draw groups. Keep playable asset ownership and per-venue budgets independent of the rig study.
