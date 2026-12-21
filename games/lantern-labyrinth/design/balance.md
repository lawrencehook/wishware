# Balance study

[Design board](index.html) · [Design brief](GDD.md) · [Data](balance.json)

## What the opening asks of players

All 100 sampled first floors have a clear line of sight from the landing to the first Wanderer. No closed door stands between them. Previously only 63 of the same 100 seeds gave a clear sightline. The new approach frames the Wanderer against the first door, then opens into Pillar Hall. Check whether players recognize the enemy against the architecture and know how to continue after the first kill.

Three first-floor Wanderers earn Mastery 2. A fourth brings the purse to 16 coins, enough for the first damage rank. If players earn a level but never buy anything, ask them where they would spend those coins before changing prices.

## Where the difficulty changes

Each column shows average body hits to defeat the guardian with a balanced bow at floor entry. The mixed player earns less XP and spends on both survivability and damage.

| Floor | Full clear, XP alone | Full clear, damage purchases | Partial clear, mixed purchases |
| ---: | ---: | ---: | ---: |
| 1 | 8 | 8 | 8 |
| 5 | 15.9 | 6 | 12.8 |
| 10 | 28 | 7.2 | 16.6 |
| 15 | 41 | 8 | 18 |

Through floor 5, individual enemy stats retain the original progression. Beyond that point, damage rises linearly and health rises on a gentler quadratic curve. The Cinder Moth pays 50% extra over a Hunter, rounded to the nearest coin. Previously a floor 11 guardian dealt 110 damage against 110 base health. Its new strike deals 78. On floor 15 the mixed player needed 20.6 body hits under the previous tuning. That player now needs 18 and can take an average of five strikes before defeat, compared with two for a full-health player who skipped Vitality.

The guardian stands still and signals a strike for 0.9 seconds. Players can leave the 2.35-unit circle, break line of sight or interrupt with a headshot. A body hit briefly stalls the countdown. Watch for players who can describe the danger after one strike. Check whether they use the time to escape or feel they need to retreat before understanding the encounter.

## Room encounters

The Bell Chapel introduces a Cinder Moth. Its violet ring stays where the player stood when the spell began. Players have 1.15 seconds to leave the circle, take cover or interrupt with a hit. A second caster appears in the Iron Foundry on floor 5 and a third in the Old Cistern on floor 10. Only one can mark the ground at a time.

Paired enemies can flank the player in Pillar Hall, the Miners’ Quarters and Deep Vein. The gold ward in the hall and the cistern breaks on the first body shot. A headshot, Sweep or Chime bypasses it. Sealed chests pay 50% extra and draw a pair of ambushers, including a caster from floor 2. Watch whether players check the exits before opening their next sealed chest.

### Floor 1 · Twin Moons

