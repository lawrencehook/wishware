# Games

`games/` is a sibling of `apps/`. Its index uses the same compact gallery style as
the main site. Games also appear in `metadata.json`.

## The Hollow Bell

Start visual exploration on the [contact sheets](lantern-labyrinth/design/concepts.html) and follow the [review workflow](lantern-labyrinth/design/GDD.md#contact-sheet-workflow).

Open `/games/lantern-labyrinth/`. The existing URL is retained. Run
`python3 -m http.server 8000` from the repository root for local development.

Rebuild Bellwick through expeditions. Reach floors 2, 5, 10 and 15 to light the square, rescue Rowan and reopen the forge, open the market and establish a refuge. Talk to villagers with F. The [design board](lantern-labyrinth/design/index.html) includes an optional playtest that uses a temporary hero, keeps milestone times locally and leaves your normal save untouched. M opens the map and current journal entry. Kills award permanent Mastery XP that scales with enemy tier and floor. Level 2 takes 100 XP. Each level adds 3 base damage before bow modifiers. Death preserves XP. Use Q/E to turn, I/K to tilt, Shift to aim precisely and J to fire. Right-drag works when mouse capture is blocked. M opens trails to the descent, treasure or home. Defeat the guardian or claim two different chests to open the far stairs. After two distant hits, watch for a guardian echo and leave the circle or duck behind cover. Controls & sound lets you switch between warm and neutral scene lighting. Five optional village requests track combat and treasure automatically. Talk to the requesting villager to claim the reward.

Start in a safe town of five unequal buildings, with a tall tower, a two-story inn and kitchen wing, cottages, and a workshop. Approach a sign or the outdoor waygate and press F or B: Workshop sells bows, damage ranks, movement, and vitality; Inn restores health for free; Waygate travels to unlocked checkpoints. The single town Waygate offers floor 1 and all unlocked checkpoints with F or B. Its oval stone frame surrounds a slowly animated teal surface, with bronze trim and glowing markings. Underground floors use nine uneven, lobed chambers with offset centers linked by bending passageways,
with ceilings, wooden doors, stone ribs, and barred cell partitions. F operates
nearby doors; enemies can open them too. Closed doors and bars block arrows. F at the entrance stairs returns to town; F at
the far stairwell descends one floor. Choose floor 1 at the town Waygate to start from the beginning. Reaching floors 5, 10, 15, and so on
permanently unlocks those destinations at the Waygate, including after defeat or
refresh. Checkpoint floors have marked arrival stairs and stronger guardians with
double coin rewards. Cleared enemies stay cleared on revisits (ambient reinforcements resume
while that floor is active).

Enemy health, damage, and coin rewards increase with depth. Health and rewards
include a quadratic component; deeper floors also have more enemies, faster
reinforcements, and a stronger mix of tiers. Sentinels telegraph a straight-line charge with
a crouch and glow; dodge sideways, interrupt with an arrow, or punish their recovery.
Treasure chests grant coins and a little healing once per floor. Purple sealed
chests explicitly offer an ambush; defeat both guards before claiming the reward. A guardian starts at each descent. Coins and bow
and movement upgrades carry between areas. Defeat costs 25% of coins and resets
the dungeon, retaining upgrades. Coins, damage, vitality, movement, and checkpoint progress save locally. Damage
and vitality have no gameplay level cap, with increasing prices; movement remains
bounded to keep controls manageable.
Town also sells permanent bow options: Quickdraw trades 20% damage for faster
recovery, Longbow trades recovery speed for 60% more damage, and Piercing deals
10% less damage but can hit three enemies. Switching owned options is free in
town. Piercing shots still stop at walls and closed doors. Multishot has two permanent
ranks: 3 horizontal arrows at 65% damage each (64 coins), then 5 at 50% each
(160 coins). It combines with the equipped bow type and uses one firing cooldown.
Dungeon layouts and exploration remain session-only. Controls includes a confirmed
Reset saved progress action. Old saves keep all XP and grant skill points retroactively.

Press P to open Skills. Choose one skill immediately, then earn one point at every even Mastery level through level 10. Nine skills share a six-point limit. Reassign points for free in Bellwick. All disciplines contribute to Mastery. The old save key for XP stays compatible.

- Hold V to sweep nearby enemies in front of you. Hold J for ranged attacks.
- Press R to ring the chime. This damages nearby enemies and stuns lesser foes even behind you. Both abilities require a clear line of sight. Their buttons light up in range.
- A gold ward absorbs the first ordinary body shot. A headshot, Sweep or Chime goes through. Step off a Cinder Moth’s violet mark or interrupt the cast.
- Floor districts change the sky, masonry, sound and first room after the landing. M reveals notes about the current room.

- **W/S:** forward/back; **A/D:** strafe; **mouse:** captured first-person look
- **Left click:** bow (dungeon only); hold to repeat
- **F:** talk, use doors and stairs, open chests or drink from a healing spring
- **M:** explored map; undiscovered areas stay dark, and opening the map pauses play
- **B:** nearby town service
- **Space:** jump; **T:** spray a yellow smiley on a wall
- **Escape:** pause and release mouse
- **Touch:** movement pad, drag to aim, Fire, Jump, Spray, and stair button

Town maps are fully revealed from arrival. All five town buildings have open walk-through entrances and real window openings; the inn, house, and tower have upper floors reached by interior stairs.

Underground, the map reveals cells within the camera’s actual field of view and clear sightlines,
including when turning in place. Walls and closed doors occlude exploration;
previously seen cells remain revealed. It shows
stairs only once discovered. A compact top-left minimap tracks the player with heading and view cone; M opens the full map. Controls & sound includes a master toggle, separate sliders for music, ambience and effects, and a preview. The mix is saved locally.
Moving enemies make quiet, varied shuffling footsteps, with heavier steps for larger tiers.
Steps follow distance traveled, pan with the listener, and become quieter and muffled through walls. Player footsteps change with the surface. A rising tone warns of a charge and a low bell warns of the Guardian’s strike. Leave the red circle before it rings. Enemy sounds
stop on pause, mute, travel, or enemy death. Arrow hits briefly stagger survivors,
interrupting movement and attacks; heavier enemies recover sooner. Headshots
deal double damage and flash a teal hit marker.
The title uses a locally stored original AI-generated illustration. The 3D scene uses procedural assets and vendored Three.js r128. The score, village birds, fountain and cavern echoes are synthesized locally in `soundscape.js`. `maze.js` handles
layouts and collision, `combat.js` handles enemy simulation and depth scaling,
and `game.js` handles rendering, input, travel, and session progression.

## Verification

`node check-syntax.js` checks both games pages and their first-party scripts.
`node tools/smoketest/run.js` includes the games directory in its startup checks.
After installing the existing `tools/smoketest` dependencies:

```sh
NODE_PATH=tools/smoketest/node_modules node --test games/lantern-labyrinth/tests/*.test.js
NODE_PATH=tools/smoketest/node_modules node games/lantern-labyrinth/design/playthrough.js 0 1 2
node games/lantern-labyrinth/design/model.js --check
```

Tests cover 120 generated mazes, exit reachability, loops, collision, a complete
walk to the exit, pause/resume, regeneration, camera heading and wall clearance,
paint raycasting and lifetime, jumping and landing, captured mouse and strafing,
arrow occlusion, enemy pursuit and rewards, shop limits, run resets, touch
cancellation, and the WebGL fallback.
They use real Three.js geometry and raycasting with a stub renderer; GPU output
still requires hands-on browser playtesting.

Health and damage growth taper after floor 5. A 450 ms recovery window prevents simultaneous hits. An otherwise lethal hit from full health leaves 1 HP. Coin rewards still grow quadratically. Deeper floors favor hunters and sentinels, including opening encounters and reinforcements. Movement speed grows gradually toward a 35% bonus so positioning remains viable.

Town buildings use individual weathered color palettes, painted shutters, window crossbars, timber braces, arched door surrounds, brass knockers, and carved eave brackets. The tower has a brass medallion and rooftop pennant.

`town.js` shares building shells, stair supports, floor slabs, and height-aware collision between rendering and movement. Building interiors use the existing WASD and jump controls.

Town visual polish includes warm directional sunlight with soft shadows, textured roofs, entrance lanterns, flower boxes, a raised fountain with collision, and broad surrounding hills. The procedural cloud shader is verified in the browser. The dungeon has amber sconces, illustrated oak doors, carved masonry and distinct landmarks across nine chamber types. The map labels explored rooms, marks discovered chests and offers an optional route through visible terrain.

Possible future iterations and deferred ideas are tracked in [NEXT-STEPS.md](NEXT-STEPS.md).
