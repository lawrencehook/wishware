const test = require('node:test');
const assert = require('node:assert/strict');
const { openGame, press, THREE: T } = require('./harness');
const Maze = require('../maze');
const Town = require('../town');
const Inn = require('../inn');

function room() {
    const map = Maze.town(), town = Town.build(map);
    const building = map.buildings.find(b => b.id === 'inn');
    const world = new T.Group(), clock = {value: 0};
    Inn.build(T, world, building, town, 3.2, clock);
    world.updateMatrixWorld(true);
    return {map, town, world, clock, views: world.userData.inn.views};
}

test('the painted inn leaves the collision shell intact and needs two bounded draws', () => {
    const {map, town, world, clock, views} = room();
    assert.deepEqual(town, Town.build(map));
    assert.equal(world.children.length, 2);
    let triangles = 0;
    for (const m of world.children) {
        assert.ok(m.isMesh && !m.castShadow && !m.receiveShadow);
        const g = m.geometry;
        for (const a of Object.values(g.attributes)) {
            assert.equal(a.count, g.attributes.position.count);
            assert.ok(a.array.every(Number.isFinite));
        }
        assert.ok(g.index.array.every(i => i < g.attributes.position.count));
        triangles += g.index.count / 3;
    }
    assert.ok(triangles < 10000, 'keep both levels and moving lights below 10k triangles');
    const light = world.children.find(m => m.material.transparent);
    assert.equal(light.material.uniforms.clockTime, clock);
    assert.equal(light.material.depthWrite, false);
    for (const view of Object.values(views)) {
        const {x, z, feet} = view;
        assert.ok(Town.canStand(map, town, x, z, feet));
        assert.equal(Town.support(town, x, z, feet), feet);
    }
});

test('stair finishes match every real step and keep the headroom, door and windows clear', () => {
    const {map, town, world} = room();
    const mesh = world.children.find(m => !m.material.transparent);
    const ramp = town.ramps.find(r => r.building === 'inn');
    const x = (ramp.x1+ramp.x2)/2;
    const ray = (origin,direction,far) => new T.Raycaster(new T.Vector3(...origin),
        new T.Vector3(...direction),0,far).intersectObject(mesh)[0];
    for (const step of town.boxes.filter(b => b.kind === 'step' && b.building === 'inn')) {
        const top = step.y + step.h/2;
        const landing = ray([x,top+.25,step.z],[0,-1,0],.35);
        assert.ok(landing && Math.abs(landing.point.y-top) < .016);
        assert.ok(!ray([x,top+.025,step.z],[0,1,0],1.75));
    }
    // The fuel store ends before the high, walkable section. At the top
    // the railing leaves the full passage from the landing to the loft.
    const underneath = ramp.z2-.51;
    assert.ok(Town.canStand(map,town,x,underneath,0));
    assert.ok(!ray([x,.05,underneath],[0,1,0],1.7));
    assert.ok(!ray([x,ramp.top+.7,ramp.z2+.38],[1,0,0],2.84));
    const bounds = town.bounds.find(b => b.building === 'inn');
    const z = (bounds.z1+bounds.z2)/2, middle = (bounds.x1+bounds.x2)/2;
    for (const dz of [-.57,0,.57]) {
        assert.ok(!ray([bounds.x2+1,1.56,z+dz],[-1,0,0],5));
    }
    for (const y of [1.6,4.4]) {
        for (const side of [-1,1]) {
            assert.ok(!ray([middle,y,z+side*4.09],[0,0,side],1));
            assert.ok(!ray([bounds.x2-.68,y,z+side*1.9],[1,0,0],1));
        }
        assert.ok(!ray([bounds.x1+.69,y,z],[-1,0,0],1));
    }
});

test('the temporary hearth visit heals once for free and respects walls and other F actions', () => {
    const saved = {version:1, highestDepth:5, vitalityLevel:2, coins:49};
    const game = openGame({town:true, query:'?inn=hearth#playtest', saved});
    const {api,window:w} = game;
    const prompt = () => w.document.getElementById('travel').textContent;
    try {
        api.start();
        const {combat,world,maze} = api.state, {fire} = world.userData.inn;
        const {health,coins} = combat, {x,z} = api.position;
        assert.equal(combat.maxHealth - health, 35);
        assert.match(prompt(), /Rest by the fire.*35/);

        // A player just outside the north wall stays cold.
        api.position.x = fire.x;
        api.position.z = fire.z - 1.09;
        api.updateHud();
        assert.doesNotMatch(prompt(), /fire/);
        Object.assign(api.position, {x,z});

        const doors = maze.doors;
        maze.doors = [{x:x/3.2, z:z/3.2, open:false}];
        api.updateHud();
        assert.match(prompt(), /Open door/);
        maze.doors = doors;
        api.updateHud();
        press(game, 'KeyF');
        assert.equal(combat.health, combat.maxHealth);
        assert.match(prompt(), /Health full/);
        api.travel();
        assert.equal(combat.coins, coins);
        assert.equal(api.state.phase, 'playing');
        assert.deepEqual(JSON.parse(w.localStorage.getItem('dungeon-progress-v1')), saved);
        assert.equal(w.localStorage.getItem('bellwick-test-v1'), null);

        let disposed = 0;
        const inn = world.getObjectByName('inn interior');
        inn.material.map.addEventListener('dispose', () => disposed++);
        api.newMaze();
        assert.equal(disposed, 1);
        assert.notEqual(api.state.world.getObjectByName('inn interior').material.map, inn.material.map);
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('the loft cannot heal through its floor and the front door still offers the inn service', () => {
    for (const name of ['loft','door']) {
        const motion = name==='loft';
        const game = openGame({town:true, query:'?inn='+name+'#playtest', motion});
        try {
            const {api} = game;
            api.start();
            const {combat,world,groundHeight} = api.state;
            const {clockTime} = world.getObjectByName('Inn firelight').material.uniforms;
            const start = clockTime.value, now = game.window.performance.now();
            game.tick(now+25);
            game.tick(now+50);
            assert.equal(clockTime.value > start, motion);
            if (name==='loft') {
                assert.equal(groundHeight, 2.8);
                Object.assign(api.position, world.userData.inn.fire);
                api.position.z += 1.5;
                combat.health -= 20;
                api.travel();
                assert.equal(combat.health, combat.maxHealth - 20);
            } else {
                assert.equal(groundHeight, 0);
                api.travel();
                assert.equal(api.state.phase, 'shop');
            }
            assert.deepEqual(game.errors, []);
        } finally { game.dom.window.close(); }
    }
});

test('opening the inn without playtest keeps the normal ranger and touch controls', () => {
    const saved = {version:1, coins:49, vitalityLevel:2};
    const game = openGame({town:true, query:'?inn=hearth', touch:true, saved});
    try {
        const {api} = game;
        api.start();
        const {combat,world} = api.state, {x,z} = world.userData.inn.views.hearth;
        assert.ok(Math.hypot(api.position.x-x,api.position.z-z)>3);
        assert.equal(combat.health, combat.maxHealth);
        assert.equal(combat.coins, saved.coins);
        combat.health -= 11;
        Object.assign(api.position, {x,z});
        api.updateHud();
        const button = game.window.document.getElementById('travel');
        assert.match(button.textContent, /11 health/);
        button.click();
        assert.equal(combat.health, combat.maxHealth);
        assert.equal(combat.coins, saved.coins);
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});
