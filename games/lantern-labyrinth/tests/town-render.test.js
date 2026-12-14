const test = require('node:test');
const assert = require('node:assert/strict');
const { openGame, THREE } = require('./harness');
const Refuge = require('../refuge');

test('Bellwick culls complete foliage patches at spawn without thinning the beds', () => {
    const game = openGame({ town: true });
    try {
        game.api.start();
        assert.deepEqual(game.errors, []);
        const { world, camera } = game.api.state;
        world.updateMatrixWorld(true);
        camera.updateMatrixWorld(true);
        const view = new THREE.Frustum().setFromProjectionMatrix(
            new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        let total = 0, submitted = 0;
        world.traverseVisible(mesh => {
            if (!mesh.isMesh || !/autumn brush|wildflower beds/.test(mesh.name)) return;
            const { position, color } = mesh.geometry.attributes;
            assert.equal(position.count, color.count);
            assert.equal(mesh.castShadow, false);
            assert.equal(mesh.receiveShadow, !!mesh.material.isMeshLambertMaterial);
            assert.ok(mesh.frustumCulled && mesh.geometry.boundingSphere.radius > 0);
            total += position.count / 3;
            if (view.intersectsObject(mesh)) submitted += position.count / 3;
        });
        assert.ok(total > 50000 && submitted > 0);
        assert.ok(submitted < total * 0.8);
    } finally { game.dom.window.close(); }
});

test('refuge preserves project colors and shadow groups as each tier unlocks', () => {
    for (const [depth, draws] of [[1, 0], [2, 2], [5, 2], [10, 3], [15, 3]]) {
        const world = new THREE.Group();
        Refuge.build(THREE, world, { boxes: [] }, depth);
        const batches = world.children.filter(o => o.isMesh);
        assert.equal(batches.length, draws);
        for (const batch of batches) {
            assert.ok(batch.isInstancedMesh);
            assert.equal(batch.frustumCulled, false);
            assert.equal(batch.instanceColor.count, batch.count);
            assert.equal(batch.castShadow, batch.geometry.type === 'BoxGeometry' && !!batch.material.isMeshStandardMaterial);
            assert.equal(batch.receiveShadow, batch.geometry.type === 'BoxGeometry');
        }
        if (depth >= 2) {
            const post = new THREE.Matrix4(), color = new THREE.Color();
            batches[0].getMatrixAt(0, post);
            batches[0].getColorAt(0, color);
            assert.ok(new THREE.Vector3().setFromMatrixPosition(post).distanceTo(new THREE.Vector3(20.4, 0.18, 13.8)) < 0.00001);
            assert.equal(color.getHex(), 0x2d3542);
        }
    }
});
