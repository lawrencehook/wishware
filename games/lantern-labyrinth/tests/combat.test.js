const test = require('node:test');
const assert = require('node:assert/strict');
const Maze = require('../maze.js');
const { Run } = require('../combat.js');

function arena() {
    const run = new Run(Maze.generate(31, 'combat-tests'));
    run.maze.grid = Array.from({ length: 9 }, (_, z) => Array.from({ length: 9 }, (_, x) => x === 0 || z === 0 || x === 8 || z === 8 ? 1 : 0));
    run.enemies = [];
    return run;
}

test('each run includes three ambient tiers and a guardian at the exit', () => {
    for (let seed = 0; seed < 20; seed++) {
        const maze = Maze.generate(31, String(seed)), run = new Run(maze);
        for (const tier of ['wanderer', 'hunter', 'sentinel', 'guardian']) assert.ok(run.enemies.some(e => e.tier === tier));
        const guardian = run.enemies.find(e => e.tier === 'guardian');
        assert.equal(guardian.x, maze.exit[0] * 3.2);
        assert.equal(guardian.z, maze.exit[1] * 3.2);
    }
});

test('the first dungeon encounter is a wanderer on the exit route, clear of doors', () => {
    for (const size of [19, 31, 51]) for (let seed = 0; seed < 12; seed++) {
        const maze = Maze.dungeon(size, 'entrance-' + seed);
        const run = new Run(maze);
        const first = run.enemies[0];
        assert.equal(first.tier, 'wanderer');
        const route = Maze.route(maze.grid, maze.start, maze.exit);
        assert.ok(route.slice(4, 6).some(([x, z]) => first.x === x * 3.2 && first.z === z * 3.2));
        assert.ok(Maze.canStand(maze.grid, first.x, first.z, 3.2, first.radius));
    }
    assert.deepEqual(new Run(Maze.town(), 0).entryRoute, []);
    assert.deepEqual(new Run(Maze.generate(31, 'classic')).entryRoute, []);
});

test('arrows hit the nearest enemy, award coins once, and respect walls', () => {
    const run = arena(), first = run.spawn('wanderer', [3, 2]), second = run.spawn('hunter', [4, 2]);
    const origin = { x: 3.2, y: 1, z: 6.4 }, direction = { x: 1, y: 0, z: 0 };
    assert.equal(run.shoot(origin, direction), true);
    assert.equal(run.shoot(origin, direction), false);
    run.updateArrows(0.5);
    assert.ok(first.health <= 0);
    assert.equal(second.health, second.maxHealth);
    assert.equal(run.coins, 4);
    run.hurtEnemy(first, 25);
    assert.equal(run.coins, 4);
    run.cooldown = 0;
    run.maze.grid[2][3] = 1;
    run.shoot(origin, direction);
    run.updateArrows(0.5);
    assert.equal(second.health, second.maxHealth);
    assert.equal(run.arrows.length, 0);
});

test('archery rewards kills once and the first level reduces hunter hits from three to two', () => {
    const run = arena();
    const hunter = run.spawn('hunter', [3, 2]);
    assert.equal(Math.ceil(hunter.health / run.damage), 3);
    run.hurtEnemy(hunter, 1);
    assert.equal(run.archeryXP, 0);
    run.hurtEnemy(hunter, hunter.health);
    run.hurtEnemy(hunter, 100);
    assert.equal(run.archeryXP, 65);
    assert.equal(run.archeryLevel, 1);
    assert.equal(run.nextLevelXP, 100);
    run.hurtEnemy(run.spawn('wanderer', [2, 2]), 25);
    assert.equal(run.archeryLevel, 2);
    assert.equal(run.levelXP, 0);
    assert.equal(run.nextLevelXP, 112);
    assert.equal(Math.ceil(hunter.maxHealth / run.damage), 2);
    const events = run.drainEvents();
    assert.deepEqual(events.filter(e => e.type === 'kill').map(e => e.xp), [65, 35]);
    assert.deepEqual(events.filter(e => e.type === 'levelUp'), [{ type: 'levelUp', level: 2, bonus: 3 }]);
    assert.equal(run.coins, 13);
    assert.equal(run.buy('bow'), false);
    run.hurtEnemy(run.spawn('wanderer', [2, 3]), 25);
    assert.equal(run.levelXP, 35);
    const preview = run.damageAtRank(1);
    assert.ok(run.buy('bow'));
    assert.equal(run.damage, preview);
    assert.equal(run.damage, 40);
    run.coins = 40;
    assert.ok(run.buy('heavy'));
    assert.equal(run.damage, 64);
});

