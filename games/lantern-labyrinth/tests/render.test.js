const test = require('node:test');
const assert = require('node:assert/strict');
const { openGame, press, THREE } = require('./harness.js');

test('Enter draws the world immediately, before waiting for another animation frame', () => {
    const game = openGame({town:true});
    try {
        const before = game.renders;
        press(game,'Enter');
        assert.equal(game.api.state.phase,'playing');
        assert.ok(game.renders > before);
    } finally { game.dom.window.close(); }
});

test('both lighting settings render directly without pixel reads or a screen overlay', () => {
    for (const painted of [true,false]) {
        const game = openGame({town:true});
        try {
            const { renderer, sunlight } = game.api.state;
            const toggle = game.window.document.getElementById('painting');
            let reads = 0, targets = 0;
            renderer.getContext = () => ({ readPixels() { reads++; } });
            renderer.setRenderTarget = () => { targets++; };
            toggle.checked = painted;
            toggle.dispatchEvent(new game.window.Event('change'));
            assert.equal(game.window.localStorage.getItem('bellwick-paint'), painted ? 'on' : 'off');
            const before = game.renders, color = sunlight.color.getHex();
            game.window.document.getElementById('play').click();
            assert.equal(game.api.state.phase,'playing');
            assert.equal(game.renders,before + 1);
            toggle.checked = !painted;
            toggle.dispatchEvent(new game.window.Event('change'));
            assert.notEqual(sunlight.color.getHex(),color);
            game.tick(game.window.performance.now()+16);
            assert.equal(game.renders,before+2);
            assert.equal(reads+targets,0);
            assert.deepEqual(game.errors,[]);
        } finally { game.dom.window.close(); }
    }
});

test('a failed first draw retries with a smaller buffer and shadows off', () => {
    const game = openGame({town:true});
    try {
        const {renderer,sunlight} = game.api.state;
        renderer.shadowMap = {enabled:true};
        let ratio, attempts = 0;
        renderer.setPixelRatio = value => { ratio = value; };
        renderer.render = () => { if (++attempts === 1) throw new Error('Cannot allocate shadow buffer'); };
        game.window.innerWidth = 3840;
        game.window.innerHeight = 2160;
        press(game,'Enter');
        assert.equal(attempts,2);
        assert.equal(game.api.state.phase,'playing');
        assert.ok(3840*2160*ratio*ratio <= 960001);
        assert.equal(renderer.shadowMap.enabled,false);
        assert.equal(sunlight.castShadow,false);
        game.tick(game.window.performance.now()+16);
        assert.equal(attempts,3);
        assert.deepEqual(game.errors,[]);
    } finally { game.dom.window.close(); }
});

test('all village upgrades survive real Three.js visibility checks and a return from the dungeon', () => {
    for (const highestDepth of [1,2,5,10,15,50]) {
        const game = openGame({town:true,saved:{version:1,highestDepth}});
        try {
            const { api } = game;
            const frustum = new THREE.Frustum();
            const verify = () => {
                const {world,camera} = api.state;
                camera.updateMatrixWorld();
                world.updateMatrixWorld();
                frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
                world.traverse(object => {
                    if (!object.isMesh && !object.isPoints && !object.isLine) return;
                    assert.ok(object.geometry?.isBufferGeometry,object.name || 'expected renderable geometry');
                    assert.doesNotThrow(() => frustum.intersectsObject(object));
                });
            };
            api.start();
            verify();
            api.openShop('waygate');
            assert.ok(api.fastTravel(1));
            api.travel();
            assert.equal(api.state.depth,0);
            verify();
            assert.deepEqual(game.errors,[]);
        } finally { game.dom.window.close(); }
    }
});

