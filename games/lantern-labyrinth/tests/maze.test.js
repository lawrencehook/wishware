const assert = require('node:assert/strict');
const { test } = require('node:test');
const Maze = require('../maze.js');
const CELL = 3.2;

test('120 mazes have an interior start, loops, and exactly one reachable boundary exit', () => {
    for (const size of [25, 31, 39]) for (let seed = 0; seed < 40; seed++) {
        const maze = Maze.generate(size, `test-${seed}`), reachable = Maze.paths(maze.grid, maze.start).queue;
        const openCount = maze.grid.flat().filter(v => v === 0).length;
        assert.equal(reachable.length, openCount);
        assert.ok(maze.start.every(c => c > 1 && c < size - 2));
        const boundary = reachable.filter(([x, z]) => x === 0 || z === 0 || x === size - 1 || z === size - 1);
        assert.deepEqual(boundary, [maze.exit]);
        const route = Maze.route(maze.grid, maze.start, maze.exit);
        assert.deepEqual(route[0], maze.start); assert.deepEqual(route.at(-1), maze.exit);
        assert.ok(route.length > size, 'exit should require substantial exploration');
        for (let i = 1; i < route.length; i++) assert.equal(Math.abs(route[i][0] - route[i - 1][0]) + Math.abs(route[i][1] - route[i - 1][1]), 1);
        let edges = 0;
        for (const [x, z] of reachable) edges += Number(maze.grid[z]?.[x + 1] === 0) + Number(maze.grid[z + 1]?.[x] === 0);
        assert.ok(edges > openCount - 1, 'cycles should prevent a simple tree-shaped layout');
        assert.equal('crystals' in maze, false);
    }
});

test('same seed replays the maze and invalid sizes are rejected', () => {
    assert.deepEqual(Maze.generate(31, 'moon'), Maze.generate(31, 'moon'));
    assert.notDeepEqual(Maze.generate(31, 'moon').grid, Maze.generate(31, 'sun').grid);
    for (const size of [4, 8, 52, NaN, 15.5]) assert.throws(() => Maze.generate(size, 'x'));
});

test('all corridors are walkable while solid walls and the outside remain blocked', () => {
    for (const size of [25, 31, 39]) {
        const maze = Maze.generate(size, 'walkability');
        for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
            assert.equal(Maze.canStand(maze.grid, x * CELL, z * CELL, CELL, 0.32), maze.grid[z][x] === 0);
            if (maze.grid[z][x]) continue;
            for (const [dx, dz] of [[1, 0], [0, 1]]) if (maze.grid[z + dz]?.[x + dx] === 0) {
                for (let i = 0; i <= 10; i++) assert.ok(Maze.canStand(maze.grid, (x + dx * i / 10) * CELL, (z + dz * i / 10) * CELL, CELL, 0.32));
            }
        }
        assert.equal(Maze.canStand(maze.grid, -10, -10, CELL), false);
    }
});

test('camera sweep stays in the same corridor and cannot cross walls or diagonal corners', () => {
    const maze = Maze.generate(31, 'camera-sweep');
    for (const [x, z] of Maze.paths(maze.grid, maze.start).queue) {
        const start = { x: x * CELL, z: z * CELL };
        for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
            const desired = { x: start.x + Math.sin(angle) * 2.7, z: start.z + Math.cos(angle) * 2.7 };
            const end = Maze.cameraPosition(maze.grid, start, desired, CELL, 0.24);
            assert.ok(Maze.canStand(maze.grid, end.x, end.z, CELL, 0.24));
            for (let t = 0; t <= 1; t += 0.1) assert.ok(Maze.canStand(maze.grid, start.x + (end.x - start.x) * t, start.z + (end.z - start.z) * t, CELL, 0.24));
        }
    }
});


test('each floor in a five-floor chapter has a distinct stone, atmosphere and guild light', () => {
    const themes = [1, 2, 3, 4, 5].map(Maze.theme);
    assert.equal(new Set(themes.map(theme => theme.name)).size, 5);
    for (const key of ['stone', 'floor', 'sky', 'light', 'accent']) {
        assert.equal(new Set(themes.map(theme => theme[key])).size, 5);
        for (const theme of themes) assert.ok(Number.isInteger(theme[key]) && theme[key] >= 0 && theme[key] <= 0xffffff);
    }
    assert.deepEqual(Maze.theme(6), Maze.theme(1));
});

test('new passages turn outside chambers and preserve the straight landing arch', () => {
    const map = Maze.dungeon(31, 'winding');
    const [dx, dz] = map.approach;
    const x = map.start[0] + dx * 4, z = map.start[1] + dz * 4;
    assert.equal(map.grid[z][x], 0);
    for (const side of [-1, 1]) assert.equal(map.grid[z + side * dx][x - side * dz], 1);
    const offAxis = Maze.paths(map.grid, map.start).queue.filter(([x, z]) =>
        !Maze.roomAt(map, x, z) && !map.rooms.some(room => room.cx === x || room.cz === z));
    assert.ok(offAxis.length > 0);
    for (const room of map.rooms) {
        assert.ok(room.cells.length + room.pillars.length < (room.x2 - room.x1 + 1) * (room.z2 - room.z1 + 1));
    }
});

