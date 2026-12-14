/* Family debut floors and proposed encounters. The first tag is locomotion.
   IDs match the original silhouette sheet and stay fixed across revisions. */
(() => {
    'use strict';
    function family(number, floor, type, tags, stages) {
        return {
            id: 'monster-' + String(number).padStart(2, '0'), floor, type, tags,
            stages: stages.map(([name, description]) => ({ name, description }))
        };
    }

    window.lineages = [
        family(4, 1, 'Critter', ['Grounded'], [
            ['Wax Pup', 'Sniffs out fallen wax. When its wick dips, step aside to dodge one short hop.'],
            ['Lantern Mouse', 'Scampers from lamp to lamp. Catch it warming its paws beneath the next light.'],
            ['Rushwick', 'Springs twice from a single crouch. A sputtering flame warns of the second leap.'],
            ['Torchrunner', 'Leaves sparks where it lands. Lead it in a wide circle to keep a path clear.'],
            ['Keeper of Embers', 'Calls its pack to a ring of sparks. Scatter the ring with Chime before they pounce.']
        ]),
        family(1, 2, 'Critter', ['Aerial', 'Magic'], [
            ['Dusk Moth', 'Follows lantern glow in a lazy arc. Step back when the wings fold together.'],
            ['Flutterwing', 'Circles just outside reach. Face the brighter wing to meet its banking dive.'],
            ['Vesper Crown', 'Sets down a stolen light as bait. Shoot the wings above it before they close.'],
            ['Night Sovereign', 'Directs smaller moths with flashing eyespots. Interrupt the flash to scatter its escort.'],
            ['Eclipse Monarch', 'Dims the room while its wings spread. Strike the central eye to bring the light back.']
        ]),
        family(2, 4, 'Construct', ['Grounded'], [
            ['Coal Beetle', 'Guards a bed of coals. Circle its shell to reach the warm grate.'],
            ['Cinder Shell', 'Turns its plates toward the last hit. Change sides while it digs in.'],
            ['Kilnback', 'Vents heat before charging. Sidestep the rush and hit the exposed furnace.'],
            ['Traveling Forge', 'Stops to repair its shell at a brazier. Ring Chime to spoil the repair.'],
            ['Smelter Regent', 'Opens its plates in sequence. Follow the moving vent around its body to keep it cooling.']
        ]),
        family(6, 6, 'Critter', ['Rooted', 'Magic'], [
            ['Pond Pip', 'A tadpole taps the water with its tail. Step out of the marked pool.'],
            ['Gillwhisker', 'The froglet sounds a note and sends a low ripple across the pad. Jump the wave.'],
            ['Reed Choir', 'Its throat fills like a lantern. Sidestep the tongue and watch for a sweep on either flank.'],
            ['Briar Cantor', 'The horned toad sings to nearby allies before lashing out with a low tongue sweep.'],
            ['Lotus King', 'The lotus opens with a rolling wave. Jump the outer crest and leave the final burst.']
        ]),
        family(3, 8, 'Construct', ['Aerial', 'Magic'], [
            ['Bell Drop', 'Drops when its shadow contracts. Keep walking until the clapper hits stone.'],
            ['Chapel Weight', 'Bounces once after landing. Wait for the second impact to approach.'],
            ['Toll Diver', 'Swings above the aisle before plunging. Strike the exposed clapper on its way back up.'],
            ['Vault Knell', 'Each impact wakes another hanging bell. Watch the ropes tighten to find a quiet aisle.'],
            ['Last Toll', 'Sends a low ripple across the nave. Jump the ripple and catch the clapper before it retracts.']
        ]),
        family(5, 10, 'Critter', ['Grounded'], [
            ['Threadling', 'Stretches a silk tripline across the doorway. Jump the glinting strand.'],
            ['Lace Spinner', 'Retraces a disturbed thread to investigate. Pluck one from cover to draw it away.'],
            ['Lace Mother', 'Hangs a clutch above the web. Sever the pale anchor to lower the brood safely.'],
            ['Silk Matron', 'Wraps a wounded hatchling in a cocoon. Cut the binding before the hatchling recovers.'],
            ['Weaver of Bridges', 'Spins a crossing over a pit. Break its far anchor after the brood gathers in the middle.']
        ]),
        family(9, 13, 'Critter', ['Swimming', 'Magic'], [
            ['Brook Thread', 'Patrols one channel. The bright tail turns a moment before the head follows.'],
            ['Wake Runner', 'Leaps from pool to pool. Wait beside the landing ripple for a clean hit.'],
            ['Ribbon Eel', 'Weaves around pillars to flank you. Follow its bright tip to predict which side it takes.'],
            ['Mirror Eel', 'Leaves an echo in the water. Only the living eel sends ripples against the current.'],
            ['River Serpent', 'Loops around an island and pulls the water inward. Cross its tail as the loop closes.']
        ]),
        family(20, 16, 'Humanoid', ['Grounded', 'Construct'], [
            ['Tin Pilgrim', 'Marches to a little drumbeat. Move past when it stops to salute.'],
            ['Shoulder Guard', 'Two pilgrims share a shield. The rider wobbles when the bearer changes direction.'],
            ['Tin Procession', 'The top pilgrim leads the stack. Sweep the base to tip the leader into reach.'],
            ['Marching Chapter', 'Splits into two short columns. Lure them through a narrow passage to jam the march.'],
            ['Parade Marshal', 'Calls scattered pilgrims back into formation. Interrupt the drummer before the final beat.']
        ]),
        family(16, 19, 'Plant', ['Rooted'], [
            ['Rosebud', 'Opens toward approaching footsteps. Retreat a pace when its first thorn lifts.'],
            ['Sailing Bloom', 'Sheds a petal into the breeze. Watch the drifting pollen to predict its path.'],
            ['Rosewake', 'Each loose petal can take root. Clear the seeds with Sweep before they sprout.'],
            ['Briar Nursery', 'Links new buds to its roots. Sever the pink runners to keep the parent from healing.'],
            ['Rose of Returning', 'Regrows from the last surviving bud. Leave one withered corner clear for the final approach.']
        ]),
        family(13, 22, 'Spirit', ['Aerial', 'Critter'], [
            ['Rain Cap', 'Water drips before it falls. Sidestep the growing puddle.'],
            ['Veil Drifter', 'Trails a stinging veil. Approach from the direction it is traveling.'],
            ['Drowned Parasol', 'Floats down and spreads its veil across the floor. Strike the cap before it opens.'],
            ['Undertow Mantle', 'Draws nearby travelers under its canopy. Put a column between you and the pull.'],
            ['Queen of Rain', 'Lifts a curtain of falling water. Find the dry seam and pass through to the crown.']
        ]),
        family(7, 25, 'Magic', ['Aerial', 'Construct'], [
            ['Ice Bead', 'One shard circles an icy core. Cross its orbit just behind the shard.'],
            ['Winter Dial', 'Reverses its orbit when frost flashes. Pause at the rim until the new direction is clear.'],
            ['Icebound Orrery', 'Two rings turn at different speeds. Approach as their openings line up.'],
            ['Glass Astronomer', 'Flings a shard along a tangent. Watch the etched line to see where it will travel.'],
            ['Moon of Still Water', 'Locks its rings into an icy cage. Hit the radiant moon through a gap to thaw the bars.']
        ]),
        family(12, 28, 'Critter', ['Grounded', 'Plant'], [
            ['Briar Fawn', 'Stamps before darting into cover. Let it run past and follow the shaking leaves.'],
            ['Thorn Buck', 'Sweeps its antlers across one side. Step toward the lowered shoulder.'],
            ['Thornhart', 'Turns broadside to hold a bridge. Draw it under a low arch to snag its crown.'],
            ['Grove Warden', 'Plants a thorn hedge along its route. Slip through the gap left by its hooves.'],
            ['Stag of the Old Wood', 'Grows a new bough after each charge. Catch the branches in stone before they flower.']
        ]),
        family(24, 31, 'Magic', ['Swimming', 'Critter'], [
            ['Drain Drop', 'Rolls toward the lowest grate. Intercept it on the slope.'],
            ['Pearl Pair', 'Two drops rush to meet. Pass behind one to avoid the splash between them.'],
            ['Gutter Pearls', 'Gathers into a watching face. Chime disperses the drops and exposes the pupil.'],
            ['Sluice Swarm', 'Divides at a fork and reforms downstream. Reach the meeting point before both halves arrive.'],
            ['The Living Well', 'Pulls loose pearls into a rising tide. Scatter each incoming cluster to drain the well.']
        ]),
        family(10, 34, 'Magic', ['Aerial', 'Spirit'], [
            ['Loose Leaf', 'Folds into a dart when the ink dries. Step across the crease line.'],
            ['Runaway Chapter', 'Sails on a gust of pages. Watch for the heavy sheet that lags behind.'],
            ['The Unwritten', 'Breaks apart into blank pages. Find the single inked heart among them.'],
            ['Errant Index', 'Moves its heart between sheets. Follow the traveling ink stain when the pages touch.'],
            ['Library of One', 'Replays your last three footsteps as ink bursts. Circle wide and strike as the final word dries.']
        ]),
        family(30, 37, 'Construct', ['Grounded'], [
            ['Loose Spring', 'Compresses before a short vault. Move after the coils touch.'],
            ['Skipjack', 'Bounces off the first wall it meets. Stand clear of the reflected path.'],
            ['Windspool', 'Vaults over low cover. Close in as it winds itself back up.'],
            ['Coil Courier', 'Carries a spark to a waiting machine. Intercept the landing to stop the delivery.'],
            ['Master of Tension', 'Strings a spring between two walls. Strike an anchor to release the tension before it snaps.']
        ]),
        family(18, 40, 'Spirit', ['Rooted', 'Critter'], [
            ['Downy Mourner', 'The owlet tilts its mask and marks the ground beneath you.'],
            ['Dusk Sentry', 'The sentry watches from its perch. Its second strike lands to one side.'],
            ['Mourning Fan', 'The owl spreads its wings. Leave the mark and jump the low sweep.'],
            ['Veiled Oracle', 'The folded mantle shields the oracle before it casts a reflected mark and a shard.'],
            ['Court of Echoes', 'The golden fan opens into a shifting ring. Watch for the second ring on the opposite side.']
        ]),
        family(29, 43, 'Critter', ['Rooted'], [
            ['Drain Bud', 'Snaps at heavy footsteps. A ring of bubbles marks the edge of its reach.'],
            ['Gutter Jaw', 'Bites twice before sinking. Wait for the teeth to vanish to cross the grate.'],
            ['Magenta Maw', 'Opens from the center outward. Follow the closing teeth back toward the middle.'],
            ['Tunnel Gullet', 'Moves between linked drains. Track the raised grates to spot its next opening.'],
            ['Mouth of the Deep', 'Draws debris toward its throat. Lure a rolling stone into the jaws to wedge them open.']
        ]),
        family(22, 46, 'Spirit', ['Swimming', 'Humanoid'], [
            ['Little Oarsman', 'Rows across a shallow pool. Step past the oar after its stroke.'],
            ['Fog Pilot', 'Lays false lights across the water. Follow the ones that cast a reflection.'],
            ['Ferry Wisp', 'Leaves stepping stones that vanish in reverse order. Wait for a full crossing before committing.'],
            ['Toll Collector', 'Halts halfway and turns its lantern red. Chime calls the ferry back to shore.'],
            ['Ferryman of Names', 'Sends two boats in opposite directions. Board the one whose bell answers your call.']
        ]),
        family(28, 49, 'Humanoid', ['Grounded', 'Magic'], [
            ['Wax Child', 'Melts into a puddle when startled. Follow the floating wick to find where it will rise.'],
            ['Candle Double', 'Shapes a second body from spilled wax. Only the original casts a shadow.'],
            ['Wax Twins', 'Trade places when their flames meet. Track the shadow through the crossing.'],
            ['Tallow Dancers', 'Draw a hot ribbon between them. Break the connection by leading them around a pillar.'],
            ['Keepers of the Vigil', 'Each rekindles the other. Separate the pair and extinguish both during the same dance.']
        ]),
        family(25, 52, 'Construct', ['Rooted', 'Magic'], [
            ['Chapel Pipe', 'A rising note lights one strip of floor. Step off the strip before the flare.'],
            ['Twin Stops', 'Alternates two lanes. Move into the lane that just sounded.'],
            ['Chapel Organ', 'Builds a chord across the aisle. Use the unlit pipe to locate a safe lane.'],
            ['Choirmaster', 'Repeats a melody backward. Retrace the safe notes as the lights return.'],
            ['Cathedral Voice', 'Holds the final chord until its pipes fall quiet. Interrupt the glowing soloist to open a crossing.']
        ]),
        family(19, 55, 'Magic', ['Aerial', 'Spirit'], [
            ['Wandering Shadow', 'Dims one lamp at a time. Catch the loose spark before it fades.'],
            ['Gilded Crescent', 'Drinks light along its arc. Stay on the bright side as it turns.'],
            ['Pocket Eclipse', 'Stores lantern glow in orbiting sparks. Touch a spark to reclaim its light.'],
            ['Midnight Sun', 'Swallows its sparks one by one. Follow the shrinking orbit inward to recover them.'],
            ['The Longest Night', 'Three satellites darken the refuge bells. Return a spark to each bell to break the eclipse.']
        ])
    ];
})();
