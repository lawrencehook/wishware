/* Depth awards the four original village milestones. The five discoveries
   are earned separately, so the journal never assumes a particular choice. */
(function (root, factory) {
    'use strict';
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.Campaign = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const sister = 'Rowan';
    const intro = 'Bellwick’s well ran dry. Below lies a city with a map of streets we haven’t built. Take the teal Waygate to floor 1 and find the brass pump.';
    const projects = Object.freeze([
        { floor: 2, name: 'Light the square', benefit: '+10 max health' },
        { floor: 5, name: 'Reopen the forge', benefit: '+3 base damage' },
        { floor: 10, name: 'Open the market', benefit: '+25% coins from kills' },
        { floor: 15, name: 'Build the refuge', benefit: '+20 max health' }
    ].map(Object.freeze));
    const goals = [
        'Find lanterns on floor 2',
        'Meet Rowan at the bell on floor 5',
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
        'The carving shows a hundred roofs. This morning there were twelve. A brass pipe winds out of the carving and down the tunnel.',
        'Light spills across the square. A note from your sister Rowan reads, “Six miners at the bell on floor 5. Follow my scarf.”',
        'A loom clicks in an empty hall. Someone tied Rowan’s yellow scarf to the arch with the knot your mother taught you both.',
        'Your hand fits a print on a keystone. Through the arch, six voices count the strokes of a bell. One floor to go.',
        'Rowan leads six miners home. Bram relights the forge. The bell bears a mark you know from your mother’s quilt.',
        'A baker left a tray in the oven. The loaves are dust. Beside them lies a ticket for a crossing at dawn.',
        'Every house has a ticket with a different date. The last one is for a ferryman. His market road leads to floor 10.',
        'In a schoolroom, a child copied the lesson. “Beyond the crossing you can learn a lifetime in a breath.” Below it, “Even swimming?”',
        'The last page of the census is full of signatures. One family crossed its name out. You know the handwriting.',
        'Apple carts fill the square. A trader reads the tickets. The old kingdom chose Ascension, a world where everyone shares their memories.',
        'A family sleeps beneath a stall. You turn the census over. Under “Those who stayed” you find your own family name.',
        'At the timber yard on floor 15, the miners saw the same mark on a doorpost. There should be enough wood for beds.',
        'A child’s height is marked on a beam, year by year. Beside the last notch someone wrote “Learned to swim.”',
        'Why did your ancestors stay? A letter falls from the beam. In a child’s hand, “Can I grow up here first?”',
        'Every bed in Bellwick is full. Your ancestors chose this shore. If the bell called you across tonight, would you go?'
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
                ['Twelve roofs in Bellwick. I count a hundred on that map below the well. One has my chimney.', 'Take the teal Waygate. Open a chest or defeat the guardian for the pump. The lanterns are on floor 2.'],
                ['I lit the square. The shadows fall exactly where the map says they should.', 'Meet Rowan at the bell on floor 5. Check the map for passages you missed.'],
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
                ['One barrel left. I can make soup for all of us tonight. Tomorrow we’ll have to walk to the river.', 'Rest here for free. The first chest on floor 1 holds a discovery. The arrival stairs lead back home.'],
                ['Your lights brought a family in off the road. I’ve given them my room.', 'Find Rowan on floor 5. The stairs where you arrive can take you home to heal.'],
                ['Rowan ate two bowls standing up. At this rate we’re out of flour by Friday.', 'Reach the trade road on floor 10. Treasure chests restore a little health.'],
                ['The flour’s here! Now if I could just get these bedrolls off my kitchen floor…', 'Reach floor 15 for timber. The new beds grant 20 more max health.'],
                ['A little girl asked for the story of the crossing again. She always stops me at the part about swimming.', 'The new beds add 20 max health. The Inn still restores you for free.']
            ]
        },
        rowan: {
            name: sister, role: 'Bell keeper',
            // Rowan can only be met in town after the rescue on floor 5.
            lines: [
                null, null,
                ['That stitch on the bell. Mum made me unpick it twice before I got it right.', 'Take checkpoint 5 to reach the trade road on floor 10. We need supplies.'],
                ['I could share every memory I have of Mum across that gate. Would you still want to hear me tell her stories?', 'Bring up timber from floor 15 so the families in the square can sleep indoors.'],
                ['If you ever cross, ring twice. I want to know whether I can hear you from here.', 'Bellwick is a refuge now. Come home through any arrival stair whenever you like.']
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
