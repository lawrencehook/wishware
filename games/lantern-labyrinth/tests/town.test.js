const { test } = require('node:test');
const assert = require('node:assert/strict');
const Maze = require('../maze.js');
const Town = require('../town.js');
const Progress = require('../progress.js');
test('town is completely revealed even with no sightline', () => {
    const map = Maze.town(); Progress.reveal(map, { x: 0, z: 0 }, () => false);
    assert.equal(map.visited.size, map.size ** 2);
});
test('the old square opens directly onto a continuous southern and eastern meadow walk', () => {
    const map = Maze.town(), town = Town.build(map);
    const open = map.grid.flat().filter(cell => !cell).length;
    assert.ok(open > 2 * 119, 'more than double the original exterior');
    assert.equal(Maze.paths(map.grid, map.start).distance.size, open);
    const tour = [map.start, [7, 17], [15, 17], [15, 14], [18, 14], [18, 7], [7, 7], map.exit];
    for (let i = 1; i < tour.length; i++) {
        const [x, z] = tour[i - 1], [endX, endZ] = tour[i];
        const steps = Math.ceil(Math.hypot(endX - x, endZ - z) * 32);
        for (let n = 0; n <= steps; n++) {
            const px = (x + (endX - x) * n / steps) * 3.2;
            const pz = (z + (endZ - z) * n / steps) * 3.2;
            assert.ok(Town.canStand(map, town, px, pz, 0), 'walk at ' + [px,pz]);
        }
    }
});
test('the settlement map traces its walkable boundary, including the open inn porch', () => {
    const map = Maze.town(), town = Town.build(map);
    const edge = map.outline;
    for (const [z, row] of town.exterior.entries()) {
        for (const [x, solid] of row.entries()) {
            let inside = false;
            for (let i = 2; i < edge.length; i += 2) {
                if (edge[i] > x && (edge[i-1] > z) !== (edge[i+1] > z)) inside = !inside;
            }
            assert.equal(inside, !solid, 'outline at ' + [x,z]);
            if (solid) assert.equal(Town.canStand(map, town, x * 3.2, z * 3.2, 0), false);
        }
    }
    assert.ok(Town.canStand(map, town, 1.5 * 3.2, 8.5 * 3.2, 0));
});
test('the fountain blocks its actual round basin but leaves corners clear', () => {
    const map = Maze.town(), town = Town.build(map);
    const {x,z} = town.boxes.find(b => b.kind === 'fountain');
    assert.equal(Town.canStand(map, town, x + 1.4, z, 0), false);
    assert.equal(Town.canStand(map, town, x + 1.2, z + 1.2, 0), true);
});
test('every building has a walkable doorway, solid walls and real window openings', () => {
    const map = Maze.town(), town = Town.build(map);
    for (const b of map.buildings) {
        const x = (b.x + (b.x < 7 ? 1 : -1) * b.width / 2) * 3.2, z = b.z * 3.2;
        assert.ok(Town.canStand(map, town, x, z, 0), b.id + ' entrance');
        assert.equal(Town.canStand(map, town, x, z + 1.1, 0), false, b.id + ' wall');
        assert.ok(Town.canStand(map, town, x, z + 1.9, 1.2, 0.05, 0.4), b.id + ' window');
        assert.equal(Town.canStand(map, town, x, z + 1.9, 0), false, 'sill blocks walking through');
    }
});
test('stair flights support continuous ascent and descent with standing headroom', () => {
    const map = Maze.town(), town = Town.build(map);
    assert.ok(town.ramps.length >= 4);
    for (const r of town.ramps) {
        const x = (r.x1 + r.x2) / 2;
        for (const backwards of [false, true]) {
            let feet = backwards ? r.top : r.base;
            for (let i = 0; i <= 100; i++) {
                const t = backwards ? 1 - i / 100 : i / 100;
                const z = r.reverse ? r.z2 - t * (r.z2 - r.z1) : r.z1 + t * (r.z2 - r.z1);
                const y = Town.support(town, x, z, feet);
                assert.ok(Math.abs(y - (r.base + t * 2.8)) < 0.001, r.building + ' support');
                assert.ok(Town.canStand(map, town, x, z, y), r.building + ' stair headroom');
                feet = y;
            }
        }
    }
});
