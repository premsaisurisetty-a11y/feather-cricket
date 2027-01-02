# Feather Cricket · Design baseline

## Phase 15.3A-R · Realistic reconstruction direction

The owner retained Option A cartoon birds and specified authentic rules and presentation in realistic professional venues. Natural player and species traits remain separate from Feather Power. Random multiplayer franchises and a fair cinematic toss are proposed for separately approved implementation. [Realistic direction](reconstruction/REALISTIC_CRICKET_DIRECTION.md)

## Phase 15.2 · Gameplay and broadcast polish

The gameplay reference is MSD: World Cricket Bash at the level of responsive controls, readable shots and broadcast rhythm. Feather Cricket uses its original birds, teams, stadiums, art, and sound. Swiping horizontally changes aim. Swiping up selects Lofted drive and down selects Defensive block. The separate swing input still commits the shot. Existing controls and selectable strokes remain available. The camera uses a stable offset while timing is live and eases to a lower tracking view after contact. Classic uses restrained cues. Feather Power keeps its separate activation, timing, feedback and cooldowns.

## Phase 15 · Graphics strategy

Low, Standard and High are the implemented presets for this milestone. They adjust scenery and crowd detail, render scale, DPR caps, distant poses and procedural texture detail. Low and Standard target a legible cricket ball and full-detail contact actors. High retains the richest surface detail. The broadcast interface, playing dimensions, equipment contact, pitch effects and authoritative simulation follow the same rules across quality settings.

Adaptive scaling is optional and adjusts only the 3D framebuffer after sustained slow or fast frame intervals. Disable it to use the selected fixed scale. The 60 FPS desktop and 30 FPS mobile goals in Section 32 still require checks on agreed physical devices.

## Phase 14 · Online Multiplayer

Two people control the batting and fielding sides of a server-owned Quick Match. Players can join compatible public queues or meet in a private room by code. The private host configures the format, stadium, pitch, weather, fielding assistance and Classic or Feather Power. Each person selects their own franchise. Both ready confirmations are required before the server creates the match.

The player assigned the toss chooses an opening side. The server resolves delivery timing, contact, running, wickets, Power use and score using the existing cricket rules and physics. Both browsers receive the same result, scorecard and replay evidence. An agreed rematch reverses the initial batting side and resets the simulation. Online results grant no career progress or tournament rewards.

The development disconnect policy reserves the seat for 30 seconds and holds the match at its current tick. The same guest can resume with refreshed credentials. Expiration or an explicit mid-match leave leads to an abandoned result with no winner. Competitive rulings, account identity and retention remain A6 decisions.

## Phase 10 · Broadcast presentation

The Small Potato Studios splash leads to the Feather Cricket title and the playable menu. Quick Match, batting, bowling, Character Showcase, settings, ten lessons and credits are available. Settings remember the user's volume, captions, motion, camera shake, graphics, assistance and broadcast preferences on the same browser.

Quick Match displays crests, team abbreviations, the current batter and bowler, source scorecard figures, the chase and free-hit state. Commentary appears as captions. Its optional sound channel plays a short cue on major events. Quick Match can finish in Classic or with Feather Power. The playback, result card and trophy view are optional.

Replay last ball is available on review screens. Recordings label only qualifying deliveries. The scorecard lists saved Four, Six, Wicket, Diving catch, Close run-out, Feather Power and Match winner clips. Watch, pause, choose a camera or half/quarter speed, or skip. The live innings resumes at its previous state.

Player of the Match is selected from the recorded totals across innings. Rank by runs plus fifteen points per bowler-credited wicket plus one per boundary, with stable player ID order resolving ties. The result shows the margin and both innings cards.

## Phase 9 · Playable stadiums

Open **Select stadium** in Quick Match. Browse each live 3D preview, read the rope dimensions and playing conditions, choose **Use stadium**, then confirm the toss. The selection carries to a rematch. The inspector opens at Feather Arena. All venues support both Classic and Feather Power, all five formats, all franchises and six difficulty settings.

| Stadium | Distinctive setting | Default surface and environment |
| --- | --- | --- |
| Feather Arena | Modern twin-tier stands and pavilion | Balanced, clear day |
| Frostwing Stadium | Covered grandstands, icy accents and snowy peaks | Balanced, overcast day |
| Golden Dunes Arena | Sandstone arches and layered sunset dunes | Dry pitch and slower outfield, haze |
| Neon Nest Stadium | City skyline, illuminated signs and night roof ribs | Fast pitch and quick outfield, night |
| Emerald Bowl | Tropical hills, palms and open pavilions | Green pitch, cloudy day |
| Oceanview Oval | Open seaward terraces and blue coastal water | Balanced, 6 m/s crosswind with bounded gusts |
| Skycrest Arena | Raised rocky platform against mountain ridges | High bounce, 1,900 m altitude and light wind |
| Royal Feather Dome | Crown roof, royal banners and ceremony platform | Low bounce, evening |

Each ground has the marked pitch, rope, screens, benches, team tunnels and dressing areas, seating, commentary box, lamps, signage, a numerical scoreboard and an awards platform. Phase 10 owns broadcast graphics and trophy ceremonies. The pitch, weather, wind speed, wind direction, gust and graphics quality are adjustable before the toss. The environment applies to the whole fixture. Light rain affects presentation. There are no revised targets or rain stoppages.

The match camera menu offers Pitch, Bowler, Batter, Field, Aerial and Boundary. Pitch follows the ball during play. While aiming a delivery, the camera temporarily gives the established overhead view so pitch taps still map correctly.

## Phase 8 · Feather Power

In Quick Match, select **Feather Power On** to give each side its franchise ability. Classic is the default selection. The gallery and team preview show each ability. During play, the HUD shows the meter, activation availability, active effect and remaining cooldown. Press **F** or tap the ability. A clear reason appears if the action is unavailable.

Both sides begin at 0%. A full meter buys one activation. Validated cricket events charge it after each delivery. Timing, fielding, bowling and running still determine the outcome. The meter carries across innings, expires active effects on delivery resolution and resets on rematch.

| Franchise | Power | Eligibility and effect |
| --- | --- | --- |
| Pigeon United | Wing Sprint | Call a run. Build up to 23% extra pace over 42 ticks, lasting up to 150 ticks |
| Chicken Challengers | Power Smash | Activate before an attacking swing. Clean contact within six timing ticks gets 21% more blade impulse |
| Eagle Titans | Sky Catch | Active fielder gains 0.22 m reach for a nearby aerial chance over 72 ticks. Catch input, skill and fair contact still apply |
| Crow Strikers | Mystery Spin | Start a spin delivery. Increases spin input by 34% during the run-up |
| Duck Dynamos | Duck Shield | Select Defensive block and activate before swinging. Clean contact within six ticks reduces rebound speed by 27% |
| Parrot Rangers | Rapid Wings | Call a run. Starts at 31% extra pace and tapers over 114 ticks |
| Owl Guardians | Perfect Focus | Activate before swinging. Extends the swept contact window by two ticks. All six timing grades use the original thresholds |
| Peacock Emperors | Royal Stroke | Activate before swinging. Reduces the off-centre directional error of clean contact by 45% |
| Penguin Warriors | Ice Slide | Activate on a low ball. The selected fielder has up to 82 ticks of longer slide movement and reach once they slide |
| Flamingo Royals | Precision Delivery | Start a delivery. Reduces random line and length scatter by 46% |
| Sparrow Superstars | Lightning Run | Call a run. Starts at 49% extra pace over a 54-tick burst with up to 18% extra fatigue per metre |
| Ostrich Giants | Thunder Ball | Start a seam delivery with 16 stamina or more. Raises pace up to 11%, widens scatter and spends five extra stamina |

