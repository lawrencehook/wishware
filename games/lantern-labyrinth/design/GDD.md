# The Hollow Bell

[Play](../index.html) · [Design board](index.html) · [Balance study](balance.md)

**Player promise** — Go underground to bring people home. Every expedition can make you more capable. Every major discovery changes what Bellwick can offer its people.

## Design pillars

| Experience | How the game earns it | Design test |
| --- | --- | --- |
| Belonging | Three neighbors notice the same rescue in different ways. | Can the player name someone worth returning to? |
| Curiosity | Fog hides unexplored passages. A scarf or a ledger gives the next descent meaning. | Does the player choose to investigate a side passage? |
| Mastery | Distinct enemy silhouettes, attack cues and hit feedback reward observation. | Can the player explain what to do differently next time? |
| Lasting growth | XP, upgrades and completed projects survive defeat. | Can the player point to a change after a failed run? |

## Storyboard

The times are design targets. Real sessions will vary.

| Time | Framing and action | Emotional turn | Evidence to seek |
| --- | --- | --- | --- |
| 30 seconds | The bell hangs over a teal gate. Kit stands just off the path. Talk or walk directly to the gate. | Concern becomes purpose. | The player can say why the square needs light and where the lanterns are. |
| 5 minutes | A Wanderer stands in front of the first door. Enter Pillar Hall, choose a path and find the far stairs or take coins back to Bram. | Tension gives way to agency. | The player understands the choice between pushing deeper and returning to improve. |
| 1 hour | Aim for Rowan’s rescue. Return to the square and hear how the miners changed the village. | Relief gives way to responsibility. | The player can explain why the market matters next. |
| 10 hours | **Future direction.** Choose a new village project, take a specialized build into a changed dungeon and bring back help. | Attachment grows into stewardship. | The player chooses a goal without needing a higher floor number as a prompt. |

## Loops and pacing

- **Seconds** — Read a silhouette, aim, act, read the result. Keep the center of the screen clear through every attack.
- **Minutes** — Scout a chamber, weigh a chest against an ambush, then press on or retreat. Give a quiet beat after danger so the player can inspect the map.
- **Expedition** — Earn XP and coins, return through arrival stairs, heal and improve at the Workshop. Defeat keeps progression and costs a quarter of coins, rounded up.
- **Campaign** — Reach a new depth, complete a civic project and return to changed dialogue. Every fifth floor opens a permanent Waygate destination. Deeper play continues after the four projects.

## Dungeon and encounter language

Gate Landing opens onto one clear sightline. A Wanderer appears before the first door on all 100 sampled starting floors. Beyond the door, Pillar Hall offers two ways to the Lower Gate. Six themed rooms change position as the plan rotates and mirrors. Chambers use geometry as a landmark, from the cross of Bell Chapel to the circular Old Cistern, the bunks of Miners’ Quarters and the columns of Iron Foundry. The Ore Gallery has broad ends and the Deep Vein follows irregular rock. Players can bypass any one of these six chambers on the way to the descent.

The guardian stops and signals a bell strike for 0.9 seconds. A player who sees the ring can step outside its 2.35-unit radius, use cover or land a headshot to interrupt. Body hits briefly slow the windup. Keep the ring readable from inside its radius, including with sound off. The first hit starts 450 ms of recovery. A lethal hit at full health leaves one health point. A directional arc identifies the source even when the attacker is out of view.

## Narrative bible

A flood cut Bellwick off from the trade road. Rowan, the player’s sister and village bell keeper, went below to rescue six miners. Two rings tell the player she is alive. The ending gives that signal a second meaning. There is room for everyone.

| Reach | Story payoff | Lasting benefit |
| ---: | --- | --- |
| 2 | Kit lights the square with recovered lanterns. | +10 maximum health |
| 5 | Rowan and Bram’s six apprentices return. The forge reopens. | +3 base damage |
| 10 | The first caravan brings food back to the market. | +25% coins from kills, rounded down per kill |
| 15 | Timber becomes beds for the new refuge. | +20 maximum health |

