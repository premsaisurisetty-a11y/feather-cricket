# Asset manifest and acquisition plan

## Phase 15.3B · Stage 2 character roster

Twelve editable Blender masters and 36 GLB LOD exports are available in the isolated showcase. The ten new species share a separate atlas. The original pilot files are preserved. [Stage 2 roster report](reconstruction/character-production/STAGE_2_REPORT.md)

## Phase 15.3B Stage 1.1 · Corrected pilot assets

The showcase includes the two updated editable Blender sources, six corrected GLBs and a shared atlas. The original Stage 1 evidence and Phase 15.3A prototype remain. [Asset comparisons](reconstruction/character-production/STAGE_1_1_EVIDENCE.md)

## Phase 15.3B Stage 1 · Pilot character assets

The isolated showcase packages three authored GLB LODs and editable Blender scenes per Pigeon and Rooster, original packed texture, scripted demo gear and pose studies, original browser captures and a silent motion study. Historical comparison files reuse the Phase 15.3A prototype bytes. The live asset catalog is unchanged. [Asset handoff](reconstruction/character-production/STAGE_1_REPORT.md)

## Phase 15.3A-R · Original design diagrams

The updated desktop/mobile wireframes and two original toss coin face studies are documentation-only assets. The isolated cartoon prototype and all game assets are preserved. Realistic venue and equipment work remains a proposed production asset set. [Coin design](reconstruction/COIN_TOSS_DESIGN.md)

## Phase 15.3A cartoon assets

The latest design adds original Option A turnarounds and expression studies for all twelve species, desktop and mobile wireframes and revised standalone Pigeon and Rooster GLBs, authored by the checked-in Blender generator. Evidence includes Phase 15.2 baseline captures, new rendered frames and a silent study recording. Production asset sets retain their files. [Current inventory](reconstruction/README.md)

## Phase 15.3A design assets

The reconstruction package adds twelve original SVG concept sheets, venue and HUD diagrams, original Blender-generated Pigeon and Rooster study GLBs, and renders captured from the isolated experiment. The Blender Python source and SVG generator are included. The assets are provisional and outside the production asset tree. [Design inventory](reconstruction/README.md) · [Tools and replacement plan](reconstruction/ASSET_PIPELINE.md)

## Phase 15.2 · Gameplay and broadcast polish

The drills use the existing original Pigeon batting rig and Rooster bowling rig, shared procedural equipment and the existing Babylon renderer. Track, contact and squad animations remain editable TypeScript. New effects use an original per-context procedural noise buffer and per-event filters in `src/presentation/audio.ts`. The Phase 10 menu music remains the existing original soundtrack. No additional model, music, video or third-party texture is required by the game. A4 art and audio approval remains pending.

## Phase 15 · Asset loading

The initial ground uses its existing small JSON metadata and generated geometry. Mode chunks load lineup, repertoire and actor assets on demand. Player rigs, kits and equipment remain editable procedural source. The renderer pools up to 32 bind geometry variants and streams pose data to the selected meshes. Crowd geometry is batched by stadium group. Existing crests, signage, icons and menu audio remain in the manifest.

Current production visuals use procedural vertex colors and shaders. The project did not add a GLB or compressed texture payload to the production path. Evaluate mesh compression and KTX2/Basis when a licensed production payload offsets their decoder transfers and initialization costs. GLB references outside the runtime remain workflow inputs.

## Phase 14 · Reused presentation assets

Online matches use existing venues, crests, kits, bird rigs, replays, scorecard styles and interface sound effects. The network HUD adds CSS and text. Server snapshots and replay frames are generated from match data. No additional game art or sound files were introduced. Production approval for interim art and audio stays under A4.

## Phase 13 · Local presentation

Local setup and play reuse the twelve franchise crests, eight playable stadiums, procedural players, Phase 10 audio and the shared scorecards and replay recorder. The new presentation is mostly controls, ownership labels, timing indicators and a CSS handoff screen. No additional art or recordings were acquired. Existing A4 status applies.

## Phase 12 · Interim career cosmetics

| Asset | Source and use |
| --- | --- |
| Custom player and equipped preview | All twelve existing procedural bird rigs. Existing jersey, helmet, pads, gloves, bat and shoe geometry with original palette and wing-striping options. |
| Amber sunglasses | Original tinted geometry attached to the eye socket. Availability is limited to species where the interim frames fit. |
| Career celebrations | Existing Phase 6 animation library and Phase 10 scorecard and audio. |
| Cards, trophy and stadium pass | Original named inventory entries. Skycrest access uses the existing venue. |

No new recording, license or asset purchase. Interim art remains subject to A4.

## Phase 11 · Competition presentation