These powers apply only to Quick Match. The current behaviour is provisional for competition policy and balance review.

## Phase 7 · Quick Match franchises

The owner authorized all twelve teams in section 5. Each squad has eleven starters and four interchangeable reserves. The reserves cover top order, all-rounder, spin and keeping. Select a captain and a different deputy from the XI and designate one of its wicketkeepers. Both leaders can play any role. Keeper gloves follow the designation. Leadership changes presentation only.

Browse the league by crest and strength. Compare team ratings, inspect the opposition and choose either strip. Each team has an entrance, a signature celebration name and a distinct tempo for the common reaction clips. The toss introduces both captains. Names carry through live play, reviews and both scorecards. Ground associations are metadata until the grounds phase. All fixtures use Feather Arena.

The roster includes individual hands, bowling styles, experience, form and confidence as profile data. Current shot and delivery choices remain available to every player. The bounded action ratings are detailed in [architecture](ARCHITECTURE.md). All powers, competition modes, final audio and production art remain in the original scope.

## Phase 6 · Bird athletes

Character Showcase exposes all 53 actions from Section 20 and the expanded Phase 6 brief. The eight movement clips, stance and fourteen shots, eight bowling states, twelve fielding states and ten reactions share a clock and named joints. The showcase can stage entrances and awards before full competition presentation exists. Keeper and batting kits add gloves and pads. The batting kit adds a helmet and bat. The training kit shows species shapes without a helmet.

| Profile | Species and motion cues |
| --- | --- |
| Short | Duck with a flat bill and exaggerated sway, tufted owl with a broad gaze, compact penguin with short steps, fast sparrow with a cheek mask |
| Standard | Pigeon with quick head bob, red-combed rooster with broad reactions, slower hooked-bill eagle, dark sharp-crested crow, bright active parrot, peacock with a mobile fan |
| Tall | Flamingo with a bent bill and measured stride, long-necked ostrich with a stronger delivery lean |

Quick Match assigns species by temporary player ID. Jersey, number, iris, bill, feather colour and pattern, scale, kit and preferred celebration have configuration fields. Species and appearance have no scoring privileges. Final teams, cosmetics, inventory and career progression retain their original gates.

## Phase 5 · Quick Match

[Controls and flow](../README.md) · Harbour and Summit each have eleven temporary numbered players, including five bowling options. Pick either side in any of the five Phase 4 formats. During preparation, the fielding side may use Balanced, Defensive, Aggressive, Powerplay, Boundary protection, Spin attack, Pace attack or Final-over defense. The field map locks the bowler and keeper. Illegal overlaps, the pitch corridor, rope and ring breaches are refused. Legal edits carry to the next delivery until the formation changes.

The chase uses actual legal balls, remaining wickets and target. Both human and AI strokes must connect with the moving ball. A committed attacking stroke can leave the crease exposed. A call starts two separate runs. The faster runner waits for the slower one to make ground. Diving extends reach at a stamina cost. Players can cancel and run back even after crossing. A break is adjudicated from the observed ends and crossing at that instant. Aerial control can erase provisional runs.

Difficulty progresses from Beginner through Easy, Normal, Hard and Expert to Legendary. Higher levels see the ball sooner, read gaps more reliably, time their strokes and releases more precisely and take tighter runs. No tier changes gravity, the rope or scoring. The current arcade interpretation is recorded in [known issues](KNOWN_ISSUES.md). The original full game brief below remains in scope.

## Phase 4 · Headless cricket

A toss winner chooses to bat or bowl. A confirmed batting order and bowling roster drive each innings. A chase stops at the first winning award. Completed runs change ends, while wide and no-ball penalties alone leave the batters in place. A qualifying no-ball protects the next legal delivery. The final card keeps regulation innings and each tie-break round separate.

The owner authorized the technical implementation. [A3](KNOWN_ISSUES.md) proposes the competition settings below. All overs use six legal balls. The wicket cap also respects the number of available batters.

| Preset | Overs | Wickets | Overs per bowler | Opening restricted overs |
| --- | ---: | ---: | ---: | ---: |
| Super Over | 1 | 2 | 1 | 0 |
| Quick Cricket | 2 | 10 | 1 | 1 |
| Short Match | 5 | 10 | 1 | 2 |
| Standard Match | 10 | 10 | 2 | 3 |
| Feather T20 | 20 | 10 | 4 | 6 |

Scripted facts exercise the match lifecycle without a visible mode. A practice wicket contact remains a drill observation. Live running, fielding, AI and match presentation retain their original milestones.

## Phase 3 bowling practice

The owner approved an isolated bowling drill. Pick any of the twelve deliveries in section 10, change line and length, lock power and release during the moving window. Early input shifts length toward the striker and late input shortens it. A missed window releases at Too Late. A well-timed ball rewards the chosen length. A perfect bouncer can pass over the wicket.

The default assistance shows a perfect-release projection for the selected power, fatigue and seed. Compare the blue aim ring to the red measured bounce. The drill tracks speed, precision, perfect releases and wicket contacts for the current session. The last six entries form a rolling history with no over or legal-ball significance. Batting continues to use its four repeatable training feeds. Rules, opponents, fielding, character art and later modes retain their original gates.

## Phase 2 practice decisions

The owner authorized Batting and Physics following Phase 1. Practice offers a repeatable single delivery at Feather Arena. The player explicitly chooses a stroke, hand, power and angle. Medium, Quick, Turn away and Turn in are training scripts. A controllable bowler remains scheduled for Phase 3. A perfect swing can still clip the blade or stop short. Timing describes the input, contact describes the impact and the last label describes the ball's fate. No match awards or dismissal decisions occur here. The full specification below remains in scope.

The studio brief follows in full. Sections 1–26 define the player experience, 27–36 define delivery constraints, and 37–40 define milestones and approval. The [architecture](ARCHITECTURE.md) and [roadmap](ROADMAP.md) describe the proposed implementation.

## Proposed match experience

Default Quick Match to two assisted overs per side at Feather Arena. Offer all formats and difficulty levels, automatic or manual running, optional fielding inputs, a visible timing aid and Classic mode before the toss. Introduce batting and bowling separately on first use. Let players replay lessons or skip them.

- **Batting**. Choose a sector and intent, then time contact. Use line, height, handedness and stance to suggest a named stroke. Offer explicit stroke selection for all fourteen shots. A block narrows the bat swing and reduces rebound. Loft trades ground control for carry and catch risk. Show the timing grade separately from the scoring outcome.
- **Bowling**. Pick a variation and landing point. Lock power, then release around the accuracy marker. Display the predicted bounce zone at assisted levels. Pressure changes the opponent's choices. A recorded delivery follows the same physics at every difficulty.
- **Live ball**. Show both crease destinations and the nearest return threat. Call, cancel or dive while the fielding side closes in. Explain the decision with runs, any extra, dismissal and free-hit status before the next ball.
- **Feather Power**. Show charge, ability name, eligibility and duration. Spend a full meter on an eligible play. Proposed default is one play of effect followed by a six-legal-ball cooldown. An illegal delivery consumes an effect used on that play without advancing the cooldown. Tune against matched Classic fixtures.
- **Competition**. Quick Match and Super Over share the result and rematch flow. League and Cup advance a saved fixture after a confirmed result. Career follows the created bird through the seven stages in section 18. Six Challenge records best scores by modifier and difficulty. Local play assigns each side a control profile. Online play presents connection and recovery status.
- **Presentation**. Keep the scoring HUD outside the contact corridor. Pair sounds with text. Return camera control before the next live input. A skipped replay must land on the same scorecard as a watched replay.

