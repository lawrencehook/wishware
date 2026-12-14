const { test } = require('node:test');
const assert = require('node:assert/strict');
const Requests = require('../requests.js');
const Campaign = require('../campaign.js');
const Maze = require('../maze.js');
const { Run } = require('../combat.js');

function recordEvents(run) {
    return run.drainEvents().filter(event => Requests.record(run, event));
}

test('two real Wanderer kills and a visit to Kit pay for a Workshop upgrade before floor 2', () => {
    const run = new Run(Maze.dungeon(31, 'safe-passage'));
    const initial = Requests.status(run);
    assert.equal(initial.npc, 'guide');
    assert.equal(initial.count, 0);
    assert.equal(Requests.memory(run, 'guide'), '');
    for (let i = 1; i <= 2; i++) {
        const enemy = run.spawn('wanderer', run.maze.start);
        run.hurtEnemy(enemy, enemy.health);
        assert.deepEqual(recordEvents(run).map(e => e.type), ['kill']);
        assert.equal(Requests.status(run).count, i);
    }
    assert.equal(Requests.claim(run, 'guide'), null, 'cannot collect underground');
    assert.equal(Requests.record(run, { type: 'kill', tier: 'hunter' }), false);
    assert.equal(Requests.record(run, { type: 'treasure' }), false, 'a later request has not started');
    const town = new Run(Maze.town(), 0);
    town.coins = run.coins;
    town.requests = Requests.read(JSON.parse(JSON.stringify(run.requests)));
    assert.ok(Requests.status(town).ready);
    assert.equal(Requests.claim(town, 'smith'), null);
    assert.equal(town.coins, 8);
    const reward = Requests.claim(town, 'guide');
    assert.equal(reward.name, 'Kit');
    assert.ok(reward.thanks);
    assert.equal(Requests.claim(town, 'guide'), null);
    assert.equal(town.coins, town.cost('bow'));
    assert.equal(town.buy('bow'), true);
    assert.ok(Requests.memory(town, 'guide'));
    assert.equal(town.highestDepth, 1);
    assert.equal(Requests.status(town).npc, 'keeper');
});

test('a sealed chest advances the request only when the player actually takes the treasure', () => {
    const run = new Run(Maze.dungeon(31, 'cinnamon'));
    for (let i = 0; i < 2; i++) Requests.record(run, { type: 'kill' });
    const town = { depth: 0, requests: run.requests, coins: 0 };
    Requests.claim(town, 'guide');
    run.requests = town.requests;
    const chest = run.chests.find(c => c.guarded);
    run.openChest(chest);
    assert.equal(chest.state, 'guarded');
    for (const guard of run.enemies.filter(e => chest.guards.includes(e.id))) run.hurtEnemy(guard, guard.health);
    assert.equal(recordEvents(run).length, 0);
    assert.equal(Requests.status(run).count, 0);
    run.openChest(chest);
    assert.deepEqual(recordEvents(run).map(e => e.type), ['treasure']);
    assert.equal(Requests.status(run).ready, true);
    assert.equal(run.openChest(chest), false);
    assert.equal(recordEvents(run).length, 0);
});

test('successive favors remember each visit, require the right tier and wait for Rowan', () => {
    const hero = { depth: 0, coins: 0, highestDepth: 1 };
    const kill = { type: 'kill', tier: 'wanderer' }, chest = { type: 'treasure' };
    const favors = [
        ['guide', [kill, kill]], ['keeper', [chest]], ['smith', [{ type: 'kill', tier: 'sentinel' }]],
        ['guide', [chest, chest]], ['rowan', [{ type: 'kill', tier: 'guardian' }]]
    ];
    const visits = new Set();
    for (const [npc, events] of favors) {
        if (npc === 'rowan') {
            assert.equal(Requests.status(hero), null);
            hero.depth = 4; hero.highestDepth = 4;
            assert.equal(Requests.record(hero, events[0]), false);
            hero.depth = 0; hero.highestDepth = 5;
        }
        const task = Requests.status(hero);
        assert.equal(task.npc, npc);
        assert.equal(task.name, Campaign.dialogue(npc, hero.highestDepth).name);
        assert.ok(task.text && task.goal && task.hint && task.label);
        assert.equal(Requests.claim(hero, npc), null);
        assert.equal(Requests.record(hero, events[0]), false);
        const before = hero.coins;
        for (const event of events) {
            hero.depth = 1;
            if (task.tier) assert.equal(Requests.record(hero, kill), false);
            assert.equal(Requests.record(hero, event), true);
            hero.depth = 0;
            hero.requests = Requests.read(JSON.parse(JSON.stringify(hero.requests)));
        }
        assert.ok(Requests.status(hero).ready);
        const paid = Requests.claim(hero, npc);
        assert.equal(hero.coins, before + paid.coins);
        assert.equal(Requests.claim(hero, npc), null);
        const memory = Requests.memory(hero, npc);
        assert.ok(memory && !visits.has(memory));
        visits.add(memory);
    }
    assert.equal(Requests.status(hero), null);
    assert.equal(Requests.claim(hero, 'rowan'), null);
    hero.depth = 10;
    assert.equal(Requests.record(hero, chest), false);
    assert.equal(Requests.memory(hero, 'unknown'), '');
});

test('legacy and malformed progress starts with an unpaid request and cannot inject rewards', () => {
    for (const value of [undefined, null, '2', -1, 2.5, NaN, Infinity, 9999, { ready: true, coins: 99 }]) {
        assert.equal(Requests.read(value), 0);
        const hero = { depth: 0, requests: value, coins: 0 };
        assert.equal(Requests.status(hero).count, 0);
        assert.equal(Requests.claim(hero, 'guide'), null);
        assert.equal(hero.coins, 0);
    }
});
