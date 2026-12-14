const test = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('../../../libs/three-0.128.0/three.min.js');
const Villagers = require('../villagers.js');

test('residents work at spawn, turn smoothly, and return to their tasks after leaving earshot', () => {
    const world = new THREE.Group();
    const village = Villagers.create(THREE, world, 15);
    const spawn = { x: 22.4, z: 32 };
    village.update(0.05, spawn, false);
    assert.deepEqual(village.people.map(p => p.item.name), ['Route map', 'Brass medallion', 'Fresh loaves', 'Handbell']);
    for (const p of village.people) {
        assert.equal(p.near, false);
        assert.equal(p.group.rotation.y, p.yaw);
        assert.ok(p.head.rotation.x > 0.45);
    }
    const kit = village.people[0];
    const approach = (distance, outside = true) => village.update(0.05, { x: kit.x, z: kit.z + distance }, false, outside);
    approach(3.2);
    assert.equal(kit.near, false);
    approach(3);
    assert.ok(kit.group.rotation.y > kit.yaw && kit.group.rotation.y < 0);
    for (let i = 0; i < 30; i++) approach(3.2);
    assert.ok(kit.near && Math.abs(kit.group.rotation.y) < 0.01);
    assert.ok(Math.abs(kit.head.rotation.x) < 0.05);
    for (let i = 0; i < 30; i++) approach(3.5);
    assert.ok(!kit.near && Math.abs(kit.group.rotation.y - kit.yaw) < 0.01);
    assert.ok(kit.head.rotation.x > 0.45);
    approach(2, false);
    assert.equal(kit.near, false);
});

test('Rowan signals a homecoming and the village turns to listen after her rescue',()=>{
    const spawn={x:22.4,z:32};
    for(const depth of [4,5,15]){
        const village=Villagers.create(THREE,new THREE.Group(),depth);
        let bells=0;
        for(let i=0;i<205;i++)bells+=Number(village.update(.05,spawn,false));
        assert.equal(bells,Number(depth>=5));
        if(depth>=5){
            const kit=village.people[0];
            assert.ok(Math.abs(kit.group.rotation.y-kit.yaw)>.2);
            for(let i=0;i<100;i++)village.update(.05,spawn,false);
            assert.ok(Math.abs(kit.group.rotation.y-kit.yaw)<.01);
        }
    }
});
