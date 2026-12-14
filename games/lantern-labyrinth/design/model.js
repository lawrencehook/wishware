'use strict';

// Run with "node design/model.js" from the game directory. No browser or saved game required.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const Maze = require('../maze.js');
const { Run } = require('../combat.js');

const samples = 100;
const campaign=require('../campaign-floor');
const cell = 3.2;
const seed = (i, depth) => 'balance-v1-' + i + '-' + depth;
const mean = values => Number((values.reduce((n, x) => n + x, 0) / values.length).toFixed(1));

function openingCosts() {
    const maze = campaign.create(seed(0, 1));
    const run = new Run(maze, 1);
    let killsToLevel2, killsToUpgrade;
    const upgradePrice = run.cost('bow');
    for (let n = 1; n <= 100; n++) {
        const wanderer = run.spawn('wanderer', maze.start);
        run.hurtEnemy(wanderer, wanderer.health);
        if (!killsToLevel2 && run.archeryLevel >= 2) killsToLevel2 = n;
        if (!killsToUpgrade && run.coins >= upgradePrice) killsToUpgrade = n;
        if (killsToLevel2 && killsToUpgrade) return { killsToLevel2, killsToUpgrade, upgradePrice };
    }
    throw new Error('Opening goals are unreachable within 100 Wanderer kills.');
}

// Stress test a stationary hero in a crowded room. Find a clear cell with
// several nearby enemies, breaking ties by shortest total approach distance.
function crowdTest(i, depth) {
    const run = new Run(campaign.create(seed(i, depth), depth), depth);
    let player, attackers = [], best = Infinity;
    for (const room of run.maze.rooms) for (const [x, z] of room.cells) {
        const point = { x: x * cell, z: z * cell };
        const near = run.enemies.filter(e => Math.hypot(e.x - point.x, e.z - point.z) <= 2 * cell);
        if (near.length < attackers.length || near.some(e => e.x === point.x && e.z === point.z)) continue;
        const distance = near.reduce((total, e) => total + Math.hypot(e.x - point.x, e.z - point.z), 0);
        if ((near.length === attackers.length && distance >= best) || !near.every(e => run.clearLine(point, e))) continue;
        player = point; attackers = near; best = distance;
    }
    assert.ok(player && attackers.length);
    run.enemies = attackers;
    let first = null, hits = 0;
    for (let frame = 0; frame < 100 && (first === null || frame < first + 9); frame++) {
        run.update(0.05, player);
        hits += run.drainEvents().filter(e => e.type === 'damage').length;
        if (hits > 0 && first === null) first = frame;
    }
    assert.ok(first !== null && first <= 91);
    const burst = { attackers: attackers.length, multipleHitsPct: hits > 1 ? 100 : 0, defeatsPct: run.health <= 0 ? 100 : 0 };
    for (let frame = 9; frame < 40; frame++) run.update(0.05, player);
    return { ...burst, defeatsAfter2sPct: run.health <= 0 ? 100 : 0 };
}

function averages(rows) {
    const result = {};
    for (const key of Object.keys(rows[0])) {
        result[key] = mean(rows.map(row => row[key]));
        assert.ok(Number.isFinite(result[key]), 'Invalid metric ' + key);
    }
    return result;
}

// This player takes a direct path, skips optional loot, and visits the shop
// only at campaign milestones. Spend on alternating damage and vitality ranks.
function partialClear(run, player) {
    run.archeryXP = player.xp;
    run.bowLevel = player.bow;
    run.vitalityLevel = player.vitality;
    run.coins = player.coins;
    if ([2, 5, 10, 15].includes(run.depth)) {
        while (run.buy(run.bowLevel <= run.vitalityLevel ? 'bow' : 'vitality')) {}
    }
    const guardian = run.enemies.find(e => e.tier === 'guardian');
    const metrics = {
        mixedShots: Math.ceil(guardian.health / run.damage),
        mixedHitsToDefeatPlayer: Math.ceil(run.maxHealth / guardian.damage),
        mixedDamageRank: run.bowLevel,
        mixedVitalityRank: run.vitalityLevel
    };
    const distances = Maze.paths(run.maze.grid, run.maze.start).distance;
    const steps = e => distances.get([Math.round(e.x / cell), Math.round(e.z / cell)].join(','));
    const near = run.enemies.filter(e => e !== guardian).sort((a, b) => steps(a) - steps(b));
    for (const e of near.slice(0, Math.ceil(near.length / 3))) run.hurtEnemy(e, e.health);
    Object.assign(player, { xp: run.archeryXP, bow: run.bowLevel, vitality: run.vitalityLevel, coins: run.coins });
    return metrics;
}

