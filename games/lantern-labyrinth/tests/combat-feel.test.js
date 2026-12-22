const test = require('node:test');
const assert = require('node:assert/strict');
const {openGame,press,THREE}=require('./harness');

test('first person sweep tracks the hand, leaves a finite trail, then returns to rest',t=>{
    const game=openGame({motion:true}), {api,window}=game;
    t.after(()=>window.close());
    api.start();
    const {camera,rightArm,combat}=api.state;
    const blade=camera.getObjectByName('Bellwick hanger');
    const trail=camera.getObjectByName('Sweep trail');
    const foe=combat.spawn('hunter',combat.maze.start);
    foe.x=api.position.x;foe.z=api.position.z-1;
    api.setHeading(0);
    let now=window.performance.now();
    press(game,'KeyV');press(game,'KeyV','keyup');
    assert.ok(blade.visible&&trail.visible);
    const x=blade.position.x;
    for(let i=0;i<4;i++){
        game.tick(now+=40);
        const grip=blade.getWorldPosition(new THREE.Vector3());
        const hand=rightArm.userData.hand.getWorldPosition(new THREE.Vector3());
        assert.ok(hand.distanceTo(grip)<1e-5);
    }
    assert.ok(x-blade.position.x>.1);
    assert.ok(trail.geometry.attributes.position.array.every(Number.isFinite));
    const burst=api.state.world.getObjectByName('Strike sparks');
    assert.ok(burst.visible);
    for(let i=0;i<8;i++)game.tick(now+=40);
    assert.ok(!blade.visible&&!trail.visible&&!burst.visible);
    assert.deepEqual(game.errors,[]);
});
test('reduced motion bypasses the sweep and hit overlays',t=>{
    const game=openGame(),{api,window}=game;
    t.after(()=>window.close());
    api.start();
    press(game,'KeyV');
    assert.ok(!api.state.camera.getObjectByName('Bellwick hanger').visible);
    assert.ok(!api.state.world.getObjectByName('Strike sparks'));
    assert.ok(api.state.combat.sweepWait>0);
});

test('arrows leave fresh sparks after a descent and a return through the Waygate',t=>{
    const g=openGame({motion:true,playtest:true}),{api}=g;
    t.after(()=>g.window.close());
    api.start();
    function strike(n){
        const {combat:r,world}=api.state;
        assert.ok(!world.getObjectByName('Strike sparks'));
        for(let i=0;i<n;i++)r.hurtEnemy(r.enemies[0],1,false,api.position,'balanced');
        api.syncCombat();
        const hits=world.children.filter(o=>o.name==='Strike sparks'&&o.visible);
        assert.equal(hits.length,Math.min(4,n));
        return hits[0];
    }
    function take([x,z]){
        api.position.x=x*3.2;api.position.z=z*3.2;
        api.travel();
    }
    const first=strike(1);
    api.state.combat.omitGuardian();
    take(api.state.maze.exit);
    assert.equal(api.state.depth,2);
    const next=strike(6);
    assert.notEqual(next,first);
    take(api.state.maze.start);
    assert.equal(api.state.depth,0);
    take(api.state.maze.exit);
    assert.ok(api.fastTravel(1));
    assert.notEqual(strike(1),first);
    assert.deepEqual(g.errors,[]);
});
