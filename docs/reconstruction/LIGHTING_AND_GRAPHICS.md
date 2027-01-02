# Lighting and graphics

Use broad warm daylight from off-camera and a cool unobtrusive fill. Matte, opaque color zones define plumage, jersey cloth and pad materials. Start with one hero material family and original swatches; reserve sharper highlights for ball leather, helmet trim and bat lacquer. Low-profile contact shadows give feet and ball a depth cue. At night, softly light wicket and pitch and keep floodlights and seating behind the line of play.

| Setting | Lighting and geometry | Effects |
| --- | --- | --- |
| Low mobile | Baked or vertex-color stadium, baked crowd clusters or thin instances, soft opaque fill and simple contact blobs | Disable optional post, dynamic shadows and AO. Prefer small unlit cues. |
| Standard | Batched stands, consistent skylight and bounded near-contact shadows. One material bank per scene region. | Selective projected shadow for active actors if the budget supports it. |
| High desktop | Optional near shadow map, PBR accents and distant night treatment within frame-time budgets | Evaluate half-resolution AO and exposure control in A/B playtests. Keep them optional. |

Baked shading is the baseline for distant geometry. Reject shadow cascades that obscure the ball or noticeably cost frame pacing. Evaluate exposure by day/night ball contrast at the release, bounce and pickup markers. Color readability must hold through rain, night, Classic, Feather Power and reduced effects. Feather Power adds bounded particles and short accents only when the existing power activates. No particle emitter, shadow or post-process affects the fixed simulation.

Profile warmed and cold shader variants and log global scene draws, GPU timings where available, texture residency and mesh disposal. Compare post processing off and on before enabling any feature. [Performance budgets](PERFORMANCE_BUDGET.md)