## Proposed rules decisions for review

Use six legal balls per over. Standard innings end at ten wickets, exhausted legal balls or a successful chase. Treat the standalone one-over contest and tie-break innings as two-wicket innings by default. Configure wicket caps, powerplay restrictions, bowler quotas, free hits, boundary dimensions, tie policy and repeat tie-break limit in a versioned competition preset. Keep each tie-break score separate. If the limit expires level, record a tie in ordinary play. Knockouts require a decided winner, with repeated tie-breaks.

Use a single playable match model for every mode. Shortened running distances, automatic umpire decisions and limited flight are proposed tuning choices. Document each adopted simplification and its configuration alongside the relevant rule tests before enabling it. Confirm dismissal, extras and competition edge cases before freezing the ruleset.

---

# FEATHER CRICKET
## Complete Game Design and Technical Development Specification

**Developed by:** Small Potato Studios  
**Game Title:** Feather Cricket  
**Tagline:** Different Birds. One Trophy.  
**Genre:** 3D Arcade Sports / Cricket Simulation  
**Development Model:** Solo Developer  
**Target Platforms:** Desktop and Mobile Web Browsers  
**Target Distribution:** Poki, CrazyGames and Standalone Web, subject to publishing agreements  
**Business Model:** Free-to-Play with Platform-Approved Monetization

---

# 1. ROLE AND DEVELOPMENT INSTRUCTIONS

Act as a senior game developer, gameplay programmer, technical architect, 3D graphics engineer, physics programmer, AI engineer, UI/UX designer and quality assurance engineer.

Develop a complete, production-quality 3D browser cricket game called Feather Cricket.

The game must feature anthropomorphic birds competing against other bird species inside professional cricket stadiums.

Do not create a basic demonstration, generic cricket clone, unfinished prototype or static website disguised as a game.

The final product must be a polished, responsive, entertaining and replayable sports game.

Development principles:

- Maintain modular, scalable architecture.
- Use clean and strongly typed TypeScript.
- Separate gameplay logic from rendering.
- Avoid unnecessary dependencies.
- Never introduce non-functional buttons or fake features.
- Do not silently remove features from the specification.
- Use temporary assets during development where necessary, but clearly identify them.
- Do not use copyrighted cricket franchise branding, unlicensed assets or real player likenesses.
- Maintain compatibility with desktop and mobile browsers.
- Implement automated tests for important gameplay systems.
- Preserve existing working functionality during subsequent development phases.
- Document technical decisions and unresolved issues.
- Implement features in sequential milestones rather than generating the entire project in one operation.

---

# 2. GAME VISION

Feather Cricket takes place in a fictional universe where birds have established their own professional cricket civilization.

Every participant is a bird:

- Batsmen
- Bowlers
- Wicketkeepers
- Fielders
- Umpires
- Coaches
- Commentators
- Spectators
- Stadium staff

Different bird species have formed professional cricket franchises and compete for the prestigious Feather Premier League trophy.

The game combines:

- Authentic cricket rules
- Accessible arcade controls
- Cartoon bird personalities
- Skill-based competition
- Cinematic sports presentation
- Bird-specific special abilities
- Long-term career progression
- Competitive tournaments

The intended experience is serious competitive cricket played by entertaining, expressive birds.

The game should be easy to learn but difficult to master.

---

# 3. CORE GAMEPLAY PILLARS

## 3.1 Accessible Cricket

Players should understand basic batting and bowling controls within their first match.

## 3.2 Skill-Based Gameplay

Success must depend on timing, shot selection, bowling accuracy, strategy and player decisions.

## 3.3 Bird Identity

Different species must have distinctive appearances, animations, strengths, weaknesses and abilities.

## 3.4 Sports Atmosphere

Matches must feel like professional sporting events with crowds, commentary, scoreboards, celebrations and replays.

## 3.5 Replayability

Players should return to unlock teams, win tournaments, improve skills, complete challenges and progress through their careers.

## 3.6 Performance

Visual quality must never make the game unplayable on ordinary mobile devices.

---

# 4. VISUAL AND ART DIRECTION

Create a stylized 3D cartoon sports universe.

Visual characteristics:

- Expressive anthropomorphic bird characters.
- Recognizable species-specific silhouettes.
- Large expressive eyes and beaks.
- Colorful professional cricket jerseys.
- Stylized feather details.
- Smooth skeletal animations.
- Bright and attractive stadium environments.
- Cinematic lighting.
- Dynamic sports broadcast cameras.
- Visually satisfying particle effects.
- Professional sports-style interface.

Characters should look athletic, humorous and memorable.

Avoid photorealism and unnecessarily expensive rendering techniques.

Use a consistent art style across all teams and stadiums.

The visual identity should be original rather than copying existing animated movies or games.

---

# 5. COMPLETE TEAM ROSTER

Implement twelve fictional cricket franchises.

## Team 01: Pigeon United

Species: Pigeon  
Primary color: Royal Blue  
Secondary color: White  
Playstyle: Balanced all-rounders  
Strength: Running and adaptability  
Weakness: No exceptional specialist statistics  
Signature ability: Wing Sprint

## Team 02: Chicken Challengers

Species: Chicken and Rooster  
Primary color: Crimson Red  
Secondary color: Gold  
Playstyle: Aggressive batting  
Strength: Power hitting  
Weakness: Running speed  
Signature ability: Power Smash

## Team 03: Eagle Titans

Species: Eagle  
Primary color: Black  
Secondary color: Gold  
Playstyle: Dominant fielding  
Strength: Aerial catches  
Weakness: Ground movement and recovery  
Signature ability: Sky Catch

## Team 04: Crow Strikers

Species: Crow  
Primary color: Purple  
Secondary color: Black  
Playstyle: Tactical bowling  
Strength: Spin and delivery variation  
Weakness: Batting power  
Signature ability: Mystery Spin

## Team 05: Duck Dynamos

Species: Duck  
Primary color: Yellow  
Secondary color: Navy Blue  
Playstyle: Defensive cricket  
Strength: Shot control  
Weakness: Acceleration  
Signature ability: Duck Shield

## Team 06: Parrot Rangers

Species: Parrot  
Primary color: Emerald Green  
Secondary color: Orange  
Playstyle: Fast-paced cricket  
Strength: Running between wickets  
Weakness: Power hitting  
Signature ability: Rapid Wings

## Team 07: Owl Guardians

Species: Owl  
Primary color: Brown  
Secondary color: Bronze  
Playstyle: Precision cricket  
Strength: Timing and accuracy  
Weakness: Movement speed  
Signature ability: Perfect Focus

## Team 08: Peacock Emperors

Species: Peacock  
Primary color: Teal  
Secondary color: Royal Blue  
Playstyle: Technical batting  
Strength: Shot placement  
Weakness: Recovery after aggressive shots  
Signature ability: Royal Stroke

## Team 09: Penguin Warriors

Species: Penguin  
Primary color: White  
Secondary color: Black  
Playstyle: Ground fielding  
Strength: Sliding and defensive stops  
Weakness: Aerial fielding  
Signature ability: Ice Slide

## Team 10: Flamingo Royals

Species: Flamingo  
Primary color: Pink  
Secondary color: White  
Playstyle: Accurate bowling  
Strength: Delivery precision  
Weakness: Physical batting power  
Signature ability: Precision Delivery

## Team 11: Sparrow Superstars

