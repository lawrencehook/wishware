const assert = require('node:assert/strict');
const { test } = require('node:test');
const { openGame, press, THREE } = require('./harness.js');

function walkRoute(game, route) {
    for (const target of route.slice(1)) {
        const dx = target[0] * 3.2 - game.api.position.x, dz = target[1] * 3.2 - game.api.position.z;
        game.api.setHeading(Math.atan2(-dx, -dz)); press(game, 'KeyW');
        let distance = Math.hypot(dx, dz), iterations = 0;
        while (distance > 0.001 && game.api.state.phase === 'playing') {
            const door = game.api.state.maze.doors?.find(d => !d.open && Math.hypot(d.x * 3.2 - game.api.position.x, d.z * 3.2 - game.api.position.z) < 3);
            if (door) game.api.travel();
            game.api.move(Math.min(0.04, distance / game.api.state.combat.speed)); game.api.updateCamera(0);
            distance = Math.hypot(target[0] * 3.2 - game.api.position.x, target[1] * 3.2 - game.api.position.z);
            assert.ok(++iterations < 90, 'movement must not get stuck inside a corridor');
        }
        press(game, 'KeyW', 'keyup');
    }
}
function faceWall(game, reach = true) {
    const { api, window } = game;
    // Find an open cell with a wall on one side and a long clear corridor on another.
    for (const [x, z] of window.MazeWorld.paths(api.state.maze.grid, api.state.maze.start).queue) {
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const grid = api.state.maze.grid;
            if (grid.blocked?.has(`${x},${z}`)) continue;
            if (reach ? grid[z + dz]?.[x + dx] === 1 : grid[z + dz]?.[x + dx] === 0 && grid[z + dz * 2]?.[x + dx * 2] === 0) {
                api.position.x = x * 3.2; api.position.z = z * 3.2; api.setHeading(Math.atan2(-dx, -dz));
                return [x, z, dx, dz];
            }
        }
    }
    throw new Error('Test maze lacks suitable corridor');
}

