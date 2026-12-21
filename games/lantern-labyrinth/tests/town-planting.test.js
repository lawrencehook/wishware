const test = require('node:test');
const assert = require('node:assert/strict');
const { openGame, THREE } = require('./harness.js');

test('outdoor plants stay outside the five rooms and their swinging doorways', t => {
    const g = openGame({town:true});
    t.after(() => g.window.close());
    g.api.start();
    const {world,townWorld} = g.api.state;
    const beds = world.children.filter(o => /climbing roses|wildflower beds/.test(o.name));
    assert.ok(beds.length>0);
    const point = new THREE.Vector3();
    for (const bed of beds) {
        const vertices = bed.geometry.attributes.position;
        for (let i=0; i<vertices.count; i++) {
            const {x,y,z} = point.fromBufferAttribute(vertices,i).applyMatrix4(bed.matrixWorld);
            for (const b of townWorld.bounds) {
                // Walls extend 11 cm from each edge. Door openings are 1.4 m wide.
                const face = b.x1<22.4 ? b.x2 : b.x1;
                if (x>b.x1+.114 && x<b.x2-.114 && z>b.z1+.114 && z<b.z2-.114)
                    assert.fail(bed.name+' inside '+b.building+' at '+[x,y,z]);
                if (y<2.3 && Math.abs(x-face)<1.4 && Math.abs(z-(b.z1+b.z2)/2)<.7)
                    assert.fail(bed.name+' blocks '+b.building+' door at '+[x,y,z]);
            }
        }
    }
    assert.deepEqual(g.errors,[]);
});
