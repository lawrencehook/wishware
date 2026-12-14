/* Reaching a floor completes its project, even on a short or fatal expedition.
   Derive everything from the existing depth record so old saves work too. */
(function (root, factory) {
    'use strict';
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.Campaign = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const sister = 'Rowan';
    const intro = 'Your sister Rowan went below to bring the miners home. Two rings mean she’s alive. Rebuild Bellwick into a refuge, starting with lanterns from floor 2.';
    const projects = Object.freeze([
        { floor: 2, name: 'Light the square', benefit: '+10 max health' },
        { floor: 5, name: 'Reopen the forge', benefit: '+3 base damage' },
        { floor: 10, name: 'Open the market', benefit: '+25% coins from kills' },
        { floor: 15, name: 'Build the refuge', benefit: '+20 max health' }
    ].map(Object.freeze));
    const goals = [
        'Find lanterns on floor 2',
        'Rescue Rowan on floor 5',
        'Reach the trade road on floor 10',
        'Find timber on floor 15',
        'Bellwick is safe · Explore deeper'
    ];
    // Shared frozen snapshots keep per-frame HUD reads allocation-free.
    const stages = goals.map((goal, index) => Object.freeze({
        title: projects[index]?.name ?? 'A home for everyone',
        goal,
        target: projects[index]?.floor ?? null,
        projects: index,
        total: projects.length,
        complete: index === projects.length
    }));
    function status(highestDepth) {
        if (!Number.isSafeInteger(highestDepth)) return stages[0];
        const next = projects.findIndex(project => project.floor > highestDepth);
        return stages[next < 0 ? projects.length : next];
    }

    const log = [
        intro,
        'Two rings echo up the shaft. Rowan is alive. Find the far stairs to reach the lantern store on floor 2.',
        'Kit hauls the lanterns up. Bellwick glows again. In the crate lid, Rowan carved “Six miners trapped on floor 5.”',
        'A yellow scarf marks the trail. You tied that knot for Rowan the winter she broke her wrist.',
        'Six voices are counting. A seventh calls your name. One more flight of stairs.',
        'Rowan pulls you into a hug. The six miners ride the gate home with her. By dawn Bram has the forge roaring.',
        'A merchant’s cart lies on its side. The sacks still smell of apples.',
        'A chalk arrow points down. “Market road, floor 10.” The same mark is stitched on Tansy’s flour sacks.',
        'You find a toll book. The last caravan bound for Bellwick turned back in the flood.',
        'Wheel tracks cut through the silt. Beyond the stairs, a mule brays.',
        'You lead the first caravan through the gate. By noon the square is full of apple stalls.',
        'A family sleeps under a stall awning. Tansy wants a bed for everyone who comes through the gate.',
        'The miners remember a timber yard on floor 15. Its beams once held up a whole mountain.',
        'A beam bears Bram’s mark. The oak is dry at the heart, even after the flood.',
        'You smell fresh-cut pine. A chain rattles below. The old timber hoist still works.',
        'The last bed goes in. Rowan rings twice. This time every window in Bellwick answers with a light.'
    ];
    function journal(depth) {
        if (!Number.isSafeInteger(depth) || depth < 0) return intro;
        return log[Math.min(depth, log.length - 1)];
    }

    // Each line couples a local consequence to a concrete next action.
    const cast = {
        guide: {
            name: 'Kit', role: 'Guide',
            lines: [
                ['The flood took our lights. If Rowan gets the miners out tonight, how will they find us?', 'Take the teal Waygate to floor 1. Follow the far stairs to floor 2 for lanterns.'],
                ['I hung the first light in your window. Rowan’ll know it from a mile off.', 'Find Rowan on floor 5. Use the map to spot passages you missed.'],
                ['Seven people came through the gate. I counted twice. All seven!', 'Start at checkpoint 5. Find the trade road on floor 10 to bring food in.'],
                ['The traders brought tents. Good for a night. We need roofs that last a winter.', 'Take the gate to floor 10. The timber yard is on floor 15.'],
                ['I used to count the people coming home. Now I count the ones who stay.', 'The refuge is complete. Every fifth floor still unlocks a Waygate stop.']
            ]
        },
        smith: {
            name: 'Bram', role: 'Smith',
            lines: [
                ['My apprentices are down there. Six of them. You’ll know their lanterns by the little brass feet.', 'Reach floor 2 to light the square. At the Workshop, 16 coins buys your first damage rank.'],
                ['Six lanterns on six hooks. I’ll keep the fire ready for the hands that made them.', 'Rowan’s on floor 5. When a Sentinel crouches, step sideways to dodge its charge.'],
                ['Hear that hammer? Youngest of the six. Never could keep time.', 'The forge adds 3 base damage. Spend coins at the Workshop before heading for floor 10.'],
                ['A trader wants twelve bed frames by morning. I can make the nails. Can you find the wood?', 'Reach the timber yard on floor 15. Start from checkpoint 10.'],
                ['Every bed has six little brass feet. They insisted.', 'The forge bonus stacks with Mastery levels and Workshop ranks.']
            ]
        },
        keeper: {
            name: 'Tansy', role: 'Innkeeper',
            lines: [
                ['I put a bowl out for Rowan. Don’t you dare let the soup go cold.', 'Rest at the Inn for free. Then bring up lanterns from floor 2.'],
                ['Your lights brought a family in off the road. I’ve given them my room.', 'Find Rowan on floor 5. The stairs where you arrive can take you home to heal.'],
                ['Rowan ate two bowls standing up. At this rate we’re out of flour by Friday.', 'Reach the trade road on floor 10. Treasure chests restore a little health.'],
                ['The flour’s here! Now if I could just get these bedrolls off my kitchen floor…', 'Reach floor 15 for timber. The new beds grant 20 more max health.'],
                ['Last night I heard a child ask for a bedtime story. First time since the flood.', 'The new beds add 20 max health. The Inn still restores you for free.']
            ]
        },
        rowan: {
            name: sister, role: 'Bell keeper',
            // Rowan can only be met in town after the rescue on floor 5.
            lines: [
                null, null,
                ['I saw our window through the gate. Even down there, I knew which light was ours.', 'Take checkpoint 5 to reach the trade road on floor 10. We need supplies.'],
                ['The first traders brought apples. I saved the crooked one for you, like always.', 'Bring up timber from floor 15 so the families in the square can sleep indoors.'],
                ['Two rings used to mean “come find me.” Now they mean “there’s room.”', 'Bellwick is a refuge now. Come home through any arrival stair whenever you like.']
            ]
        }
    };
    function dialogue(id, highestDepth) {
        if (!Object.prototype.hasOwnProperty.call(cast, id)) return null;
        const { name, role, lines } = cast[id];
        const line = lines[status(highestDepth).projects];
        return line ? { name, role, text: line[0], hint: line[1] } : null;
    }

    return Object.freeze({ sister, intro, projects, status, journal, dialogue });
});
