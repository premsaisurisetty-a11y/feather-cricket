# Realistic venue lighting and sports readability

Light the realistic ground with a broad natural key, consistent sky fill, on-field contact shadows and plausible pavilion occlusion. Use an authored night floodlight layout with controlled falloff and a balance between crowd darkness and ball visibility. Professional equipment receives restrained material cues, especially lacquer, seam, bat grain and pad straps. Cartoon birds keep soft matte feather shapes, expressive faces and readable cloth. Use a shared exposure and palette transition across actors and ground.

| Tier | Environment | Shadow, lighting and effects |
| --- | --- | --- |
| Mobile Low | Tiled turf color/normal atlas, vertex tint and mowing direction, baked tiers, low-distance cards and clustered crowds | Baked sky and dusk variants, active simple contact shadow, negligible transparent overdraw |
| Standard | Near pitch detail layer, static site geometry batched by sector, retained seating profiles and color/roughness at the wicket | One bounded near shadow pass, distant baked occlusion, no required deferred post stack |
| Desktop High | Enhanced chipped pitch patches, roof shading and readable glossy seam | Optional extra cascade or ambient occlusion only with measured GPU room; small optional bloom for night fixtures |

Keep crease and rope a visual match for authoritative geometry. Wet, dry and dusty appearance shows the selected conditions and does not introduce a second physics simulation. Test natural backgrounds, dark kits, ball flight and night sight screens on hardware before production acceptance. [Performance budgets](PERFORMANCE_BUDGET.md)
