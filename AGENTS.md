# Working on Feather Cricket

Read [current progress](docs/PROGRESS.md), [the brief](docs/GAME_DESIGN.md) and the relevant [phase gate](docs/ROADMAP.md) before editing. The original brief records the initial instructions. Later explicit user decisions take precedence. Record changes to scope and approved design decisions.

- **Milestone gate**. The owner approved A1 and A2 for Phase 1 only. Report acceptance results and wait for a new instruction before starting Phase 2. Work in sequence. Keep a phase open until its acceptance tests pass.
- Keep TypeScript strict. Use typed, validated configuration and stable IDs. Keep rules, physics, AI and match progression runnable without DOM, graphics, storage, network or platform SDKs. One simulation owns the score. Drive presentation from snapshots and events.
- Keep offline modes usable without a server. Validate competitive input on the server. Keep secrets out of browser bundles and saves. Use only approved SDKs and placements, with ads confined to permitted breaks.
- Maintain desktop, keyboard, touch and mobile landscape support. Every visible action must work. Record temporary assets, provenance and replacement plans in the manifest. Use original or licensed material.
- Add regression coverage for gameplay changes. Follow [the test plan](docs/TEST_PLAN.md). Report commands, observed results and gaps honestly. Preserve prior acceptance tests.
- Update progress and affected design, architecture, roadmap, test, issue and asset records. Follow the milestone reporting fields in PROGRESS.md. Maintain the license ledger, changelog, performance report and release checklist as scheduled. Never treat a proposal as shipped behavior.
