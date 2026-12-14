'use strict';

// From the game directory, set NODE_PATH to ../../tools/smoketest/node_modules
// and run node design/playthrough.js [seed ...]. Seeds are unsigned integers.
// This is a scripted simulation with precise steering, not player timing data.
const assert = require('node:assert/strict');
const { openGame, press } = require('../tests/harness.js');

function play(seed) {
    assert.ok(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff, 'Expected a uint32 seed');
    const game = openGame({ town: true });
    const { api, window } = game;
    const cell = 3.2, ms = 40, times = {};
    let clock = 0;
    window.performance.now = () => clock;
    window.crypto.getRandomValues = array => { array[0] = seed; return array; };
    const mark = name => { times[name] = clock / 1000; };
    const element = id => window.document.getElementById(id);
    const distance = p => Math.hypot(p.x - api.position.x, p.z - api.position.z);
    const tap = code => { press(game, code); press(game, code, 'keyup'); };
    function tick() {
        assert.ok(clock < 90000, 'Exceeded the smoke run time limit');
        clock += ms;
        game.tick(clock);
        assert.equal(api.state.phase, 'playing');
        assert.deepEqual(game.errors, []);
    }
    function face(p, elevation = 0) {
        api.setHeading(Math.atan2(api.position.x - p.x, api.position.z - p.z), elevation);
    }
    function walk(x, z) {
        const destination = { x, z };
        press(game, 'KeyW');
        while (distance(destination) > 0.1) {
            if (element('travel').textContent.includes('Open door')) tap('KeyF');
            face(destination);
            tick();
        }
        press(game, 'KeyW', 'keyup');
    }
    try {
        assert.deepEqual(game.errors, []);
        element('play').click();
        tick();
        walk(22.4, 27.2);
        assert.match(element('travel').textContent, /Talk to Kit/);
        tap('KeyF');
        assert.match(element('favorTalk').textContent, /Safe passage/);
        tap('Escape');
        walk(22.4, 9);
        assert.match(element('travel').textContent, /Waygate/);
        tap('KeyF');
        element('checkpointChoices').querySelector('button').click();
        tick();
        mark('floor1');
        const { combat, maze } = api.state;
        assert.equal(api.state.depth, 1);
        assert.equal(maze.seed, seed.toString(36));

        // Follow the same exit route as the map. Pause when there's a nearby
        // visible enemy and track its center while holding the shoot key.
        const path = combat.entryRoute;
        let i = 0;
        while (!window.Requests.status(combat).ready) {
            const target = combat.enemies.filter(e => e.health > 0 && distance(e) < 16 && combat.clearLine(api.position, e))
                .sort((a, b) => distance(a) - distance(b))[0];
            if (!target) {
                assert.ok(i + 1 < path.length, 'No second encounter before the exit');
                const [x, z] = path[++i];
                walk(x * cell, z * cell);
                continue;
            }
            press(game, 'KeyJ');
            while (target.health > 0 && combat.clearLine(api.position, target)) {
                face(target, Math.atan2(target.height * 0.56 - api.state.camera.position.y, distance(target)));
                tick();
                if (combat.archeryXP && !times.firstKill) mark('firstKill');
            }
            press(game, 'KeyJ', 'keyup');
        }
        mark('requestReady');
        assert.ok(combat.archeryXP >= 70);
        for (const [x, z] of path.slice(0, i).reverse()) walk(x * cell, z * cell);
        assert.match(element('travel').textContent, /Return to town/);
        const earned = combat.coins;
        tap('KeyF');
        tick();
        assert.equal(api.state.depth, 0);
        walk(22.4, 27.2);
        tap('KeyF');
        assert.equal(element('speaker').textContent, 'Kit');
        assert.match(element('favorTalk').textContent, /\+8 coins/);
        const town = api.state.combat;
        assert.equal(town.coins, earned + 8);
        mark('claimed');
        tap('Escape');
        // Follow the central lane past the fountain, then head west to Bram.
        walk(22.4, 12.8);
        walk(17, 12.8);
        tap('KeyB');
        assert.equal(element('shopTitle').textContent, 'Workshop');
        assert.equal(element('buyBow').disabled, false);
        element('buyBow').click();
        assert.equal(town.bowLevel, 1);
        assert.equal(town.coins, earned + 8 - 16);
        mark('purchased');
        const saved = JSON.parse(window.localStorage.getItem('dungeon-progress-v1'));
        assert.equal(saved.bowLevel, 1);
        assert.equal(saved.requests, town.requests);
        assert.equal(saved.coins, town.coins);
        assert.equal(saved.highestDepth, 1);
        assert.deepEqual(game.errors, []);
        return { seed, ...times, earned, remaining: town.coins, hp: town.health };
    } catch (error) {
        error.message = 'Seed ' + seed + ', ' + clock / 1000 + 's, ' + api.state.phase +
            ', ' + JSON.stringify(api.position) + ' — ' + error.message;
        throw error;
    } finally { game.dom.window.close(); }
}

if (require.main === module) {
    const seeds = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [1, 2, 3];
    console.log('Scripted milestones in simulated seconds, excluding menu time.');
    console.table(seeds.map(play));
}
module.exports = { play };