test('greater depth awards more XP and carries excess through multiple levels', () => {
    const maze = Maze.dungeon(31, 'archery');
    const shallow = new Run(maze), deep = new Run(maze, 5);
    for (const run of [shallow, deep]) {
        const guardian = run.enemies.find(e => e.tier === 'guardian');
        run.hurtEnemy(guardian, guardian.health);
    }
    assert.ok(deep.archeryXP > shallow.archeryXP);
    assert.equal(deep.archeryLevel, 4);
    assert.equal(deep.levelXP, deep.archeryXP - 100 - 112 - 125);
    assert.deepEqual(deep.drainEvents().filter(e => e.type === 'levelUp'), [{ type: 'levelUp', level: 4, bonus: 9 }]);
    deep.archeryXP = Number.MAX_SAFE_INTEGER - 1;
    const enemy = deep.spawn('hunter', maze.start);
    deep.hurtEnemy(enemy, enemy.health);
    assert.equal(deep.archeryXP, Number.MAX_SAFE_INTEGER);
    assert.ok(Number.isSafeInteger(deep.damage));
    assert.ok(deep.levelXP < deep.nextLevelXP);
});

test('shop enforces prices, upgrade limits and fresh-run progression', () => {
    const run = arena();
    assert.equal(run.buy('bow'), false);
    run.coins = 500;
    for (let i = 0; i < 3; i++) assert.equal(run.buy('bow'), true);
    assert.equal(run.damage, 61);
    assert.equal(run.buy('bow'), true);
    assert.equal(run.damage, 73);
    assert.equal(run.buy('speed'), true);
    assert.ok(Math.abs(run.speed - 4.8) < 1e-9);
    assert.equal(run.buy('heal'), false);
    run.health = 20;
    assert.equal(run.buy('heal'), true);
    assert.equal(run.health, 100);
    run.health = 0;
    assert.equal(run.buy('heal'), false);
    const fresh = arena();
    assert.equal(fresh.coins, 0);
    assert.equal(fresh.damage, 25);
    assert.equal(fresh.speed, 4.4);
});

test('enemies pursue and attack with a cooldown while staying in corridors', () => {
    const run = arena(), enemy = run.spawn('hunter', [2, 2]);
    const player = { x: 12.8, z: 6.4 };
    for (let i = 0; i < 180; i++) {
        run.update(1 / 60, player);
        assert.ok(Maze.canStand(run.maze.grid, enemy.x, enemy.z, 3.2, enemy.radius));
    }
    assert.ok(enemy.x > 10);
    assert.equal(run.health, 89);
    run.update(1 / 60, player);
    assert.equal(run.health, 89);
});


test('sight interrupts patrol immediately and remembers only the last visible position', () => {
    const run = arena(), enemy = run.spawn('hunter', [2, 2]);
    enemy.path = [[1, 2]]; enemy.think = 1.5;
    run.update(0.05, { x: 15, z: 6.4 });
    assert.ok(enemy.x > 6.4, 'turns toward the player immediately');
    assert.equal(enemy.alert, 2.5);
    assert.deepEqual(enemy.lastSeen, [5, 2]);
    run.maze.grid[2][4] = 1;
    run.update(0.05, { x: 15, z: 8.2 });
    assert.ok(enemy.alert < 2.5 && enemy.alert > 0);
    assert.deepEqual(enemy.lastSeen, [5, 2], 'cannot track movement through stone');
    enemy.speed = 0;
    for (let i = 0; i < 52; i++) run.update(0.05, { x: 15, z: 6.4 });
    assert.equal(enemy.alert, 0, 'eventually returns to patrol');
    assert.equal(enemy.lastSeen, null);
});

