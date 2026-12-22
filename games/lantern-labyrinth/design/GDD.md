# The Hollow Bell

[Play](../index.html) · [Design board](index.html) · [Balance study](balance.md)

**Player promise** — Go below the dry well to recover lost inventions. Decide how Bellwick will use them, then walk through the village you are building.

## Design pillars

| Experience | How the game earns it | Design test |
| --- | --- | --- |
| Belonging | Kit, Bram and Tansy react to the most recent investment. Rowan joins them after her rescue. | Can the player name someone worth returning to? |
| Curiosity | Fog hides unexplored passages. A scarf or a ledger gives the next descent meaning. | Does the player choose to investigate a side passage? |
| Mastery | Distinct enemy silhouettes, attack cues and hit feedback reward observation. | Can the player explain what to do differently next time? |
| Lasting growth | XP, upgrades and completed projects survive defeat. | Can the player point to a change after a failed run? |

## Storyboard

The times are design targets. Real sessions will vary.

| Time | Framing and action | Emotional turn | Evidence to seek |
| --- | --- | --- | --- |
| 30 seconds | The bell hangs over a teal gate. Kit stands just off the path. Talk or walk directly to the gate. | Concern becomes purpose. | The player can name the pump, why Bellwick needs it and where to go. |
| 5 minutes | Survive a lookout and a charge. Follow a treasure trail, recover the pump, then choose between the way home and a deeper floor. | Tension gives way to agency. | The player understands the choice between pushing deeper and returning to improve. |
| 1 hour | Compare an orchard with barley terraces. Visit a project, hear a neighbor react and discover a family mark under the bell. | Relief gives way to responsibility. | The player can explain why the market matters next. |
| 10 hours | **Future direction.** Take a specialized build beyond the refuge and decide whether to follow the people who left the buried city. | Attachment grows into stewardship. | The player chooses a goal without needing a higher floor number as a prompt. |

## Loops and pacing

- **Seconds** — Read a silhouette, aim, act, read the result. Keep the center of the screen clear through every attack.
- **Minutes** — Scout a chamber, weigh a chest against an ambush, then press on or retreat. Give a quiet beat after danger so the player can inspect the map.
- **Expedition** — Recover one invention per opening floor. Return through the arrival stairs, choose its use, visit the work and pack a provision. Defeat costs a quarter of coins, rounded up. Finds survive.
- **Campaign** — Five choices shape Bellwick alongside four automatic depth milestones. Every fifth floor opens a permanent Waygate destination. Voluntary returns also preserve that floor for this expedition.

## Dungeon and encounter language

Gate Landing opens onto one clear sightline. A Wanderer appears before the first door on all 100 sampled starting floors. Beyond the door, Pillar Hall offers two ways to the Lower Gate. Six themed rooms change position as the plan rotates and mirrors. Chambers use geometry as a landmark, from the cross of Bell Chapel to the circular Old Cistern, the bunks of Miners’ Quarters and the columns of Iron Foundry. The Ore Gallery has broad ends and the Deep Vein follows irregular rock. Players can bypass any one of these six chambers on the way to the descent.

The guardian stops and signals a bell strike for 0.9 seconds. A player who sees the ring can step outside its 2.35-unit radius, use cover or land a headshot to interrupt. Body hits briefly slow the windup. Keep the ring readable from inside its radius, including with sound off. The first hit starts 450 ms of recovery. A lethal hit at full health leaves one health point. A directional arc identifies the source even when the attacker is out of view.

### Input and frame timing

* With motion reduced and sound muted, look for the direction and action below the goal. A diamond beside Sweep or Chime means the target is in range. Hold Fire and slide to aim on touch. Releasing the stick should leave the bow held.
* Switch the journal between Nearby and Whole floor. Both must show only explored rooms, except for an intentionally enabled guide. A smaller viewport opens the closer view first.
* [Frame timing](../performance.html) follows the restored inn and the floor 3 den. Run in a foreground tab. Compare 100 measured frame intervals after the same 12 warmup frames at one size and graphics setting. The draw timer can include driver waits. Use a browser profile for attribution.
* [Report freshness](../reports.html) checks the code and saved experiment outputs. Run `node design/report-check.js` before trusting comparisons and `node design/report-check.js --verify` to regenerate in scratch space and compare. Missing evidence stays pending.

## Narrative bible

Bellwick’s well runs dry. Under it lies a city whose map shows streets the village has yet to build. Rowan, the player’s sister, returns with six miners on floor 5. The longer mystery is why most of the buried kingdom chose to leave and why your family stayed. The journal raises the final question on floor 15. Complete all eight works, then face the well and press F to leave a memory in the bell. Choose among eight moments from your village. You can see both futures and return to play. Neither vision closes the campaign or changes your save.

### What a find changes

Claiming treasure or defeating the guardian earns the current floor’s invention. Starting an ambush earns nothing until the guards are defeated and the chest is claimed. The notebook (H) shows both uses and forecasts one month before a choice is committed in town. M opens the larger journal and map. A built site can also be inspected in person with F.

