const { test } = require('node:test');
const assert = require('node:assert/strict');
const Maze = require('../maze.js');
const Trail = require('../trail.js');

function corridor() {
    const grid = [[0, 0, 0, 0, 0]];
    grid.blocked = new Set(['2,0']);
    return { grid, exit: [4, 0], visited: new Set(['0,0', '1,0', '2,0', '3,0', '4,0']) };
}

function trace(maze, x = 0, z = 0, home = false, chests = null) {
    const dots = [], doors = [];
    let stack = 0;
    const ctx = {
        save() { stack++; }, restore() { stack--; },
        beginPath() {}, closePath() {}, lineTo() {}, stroke() {}, fill() {},
        moveTo(u, v) { doors.push([u, v]); },
        arc(u, v) { dots.push([u, v]); }
    };
    Trail.draw(ctx, maze, { x: x * 3.2, z: z * 3.2 }, 16, home, chests);
    assert.equal(stack, 0);
    return { dots, doors };
}

test('trail stops at the first unseen cell and expands as the player turns', () => {
    const maze = corridor();
    maze.visited.delete('1,0');
    assert.deepEqual(trace(maze), { dots: [], doors: [] });
    maze.visited.add('1,0');
    maze.visited.delete('2,0');
    assert.deepEqual(trace(maze), { dots: [[16, 8], [24, 8]], doors: [] });
    maze.visited.clear();
    assert.deepEqual(trace(maze), { dots: [], doors: [] });
});

test('a closed door gets a diamond that disappears when opened without moving', () => {
    const maze = corridor();
    const closed = trace(maze);
    assert.equal(closed.doors.length, 1);
    assert.equal(closed.doors[0][0], 40);
    assert.ok(!closed.dots.some(([u]) => u === 40));
    maze.grid.blocked.clear();
    const open = trace(maze);
    assert.deepEqual(open.doors, []);
    assert.ok(open.dots.some(([u]) => u === 40));
    assert.deepEqual(trace(maze, 3), { dots: [[64, 8]], doors: [] });
    assert.deepEqual(trace(maze, 4), { dots: [], doors: [] });
});

test('generated dungeons follow the opening route without changing discovery, and town stays clear', () => {
    const maze = Maze.dungeon(31, 'trail');
    const route = Maze.route(maze.grid, maze.start, maze.exit);
    maze.visited = new Set(route.slice(0, 7).map(c => c.join(',')));
    const { dots, doors } = trace(maze, ...maze.start);
    assert.equal(dots.length + doors.length, 12);
    assert.equal(maze.visited.size, 7);
    const town = Maze.town();
    town.visited = new Set(Maze.route(town.grid, town.start, town.exit).map(c => c.join(',')));
    assert.deepEqual(trace(town, ...town.start), { dots: [], doors: [] });
});

test('home routing uses the known detour and switching goals invalidates the cached line', () => {
    const maze = corridor();
    maze.start = [0,0];
    maze.grid.push([0,0,0,0,0]);
    maze.visited.delete('1,0');
    for (let x = 0; x <= 4; x++) maze.visited.add(x + ',1');
    const home = trace(maze, 2, 0, true);
    assert.deepEqual(home.dots[0], [40,16]);
    assert.deepEqual(trace(maze, 2, 0).dots[0], [48,8]);
    maze.visited.add('1,0');
    assert.deepEqual(trace(maze, 2, 0, true).dots[0], [32,8]);
});

test('treasure trail retargets on claim and stops at fog', () => {
    const maze = corridor(), chests = [4, 1].map(x => ({ x: x * 3.2, z: 0, state: 'closed' }));
    const route = () => trace(maze, 0, 0, false, chests).dots.length;
    assert.equal(route(), 1);
    chests[1].state = 'open';
    assert.ok(route() > 1);
    maze.visited.delete('1,0');
    assert.equal(route(), 0);
});