Species: Sparrow  
Primary color: Light Brown  
Secondary color: Cream  
Playstyle: Agile cricket  
Strength: Acceleration and movement  
Weakness: Long-distance throwing  
Signature ability: Lightning Run

## Team 12: Ostrich Giants

Species: Ostrich  
Primary color: Orange  
Secondary color: Charcoal  
Playstyle: Fast bowling  
Strength: Bowling pace and running speed  
Weakness: Turning agility  
Signature ability: Thunder Ball

Each franchise must have:

- Original team logo.
- Home jersey.
- Away jersey.
- Captain.
- Vice-captain.
- Eleven starting players.
- Optional reserve players.
- Team anthem.
- Unique celebrations.
- Team introduction animation.
- Team statistics.
- Home stadium association.
- Distinctive crowd chants.
- Balanced strengths and weaknesses.

Store team definitions in data-driven configuration files rather than hardcoding them into gameplay systems.

---

# 6. PLAYER SYSTEM

Every player must have an individual profile.

Player properties:

- Unique player ID
- Player name
- Species
- Team ID
- Jersey number
- Age within fictional game universe
- Player role
- Batting handedness
- Bowling arm
- Bowling style
- Experience level
- Current form
- Stamina
- Confidence
- Career statistics

Player roles:

- Opening batsman
- Top-order batsman
- Middle-order batsman
- Finisher
- All-rounder
- Fast bowler
- Swing bowler
- Spin bowler
- Wicketkeeper

Player attributes should use a configurable rating scale from 1 to 100.

Attributes:

- Batting power
- Batting timing
- Shot accuracy
- Defensive ability
- Bowling pace
- Bowling accuracy
- Swing
- Spin
- Catching
- Throwing
- Running speed
- Agility
- Stamina
- Reaction time
- Composure

Avoid making any franchise universally superior.

Player statistics must influence gameplay without overriding player skill.

Generate original fictional bird-themed player names.

---

# 7. STADIUM SYSTEM

Create eight professional cricket stadiums.

## 7.1 Feather Arena

Flagship modern cricket stadium with a large oval field, electronic scoreboard and massive bird crowd.

## 7.2 Frostwing Stadium

Professional stadium surrounded by snowy mountains with cool atmospheric lighting.

## 7.3 Golden Dunes Arena

Desert stadium featuring golden sunsets and dry pitch conditions.

## 7.4 Neon Nest Stadium

Modern city stadium with colorful night lighting and electronic advertising boards.

## 7.5 Emerald Bowl

Tropical stadium surrounded by greenery and lush environments.

## 7.6 Oceanview Oval

Coastal stadium featuring sea views and configurable wind conditions.

## 7.7 Skycrest Arena

Mountain stadium with dramatic scenery and high-altitude atmosphere.

## 7.8 Royal Feather Dome

Prestigious championship stadium featuring grand entrances, fireworks and trophy ceremonies.

All stadiums must contain:

- Professional cricket pitch.
- Batting and bowling creases.
- Wickets and bails.
- Boundary ropes.
- Field markings.
- Spectator stands.
- Dressing rooms.
- Team entrances.
- Digital scoreboard.
- Commentary box.
- Floodlights.
- Advertising boards.
- Player benches.
- Sight screens.
- Trophy presentation area.

Stadium configuration should support:

- Boundary dimensions.
- Pitch bounce.
- Pitch friction.
- Outfield speed.
- Lighting.
- Time of day.
- Weather.
- Wind.
- Crowd density.
- Camera positions.

Reuse modular stadium assets to reduce development time and memory usage.

---

# 8. CRICKET MATCH FORMATS

Support:

- Super Over: 1 over per team.
- Quick Cricket: 2 overs per team.
- Short Match: 5 overs per team.
- Standard Match: 10 overs per team.
- Feather T20: 20 overs per team.

Allow configurable difficulty and match settings.

Implement a complete match lifecycle:

1. Team selection.
2. Stadium selection.
3. Match settings.
4. Coin toss.
5. Batting or bowling decision.
6. Team lineup confirmation.
7. Player entrance.
8. First innings.
9. Innings break.
10. Second innings.
11. Result calculation.
12. Player of the Match.
13. Highlights.
14. Scorecard.
15. Rewards and progression.

Support ties and configurable Super Over resolution.

---

# 9. BATTING SYSTEM

Create a responsive and satisfying batting system.

Shot types:

- Straight drive
- Cover drive
- On drive
- Off drive
- Pull shot
- Hook shot
- Cut shot
- Sweep shot
- Reverse sweep
- Lofted drive
- Defensive block
- Late cut
- Flick shot
- Scoop shot

Batting mechanics must consider:

- Ball trajectory.
- Delivery speed.
- Ball bounce.
- Shot direction.
- Shot timing.
- Bat angle.
- Contact position.
- Shot power.
- Player attributes.
- Pitch conditions.
- Bowler variation.

Timing categories:

- Too Early
- Early
- Good
- Perfect
- Late
- Too Late

Perfect timing should produce satisfying feedback, but must not guarantee a boundary.

Implement:

- Shot direction indicator.
- Optional timing meter.
- Defensive and attacking shot modes.
- Risk-reward mechanics.
- Bat-ball collision detection.
- Edges and mistimed shots.
- Missed shots.
- Ground shots.
- Aerial shots.
- Boundary detection.

Use animation contact markers synchronized with gameplay events.

Do not rely exclusively on random outcomes.

The player's input must meaningfully determine the result.

---

# 10. BOWLING SYSTEM

Implement skill-based bowling.

Bowling styles:

- Fast bowling
- Medium pace
- In-swing
- Out-swing
- Off-spin
- Leg-spin
- Yorker
- Bouncer
- Slower ball
- Full-length delivery
- Good-length delivery
- Short-length delivery

Bowling sequence:

1. Select delivery type.
2. Select target position.
3. Adjust line and length.
4. Set power.
5. Complete timing input.
6. Release ball.
7. Calculate trajectory and bounce.
8. Resolve batting interaction.

Bowling outcome must depend on:

- Accuracy input.
- Release timing.
- Selected delivery.
- Player attributes.
- Stamina.
- Pitch conditions.
- Ball movement.
- Batter behavior.

Implement visible aiming markers and optional trajectory assistance.

Advanced difficulty should reduce assistance rather than simply making opponents unfair.

---

# 11. BALL PHYSICS

Develop a dedicated cricket ball simulation.

Use fixed-timestep simulation for consistent gameplay.

Physics must support:

- Gravity.
- Velocity.
- Acceleration.
- Ball spin.
- Aerodynamic drag.
- Swing approximation.
- Pitch bounce.
- Surface friction.
- Bat collision.
- Ground rolling.
- Wicket collision.
- Boundary detection.
- Catch detection.
- Throwing trajectories.

Implement continuous collision detection or swept collision checks to prevent fast-moving balls passing through bats or wickets.

Batting impact should consider incoming ball velocity, bat velocity, contact normal, timing quality and player input.

Use configurable arcade physics rather than attempting an unnecessarily complex scientific simulation.

Maintain consistent and predictable outcomes.

Separate visual ball representation from authoritative gameplay state.

---

# 12. FIELDING SYSTEM

Implement intelligent fielding behavior.

Fielding actions:

- Chase ball.
- Intercept ball.
- Catch aerial shots.
- Dive to stop boundaries.
- Slide to stop ground shots.
- Collect rolling balls.
- Throw toward either wicket.
- Relay throws.
- Attempt run-outs.
- Return ball to bowler.

Fielding AI should:

