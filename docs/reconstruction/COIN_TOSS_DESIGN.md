# Professional 3D coin toss

The sequence is a stadium master, both captains walking to the pitch, a neutral official joining, a Heads/Tails call, flip, fall and bounce, settle, result, winning captain's Bat/Bowl decision and innings entrance. Use original cartoon bird captains in match kit and a neutral official in original uniform. The official is a presentation role independent of gameplay ratings.

| Beat | Animation and camera |
| --- | --- |
| Arrival | 49° venue master for 0.8 s, then 42° standing three-shot with steady feet, referee and both captains readable. |
| Call | Hold framing, identify the caller and expose Heads/Tails. Official stabilizes hand and raises coin. |
| Flip | Release at a thumb socket. A damped 36° track about 2.5 m from the crease follows the apex and descent. Use a believable fall, up to two small contacts and a settling ease. |
| Reveal | 40° stable insert shows the selected face after settling, plus text, original commentary and restrained captain reaction. |
| Decision | Return to the three-shot and show Bat/Bowl controls to the winner. Show the decision before settling into the match camera. |

Use a thin beveled original coin with two atlas faces. Heads has a neutral studio plume relief with a circular score-ring. Tails has three wickets and a stitched arc. Use distinct silhouettes, text announcements and optional static still cards. Mobile Low can use a rendered coin with static camera and simple shadow. Clip rotation ends at the authoritative face via a whole-number rotation count and selected final angle. Visual animation never determines the winner. [Original face concepts](assets/toss-coin.svg)

## Integrity and timeout design

Today the seeded Quick Match constructor preselects a winner. The current online toss command is a Bat/Bowl decision. Propose awaiting call, locked result, awaiting decision and complete states, keyed by match ID, toss ID and revision. Use a fair authoritative 50/50 draw independent of caller, timings, device, species, ratings and simulation PRNG consumption.

| Event | Authority / validation |
| --- | --- |
| Caller | Server assigns one seat by a separate unbiased draw or a published alternating caller rule. |
| Call | Only that seat can submit Heads/Tails in the call phase. Validate phase, seat, match ID, toss ID and revision; atomically lock call, face and winner. Duplicate or stale commands resolve to stored state. |
| Reveal | Server publishes the same immutable face and winner with the reveal anchor to both seats. The shared result drives motion, static cards, commentary and replay. Client animation receipts carry no authority. |
| Decision | Only winner can commit Bat/Bowl. Apply setup once and publish the opening batting and bowling teams. |
| Resync | Persist and return current caller, call, result, winner, decision and authoritative deadline. Resuming can display the settled face immediately. Refresh or duplicate commands cannot draw again. |

A 15-second timer is a proposal for each decision, starting when that phase opens. Review a logged fair automatic call and published default decision versus the existing competitive disconnect/forfeit policy. Reconnect restores the same deadline and result. Local mode hands control to the designated seat on the shared device, with one stored result and local pause. Single-player uses offline authority and existing AI opponent choice when eligible. Explicit scripted tutorial drills can retain preset sides outside the toss. Test statistical fairness, phase validation, idempotency, latency, refresh, reconnect, timeout, server loss and motion skip. [Allocation protocol](MULTIPLAYER_TEAM_ALLOCATION.md)
