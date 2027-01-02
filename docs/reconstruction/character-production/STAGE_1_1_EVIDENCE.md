# Matched Stage 1 and Stage 1.1 evidence

The left image is the actual Stage 1 GLB. The right is the corrected exported GLB. Both use the same showcase camera presets, light, source viewport and normalized clip positions. The stage uses flat review lighting to keep posture and gear contours visible. The panels are not concept artwork.

| Review | Matched browser captures |
| --- | --- |
| Pigeon identity | [Front](recovery-evidence/compare-pigeon-front.png) · [Side](recovery-evidence/compare-pigeon-side.png) |
| Pigeon batting | [Grip](recovery-evidence/compare-batting-grip.png) · [Contact](recovery-evidence/compare-batting-contact.png) · [Follow-through](recovery-evidence/compare-follow-through.png) |
| Rooster identity | [Front](recovery-evidence/compare-rooster-front.png) · [Side](recovery-evidence/compare-rooster-side.png) |
| Rooster motion | [Run-up](recovery-evidence/compare-run-up.png) · [Delivery stride](recovery-evidence/compare-delivery-stride.png) · [Release](recovery-evidence/compare-release.png) |
| Equipment and deformation | [Helmet/grille](recovery-evidence/compare-helmet-grille.png) · [Glove fit](recovery-evidence/compare-keeper-gloves.png) · [Pads](recovery-evidence/compare-pad-fit.png) · [Defensive bend](recovery-evidence/compare-extreme-bend.png) · [Wireframe](recovery-evidence/compare-pigeon-wireframe.png) |
| Pigeon LODs | [Close](recovery-evidence/compare-pigeon-lod0.png) · [Field](recovery-evidence/compare-pigeon-lod1.png) · [Wide](recovery-evidence/compare-pigeon-lod2.png) |
| Rooster LODs | [Close](recovery-evidence/compare-rooster-lod0.png) · [Field](recovery-evidence/compare-rooster-lod1.png) · [Wide](recovery-evidence/compare-rooster-lod2.png) |
| Corrected showcase | [Matched desktop](recovery-evidence/compare-ui-desktop.png) · [Matched landscape touch](recovery-evidence/compare-ui-mobile.png) · [Current desktop](recovery-evidence/desktop.png) · [Current touch](recovery-evidence/mobile.png) · [Pitch release](recovery-evidence/bowling-release.png) · [Pitch contact](recovery-evidence/batting-contact.png) |
| Blender offline passes | [Corrected Pigeon](recovery-evidence/pigeon-blender.png) · [Corrected Rooster](recovery-evidence/rooster-blender.png). [Stage 1 offline renders](PILOT_SPECIFICATIONS.md) remain archived. |
| Video | [Silent corrected pitch study](recovery-evidence/pitch-study-recovery.mp4), recorded from the corrected browser assets with slow inspection at key poses |

Reproduce with `node experiments/production-character-showcase/capture-comparison.mjs http://127.0.0.1:4194/ PATH`. Serve an unmodified build from commit `fc68352` at `/baseline/` and the corrected build at `/recovery/` on that local server. Each can be built with `npm ci` and `npm run build` in the showcase directory. Browser recording requires the root Playwright installation with Chromium. The existing Stage 1 report and original asset evidence remain at their original paths. [Corrective report](STAGE_1_1_REPORT.md)