function measureFloor(i, depth, hero) {
    const maze = campaign.create(seed(i, depth), depth);
    const run = new Run(maze, depth);
    run.highestDepth = depth;
    run.archeryXP = hero.xp;
    const guardian = run.enemies.find(e => e.tier === 'guardian');
    const route = run.entryRoute;
    assert.ok(guardian && route.length > 1, 'Each generated floor needs a guardian and a route.');
    const isDoor = p => maze.grid.blocked.has(p.join(','));
    if (depth === 1) {
        const starter = run.enemies[0];
        const stop = route.findIndex(([x, z]) => x * cell === starter.x && z * cell === starter.z);
        assert.ok(starter.tier === 'wanderer' && stop > 0, 'Review the opening model after changing starter placement.');
        hero.visible = run.clearLine({ x: maze.start[0] * cell, z: maze.start[1] * cell }, starter);
        hero.door = route.slice(0, stop).some(isDoor);
    }

    // Compare two buying policies for the same player XP and enemy stats at entry.
    const guardianShots = Math.ceil(guardian.health / run.damage);
    run.coins = hero.wallet;
    run.bowLevel = hero.rank;
    while (run.coins >= run.cost('bow')) {
        assert.ok(run.cost('bow') > 0 && run.buy('bow'));
    }
    const walletAtEntry = run.coins;
    const metrics = {
        routeSteps: route.length - 1,
        doors: route.filter(isDoor).length,
        enemies: run.enemies.length,
        casters: run.enemies.filter(e => e.caster).length,
        pairs: run.enemies.filter(e => e.partner).length / 2,
        sealedChestBonus: run.chests.find(c => c.guarded).reward - run.chests.find(c => !c.guarded).reward,
        guardianHP: guardian.health,
        guardianDamage: guardian.damage,
        maxHealth: run.maxHealth,
        guardianHitsToDefeatPlayer: Math.ceil(run.maxHealth / guardian.damage),
        guardianShots,
        upgradedShots: Math.ceil(guardian.health / run.damage),
        bowRank: run.bowLevel,
        archeryLevel: run.archeryLevel
    };
    // Settle rewards through the real combat API, excluding reinforcements and chests.
    for (const enemy of [...run.enemies]) run.hurtEnemy(enemy, enemy.health);
    metrics.xp = run.archeryXP - hero.xp;
    metrics.coins = run.coins - walletAtEntry;
    hero.xp = run.archeryXP;
    hero.wallet = run.coins;
    hero.rank = run.bowLevel;
    return { ...metrics, ...partialClear(new Run(maze, depth), hero.mixed) };
}

const heroes = Array.from({ length: samples }, () => ({
    xp: 0, wallet: 0, rank: 0, mixed: { xp: 0, coins: 0, bow: 0, vitality: 0 }
}));
const floors = [];
for (let depth = 1; depth <= 15; depth++) {
    const runs = heroes.map((hero, i) => measureFloor(i, depth, hero));
    floors.push({ depth, ...averages(runs) });
}

const report = {
    samples,
    opening: {
        starterVisiblePct: mean(heroes.map(hero => hero.visible ? 100 : 0)),
        doorBeforeStarterPct: mean(heroes.map(hero => hero.door ? 100 : 0)),
        ...openingCosts()
    },
    floors,
    crowds: [1, 5, 10, 15].map(depth => ({
        depth, ...averages(heroes.map((_, i) => crowdTest(i, depth)))
    })),
    assumptions: [
        `Seeded model, ${samples} layouts per depth. Values are means, rounded to one decimal.`,
        'Routes use shortest grid paths with doors counted as traversable. Visibility uses line of sight from spawn, independent of camera direction.',
        'Opening kill counts assume only floor 1 Wanderers. Upgrade means the first Workshop damage rank.',
        'XP and coins include the entire initial roster, including the guardian. No chests, extra spawns, deaths or repeat floors.',
        'Cinder Moths earn a higher bounty. The separate sealed chest premium excludes the two guards and is omitted from all shopping budgets.',
        'Campaign bonuses apply as each floor is reached. Incoming hits assume full health, no vitality purchases and no healing.',
        'Guardian shots count body hits at floor entry with prior XP and a balanced bow. Upgraded shots spend all affordable prior earnings on damage ranks between floors.',
        'The mixed scenario clears the nearest third of non-guardians. It alternates damage and vitality purchases on arrival at floors 2, 5, 10 and 15.',
        'Crowd tests measure the first 0.45 and 2 seconds of damage at a crowded room tile with a stationary player and no Vitality purchases.',
        'This baseline excludes skill points, ward hits and the use of Sweep or Chime.',
        'This models reward and difficulty budgets. Actual completion times and player choices require playtests.'
    ]
};
const filename = path.join(__dirname, 'balance.json');
const json = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) {
    assert.ok(fs.readFileSync(filename, 'utf8').replace(/\r\n/g, '\n') === json, 'Regenerate balance.json with node design/model.js');
} else {
    fs.writeFileSync(filename, json);
}
