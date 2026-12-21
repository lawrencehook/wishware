# Bellwick economy experiments

[Overview](../overview.html) · [Economy lab](../economy.html) · [Game design](GDD.md)

**Does a fuller storehouse mean families can afford dinner?** Open [Food reserve](../economy.html?study=dry) or [Trade road](../economy.html?study=dry-road). Both sandbox villages open a bakery on day 0. Only the plan attempts a second project after day 42.

1. Compare preparation on days 43–70, drought on days 71–98 and recovery on days 99–126. Switch to **Usual weather** to check the same policies without forced drought.
2. **Watch days 71–98** replays one seed. The rise and fall buttons show the largest changes in hardship. **Study CSV** exports the full comparison. **Daily CSV** traces the displayed seed.

## Dry spell baseline · 2026-12-21

| Days 71–98 | Bakery alone | Food reserve | Trade road |
| --- | ---: | ---: | ---: |
| Household-days short of bread | 30.04% | 45.78% | 6.99% |
| Bread in stock, days | 2.55 | 4.54 | 2.02 |
| Gold per loaf at purchase | 1.88 | 1.98 | 2.07 |
| Gold per shift | 2.36 | 2.42 | 2.57 |
| Loaves per shift | 1.27 | 1.22 | 1.25 |
| Employment | 77.98% | 72.66% | 86.98% |
| Real GDP per person per day | 1.78 | 1.66 | 2.07 |

Under the reserve, bread remained on the shelf whenever a household went short. Shops priced against a larger stock target, shifts bought less bread and fewer workers found jobs. The road left less in storage while household access improved.

Each seed from 0 to 99 runs both plans under both weather schedules. The dry forks override weather to 0.43 for four weeks after consuming the same random draws. All seeds count equally, including nine without a council seat on day 42. Hardship measures the share of household-days with unmet bread demand after relief. New arrivals count from the next meal.

**Extra Δ** subtracts the usual-weather plan effect from the dry-weather plan effect. The reserve raised hardship by 15.74 percentage points during drought and 14.65 under usual weather, leaving 1.09 points of additional impact.

The [kiln experiment](../economy.html?study=owner#enterprise-books) compares identical sawmills with and without an 18-gold reinvestment after day 70. Owners finished day 180 with more cash in 97 of 100 villages, averaging 3.10 extra gold after costs.

Check replay and accounting from the game directory with `node --test tests/economy-study.test.js tests/economy-stress.test.js`.

## The spare room

[Compare the choices](../economy.html?study=room&built=10001&yard=bakery) or visit a temporary [bakery](../?district=2&built=01011&council=0&moment=room#playtest) or [sawmill](../?district=2&built=01011&council=1&moment=room#playtest).

The owner can leave the upstairs room empty, install equipment or welcome Nia, Cor and Wren. Either purchase uses 18 private gold. A home consumes five boards, gives the family 15 gold, pays a household two for bedding and sends one to the treasury for a permit. Two adults can work from the next day. The transfer adds no GDP. Travel coins and free provisions stay with the ranger.

The notebook forecasts one month without a new council vote. A purchase takes effect immediately. After the Square, a late order includes a final trading month through day 270. Existing saves keep the original dates unless the player acts.

### Day 240 results · 2026-12-21

We built in floor order, furnished on day 180, chose road or well that day, then reserve or fair on day 210. We ran 100 matched seeds for each of 32 plans, two businesses and four later policy pairs. The 25,600 comparisons share the same 100 weather and demand schedules. Each comparison includes an empty room, equipment and a home.

| Home minus equipment | Residents | GDP/day | Owner cash | Different number of bakers free |
| --- | ---: | ---: | ---: | ---: |
| Bakery | +3.03 | +0.81 | −84.31 | 435 of 12,800 |
| Sawmill | +2.98 | +6.18 | −1.48 | 722 of 12,800 |

GDP averages days 211–240. Balances, residents and bread stocks use day 240. In bakeries, the road and fair favored the oven by 5.36 GDP/day. The well and reserve favored the home by 6.07 GDP/day. Compared with leaving the room empty, 12,688 ovens and 10 kilns had earned back their cost by day 240. The kiln only had 60 days here. The earlier sandbox test allowed 110 days.

For the game’s seed 1 and founding plan `10001`, choose [bakery, road and fair](../economy.html?study=room&built=10001&yard=bakery&votes=01). The home ends with 99 people and 1.94 bread days. The oven ends with 96 people and two full bread days. That frees one baker for the ferry with the home and two with the oven.

Replay the same night with an [empty room](../?district=3&built=10001&council=001&moment=ferry&room=wait#playtest), a [brick oven](../?district=3&built=10001&council=001&moment=ferry&room=oven#playtest) or [Wren’s family upstairs](../?district=3&built=10001&council=001&moment=ferry&room=family#playtest). Use the links below the boat to change the room or return to the selected comparison. Each visit is temporary.

The [sawmill, well and fair](../economy.html?study=room&built=01011&yard=mill&votes=11) give a different outcome. The kiln leaves no baker free on seed 1. A home frees two. These two examples were selected to show how the decision can change the night. In 100 paired villages the bakery plan left fewer bakers free with the home three times, more twice and tied 95 times. The sawmill plan left more bakers free with the home 11 times, fewer 18 times and tied 71 times.

Run `node room-study.js 10001 bakery` for that plan, `node room-study.js --all` for the pooled results, and `node --test tests/backroom.test.js tests/room-study.test.js tests/ferry-room.test.js` to check the game and ledger. The later vote codes are `00` road and reserve, `01` road and fair, `10` well and reserve, and `11` well and fair.