| Floor | Invention | First use | Second use |
| ---: | --- | --- | --- |
| 1 | Brass pump | A cistern for families and droughts | A mill for bread and trade |
| 2 | Copper screw | Barley and food relief | An orchard for export |
| 3 | Weaver’s loom | A workshop paying dividends | A guild lowering cloth costs |
| 4 | Keystone | A free public bridge | A toll crossing |
| 5 | Bell seal | Records hall | River ward |

The project result shows actual residents, employment and daily output after a month. The comparison uses a forecast for the same 30 days with no new work. This distinguishes population growth already under way from the effect of the vote. Open the current ledger to examine the remaining indicators.

Each work advances the market by 30 days and funds one free provision. Carry one at a time. C uses a spring flask for up to 25 HP or a return thread to reach the current floor’s arrival stairs. The striped section of the health bar previews the amount a flask can restore. The [listening sheet](../voices.html#supplies) plays the two recordings for each item. Refill prices follow bread and cloth. Nothing runs on the wall clock while the tab is closed. The save records the order of the work, so a reload reconstructs the same results. Old saves receive unspent finds for floors already cleared.

Play the [first chest](../?opening=1&moment=treasure#playtest), [first homecoming](../?homecoming=1#playtest) or [built village](../?homecoming=5&built=01011#playtest). All three leave normal progress untouched. [Village decisions](../heritage-trials.html) tests one switch at a time against 100 matched villages. The campaign comparison builds in floor order. Its first seed reproduces those in-game previews. A different construction order can yield different results.

[Try my plans](../?tour=mine#playtest) opens a temporary copy of Bellwick from the current browser. This preserves construction order, the month the upstairs room changed hands and the Ranger’s equipment. A project in the copy has no effect on normal play or the first-visit study. Overview offers an example town until the first find. Its four floor rewards happen automatically and are counted separately from funded works.

[Keepsakes](../?moment=market&marks=1#playtest) let the Ranger decide how a villager remembers an expedition. Find the dawn ticket on floor 6 and the height marks on floor 13. In Bellwick, H opens a free preview of both designs. Confirm a choice to place it in the world. The ticket stays with Bram at the forge. Ada takes her carving from the apple stall to her bed when the refuge opens on floor 15. The keepsakes are independent of the construction budget and calendar.

### Follow the work

Choose the [mill](../?homecoming=1&built=1#playtest) or the [cistern](../?homecoming=1&built=0#playtest). Watch Kit and Tansy from a few steps back. Talk on the way out and on the way home. A pending reward keeps its recipient close to the familiar handoff point.

A pair of lamps and cart tracks mark a return lift beyond the north chest on floor 1, the south bend on floor 2 and the east bend on floor 3. Read the plate and use F or tap again after pursuit ends. The lift takes you to the arrival stairs. The journal keeps the inscription for that expedition. [Try the lamp](../?opening=1&moment=lift#playtest) or run `node tests/lift-routes.js` for 100 routed trials per floor. A routed pilot measures access. Human playtests measure whether the clue is noticeable.

Listen for a [kingfisher at the northern spillway](../?opening=1&moment=kingfisher#playtest). Press F beside the ring or the brass treadle to lift the grate. The bird can leave through a vent while the Ranger walks on. On the same expedition, whistle to Pip at the well in Bellwick and listen for a second reply. The [well preview](../?moment=well&bird=1#playtest) starts after the rescue.

After the Yard vote, [the spare room](economy-experiments.md#the-spare-room) can house Wren’s family or hold a private oven or kiln. The [room study](../economy.html?study=room&built=10001&yard=bakery&votes=01) compares the same 100 weather histories and lets you board the late ferry under each choice. Check the bread stores and the number of bakers who can leave work.

The [economy experiments](economy-experiments.md) follow pay, bread, private profits and taxes across matched weather. These are independent experiments. The Ranger’s coin purse and the five restoration choices only change through gameplay.

### Playable checks

* [First expedition](../heritage-trials.html#return-trip) compares the closest chest, the guarded chest and the guardian. Each route has a new Ranger and a bow-only pilot on the same 100 maps. One 180-second limit covers the trip out and back. A death after the find preserves it and costs a quarter of the coins, rounded up. A live return preserves the exact floor for this expedition. Take over in the preview to commission a project and pack a provision.
* Choose **Jog home** in H when carrying a discovery. Steer forward along the teal marks. Jogging builds after 1.5 seconds on clear ground and stops for threats, doors, turns and stairs. Choose **Trace a trail home** to walk. [The matched comparison](../heritage-trials.html?pace=jog#return-trip) measures the trip back from the moment of discovery. Saved time includes only pairs that made it home alive both ways. A pace change can alter when the Ranger meets a patrol.
* [West bridge](../?opening=1&moment=bridge#playtest) shows the patrols around the buried pump line. [Two-chest trials](../dungeon-trials.html#detours) keep health, doors, inventory and enemies across all three legs. The finish is the first legal descent within three metres of the stairs. Test with and without the guardian. [The second set](../dungeon-trials.html?bank=check#detours) uses seeds 100–199. Keep these separate from the 100 maps used for tuning.
* [Bronze Toll](../?opening=5&moment=bell#playtest) marks the position of the Ranger for 1.35 seconds on first sight. Step out, break sight, land a headshot or Longbow hit, or cast Chime. The family emblem and six miners’ lights appear after a guardian defeat or two chests. Opening the stairs with two chests leaves the keeper alive.
* [Five first visits](index.html#test) keeps five optional 30-minute observations in this browser. Each numbered row records only first milestone times. Use one fresh player per row. Watch for hesitation, detours and reasons to come home. A missing milestone might mean the playtest ended early. Ordinary play and developer shortcuts leave the rows untouched.

Refresh the paired route snapshots with `node design/homecoming-report.js` and `node design/detour-report.js --save`. Run `node design/trial-report.js --check` and `node design/trial-report.js --check --no-boss` separately to check the direct route. Refresh the Overview and decision replays with `node design/dungeon-report.js`, `node design/campaign-report.js`, `node design/decision-report.js`, then `node design/decision-moments.js`. All commands run from the game directory.

### Automatic milestones

| Reach | Story payoff | Lasting benefit |
| ---: | --- | --- |
| 2 | Kit lights the square with recovered lanterns. | +10 maximum health |
| 5 | Rowan and Bram’s six apprentices return. The forge reopens. | +3 base damage |
| 10 | The first caravan brings food back to the market. | +25% coins from kills, rounded down per kill |
| 15 | Timber becomes beds for the new refuge. | +20 maximum health |

The highest floor reached determines these four bonuses. The Workshop works before the forge reopens. Spending an invention never consumes a milestone.

**Voice direction.** Kit counts people and notices windows. Bram talks about hands, brass and the sound of work. Tansy measures the crisis in bowls of soup and beds. Let each character name one concrete consequence and offer one next action. Keep directions available in the map and journal for players who skip dialogue.

## Room memory and route choices

Use the chapel’s rose windows and the foundry’s furnaces as orientation cues. An Old Cistern spring heals up to 35% of maximum health once on that floor. It dims when spent and stays spent on return visits during the expedition. A full-health player can inspect it without using it. Watch for deliberate backtracking when players are low on health.

The scripted opening in `design/playthrough.js` walks the route, fights, returns for Kit’s reward and buys damage rank one. It passed seeds 0–29 with precise steering. Use it to detect broken progression. Measure human pacing separately in the Playtest tab.

## Combat choices

Offer a free choice of three disciplines at the start. A six-point cap across nine skills gives returning players a reason to experiment. Refunds in town cost nothing. Preserve existing XP as Mastery and test whether players can find the next rank without instruction.

The opening Wanderer teaches aim. Patrols at the junctions use crossfire and split approaches. A hunter aims its second throw at the new position while a sentinel threatens a return to the original spot. In the Chapel, watch for a decision to interrupt the caster or leave the violet circle. Ask which enemy the player chose to deal with first and why. Compare the first use of each ability in the Playtest tab against what players remember doing.

The five districts change the opening encounter. Across the first five floors, the landing leads toward Pillar Hall, the Old Cistern, Iron Foundry, Deep Vein and Bell Chapel in that order. The next five change that sequence. The journal gives context to each room even when it is revisited from a different direction.

Use M in Bellwick to pin a stop before leaving. A pin follows a resident on an errand or points to a building’s service entrance. It never spends coins. After finding a relic, P also offers a Workshop pin in town. The first chest shows the cost of its automatic choice. Later relics stay in your pack until equipped. In a narrow window the Skills panel compares one available or upcoming rank per discipline. Choose **View all ranks** for the full paths.

### Field drills

In the [Warden exercise](../?drill=mirror#playtest), borrow the mirror for one Hunter throw. R replaces Chime with a 0.68 second guard. Keep the source of the line within 60° of the way you face. The shield catches one line and cannot block a ground spell. Hold J or left click during the catch for a shorter draw. Aim, speed and damage still belong to an ordinary arrow. Continue with Chime to leave the shield behind.

The [fourteen practice cards](../jumps.html#drills) begin at an actual decision in a population replay. The camera frames the danger once. The monsters, weapons, wounds, cooldowns and incoming arrows are the ones from the campaign. **Again** rewinds that state and replays the same sequence of combat rolls. **Keep playing** continues the fight, including any damage and spent abilities. Both options leave the saved Ranger and observation log untouched.

| Floor | Moment | Try |
|---:|---|---|
| 1 | [Three strikes](../?drill=fissure#playtest) | Cross the lane and stay out. Compare that with Chime. |
| 1 | [Stone burst](../?drill=burst#playtest) | Step left and wait out both shocks, duck behind the door or jump the second, low shock. |
| 2 | [Thorn knot](../?drill=knot#playtest) | Sweep close to the stair. |
| 3 | [Silent bell](../?drill=chime#playtest) | Ring Chime in range. |
| 4 | [Hook throw](../?drill=hook#playtest) | Sidestep the Hunter’s reply. Compare the [Warden’s return shot](../?drill=mirror#playtest). |
| 5 | [Bronze Toll](../?drill=echo#playtest) | Cast Chime before the echo strikes. |
| 5 | [Six brass tags](../?drill=refrain#playtest) | Step inside the bronze band and get close enough to Sweep. |
| 6 | [Reed song](../?drill=note#playtest) | Back out of the doorway. |
| 7 | [Soulfire](../?drill=soulfire#playtest) | Dispel the first pulse before the fire attaches. |
| 8 | [The listening den](../?drill=den#playtest) | Switch to a fan and hit two mice with different arrows in one release. [Start outside the door](../?approach=den#playtest) to hear the first call. |
| 9 | [Briars](../?drill=briars#playtest) | Sweep before the thorns grip you. |
| 10 | [Silk crossing](../?drill=silk#playtest) | Leave both lanes, jump on the cue or cut both casts with one Fan. |
| 12 | [A bell and a moth](../?drill=fault#playtest) | Interrupt Fault with a Longbow shot at the guardian, aim a Fan at the moth or retreat left behind the arch. |
| 14 | [The first spark](../?drill=wick#playtest) | A hit on the pink ears interrupts the call. Keep playing to catch a reply. |

The guardian on [floor 1](../?opening=1&moment=drum#playtest) watches the far bank. The drum blocks sight, arrows and the echo itself. Both paths around it are open. The gauge remembers whether Bellwick built the [cistern](../?opening=1&moment=drum&restored=1#playtest) or [mill](../?opening=1&moment=drum&restored=mill#playtest).

On floor 5, Bronze Toll draws an amber band from 2.7 to 6.6 metres after the first echo, once a third of its health is gone. It takes 1.55 seconds to strike. Run `node design/refrain-study.js` to compare ten responses on the same 100 marked Rangers. Starts outside the band are excluded. Ending the fight or opening the second chest ends the warning immediately.

Threadlings on floor 10 occupy existing hunter slots. The low strands point at the position where the Ranger entered. They stay in place while each spider prepares to strike. The warning pose, floor line, sound and timing cue describe the same cast. Interrupting one spider leaves the partner free to finish.

Run `node design/practice-scan.js` after a rules change. It checks which of 100 Rangers actually encounter each opening. Use `--samples` for exact takeover links. Eligibility measures the frequency of finding a suitable starting point. Test the actual response separately with `node tests/field-drills.test.js`.

After the eighth council vote, open the final project from H to help [the late ferry](../jumps.html#ferry). Whole days of bread on hand release bakers from kitchen duty. At the fair, tea sellers take one of the errands. The lanterns and dispatches belong to this visit and leave the saved council decisions intact.

## Art and sound

Compare the [four field bows at full draw](../lighting.html?study=bows#aim). The shaft runs above the leather glove and meets the same brass rest in portrait and landscape. Each string half stays 62 cm long. Wood grain and stitching share a pigment map that moves with the equipment. Each arrow in flight uses one pooled mesh.

The [gallery study](../lighting.html?study=stone#door1) compares the earlier doors with painted oak, copper fittings and a leaded fanlight. On the first three floors a tree, a water wheel and a moth mark the passage. Each floor shares one door painting and one mesh for the glass.

[Veilstone](../lighting.html?study=stone#veil) pairs quartz seams and antler reliefs with pointed arches. [The Bell Deep](../lighting.html?study=stone#foundry) uses green casting moulds and flared brass bells. The five masonry sets follow the district palette on subsequent floors. Each texture caches one image per district and restores its original pixels in town. High timbers stop at the first actual wall, with ceiling hangers over passages. The first five floors also use a single visible arch batch.

[Incoming charge](../lighting.html?study=stone#charge) shows a committed attack. The two dark edges mark its width and the barbs point in the direction of travel. They brighten during the windup. Silk and sling keep their own symbols between the edges.

Attack marks use a single ground surface. A branching crack marks Fissure, arrowheads mark Volley and a vine ring marks Briars. A moving stroke times the next pulse. With reduced motion enabled, the mark stays fixed and brightens as the deadline approaches.

Use deep slate `#08141F` for calm UI surfaces, warm parchment `#FFF4D9` for text, brass `#EFC780` for objectives and teal `#8FE8CE` for travel and growth. Pair every color cue with a shape, label or motion. Keep the serif face for story and place names, the sans face for controls and numbers. A warm, open skyline makes the return home legible after the dungeon’s cool stone and narrow sight lines.

Frame the gate from spawn. Keep villagers beside paths and clear of service signs. Let amber light pick out doors. Use two bell strikes for the story signal and short distinct sounds for immediate feedback. Every required cue should survive muted audio and reduced motion.

## Playtest and roadmap

Start with five fresh-save players. Let them play without instructions. Use the [timed opening](../#playtest) and [playtest log](index.html#test). Record entry, first kill, discovery, return, first investment and provision, including missed steps. Each new timed run replaces the previous local log. Ask about goals before explaining the game. Treat the following thresholds as hypotheses.

1. **Clarity.** At 30 seconds, at least four players should identify the pump and the Waygate. If they miss either, revise the HUD verb and Kit’s first line together.
2. **First encounter.** Aim for a first kill in 60 seconds. Measure time from the Waygate separately so a conversation with Kit does not mask trouble recognizing the first enemy.
3. **Agency.** By five minutes, at least three players should be able to find the Workshop or explain why they kept descending. Check the first purchase and first level separately.
4. **Belonging.** After the first investment, ask what changed in town, who benefited and what the other plan might have done.
5. **Later experiments.** Check whether a player can describe the bell strike after seeing it once. Watch whether players sidestep before a second hit. Ask why they chose to do a village favor or keep exploring. Change one variable per comparison. Keep the long-session storyboard provisional until repeat players describe what draws them back.

### How to compare improvements

* [Camera limits](../dungeon-trials.html#sight) replay each of 100 opening seeds on floors 1–3 under four aiming policies. The reference can aim along any unobstructed line. Turn limit caps yaw and pitch at the keyboard rates of 1.8 and 0.82 radians per second. Wide and portrait use the actual horizontal field of view at 16:9 and 390:844. The game keeps a 68° vertical lens in landscape. Tall displays widen to a 44° horizontal view, capped at 86° vertically. A sliver of a visible body suffices. A hit or windup can turn the camera toward one of eight bearings. The bow waits for alignment. Route planning, avoidance and the timing of radial counters remain automated. These are sensitivity checks. Human aiming difficulty needs separate playtests.

The [ranked catalogue](../roadmap.html?view=priorities) weighs player impact, how often a problem appears, what depends on it and relative effort. Open a row’s title to try its check. A review label means the build is available to play. It takes observation to establish that a new player understands or enjoys it.

* **Decision tests.** Hold the population and seeds constant. Compare arrival at floor 15, deathless arrivals and total deaths. Stairs-only restrictions preserve the required action but withhold it in combat. The [arrow experiment](../decisions.html#arrow-study) gives all 100 profiles Multishot on floor 2 and changes only the firing mode. The purchase test still uses the ordinary shop.
* **Counter cues.** Run `node tests/combat-coach-trials.js` for 100 trials per playstyle. Check the promised effect with a real cast and measure how long the player has to respond. Observe players with sound off before changing the warning window.
* **Route cost.** Run `node design/trail-report.js` for a 100-map CPU benchmark covering route requests, looking around and changing cells. Compare the 95th percentile and minimap paint calls. Profile the browser separately for frame pacing.

## Attention and stealth

Villagers work until the player comes within 3.1 world units outside. They return to work beyond 3.4 units to avoid rapid reversals. Talk with F inside 2.1 units, or 1.8 near shop entrances.

[Encounter pacing](../dungeon-trials.html#pace) measures movement between contacts. A quiet interval starts when the pilot advances along its route without a visible target in range, an attack warning or an evasive action. The timeline highlights walks of five seconds or more. Compare the mean longest interval, total quiet seconds and count of clears with a gap of eight seconds or longer. Include only clears in those averages so early deaths cannot make the floor look faster. Hover or focus a seed to inspect even a failed run. A human may notice enemies at a different distance or take a side path.

Before the Twin Moons bridge patrols, 96 of 98 active Ranger clears on seeds 00–99 had an eight-second gap. The mean longest gap was 10.11 seconds and mean quiet travel was 37.8 seconds. The opening floor uses two roaming slots for short patrols across the bridges and keeps the chamber squads intact.

[Dungeon Trials](../dungeon-trials.html) runs 100 paired seeds on each opening floor. The [boss-free comparison](../dungeon-trials.html?boss=off) removes only the guardian after encounter placement. Both pilots still travel to the same exit. Use `node design/trial-report.js --check --no-boss` for the corresponding regression check. Removing `--no-boss` restores the guardian. Neither pilot carries purchases or levels from earlier floors.

On the opening floors an alert fighter watching the bow rise can commit to a sidestep after 190–310 ms. It picks a side before release and cannot correct for the flight of the arrow. Patrols can spot a projectile crossing their sightline. They need a separate clear view of the player before engaging. A posted squad can commit one volley, fissure or ember field at a time. The marked area is fixed at release, survives the attacker's death and warns for 1.15 seconds before its first impact. Move sideways and wait for the final pulse before returning. All arrows that land still deal damage.

Sight requires a clear line. Wanderers notice at 6.5 units, sentinels at 8, hunters at 9.6, moths at 10.4 and guardians at 11.2. Enemies that spot the player normally pursue for one extra tile (3.2 units). A direct hit, including a shot blocked by a ward, provokes the target at any distance. The target keeps pursuing while it can see the player. Breaking sight leaves a last known position for 2.5 seconds, then normal detection resumes. Test stealth by moving away under cover and watching where it searches.

## Contact sheet workflow

Start each new art direction with a contact sheet on the design board. Define one question for the batch, such as whether a player can recognize the inn from across the square. Explore distinct silhouettes, palettes, materials and movement at thumbnail size. Pair related views, such as the exterior of a building and its interior. Review them at the scale of play as well as enlarged.

Keep study IDs stable across revisions and give substantially different alternatives new IDs. Each study supplies an ID, name, tag, description and a Canvas draw function in 360 × 240 coordinates. Load the study script in concepts.html and register the sheet in concepts.js. Flag still collections so they draw only on demand. Include the new entries in tests/concepts.test.js and check thumbnails, detail views and export before review.

After review, build a playable graybox from shortlisted ideas. Record the study IDs, the observation to watch for and the outcome on the design board. Keep exploration assets out of the game bundle until they are used in play.

### Reviewing a sheet

Use the [contact sheets](concepts.html) to shortlist silhouettes and routes. Open a study and describe what worked in motion, how a player might respond, and what to change. Votes stay in the browser. Export review produces a Markdown file containing decisions and notes. For the next playtest, pair a creature with a map that supports its behavior, then try the same creature on a contrasting route. Look for a change in player choices before investing in finished art.

## Beyond the refuge

Floor 15 opens the council after five founding projects. Survey two different floors in each district on floors 16–30 to commission up to three more works. Visit [the well after the eighth](.././?district=3&built=01011&council=010&moment=well#playtest) to try the ending with a temporary village. Deeper expeditions rotate creatures, room shapes and materials in related groups. Introduce one unfamiliar rule in a quiet space before combining it with another threat. Keep the last 15 visited floors in memory. Returning to an older checkpoint generates a fresh layout and keeps the hero’s unlocks.

Bellwick’s meadow loop runs east between the houses and south past the square. Four animals respond to F at close range. Keep paths traversable at every stage of rebuilding. For small details, share existing geometry or particle layers, avoid additional shadow lights and hide distant animated companions.

## Local co-op study

[The Twin Bells](../duet.html) uses Bellwick’s real walkable village and one shared encounter. Choose two players on one keyboard, a guide beside you, or [watch both guides](../duet.html?mode=watch) and use WASD to take over Jade. Each Ranger must ring a different bell and confirm at the passage. In the chamber, one draws the Sentinel west of the line with the lure bell. Only the other can raise the gate. The strike locks onto its warning circle, so step outside after it appears. Revive a fallen partner before sharing the chest. The twelve gold are practice rewards split equally.

New table opens a fresh trip in two windows of the same browser on a local server. Both windows send input to one SharedWorker that owns movement, the clock, damage, door and chest. A seat can use its guide while the keyboard is in the other window. Closing one seat pauses the room until the other player opens a partner window again. Closing both ends the practice. No network game or solo save is involved. The same-keyboard version also runs offline.

Observe which role players take without prompting, whether they switch after a failed lure and whether they deliberately cover a revive. Before testing with remote players, decide how to handle join codes, disconnects, clock synchronization, shared rewards and persistence.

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
| M | Visit any pad, the jump course, the slalom or the target wall |

On the plan, mouse over a number to see the monster, then click it. On touch, slide across the numbers and lift to visit. The arrow keys follow the physical aisles when the portrait has focus. Press Enter to visit that form. Selecting a destination ends the current spar.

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


[Arena opening shots](arena-openings.md) compares the first release in open space and near the rim. A defender reads a new shot, commits to one direction and can anticipate a repeat by the same shooter. The arena and dungeons have separate controllers.

### Development dashboard and review protocol

Start at [Overview](../overview.html). The [review queue](../roadmap.html?state=review) has direct links to playable scenes. Use the [dashboard](../dashboard.html) for detailed creature work. Work status and acceptance questions live in review-board.js. Keep each item small enough to decide in one preview. Include the exact life stage, clip, or battle scenario in its link. The dashboard is read-only. Collect decisions and notes in the development chat, update the board from that feedback, and refresh it after changes.

Use [Monster Studio](../studio.html) for motion, recorded sound cues, combat and field notes. The frog animation set supports idle, breath, spring, throat call, tongue, recoil and knockout. The sound palette uses [field recording excerpts](../assets/fen.md). Match sound changes to clip phases, test the mix with overlapping abilities and keep the individual cues auditionable.

For current frog behavior benchmarks run `node design/frog-benchmark.js`. Studio and CLI use the same 100 solo and 100 team trials per stage and policy. Recheck player-facing changes in the dungeon, where the attack sequence, telegraphs and collision-limited pull are shared but the arena policy selector is absent.


### Aim and attack poses

Open the [guardian contact sheet](../tells.html?family=37) to compare the same family at five ages. Choosing a stage returns to a cross-family comparison. Each strip is drawn from the game rig at eight metres. In a replay, Hitboxes shows the head in gold and the torso in teal. The guides use the same dimensions and motion as arrow contact, including the rigid versions of the models under reduced motion. They appear only in replays and never enter the silhouette measurement.

A headshot uses a sphere offset from each primary's origin according to its age, pose, heading and travel. Check the actual eyes after changing an animation. In particular, check a moving eel, a crouching Sentinel and the breast of an adult Bog Stilt. A projecting snout cannot score through a wall. The pilot and the side shots of a fan both aim with the same geometry. The central arrow still follows the player's aim.

Bronze Toll faces the location of its first echo. Both strikers rise, the clapper swings and Chime can reflect the echo. Later guardians carry cheek guards, tuning forks and a rose window. Try [the first echo](../?drill=echo#playtest), then compare the ordinary toll and low wave.

### Ranger counterplay

[Matchups](../matchups.html) runs 100 seeded duels per kit and evolution. A score is the Ranger's win percentage, including decisions. Each cell replays a median-duration win or, if none, the loss with the least monster HP remaining. The original Ranger remains the control. The kits are arena prototypes and do not consume dungeon saves.

Keep skills independent of family identity. Express vulnerabilities through combat events such as a marked lane, a dash landing, or an active ward. Equipment can respond to those events across the whole roster. Give each kit a cost and a way for the opponent to respond. Avoid checks for which specific opponent is present.

Review forms where the baseline wins at most 10 times and a kit wins at least 60 as potential soft gates. Check whether another build reverses the advantage elsewhere. Inspect fights across adjacent evolutions before treating a change in win rate as an unlock requirement. When both sides change, measure the original matchup and each side's change separately before testing the combination.


## Full campaign experiments

[Campaign trials](../campaign-trials.html) follows a fresh Ranger from Bellwick to the selected milestone. The default goal is arrival on floor 15. A campaign can include up to twelve departures. Defeat costs a quarter of current coins, resets visited floors and sends the Ranger back to the village. A voluntary return keeps the visited floors in memory. The pilot resumes on the arrival stairs of the floor it left. The checkpoint comparison deliberately replays the earlier route. The Overview links to recorded recoveries when a build has one. Each timestamp replays the same seed from that point.

A shared clip opens with the map, clock and playback controls in view. **Clip** returns to the selected moment. **Setup** restores the complete controls, project history and navigation. Matched village clips label the health at first use separately from the current Ranger HP. Switch sides to see both runs on the same map.

**Play floor** starts at the stairs with the Ranger’s kit and injuries on entry. Enemies and chests reset, even on a return trip. **Take over** pauses a live dungeon tick. The game replays the seed and decisions on your device, checks the result, then holds the 3D view still until you enter. Attacks, arrows, doors, opened chests and the current floor’s discovery carry over. The map marks the path travelled. Controls are unrestricted, including choices the experiment withheld. Both links create temporary runs. The four village routes carry the projects, unspent credits and packed item earned by that point. Earlier floors are outside the temporary copy. If a rule change invalidates a link, use **Watch approach** or reopen the trial.

The four fixed controls use the same active combat policy, including the bow at range. They differ in spending, skill priorities, relic preferences and which treasure detours they favor. The pilot can skip optional treasure and does not seek healing springs. Village stops take one simulated second each. Treat the clock as simulation time. Measure human exploration and shopping time separately.

[Village choices](../campaign-trials.html#supplies) follows the same 100 player and map pairs on six routes to floor 15. Direct return and checkpoint isolate travel time. The other four build as discoveries come home. Compare an empty pack with the spring flask or the return thread after the same cistern vote. Compare the two flask routes to isolate the pump vote. An item is used only after the pilot’s reaction delay. The flask restores up to 25 missing health. A thread moves the Ranger to the stairs, then the pilot chooses to walk home. Click a changed death count to watch both runs, starting just before the first use or route change. The first use can be several floors before the eventual death.

[Late upgrades](../campaign-trials.html#deep) pairs 100 Balanced Rangers with a second run on the same seeds. Both shop normally until their first visit home after reaching floor 15. One then stops paying for equipment and upgrades. Free rest, training and equipment changes continue. Reaching floor 31 is the test for clearing floor 30. This measures the combined effect of later spending under one policy. It cannot tell us which purchase a human needs. The table separates first attempts from eventual clears, gives losses and shows the largest drop in the group that stopped buying. Recreate with `node design/deep-report.js`.

[Decision tests](../decisions.html) replay 100 synthetic players across the same 100 starting maps per rule. Each discipline has 25 players. Personality controls preferred range, aim scatter, head aim, lead, reaction delay, side preference, caster priority, loot detours and shopping. Individual draws and loot choices use separate seeded streams. Lock a player in Campaign trials to test their behavior across 100 maps. These profiles explore sensitivity to decisions and have no measured human distribution. Regenerate with `node design/decision-report.js`.

Longbow body hits can interrupt elite attack sequences and bell strikes. From floor 5, charging sentinels can carry through ordinary body hits. Headshots, Longbow, Sweep and Chime still stop the rush. Buying more vitality gets progressively more expensive after the second rank. On later floors posted guards cover one another with ground attacks. Scouts need to observe a stationary target first.

Run `node design/supply-report.js` to regenerate the six village routes. The Overview reads checked-in snapshots. Run `node design/campaign-report.js` to regenerate the four 100-seed campaign cohorts and `node design/dungeon-report.js` for the five paired floor studies. Use the same game revision for both. An isolated floor clear requires reaching its open exit with a fresh character. A campaign goal measures arrival with retained progression and retries. Compare total deaths, purchase volume and elapsed time as well as completion rates.


### How to introduce a monster

Before adding another family to a floor, describe the choice it changes. Identify the threat, the visible and audible warning, the time to respond, the consequence of ignoring it, and how a second enemy or a particular room changes the answer. If two creatures ask for the same response in the same space, keep one and improve its encounter. Compare each stage in [Monster Studio](../studio.html). Test at ordinary camera distance with audio muted, then listen without watching.

Floor 1 introduces the Wanderer, Sentinel and exit guardian. The first Wanderer teaches aiming. Later lookouts have a gold call that gives the player 0.95 seconds to break sight or take them down before a Sentinel investigates. The red charge commits to a lane. At the exit, the bell forces the Ranger to leave the marked area. Chests and reinforcements stay within that cast.

On floor 6, Pond Pip calls from just beyond the first door. Either side of the door can break sight. This is the first chance to recognize the throat expanding before its song. See [doorway encounters](../jumps.html#perch).

On floor 8 the litter waits behind a door. A short yip precedes the attack. Young mice bound into separate lanes, then use marked attacks. When the search ends they return to their own places at the den. A Lantern Mouse that sees the Ranger or takes damage calls nearby packmates. Even a one-hit kill can bring a witness over to the fallen mouse. For five seconds it can notice the player across the call radius of 13 metres, with line of sight. Breaking sight or switching to a fan both work. The older pack on floor 14 can draw the gatekeeper toward the noise. One mouse sings for 1.12 seconds before igniting the floor. Any hit can stop it. One witness with sight of both the caller’s position and the Ranger may answer within three seconds of the first call.

### Guardian counters and evidence

| Floors | Warning | Counter | Alternative |
| --- | --- | --- | --- |
| 7 and 11 | Soulfire attaches on contact | Chime returns the remaining pulses | Leave the warning before contact |
| 9 and 13 | Briars slow grounded movement | Sweep cuts the roots | Jump the pulses or escape early |
| 10 | Kiln follows its owner | Ember mantle halves heat damage | Retreat or break sight |
| 12 and 14 | Fault pulses at the marked location | A Longbow hit breaks the channel | Use cover or defeat the guardian |

Keep the map, player and retry schedule paired across rules. Compare all choices, the old equipment policy, locked equipment, no magic and both restrictions. The old policy still uses the current combat rules. Track arrival, deaths and deathless clears. A single campaign can include many attempts. A difference in final outcomes does not identify which floor caused the difference.

Regenerate the full cohort with `node design/decision-report.js` after gameplay changes. Run `node design/decision-moments.js` for the action clips. It replays the same 100 unrestricted players and counts each player once per floor, even after retries. It counts a Fault interrupt only when the guardian survives the hit. Use these clips to check that a warning, action and result are readable together. Compare the [decision tests](../decisions.html) with a human playthrough before treating any choice as compulsory.

### Reading evolution at distance

Use the [48 pixel contact sheet](../primary-roster.html?size=48) to review each row as a family and each column as a stage. Read the row again as [26 pixel silhouettes](../primary-roster.html?size=26&silhouette). Give adjacent stages distinct posture, proportions and negative space. Keep a recognizable feature across the row. Extra copies of the same part seldom change the outline enough.

| Stage | Pigment | Hex |
| --- | --- | --- |
| I | Mint | #61e8b5 |
| II | Amber | #ff893a |
| III | Orchid | #e677fa |
| IV | Ice | #5bd4ff |
| V | Gold | #ffda45 |

The primary creatures carry this pigment along their crests, ear tips, shell ridges or upper wing edges. Their eyes and main body colors keep the character of each species. Bake the colors in the rest pose so they stay on the body through attacks and turns. Use `node design/warehouse-atlas.js` after sculpt or color changes. Inspect the rendered sprite sheet and the moving field model before approving a change.

### First expedition

On the first three floors, pause outside a patrol's attention range. Watch for deliveries of wax, territorial inspection and moths circulating around their caches. A direct hit still starts pursuit.

| Floor | Encounter | Exit |
| --- | --- | --- |
| 1 | The lookout calls a concealed Sentinel. Clear the lengthwise fissure by stepping to the side of the bridge. | Defeat the guardian or open two chests. |
| 2 | A moth's flare draws a reserve from a side tunnel. | Also cut the thorn knot with Sweep using V or right click. |
| 3 | A fleeing pup alerts the den. Strike before it gets there. | Also ring the silent bell with Chime using R. |

Both arts are available from the start. The gate remains open after a voluntary round trip to Bellwick. Hard restrictions end a simulation at the closed gate. The stairs-only comparisons permit the matching cast at the stairs and forbid voluntary use elsewhere. This separates mandatory use from the combat advantage. A stair cast can still affect a nearby opponent.

Multishot unlocks X to switch between a full-strength single arrow and the purchased spread, keeping the current recovery timer. The simulation baseline continues using its purchased spread. Compare the two modes manually in [the den](../?opening=3&kit=1&multi=1#playtest).


### Creature surface review

Inspect each primary at three scales. Use the 26 pixel silhouette sheet for pose, the 48 pixel sheet for the stage pigment, then Close-up in Monster Studio for material detail. Check the moving model under the dungeon lighting as well. The CPU roster renders the painted vertex colors. Fine normal and roughness maps appear in the 3D views.

For surfaces outside Reed Choir, use `h.surface(mesh, kind)` with UV coordinates. The surface types are fur, scale, hide, feather, shell, metal, membrane and wood. Keep the markings in local mesh space so they follow movement. Rebuild the shared map with `node design/creature-textures.js` and portraits with `node design/warehouse-atlas.js`. Slope, pigment and roughness share a single 1024 × 512 texture with mipmaps. The field renderer packs relative UVs into normalized 16-bit pairs. Keep one draw per body, at most 10,000 triangles, 512 KiB of geometry and 40 joints per rig.

