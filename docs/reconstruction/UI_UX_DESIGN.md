# Broadcast HUD and audio direction

Use the original Feather Cricket identity and color tokens. A high-contrast score ribbon anchors the upper safe area with team, runs/wickets, over, innings and chase context. Use a modest portrait-free status strip for striker and bowler. Timing belongs near the current control region and is described in text. Match announcements appear once per event. Large overlays for results and replays are reserved for dead ball.

[Original desktop and landscape mobile wireframes](assets/hud-wireframes.svg)

| Moment | Visible controls and feedback |
| --- | --- |
| Setup | Team, opponent, kit, format, difficulty and venue with native focus order |
| Batting | Direct swipe surface, concise timing feedback and an explicit selected-stroke Swing alternative |
| Bowling | Delivery and targeting before the run-up, then one primary Release control and a timing indicator |
| Live ball | Run and Cancel where legal, score ribbon and ball visibility priority |
| Dead ball | Next delivery, brief summary and replay affordance |
| Replay | Camera selection, play/pause, speed, skip and visible replay status |
| Pause and results | Offline pause, local handoff and online connection states remain mode-aware. Results show the confirmed scorecard with replay access and exit |

Maintain finger-reachable controls and at least 44 CSS px touch targets when the viewport allows. Honor device safe areas. Leave the center and wicket corridor free of controls. Screen-reader names preserve numerical roles and outcomes. Announce confirmed results rather than continuously announcing the meter. Use reduced motion to suppress nonessential transitions. Keyboard focus traverses contextual controls in document order. Device and orientation transitions cancel an in-flight gesture.

| Original audio brief | Event and mix |
| --- | --- |
| Bat | Record blade sweet-spot, edge and pad strikes as separate dry layers, with gain driven by event type and impact energy |
| Pitch | Record turf and dry-clay bounce and a distinct wicket and bail cluster |
| Crowd | Author venue bed, short swell, cheer, disappointed release and celebration beds across a bounded number of voices |
| Players and broadcast | Author running calls, keeper reactions, umpire announcements and context-matched commentary with ducked crowd |
| Replay | Distinguish presentation transitions with a quiet cue and suppress live-event audio duplication |

Use logical event keys and fallbacks until approved audio is available. Independent buses, mute, captions, autoplay handling and A4 apply. Prototype is silent and adds no production audio.

[Complete paired desktop and mobile screen wireframes](assets/screen-flows.svg) cover studio splash, menu, modes, teams, venue, setup, toss, all three live roles, pause, replay, scorecard, result, career, tournaments and settings. Short viewports prioritize the primary action and safe-area spacing. The in-play wireframe includes both batting and fielding context. The SVGs use simplified layout blocks and textual control labels as original review material.