test('each tier notices only nearby players, then drops pursuit beyond a one-tile buffer', () => {
    for (const tier of ['hunter', 'wanderer', 'sentinel', 'guardian', 'cinder']) {
        const run = arena(), enemy = run.spawn(tier, [2, 2]);
        Object.assign(enemy, { posted: true, heading: 0.4, postHeading: 0.4, chargeCooldown: 10 });
        const step = distance => run.update(0.05, { x: enemy.x + distance, z: enemy.z });
        step(enemy.notice + 0.1);
        assert.equal(enemy.alert, 0, tier);
        assert.equal(enemy.heading, 0.4);
        assert.equal(enemy.x, 6.4);
        step(enemy.notice - 0.1);
        assert.ok(enemy.alert > 0, tier);
        step(enemy.notice + 1);
        assert.equal(enemy.alert, 2.5);
        step(enemy.notice + 3.3);
        assert.equal(enemy.alert, 0, tier);
        assert.equal(enemy.lastSeen, null);
        for (let i = 0; i < 35; i++) step(enemy.notice + 1);
        assert.equal(enemy.heading, 0.4);
        assert.ok(Math.abs(enemy.x - 6.4) < 0.2);
    }
});

test('a hit beyond normal sight and investigation range provokes pursuit, even through a ward', () => {
    for (const ward of [false,true]) {
        const run = arena(), guardian = run.spawn('guardian', [1, 2]);
        guardian.ward = ward;
        const origin = {x:22.4, y:1, z:6.4};
        run.shoot(origin,{x:-1,y:0,z:0});
        for(let i=0;i<13;i++) run.updateArrows(.05);
        assert.equal(guardian.health === guardian.maxHealth,ward);
        assert.ok(guardian.alert>0);
        assert.deepEqual(guardian.lastSeen,[7,2]);
        const player={x:22.4,z:12.8};
        for(let i=0;i<60;i++)run.update(.05,player);
        assert.equal(guardian.alert,2.5);
        assert.deepEqual(guardian.lastSeen,[7,4]);
        assert.ok(guardian.x>3.2 && guardian.z>6.4);
        guardian.speed=0;
        run.maze.grid.forEach(row=>row[4]=1);
        player.z=6.4;
        run.update(.05,player);
        assert.deepEqual(guardian.lastSeen,[7,4]);
        for(let i=0;i<51;i++)run.update(.05,player);
        run.maze.grid[2][4]=run.maze.grid[3][4]=0;
        run.update(.05,player);
        assert.equal(guardian.alert,0);
        assert.equal(guardian.lastSeen,null);
    }
});

test('a partner outside its own radius ignores the call even on open ground', () => {
    const run = arena(), near = run.spawn('hunter', [4, 2]), far = run.spawn('hunter', [2, 2]);
    run.pair(near, far);
    run.update(0.05, { x: 19.2, z: 6.4 });
    assert.ok(near.alert > 0);
    assert.equal(far.alert, 0);
    assert.ok(!far.search);
});

test('stone blocks initial detection even at close range', () => {
    const run = arena(), enemy = run.spawn('wanderer', [2, 2]);
    run.maze.grid[2][3] = 1;
    run.update(0.05, { x: 12.8, z: 6.4 });
    assert.equal(enemy.alert, 0);
    assert.equal(enemy.lastSeen, null);
});


test('deeper dungeon floors increase enemy danger and rewards', () => {
    const maze = Maze.dungeon(31, 'depth');
    const shallow = new Run(maze, 1), deep = new Run(maze, 4);
    for (const tier of ['wanderer', 'hunter', 'sentinel', 'guardian']) {
        const a = shallow.spawn(tier, maze.start), b = deep.spawn(tier, maze.start);
        assert.ok(b.health > a.health); assert.ok(b.damage > a.damage); assert.ok(b.coins > a.coins);
    }
});


