# Multiplayer franchise allocation

Apply automatic distinct teams in public, private and local multiplayer, in Classic and Feather Power. Preserve manual selection in single-player. The current server defaults to two clubs and accepts client team messages before readiness. Local setup takes chosen teams. Rematches currently retain those clubs and pass an opening preference. [Server hub](../../server/hub.ts) · [Local match](../../src/core/local/match.ts)

| Policy | Distribution | Trade-off |
| --- | --- | --- |
| Unrestricted | Uniform over 132 ordered distinct pairs of the twelve franchises. | Equal exposure and variety, with possible strength gaps. |
| Balanced | Draw an approved symmetric pair by mode and format, then assign the pair to seats uniformly. | Limits gaps but reduces variety. Uneven eligible-pair degrees can skew team exposure. |

Recommend unrestricted for local and private. For public competitive play, start from the published unrestricted policy and consider balanced only after calibrated evidence. Use symmetric approved pairs with incident weights summing equally at each team where feasible. Publish eligible coverage and use a declared unrestricted fallback if either neutrality or sufficient coverage cannot be met. Keep distinct IDs and verify seat and franchise marginals. No individual skill, seat or entitlement changes the allocation odds. [Balance and confidence requirements](PLAYER_BALANCE_DESIGN.md)

1. Freeze rules and policy before matchmaking readiness. Private hosts can configure allowed rules or venue before commitment. A settings change resets readiness. Disable manual team controls.
2. Once both seats commit, the online server atomically records match ID, generation, policy and catalog version, and draws using an established server random source. Local authority draws once when both players confirm. Test drivers may inject a deterministic source.
3. Show locked crests, team names and contrast-adjusted kit before toss. Reuse lineup validation. Reject client team requests on the new protocol. Bind lock to the match ID, generation and seats.
4. Restore the stored assignment on reconnect, refresh, duplicate ready or host transfer. Expire a match if its authority is lost. Rejoining does not redraw an existing assignment. Apply the reviewed disconnect and forfeit policy.
5. Recommend the same pair by default for a rematch to reduce assignment shopping. A separately reviewed fresh-draw mode can create a new, mutually committed fixture with a new ID and one new draw. It starts an independent toss. Never redraw an already locked generation.

Add a pending/locked lobby state with seat mapping and policy metadata. Include it in readiness, resync and reconnect before live snapshots exist. Old clients need clear compatibility errors, and existing score and packed match state remain authoritative. Test public/private/local, both rule modes, missing clients, duplicate readiness, forced stale team commands, reconnect, expiry, host transfer, exposure and both rematch policies.