test('Bellwick reuses shadows and skips distant trees, with a reversible low-cost mode', () => {
    const game = openGame({town:true, saved:{version:1,highestDepth:15}});
    try {
        const {renderer,world,sunlight,bowString} = game.api.state;
        const low = game.window.document.getElementById('lightGraphics');
        const trees = world.children.filter(o=>['Autumn canopy','Highland firs'].includes(o.name));
        const count = () => trees.reduce((n,t)=>n+t.count,0);
        assert.ok(trees.every(t => !t.castShadow && !t.frustumCulled));
        const total = count();
        game.api.start();
        const visible = count();
        assert.ok(visible > 0 && visible < total);
        assert.equal(renderer.shadowMap.autoUpdate,false);
        assert.equal(renderer.shadowMap.needsUpdate,true);
        renderer.shadowMap.needsUpdate = false;
        let now = game.window.performance.now();
        const version = bowString.geometry.attributes.position.version;
        for (let i=0;i<10;i++) game.tick(now+=16);
        assert.equal(renderer.shadowMap.needsUpdate,false);
        assert.equal(bowString.geometry.attributes.position.version,version);
        game.api.setHeading(Math.PI);
        game.tick(now+=16);
        assert.ok(count()>0 && count()<total);
        game.api.setHeading(0);
        game.tick(now+=16);
        assert.equal(count(),visible);
        const surfaces = new Map();
        world.traverse(o => { if (o.material?.bumpMap) surfaces.set(o.material, o.material.bumpMap); });
        assert.ok(surfaces.size > 0);
        for (const on of [true,false]) {
            low.checked = on;
            low.dispatchEvent(new game.window.Event('change'));
            for (const [material,map] of surfaces) assert.equal(material.bumpMap, on ? null : map);
            assert.equal(renderer.shadowMap.enabled,!on);
            assert.equal(sunlight.castShadow,!on);
            assert.equal(game.window.localStorage.getItem('bellwick-performance'),on?'on':'off');
        }
        assert.deepEqual(game.errors,[]);
    } finally { game.dom.window.close(); }
});

test('volley meshes share resources and are reused across shots', () => {
    const game = openGame();
    try {
        const {api} = game;
        api.start();
        const {combat,world} = api.state;
        const arrow = id => ({id,x:1,y:1,z:1,vx:1,vy:0,vz:0});
        combat.arrows = [arrow(1),arrow(2)];
        api.syncCombat();
        const meshes = () => world.children.filter(o=>o.name==='Flying arrow');
        const [first,second] = meshes();
        assert.equal(first.children[0].geometry,second.children[0].geometry);
        assert.equal(first.children.length,1,'one draw for the whole shaft, feathers and head');
        assert.equal(first.children[0].material,second.children[0].material);
        assert.ok(first.children[0].geometry.index.count/3<64);
        combat.arrows = [];
        api.syncCombat();
        assert.ok(meshes().every(o=>!o.visible));
        combat.arrows = [arrow(3)];
        api.syncCombat();
        assert.equal(meshes().length,2);
        assert.equal(meshes().filter(o=>o.visible).length,1);
    } finally { game.dom.window.close(); }
});

test('paused scenes draw once per change and resume continuously', () => {
    const game = openGame();
    try {
        game.api.start();
        game.api.pause();
        let now = game.window.performance.now();
        game.tick(now += 16);
        const frozen = game.renders;
        game.tick(now += 500);
        assert.equal(game.renders, frozen);
        game.window.dispatchEvent(new game.window.Event('resize'));
        game.tick(now += 500);
        assert.equal(game.renders, frozen + 1);
        game.api.pause();
        game.tick(now += 16);
        game.tick(now += 16);
        assert.equal(game.renders, frozen + 3);
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});

test('saved Performance mode applies before the first frame and across floors', () => {
    const game = openGame({town:true, lowGraphics:true, saved:{version:1,highestDepth:15}});
    try {
        const {api} = game;
        api.start();
        assert.equal(api.state.renderer.options.antialias, false);
        const check = () => {
            assert.equal(api.state.renderer.shadowMap.enabled, false);
            api.state.world.traverse(({material}) => {
                for (const m of [material].flat()) assert.ok(!m?.bumpMap);
            });
        };
        check();
        api.openShop('waygate');
        assert.ok(api.fastTravel(15));
        check();
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});
