const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const Discovery=require('../discovery-model');

test('five portable finds are centered, textured by vertex color and each use one draw',()=>{
    const names=['Brass pump','Copper screw','Weaver’s loom','Keystone','Bell seal'];
    for(const [index,name] of names.entries()){
        const mesh=Discovery.build(THREE,index),g=mesh.geometry;
        assert.equal(mesh.name,name);
        assert.ok(mesh.isMesh&&!mesh.parent&&!mesh.children.length);
        assert.ok(mesh.userData.noBatch&&!mesh.castShadow);
        assert.equal(g.groups.length,0);
        assert.ok(g.index.count/3<2500);
        assert.ok(!Array.isArray(mesh.material)&&mesh.material.vertexColors&&!mesh.material.map);
        const {position,normal,color}=g.attributes;
        assert.ok(g.index.array.every(i=>i<position.count));
        for(const attr of [normal,position,color]){
            assert.equal(attr.count,position.count);
            assert.ok(attr.array.every(Number.isFinite));
        }
        const bounds=g.boundingBox,size=bounds.getSize(new THREE.Vector3());
        assert.ok(bounds.getCenter(new THREE.Vector3()).length()<1e-6);
        assert.ok(size.y>=.58&&size.y<.63&&size.x<=.66&&size.z<=.66);
        assert.ok(size.x>.4&&size.z>.2,'recognizable from the side');
        assert.ok(g.boundingSphere.radius<.5);
        mesh.material.dispose();
        g.dispose();
    }
    for(const invalid of [-1,5,1.5,'1',undefined])assert.throws(()=>Discovery.build(THREE,invalid),RangeError);
});

test('browser module returns independent meshes so a reveal and a preview can overlap',()=>{
    const world=vm.createContext({});
    for(const filename of ['heritage-town.js','discovery-model.js'])
        vm.runInContext(fs.readFileSync(require.resolve('../'+filename),'utf8'),world,{filename});
    const first=world.DiscoveryModel.build(THREE,1),second=world.DiscoveryModel.build(THREE,1);
    assert.notEqual(first.geometry,second.geometry);
    assert.notEqual(first.material,second.material);
    assert.deepEqual(first.geometry.attributes.position.array,second.geometry.attributes.position.array);
    first.material.opacity=0;
    first.geometry.dispose();
    first.material.dispose();
    assert.equal(second.material.opacity,1);
    second.material.dispose();
    second.geometry.dispose();
});
