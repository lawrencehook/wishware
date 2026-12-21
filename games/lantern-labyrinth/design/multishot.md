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