test('a surviving enemy staggers on hit, cannot move or attack, then recovers', () => {
    const run = arena(), enemy = run.spawn('hunter', [2, 2]);
    enemy.attack = 0;
    run.hurtEnemy(enemy, 10);
    const player = { x: enemy.x + 0.8, z: enemy.z }, x = enemy.x;
    for (let i = 0; i < 6; i++) run.update(0.05, player);
    assert.equal(enemy.x, x); assert.equal(run.health, 100); assert.ok(enemy.stagger > 0);
    for (let i = 0; i < 7; i++) run.update(0.05, player);
    assert.equal(enemy.stagger, 0); assert.ok(run.health < 100);
    const guardian = run.spawn('guardian', [5, 5]); run.hurtEnemy(guardian, 10);
    assert.ok(guardian.stagger > 0 && guardian.stagger < enemy.staggerDuration);
});

test('headshots deal twice body damage and cannot bypass a closed door', () => {
    function fire(height, blocked = false) {
        const run = arena(), enemy = run.spawn('sentinel', [3, 2]);
        // Face the shooter. The paired eyes sit at .63 of the field
        // scarab's height, with its feelers extending into the old air shot.
        enemy.heading = Math.PI / 2;
        if (blocked) run.maze.grid.blocked = new Set(['2,2']);
        run.shoot({ x: 3.2, y: height * enemy.height, z: 6.4 }, { x: 1, y: 0, z: 0 });
        run.updateArrows(0.3);
        return { damage: enemy.maxHealth - enemy.health, events: run.drainEvents() };
    }
    const body = fire(0.45), head = fire(0.63);
    assert.equal(body.damage, 25); assert.equal(head.damage, 50);
    assert.ok(head.events.some(e => e.type === 'hit' && e.headshot));
    assert.equal(fire(0.63, true).damage, 0);
    assert.equal(fire(0.85).damage, 0);
});

test('sentinel telegraphs a fixed-direction charge, can be dodged, and stops at walls', () => {
    const run = arena(), enemy = run.spawn('sentinel', [2, 2]); enemy.chargeCooldown = 0;
    const player = { x: 12.8, z: 6.4 };
    run.update(0.05, player); assert.equal(enemy.chargePhase, 'windup'); assert.equal(enemy.x, 6.4);
    player.z = 12.8;
    for (let i = 0; i < 17; i++) run.update(0.05, player);
    assert.equal(enemy.chargePhase, 'rush'); assert.equal(enemy.z, 6.4, 'charge does not track a dodge');
    run.maze.grid[2][4] = 1;
    for (let i = 0; i < 10; i++) run.update(0.05, player);
    assert.equal(enemy.chargePhase, 'recover'); assert.equal(run.health, 100);
    assert.ok(Maze.canStand(run.maze.grid, enemy.x, enemy.z, 3.2, enemy.radius));
    enemy.chargePhase = 'windup'; run.hurtEnemy(enemy, 10); assert.equal(enemy.chargePhase, 'idle');
});

test('treasure pays once and sealed chests require defeating their guards', () => {
    const run = new Run(Maze.dungeon(31, 'chests'));
    const plain = run.chests.find(c => !c.guarded), sealed = run.chests.find(c => c.guarded);
    assert.ok(plain && sealed);
    assert.equal(run.openChest(plain), true); const coins = run.coins;
    assert.equal(run.openChest(plain), false); assert.equal(run.coins, coins);
    assert.equal(run.openChest(sealed), true); assert.equal(run.coins, coins);
    assert.equal(run.openChest(sealed), false);
    for (const id of sealed.guards) run.hurtEnemy(run.enemies.find(e => e.id === id), 10000);
    const before = run.coins; assert.equal(run.openChest(sealed), true); assert.equal(run.coins, before + sealed.reward);
});

