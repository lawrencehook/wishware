# Arena opening shots

[Compare the ten families in Ranger Studio](../ranger-studio.html?rank=3#anatomy). Under **Eyes vs chest**, select an evolution. The **Open** and **Rim** links in each row replay the first seed whose opening hit differs between starts. They use seed 19 when the results agree.

## What changed

At 30 simulation steps per second the original high-rank opponents could read a lane in two ticks, then check 16 escape directions every tick. Even a slow guard had enough time to clear a centered arrow. The first shot missed in all 3,000 standard rank III–V duels.

Creatures now read fresh lanes in four to six ticks (133–200 ms). A fighter watching the same shooter can anticipate a repeat after three ticks. Inside 3 m it takes six ticks to change course. A sidestep commits to one bearing and stops at the arena or pool boundary. A pursuer already caught in a lane can keep closing when every step is exposed. Counters keep their earlier cue.

The Ranger, fighter stats, damage, attack timing and warning geometry stayed fixed. These changes affect arena opponents, including monster duels. Dungeon arrows still travel through the live world under separate collision and movement rules.

## Matched results

Each row covers 100 seeds for each of ten primary families at ranks III, IV and V. Counts compare the earlier rules with the revised rules. Each column has 3,000 duels.

| Start and seeds | Ranger hits on first cast | Creatures sidestepping that cast | Monster knockouts |
| --- | ---: | ---: | ---: |
| Open, 19–118 | 0 → 1,792 | 2,988 → 748 | 2,781 → 2,013 |
| Open, 119–218 | 0 → 1,829 | 2,990 → 702 | 2,746 → 1,995 |
| Rim, 19–118 | 0 → 1,665 | 2,863 → 1,042 | 2,893 → 2,187 |

In the first set, regular arrows across full fights hit 680 of 21,613 times before and 4,588 of 18,028 times after. Monster knockouts rose from 579 per 1,000 in rank III to 629 in IV and 805 in V under the revised rules. The Ranger still won every rank I and II duel in the standard draw.

**Open** starts 8 m apart. **Rim** starts 1.7 m apart with the Ranger near the edge. Both fighters can move immediately. At the rim, 2,259 first casts began inside 3 m, and 1,376 of those hit under the revised rules. Starting positions change the room to retreat as well as the range. The second seed set checks repeatability. Results describe this fixed opponent, and 100 trials per form leave uncertainty in close comparisons.

## Reproduce

From the game directory, run the current simulation without writing any saved results.

```sh
node design/arena-openings.js 19 open
node design/arena-openings.js 119 open
node design/arena-openings.js 19 rim
```

`first` counts hits on the opening cast. `steps` counts defenders making a lane sidestep during it. Hops and dashes are separate maneuvers. `close` and `closeHits` cover opening casts inside 3 m. `hits` and `arrows` use ordinary arrows across whole fights, excluding volleys. `ko` counts monsters defeating the Ranger before the time limit.