- Predict likely landing position.
- Select the best available fielder.
- Avoid multiple fielders unnecessarily chasing the same ball.
- Maintain backup fielding positions.
- Consider running speed and reaction time.
- Select appropriate throw targets.
- Avoid unrealistic teleportation.
- Support species-specific fielding animations.

Flying birds may use controlled aerial catches within balanced gameplay limits.

Flight must not make boundaries impossible.

Include optional manual catching and throwing interactions.

---

# 13. RUNNING BETWEEN WICKETS

Implement:

- Singles.
- Doubles.
- Triples.
- Additional completed runs where applicable.
- Calling for a run.
- Cancelling a run.
- Returning to the crease.
- Running speed differences.
- Stamina effects.
- Dive to crease.
- Run-out detection.
- Strike rotation.

Both batsmen must coordinate movement.

AI should evaluate the probability of completing another run.

The player should be able to choose between automatic running assistance and manual running.

---

# 14. CRICKET RULES ENGINE

Implement a separate rules engine independent of visual rendering.

Support:

- Legal deliveries.
- Six-ball overs.
- Runs.
- Wickets.
- Strike rotation.
- Boundaries.
- Extras.
- Wides.
- No-balls.
- Byes.
- Leg byes.
- Free hits.
- Powerplays where applicable.
- Bowling limits.
- Innings completion.
- Target chasing.
- Match results.
- Ties.
- Super Overs.

Dismissal types:

- Bowled.
- Caught.
- Run-out.
- LBW.
- Stumped.
- Hit wicket.

Implement rule-specific exceptions correctly, including restrictions on dismissals from no-balls and free hits.

Any arcade simplifications must be explicitly documented and configurable.

Write automated tests for scoring, strike rotation, wickets, innings completion and exceptional delivery conditions.

---

# 15. FEATHER POWER SYSTEM

Feather Power is the game's signature mechanic.

Each team possesses a unique special ability.

Power meter range: 0–100.

Charge Feather Power through:

- Well-timed batting.
- Accurate bowling.
- Successful fielding.
- Taking wickets.
- Completing strategic objectives.

Abilities:

Pigeon United — Wing Sprint: temporary running boost.

Chicken Challengers — Power Smash: increased power for a well-timed shot.

Eagle Titans — Sky Catch: improved aerial interception window.

Crow Strikers — Mystery Spin: enhanced spin variation.

Duck Dynamos — Duck Shield: improved defensive shot control.

Parrot Rangers — Rapid Wings: temporary acceleration boost.

Owl Guardians — Perfect Focus: slightly expanded timing assistance.

Peacock Emperors — Royal Stroke: improved directional shot control.

Penguin Warriors — Ice Slide: extended ground interception.

Flamingo Royals — Precision Delivery: improved aiming assistance.

Sparrow Superstars — Lightning Run: rapid short-distance acceleration.

Ostrich Giants — Thunder Ball: increased delivery pace.

Balancing requirements:

- No guaranteed sixes.
- No guaranteed wickets.
- No unavoidable attacks.
- No unlimited abilities.
- Abilities must require skill.
- Implement cooldowns where necessary.
- Provide clear visual feedback.
- Support disabling special abilities in Classic Cricket mode.

---

# 16. ARTIFICIAL INTELLIGENCE

Implement multiple AI difficulty levels:

- Beginner.
- Easy.
- Normal.
- Hard.
- Expert.
- Legendary.

AI batting must evaluate:

- Delivery trajectory.
- Required run rate.
- Remaining wickets.
- Match situation.
- Available shot directions.
- Batter attributes.
- Risk tolerance.

AI bowling must evaluate:

- Batter weaknesses.
- Previous deliveries.
- Field placement.
- Required run rate.
- Match pressure.
- Bowling attributes.

AI fielding must evaluate:

- Ball trajectory.
- Interception time.
- Catch probability.
- Throw distance.
- Batsman movement.
- Backup fielding requirements.

Difficulty must influence reaction time, decision quality, timing precision and tactical planning.

Avoid unfair AI that reads future player input or manipulates physics secretly.

---

# 17. GAME MODES

## 17.1 Quick Match

Select any unlocked team, opponent, stadium, difficulty and match format.

## 17.2 Feather Premier League

Full franchise competition featuring all twelve teams.

Include:

- League fixtures.
- Standings.
- Points table.
- Net run rate.
- Player statistics.
- Playoffs.
- Championship final.
- Trophy presentation.

Use configurable tournament rules.

## 17.3 Feather World Cup

A separate tournament with group stages and knockout matches.

Use original fictional competition branding.

## 17.4 Career Mode

Create a custom bird cricketer and progress from rookie to professional legend.

Include:

- Character creation.
- Training.
- Skill development.
- Franchise selection.
- Match objectives.
- Performance ratings.
- Career statistics.
- Captaincy opportunities.
- Awards.
- Hall of Fame.

## 17.5 Six Challenge

Score maximum runs from a limited number of deliveries.

Include difficulty progression, high scores and challenge modifiers.

## 17.6 Super Over

High-pressure six-ball contests with quick rematches.

## 17.7 Local Multiplayer

Allow two players to compete on the same device through suitable shared-device or turn-based controls.

## 17.8 Online Multiplayer

Implement real-time competitive matches using an authoritative multiplayer server.

Include:

- Matchmaking.
- Private rooms.
- Friend invitation codes.
- Connection status.
- Reconnection.
- Match synchronization.
- Server-side validation.
- Rate limiting.
- Anti-cheat protections.
- Graceful disconnect handling.
- Latency compensation where appropriate.

Online multiplayer must remain a separately developed module so offline gameplay does not depend on server availability.

---

# 18. CAREER AND PROGRESSION

Career stages:

1. Rookie.
2. Rising Star.
3. Professional.
4. Franchise Icon.
5. Captain.
6. Champion.
7. Feather Legend.

Players earn experience through:

- Runs scored.
- Wickets taken.
- Successful catches.
- Match victories.
- Tournament victories.
- Training challenges.
- Career objectives.

Rewards:

- Cosmetic currency.
- Jerseys.
- Helmets.
- Bats.
- Gloves.
- Shoes.
- Sunglasses.
- Feather patterns.
- Celebrations.
- Stadium access.
- Player cards.
- Trophies.

Use a balanced progression curve.

Avoid excessive grinding and pay-to-win mechanics.

---

# 19. CHARACTER CUSTOMIZATION

Allow customization of:

- Bird species.
- Character name.
- Feather colors.
- Feather patterns.
- Body proportions within supported rig limits.
- Beak appearance.
- Head accessories.
- Jerseys.
- Jersey numbers.
- Helmets.
- Gloves.
- Cricket pads.
- Shoes.
- Sunglasses.
- Bat appearance.
- Celebration animations.

Customization must preserve compatible animation rigs and collision behavior.

Cosmetic changes should not provide unfair gameplay advantages.

---

# 20. CHARACTER ANIMATION SYSTEM

Create reusable skeletal animation systems.

Required animations:

- Idle.
- Walking.
- Running.
- Sprinting.
- Batting stance.
- Defensive shot.
- Driving shot.
- Pull shot.
- Sweep shot.
- Lofted shot.
- Bowling run-up.
- Fast bowling release.
- Spin bowling release.
- Catching.
- Diving.
- Sliding.
- Throwing.
- Wicketkeeping.
- Appealing.
- Celebrating.
- Disappointment.
- Player entrance.
- Trophy lifting.

Use animation blending and state machines.

Synchronize animation events with bat contact, ball release and catching events.

Reuse compatible skeletons across bird species where possible.

Create separate animation adjustments for significantly different body types.

---

# 21. CAMERA SYSTEM

