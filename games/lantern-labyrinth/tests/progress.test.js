const { test } = require('node:test');
const assert = require('node:assert/strict');
const Progress = require('../progress.js');
const Maze = require('../maze.js');
const { Run } = require('../combat.js');
test('saved upgrades round-trip, reset, and reject corrupt or out-of-range data', () => {
    let value = null;
    const storage = { getItem: () => value, setItem: (_, next) => { value = next; } };
    assert.deepEqual(Progress.read(storage), { bowLevel: 0, speedLevel: 0, coins: 0 });
    Progress.write(storage, { bowLevel: 2, speedLevel: 1, coins: 37 });
    assert.deepEqual(Progress.read(storage), { bowLevel: 2, speedLevel: 1, coins: 37 });
    value = '{bad'; assert.equal(Progress.read(storage).bowLevel, 0);
    value = JSON.stringify({ version: 1, bowLevel: -999, speedLevel: -1, coins: '37' });
    assert.deepEqual(Progress.read(storage), { bowLevel: 0, speedLevel: 0, coins: 0 });
    value = JSON.stringify({ version: 1, bowLevel: 3, speedLevel: 9, coins: 1e200, multishotLevel: 5, highestDepth: 1e200, vitalityLevel: Number.MAX_SAFE_INTEGER });
    assert.deepEqual(Progress.read(storage), { multishotLevel: 2, vitalityLevel: 90071992547409, highestDepth: 1000000, bowLevel: 3, speedLevel: 3, coins: Number.MAX_SAFE_INTEGER });
    Progress.write(storage, { bowLevel: 0, speedLevel: 0, coins: 0 }); assert.equal(Progress.read(storage).coins, 0);
    assert.equal(Progress.write({ setItem() { throw Error('blocked'); } }, {}), false);
});
test('deep checkpoint progress and guardian payouts persist beyond the original save limits', () => {
    let value;
    const storage = { getItem: () => value, setItem: (_, v) => { value = v; } };
    const run = new Run(Maze.dungeon(31, 'endless', 20000), 20000);
    const guardian = run.enemies.find(e => e.tier === 'guardian');
    run.hurtEnemy(guardian, guardian.health);
    assert.ok(run.coins > 100000000);
    assert.ok(Progress.write(storage, run));
    const restored = Progress.read(storage);
    assert.equal(restored.highestDepth, 20000);
    assert.equal(restored.coins, run.coins);
});
test('floor cache retains revisited checkpoints and evicts the least recent floor', () => {
    const floors = new Map();
    for (let i = 1; i <= 15; i++) Progress.cacheFloor(floors, i, { depth: i });
    const checkpoint = floors.get(5);
    Progress.cacheFloor(floors, 5, checkpoint);
    for (let i = 16; i <= 21; i++) Progress.cacheFloor(floors, i, { depth: i });
    assert.equal(floors.get(5), checkpoint);
    assert.equal(floors.has(6), false);
    for (let i = 22; i <= 1000; i++) Progress.cacheFloor(floors, i, { depth: i });
    assert.equal(floors.size, 15);
    assert.equal(floors.has(5), false);
    assert.equal(floors.get(1000).depth, 1000);
});
test('the village map is revealed once, even while the player keeps moving', () => {
    const map = Maze.town();
    Progress.reveal(map, { x: 0, z: 0 });
    assert.equal(map.visited.size, map.size * map.size);
    map.visited.add = () => assert.fail('already explored');
    Progress.reveal(map, { x: 10, z: 20 });
});
test('archery restores from total XP and accepts older saves without an XP field', () => {
    let value = JSON.stringify({ version: 1, coins: 37 });
    const storage = { getItem: () => value, setItem: (_, v) => { value = v; } };
    const hero = Object.assign(new Run(Maze.town(), 0), Progress.read(storage));
    assert.equal(hero.archeryLevel, 1);
    assert.equal(hero.coins, 37);
    hero.archeryXP = 215;
    assert.ok(Progress.write(storage, hero));
    const restored = Object.assign(new Run(Maze.town(), 0), Progress.read(storage));
    assert.equal(restored.archeryLevel, 3);
    assert.equal(restored.levelXP, 3);
    assert.equal(restored.damage, 31);
    for (const archeryXP of [-4, '100', 1.5, null]) {
        value = JSON.stringify({ version: 1, archeryXP, archeryLevel: 999 });
        Object.assign(restored, Progress.read(storage));
        assert.equal(restored.archeryLevel, 1);
        assert.equal(restored.archeryXP, 0);
    }
    value = JSON.stringify({ version: 1, archeryXP: 1e200 });
    Object.assign(restored, Progress.read(storage));
    assert.ok(Number.isSafeInteger(restored.archeryXP));
    assert.ok(Number.isSafeInteger(restored.nextLevelXP));
});
test('fog remembers visited cells without revealing through closed doors', () => {
    const map = Maze.dungeon(31, 'fog'), run = new Run(map), door = map.doors[0];
    const dx = door.axis === 'x' ? 1 : 0, dz = door.axis === 'z' ? 1 : 0;
    const before = { x: (door.x - dx) * 3.2, z: (door.z - dz) * 3.2 };
    const beyond = `${door.x + dx},${door.z + dz}`;
    Progress.reveal(map, before, (a, b) => run.clearLine(a, b), { yaw: Math.atan2(-dx, -dz) });
    assert.equal(map.visited.has(beyond), false);
    const seen = map.visited.size; map.grid.blocked.delete(`${door.x},${door.z}`);
    Progress.reveal(map, before, (a, b) => run.clearLine(a, b), { yaw: Math.atan2(-dx, -dz) });
    assert.ok(map.visited.has(beyond)); assert.ok(map.visited.size >= seen);
});

test('bow unlocks and equipped style survive saving; unowned styles cannot be restored', () => {
    let value;
    const storage = { getItem: () => value, setItem: (_, v) => { value = v; } };
    Progress.write(storage, { bowLevel: 1, speedLevel: 0, coins: 42, bowStyle: 'quick', bowUnlocks: ['balanced', 'quick'] });
    const saved = Progress.read(storage); assert.equal(saved.bowStyle, 'quick'); assert.ok(saved.bowUnlocks.includes('quick'));
    value = JSON.stringify({ version: 1, bowStyle: 'heavy', bowUnlocks: ['quick', 'bogus'] });
    assert.equal(Progress.read(storage).bowStyle, 'balanced'); assert.equal(Progress.read(storage).bowUnlocks.includes('bogus'), false);
});

test('exploration follows camera direction, pitch and occlusion, and remembers previous views', () => {
    const size = 15, map = { size, grid: Array.from({ length: size }, () => Array(size).fill(0)) };
    const player = { x: 7 * 3.2, z: 7 * 3.2 }, line = (a, b) => Progress.visible(map, a, b);
    Progress.reveal(map, player, line, { yaw: 0 });
    assert.ok(map.visited.has('7,4')); assert.equal(map.visited.has('7,10'), false); assert.equal(map.visited.has('10,7'), false);
    Progress.reveal(map, player, line, { yaw: Math.PI }); assert.ok(map.visited.has('7,10')); assert.ok(map.visited.has('7,4'));
    map.visited.clear(); map.grid[5][7] = 1;
    Progress.reveal(map, player, line, { yaw: 0 }); assert.ok(map.visited.has('7,5')); assert.equal(map.visited.has('7,4'), false);
    map.visited.clear(); Progress.reveal(map, player, line, { pitch: 1.3 });
    assert.equal(map.visited.has('7,10'), false); assert.equal(map.visited.has('7,4'), false);
});