test('bow choices trade damage and recovery; piercing cannot pass walls or hit an enemy twice', () => {
    const run = arena(); run.coins = 200;
    assert.ok(run.buy('quick')); assert.equal(run.damage, 20);
    assert.ok(run.buy('heavy')); assert.equal(run.damage, 40);
    const paid = run.coins; assert.ok(run.buy('quick')); assert.equal(run.coins, paid, 'switching owned bows is free');
    assert.ok(run.buy('piercing'));
    const first = run.spawn('sentinel', [3, 2]), second = run.spawn('sentinel', [4, 2]), third = run.spawn('sentinel', [6, 2]);
    run.maze.grid[2][5] = 1;
    run.shoot({ x: 3.2, y: 0.6, z: 6.4 }, { x: 1, y: 0, z: 0 }); run.updateArrows(0.65);
    assert.equal(first.health, first.maxHealth - run.damage); assert.equal(second.health, second.maxHealth - run.damage);
    assert.equal(third.health, third.maxHealth); assert.equal(run.arrows.length, 0);
});

test('damage and vitality upgrades continue far beyond the old cap', () => {
    const run = arena(); run.coins = 1000000;
    for (let i = 0; i < 100; i++) { assert.ok(run.buy('bow')); assert.ok(run.buy('vitality')); }
    assert.equal(run.bowLevel, 100); assert.equal(run.damage, 1225); assert.equal(run.maxHealth, 2100);
    const next = run.cost('bow'); assert.ok(Number.isFinite(next)); assert.ok(run.buy('bow'));
});

test('multishot fires a symmetric horizontal fan on one cooldown, with reduced per-arrow damage', () => {
    const run = arena(); run.coins = 500;
    assert.ok(run.buy('multishot'));
    const origin = { x: 10, y: 1.5, z: 10 }, direction = { x: 0, y: 0.6, z: -0.8 };
    run.shoot(origin, direction); assert.equal(run.arrows.length, 3);
    assert.ok(run.arrows.every(a => a.vy === 19.2 && a.damage === 16));
    assert.ok(Math.abs(run.arrows[0].vx + run.arrows[2].vx) < 1e-10);
    assert.equal(run.arrows[1].vx, 0); assert.equal(run.shoot(origin, direction), false);
    run.arrows = []; run.cooldown = 0; assert.ok(run.buy('multishot')); run.shoot(origin, direction);
    assert.equal(run.arrows.length, 5); assert.equal(run.buy('multishot'), false);
    assert.equal(run.drainEvents().filter(e => e.type === 'shot').length, 2);
});

 test('depth scaling stays substantial beyond early floors and shifts the ambient mix', () => {
    const maze = Maze.dungeon(31, 'long-progression');
    let previous = null;
    for (const depth of [1, 5, 10, 25, 50, 100]) {
        const run = new Run(maze, depth), enemy = run.spawn('wanderer', maze.start);
        if (previous) {
            assert.ok(enemy.health > previous.health * 1.5);
            assert.ok(enemy.damage > previous.damage);
            assert.ok(enemy.coins > previous.coins);
            assert.ok(enemy.speed > previous.speed);
        }
        assert.ok(enemy.speed < 1.25 * 1.35, 'speed growth remains bounded');
        previous = enemy;
    }
    const shallow = new Run(maze, 1), deep = new Run(maze, 20);
    const count = run => Array.from({ length: 2000 }, () => run.ambientTier()).filter(t => t === 'sentinel').length;
    assert.ok(count(deep) > count(shallow) * 2);
    const floor5 = new Run(maze, 5).spawn('wanderer', maze.start);
    assert.equal(floor5.health, 109);
    assert.equal(floor5.damage, 16);
 });

test('market bonus applies on revisited floors at kill time and agrees with the reward display', () => {
    const run = arena();
    const enemy = run.spawn('hunter', [2, 2]);
    run.highestDepth = 10;
    run.hurtEnemy(enemy, enemy.health);
    assert.equal(run.coins, 11);
    assert.equal(run.drainEvents().find(event => event.type === 'kill').coins, 11);
    assert.equal(run.damage, 28);
    assert.equal(run.maxHealth, 110);
    run.highestDepth = 15;
    assert.equal(run.maxHealth, 130);
});

