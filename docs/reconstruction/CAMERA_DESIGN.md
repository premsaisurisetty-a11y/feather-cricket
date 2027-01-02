# Cinematic camera design

Initial metre-scale proposals use X across pitch, Y up, and Z along pitch. Near batting end is Z −10.05. Mirror X for handedness and Z for switched ends. FOV is vertical in degrees.

| State | Position → look target | FOV and timing | Required sight line |
| --- | --- | --- | --- |
| Establishing | (31,24,−35) → (0,1,−1) | 49°, 0.9 s | Pavilion, rope and wicket line |
| Toss | (3.8,2.7,−8) → (0,1.25,0) | 42°, 0.45 s | Both captains and toss choices |
| Batter | (3.4,2.65,−14.7) → (−.1,1,.7) | 46–52°, settled before release | Ball, batter and bounce. Keeper out of centre |
| Bowler run-up | (−4.5,3.2,17) → (0,1.1,4) | 50°, up to 0.25 s before meter | Bowler feet, arms and target line |
| Bowler preparation | (−3,2.4,15) → (0,1,8) | 46°, 0.35 s before run-up | Grip, feet and pitch targets |
| Release | Hold current gameplay view | Fixed through release | No timing-control or camera movement at commit |
| Contact | Hold batting view for 10–14 ticks after true contact | Fixed | Bat face and ball readable |
| Flight | 5 m side, 5–11 m high, 10–15 m behind ball → lead by 0–3 m | 48–61°, eased 0.4–0.6 s | Ball and next fielder |
| Ground fielding | Ball-relative (6,7,−12) → between ball and receiver | 53–62°, 0.35 s | Throw end and runners during controls |
| Boundary | 4–7 m inside rope, 4–9 m high → along ball path | 57°, 0.45 s | Ball and rope in same frame |
| Wicket | Two-thirds offset, 2.5–4 m high → break or possession | 43–52°, 0.5 s | Show recorded evidence |
| Celebration | Relative (4,2.5,−6) from awarded actor → torso | 43°, 0.55 s, skippable | Player and score feedback |
| Replay | Follow, reverse or wide from recorded samples | 45–60°, 0.3 s switches | Pause, slow and skip available |
| Result | 3–6 m off winning group or scoreboard → shoulder height | 46°, 0.7 s | Final figures and exit/next controls |

Priority is accessibility override, targeting projection, protected timing then optional broadcast moves. Damp camera transforms with clock-delta clamps, no shake by default. Reduced motion keeps fixed batting, bowler and fielding masters with no moving focus chase or flash. Always preserve manual static cameras. Check common aspect ratios, thumb reach and occlusion through both innings.


## Obstruction, motion and frame budget

| States | Collision and fallback | Reduced motion and cost |
| --- | --- | --- |
| Establishing, toss, preparation and result | Test static sight-line anchors against venue bounds. Fall back to the wide view if a pavilion or actor occludes the subject. | Static holds and fades, one scene view. |
| Batter, run-up, release and contact | Validate each final camera anchor against keeper, stump, helmet and ball path in preview. Keep a settled view through meter action and confirmed contact. | Use the current fixed perspective. Cache anchor checks until a ready or end change. |
| Flight, fielding and boundary | Use low-rate capped obstruction rays against geometry groups. Bias away from close players while retaining the ball and receiver or rope. Fall back to the field master if blocked. | Field master and event labels. Sample only active shot target and one fallback. |
| Wicket, celebration and replay | Use confirmed positions and authored cameras. Check rail, player and camera intersections before a dead-ball cut. | Hold or switch to static anchors and suppress whip pans. Replay keeps one active camera and independently caps particles. |

## Professional match review angles

Add a close run-out replay from near the plane of the threatened popping crease, about 2.5 m above grass with a 42° vertical FOV and 0.35 s dead-ball cut. Keep bail, hand/ball and crease line in one shot, with slow motion limited to recorded evidence. Add static crease review as a reduced-motion fallback. Stadium intro frames tiers, pavilion, rope and square. Toss has captain arrival, stable call and distinct coin track/settle rather than a live orbit. [Coin camera sequence](COIN_TOSS_DESIGN.md)
