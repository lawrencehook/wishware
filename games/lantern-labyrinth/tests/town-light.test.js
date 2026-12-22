const test = require('node:test');
const assert = require('node:assert/strict');
const { openGame, THREE } = require('./harness.js');

function program(material) {
    const {vertexShader,fragmentShader} = THREE.ShaderLib.standard;
    const shader = {vertexShader,fragmentShader,uniforms:{}};
    material.onBeforeCompile(shader);
    return shader;
}

test('unlit town faces skip direct light work without sharing the painted wall program with plain surfaces', t => {
    const before = THREE.ShaderChunk.lights_fragment_begin;
    const g = openGame({town:true});
    t.after(() => g.window.close());
    const {world} = g.api.state;
    const surfaces = new Set();
    world.traverse(o => { if (o.material?.isMeshStandardMaterial) surfaces.add(o.material); });
    const painted = [...surfaces].find(m => m.userData.wash);
    const plain = [...surfaces].find(m => !program(m).fragmentShader.includes('washPosition'));
    assert.ok(painted && plain);
    assert.notEqual(plain.customProgramCacheKey(),painted.customProgramCacheKey());
    assert.match(program(painted).fragmentShader,/washPosition/);
    for (const material of [painted,plain]) {
        const shader = program(material).fragmentShader;
        const start = shader.indexOf('getDirectionalDirectLightIrradiance(');
        const end = shader.indexOf('getShadow(',start);
        assert.ok(start>=0 && end>start);
        assert.match(shader.slice(start,end),/dot\(geometry.normal,\s*directLight.direction\)\s*>\s*0/);
        assert.match(shader,/#include <lights_fragment_end>/);
        assert.match(shader,/#include <fog_fragment>/);
    }
    assert.equal(THREE.ShaderChunk.lights_fragment_begin,before);
    assert.deepEqual(g.errors,[]);
});