test('hunter moths weave at range, fly straight up close, and remain inside the arena', () => {
    const run = arena(), hunter = run.spawn('hunter', [2, 2]);
    const target = { x: 15, z: 6.4 };
    let previous = target.x - hunter.x, maxDrift = 0;
    for (let i = 0; i < 60; i++) {
        run.update(0.05, target);
        const remaining = Math.hypot(hunter.x - target.x, hunter.z - target.z);
        assert.ok(remaining < previous);
        assert.ok(Maze.canStand(run.maze.grid, hunter.x, hunter.z, 3.2, hunter.radius));
        previous = remaining;
        maxDrift = Math.max(maxDrift, Math.abs(hunter.z - target.z));
    }
    assert.ok(maxDrift > 0.25);
    target.x = hunter.x + 2.2; target.z = hunter.z;
    run.update(0.05, target);
    assert.equal(hunter.z, target.z);
});

test('the bell guardian warns before striking, respects distance and cover, and can be interrupted', () => {
    for (const response of ['stay', 'retreat', 'cover', 'interrupt']) {
        const run = arena(), guard = run.spawn('guardian', [2, 2]);
        guard.attack = 0;
        if (response === 'cover') { guard.x = 7.4; guard.z = 8.8; }
        const player = { x: guard.x + 2.2, z: guard.z };
        const origin = guard.x;
        for (let i = 0; i < 10; i++) run.update(0.05, player);
        assert.ok(guard.bellClock > 0);
        assert.equal(guard.x, origin);
        assert.equal(run.health, 100);
        if (response === 'retreat') player.x = guard.x + 2.5;
        if (response === 'cover') {
            // Both actors are on clear tiles but a corner interrupts the line of sight.
            player.x = 9.1; player.z = 7.6;
            run.maze.grid[3][3] = 1;
            assert.ok(Maze.canStand(run.maze.grid, player.x, player.z, 3.2, 0.32));
            assert.equal(run.clearLine(guard, player), false);
        }
        if (response === 'interrupt') run.hurtEnemy(guard, 10, true);
        for (let i = 0; i < 12; i++) run.update(0.05, player);
        assert.equal(guard.bellClock, 0);
        assert.equal(run.health, response === 'stay' ? 100 - guard.damage : 100, response);
        assert.equal(run.drainEvents().filter(e => e.type === 'damage').length, response === 'stay' ? 1 : 0);
    }
});

test('campaign enemies remain threatening without lethal full-health hits, even on a charge', () => {
    const maze = Maze.dungeon(31, 'threat');
    let previous = 0;
    for (let depth = 1; depth <= 15; depth++) {
        const run = new Run(maze, depth);
        for (const enemy of run.enemies) {
            const peak = enemy.tier === 'sentinel' ? Math.round(enemy.damage * 1.5) : enemy.damage;
            assert.ok(peak < run.maxHealth, enemy.tier + ' on floor ' + depth);
        }
        const guard = run.enemies.find(e => e.tier === 'guardian');
        assert.ok(guard.damage > previous);
        previous = guard.damage;
        if (depth % 5 === 0) {
            assert.deepEqual([guard.health, guard.damage], {
                5: [1308, 49], 10: [3213, 73], 15: [5568, 98]
            }[depth]);
        }
    }
});

