const test = require('node:test');
const assert = require('node:assert/strict');
const { openGame, press } = require('./harness.js');

function visitSpring(game) {
    const { api } = game;
    const pool = api.state.world.getObjectByName('Healing spring');
    assert.ok(pool);
    const { x, z } = pool.position;
    assert.equal(game.window.MazeWorld.roomAt(api.state.maze, x / 3.2, z / 3.2).kind, 'cistern');
    assert.ok(game.window.MazeWorld.canStand(api.state.maze.grid, x, z, 3.2));
    Object.assign(api.position, { x, z });
    return pool;
}

test('spring keeps a charge at full health and heals once without consuming the Cistern chest', () => {
    const game = openGame({ town: true }), { api, window } = game;
    try {
        // Drowned Harp seed 2 places a chest in the cistern.
        window.crypto.getRandomValues = a => { a[0] = 2; return a; };
        api.start();
        api.openShop('waygate');
        assert.equal(api.fastTravel(1), true);
        const { combat, maze } = api.state;
        const chest = combat.chests.find(c => c.room.kind === 'cistern');
        assert.ok(chest);
        const pool = visitSpring(game);
        const prompt = () => window.document.getElementById('travel').textContent;
        const water = pool.children.find(o => o.material?.color.getHex() === 0x1faea9);
        assert.ok(water);
        game.tick(window.performance.now() + 40);
        assert.match(prompt(), /Health full/);
        press(game, 'KeyF');
        assert.ok(!maze.springUsed);
        combat.health = 12;
        game.tick(window.performance.now() + 80);
        assert.match(prompt(), /Drink once.*35 health/);
        press(game, 'KeyF');
        assert.equal(combat.health, 47);
        assert.equal(water.material.color.getHex(), 0x304557);
        assert.match(prompt(), /Spring spent/);
        press(game, 'KeyF');
        assert.equal(combat.health, 47);
        assert.equal(chest.state, 'closed');
        Object.assign(api.position, { x: chest.x, z: chest.z });
        press(game, 'KeyF');
        assert.notEqual(chest.state, 'closed');
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('a spent spring stays spent on revisits, with independent charges on new floors and after defeat', () => {
    const game = openGame({ town: true }), { api, window } = game;
    try {
        window.crypto.getRandomValues = a => { a[0] = 1; return a; };
        const enter = () => {
            api.openShop('waygate');
            assert.equal(api.fastTravel(1), true);
            visitSpring(game);
        };
        api.start(); enter();
        api.state.combat.health = 99;
        window.document.getElementById('travel').click();
        assert.equal(api.state.combat.health, 100);
        assert.equal(api.state.maze.springUsed, true);
        const [sx, sz] = api.state.maze.start;
        Object.assign(api.position, { x: sx * 3.2, z: sz * 3.2 });
        press(game, 'KeyF');
        assert.equal(api.state.depth, 0);
        assert.equal(api.state.world.getObjectByName('Healing spring'), undefined);
        enter();
        api.state.combat.health = 10;
        press(game, 'KeyF');
        assert.equal(api.state.combat.health, 10);
        const guardian = api.state.combat.enemies.find(e => e.tier === 'guardian');
        api.state.combat.hurtEnemy(guardian, guardian.health);
        const [ex, ez] = api.state.maze.exit;
        Object.assign(api.position, { x: ex * 3.2, z: ez * 3.2 });
        press(game, 'KeyF');
        assert.equal(api.state.depth, 2);
        visitSpring(game);
        const before = api.state.combat.health;
        press(game, 'KeyF');
        assert.equal(api.state.combat.health, before + 39);
        api.die(); api.start(); enter();
        assert.ok(!api.state.maze.springUsed);
        assert.equal('springUsed' in JSON.parse(window.localStorage.getItem('dungeon-progress-v1')), false);
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});