test('dungeon chambers and stairs are connected and enclosed', () => {
    for (let seed = 0; seed < 60; seed++) {
        const map = Maze.dungeon(31, 'rooms-' + seed);
        const reachable = Maze.paths(map.grid, map.start);
        assert.ok(reachable.distance.has(map.exit.join(',')));
        assert.equal(reachable.queue.length, map.grid.flat().filter(c => c === 0).length);
        assert.ok(map.grid[0].every(c => c === 1) && map.grid[30].every(c => c === 1));
        assert.ok(map.grid.every(row => row[0] === 1 && row[30] === 1));
    }
});

test('irregular chambers stay connected at every supported size and doors fit passage necks', () => {
    for (let size = 19; size <= 51; size += 2) for (let seed = 0; seed < 12; seed++) {
        const map = Maze.dungeon(size, 'organic-' + seed);
        assert.equal(Maze.paths(map.grid, map.start).queue.length, map.grid.flat().filter(c => c === 0).length);
        for (const room of map.rooms) for (const [x, z] of room.cells) assert.equal(map.grid[z][x], 0);
        for (const d of map.doors) {
            assert.equal(map.grid[d.z][d.x], 0);
            const sides = d.axis === 'x' ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]];
            for (const [dx, dz] of sides) assert.equal(map.grid[d.z + dz][d.x + dx], 1);
        }
        assert.ok(map.grid.every(row => row[0] === 1 && row[size - 1] === 1));
        assert.ok(map.grid[0].every(Boolean) && map.grid[size - 1].every(Boolean));
    }
});

test('five varied town buildings leave services and dungeon stairs reachable', () => {
    const map = Maze.town(), reachable = Maze.paths(map.grid, map.start).distance;
    assert.equal(map.buildings.length, 5);
    assert.ok(new Set(map.buildings.map(b => b.height)).size >= 4);
    for (const point of [[5, 4], [6, 11], [8, 7], map.exit]) assert.ok(reachable.has(point.join(',')), 'service approach is reachable');
    for (const building of map.buildings) for (const [x, z] of building.cells) {
        assert.equal(map.grid[z][x], 1);
        assert.equal(Maze.canStand(map.grid, x * 3.2, z * 3.2, 3.2), false);
    }
});

test('the landing frames a clear encounter, then a fork with two independent routes to the descent', () => {
    const headings = new Set();
    for (let i = 0; i < 36; i++) {
        const map = Maze.dungeon(31, 'approach-' + i);
        const [dx, dz] = map.approach;
        headings.add(map.approach.join(','));
        const path = Maze.route(map.grid, map.start, map.exit);
        for (let step = 1; step <= 4; step++) {
            assert.deepEqual(path[step], [map.start[0] + dx * step, map.start[1] + dz * step]);
            assert.ok(!map.grid.blocked.has(path[step].join(',')));
        }
        assert.equal(Maze.roomAt(map, ...map.start).kind, 'arrival');
        assert.equal(Maze.roomAt(map, ...map.exit).kind, 'descent');
        // Removing any one intervening room must leave another way through.
        for (const room of map.rooms) {
            if (['arrival', 'hall', 'descent'].includes(room.kind)) continue;
            const grid = map.grid.map(row => row.slice());
            for (const [x, z] of room.cells) grid[z][x] = 1;
            assert.ok(Maze.route(grid, map.start, map.exit).length);
        }
    }
    assert.equal(headings.size, 4);
});

test('room labels match carved cells and structural pillars remain solid', () => {
    assert.equal(Maze.roomAt(Maze.town(), 7, 10), null);
    for (const size of [19, 23, 31, 51]) {
        const map = Maze.dungeon(size, 'pillars');
        assert.deepEqual(map, Maze.dungeon(size, 'pillars'));
        assert.equal(new Set(map.rooms.map(room => room.name)).size, 9);
        assert.ok(map.doors.length);
        for (const room of map.rooms) {
            assert.equal(Maze.roomAt(map, room.cx + 0.4, room.cz), room);
            for (const [x, z] of room.cells) assert.equal(Maze.roomAt(map, x, z), room);
            if (size >= 31 && ['hall', 'foundry'].includes(room.kind)) assert.equal(room.pillars.length, 4);
            for (const [x, z] of room.pillars) {
                assert.equal(Maze.roomAt(map, x, z), null);
                assert.equal(Maze.canStand(map.grid, x * CELL, z * CELL, CELL), false);
            }
        }
        for (const door of map.doors) assert.equal(Maze.roomAt(map, door.x, door.z), null);
    }
});