| Asset | Source and use |
| --- | --- |
| Four competition marks | Original inline vector paths in `src/tournamentPanel.ts` for Premier League, World Cup, Super Over and Six Challenge. Interim identity artwork. |
| Golden Feather trophy | Original inline vector cup and feather in the Hub. Rendered for the single confirmed champion. Uses the team's existing crest. |
| Fixture and award presentation | Existing franchise seals, match introduction, scorecards, browser replay and trophy audio cue. No new music or commercial media. |

Production art and audio remain open under A4.

## Phase 10 · Presentation assets

| File | Source and creator | Status and use |
| --- | --- | --- |
| public/audio/pavilion.mp3 | Original instrumental generated for this project with Sound, trimmed and encoded from the supplied WAV | Provisional menu loop, subject to A4. No commercial recording or third-party brand. Intended for the game menu. Production approval is pending |
| src/presentation/audio.ts | Original synthesis parameters written for Feather Cricket | Temporary bat, bounce, stumps, catch, run-out, crowd, results, trophy, menu and commentary alerts. No sampled recordings |
| src/presentation/broadcast.ts | Original project commentary and rules-derived labels | Caption system. No voice asset advertised |
| src/presentation/interface.css | Original project styling and existing Feather Cricket mark | Splash and broadcast presentation. No new fonts or logo downloads |

No external attribution is requested for the original source assets. Retain the Sound source files privately. They are outside the production bundle.

## Phase 9 · Venue source

Eight original procedural settings share five disposable geometry groups. Geometry comes from src/stadiums/arena.ts, pitch.ts and venues.ts. The catalogue supplies architecture, colours, rope dimensions, atmospheres and camera anchors. Team tint, spectator motion, lighting, signs and scoreboard numeral masks are shader uniforms and geometry. Light rain uses CSS. No new font, texture, model or audio downloads. These assets are provisional for A4.

## Phase 8 · Feather Power feedback

Twelve original symbol assignments in `src/core/power/abilities.ts` use the existing system font. The match HUD uses CSS for activation, filled meter and cooldown, plus live status labels for results. No downloadable icons, audio assets or particle meshes. Track final cues in Phase 10.

## Phase 7 · Team identity inventory

| Asset | Count | Source and status |
| --- | ---: | --- |
| Shield crests | 12 | Inline SVG with original individual path symbols and two club colours in src/core/teams/clubs.ts |
| Home and away strips | 24 | Procedural chest and sleeve trim, helmets, number ink, captain band and badge in clubs.ts and characters/model.ts. Automatic contrast variant available |
| Player identities | 180 | Fictional profiles generated locally from players.ts, 132 starters and 48 reserves |
| Intro and celebrations | 12 sets | Existing interim Phase 6 actions with team pacing, text and trophy reference. No new animation downloads |
| Anthem, chant, intro and celebration cues | 48 | Original working titles, chant text and cue labels. All marked pending. No audio files, links or playback controls |

A4 review covers visual clearance, readable equipment and final animation. Phase 10 needs original approved audio, playback and mixing. Keep stable franchise IDs for replacement assets.

## Phase 6 · Interim character sources

The twelve species and three profiles are listed in [design](GAME_DESIGN.md). Source geometry, colours and kit pieces live in src/characters/model.ts. The 25-node skeleton, proportions and 53 animation states live in rig.ts. CharacterRenderer generates meshes on first use. No character GLB or texture is fetched in play. The Phase 5 box figures are superseded. Practice drills retain their independent views.

### Offline interchange

Run from the repository root with Node 24. The second command writes twelve named GLBs to /tmp/bird-export. Import with Blender’s glTF importer and use Material Preview for vertex colours. The editable hierarchy is local to each athlete.

```sh
npx tsc --ignoreConfig --target es2022 --module commonjs --types node --strict --skipLibCheck --outDir /tmp/export6 tests/tools/exportBirds.ts
(cd /tmp && node export6/tests/tools/exportBirds.js)
```

Verified all twelve imports with Blender 4.3.2, each with 25 nodes. These are static interchange assets. Replace or refine with approved weighted meshes, artist animation and attachment calibration under A4. Keep the gameplay mapping and contact tests.

## Phase 5 temporary inventory

QuickView in src/engine/quick.ts builds thirteen block bodies and arm pairs, the bat, enlarged ball, control ring and aim marker with studio geometry and the existing shader. Team colours identify temporary squads, yellow marks the bowler and green the keeper. Player roots are at ground level in metres. The roughly 1.8 m standing envelope and action transforms are placeholders for Phase 6 rigs. Phase 7 replaces team identities. The field map, HUD and scorecards use local SVG, HTML and CSS pending Phase 10.

## Phase 3 temporary inventory

