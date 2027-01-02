# Species attributes

These are fictional balance proposals. Preserve twelve established species and clubs and all 180 player identities. The roster in [clubs.ts](../../src/core/teams/clubs.ts) creates 15 profiles per franchise from role templates, stable IDs and deterministic variation. The species union comes from the twelve entries in [rig.ts](../../src/characters/rig.ts). [The rating generator](../../src/core/teams/players.ts) bakes in a club boost of +8, a penalty of −7 and an additional +5 Ostrich running adjustment. A future reviewed catalog would replace those adjustments once, with roles, handedness, eligibility and IDs preserved.

| Species / franchise | Current boosts / penalty | Proposed natural strengths | Proposed natural trade-off |
| --- | --- | --- | --- |
| Pigeon / Pigeon United | Running / pace | Catching and reaction | Batting power |
| Rooster / Chicken Challengers | Power / running | Fast-bowling pace | Bowling accuracy |
| Eagle / Eagle Titans | Catching / agility | Batting power and aerial catching | Sprint speed and stamina |
| Crow / Crow Strikers | Spin / power | Spin and delivery variation | Bowling pace |
| Duck / Duck Dynamos | Control / agility | Defensive technique and composure | Batting power |
| Parrot / Parrot Rangers | Running / power | Swing and bowling accuracy | Bowling pace |
| Owl / Owl Guardians | Timing / running | Timing and technical spin reading | Sprint speed |
| Peacock / Peacock Emperors | Control / stamina | Placement and drives | Batting power |
| Penguin / Penguin Warriors | Agility / catching | Wicketkeeping and low dives | Sprint speed |
| Flamingo / Flamingo Royals | Accuracy / power | Bowling placement and fielding balance | Acceleration |
| Sparrow / Sparrow Superstars | Agility / throwing | Agility and running speed | Batting power |
| Ostrich / Ostrich Giants | Pace and extra running / agility | Sprint speed and bowling stride | Turning agility and close catching |

Apply contextual labels such as aerial, dives and drives through one existing or reviewed rating mapping. Preserve collision geometry and treat stride and reach as presentation until approved. Every specialty needs a reciprocal gameplay scenario, with alignment to a useful team role and a measurable downside. Natural attributes contribute to Classic and Feather Power. Activated powers retain their own charge, eligibility, effect and cooldown. [Player balance](PLAYER_BALANCE_DESIGN.md)
