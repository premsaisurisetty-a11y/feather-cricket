# Character asset manifest

All new GLBs and editable Blender assets are original project assets. They share two PBR materials and a single external 1024² texture per roster family. The two pilots still have their own approved atlas. The ten new masters each pack the same shared Stage 2 swatches. Browser caching can reuse the image URL. Per-container texture object counts differ from measured GPU memory residency.

| Species | Editable master | LOD0 triangles in batting kit | LOD1 | LOD2 | Three GLBs raw KiB | Three GLBs gzip KiB |
|---|---|---:|---:|---:|---:|---:|
| pigeon | [pigeon.blend](../../../experiments/production-character-showcase/source/pigeon.blend) | 12,762 | 6,394 | 2,858 | 2508 | 642 |
| rooster | [rooster.blend](../../../experiments/production-character-showcase/source/rooster.blend) | 13,950 | 6,858 | 3,026 | 2531 | 671 |
| eagle | [eagle.blend](../../../experiments/production-character-showcase/source/roster/eagle.blend) | 12,776 | 6,576 | 2,848 | 3503 | 992 |
| crow | [crow.blend](../../../experiments/production-character-showcase/source/roster/crow.blend) | 12,264 | 6,344 | 2,848 | 3370 | 937 |
| duck | [duck.blend](../../../experiments/production-character-showcase/source/roster/duck.blend) | 12,352 | 6,344 | 2,848 | 3501 | 987 |
| parrot | [parrot.blend](../../../experiments/production-character-showcase/source/roster/parrot.blend) | 12,352 | 6,344 | 2,848 | 3372 | 935 |
| owl | [owl.blend](../../../experiments/production-character-showcase/source/roster/owl.blend) | 12,920 | 6,576 | 2,960 | 3484 | 959 |
| peacock | [peacock.blend](../../../experiments/production-character-showcase/source/roster/peacock.blend) | 15,086 | 8,656 | 3,240 | 3678 | 1007 |
| penguin | [penguin.blend](../../../experiments/production-character-showcase/source/roster/penguin.blend) | 12,352 | 6,344 | 2,848 | 3427 | 973 |
| flamingo | [flamingo.blend](../../../experiments/production-character-showcase/source/roster/flamingo.blend) | 12,352 | 6,344 | 2,848 | 3373 | 958 |
| sparrow | [sparrow.blend](../../../experiments/production-character-showcase/source/roster/sparrow.blend) | 12,264 | 6,344 | 2,848 | 3370 | 933 |
| ostrich | [ostrich.blend](../../../experiments/production-character-showcase/source/roster/ostrich.blend) | 12,688 | 6,576 | 2,848 | 3521 | 1030 |

The [catalog](stage2-evidence/catalog.json) records paths, SHA-256, raw and gzip sizes, rig counts, materials, image dependencies, sockets, clips and sample statistics. The 36 GLBs total 38.7 MiB raw or 10.8 MiB gzip-sized, before PNGs and thumbnails. Only the inspected GLB is requested at first open. New hero GLBs are 379–414 KiB gzip-sized each. Gzip totals are compression estimates. HTTP behavior depends on the host.

Regenerate with Blender 4.3.2 from the repository root.

```sh
blender -b -t 3 --python-exit-code 1 --python experiments/production-character-showcase/source/build_roster.py -- eagle crow duck
blender -b -t 3 --python-exit-code 1 --python experiments/production-character-showcase/source/build_roster.py -- parrot owl peacock
blender -b -t 3 --python-exit-code 1 --python experiments/production-character-showcase/source/build_roster.py -- penguin flamingo
blender -b -t 3 --python-exit-code 1 --python experiments/production-character-showcase/source/build_roster.py -- sparrow ostrich
blender -b -t 2 --python-exit-code 1 --python experiments/production-character-showcase/source/audit_roster.py
node experiments/production-character-showcase/measure-roster.mjs
```

LOD collections are initially hidden except LOD0. Export the chosen collection with its rig. Blender binaries include runtime metadata and can change between exports. The catalog tracks the shipped digests. The exporter uses core glTF without a Draco dependency.
