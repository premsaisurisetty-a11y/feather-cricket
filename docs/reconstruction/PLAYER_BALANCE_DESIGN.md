# Player ratings and balance

Current ratings are integers 1–100. The catalog maps fifteen ratings into bounded effects. Batting consumes power, timing, control and defence. Bowling uses pace, accuracy, swing, spin, stamina and composure. Fielding consumes agility, reaction, catching and throwing. Running is a catalog stat. Verify its runner mapping independently of fielding movement before adding an acceleration effect. Career creation starts from a capped role profile derived from a replaced player. Progression caps ratings at 100 and save validation rejects zero. Keep 1–100 as the default. Accepting a true zero on a 0–100 scale would require schema validation, behavior at the floor and versioned migration. A UI scale can start visually at zero and retain 1–100 data.

| Requested axis | Input | Proposed simulation mapping |
| --- | --- | --- |
| Batting power and shot timing | Power and timing | Valid contact speed and bounded window |
| Placement and defensive technique | Control and defence | Angular dispersion and block absorption |
| Spin reading | Proposed trait or derivation | Readable cue first, with any solver effect separately approved |
| Bowling pace and accuracy | Pace and accuracy | Speed and targeting variance |
| Swing and spin | Swing and spin | Existing movement inputs |
| Bowling variation | Proposed consistency by delivery family | Bound execution spread independently of aim variance |
| Sprint speed and acceleration | Running plus proposed acceleration | Top speed and time to reach it |
| Agility | Agility | Change-of-direction cost with a separate movement audit |
| Catching and throwing accuracy | Catching and throwing | Eligible catch resolve and throw error |
| Wicketkeeping | Keeper role with derived competence initially | Gather/release capability while applying catching once |
| Stamina and composure | Stamina and composure | Recovery and pressure error |
| Reaction | Existing retained rating | Decision delay without overlapping spin-reading effects |

Compose role baseline, one bounded species adjustment, individual specialization and eligible career training, followed by one clamp and a versioned conversion to match effectiveness. Pitch and weather act through the existing environment inputs once. Test same-species players of different roles and compare matched roles across species. Online competitive lineups use a frozen catalog independent of guest careers. Avoid spending per-tick computation on inactive players.

Run paired seeds and swapped seats, venues, formats, modes, innings order and all six AI difficulties. Stratify contact outcomes, score/wicket margins, run completion, illegal deliveries and fielding outcomes. For a ranked allocation study, propose at least 200 paired seeds per ordered matchup and approved format, then increase samples near a decision boundary and validate using held-out seeds and human input. A proposed 45–55% neutral win-rate band needs owner review, with uncertainty reported. AI should account for effective actions with existing difficulty controls. It must not adjust difficulty to compensate for the opponent's species.

Save and replay compatibility requires stable IDs, explicit manifest versions and old-profile defaults. Online needs an authoritative lineup and negotiated rating-policy version, with no client-authored ratings. Version packed changes only if the measured data cannot come from the catalog. Keep seeded fixtures repeatable and compare event traces. Changes to balance, rules, persistent progression or competitive policy are gated under A3, A5 and A6.