test('district approaches vary by depth while all landmarks and stairs remain connected',()=>{
    const kinds = new Set();
    for (let depth=1;depth<=15;depth++) for(let i=0;i<10;i++) {
        const map = Maze.dungeon(31,'district-'+i,depth);
        const {distance} = Maze.paths(map.grid,map.start);
        kinds.add(map.rooms[1].kind);
        assert.equal(new Set(map.rooms.map(r=>r.kind)).size,9);
        assert.ok(map.rooms.every(r=>distance.has(r.cx+','+r.cz)));
        assert.ok(distance.has(map.exit.join(',')));
    }
    assert.equal(kinds.size,7);
});

test('short patrol searches preserve the original choices and routes', () => {
    for (const size of [19,31,51]) {
        const maze = Maze.dungeon(size,'neon-review',15);
        for (const start of [maze.start,maze.exit,...maze.rooms.map(r=>[r.cx,r.cz])]) {
            const local = Maze.paths(maze.grid,start,9);
            assert.deepEqual(local.queue, Maze.paths(maze.grid,start).queue.slice(0,9));
            assert.ok(local.distance.size <= 9);
            for (const goal of local.queue)
                assert.deepEqual(Maze.route(maze.grid,start,goal,local),Maze.route(maze.grid,start,goal));
        }
    }
});

test('targeted searches preserve route choices and stop on discovery', () => {
    const { grid, start } = Maze.generate(31, 'shortcuts'), full = Maze.paths(grid, start);
    for (const index of [0, 1, 12, full.queue.length - 1]) {
        const end = full.queue[index];
        assert.deepEqual(Maze.route(grid, start, end), Maze.route(grid, start, end, full));
        assert.equal(Maze.paths(grid, start, Infinity, end).queue.length, index + 1);
    }
    assert.deepEqual(Maze.route(grid, start, [0,0]), []);
});

test('campaign maps adapt the contact sheet and shift districts on the second circuit', () => {
    const {readFileSync} = require('node:fs'), {runInNewContext} = require('node:vm');
    const window = {};
    runInNewContext(readFileSync(require.resolve('../design/layouts.js'), 'utf8'), {window});
    const studies = new Map(window.layoutConcepts.map(item => [item.id, item.name]));
    const sequence = Array.from({length:20}, (_,i) => Maze.dungeon(31, 'atlas', i+1));
    assert.equal(new Set(sequence.slice(0,10).map(m => m.layoutId)).size, 10);
    for (const [i, map] of sequence.entries()) {
        assert.ok(map.layout && studies.get(map.layoutId) === map.layout);
        const first = sequence.findIndex(m => m.layoutId === map.layoutId);
        if (i >= 10) assert.notEqual(Maze.theme(first+1), Maze.theme(i+1));
    }
    const ring = sequence.find(m => m.layout === 'Halo of Embers');
    for (let z=13; z<=17; z++) for (let x=13; x<=17; x++) assert.equal(ring.grid[z][x], 1);
});

test('curved campaign lanes keep both routes, floors, doors and pillars intact', () => {
    for (let depth=1; depth<=20; depth++) for (let i=0; i<12; i++) {
        const map = Maze.dungeon(31, 'plan-' + i, depth);
        const {grid, start, exit, rooms, doors, approach:[dx,dz]} = map;
        const path = Maze.route(grid, start, exit);
        assert.ok(path.length > 20, map.layout);
        for (let k=1; k<=5; k++) {
            assert.deepEqual(path[k], [start[0] + k*dx, start[1] + k*dz]);
            assert.ok(!grid.blocked.has(path[k].join(',')));
        }
        assert.equal(Maze.paths(grid,start).queue.length, grid.flat().filter(c=>!c).length);
        assert.ok(grid.every(row=>row[0] && row.at(-1)) && grid[0].every(Boolean) && grid.at(-1).every(Boolean));
        assert.ok(doors.length);
        for (const {x,z,axis} of doors) {
            assert.equal(Maze.roomAt(map,x,z),null);
            assert.equal(grid[z][x],0);
            for (const side of [-1,1]) {
                assert.equal(grid[z][x+side], Number(axis==='z'));
                assert.equal(grid[z+side][x], Number(axis==='x'));
            }
        }
        for (const room of rooms) {
            for (const [x,z] of room.pillars) assert.equal(grid[z][x],1);
            for (const [x,z] of room.cells) assert.equal(Maze.roomAt(map,x,z),room);
            if (room === rooms[0] || room === rooms[1] || room.kind === 'descent') continue;
            const closed = grid.map(row=>row.slice());
            for (const [x,z] of room.cells) closed[z][x] = 1;
            assert.ok(Maze.route(closed,start,exit).length, map.layout+' bypasses '+room.kind);
        }
    }
});