| Asset | Origin | Purpose and replacement |
| --- | --- | --- |
| release-arm | Original boxes in src/engine/bowling.ts | Blue sleeve with a lime cuff marks the release pose. Replace with rigged delivery motion in Phase 6 |
| target and bounce | Original procedural bands in BowlingView | Blue intended and pulsing red actual contact markers. Review colour and contrast in Phase 10 |
| flight-0 through flight-23 | Existing studio sphere generator in src/engine/batting.ts, shared stadium shader | Pool for visible ball, dotted guide and trail. Review scale with Phase 6 animation and Phase 10 polish |
| bowling controls | Original HTML, CSS and native form elements | Power, timing, stamina, practice card and recent history. Integrate into shared shell in Phase 10 |

## Phase 2 temporary inventory

practice-blade, practice-ball and practice-trail are original procedural geometry in src/engine/batting.ts. The visible red ball and pulse are enlarged for readability. Review proportions, grip and materials with player art in Phase 9. The aim arrow and timing bar use local HTML and CSS pending Phase 10 review.

## Phase 1 temporary inventory

| ID | Workspace source | Use and replacement |
| --- | --- | --- |
| feather-arena v1 | public/arena.json | Validated local stadium catalog. Practice radius, seating palette and sector count pending Phase 9 tuning |
| practice-bowl | src/stadiums/arena.ts and geometry.ts | Procedural seats, roof, flags, lights, landscape and shader. Review or replace by Phase 9. Seat colors stand in for a future bird crowd |
| practice-strip | src/stadiums/pitch.ts | Marked wicket strip, field, two sets of stumps and bails. Verify visual alignment against later simulation dimensions |
| studio-practice-mark | public/mark.svg, index.html and src/style.css | Original winged cricket ball, inline icons and interface. Review at Phase 10 |

These local assets use studio-created geometry and styling. See [rights and dependencies](ASSET_LICENSES.md). The table below preserves the full acquisition plan.

**Inventory at Phase 0** · No runtime assets, fonts, recordings, vendor packages or temporary models are present. The [supplied brief](GAME_DESIGN.md) is the design source. The entries below describe future needs. All external acquisition remains pending.

| Family and first milestone | Required variants | Proposed source and checks |
| --- | --- | --- |
| Practice field · 1 | Pitch, creases, wickets, bails, boundary, stands, camera markers | Original procedural geometry and flat materials. Tag temporary and replace or approve before Phase 9 |
| Equipment · 2–3 | Ball, bat, crease and targeting aids, keeper equipment | Original measured proxies, replace visible proxies by Phase 10. Preserve simulation dimensions |
| Bird rigs · 6 | Pigeon, chicken/rooster, eagle, crow, duck, parrot, owl, peacock, penguin, flamingo, sparrow and ostrich | Studio-authored GLB with shared skeleton and species offsets. Review eyes, beaks, wings, feather shapes, pads and proportions |
| Animation · 6 | All section 20 clips, contact markers, entrances and trophy lifting | Original keyed motions, reusable retargeting, test release and impact timing against fixtures |
| Franchise packs · 7–8 | Twelve crests, home and away sets, captain marks, intro, celebration, power feedback, anthem and chant per side | Original identities informed by sections 5 and 15. Check team distinction in monochrome. Commission sound only after rights approval |
| Ground kit · 9 | Shared section 7 facilities and seating, bird crowd atlas, benches, tunnel, boards, trophy area, light rigs and staff | Modular studio meshes, fictional signage and instanced spectators. Check all broadcast viewpoints |
| Ground variations · 9 | Feather Arena, Frostwing Stadium, Golden Dunes Arena, Neon Nest Stadium, Emerald Bowl, Oceanview Oval, Skycrest Arena, Royal Feather Dome | Original models, environment maps and textures for each setting. Check lighting, weather and mobile detail |
| Broadcast and UI · 10 | Studio splash, game identity, icons, typography, HUD, transitions, scoreboards and particles | System type initially. Require commercial web embedding rights for bundled fonts and vector or image rights for external art |
| Audio · 10 | Effects, reactions, footsteps, whistles, commentary, subtitles, menu, entrance, victory and ceremony music | Original or commissioned recordings and composition. Clear both composition and master rights, performer consent, edits, commercial web games and portal distribution |
| Competitions and career · 11–12 | Two trophy sets, tournament identities, cards, equipment, patterns, achievements and celebrations | Original compatible cosmetics, preview icons and collision-neutral fitting. Validate inventory combinations |
| Distribution · 16 | Icons, loading images, store art, screenshots and approved host marks | Studio exports from cleared builds. Follow authorized host usage terms |

## Intake and release

For each actual item record ID, relative path, variant, creator, source URL or project reference, acquisition date, license and proof reference, permitted edits, attribution, distribution rights, owner decision, temporary flag, replacement milestone, file hash, size, runtime cost and consumers. Keep signed agreements private. Link a non-sensitive receipt in the license ledger before importing external files.

Validate catalog uniqueness, load and disposal, dependencies and fallbacks at build time. Check credits against the license ledger and block unresolved rights, unapproved external downloads or temporary items from release. All team data, sponsors and player identities must be original. No external art packs or audio libraries have been selected.
