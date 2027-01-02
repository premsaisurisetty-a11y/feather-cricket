# Reference analysis and evidence register

The owner identified **MSD: World Cricket Bash** as the primary experience reference. Searches across public store catalogs, video indexes and web results did not yield footage or a listing that could be confidently attributed to that exact title. A repeat public search using the expanded Dhoni title returned other cricket apps in Play, no matches in the India App Store API and no matches in the Internet Archive title query. Some video routes returned access errors. The original game was never played in this phase. An exact official listing or public gameplay link would allow the register to be completed. Until then, the primary observations and timestamps are unverified in every row below.

| ID | Source and access | Verified evidence |
| --- | --- | --- |
| R1 | Exact-title public catalog and media searches | No attributable source from the searches performed. Results for adjacent cricket titles were excluded as primary evidence. [Play catalog query](https://play.google.com/store/search?q=MSD%3A%20World%20Cricket%20Bash&c=apps) |
| R2 | Official publisher listing for the separate title World Cricket Championship 3 | Promotional screenshots show a player-centered auction interface and stadium views in contrasting day and night lighting. Screenshots provide still compositions only. [Nextwave store listing](https://play.google.com/store/apps/details?id=com.nextwave.wcc3) |
| R3 | Feather Cricket Phase 15.2 release capture, owner workspace | At 00:12.5, a fixed behind-batter view looks down the wicket corridor with the ball toward the bowler’s end and timing controls at the bottom. Production control and event capabilities were also confirmed in the source. [Phase 15.2 development record](../PROGRESS.md) |
| R4 | MCC pitch law | The nominal cricket pitch is 22 yd long and 10 ft wide. Original environmental geometry can use these dimensions as a scale reference. [Law 6](https://www.lords.org/mcc/the-laws-of-cricket/the-pitch) |

| Requested subject | Observed secondary evidence or gap | Original proposal | Feasibility and runtime cost |
| --- | --- | --- | --- |
| Main menu and navigation | Unverified for MSD | Foreground Play, with practice, multiplayer and career paths retained | Shell reuse. Low, lazy-load mode assets. |
| Match setup | Unverified for MSD | One progressive setup with teams, kits, venue, format and confirmation | Existing setup state. Low. |
| Batting camera | R3 at 00:12.5 | An offset over-crease camera with unobstructed wicket and trajectory | Existing anchors. Low. |
| Character proportions | R2 auction still shows humans | Rounded original cartoon silhouettes with a shared rig and species adapters | Cartoon rig plus adapters. Medium, skin and meshes. |
| Batting gestures | Unverified for MSD | Commit direction and swing with one deliberate swipe | Pointer adapter. Low. |
| Shot selection | Unverified for MSD | Choose from existing delivery-compatible strokes using explicit selector fallback | Existing event or input surface. Low. |
| Timing mechanics | R3 at 00:12.5 shows lower timing UI | Narrow feedback strip and existing authoritative grades | Existing event or input surface. Low. |
| Bowling controls | Unverified for MSD | Pick family and target before run-up, then commit release | Existing event or input surface. Low. |
| Bowling run-up | Unverified for MSD | Foot plants, controlled gather and formation-friendly camera | Shared clips. Medium, pose processing. |
| Delivery animations | Unverified for MSD | Shared sequence with pace, swing and spin clip families | Existing event or input surface. Low. |
| Ball release | Unverified for MSD | Spawn and relinquish the visual ball at the authoritative release marker | Existing event or input surface. Low. |
| Bat-ball contact | Unverified for MSD | Sample bat face, ball and pose on the confirmed contact tick | Existing event or input surface. Low. |
| Ball tracking | Unverified for MSD | Hold through confirmed contact, then pan on a damped anchor | One sampled target. Low. |
| Fielding behavior | Unverified for MSD | Use present assignments, catches and pickups to drive presentation | Existing intercept with visual adaptation. Medium. |
| Running between wickets | Unverified for MSD | Keep both crease targets legible with independent Run and Cancel | Existing event or input surface. Low. |
| Stadium scale | R2 stadium stills show oval seating and floodlight features | Original venue silhouettes, scaled against pitch and players | LOD, atlases and batching. High if unchecked. |
| Pitch appearance | R3 at 00:12.5 shows a sharply contrasting strip | Layer footmarks and grass wear over stable crease geometry | Existing event or input surface. Low. |
| Lighting and shadows | R2 shows day and lit night stadium views | Clear ball contrast and graded contact shadows | Shared lights and bounded shadow pass. Medium. |
| Broadcast overlays | R3 at 00:12.5 shows a control/timing deck | Original compact scorebar and contextual messages | Existing event or input surface. Low. |
| Celebrations | Unverified for MSD | Short team-aware beats gated on confirmed outcomes | Optional dead-ball clips. Medium. |
| Replay presentation | Unverified for MSD | Continue supporting saved highlights and alternate camera views | Reuse recorded samples. Medium. |
| Audio feedback | Unverified for MSD | Commission original event sounds and consent-based voice work under A4 | Bounded event voices and lazy decode. Low to medium. |
| Overall gameplay pacing | R3 confirms a readable fixed camera during an active delivery | Prioritize readable releases and contact, and defer cutaways to dead ball | Existing event or input surface. Low. |
| Team selection | R2 shows an auction roster with character portraits. Team selection is unverified for MSD. | Present both teams, crests and contrasting kits. | Existing team IDs and lazy previews. Low to medium. |
| Ball physics presentation | R3 at 00:12.5 shows the ball in the pitch corridor. Bounce response unverified for MSD. | Render authoritative trajectory and a small contact shadow. | Reuse samples, no duplicate solver. Low. |
| Wicketkeeping | Unverified for MSD | Keep gloves behind the wicket and follow the ball until secure possession. | Reuse keeper assignments and a short clip set. Medium. |
| Boundary and wicket celebrations | Unverified for MSD | Award-specific reaction cues on confirmation and dead-ball camera holds. | Short shared motion clips, cap particles. Medium. |
| Match transitions | Unverified for MSD | Cut from setup to toss to protected live view, then scorecard. | Existing state boundaries. Low. |
| Overall player experience | Exact title and platform behavior unverified | Mobile-first stroke cue, readable ball and responsive camera with static alternative. | Validate separate input path and target hardware. |

The reference comparisons describe experience goals. Implementation should use the studio’s own source, models, rigs, interfaces, animation and audio. No third-party store images are included in the deliverables.
