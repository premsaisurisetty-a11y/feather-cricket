# Architecture impact

Keep TypeScript and Babylon.js as the client stack. The authoritative 120 Hz core and production WebSocket authority continue to own the cricket state. Presentation resolves timestamped view commands from state, simulation events and replay samples. The isolated experiment has its own clock, assets and build.

```mermaid
flowchart LR
    A[Pointer keyboard or controller] --> B[Local intent adapter]
    B --> C[Existing authority command]
    C --> D[120 Hz match simulation]
    D --> E[Confirmed events and snapshots]
    E --> F[Presentation event adapter]
    F --> G[Pose equipment and camera]
    F --> H[HUD audio and replays]
```

| System | Reconstruction approach |
| --- | --- |
| Rules, physics, running, fielding, AI and Feather Powers | Reuse. Confirm outcomes only from existing authority. Visual bones and contacts follow the world-space solver. |
| Twelve franchises, twelve species and 180 players | Reuse identity keys, roster IDs and rating ownership. Use asset IDs, role, kit and handedness as presentation inputs. |
| Eight stadiums | Reuse authored gameplay coordinates and venue IDs. Replace visual geometry behind validated anchors and preserve weather and pitch effects. |
| Career and tournaments | Keep progression, rewards, standings and persisted schemas. Stage new previews behind mode-specific asset banks. |
| Local multiplayer | Reuse control profiles, role ownership and handoff. Cancel pending gestures at ownership transfer. |
| Online multiplayer | Reuse validated commands, packed snapshots, prediction limits and server reconciliation. Confirm camera and scoring from authority. Cancel pending input on resync. |
| Persistent saves | Preserve player, team and venue IDs, IndexedDB transactions and schemas. Art revisions are asset metadata. |
| Replays | Preserve event facts and recorded samples. Add a versioned, optional visual track only if existing replay inputs prove insufficient. Keep score invariant when viewing or skipping. |
| Engine Diagnostics | Reuse the panel and sampling. Add gated load, pose and budget counters in a separately approved integration phase. |
| Replaceable layers | Character model and pose output, input adapters, cameras, environment meshes, HUD and audio cues. |

A local timed swipe maps a presentation-space direction through handedness and the selected intent, then submits the existing stroke and swing at the same input boundary as a button. The discrete bearing table and the separation of intent from confirmed hit provide a future-compatible path without protocol or scoring changes. Confirm online parity under round-trip delay before enabling the gesture there. Clock policies, legal command windows, accepted shot sets, competitive disconnects, rewards and persistence migrations require separate approval if changes are proposed. [Input specification](BATTING_DESIGN.md) · [Project architecture](../ARCHITECTURE.md)

## Option A compatibility audit

The existing client retains five formats, six AI difficulties, fourteen strokes, twelve deliveries and twelve Feather Powers. League, Cup, Six Challenge, achievements, cosmetics, tutorials, multiplayer, saves, replays, accessibility and benchmark JSON export are all reused. Classic keeps conventional scoring and restrained effects. Feather Power keeps existing activation, cooldown and balance. Presentation cue density and mode-specific animation can differ. Compare deterministic traces per graphics tier and mode before integration. A shared asset rig, changed timing adapter or optional replay visuals stay at the presentation boundary. Any change to authoritative command grammar, saved roster schema or protocol semantics needs separate review.

## 15.3A-R compatibility and future boundaries

Preserve Babylon.js and TypeScript, the 120 Hz authority, deterministic ball/rules, all twelve species/franchises and 180 players, eight grounds, fourteen strokes, twelve deliveries, twelve powers, six difficulties and five formats. Career, League, Cup, Six Challenge, local/online, packed snapshots, saves, replays, Engine Diagnostics and Benchmark JSON export are all retained. Realistic venue meshes, cartoon rigs, clips, camera and HUD are replaceable presentation consumers.

The future rating manifest changes lineup and career validation, match modifier mapping and AI evaluation. The future allocator changes lobby readiness, generation locking, rematch and reconnect. The toss needs a server-owned pre-match state and protocol with shared result ID and snapshot. Keep fixed-authority numerical changes gated. Scope reusable adapters and version incompatible save/network layouts explicitly. Phase 15.3A-R updates documents and design assets only. [Ratings](PLAYER_BALANCE_DESIGN.md) · [Assignment](MULTIPLAYER_TEAM_ALLOCATION.md) · [Toss](COIN_TOSS_DESIGN.md)