test('one grace window covers simultaneous contact, bell and charge hits and reports the source', () => {
    const run = arena(), player = { x: 7.4, z: 6.4 };
    const first = run.spawn('wanderer', [2, 2]);
    const second = run.spawn('hunter', [2, 2]);
    const guard = run.spawn('guardian', [2, 2]);
    const sentinel = run.spawn('sentinel', [2, 2]);
    first.attack = second.attack = 0;
    guard.bellClock = 0.01;
    sentinel.chargePhase = 'rush'; sentinel.chargeClock = 0.4; sentinel.chargeX = 1;
    run.update(0.05, player);
    assert.equal(run.health, 100 - first.damage);
    assert.equal(guard.bellClock, 0);
    assert.equal(sentinel.chargePhase, 'recover');
    assert.ok(second.attack > 0, 'an absorbed attack still goes on cooldown');
    assert.deepEqual(run.drainEvents(), [{ type: 'damage', amount: first.damage, x: 6.4, z: 6.4 }]);
    for (let i = 0; i < 8; i++) run.update(0.05, player);
    run.hurtPlayer(second, second.damage);
    assert.equal(run.health, 93, 'still protected at 400 ms');
    run.update(0.05, player);
    run.hurtPlayer(second, second.damage);
    assert.equal(run.health, 82, 'a new hit lands at 450 ms');
});

test('an otherwise lethal endless hit leaves one health only when starting full', () => {
    const run = new Run(Maze.dungeon(31, 'deep-hits'), 100);
    const guard = run.enemies.find(e => e.tier === 'guardian');
    assert.ok(guard.damage > run.health);
    const full = run.health;
    run.hurtPlayer(guard, guard.damage);
    assert.equal(run.health, 1);
    assert.deepEqual(run.drainEvents(), [{ type: 'damage', amount: full - 1, x: guard.x, z: guard.z }]);
    run.time += 0.5;
    run.hurtPlayer(guard, guard.damage);
    assert.equal(run.health, 0);
    assert.equal(run.drainEvents()[0].amount, 1);
    run.time += 0.5;
    run.health = full - 1;
    run.hurtPlayer(guard, guard.damage);
    assert.equal(run.health, 0);
});

test('the landing isolates one Wanderer, while later rooms hold seeded encounters away from doors and loot', () => {
    for (const depth of [1, 5, 10]) for (let i = 0; i < 30; i++) {
        const map = Maze.dungeon(31, 'groups-' + i);
        const run = new Run(map, depth);
        const room = e => Maze.roomAt(map, e.x / 3.2, e.z / 3.2)?.kind;
        const inRoom = kind => run.enemies.filter(e => room(e) === kind);
        const atStart = { x: map.start[0] * 3.2, z: map.start[1] * 3.2 };
        if (depth === 1) {
            const visible = run.enemies.filter(e => run.clearLine(atStart, e) && Math.hypot(e.x - atStart.x, e.z - atStart.z) < 24);
            assert.deepEqual(visible.map(e => e.tier), ['wanderer']);
            assert.deepEqual(inRoom('hall').map(e => e.tier), ['wanderer', 'wanderer']);
        }
        assert.equal(inRoom('descent')[0].tier, 'guardian');
        assert.ok(inRoom('foundry').some(e => e.tier === 'sentinel'));
        assert.ok(inRoom('chapel').some(e => e.caster));
        assert.equal(run.enemies.filter(e => e.caster).length, depth === 1 ? 1 : depth === 5 ? 2 : 3);
        for (const kind of ['barracks', 'mine']) {
            const pair = inRoom(kind).filter(e => e.partner);
            assert.equal(pair.length, 2);
            assert.equal(pair[0].id, pair[1].partner);
            assert.equal(pair[1].id, pair[0].partner);
        }
        for (const enemy of run.enemies) {
            assert.ok(Maze.canStand(map.grid, enemy.x, enemy.z, 3.2, enemy.radius));
            assert.ok(!run.chests.some(c => c.x === enemy.x && c.z === enemy.z));
        }
    }
});

test('a pair shares a sighting and approaches from opposite sides without tracking through walls', () => {
    const run = arena(), a = run.spawn('hunter', [2, 2]), b = run.spawn('hunter', [2, 3]);
    run.pair(a, b);
    const x = 6.4;
    run.update(0.05, { x: 15, z: 8 });
    assert.ok(a.x > x && b.x > x);
    assert.ok(a.z < 6.4 && b.z > 9.6);
    // Start a new encounter with b behind a column.
    Object.assign(a, { alert: 0, x, z: 6.4 });
    Object.assign(b, { alert: 0, x, z: 9.6, lastSeen: null });
    run.maze.grid[3][3] = 1;
    run.update(0.05, { x: 15, z: 6.4 });
    assert.equal(a.alert, 2.5);
    assert.equal(b.alert, 0);
    assert.deepEqual(b.search.goal, [5, 2]);
    run.maze.grid[2][3] = 1;
    run.update(0.05, { x: 15, z: 9.6 });
    assert.deepEqual(b.search.goal, [5, 2]);
});