test('play, pause, resume, complete the maze by walking, and generate a fresh maze', () => {
    const game = openGame(), { api, window } = game;
    try {
        assert.equal(api.state.phase, 'ready');
        api.createMaze(31, 'integration-walk'); window.document.getElementById('play').click();
        assert.equal(api.state.phase, 'playing');
        assert.equal(window.document.querySelector('#map, #hint, #stars, #timer'), null);
        press(game, 'Escape'); assert.equal(api.state.phase, 'paused');
        const pausedPosition = { ...api.position }; press(game, 'KeyW'); api.move(0.05);
        assert.deepEqual({ ...api.position }, pausedPosition);
        window.document.getElementById('play').click(); assert.equal(api.state.phase, 'playing');
        const maze = api.state.maze;
        walkRoute(game, window.MazeWorld.route(maze.grid, maze.start, maze.exit));
        press(game,'KeyF'); assert.equal(api.state.depth,1,'a live guardian seals the stairs');
        const guardian=api.state.combat.enemies.find(e=>e.tier==='guardian');
        api.state.combat.hurtEnemy(guardian,guardian.health);
        press(game, 'KeyF'); assert.equal(api.state.depth, 2);
         assert.equal(api.state.phase, 'playing');
        assert.equal(api.state.maze.layout, "The Drowned Harp"); assert.equal(api.state.maze.size, api.state.maze.grid.length); assert.equal(api.state.marks.size, 0);
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('captured mouse aims in first person; A/D strafe and Shift does not alter speed', () => {
    const game = openGame(), { api, window } = game;
    try {
        api.start(); api.setHeading(0);
        assert.equal(window.document.pointerLockElement.id, 'world');
        assert.equal(api.state.avatar.visible, false);
        assert.equal(api.state.camera.position.x, api.position.x);
        assert.equal(api.state.camera.position.z, api.position.z);
        assert.equal(api.state.camera.position.y, 1.6);
        // Choose a cell with an open eastward corridor.
        const grid = api.state.maze.grid;
        const cell = window.MazeWorld.paths(grid, api.state.maze.start).queue.find(([x, z]) => grid[z]?.[x + 1] === 0);
        api.position.x = cell[0] * 3.2; api.position.z = cell[1] * 3.2;
        const x = api.position.x, z = api.position.z;
        press(game, 'KeyD'); api.move(0.1); api.updateCamera(0); press(game, 'KeyD', 'keyup');
        assert.ok(Math.abs(api.position.x - x - 0.44) < 1e-8);
        assert.equal(api.position.z, z); assert.equal(api.state.avatar.rotation.y, 0);
        press(game, 'KeyA'); press(game, 'ShiftLeft'); api.move(0.1); api.clearInput();
        assert.ok(Math.abs(api.position.x - x) < 1e-8, 'Shift must not enable sprint');
        const oldNow = window.performance.now.bind(window.performance); window.performance.now = () => oldNow() + 200;
        window.document.dispatchEvent(new window.Event('mousemove'));
        const event = new window.Event('mousemove'); Object.assign(event, { movementX: 100, movementY: -50 }); window.document.dispatchEvent(event);
        assert.ok(Math.abs(api.state.avatar.rotation.y + 0.24) < 1e-8);
        assert.ok(api.state.camera.getWorldDirection(new THREE.Vector3()).y > 0, 'mouse aims upward');
        window.document.exitPointerLock(); assert.equal(api.state.phase, 'paused');
        assert.equal(api.state.keys.size, 0);
    } finally { game.dom.window.close(); }
});

test('camera stays clear of opaque walls at tight corners, across all headings', () => {
    const game = openGame(), { api, window } = game;
    try {
        api.start();
        const maze = api.state.maze, cells = window.MazeWorld.paths(maze.grid, maze.start).queue.filter(c => !maze.grid.blocked?.has(c.join(',')));
        for (let i = 0; i < cells.length; i += 7) for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
            api.position.x = cells[i][0] * 3.2; api.position.z = cells[i][1] * 3.2;
            api.setHeading(angle);
            const cam = api.state.camera.position;
            assert.ok(window.MazeWorld.canStand(maze.grid, cam.x, cam.z, 3.2, 0.24));
        }
        for (const wall of api.state.walls) { assert.equal(wall.material.transparent, false); assert.equal(wall.material.opacity, 1); }
        const masonry = new Set(api.state.walls.filter(w => w.userData.arcs && w.material.map).map(w => w.material.map));
        assert.equal(masonry.size, 3);
        for (const door of api.state.walls.filter(w => !w.userData.arcs && w.material.map)) assert.ok(!masonry.has(door.material.map));
    } finally { game.dom.window.close(); }
});

test('spray paints the facing wall, stays on that face, and cannot paint through another wall', () => {
    const game = openGame(), { api, window } = game;
    try {
        api.start(); const [x, z, dx, dz] = faceWall(game);
        window.document.getElementById('spray').click();
        assert.equal(api.state.marks.size, 1); assert.equal(window.document.activeElement.id, 'world');
        const decal = [...api.state.marks.values()][0], n = new THREE.Vector3(0, 0, 1).applyQuaternion(decal.quaternion);
        const ray = new THREE.Raycaster(new THREE.Vector3(x*3.2,1.4,z*3.2),new THREE.Vector3(dx,0,dz));
        const hit = ray.intersectObjects(api.state.walls,false)[0];
        assert.ok(hit.object.userData.arcs);
        assert.ok(n.dot(hit.face.normal) > 0.999);
        assert.ok(decal.position.distanceTo(hit.point.addScaledVector(n,0.012)) < 0.001);
        const uv = decal.geometry.attributes.uv;
        assert.equal(uv.getX(0),0);
        assert.equal(uv.getX(uv.count-1),1);
        assert.equal(decal.material.depthTest, true);
        assert.ok(decal.material.map.image.data.some((v, i) => i % 4 === 3 && v > 100));
        assert.ok(decal.material.map.image.data.some((v, i) => i % 4 === 3 && v === 0));
        press(game, 'KeyT'); assert.equal(api.state.marks.size, 1, 'repeated spray does not stack decals');
        api.pause(); assert.equal(api.spray(), false); assert.equal(api.state.marks.size, 1);
        api.start(); faceWall(game, false); assert.equal(api.spray(), false, 'out-of-reach surfaces are not marked');
        assert.equal(api.state.marks.size, 1);
        api.newMaze(); assert.equal(api.state.marks.size, 0, 'marks reset with a new maze');
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('faster baseline movement cannot cross a solid wall', () => {
    const game = openGame(), { api, window } = game;
    try {
        api.start(); const [x, z] = faceWall(game); press(game, 'KeyW'); press(game, 'ShiftLeft');
        for (let i = 0; i < 100; i++) api.move(0.05);
        assert.ok(Math.hypot(api.position.x - x * 3.2, api.position.z - z * 3.2) <= 1.6 - 0.32 + 1e-6);
        assert.ok(window.MazeWorld.canStand(api.state.maze.grid, api.position.x, api.position.z, 3.2, 0.32));
    } finally { game.dom.window.close(); }
});

test('touch cancellation and blur clear movement; WebGL failure is visible', () => {
    const game = openGame();
    try {
        game.api.start(); const doc = game.window.document, joystick = doc.getElementById('joystick');
        joystick.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
        for (const type of ['pointerdown', 'pointercancel']) {
            const event = new game.window.Event(type, { bubbles: true, cancelable: true }); Object.assign(event, { pointerId: 7, clientX: 80, clientY: 50 }); joystick.dispatchEvent(event);
        }
        assert.equal(doc.getElementById('stick').style.transform, '');
        game.window.dispatchEvent(new game.window.Event('blur')); assert.equal(game.api.state.phase, 'paused');
    } finally { game.dom.window.close(); }
    const failed = openGame({ webgl: false });
    try { assert.equal(failed.api.state.phase, 'error'); assert.equal(failed.window.document.getElementById('error').classList.contains('hidden'), false); assert.match(failed.window.document.getElementById('errorText').textContent, /WebGL/); }
    finally { failed.dom.window.close(); }
    for (const skip of ['town.js', 'progress.js', 'enemy-audio.js']) {
        const missing = openGame({ skip });
        try { assert.equal(missing.api.state.phase, 'error'); assert.match(missing.window.document.getElementById('errorText').textContent, /Game files could not load/); }
        finally { missing.dom.window.close(); }
    }
});


test('Space jumps, T sprays, landing is stable, and jumping cannot cross walls', () => {
    const game = openGame(), { api, window } = game;
    try {
        api.start(); const [x, z] = faceWall(game);
        press(game, 'Space');
        assert.ok(api.state.verticalSpeed > 0);
        assert.equal(api.state.marks.size, 0, 'Space must not spray');
        api.move(0.05); assert.ok(api.state.avatar.position.y > 0);
        assert.equal(api.jump(), false, 'cannot double jump');
        press(game, 'KeyT'); assert.equal(api.state.marks.size, 1, 'T sprays while airborne');
        const height = api.state.jumpHeight;
        api.pause(); api.move(0.1); assert.equal(api.state.jumpHeight, height);
        assert.equal(api.jump(), false, 'cannot jump while paused');
        api.start(); press(game, 'KeyW'); press(game, 'ShiftLeft');
        for (let i = 0; i < 30; i++) { api.move(0.05); api.updateCamera(0); }
        assert.equal(api.state.jumpHeight, 0); assert.equal(api.state.verticalSpeed, 0);
        assert.equal(api.state.avatar.position.y, 0);
        assert.ok(Math.hypot(api.position.x - x * 3.2, api.position.z - z * 3.2) <= 1.6 - 0.32 + 1e-6);
        api.clearInput(); window.document.getElementById('jump').click();
        assert.ok(api.state.verticalSpeed > 0, 'touch jump button works');
        api.move(0.1); api.newMaze(); assert.equal(api.state.jumpHeight, 0); assert.equal(api.state.verticalSpeed, 0);
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});


test('shop pauses combat, spends earned coins, and releases and recaptures the mouse', () => {
    const game = openGame({ town: true }), { api, window } = game;
    try {
        api.start(); api.state.combat.coins = 40;
        api.position.x = 4.5 * 3.2 + 2; api.position.z = 4 * 3.2;
        press(game, 'KeyB'); assert.equal(api.state.phase, 'shop'); assert.equal(window.document.pointerLockElement, null);
        const health = api.state.combat.health; game.tick(window.performance.now() + 1000);
        assert.equal(api.state.combat.health, health);
        window.document.getElementById('buyBow').click(); assert.equal(api.state.combat.bowLevel, 1); assert.equal(api.state.combat.coins, 24);
        window.document.getElementById('closeShop').click(); api.openShop('outfitter');
        window.document.getElementById('buySpeed').click(); assert.equal(api.state.combat.speedLevel, 1); assert.equal(api.state.combat.coins, 12);
        window.document.getElementById('closeShop').click(); assert.equal(api.state.phase, 'playing'); assert.equal(window.document.pointerLockElement.id, 'world');
        api.newMaze(); assert.equal(api.state.combat.coins, 12); assert.equal(api.state.combat.bowLevel, 1); assert.equal(api.state.combat.speedLevel, 1);
        assert.equal(api.state.combat.health, 100);
    } finally { game.dom.window.close(); }
});

test('arrows originate at the character bow, and the death screen starts a clean run', () => {
    const game = openGame(), { api, window } = game;
    try {
        api.start(); faceWall(game, false); api.state.combat.enemies = []; api.syncCombat();
        assert.ok(api.shoot());
        assert.equal(api.state.combat.arrows.length, 0, 'arrow waits for the draw');
        assert.equal(api.shoot(), false, 'cannot overlap draws');
        api.animateBow(0.1);
        assert.equal(api.state.combat.arrows.length, 0);
        api.pause(); api.animateBow(1);
        assert.equal(api.state.combat.arrows.length, 0, 'pause freezes the draw');
        api.start(); api.animateBow(0.09);
        assert.equal(api.state.combat.arrows.length, 1, 'release fires exactly once');
        api.animateBow(0.1);
        assert.equal(api.state.combat.arrows.length, 1);
        const arrow = api.state.combat.arrows[0];
        assert.ok(Math.hypot(arrow.x - api.position.x, arrow.z - api.position.z) < 0.85);
        assert.equal(api.state.bow.parent, api.state.weaponRig);
        const rest = api.state.bow.localToWorld(new THREE.Vector3(0, 0, -0.13));
        assert.ok(arrow.y > 1.25 && arrow.y < 1.3, 'projectile starts at raised bow height');
        api.state.combat.health = 0; game.tick(window.performance.now() + 100);
        assert.equal(api.state.phase, 'dead'); assert.equal(window.document.pointerLockElement, null);
        window.document.getElementById('play').click(); assert.equal(api.state.phase, 'playing'); assert.equal(api.state.combat.health, 100);
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});


test('release hand holds back while the string snaps forward', () => {
    const game = openGame(), { api } = game;
    try {
        api.start(); api.shoot(); api.animateBow(0.17);
        const drawnZ = api.state.rightArm.userData.hand.position.z;
        const anchor = api.state.rightArm.userData.hand.position.clone().add(api.state.rightArm.position);
        assert.ok(anchor.x > -0.3 && anchor.x < -0.15);
        assert.ok(anchor.y > 1.2 && anchor.y < 1.35, 'drawing hand stays below the view center');
        assert.ok(anchor.z < -0.2 && anchor.z > -0.5, 'hand stays in front of the camera');
        const grip = api.state.leftArm.userData.hand.position.clone().add(api.state.leftArm.position);
        assert.ok(grip.z < -0.5 && grip.y > 1.2, 'bow arm extends forward at shoulder height');
        api.animateBow(0.05);
        const releasedZ = api.state.rightArm.userData.hand.position.z;
        assert.ok(releasedZ >= drawnZ - 0.01, 'hand does not follow the string forward');
        assert.ok(api.state.bowString.geometry.attributes.position.getZ(1) < 0.3);
        api.animateBow(0.3);
        assert.ok(api.state.rightArm.userData.hand.position.distanceTo(api.state.rightArm.userData.restHand) < 1e-6);
    } finally { game.dom.window.close(); }
});


test('town is safe; stairs preserve progression and cleared floors; defeat recovers in town', () => {
    const game = openGame({ town: true }), { api, window } = game;
    try {
        api.start(); assert.equal(api.state.depth, 0);
        const townRun = api.state.combat;
        for (let i = 0; i < 100; i++) townRun.update(1, api.position);
        assert.equal(townRun.enemies.length, 0); assert.equal(townRun.health, 100);
        assert.equal(api.shoot(), false);
        townRun.coins = 80; townRun.bowLevel = 1;
        const exit = api.state.maze.exit; api.position.x = exit[0] * 3.2; api.position.z = exit[1] * 3.2;
        api.travel(); assert.equal(api.state.phase, 'shop'); assert.equal(window.document.getElementById('shopTitle').textContent, 'Waygate');
        api.fastTravel(1); assert.equal(api.state.depth, 1); assert.equal(api.state.combat.coins, 80);
        api.openShop(); assert.equal(api.state.phase, 'playing', 'no shop underground');
        const floor = api.state.combat; floor.enemies = []; floor.health = 40;
        api.travel(); assert.equal(api.state.depth, 0); assert.equal(api.state.combat.health, 40);
        api.openShop('inn'); window.document.getElementById('buyHeal').click(); window.document.getElementById('closeShop').click(); assert.equal(api.state.combat.health, 100);
        api.position.x = api.state.maze.exit[0] * 3.2; api.position.z = api.state.maze.exit[1] * 3.2;
        api.travel(); api.fastTravel(1); assert.equal(api.state.combat, floor); assert.equal(floor.enemies.length, 0);
        api.position.x = api.state.maze.exit[0] * 3.2; api.position.z = api.state.maze.exit[1] * 3.2;
        api.travel(); assert.equal(api.state.depth, 2); assert.equal(api.state.combat.bowLevel, 1);
        api.state.combat.health = 0; const before = api.state.combat.coins; api.die();
        assert.equal(api.state.combat.coins, Math.floor(before * 0.75));
        assert.equal(JSON.parse(window.localStorage.getItem('dungeon-progress-v1')).coins, 60, 'the death penalty is saved before the menu is dismissed');
        api.start();
        assert.equal(api.state.depth, 0); assert.equal(api.state.combat.coins, 60); assert.equal(api.state.combat.bowLevel, 1);
    } finally { game.dom.window.close(); }
});

test('M pauses for the explored map; reset requires confirmation and updates saved upgrades', () => {
    const game = openGame({ town: true }), { api, window } = game;
    window.HTMLCanvasElement.prototype.getContext = () => ({ fillRect() {}, beginPath() {}, arc() {}, fill() {}, save() {}, restore() {}, rect() {}, clip() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, translate() {}, rotate() {}, fillText() {} });
    try {
        api.start(); press(game, 'KeyM'); assert.equal(api.state.phase, 'map');
        assert.equal(window.document.pointerLockElement, null);
        assert.equal(api.state.maze.visited.size, api.state.maze.size ** 2);
        press(game, 'KeyM'); assert.equal(api.state.phase, 'playing');
        api.state.combat.coins = 40; api.openShop(); window.document.getElementById('buyBow').click();
        assert.equal(JSON.parse(window.localStorage.getItem('dungeon-progress-v1')).bowLevel, 1);
        window.document.getElementById('closeShop').click(); api.pause();
        window.confirm = () => false; window.document.getElementById('resetProgress').click();
        assert.equal(api.state.combat.bowLevel, 1);
        window.confirm = () => true; window.document.getElementById('resetProgress').click();
        assert.equal(api.state.combat.bowLevel, 0); assert.equal(api.state.combat.coins, 0);
        assert.equal(JSON.parse(window.localStorage.getItem('dungeon-progress-v1')).bowLevel, 0);
    } finally { game.dom.window.close(); }
});


test('saved upgrades and coins load into a fresh town session', () => {
    const game = openGame({ town: true, saved: { version: 1, bowLevel: 2, speedLevel: 1, coins: 91 } });
    try {
        assert.equal(game.api.state.combat.bowLevel, 2); assert.equal(game.api.state.combat.speedLevel, 1);
        assert.equal(game.api.state.combat.coins, 91); assert.equal(game.api.state.depth, 0);
    } finally { game.dom.window.close(); }
});

test('door interaction opens collision and cannot close on the player', () => {
    const game = openGame(), { api, window } = game;
    try {
        api.start(); const door = api.state.maze.doors[0];
        api.position.x = door.x * 3.2 - (door.axis === 'x' ? 2.5 : 0);
        api.position.z = door.z * 3.2 - (door.axis === 'z' ? 2.5 : 0);
        assert.equal(window.MazeWorld.canStand(api.state.maze.grid, door.x * 3.2, door.z * 3.2, 3.2), false);
        api.travel(); assert.equal(door.open, true);
        assert.equal(window.MazeWorld.canStand(api.state.maze.grid, door.x * 3.2, door.z * 3.2, 3.2), true);
        api.position.x = door.x * 3.2; api.position.z = door.z * 3.2; api.travel(); assert.equal(door.open, true);
    } finally { game.dom.window.close(); }
});


test('closing the map ignores mouse recapture displacement but resumes normal aiming', () => {
    const game = openGame({ town: true }), { api, window } = game;
    try {
        let now = 1000; window.performance.now = () => now;
        api.start(); api.setHeading(0.8); press(game, 'KeyM');
        window.document.getElementById('closeMap').click();
        const heading = api.state.camera.rotation.y, pitch = api.state.camera.rotation.x;
        const mouse = (x, y) => { const event = new window.Event('mousemove'); Object.assign(event, { movementX: x, movementY: y }); window.document.dispatchEvent(event); };
        mouse(600, -400); assert.equal(api.state.camera.rotation.y, heading); assert.equal(api.state.camera.rotation.x, pitch);
        now += 130; mouse(10, 0); assert.ok(Math.abs(api.state.camera.rotation.y - (heading - 0.024)) < 1e-8);
    } finally { game.dom.window.close(); }
});

test('checkpoints unlock every five floors and survive defeat and fresh sessions', () => {
    const game = openGame({ town: true, saved: { version: 1, bowLevel: 12, vitalityLevel: 4, highestDepth: 11, coins: 200 } }), { api } = game;
    try {
        api.start(); assert.equal(api.state.combat.damage, 172); assert.equal(api.state.combat.maxHealth, 190);
        api.openShop('waygate'); assert.equal(api.fastTravel(15), false); assert.equal(api.fastTravel(7), false);
        assert.equal(api.fastTravel(10), true); assert.equal(api.state.depth, 10);
        api.state.combat.health = 0; api.die(); api.start(); assert.equal(api.state.depth, 0);
        api.openShop('waygate'); assert.equal(api.fastTravel(10), true);
        assert.equal(api.state.combat.highestDepth, 11);
    } finally { game.dom.window.close(); }
});

test('a delayed cursor warp after map closure never changes heading', () => {
    const game = openGame({ town: true }), { api, window } = game;
    try {
        let now = 1000; window.performance.now = () => now;
        api.start(); api.setHeading(1.2); press(game, 'KeyM'); press(game, 'KeyM');
        const heading = api.state.camera.rotation.y;
        const move = (x, y, dx) => { const event = new window.MouseEvent('mousemove', { clientX: x, clientY: y }); Object.defineProperty(event, 'movementX', { value: dx }); Object.defineProperty(event, 'movementY', { value: 0 }); window.document.dispatchEvent(event); };
        now += 500; move(200, 500, 800); assert.equal(api.state.camera.rotation.y, heading);
        now += 500; move(500, 300, 300); assert.equal(api.state.camera.rotation.y, heading);
        move(500, 300, 10); assert.ok(Math.abs(api.state.camera.rotation.y - (heading - 0.024)) < 1e-8);
    } finally { game.dom.window.close(); }
});

test('town movement climbs stairs, supports the upper floor, and returns downstairs', () => {
    const game = openGame({ town: true });
    try {
        const { api } = game; api.start();
        const r = api.state.townWorld.ramps.find(r => r.building === 'inn');
        api.position.x = (r.x1 + r.x2) / 2; api.position.z = r.z1 - 0.15;
        api.setHeading(Math.PI); press(game, 'KeyW');
        for (let i = 0; i < Math.ceil((r.z2 - r.z1 + 0.45) / (4.4 * 0.02)); i++) api.move(0.02);
        press(game, 'KeyW', 'keyup'); api.updateCamera(0);
        assert.ok(Math.abs(api.state.groundHeight - 2.8) < 0.05);
        assert.ok(Math.abs(api.state.camera.position.y - 4.4) < 0.05);
        api.setHeading(0); press(game, 'KeyW');
        for (let i = 0; i < Math.ceil((r.z2 - r.z1 + 0.65) / (4.4 * 0.02)); i++) api.move(0.02);
        press(game, 'KeyW', 'keyup');
        assert.ok(api.state.groundHeight < 0.05);
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('paused frames render at a reduced rate and a failing save is not retried every frame', () => {
    const game = openGame(), { api, window } = game;
    try {
        api.start(); let now = window.performance.now() + 1000, before = game.renders;
        for (let i = 0; i < 10; i++) game.tick(now += 16);
        assert.equal(game.renders - before, 10);
        api.pause(); assert.equal(api.state.phase, 'paused'); before = game.renders;
        for (let i = 0; i < 30; i++) game.tick(now += 16);
        assert.ok(game.renders - before <= 3, `rendered ${game.renders - before} of 30 paused frames`);
        api.pause(); let writes = 0;
        window.Storage.prototype.setItem = () => { writes++; throw new Error('quota'); };
        api.state.combat.coins += 5;
        for (let i = 0; i < 30; i++) game.tick(now += 16);
        assert.equal(writes, 1);
        assert.match(window.document.getElementById('saveStatus').textContent, /unavailable/);
        api.state.combat.coins += 5; game.tick(now += 16); assert.equal(writes, 2, 'a new change is attempted immediately');
    } finally { game.dom.window.close(); }
});

test('right click sweeps in melee range without firing an arrow', t => {
    const game=openGame(), {window,api}=game;
    t.after(()=>game.dom.window.close());
    api.start();
    const world=window.document.getElementById('world');
    const run=api.state.combat;
    const foe=run.spawn('hunter',run.maze.start);
    api.setHeading(0);
    foe.x=api.position.x;
    foe.z=api.position.z-1;
    world.dispatchEvent(new window.PointerEvent('pointerdown',{pointerId:1,pointerType:'mouse',button:2,bubbles:true}));
    assert.ok(foe.health<foe.maxHealth);
    assert.ok(run.sweepWait>0);
    assert.equal(run.arrows.length,0);
    assert.deepEqual(game.errors,[]);
});

test('blocked pointer lock allows drag aiming and firing across resume', async () => {
    const game = openGame();
    const { window, api } = game;
    const world = window.document.getElementById('world');
    world.requestPointerLock = () => Promise.reject(new Error('blocked'));
    api.start();
    await Promise.resolve();
    window.document.dispatchEvent(new window.Event('pointerlockerror'));
    assert.equal(api.state.phase, 'playing');
    api.pause();
    api.start();
    const pointer = (type, button, clientX) => world.dispatchEvent(new window.PointerEvent(type,
        { pointerType: 'mouse', pointerId: 1, clientX, button, bubbles: true }));
    const before = api.state.camera.quaternion.clone();
    pointer('pointerdown', 2, 10);
    pointer('pointermove', 2, 80);
    pointer('pointerup', 2, 80);
    assert.ok(before.angleTo(api.state.camera.quaternion) > 0.1);
    assert.equal(api.state.combat.arrows.length, 0);
    assert.ok(!api.state.combat.sweepWait, 'dragging should only aim');
    pointer('pointerdown', 0, 80);
    pointer('pointerup', 0, 80);
    for (let i = 0; i < 5; i++) api.animateBow(0.05);
    assert.equal(api.state.combat.arrows.length, 1);
    pointer('pointerdown', 2, 80);
    pointer('pointerup', 2, 80);
    assert.ok(api.state.combat.sweepWait>0);
    game.dom.window.close();
});

test('Mastery advances the opening goal, survives travel and defeat, and resets on confirmation', () => {
    const game = openGame({ town: true }), { api, window } = game;
    const label = id => window.document.getElementById(id).textContent;
    try {
        api.start(); api.openShop('waygate'); api.fastTravel(1);
        const run = api.state.combat;
        assert.match(label('goal'), /brass pump/i);
        assert.match(label('step'), /chest.*guardian/i);
        let now = window.performance.now();
        for (let i = 0; i < 3; i++) {
            const enemy = run.spawn('wanderer', run.maze.start);
            run.hurtEnemy(enemy, 100);
            game.tick(now += 40);
            if (i === 0) {
                assert.match(label('step'), /H for a trail/);
                assert.equal(label('xp'), '35 / 100 XP');
            }
        }
        assert.equal(label('level'), 'Mastery 2');
        assert.match(label('xpGain'), /\+3 base damage/);
        press(game, 'KeyM');
        assert.match(label('journal'), /floor 2/);
        press(game, 'Escape');
        api.travel(); assert.equal(api.state.depth, 0);
        assert.equal(api.state.combat.archeryXP, 105);
        api.openShop('waygate'); api.fastTravel(1);
        api.die(); api.start();
        assert.equal(api.state.combat.archeryXP, 105);
        const saved = JSON.parse(window.localStorage.getItem('dungeon-progress-v1'));
        const fresh = openGame({ town: true, saved });
        try { assert.equal(fresh.api.state.combat.damage, 28); }
        finally { fresh.dom.window.close(); }
        api.pause(); window.confirm = () => true;
        window.document.getElementById('resetProgress').click();
        assert.equal(api.state.combat.archeryXP, 0);
    } finally { game.dom.window.close(); }
});

function speakTo(game, name, x, z) {
    const { api, window } = game;
    const doc = window.document;
    Object.assign(api.position, { x, z });
    game.tick(window.performance.now() + 30);
    assert.match(doc.getElementById('travel').textContent, new RegExp('Talk to ' + name));
    press(game, 'KeyF');
    assert.equal(api.state.phase, 'dialogue');
    assert.equal(doc.getElementById('speaker').textContent, name);
    assert.equal(doc.pointerLockElement, null);
    assert.equal(doc.activeElement, doc.getElementById('talkAction'));
}

function descendAtExit(game) {
    const { api } = game;
    const { depth, maze, combat } = api.state;
    combat.chests.slice(0,2).forEach(c=>c.state='open');
    api.position.x = maze.exit[0] * 3.2;
    api.position.z = maze.exit[1] * 3.2;
    if(combat.gate&&!combat.gate.open)press(game,combat.gate.kind==='sweep'?'KeyV':'KeyR');
    press(game, 'KeyF');
    assert.equal(api.state.depth, depth + 1);
}

test('Kit offers the project map and Escape returns control from both map and conversation', () => {
    const game = openGame({ town: true }), { api, window } = game;
    const doc = window.document;
    try {
        api.start();
        speakTo(game, 'Kit', 22.4, 27.2);
        assert.match(doc.getElementById('advice').textContent, /floor 2/i);
        doc.getElementById('talkAction').click();
        assert.equal(api.state.phase, 'map');
        assert.ok(doc.getElementById('dialogue').classList.contains('hidden'));
        assert.match(doc.querySelector('#projects .current').textContent, /Floor 2\b/);
        press(game, 'Escape');
        assert.equal(api.state.phase, 'playing');
        assert.equal(doc.pointerLockElement, doc.getElementById('world'));
        speakTo(game, 'Kit', 22.4, 27.2);
        press(game, 'Escape');
        assert.equal(api.state.phase, 'playing');
        assert.equal(doc.pointerLockElement, doc.getElementById('world'));
        assert.equal(window.localStorage.getItem('bellwick-test-v1'), null);
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('Bram and Tansy open functional Workshop and Inn services through dialogue', () => {
    const game = openGame({ town: true }), { api, window } = game;
    const doc = window.document;
    try {
        api.start();
        api.state.combat.coins = api.state.combat.cost('bow');
        speakTo(game, 'Bram', 18.4, 15.8);
        doc.getElementById('talkAction').click();
        assert.equal(api.state.phase, 'shop');
        assert.equal(doc.getElementById('shopTitle').textContent, 'Workshop');
        doc.getElementById('buyBow').click();
        assert.equal(api.state.combat.bowLevel, 1);
        press(game, 'Escape');
        api.state.combat.health = 41;
        speakTo(game, 'Tansy', 21, 31.6);
        doc.getElementById('talkAction').click();
        assert.equal(api.state.phase, 'shop');
        assert.equal(doc.getElementById('shopTitle').textContent, 'Inn');
        doc.getElementById('buyHeal').click();
        assert.equal(api.state.combat.health, api.state.combat.maxHealth);
        assert.equal(api.state.combat.coins, 0);
        press(game, 'Escape');
        assert.equal(api.state.phase, 'playing');
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('the square is lit once on floor 2, retaining injury, project progress and the new goal', () => {
    const game = openGame({ town: true }), { api, window } = game;
    const doc = window.document;
    try {
        api.start(); api.openShop('waygate'); api.fastTravel(1);
        api.state.combat.health = 72;
        descendAtExit(game);
        assert.equal(api.state.combat.maxHealth, 110);
        assert.equal(api.state.combat.health, 82);
        assert.match(doc.getElementById('revelation').textContent, /\+10 max health/);
        assert.match(doc.getElementById('goal').textContent, /copper screw/i);
        press(game, 'KeyM');
        assert.match(doc.getElementById('journal').textContent, /Rowan.*floor 5/i);
        assert.match(doc.querySelector('#projects .done').textContent, /Floor 2\b/);
        assert.match(doc.querySelector('#projects .current').textContent, /Floor 5\b/);
        press(game, 'Escape'); press(game, 'KeyF');
        assert.equal(api.state.depth, 0);
        api.openShop('waygate'); api.fastTravel(1); descendAtExit(game);
        assert.equal(api.state.combat.health, 82, 'revisiting cannot grant the benefit twice');
        assert.doesNotMatch(doc.getElementById('revelation').textContent, /\+10 max health/);
        const saved = JSON.parse(window.localStorage.getItem('dungeon-progress-v1'));
        assert.equal(saved.highestDepth, 2);
        const fresh = openGame({ town: true, saved });
        try {
            fresh.api.start();
            assert.equal(fresh.api.state.combat.maxHealth, 110);
            assert.match(fresh.window.document.getElementById('goal').textContent, /Rowan.*floor 5/i);
            assert.deepEqual(fresh.errors, []);
        } finally { fresh.dom.window.close(); }
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('Rowan joins the village after the floor 5 rescue and points to the market', () => {
    const game = openGame({ town: true }), { api, window } = game;
    const doc = window.document;
    try {
        api.start();
        assert.doesNotMatch(doc.getElementById('nameplates').textContent, /Rowan/);
        api.openShop('waygate'); api.fastTravel(1);
        for (let floor = 2; floor <= 5; floor++) descendAtExit(game);
        press(game, 'KeyF');
        assert.equal(api.state.depth, 0);
        speakTo(game, 'Rowan', 24.6, 9.6);
        assert.match(doc.getElementById('advice').textContent, /floor 10/i);
        doc.getElementById('talkAction').click();
        assert.equal(doc.querySelectorAll('#projects .done').length, 2);
        assert.match(doc.querySelector('#projects .current').textContent, /market/i);
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('#playtest starts a temporary hero and records first moments without touching the regular save', () => {
    const saved = { version: 1, highestDepth: 10, coins: 125, archeryXP: 700, bowLevel: 4 };
    const game = openGame({ town: true, playtest: true, saved }), { api, window } = game;
    const results = () => JSON.parse(window.localStorage.getItem('bellwick-test-v1'));
    try {
        assert.equal(window.location.hash, '#playtest');
        api.start();
        assert.equal(api.state.combat.highestDepth, 1);
        assert.equal(api.state.combat.coins, 0);
        assert.equal(api.state.combat.archeryXP, 0);
        assert.equal(api.state.combat.bowLevel, 0);
        speakTo(game, 'Kit', 22.4, 27.2);
        press(game, 'Escape');
        api.openShop('waygate'); api.fastTravel(1);
        const firstGate = results().gate;
        let now = window.performance.now();
        const run = api.state.combat;
        for (let i = 0; i < 4; i++) {
            const enemy = run.spawn('wanderer', run.maze.start);
            run.hurtEnemy(enemy, enemy.health);
            game.tick(now += 1000);
        }
        descendAtExit(game); press(game, 'KeyF');
        api.openShop('bowyer'); window.document.getElementById('buyBow').click();
        assert.equal(api.state.combat.bowLevel, 1);
        press(game, 'Escape');
        api.openShop('waygate'); api.fastTravel(1);
        assert.equal(results().gate, firstGate);
        for (const event of ['start', 'talk', 'gate', 'kill', 'level', 'floor2', 'upgrade']) {
            assert.ok(Number.isFinite(results()[event]), event);
        }
        assert.ok(results().level > results().kill);
        assert.equal(window.localStorage.getItem('dungeon-progress-v1'), JSON.stringify(saved));
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('Kit works at spawn, notices the player before talk range and restores the view after conversation', () => {
    const game = openGame({ town: true }), { api, window } = game;
    try {
        api.start();
        const kit = api.state.world.getObjectByName('guide');
        let now = window.performance.now();
        game.tick(now += 40);
        assert.ok(kit.getObjectByName('Route map'));
        const working = kit.rotation.y;
        press(game, 'KeyF');
        assert.equal(api.state.phase, 'playing');
        Object.assign(api.position, { x: 23.85, z: 30 });
        game.tick(now += 40);
        assert.ok(Math.abs(kit.rotation.y) < 0.001);
        press(game, 'KeyF');
        assert.equal(api.state.phase, 'playing');
        Object.assign(api.position, { x: 22.4, z: 27.2 });
        game.tick(now += 40);
        const heading = api.state.camera.quaternion.clone();
        press(game, 'KeyF');
        assert.equal(window.document.getElementById('speaker').textContent, 'Kit');
        assert.ok(heading.angleTo(api.state.camera.quaternion) > 0.1);
        press(game, 'Escape');
        assert.ok(heading.angleTo(api.state.camera.quaternion) < 1e-6);
        Object.assign(api.position, { x: 22.4, z: 32 });
        game.tick(now += 40);
        assert.ok(Math.abs(kit.rotation.y - working) < 0.001);
    } finally { game.dom.window.close(); }
});

test('a completed refuge restores four projects and all four residents on reload', () => {
    const game = openGame({ town: true, saved: { version: 1, highestDepth: 15 } });
    try {
        game.api.start();
        assert.equal(game.api.state.combat.health, 130);
        const doc = game.window.document;
        assert.equal(doc.querySelectorAll('#nameplates span').length, 4);
        press(game, 'KeyM');
        assert.equal(doc.querySelectorAll('#projects .done').length, 4);
        assert.equal(doc.querySelector('#projects .current'), null);
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('a keyboard tap between frames fires and Shift gives precise control of both axes', () => {
    const game = openGame(), { api } = game;
    try {
        api.start(); api.setHeading(0, 0);
        press(game, 'ShiftLeft'); press(game, 'KeyE'); press(game, 'KeyI');
        api.move(0.05); api.updateCamera(0);
        const rotation = api.state.camera.rotation;
        assert.ok(Math.abs(rotation.x - 0.0123) < 1e-6);
        assert.ok(Math.abs(rotation.y + 0.027) < 1e-6);
        press(game, 'KeyJ'); press(game, 'KeyJ', 'keyup');
        api.animateBow(0.19);
        assert.equal(api.state.combat.arrows.length, 1);
    } finally { game.dom.window.close(); }
});

test('incoming hit marker tracks relative heading and expires in active time', () => {
    const game = openGame(), { api, window } = game;
    try {
        api.start(); api.setHeading(0);
        const marker = window.document.getElementById('damageDirection');
        api.state.combat.hurtPlayer({ x: api.position.x + 2, z: api.position.z }, 7);
        let now = window.performance.now();
        game.tick(now += 40);
        assert.equal(marker.hidden, false);
        assert.ok(marker.style.transform.includes(Math.PI / 2 + 'rad'));
        api.setHeading(-Math.PI / 2);
        game.tick(now += 40);
        assert.ok(marker.style.transform.includes('rotate(0rad)'));
        for (let i = 0; i < 24; i++) game.tick(now += 40);
        assert.equal(marker.hidden, true);
    } finally { game.dom.window.close(); }
});

test('Kit pays once after reloading a completed request, even if the player never spoke to Kit before', () => {
    const game = openGame({ town:true }), { api, window } = game;
    try {
        api.start(); api.openShop('waygate'); api.fastTravel(1);
        const run = api.state.combat;
        let now = window.performance.now();
        for (let i = 0; i < 2; i++) {
            run.hurtEnemy(run.spawn('wanderer', run.maze.start), 100);
            game.tick(now += 40);
        }
        assert.match(window.document.getElementById('favorAlert').textContent, /Talk to Kit.*8 coins/);
        assert.match(window.document.getElementById('step').textContent, /chest.*guardian/);
        const saved = JSON.parse(window.localStorage.getItem('dungeon-progress-v1'));
        const fresh = openGame({ town:true, saved });
        try {
            fresh.api.start();
            speakTo(fresh, 'Kit', 22.4, 27.2);
            assert.equal(fresh.api.state.combat.coins, 16);
            press(fresh, 'Escape'); press(fresh, 'KeyF');
            assert.equal(fresh.api.state.combat.coins, 16);
            assert.equal(JSON.parse(fresh.window.localStorage.getItem('dungeon-progress-v1')).coins, 16);
        } finally { fresh.dom.window.close(); }
    } finally { game.dom.window.close(); }
});

test('late Waygate menus stay bounded and allow direct travel to an old checkpoint', () => {
    const game = openGame({town:true, saved:{version:1, highestDepth:20000}});
    try {
        game.api.start(); game.api.openShop('waygate');
        const choices = game.window.document.getElementById('checkpointChoices');
        assert.equal(choices.querySelectorAll('button').length, 7);
        const field = choices.querySelector('input');
        field.value = '18';
        assert.equal(field.checkValidity(),false);
        field.value = '35';
        choices.querySelector('form').dispatchEvent(new game.window.Event('submit',{cancelable:true}));
        assert.equal(game.api.state.depth,35);
        assert.ok(game.api.state.world.getObjectByName('Miners’ enamel inlays'));
    } finally { game.dom.window.close(); }
});

test('the southern path reaches Clover and gives an immediate interaction response', () => {
    const game = openGame({town:true});
    try {
        game.api.start();
        Object.assign(game.api.position,{x:24,z:48});
        press(game,'KeyF');
        assert.match(game.window.document.getElementById('travel').textContent,/two hops/);
    } finally { game.dom.window.close(); }
});

test('jump buffers a late press once and forgets an early press',t=>{
    const game=openGame(),{api}=game;
    t.after(()=>game.window.close());
    api.start();
    const ticks=n=>{for(let i=0;i<n;i++)api.move(.02)};
    assert.ok(api.jump());
    ticks(28);
    assert.equal(api.jump(),false);
    ticks(5);
    assert.ok(api.state.verticalSpeed>0);
    assert.equal(api.jump(),false);
    ticks(18);
    assert.equal(api.jump(),false);
    ticks(15);
    assert.equal(api.state.jumpHeight,0);
    assert.equal(api.state.verticalSpeed,0);
});

test('walking off a warehouse platform gives one brief jump opportunity',t=>{
    const game=openGame({warehouse:true,motion:true}),{api}=game;
    t.after(()=>game.window.close());
    game.window.document.querySelector('.shelf button').click();
    api.position.x=9.6;api.position.z=52.9;api.setHeading(0);
    api.jump();api.move(.2);
    press(game,'KeyW');api.move(.15);press(game,'KeyW','keyup');
    for(let i=0;i<20;i++)api.move(.02);
    api.position.z=52.46;
    press(game,'KeyS');api.move(.02);api.move(.04);
    assert.ok(api.state.jumpHeight>0);
    assert.ok(api.jump());
    assert.equal(api.jump(),false);
});

test('corridor enamel follows the rendered cavern even across bends',()=>{
    for(let depth=1;depth<=5;depth++){
        const game=openGame({town:true,query:'?opening='+depth+'#playtest'});
        try{
            const {world,walls}=game.api.state;
            const attr=world.getObjectByName('Miners’ enamel inlays').geometry.attributes.position;
            const edges=walls.flatMap(w=>(w.userData.arcs||[]).map(({path,i})=>path[i]));
            assert.ok(attr.count>0&&edges.length>0);
            for(let i=0;i<attr.count;i++){
                const x=attr.getX(i),z=attr.getZ(i);
                assert.ok(edges.some(p=>{
                    const t=Math.max(0,Math.min(p.length,(x-p.x)*p.dx+(z-p.z)*p.dz));
                    return (x-p.x-t*p.dx)**2+(z-p.z-t*p.dz)**2<=.025**2;
                }),'Detached enamel on floor '+depth);
            }
        } finally {game.dom.window.close()}
    }
});
