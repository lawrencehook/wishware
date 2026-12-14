const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../../../libs/three-0.128.0/three.min.js');
const Critters = require('../critters.js');

test('wildlife greets only nearby visitors, and returns to idle after a response', () => {
    const world = new T.Group(), wildlife = Critters.create(T,world);
    const spawn = {x:22.4,z:32};
    wildlife.update(.05,spawn,false,true);
    assert.equal(wildlife.prompt(spawn),'');
    assert.equal(wildlife.interact(spawn),false);
    assert.equal(world.getObjectByName('Ember').visible,false);
    for (const name of ['Pip','Crumb','Ember','Clover']) {
        const friend = world.getObjectByName(name);
        const visitor = {x:friend.position.x+.75,z:friend.position.z+.8};
        const action = wildlife.prompt(visitor);
        assert.ok(action.startsWith('F · ') && action.endsWith(name));
        assert.ok(wildlife.interact(visitor));
        wildlife.update(.5,visitor,false,true);
        assert.ok(friend.visible);
        const response = wildlife.prompt(visitor);
        assert.ok(response.includes(name) && response!==action);
        assert.ok(wildlife.interact(visitor));
        assert.equal(wildlife.prompt(visitor),response);
        wildlife.update(2.2,visitor,false,true);
        assert.equal(wildlife.prompt(visitor),action);
        assert.ok(wildlife.interact(visitor));
        wildlife.update(.5,visitor,true,true);
        assert.notEqual(wildlife.prompt(visitor),response);
        assert.equal(friend.children[0].position.y,0);
        wildlife.update(2.2,visitor,true,true);
    }
    let triangles = 0;
    const materials = new Set();
    world.traverse(obj=>{
        if (!obj.isMesh) return;
        assert.equal(obj.castShadow,false);
        triangles += obj.geometry.index.count/3;
        materials.add(obj.material);
    });
    assert.equal(materials.size,1);
    assert.ok(triangles<5000);
});
