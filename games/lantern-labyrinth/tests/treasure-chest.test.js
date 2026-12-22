const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const T = require('../../../libs/three-0.128.0/three.min.js');
const Chest = require('../treasure-chest');

function create(t, guarded = false, api = Chest) {
    const holder = new T.Group();
    const {base, lid, wood} = api.build(T,holder,guarded);
    t.after(() => {
        base.geometry.dispose();
        lid.geometry.dispose();
        wood.dispose();
    });
    return {holder,base,lid,wood};
}

test('both variants fit the existing footprint and relic clearance in two opaque draws', t => {
    for (const guarded of [false,true]) {
        const {holder,base,lid,wood} = create(t,guarded);
        assert.deepEqual(holder.children,[base,lid]);
        assert.ok(wood.vertexColors && !wood.transparent && !wood.map);
        let faces = 0;
        for (const part of holder.children) {
            const g = part.geometry, {position,normal,color} = g.attributes;
            assert.ok(part.isMesh && part.userData.noBatch && !part.castShadow);
            assert.equal(part.children.length,0);
            assert.equal(part.material,wood);
            assert.equal(g.groups.length,0);
            assert.ok(g.index.array.every(j => j < position.count));
            for (const a of [position,normal,color]) {
                assert.equal(a.count,position.count);
                assert.ok(a.array.every(Number.isFinite));
            }
            const v = new T.Vector3();
            for (let j=0; j<normal.count; j++) {
                assert.ok(Math.abs(v.fromBufferAttribute(normal,j).length()-1)<.0001);
            }
            faces += g.index.count/3;
        }
        assert.ok(faces < 5000);
        const {min,max} = new T.Box3().setFromObject(holder);
        assert.ok(min.x >= -.6 && max.x <= .6 && min.z >= -.401 && max.z <= .45);
        assert.equal(min.y,0);
        // The gem is centered at 1 m, bobbing ±.06 with .14 × 1.35 vertical radius.
        assert.ok(max.y < 1-.06-.14*1.35);
    }
});

test('the hinged shell uncovers real depth, coins, flask and a bell facing the approach', t => {
    const {holder,base,lid} = create(t);
    const pin = lid.position.clone();
    function first(origin,target) {
        const from = new T.Vector3(...origin);
        const ray = new T.Raycaster(from,new T.Vector3(...target).sub(from).normalize());
        return ray.intersectObject(holder,true)[0];
    }
    const above = (x,z) => first([x,2,z],[x,0,z]);
    const eye = [0,1.4,2.08];
    holder.updateMatrixWorld(true);
    assert.equal(above(0,0).object,lid);
    assert.equal(first(eye,[-.31,.43,-.12]).object,lid);
    lid.rotation.x = -1.4;
    holder.updateMatrixWorld(true);
    assert.ok(lid.localToWorld(new T.Vector3()).distanceTo(pin) < 1e-6);
    assert.equal(above(0,0).object,base);
    assert.ok(above(.51,.24).point.y - above(0,0).point.y > .24);
    const stack = first(eye,[.14,.37,-.174]);
    const bottle = first(eye,[-.309,.43,-.123]);
    assert.equal(stack.object,base);
    assert.equal(bottle.object,base);
    assert.ok(stack.point.z < 0 && stack.point.y > .34);
    assert.ok(bottle.point.z < 0 && bottle.point.y > .41);
    assert.equal(first(eye,[0,.855,-.309]).object,lid);
});

test('browser builds use different seals and independent materials for the guard alarm', t => {
    const world = vm.createContext({});
    for (const file of ['heritage-town.js','treasure-chest.js']) {
        vm.runInContext(fs.readFileSync(require.resolve('../'+file),'utf8'),world,{filename:file});
    }
    const plain = create(t,false,world.TreasureChest);
    const sealed = create(t,true,world.TreasureChest);
    assert.notEqual(plain.wood,sealed.wood);
    assert.notDeepEqual(plain.lid.geometry.attributes.color.array,sealed.lid.geometry.attributes.color.array);
    sealed.wood.emissive.setHex(0x441d37);
    assert.equal(sealed.base.material.emissive.getHex(),0x441d37);
    assert.equal(sealed.lid.material.emissive.getHex(),0x441d37);
    assert.equal(plain.lid.material.emissive.getHex(),0);
    sealed.lid.rotation.x = -1.4;
    assert.equal(plain.lid.rotation.x,0);
});
