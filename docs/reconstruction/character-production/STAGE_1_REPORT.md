# Phase 15.3B Stage 1 · Engineering handoff

## Executive summary

Stage 1 creates two original, editable Option A production-oriented pilots. Pigeon United is the batting pilot, and Chicken Challengers' Rooster is the pace-bowling pilot. Both use a common Blender rig and export to an independent Babylon.js showcase. The two bodies are continuous through torso, neck and head, with articulated skinned wings and legs, opaque kit and distinctive worn equipment. The characters are ready for owner review as pilots. Final art sign-off and further production work remain open.

The authorized source is `25ecd3fd3f466ea6e109b2d21e29127bf7d550c8` on `phase-15-3ar-realistic-cricket-design`. The target is `phase-15-3b-character-production`, created directly from that commit. Stage 1 does not add species, change the production game, alter the previous prototype or implement other reconstruction work.

| Topic | Deliverables |
| --- | --- |
| Pigeon and Rooster identities, relative scale and uniform | [Pilot specifications and rendered views](PILOT_SPECIFICATIONS.md) |
| Topology, hierarchy, skinning, face and gear | [Rig and equipment](RIG_AND_EQUIPMENT.md) · [Wireframe](assets/wireframe.png) · [Skeleton](assets/skeleton.png) |
| Clips, LOD, export and Windows commands | [Animation and export](ANIMATION_AND_EXPORT.md) |
| Geometry, draw calls, material, asset size and performance | [Performance measurements](PERFORMANCE_REPORT.md) · [Pigeon LOD0](assets/pigeon-lod0.png) / [LOD1](assets/pigeon-lod1.png) / [LOD2](assets/pigeon-lod2.png) · [Rooster LOD0](assets/rooster-lod0.png) / [LOD1](assets/rooster-lod1.png) / [LOD2](assets/rooster-lod2.png) |
| Asset and browser checks | [Validation](VALIDATION.md) |
| Controlled comparison | [Pigeon old/new](assets/pigeon-comparison.png) · [Rooster old/new](assets/rooster-comparison.png) |
| Browser view | [Desktop](assets/desktop.png) · [Landscape touch](assets/mobile.png) · [Showcase preview](https://f49510fc387081918b6b93318a4f9f1f--3000--preview.chatgpt.site/character-production/) |
| Pitch study | [Contact](assets/batting-contact.png) · [Release](assets/bowling-release.png) · [Actual silent playback recording](assets/pitch-study.mp4) |
| Art source | [Editable Pigeon Blender scene](../../../experiments/production-character-showcase/source/pigeon.blend) · [Editable Rooster Blender scene](../../../experiments/production-character-showcase/source/rooster.blend) |

## Acceptance status

| Gate | Status |
| --- | --- |
| B1 Visual quality | Pilots and review angles delivered. Manual sculpt, uniform, face and animation polish remain open. |
| B2 Geometry and rigging | Asset structure, skin weights and named clips validated. Extreme-joint corrective sculpt and full retarget approval remain pending. |
| B3 Equipment | Original held and worn gear is inspectable. Remaining glove fit, shell clearances and area-specific clipping need review. |
| B4 Animation feasibility | Representative clips, foot targets and deterministic visual release/contact test delivered. Production technique, grounded locomotion and transition polish remain open. |
| B5 Performance | Asset and software measurements documented with overages. Hardware targets remain open. |
| B6 Architecture preservation | Shipped gameplay and prior prototype source trees are equal to the verified source commit. |
| B7 Owner acceptance | Pending the owner's explicit visual approval of both pilots. |

## Manual correction pass

Sculpt more natural cheek and eyelid contours, unify the wing cuff and shoulder transition, tighten glove fit around the bat handle and refine thumb leverage in follow-through. Give the Rooster visible athletic onset and longer grounded stride with a coach-reviewed action. Polish pitch reaction and recovery. Final equipment should have crisper knee guard contours, a front grille checked against beak and head extremes, and genuine club crest alignment and number options. Improve hand or wing twisting under two-hand contact with continuous correction, clean foot plants between keys and create contact-space transition curves. Use shared profile reuse and reduced equipment mesh tiers to recover download and face-time budgets. Keep A3–A7 and production gate approvals open.