The highest floor reached determines project state. Entering that floor is sufficient. Do not require a turn-in, purchase or conversation. The Workshop works before the forge reopens.

**Voice direction.** Kit counts people and notices windows. Bram talks about hands, brass and the sound of work. Tansy measures the crisis in bowls of soup and beds. Let each character name one concrete consequence and offer one next action. Keep directions available in the map and journal for players who skip dialogue.

## Room memory and route choices

Use the chapel’s rose windows and the foundry’s furnaces as orientation cues. An Old Cistern spring heals up to 35% of maximum health once on that floor. It dims when spent and stays spent on return visits during the expedition. A full-health player can inspect it without using it. Watch for deliberate backtracking when players are low on health.

The scripted opening in `design/playthrough.js` walks the route, fights, returns for Kit’s reward and buys damage rank one. It passed seeds 0–29 with precise steering. Use it to detect broken progression. Measure human pacing separately in the Playtest tab.

## Combat choices

Offer a free choice of three disciplines at the start. A six-point cap across nine skills gives returning players a reason to experiment. Refunds in town cost nothing. Preserve existing XP as Mastery and test whether players can find the next rank without instruction.

The opening Wanderer teaches aim. Patrols at the junctions use crossfire and split approaches. A hunter aims its second throw at the new position while a sentinel threatens a return to the original spot. In the Chapel, watch for a decision to interrupt the caster or leave the violet circle. Ask which enemy the player chose to deal with first and why. Compare the first use of each ability in the Playtest tab against what players remember doing.

The five districts change the opening encounter. Across the first five floors, the landing leads toward Pillar Hall, the Old Cistern, Iron Foundry, Deep Vein and Bell Chapel in that order. The next five change that sequence. The journal gives context to each room even when it is revisited from a different direction.

## Art and sound

Use deep slate `#08141F` for calm UI surfaces, warm parchment `#FFF4D9` for text, brass `#EFC780` for objectives and teal `#8FE8CE` for travel and growth. Pair every color cue with a shape, label or motion. Keep the serif face for story and place names, the sans face for controls and numbers. A warm, open skyline makes the return home legible after the dungeon’s cool stone and narrow sight lines.

Frame the gate from spawn. Keep villagers beside paths and clear of service signs. Let amber light pick out doors. Use two bell strikes for the story signal and short distinct sounds for immediate feedback. Every required cue should survive muted audio and reduced motion.

## Playtest and roadmap

Start with five fresh-save players. Let them play without instructions. Record gate, first kill, level, purchase and floor 2 times, including missed events. Ask about goals before explaining the game. Treat the following thresholds as hypotheses.

1. **Clarity.** At 30 seconds, at least four players should identify the lanterns and floor 2. If they miss either, revise the HUD verb and Kit’s first line together.
2. **First encounter.** Aim for a first kill in 60 seconds. Measure time from the Waygate separately so a conversation with Kit does not mask trouble recognizing the first enemy.
3. **Agency.** By five minutes, at least three players should be able to find the Workshop or explain why they kept descending. Check the first purchase and first level separately.
4. **Belonging.** After the first project, ask what changed in town. If players only recall the stat bonus, prioritize a small celebration and a new gathering place.
5. **Later experiments.** Check whether a player can describe the bell strike after seeing it once. Watch whether players sidestep before a second hit. Ask why they chose to do a village favor or keep exploring. Change one variable per comparison. Keep the long-session storyboard provisional until repeat players describe what draws them back.

## Attention and stealth

Villagers work until the player comes within 3.1 world units outside. They return to work beyond 3.4 units to avoid rapid reversals. Talk with F inside 2.1 units, or 1.8 near shop entrances.

[Dungeon Trials](../dungeon-trials.html) runs 100 paired seeds on each opening floor. The [boss-free comparison](../dungeon-trials.html?boss=off) removes only the guardian after encounter placement. Both pilots still travel to the same exit. Use `node design/trial-report.js --check --no-boss` for the corresponding regression check. Removing `--no-boss` restores the guardian. Neither pilot carries purchases or levels from earlier floors.