Implement professional sports broadcast cameras.

Camera types:

- Main batting camera.
- Bowler camera.
- Behind-the-wicket camera.
- Fielding tracking camera.
- Ball-follow camera.
- Stadium overview.
- Boundary camera.
- Slow-motion replay camera.
- Player close-up.
- Celebration camera.
- Trophy presentation camera.

Camera transitions must be smooth and must not interrupt player control.

Provide options to reduce camera shake, motion effects and cinematic transitions.

---

# 22. USER INTERFACE

Design a polished professional sports interface.

Required screens:

1. Small Potato Studios splash screen.
2. Feather Cricket title screen.
3. Main menu.
4. Team selection.
5. Opponent selection.
6. Stadium selection.
7. Match settings.
8. Player lineup.
9. Coin toss.
10. Gameplay HUD.
11. Pause menu.
12. Innings break.
13. Match results.
14. Detailed scorecard.
15. Tournament standings.
16. Career dashboard.
17. Character customization.
18. Equipment inventory.
19. Achievements.
20. Settings.
21. Multiplayer lobby.
22. Loading screen.
23. Tutorial.
24. Credits.

Main menu options:

- Quick Match.
- Feather Premier League.
- World Cup.
- Career.
- Challenges.
- Multiplayer.
- Customize.
- Settings.

Gameplay HUD must display:

- Batting team.
- Bowling team.
- Current score.
- Wickets.
- Overs.
- Target.
- Required run rate.
- Current run rate.
- Batter statistics.
- Bowler statistics.
- Recent deliveries.
- Feather Power meter.
- Shot timing feedback.
- Pause control.

Support responsive layouts for desktop and mobile landscape screens.

Avoid obstructing the pitch or ball with interface elements.

---

# 23. CONTROLS

## Desktop

Suggested default batting controls:

- A / D: Adjust shot direction.
- W: Attacking shot modifier.
- S: Defensive shot modifier.
- Space: Execute shot.
- R: Run.
- X: Cancel run.
- E: Activate Feather Power.
- Escape: Pause.

Suggested bowling controls:

- Mouse or directional keys: Aim delivery.
- Number keys: Select bowling variation.
- Space: Set power and release timing.
- E: Activate Feather Power.

## Mobile

Implement:

- Touch-based shot timing.
- Swipe-based shot direction.
- Large accessible controls.
- Bowling target selection.
- Power and timing controls.
- Run and cancel buttons.
- Feather Power activation.
- Pause button.

Support configurable input bindings.

Prevent accidental browser scrolling during gameplay.

Do not require complex simultaneous inputs on mobile.

---

# 24. AUDIO SYSTEM

Implement:

- Stadium ambience.
- Bird crowd reactions.
- Bat impact sounds.
- Ball bounce sounds.
- Wicket impact.
- Running footsteps.
- Feather movement.
- Umpire whistles where appropriate.
- Team chants.
- Menu music.
- Match introduction music.
- Victory music.
- Trophy celebration music.
- Commentary.

Commentary should react to:

- Boundaries.
- Wickets.
- Excellent deliveries.
- Close run-outs.
- Milestones.
- Match pressure.
- Special abilities.
- Victories.

Example original commentary:

"That ball has officially left the nest!"

"The rooster has absolutely smashed it!"

"What a catch! Those wings were made for cricket!"

"The pressure is rising, and feathers are flying!"

Use original or appropriately licensed audio.

Implement separate volume controls for music, commentary, crowd and sound effects.

---

# 25. REPLAY AND HIGHLIGHT SYSTEM

Record important gameplay events and necessary simulation snapshots.

Generate replays for:

- Sixes.
- Boundaries.
- Wickets.
- Spectacular catches.
- Close run-outs.
- Special abilities.
- Match-winning moments.

Replay features:

- Slow motion.
- Alternate camera angles.
- Skip button.
- Highlight collection.

Replays must not change authoritative match state.

Avoid storing unnecessarily large recordings.

---

# 26. ACHIEVEMENT SYSTEM

Example achievements:

- First Flight: Win your first match.
- Feather Fury: Hit six sixes in one over.
- Golden Beak: Score a century.
- Nest Defender: Complete a successful run chase defense.
- Sky Guardian: Take ten aerial catches.
- Spin Master: Take five wickets using spin.
- Perfect Over: Complete a maiden over.
- Feather Champion: Win the Premier League.
- World Conqueror: Win the World Cup.
- Bird Legend: Complete the highest career milestone.

Achievements must be validated through gameplay events.

---

# 27. TECHNICAL STACK

Use the following proposed architecture unless the existing repository requires a justified alternative.

Frontend and game engine:

- Babylon.js.
- TypeScript.
- Vite.
- HTML5.
- CSS.

Rendering:

- WebGL2 as the primary compatibility target.
- Optional WebGPU enhancement where supported.
- glTF / GLB assets.
- Instanced rendering.
- Baked lighting where practical.

Physics:

- Dedicated custom cricket ball simulation.
- Havok integration where useful for environmental or character interactions.
- Fixed simulation timestep.

Audio:

- Web Audio API or Howler.js.

Local persistence:

- IndexedDB.
- LocalStorage for lightweight settings.

Online services:

- Node.js.
- Colyseus or equivalent authoritative multiplayer framework.
- PostgreSQL when persistent online data is required.
- WebSocket communication.

Testing:

- Vitest.
- Playwright.
- ESLint.
- TypeScript strict mode.

Do not require a backend for offline single-player gameplay.

---

# 28. PROJECT DIRECTORY STRUCTURE

Recommended structure:

