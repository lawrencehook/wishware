/* Optional favors run alongside the main campaign. The current favor is
   already active when you set out. Only collecting its reward needs a visit. */
(function (root, factory) {
    'use strict';
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.Requests = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const requests = [
        {
            id: 'crossing', npc: 'guide', name: 'Kit', title: 'Safe passage',
            event: 'kill', goal: 'Defeat enemies', target: 2, coins: 8,
            text: 'Two little faces at the gate every morning. They’re waiting for their dad. Can you clear a path for him?',
            hint: 'Defeat any two enemies. The arrival stairs take you straight back to me.',
            thanks: 'He made it through! They ran so fast they left both their shoes behind.',
            memory: 'Those two wave at me every morning now. So does their dad.'
        },
        {
            id: 'spice', npc: 'keeper', name: 'Tansy', title: 'A pinch of home',
            event: 'treasure', goal: 'Loot a chest', target: 1, coins: 12,
            text: 'The flood took our cinnamon. I hid a spare tin in a chest below. Imagine how good this inn could smell.',
            hint: 'Try a side passage beyond Pillar Hall. Look for an amber chest on the map.',
            thanks: 'Smell that? The first batch of cinnamon buns is yours. Mind the hot tray.',
            memory: 'The smell of your cinnamon buns brought half the square in for breakfast.'
        },
        {
            id: 'hinges', npc: 'smith', name: 'Bram', title: 'A door that holds',
            event: 'kill', tier: 'sentinel', goal: 'Defeat a Sentinel', target: 1, coins: 20,
            text: 'The inn door bangs in every gust. Give me a Sentinel’s brass and I’ll make hinges your grandchildren will use.',
            hint: 'Watch for a Sentinel to crouch. Step sideways and catch it as it recovers.',
            thanks: 'Hear that? Me neither. First quiet night Tansy’s had since the flood.',
            memory: 'That brass hinge still turns without a squeak.'
        },
        {
            id: 'portraits', npc: 'guide', name: 'Kit', title: 'Faces at the gate',
            event: 'treasure', goal: 'Loot two chests', target: 2, coins: 24,
            text: 'I used to sketch every new arrival. There’s paper and charcoal in the supply chests below. Will you look?',
            hint: 'Claim treasure from two chests. You can split the search across expeditions.',
            thanks: 'That’s you on the first page. Hold still. I’ve almost got your nose right.',
            memory: 'Your portrait’s on page one. We’re already on our second book.'
        },
        {
            id: 'chime', npc: 'rowan', name: 'Rowan', title: 'A smaller bell',
            event: 'kill', tier: 'guardian', goal: 'Defeat a guardian', target: 1, coins: 40, unlock: 5,
            text: 'The children want a bell they can reach. A guardian’s bell would fit right under the inn window.',
            hint: 'Find a guardian near the far stairs on any floor. Leave the ring before it strikes.',
            thanks: 'I hung it low. The smallest girl stood on her toes and rang it twice for you.',
            memory: 'Every time you come home, the children take turns ringing your bell.'
        }
    ];

    // Each step represents one earned mark or one hand-in. Save only its
    // index, never reward amounts or NPC names. Keep existing steps in order.
    const steps = [];
    for (const request of requests) {
        for (let count = 0; count <= request.target; count++) {
            const ready = count === request.target;
            const label = ready ? 'Talk to ' + request.name + ' · +' + request.coins + ' coins'
                : request.goal + ' · ' + count + '/' + request.target;
            steps.push(Object.freeze({ ...request, count, ready, label }));
        }
        request.after = steps.length;
    }
    function read(value) {
        return Number.isSafeInteger(value) && value >= 0 && value <= steps.length ? value : 0;
    }
    function status(hero) {
        const step = steps[read(hero.requests)];
        return step && (hero.highestDepth || 1) >= (step.unlock || 1) ? step : null;
    }
    function record(hero, event) {
        if (!(hero.depth > 0)) return false;
        const step = status(hero);
        if (!step || step.ready || event?.type !== step.event || (step.tier && step.tier !== event.tier)) return false;
        hero.requests = read(hero.requests) + 1;
        return true;
    }
    function claim(hero, npcId) {
        const step = status(hero);
        if (hero.depth !== 0 || !step?.ready || step.npc !== npcId) return null;
        hero.coins += step.coins;
        hero.requests = read(hero.requests) + 1;
        return step;
    }
    function memory(hero, npcId) {
        const progress = read(hero.requests);
        for (let i = requests.length - 1; i >= 0; i--) {
            const request = requests[i];
            if (request.npc === npcId && progress >= request.after) return request.memory;
        }
        return '';
    }
    return Object.freeze({ read, status, record, claim, memory });
});