Patrols can spot a projectile crossing their sightline. They need a separate clear view of the player before engaging. A posted squad can commit one volley, fissure or ember field at a time. The marked area is fixed at release, survives the attacker's death and warns for 1.15 seconds before its first impact. Move sideways and wait for the final pulse before returning. All arrows that land still deal damage.

Sight requires a clear line. Wanderers notice at 6.5 units, sentinels at 8, hunters at 9.6, moths at 10.4 and guardians at 11.2. Enemies that spot the player normally pursue for one extra tile (3.2 units). A direct hit, including a shot blocked by a ward, provokes the target at any distance. The target keeps pursuing while it can see the player. Breaking sight leaves a last known position for 2.5 seconds, then normal detection resumes. Test stealth by moving away under cover and watching where it searches.

## Contact sheet workflow

Start each new art direction with a contact sheet on the design board. Define one question for the batch, such as whether a player can recognize the inn from across the square. Explore distinct silhouettes, palettes, materials and movement at thumbnail size. Pair related views, such as the exterior of a building and its interior. Review them at the scale of play as well as enlarged.

Keep study IDs stable across revisions and give substantially different alternatives new IDs. Each study supplies an ID, name, tag, description and a Canvas draw function in 360 × 240 coordinates. Load the study script in concepts.html and register the sheet in concepts.js. Flag still collections so they draw only on demand. Include the new entries in tests/concepts.test.js and check thumbnails, detail views and export before review.

After review, build a playable graybox from shortlisted ideas. Record the study IDs, the observation to watch for and the outcome on the design board. Keep exploration assets out of the game bundle until they are used in play.

### Reviewing a sheet

Use the [contact sheets](concepts.html) to shortlist silhouettes and routes. Open a study and describe what worked in motion, how a player might respond, and what to change. Votes stay in the browser. Export review produces a Markdown file containing decisions and notes. For the next playtest, pair a creature with a map that supports its behavior, then try the same creature on a contrasting route. Look for a change in player choices before investing in finished art.

## Beyond the refuge

Floor 15 completes the village projects. Descent continues. Use later expeditions to rotate approved creatures, room shapes and materials in related groups. Introduce one unfamiliar rule in a quiet space before combining it with another threat. Keep the last 15 visited floors in memory. Returning to an older checkpoint generates a fresh layout and keeps the hero’s unlocks.

Bellwick’s meadow loop runs east between the houses and south past the square. Four animals respond to F at close range. Keep paths traversable at every stage of rebuilding. For small details, share existing geometry or particle layers, avoid additional shadow lights and hide distant animated companions.

## Multiplayer exploration · proposal

Try a private two-player expedition. Both players arrive in Bellwick and choose a floor together. One can draw a guardian away while the other follows the treasure route. Both get credit for the same chest. A fallen hero can be revived by a companion, and both confirm before descending. Keep solo play available without a connection.

Prototype the village first. Two browser clients join by code, see each other move and ring the same bell. Use the same geometry and collision rules on a small Node server. Render locally and interpolate remote motion. Then test one seeded room with one shared enemy, door, chest and exit. Split hero stats, inputs and cooldowns out of Run before synchronizing combat. The server resolves actions once and broadcasts results over WebSockets. Opening a journal cannot pause the other player's simulation.

Test simultaneous chest claims, a disconnect during descent, and rejoining a room with a changed door. Decide how progress transfers back into solo saves before expanding to longer runs. Measure whether players voluntarily coordinate or simply take separate routes.

## Monster approvals and model review