```text
feather-cricket/
├── public/
│   ├── assets/
│   │   ├── birds/
│   │   ├── stadiums/
│   │   ├── animations/
│   │   ├── equipment/
│   │   ├── textures/
│   │   ├── audio/
│   │   ├── logos/
│   │   └── ui/
│   └── icons/
├── src/
│   ├── core/
│   ├── engine/
│   ├── gameplay/
│   │   ├── batting/
│   │   ├── bowling/
│   │   ├── fielding/
│   │   ├── running/
│   │   ├── abilities/
│   │   └── rules/
│   ├── physics/
│   ├── ai/
│   ├── characters/
│   ├── animation/
│   ├── stadiums/
│   ├── camera/
│   ├── match/
│   ├── tournaments/
│   ├── career/
│   ├── progression/
│   ├── customization/
│   ├── replay/
│   ├── audio/
│   ├── input/
│   ├── ui/
│   ├── multiplayer/
│   ├── persistence/
│   ├── platform/
│   ├── config/
│   ├── data/
│   ├── types/
│   ├── utils/
│   └── main.ts
├── server/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
├── AGENTS.md
├── README.md
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

# 29. SOFTWARE ARCHITECTURE

Create independent modules for:

- GameEngine.
- SceneManager.
- AssetManager.
- InputManager.
- MatchManager.
- CricketRulesEngine.
- BallPhysicsSystem.
- BattingSystem.
- BowlingSystem.
- FieldingSystem.
- RunningSystem.
- FeatherPowerSystem.
- PlayerManager.
- TeamManager.
- StadiumManager.
- AnimationManager.
- CameraManager.
- AIManager.
- AudioManager.
- ReplayManager.
- TournamentManager.
- CareerManager.
- ProgressionManager.
- SaveManager.
- MultiplayerManager.
- PlatformAdapter.
- UIManager.

Use event-driven communication where appropriate.

Use dependency injection or explicit dependency management.

Avoid tightly coupled global state.

The rules engine must be testable without loading Babylon.js or any graphical assets.

---

# 30. MATCH STATE MACHINE

Implement explicit match states.

```text
BOOT
MAIN_MENU
TEAM_SELECTION
STADIUM_SELECTION
MATCH_SETUP
TOSS
PLAYER_INTRODUCTION
DELIVERY_PREPARATION
BOWLER_RUN_UP
BALL_RELEASED
BATTER_INTERACTION
BALL_IN_PLAY
FIELDING
DELIVERY_RESOLUTION
SCORE_UPDATE
OVER_COMPLETE
INNINGS_COMPLETE
INNINGS_BREAK
MATCH_COMPLETE
RESULTS
```

Include controlled transitions for:

- Pause.
- Resume.
- Restart.
- Quit.
- Replay.
- Disconnect.
- Reconnect.
- Error recovery.

Prevent duplicate delivery resolution and invalid scoring transitions.

---

# 31. SAVE SYSTEM

Persist:

- Player profile.
- Unlocked teams.
- Unlocked stadiums.
- Cosmetics.
- Achievements.
- Career progress.
- Tournament progress.
- Settings.
- High scores.
- Match statistics.

Implement:

- Save schema versioning.
- Migration support.
- Data validation.
- Corruption recovery.
- Graceful fallback when browser storage is unavailable.

Do not store secrets in client-side code.

Online accounts and cloud saves should be optional and independent of offline play.

---

# 32. PERFORMANCE OPTIMIZATION

The game must prioritize responsive gameplay.

Implement:

- Level-of-detail systems.
- Mesh instancing.
- Shared materials.
- Texture atlases.
- Compressed textures.
- Frustum culling.
- Object pooling.
- Efficient animation updates.
- Lazy asset loading.
- Modular asset bundles.
- Dynamic resolution scaling where useful.
- Adjustable shadow quality.
- Reduced particle density on low-end devices.
- Crowd rendering optimization.
- Adaptive graphics presets.

Graphics presets:

- Low.
- Medium.
- High.
- Ultra.

Performance goals:

- Target 60 FPS on capable desktop devices.
- Target stable 30 FPS or better on supported mobile devices.
- Minimize initial loading time.
- Load stadiums and teams on demand.
- Avoid unnecessary network requests.
- Monitor memory consumption.
- Dispose unused textures, meshes and scenes.

Establish actual asset and download budgets after measuring the target platform requirements and test devices.

Do not render thousands of independently animated spectator models.

---

# 33. PLATFORM INTEGRATION AND MONETIZATION

Create a platform adapter interface.

Support:

- Standalone web adapter.
- Poki adapter.
- CrazyGames adapter.

Integrate platform SDKs only according to their current official documentation and applicable agreements.

Support:

- Loading lifecycle events.
- Gameplay start and stop events.
- Commercial breaks where permitted.
- Optional rewarded advertisements where permitted.
- Platform-specific pause and resume behavior.

Never interrupt active batting, bowling or ball movement with advertisements.

Pause gameplay and audio correctly during advertisements.

Do not implement fake advertisements or assume that publishing acceptance is guaranteed.

---

# 34. ACCESSIBILITY

Implement:

- Adjustable music and sound volumes.
- Commentary subtitles where practical.
- High-contrast interface options.
- Color-independent team indicators.
- Adjustable camera shake.
- Reduced motion.
- Configurable controls.
- Timing assistance.
- Tutorial replay.
- Clear visual and audio feedback.
- Readable mobile text.
- Keyboard-accessible menus.

Do not rely exclusively on color to communicate timing quality or important match events.

---

# 35. SECURITY AND MULTIPLAYER FAIRNESS

For online features:

- Use authoritative server-side match validation.
- Validate client inputs.
- Prevent impossible player movement.
- Prevent impossible ball outcomes.
- Rate-limit network requests.
- Validate room access.
- Handle malformed messages.
- Protect account information.
- Avoid exposing credentials.
- Do not trust client-reported competitive scores.
- Implement reconnect and timeout behavior.

Collect only necessary player information.

Do not introduce unnecessary tracking or mandatory registration for offline gameplay.

---

# 36. QUALITY ASSURANCE

Write tests for:

- Batting timing calculations.
- Bowling accuracy.
- Ball trajectory.
- Boundary detection.
- Wicket detection.
- Run-outs.
- Strike rotation.
- Over completion.
- No-ball handling.
- Wide handling.
- Free-hit behavior.
- Innings transitions.
- Match result calculations.
- Tournament standings.
- Net run rate.
- Career progression.
- Save migrations.
- Ability activation.
- Ability cooldowns.
- Multiplayer synchronization.
- Pause and resume behavior.

Perform browser compatibility testing.

Test:

- Desktop keyboard and mouse.
- Mobile touch controls.
- Different screen resolutions.
- Low-performance devices.
- Background tab transitions.
- Interrupted network connections.
- Missing or failed asset loads.
- Long gameplay sessions.
- Repeated match restarts.

No milestone is complete until its acceptance tests pass.

---

# 37. DEVELOPMENT MILESTONES

## Phase 0: Architecture and Planning

Inspect the repository, establish technical architecture, identify dependencies, define interfaces, document risks and create the implementation roadmap.

## Phase 1: Core Engine

Implement rendering, scene management, input, asset loading, camera, basic stadium and debug tools.

## Phase 2: Batting and Physics

Implement delivery trajectories, batting input, timing, bat collision, shot outcomes and boundary detection.

## Phase 3: Bowling

Implement bowling controls, variations, aiming, timing and delivery simulation.

## Phase 4: Cricket Rules

Implement scoring, wickets, overs, innings, match lifecycle and results.

## Phase 5: Fielding and AI

Implement fielding movement, catches, throws, running, run-outs and opponent decision-making.

## Phase 6: Bird Character System

Implement reusable character rigs, species models, animations and player configuration.

## Phase 7: Complete Teams

Implement all twelve franchises, player rosters, uniforms, logos and statistics.

## Phase 8: Feather Power

Implement all twelve balanced signature abilities.

## Phase 9: Stadiums

Implement all eight stadiums, pitch conditions, crowd systems and lighting.

## Phase 10: Presentation

Implement complete UI, audio, commentary, replays, celebrations and sports broadcast cameras.

## Phase 11: Tournament Systems

Phase 11 implements the four modes in the Tournament Hub. Competition rules are versioned as `tournament-v1` and remain proposals under A3 and A5.

| Mode | Proposed playable configuration |
| --- | --- |
| Feather Premier League | Twelve franchises, a seeded single round robin with 66 games, top four into 1 vs 4 and 2 vs 3 semifinals, then a championship final. The home franchise supplies the venue. |
| Feather World Cup | Twelve franchises shuffled by seed into four groups of three, three fixtures per group. Two teams per group reach cross-group quarterfinals, then semifinals and final. The fixture seed selects a venue without considering home grounds. |
| Super Over | Select a franchise, opponent, opening pair, preferred bowler, venue, difficulty and Classic or Feather Power. The rules engine applies six legal balls and a two-wicket cap. Choose a tie or repeated Super Overs. |
| Six Challenge | Choose spin, pace, yorker, power hitting, precision or wind, with 6, 12 or 30 legal deliveries. A ten-wicket cap still applies. Runs include extras and come from the completed innings. Session bests use challenge version, ID, legal-ball limit, teams, venue, difficulty and playing rules. Retry uses the same seed. |

Both tournament presets default to two-over Quick Cricket at Normal difficulty and Classic rules. All supported match lengths and six difficulties are selectable. Policy data can specify one or two round-robin legs, group counts, qualification slots, venue selection and permitted points. Group points default to 2 for a win, 0 for a loss, 1 for a tie and 1 for an abandonment. Teams rank by points, net run rate and then seeded order. Group ties stand by default. Knockouts repeat the existing Super Over procedure until a winner. Every visible trophy reflects one final winner.

The Six Challenge changes the bowlers' chosen delivery templates, effort or formation and can change pitch or wind through the existing venue system. Neither the challenge nor Feather Power bypasses adjudication. Fielding, running, bowling and batting still follow Quick Match. AI fixtures use the same simulation, including ratings and difficulty.

Net run rate uses aggregate runs and legal balls. Count a team's entire allocated innings if all out, and its actual legal deliveries otherwise. Shorter presets use their own quotas. Include regulation innings of ties, exclude abandoned matches, and keep tie-break runs and wickets separate. Tournament player leaders aggregate regulation scoring and adjudicated fielding evidence, including only identified catchers and run-out actors. Dismissals and all averages use official scorecard denominators.

## Phase 12: Career and Progression

Career creates a separate player identity and a named slot in one franchise's starting XI. Keeper and bowling eligibility follow the existing lineup rules. The custom character uses the selected rig, name, jersey number, profile, grounded ratings and collision-neutral cosmetics. Captaincy is earned at stage five. Quick Match continues to use the original franchise roster outside career fixtures.

| Stage | XP threshold | Additional requirement | Eligible cosmetic reward |
| --- | ---: | --- | --- |
| Rookie | 0 | Sign for a franchise | Starting appearance |
| Rising Star | 16 | Pass batting training or score four career runs | Rookie player card |
| Professional | 38 | Complete a career match | Sunset jersey |
| Franchise Icon | 68 | Take a wicket or reach 12 career runs | Ember bat |
| Captain | 98 | Win a match and play two | Royal helmet and captaincy |
| Champion | 130 | Win a League or Cup title with a played fixture win | Trophy celebration |
| Feather Legend | 165 | Play three matches and pass training in two disciplines | Golden career trophy and Bird Legend |

A first training pass at a given difficulty earns 16 XP and 10 Plumes. Repeat passes grant 3 XP and 1 Plume. Each completed match grants 12 base XP plus runs, five per wicket, three per catch and twelve for a win, capped at 48. Tournament titles award 34 XP and 20 Plumes, stage completion grants 4 XP and 4 Plumes, and achievements grant 8 Plumes. These are A5 proposals. Training and matches improve individual existing ratings by one or two points up to 100. Simulation effects retain the bounded rating formulas.

Eleven training activities share batting and bowling drills or live cricket against AI. Training recognizes physical contact and timing, a ground boundary, a block, a six, landing error, swing or spin selection, a fair catch, a ground return, a manually completed run or a successful chase. Difficulty changes the delivery, target tolerance, opponent or required runs. Plumes unlock cosmetic slots, a career venue pass, a player card and trophy. Cosmetics change appearance only. Season and challenge journals, career achievements and records persist locally where storage is available.

## Phase 13: Local Multiplayer

Local Multiplayer creates a two-human Quick Match. The toss, two innings, chase, scorecard, highlights and winning margin follow MatchManager. Both players choose from twelve franchises, and can configure the format, venue, pitch, weather, profile and Classic or Feather Power. Neither human role uses the AI batter or bowler. The bowler's release window waits for the player at its late limit. Optional field assistance covers pursuit and positioning. Human players control catches, throws, runs and powers.

Shared keyboard accepts two sets of inputs at the same tick. Simultaneous commands use a deterministic order by action. The controller ignores duplicate edges until the key is released. Pass and play uses an opaque acknowledgment screen that freezes the delivery while the device changes hands. The bowler prepares and releases, then the batter operates the live shot. The fielding side gets the first fielding window. After 84 live ticks it passes to running, unless the players pass early. Either active player can then pass again. This proposed sequence preserves simulation time during physical handoff.

Local result presentation reuses the authoritative scorecards and Phase 10 replay infrastructure. A rematch resets controls and power meters. Reversed order uses an explicit agreement to let the other side bat first. Setup can swap ownership, change stadium or format and start a new toss. Local results are session-only and give no career or tournament rewards.

## Phase 14: Online Multiplayer

Implement authoritative servers, matchmaking, private rooms, synchronization and reconnection.

## Phase 15: Optimization

Optimize rendering, assets, memory, loading, input responsiveness and mobile performance.

Phase 15.1 adds an optional diagnostics recording and local JSON download for software regression and owner-assisted device testing. The 60 FPS capable-desktop and stable 30 FPS supported-mobile goals are assessed on agreed physical hardware. Graphics and network transport choices preserve the authoritative tick and match rules.

## Phase 16: Platform Integration

Implement applicable publishing SDKs, monetization adapters and release configurations.

## Phase 17: Final Quality Assurance

Perform comprehensive testing, balancing, accessibility checks, bug fixing and release preparation.

---

# 38. DEVELOPMENT DOCUMENTATION

Maintain the following files:

- AGENTS.md
- README.md
- docs/GAME_DESIGN.md
- docs/ARCHITECTURE.md
- docs/ROADMAP.md
- docs/PROGRESS.md
- docs/ASSET_MANIFEST.md
- docs/ASSET_LICENSES.md
- docs/TEST_PLAN.md
- docs/KNOWN_ISSUES.md
- docs/CHANGELOG.md
- docs/PERFORMANCE_REPORT.md
- docs/RELEASE_CHECKLIST.md

After every milestone, report:

1. Features implemented.
2. Files created.
3. Files modified.
4. Tests executed.
5. Actual test results.
6. Known issues.
7. Temporary assets.
8. Performance observations.
9. Remaining dependencies.
10. Recommended next milestone.

Do not claim successful implementation unless the relevant code exists and has been verified.

---

# 39. FINAL PRODUCT ACCEPTANCE CRITERIA

The completed game must include:

- Twelve playable bird franchises.
- At least 132 configured starting players.
- Eight professional cricket stadiums.
- Complete batting mechanics.
- Complete bowling mechanics.
- Intelligent fielding.
- Running between wickets.
- Cricket rules engine.
- Twelve signature abilities.
- Multiple match formats.
- Eight game modes.
- Career progression.
- Character customization.
- Tournament management.
- Commentary.
- Crowd reactions.
- Cinematic replays.
- Local multiplayer.
- Online multiplayer.
- Persistent progress.
- Responsive desktop and mobile controls.
- Adjustable graphics settings.
- Platform integration where approved.
- Automated tests.
- Complete development documentation.

The game must not contain misleading menus, broken buttons, inaccessible features or undocumented placeholders in its final release.

---

# 40. FIRST EXECUTION INSTRUCTION

Begin with Phase 0 only.

First inspect the current repository and existing files.

If the repository is empty, propose the initial project structure and dependency configuration.

Create:

- AGENTS.md
- README.md
- docs/GAME_DESIGN.md
- docs/ARCHITECTURE.md
- docs/ROADMAP.md
- docs/PROGRESS.md
- docs/TEST_PLAN.md
- docs/KNOWN_ISSUES.md
- docs/ASSET_MANIFEST.md

Define the complete technical architecture, gameplay systems, module interfaces, development milestones, acceptance criteria and testing strategy.

Identify any external assets, licenses, services or technical dependencies that require my approval.

Do not reduce the full game scope.

Do not attempt to implement every game mode simultaneously.

Do not proceed to Phase 1 until Phase 0 is complete and I approve the architecture.

The ultimate objective is to develop Feather Cricket into a distinctive, polished, commercially viable flagship game for Small Potato Studios.
