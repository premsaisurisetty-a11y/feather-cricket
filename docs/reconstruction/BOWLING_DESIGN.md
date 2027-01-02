# Bowling interaction proposal

Use one pitch view for setup and one side-on run-up view. Keep the control strip available without aim menus during the release.

| Stage | Player action | Presentation and authority |
| --- | --- | --- |
| Set ball | Choose one of twelve deliveries, tap/drag the pitch, adjust effort | Show line, length and intended landing. Use current target/effort commands and keyboard nudges |
| Run in | Start using the primary button or Space | Close the setup drawer. Show the bowler's feet and gathering arm. Keep timing and power status stable |
| Release | Tap Release or Space within the legal window | Show actual landing, pace, grade and extras based on confirmed state. Release cue follows scheduler |
| Field | Follow the actual outcome, then use existing assisted or manual controls | Preserve catch, dive, throw, target end and scoring |

The current targeting projection depends on a particular overhead view. Preserve it or derive the inverse from the actual camera before enabling drag. Do not move authority pitch coordinates to suit framing. Reuse the previous family and effort when valid. Pace keeps a longer gather and deceleration. Finger and wrist spin use distinct hand motion. Target limits, speed, accuracy, swing, spin and stamina remain in the current engine.

Review [the twelve-family mapping](ANIMATION_CATALOG.md), target accuracy across aspect ratios, pause/focus recovery, pointer and touch use, assisted/manual fielding and authoritative extras. Keep technical timing and network changes within the separate architecture approval.

```mermaid
flowchart LR
    A[Delivery family] --> B[Target and power]
    B --> C[Start run-up]
    C --> D[Timed release]
    D --> E[Authority delivers ball]
    E --> F[Fielding transition]
```

Constrain thumb aiming to the valid pitch rectangle. Use a single release action accessible by pointer, controller or keyboard. Swiping or dragging before the run-up adjusts the target only. Indicate power before commitment and show the existing accuracy result after release. Pitch and bowler hands preserve their roles in online play.
