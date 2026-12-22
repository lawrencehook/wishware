# Multishot

Use **X** to switch between a full-strength arrow and a fan. Aim at one foe in a crowd. At release, each side of the fan can pick up an already-alert neighbour within 20° of aim and 14 m forward. Rank two can cover a second neighbour on either side. An empty lane keeps its ordinary spread angle.

The centre arrow always follows the player's aim. Each redirected arrow takes one bearing towards the body, at 32 m/s with ordinary gravity and collision. Targets can dodge, another creature can intercept, and walls stop even piercing shots. A lone opponent gets the original fan. Single fire keeps its advantage for precise headshots.

## Why the workshop changed

All 25 melee pilots bought the first rank on returning from floor 1. None of the other 75 pilots bought it. Ranged pilots now consider the same 64-coin purchase after three damage upgrades and two shots on their previous trip where a fan could have reached an alerted neighbour. The decision uses only encounters the pilot saw.

## Independent check

The initial broad fan improved deathless clears from 53 to 66 on the development maps, then fell from 65 to 61 on fresh maps. Many side arrows struck unaware enemies. Limiting the fan to alerted neighbours and testing the whole launch angle addressed those issues.

The independent B comparison below used 100 new profiles, 25 per build. The three arms shared profiles, maps, loot and combat randomness. Inputs used the `bellwick-confirm-B/` prefix for world, player and decision seeds. The test used the opening east post before the separate guarded chest changes. It measures arrival at floor 15, with the normal return and retry rules.

| Choices | Arrivals | Deathless | Deaths | Buyers | Fans damaging multiple foes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Previous workshop and spread | 100 | 55 | 72 | 25 | 107 / 1,016 |
| New workshop, ordinary spread | 100 | 56 | 69 | 85 | 371 / 2,666 |
| New workshop, alerted neighbours and matching aim advice | 100 | 58 | 66 | 85 | 317 / 2,283 |

Against the previous game, nine players gained a deathless run and six lost one. This small difference leaves the survival benefit uncertain. Against ordinary spread with the same buyers, average damage per ranged release moved from 191.5 to 189.4 and headshots from 54.9% to 54.4% of contacts. In the 320 volleys that actually redirected a side arrow, 245 hit multiple foes.

Of 330 redirected arrows, 12 struck a surviving, previously unaware bystander. One later dealt 22 damage. Across **all** side arrows, 44 bystanders survived an unexpected hit and five later dealt 400 damage, versus 129 survivors and 1,357 damage from 12 with ordinary spread and the same buyers. These are later hits by those enemies. Some could have entered combat anyway.

Run `node tests/multishot.test.js` for release, collision, targeting and workshop checks. [Decision tests](../decisions.html#arrow-study) use a separate free-rank comparison to isolate firing mode from the cost of the upgrade.

## Floor-6 encounter study

Across 100 matched population campaigns entering floor 6 (`layout-36`), 60/100 Rangers already own Multishot, yet removing Multishot changes damage taken in only **4/100** runs (and **7/100** even when all 100 Rangers are given adaptive Multishot). Only 7 multi-hit volleys occur across all 100 baseline runs because `placePip()` detaches Pond Pip from its partner and most remaining floor-6 rooms wake enemies one at a time.

We compared zero-extra-spawn formations on the same 100 floor-6 seeds (repositioning existing floor-6 rovers into linked groups along `entryRoute`):

| Floor-6 formation (0 added foes) | Placed | `withMulti` multi-hit volleys | `asIs` vs `noMulti` changed dmg | `withMulti` vs `noMulti` changed dmg | `withMulti` vs `noMulti` total dmg | Deaths |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline (`layout-36`) | — | 14 | 4 / 100 (3 better) | 7 / 100 (5 better, 2 worse) | 1,451 vs 1,623 (−172) | 0 |
| `pair` (2 linked rovers) | 99 | — | 5 / 100 (2 better) | 11 / 100 (7 better, 4 worse) | 2,936 vs 2,941 (−5) | 0 |
| `dualPair` (2 + 2 light rovers) | 70 | 67 | 14 / 100 (7 better) | 23 / 100 (13 better, 10 worse) | 3,808 vs 3,903 (−95) | 0 |
| `lightTrio` (3 light/Hunter-heavy rovers) | 88 | 96 | 22 / 100 (11 better) | 34 / 100 (18 better, 16 worse) | 4,400 vs 4,386 (+14) | 1 |
| `wideTrio` (wider 3 light/Hunter-heavy) | 88 | 98 | 23 / 100 (12 better) | 35 / 100 (19 better, 16 worse) | 4,344 vs 4,358 (−14) | 1 |
| `trio` (3 mixed rovers, melee-led) | 88 | — | **15 / 100 (11 better)** | **24 / 100 (19 better, 5 worse)** | **2,985 vs 3,488 (−503, −14.4%)** | **0** |

**Key finding:** Pairing 2 foes barely helps Multishot (`5/100`), and bunching 3 Hunters (`lightTrio`/`wideTrio`) backfires because a fan triggers simultaneous counter-throws (`+14` dmg, 1 death). By contrast, a 3-rover melee-led crescent (`trio`) nearly quadruples Multishot's impact (`4/100 → 15/100` as-is; `24/100` with Multishot, `19` better vs `5` worse, `−503` damage, `0` deaths) because split shots stagger advancing rushers before they close. Any future floor-6 multi-body encounter should exclude Hunter counter-throwers and use a melee/Wanderer vanguard (paralleling floor 8's `placeLitter` mice).

## Floors 4–5 Warden Mirror Shield comparison

On 100 matched population campaigns across floors 4 and 5 (200 verified paired floor runs with identical RNG, `riposte`, `levelUp`, and chest parity), comparing default **Chime** (`normal`), the optional **Mirror Shield** loan (`guard`, Chime replaced by Guard without Chime misfires), and **Neither** (`no`, `rule: 'magic'`):

| Floor | Mode | Total dmg | Clears / Deaths | Avg time | Blocks (runs) | Return hits | vs Chime (less / same / more dmg) |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | --- |
| **4** | Chime | 2,958 | 100 / 0 | 35.0 s | — | — | baseline |
| **4** | Guard | 4,281 | 99 / 1 | 39.2 s | 84 (51/100) | 48 | 29 less · 10 same · 61 more |
| **4** | Neither | 5,105 | 99 / 1 | 38.5 s | — | — | 17 less · 16 same · 67 more |
| **5** | Chime | 5,332 | 100 / 0 | 53.1 s | — | — | baseline |
| **5** | Guard | 7,019 | 98 / 2 | 58.1 s | 67 (38/100) | 39 | 32 less · 7 same · 61 more |
| **5** | Neither | 7,824 | 99 / 1 | 58.5 s | — | — | 22 less · 9 same · 69 more |

**Takeaway:** Guard saves `824` damage on floor 4 and `805` on floor 5 over Neither, and outperforms Chime in `29/100` floor-4 runs and `32/100` floor-5 runs. For **Archery** builds on floor 4 (`n=25`), Guard nearly matches Chime (`879` vs `818` dmg; `12` runs better, `11` worse; vs `1,172` with Neither). Keeping Chime equipped by default and offering the Mirror Shield as a free one-floor loan on floors 4–5 is well-calibrated.