[Watch the east lookout at 55 s](../?opening=1&pilot=ranger&trial=72#playtest). Its scarab now guards the bend. The southern chest has a different defense. The scarab marks a fixed lane across the lid for three strikes. The first gives 1.15 s of warning. [Step aside and claim from the flank at 44 s](../?opening=1&pilot=ranger&mission=detour&target=guarded&trial=9#playtest) or [reflect with Chime at 41 s](../?opening=1&pilot=ranger&mission=detour&target=guarded&trial=145#playtest).

Each cell counts clears before → after replacing the chest guard's opening charge with the lane. Both runs kept the new east post. Each cohort used 100 matched seeds and 120 s to claim the guarded chest, a second chest and the far stairs. The mixed trials used the campaign's four playstyles.

| Pilot | 0–99 | 100–199 | 200–299 | 300–399 |
| --- | ---: | ---: | ---: | ---: |
| Bow only, no guardian | 5 → 0 | 5 → 0 | 1 → 0 | 5 → 0 |
| Bow only, guardian | 0 → 0 | 2 → 0 | 1 → 0 | 0 → 0 |
| Fixed Ranger | 100 → 100 | 100 → 100 | 100 → 100 | 98 → 98 |
| Mixed players | 98 → 96 | 96 → 95 | 95 → 96 | 96 → 98 |

The chest guard left the direct route unchanged. Six bow-only runs reached both unguarded chests by walking straight through a patrolling scarab’s lane. By the third strike each was 0.48 m past the end.

The patrol now marks the approach up to one tile closer to itself. The warning stays fixed through all three strikes, even if the scarab dies. [Watch the bow-only run at 20 s](../?opening=1&pilot=spam&mission=detour&target=nearest&trial=145#playtest) and [the Ranger’s sidestep at 16 s](../?opening=1&pilot=ranger&trial=145#playtest). Step to either side, retreat or reflect with Chime if it’s ready.

Across six successive 100-seed cohorts starting at 0, bow-only clears via the two unguarded chests fell from 0, 2, 2, 1, 1 and 0 to zero in each. Without the guardian, both 100–199 and 200–299 fell from 2 to zero. On the direct route, each Ranger and mixed player in 0–199 finished with the same outcome, damage and time as before.

## Crowded rooms

A damaging hit grants 450 milliseconds of protection against all other enemy attacks. On endless floors a single otherwise lethal hit from full health leaves 1 HP. A player who already took damage can still die on the next hit.

| Floor | Earlier defeats within 450 ms | Current defeats within 450 ms | Current defeats within 2 seconds |
| ---: | ---: | ---: | ---: |
| 1 | 0% | 0% | 0% |
| 5 | 0% | 0% | 6% |
| 10 | 30% | 0% | 37% |
| 15 | 39% | 0% | 55% |

These are stress tests. Each layout starts a stationary, full-health player with no Vitality in a room cell with the most nearby enemies. Only enemies within two grid steps by direct distance participate, and all must have a clear sightline. The simulation advances in 50 ms steps and starts the measurement at the first damaging hit. Earlier figures come from the same seeds before changes to scaling, hit protection, room layouts and enemy placement. The comparison cannot isolate the contribution of each change. The player now has a chance to respond. Remaining stationary is still risky. In a live session, watch for a deliberate dodge or retreat after a flank attack.

## Navigating the dungeon

Across the 15 depths, per-floor averages range from 38.6 to 39.7 steps along the shortest route with 2.2 to 2.5 doors. Each floor gives players two routes from the first chamber after the landing to the Lower Gate. A side passage may lead to treasure, and the miner quarters and chapel have distinct silhouettes. Ask players to describe the last two rooms without naming enemies. Watch for players deliberately choosing a second route after meeting the guardian.

## Reading the model

The generator uses the game's maze and combat modules for 100 expeditions of 15 floors. Full clears collect all initial roster rewards, including the guardian. The damage buyer visits the Workshop between floors. The partial clear defeats the nearest third of non-guardians by path distance, rounding up. This player visits the Workshop when reaching floors 2, 5, 10 and 15 and alternates damage and Vitality ranks, starting with damage. Both shoppers carry unspent change forward. Campaign bonuses apply on arrival.

The economic model omits skills, ward absorption, navigation errors, aim, movement, reinforcements, chests, repeat runs, deaths and shopping detours. The separate crowd test runs enemy movement and attacks. Use live playtests to measure time, completion and enjoyment.

From the game directory, run `node design/model.js` to regenerate the board data. Run `node design/model.js --check` to compare the current formulas and layout generator against the saved sample. Update this interpretation after balance changes.

## Five-floor controller runs

From the game directory, point NODE_PATH at ../../tools/smoketest/node_modules and run `node design/expeditions.js 1 adaptive 5`. Substitute rush, bow or mixed for the other policies. These runs drive the actual controller with a simulated clock, exact navigation and aim, and stubbed graphics and sound. They test tactics and cannot measure human reaction time or rendering performance.

| Starting seed 1 | Before | After seals and guardian echoes |
| --- | --- | --- |
| Rush | Skipped two living guardians | Stopped at the first seal |
| Stationary body shots | Left floor five with 85 HP | Took hits on every floor and fell on five |
| Adaptive | — | Cleared five floors with 100 HP and ten dodges |

The adaptive run took about 280 simulated seconds. Repeat with seed 12 to check a second layout. Watch human players for cramped dodges and for whether they notice the alternative route before reaching the stairs.

## Rendering regression check

From the game directory in PowerShell, use the same jsdom dependency as the game tests.

```powershell
$env:NODE_PATH = (Resolve-Path ../../tools/smoketest/node_modules).Path
node design/render-cost.js
```

This samples 12 headings at each arrival point with reduced motion, a restored village and a fixed dungeon seed of 123456. Counts estimate geometry submitted in the camera pass. The harness uses Three.js transforms and frustum checks with a stub renderer. It excludes shadow passes, GPU fill cost and browser timings.

| Location | Mean draws before → after | Mean triangles before → after |
| --- | ---: | ---: |
| Restored Bellwick | 122 → 123 | 151,434 → 116,775 |
| Floor 1 | 72 → 65 | 63,468 → 42,490 |
| Floor 15 | 80 → 73 | 64,441 → 43,325 |

For a live comparison, use the same browser, resolution and graphics setting with `?stats`. Turn slowly through a full circle, approach a village door, then enter the dungeon and pan across a garden. Watch for missing geometry at the screen edges, shadow jumps, and stutters on the first turn. Check Performance mode separately after reloading because WebGL fixes antialiasing at context creation.
