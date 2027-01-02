# Asset and gameplay regression validation

| Check | Result |
| --- | --- |
| Repository origin and base | Verified 25ecd3f on the owner-approved blueprint branch before creating the Stage 1 branch. |
| Production source equality | Compare src, server, test files, root package/index/config and the entire Phase 15.3A prototype against the verified Git tree. The new experiment is separate. Only lint output exclusion changes outside the docs and new experiment. |
| Existing checks | Root lint, strict type checks and 269 headless tests passed. Standalone online suite 13/13. Client and server production outputs built in isolated directories. Thirty seeded gameplay parity fixtures match the unchanged target baseline hashes. |
| Stage 1 assets | Nine automated GLB/source checks passed, covering both blend masters, all six skin and animation exports plus hash-equivalent prototype models. |
| Stage 1 build | Strict experiment type check and production bundle passed. Vite reported the large renderer entry chunk. |
| Stage 1 browser verification | Headed Chromium desktop and landscape touch passed against the built /character-production/ route. The harness covered asset swaps, camera orbit, zoom, play/pause/restart, keeper equipment, old/new comparison, rig overlay, each LOD and graphics tier, release/contact and resource recovery. |
| Browser full game | The existing 96-case production Playwright suite was not rerun in this isolated stage. No production gameplay source is different. |
| Physics and authority | Scripted contact and release verification is a render-marker check. It does not change or re-verify the ball solver or competition rules. Hardware certification was not run. |

The GLB validation checks index blocks, mesh bounds, UVs and normals presence, exact skeleton sizes, normalized skinning, increasingly smaller LOD geometry and required sockets. Equipment and pose checks are render-side studies with human-readable evidence. Inspect the wired joints, face and alternate gear separately. At the Pigeon cover-drive study key the secondary glove marker was 9.4 mm from the upper handle marker. At exact pitch-study release and contact slider anchors, the ball center matched the expected rendered marker (0 m residual). Artist inspection found equipment clearance in extreme expressions, glove closure, tight Rooster release framing and foot slide between a few keyed phases still require polish. The direct release and contact constraints are not evidence of physical batting or bowling outcomes.

Initial harness runs exposed a missing submesh list on the GLB transform-only root and a stale diagnostic read immediately after equipment switching. A defensive root check and an explicit wait for the target measurement fixed those cases. The final run passed. The Blender render host lacks OpenImageDenoise, so offline previews used CPU Cycles with 24 samples and denoising disabled.