All 32 original monster concepts and the 21 original five-rank proposals are approved as design directions. Retain the original votes and notes as review history. Review new sculpts and combat behavior separately. The five shipped forms lead the [evolution matrix](concepts.html#evolution). Wanderer, Hunter, Sentinel, Cinder Moth and Exit guardian use the dungeon mesh builder at rank I. Cinder Moth is a casting variant of Hunter. All five ranks are playable. The other 32 families have their defining form at rank III. Campaign floors introduce them in order, with some encounters reserved for earlier creatures. The board describes the intended fiction. The warehouse lets you try the combat moves currently implemented.

Compare the face, three-quarter silhouette and back by dragging in the detail view. Check each new threat at thumbnail scale. A player should recognize the warning pose before reading the name. The game samples the same animation functions using lighter geometry and one skinned mesh per advanced form. Check its cost against the dungeon benchmarks.

## Developer warehouse

[Enter the warehouse](../?warehouse) from the title screen or the south meadow. All 185 forms share the hall. Select any portrait to stand in front of its pad or walk straight in with WASD. The practice hero is isolated from your campaign. The [evolution matrix](concepts.html#evolution) also links each card to its pad.

| Control | Action |
| --- | --- |
| B | Browse all monsters |
| P | Adjust abilities and movement |
| [ and ] | Cycle families |
| 1–5 | Walk up to a rank of the selected family |
| G | Duel the monster under the crosshair or return it to its pad |
| H | Reset the entire hall |
| M | See the course, slalom, targets and exit |

The combat readout totals hit damage before overkill, hits, critical hits and health lost before auto-heal. Teal warnings can be jumped. Leave a marked lane or filled area before impact. A ring with a second fixed boundary leaves a safe center. Interrupt committed elite attacks with a headshot or Chime. Run `node design/warehouse-atlas.js` after changing a sculpt to refresh the portraits and the single draw for distant exhibits.

## Development laboratory

Start at [Overview](../overview.html). The [progress tracker](../roadmap.html) groups work by milestone, priority and current state. Update roadmap.js as work changes. Individual animation, art and playtest items live in review-board.js and the [review queue](../dashboard.html). Both pages are read-only. Feedback stays in chat.

[Ranger Studio](../ranger-studio.html) compares five specialists with the fixed Ranger across one family's five evolutions. The accessory and attribute focus affect all specialists. A cell links to a representative seeded duel. [Progression](../progression.html) separates the live skill tree from the proposed reward schedule. The specialist equipment does not transfer to a campaign save.

## Dungeon layout rotation

The first ten floors use Twin Moons, The Drowned Harp, Nautilus Keep, Antler Wood, The Unblinking Eye, The Glass Kite, Moonflower Chapel, Barrows of the Herd, Halo of Embers and Crown of Thorns. Each new circuit shifts the ordering by three. These are spatial adaptations of the map studies. Their individual environmental puzzles remain design proposals.

[Compare the first five floors](../opening.html#compare). The upper studies are the original concepts. The lower maps use the actual walkable boundaries and two-chest route, oriented for comparison. Hide the concepts for game orientation. Play floor starts a temporary hero and leaves campaign data alone.

Floors 1–5 use the vector paths and circles in the layout contact sheet. The game widens narrow shortcuts and traces the union of the paths for walls, collision and the overhead view. It samples a navigation grid inside the outlines for pathfinding, doors and encounter placement.

On deeper floors the procedural generator traces boundaries with walkable terrain on the right, relaxes corners and subdivides each edge twice. The resulting closed contours drive the stone geometry, movement, arrow impacts and map silhouettes. Verify cell centers, paths between neighbors, narrow cover, door transitions and spray placement when changing this geometry.

## Bellwick Cup

[Watch the arena](../arena.html). The opening draw uses seed 9 with eight rank III forms. Later cups rotate the roster. New event also supports a single-rank 37-family draw, all 185 forms, an exhibition, a five-rank free-for-all or eight random rivals. Qualifiers give byes to fill the next power-of-two round. Each bout resets health. Open panels pause playback. Replay completed bouts in Bracket or Rankings and choose Return to event to pick up the original fight.

### Balance pass

1. In Rankings, compare evolution and archetype results under By group. The worker runs one fight per unordered pair on seed 19. Elo depends on match order. Check the win rate alongside it.
2. Select a monster, inspect its ability use and hit rates, and watch several wins and losses. Check whether the opponent can read the attack and respond before it lands. Use quarter speed, overhead camera and Fight stats to inspect contact, damage and recovery.
3. Edit shared attack geometry, movement and rank sequences in patterns.js. Arena-specific targeting, status effects, damage and tactical decisions live in arena-sim.js. Changes to those rules require a separate decision about how they should affect the player in the dungeon.
4. Reload the arena and rerun Rankings against the same schedule. Check representative cases across more seeds before concluding a counter is reliable. A single cup win measures one path through a bracket.
5. Run the arena tests and check a live dungeon encounter when changing shared patterns. Keep the worker and visible fights on the same fixed simulation step.

At 45 simulated seconds the judges prefer the highest remaining health fraction, then damage dealt, with a seeded tiebreaker. Arena events live in the current tab and do not change dungeon saves.


### Primary families and team trials

The first ten primaries are Reed Choir, Mourning Fan, Hearth Bat, Rust Kite, Ribbon Eel, Thornhart, Sentinel, Rushwick, Tin Procession and Bog Stilts. The arena uses a complete ten-family selection from the [contact sheet](../primaries.html) when available and defaults to this list. [Primary 5v5](../arena.html?primaryBattle) reshuffles their rank III forms between matches. Sentinel appears as Keystone at rank III.

[Team battles](../arena.html?teams=3v3) use same-side healing and wards, coordinated target selection and control effects. Choose teams in New event to hold the lineup fixed. Compare formats runs the full duel schedule and equal-slot samples in separate workers, one worker at a time. Run `node design/arena-benchmark.js` from the game directory to repeat the standard schedules headlessly. Seed 19 keeps the draw stable. Each sampled format scores 100 appearances per form. The last block credits only the remaining slots. In 1v3 one rotating mob slot is scored per elite appearance. Team Elo uses the two pre-fight team means and a common update for every member of a side. Elite and Mob have separate standings for the two sides of 1v3. The elite has 3× HP and 2.25× damage. Compare within-format positions and win rates when evaluating changes.

Partner lift is descriptive. The swap test repeats 100 lineups with a single substitution under the same seeds. Compare the number of wins gained and lost, then review examples before deciding what to tune.

[The Bellwick Ranger](../arena.html?hero) is a 100 HP arena proxy for a player. It kites, dodges, fires volleys, sweeps at close range and pulses when surrounded. The trial uses an open arena and simplified attacks. Validate interesting results against actual dungeon collision, projectile travel and human decisions. Mob trials rotates every trio from the primary ten through 100 seeds per rank, rotating all six starting orders. Use Show close fights first to find encounters with a range of outcomes.


### Development dashboard and review protocol

Use the [dashboard](../dashboard.html) as the review entry point. Work status and acceptance questions live in review-board.js. Keep each item small enough to decide in one preview. Include the exact life stage, clip, or battle scenario in its link. The dashboard is read-only. Collect decisions and notes in the development chat, update the board from that feedback, and refresh it after changes.

Use [Monster Studio](../studio.html) for motion, recorded sound cues, combat and field notes. The frog animation set supports idle, breath, spring, throat call, tongue, recoil and knockout. The sound palette uses [field recording excerpts](../assets/fen.md). Match sound changes to clip phases, test the mix with overlapping abilities and keep the individual cues auditionable.

For current frog behavior benchmarks run `node design/frog-benchmark.js`. Studio and CLI use the same 100 solo and 100 team trials per stage and policy. Recheck player-facing changes in the dungeon, where the attack sequence, telegraphs and collision-limited pull are shared but the arena policy selector is absent.


### Ranger counterplay

[Matchups](../matchups.html) runs 100 seeded duels per kit and evolution. A score is the Ranger's win percentage, including decisions. Each cell replays a median-duration win or, if none, the loss with the least monster HP remaining. The original Ranger remains the control. The kits are arena prototypes and do not consume dungeon saves.

Keep skills independent of family identity. Express vulnerabilities through combat events such as a marked lane, a dash landing, or an active ward. Equipment can respond to those events across the whole roster. Give each kit a cost and a way for the opponent to respond. Avoid checks for which specific opponent is present.

Review forms where the baseline wins at most 10 times and a kit wins at least 60 as potential soft gates. Check whether another build reverses the advantage elsewhere. Inspect fights across adjacent evolutions before treating a change in win rate as an unlock requirement. When both sides change, measure the original matchup and each side's change separately before testing the combination.