test('Cinder marks stay on the original spot and give time to move, interrupt or take cover', () => {
    for (const action of ['wait', 'dodge', 'interrupt', 'cover']) {
        const run = arena(), moth = run.spawn('cinder', [2, 2]);
        const player = { x: 16, z: 6.4 };
        for (let i = 0; i < 20; i++) run.update(0.05, player);
        assert.ok(moth.markClock > 0.8, 'starts with a visible warning');
        assert.equal(moth.markX, player.x);
        assert.equal(moth.markZ, player.z);
        if (action === 'dodge') player.z += 2.2;
        if (action === 'interrupt') run.hurtEnemy(moth, 1);
        if (action === 'cover') run.maze.grid[2][4] = 1;
        for (let i = 0; i < 15; i++) run.update(0.05, player);
        assert.equal(moth.markZ, 6.4);
        assert.equal(run.health, 100);
        for (let i = 0; i < 8; i++) run.update(0.05, player);
        assert.equal(moth.markClock, 0);
        assert.equal(run.health, action === 'wait' ? 100 - moth.damage : 100, action);
    }
});

test('Cinder spells do not stack and a sealed chest raises the stakes beyond floor one', () => {
    const run = arena();
    const a = run.spawn('cinder', [2, 2]), b = run.spawn('cinder', [2, 3]);
    for (let i = 0; i < 20; i++) run.update(0.05, { x: 16, z: 6.4 });
    assert.equal([a, b].filter(e => e.markClock > 0).length, 1);
    run.hurtEnemy(a, a.health);
    assert.equal(a.markClock, 0);
    assert.equal(run.coins, Math.round(9 * 1.5));
    for (const depth of [1, 2]) {
        const floor = new Run(Maze.dungeon(31, 'sealed'), depth);
        const plain = floor.chests.find(c => !c.guarded), sealed = floor.chests.find(c => c.guarded);
        assert.equal(sealed.reward, plain.reward * 1.5);
        assert.ok(floor.openChest(sealed));
        const guards = floor.enemies.filter(e => sealed.guards.includes(e.id));
        assert.equal(guards.filter(e => e.caster).length, depth - 1);
        assert.equal(guards[0].partner, guards[1].id);
        assert.ok(guards.every(g => !g.alert && g.search.goal[0] === sealed.room.cx && g.search.goal[1] === sealed.room.cz));
    }
});

test('two distinct claimed treasures open the stairs even with a living guardian', () => {
    for (let seed = 0; seed < 20; seed++) {
        const run = new Run(Maze.dungeon(19, String(seed)));
        const [first, second] = run.chests.filter(c => !c.guarded);
        assert.ok(run.openChest(first));
        assert.equal(run.openChest(first), false);
        assert.ok(run.sealed);
        assert.ok(run.openChest(second));
        assert.equal(run.sealed, false);
    }
});

test('a distant echo survives stagger but leaves a safe sidestep', () => {
    for (const dodge of [false, true]) {
        const run = arena(), guardian = run.spawn('guardian', [5, 3]);
        const player = { x: 6.4, z: 9.6 };
        run.hurtEnemy(guardian, 1);
        run.update(0.05, player);
        assert.ok(!guardian.echoClock);
        run.hurtEnemy(guardian, 1);
        run.update(0.05, player);
        assert.ok(guardian.echoClock > 1);
        guardian.stagger = 2;
        if (dodge) player.z += 3.2;
        for (let i = 0; i < 29; i++) run.update(0.05, player);
        assert.equal(run.health === run.maxHealth, dodge);
    }
});
