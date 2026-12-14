const assert = require('node:assert/strict');
const { test } = require('node:test');
const { openGame, THREE } = require('./harness.js');

test('compact walls preserve contact lighting and stone mapping at every original band', () => {
    const game = openGame();
    try {
        const { walls, world, maze } = game.api.state;
        const stone = walls.filter(w => w.userData.arcs);
        assert.equal(stone.length, 3);
        const loops = new Map();
        for (const batch of stone) {
            const { attributes:{ position,color,uv,normal }, index } = batch.geometry;
            const {arcs} = batch.userData;
            assert.equal(index.count,arcs.length*30);
            assert.ok(index.array.every(i => i<position.count));
            for (const [segment, {id,path,i}] of arcs.entries()) {
                const a = index.getX(segment*30), b = index.getX(segment*30+1);
                assert.ok(uv.getX(b)>uv.getX(a));
                const p=path[i], q=path[(i+1)%path.length];
                assert.ok(Math.abs(position.getX(a)-p.x)<1e-5 && Math.abs(position.getZ(a)-p.z)<1e-5);
                assert.ok(Math.abs(position.getX(b)-q.x)<1e-5 && Math.abs(position.getZ(b)-q.z)<1e-5);
                // A right-facing normal points into the walkable volume.
                assert.ok(p.dx*normal.getZ(a)-p.dz*normal.getX(a)>0);
                if (!loops.has(id)) loops.set(id,Array(path.length));
                const point=k=>[position.getX(k),position.getZ(k),normal.getX(k),normal.getZ(k),color.getX(k)];
                loops.get(id)[i]={from:point(a),to:point(b),u:uv.getX(a),v:uv.getX(b)};
                const bands = new Map();
                for(let j=a;j<a+6;j++){
                    const y=position.getY(j);
                    assert.equal(uv.getY(j),y/6);
                    bands.set(y,color.getX(j)/color.getX(a+2));
                }
                const heights=[...bands.keys()];
                for(let y=0;y<=6;y+=.75){
                    const lo=heights.filter(h=>h<=y).pop(), hi=heights.find(h=>h>=y);
                    const t=lo===hi?0:(y-lo)/(hi-lo);
                    const shade=bands.get(lo)*(1-t)+bands.get(hi)*t;
                    assert.ok(Math.abs(shade-Math.min(1,.32+y*.76,.24+(6-y)*.32))<1e-6);
                }
            }
        }
        assert.equal(loops.size,maze.grid.contours.length);
        for(const ring of loops.values()){
            for(const [i,p] of ring.entries()){
                const next=ring[(i+1)%ring.length];
                assert.deepEqual(p.to,next.from);
                assert.ok(Number.isInteger(p.v-next.u));
            }
        }
        const gardens = world.children.filter(o => o.name.startsWith('Understory'));
        assert.ok(gardens.length > 1 && gardens.length <= maze.rooms.length);
        for (const garden of gardens) {
            assert.ok(garden.frustumCulled);
            assert.equal(garden.material, gardens[0].material);
            const { index, attributes } = garden.geometry;
            assert.ok(index.array.every(i => i < attributes.position.count));
        }
    } finally { game.dom.window.close(); }
});

test('turning restores visible skylights and leaves all wall IDs intact', () => {
    const game = openGame();
    try {
        const { api } = game;
        const { walls, world, camera } = api.state;
        const crowns = world.children.find(o => o.isInstancedMesh && o.geometry.type === 'TorusGeometry' &&
            o.geometry.parameters.radius === 1.94);
        assert.equal(crowns.frustumCulled, false);
        const originals = Array.from({ length: crowns.instanceMatrix.count }, (_, i) => {
            const matrix = new THREE.Matrix4();
            crowns.getMatrixAt(i, matrix);
            return matrix;
        });
        api.start();
        const now = game.window.performance.now();
        for (let i = 0; i < 5; i++) {
            api.setHeading(i * Math.PI / 2);
            game.tick(now + 16 * (i + 1));
            const view = new THREE.Frustum().setFromProjectionMatrix(
                new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
            const expected = originals.filter(m => view.intersectsSphere(crowns.geometry.boundingSphere.clone().applyMatrix4(m)));
            assert.equal(crowns.count, expected.length);
            expected.forEach((m, slot) => {
                const actual = new THREE.Matrix4();
                crowns.getMatrixAt(slot, actual);
                assert.ok(actual.equals(m));
            });
            for (const w of walls) if (w.userData.arcs) assert.equal(w.geometry.index.count, w.userData.arcs.length*30);
        }
        assert.deepEqual(game.errors, []);
    } finally { game.dom.window.close(); }
});
