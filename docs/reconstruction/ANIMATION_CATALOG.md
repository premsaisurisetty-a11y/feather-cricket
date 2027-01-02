# Animation catalog

Align clip landmarks to actual 120 Hz events: release, contact, secure catch, pickup, throw, crease arrival and wicket break. Clips are presentation consumers. Before a marker, adapt anticipation over a bounded interval. After it, recover without moving the ball. Preserve replay action IDs and the existing 53 supported states.

## Batting

| Authoritative stroke | Authored motion |
| --- | --- |
| Straight drive | Press forward, vertical bat, finish down ground |
| Cover drive | Front foot outside line, hips open, high leading elbow |
| On drive | Closed shoulders and bat across front pad toward mid-on |
| Off drive | Narrower than cover, lead shoulder stays on ball |
| Pull shot | Backfoot pivot and waist-high horizontal arc |
| Hook shot | Back foot drops, higher plane and raised gaze |
| Cut shot | Rear loading, square off-side punch |
| Sweep shot | Front knee folds, low arc toward leg |
| Reverse sweep | Hands rotate after setup, low opposite arc |
| Lofted drive | Higher face angle and overhead follow-through |
| Defensive block | Forward and backfoot defense variants of the same stroke |
| Late cut | Wait beside torso, then open blade and short finish |
| Flick shot | Shift over front hip, use wrist-led leg-side face |
| Scoop shot | Lower stance, late upward ramp and compact finish |

Shared clips cover idle, bat tap, backlift, miss, edge, foot recovery, run, turn, crease slide and celebration. Edges and misses select from observed outcome. Handedness and line/length select variants within the same stroke entry.

## Bowling

| Existing delivery | Animation family and adjustment |
| --- | --- |
| Fast bowling | Full jog-to-run acceleration, strong gather, long plant, high arm and full recovery |
| Medium pace | Shorter stride and cadence, shorter finish |
| In-swing | Pace with distinct apparent wrist presentation at release |
| Out-swing | Pace with opposite wrist setup |
| Off-spin | Short approach, planted pivot, finger-led motion |
| Leg-spin | Short approach, open shoulder, wrist-led motion |
| Yorker | Pace stride, downward gaze and grounded landing |
| Bouncer | Pace stride, upright arm and higher line intent |
| Slower ball | Same approach silhouette until gather, later wrist deceleration |
| Full-length delivery | Medium/pace family, committed front foot |
| Good-length delivery | Neutral medium/pace baseline |
| Short-length delivery | Medium/pace family, upright recovery |

Author prep, run-up, gather, front-foot plant, arm arc, hand-open release, follow-through and field-ready recovery for each family. Seam, spin, speed, legality and landing still come from the engine.

## Fielding and ceremony

| Motion family | States and landmarks |
| --- | --- |
| Locomotion | Idle ready, walking, sprinting, braking, short-path turning. Render foot contacts within tolerances |
| Pickups and catches | Low pickup, low catch, overhead catch, dive and boundary save. Align the hand to the authoritative pickup or catch point |
| Returns | Set throw, running throw, relay gather and release. Transfer displayed possession only on the recorded release |
| Keeper | Settle, shuffle, low take, high take, stumping and recovery. Stumping waits for keeper-break evidence |
| Running | Launch, jog, sprint, pivot, arrive and crease dive. Use the simulated player roots |
| Reactions | Appeals, drops, boundary acknowledgment, wicket and victory celebrations and trophy |

Use safe fallback poses for missing optional takes. Review 30/60/144 Hz capture under contact, handedness, unusual proportions and kit changes. Replays use stored evidence rather than the live rig state.

## Cartoon animation layer

Add a head blink or tuft sway at idle and use the whole torso for backlift and footwork. Both defensive positions use a short downward offset and a planted base. Exaggerate elbow arcs or wing spread before contact and after release, while keeping feet, equipment and confirmed positions fixed during critical events. Read disappointment after dismissal in a downturned beak and shoulders after the confirmed result. A tight, natural celebration returns to idle so the next delivery can start with controls available. An exact bat-face or release socket is the final animation alignment check. The simulation resolves the miss and edge before the corresponding clip branch.

## Professional cricket technique pass

Require coach-reviewed original motion references for balanced stance, backlift groove, front-foot plant, back-foot pivot, real weight transfer, grip alignment and finish. Bowlers need distinct pace and spin gather/stride, stable head, arm arc and release through follow-through. Keep running crease grounding, correct throwing weight transfer, keeping with gloves open, realistic catch recovery, appeal, dismissal walk-off and timestamped reactions. Author captains walking to the crease, official holding/flipping the coin, eye lines at reveal, nod and winner decision. Map locks to release, impact, crease crossing, catch, wicket break and coin result. Keep expression and feather motion separate from observed cricket events. [Toss markers](COIN_TOSS_DESIGN.md)
