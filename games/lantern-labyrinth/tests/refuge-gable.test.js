const test=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const Refuge=require('../refuge');

test('the refuge closes the east gable, lights both beds and leaves the west approach open',()=>{
    function scene(depth,surfaces){
        const g=new THREE.Group(),town={boxes:[]};
        Refuge.build(THREE,g,town,depth,surfaces);
        g.updateMatrixWorld(true);
        const batches=g.children.filter(b=>b.isMesh);
        const triangles=batches.reduce((sum,b)=>sum+b.count*b.geometry.index.count/3,0);
        return {batches,triangles,boxes:town.boxes};
    }
    const woodTexture=new THREE.Texture(),plasterTexture=new THREE.Texture();
    const surfaces={woodTexture,plasterTexture,townWash(m){m.userData.wash=true;return m}};
    const before=scene(14,surfaces),flat=scene(15),after=scene(15,surfaces);
    assert.equal(before.batches.length,3);
    assert.equal(flat.batches.length,3);
    assert.equal(after.batches.length,5);
    assert.ok(after.batches.every(m=>m.isInstancedMesh&&!m.userData.disposableTexture));
    assert.ok(after.triangles-before.triangles<=1536);
    assert.deepEqual(after.boxes,flat.boxes);
    const plaster=after.batches.find(b=>b.material.map===plasterTexture);
    const timber=after.batches.find(b=>b.material.map===woodTexture);
    assert.equal(plaster.count,3);
    assert.ok(plaster.material.userData.wash);
    assert.ok(timber.count>0);
    assert.ok(woodTexture.matrix.equals(new THREE.Matrix3()));
    const glass=s=>s.batches.find(b=>b.material.isMeshBasicMaterial);
    assert.deepEqual(glass(after).instanceMatrix.array,glass(flat).instanceMatrix.array);
    assert.deepEqual(glass(after).instanceColor.array,glass(flat).instanceColor.array);
    assert.equal(after.boxes.length-before.boxes.length,7,'wall, two posts, two sides and two beds');
    const ray=(x,y,z,dx)=>new THREE.Raycaster(new THREE.Vector3(x,y,z),
        new THREE.Vector3(dx,0,0),0,4.8).intersectObjects(after.batches)[0];
    for(const offset of [-1.26,1.26]){
        const pane=ray(34,1.32,24.9+offset,-1);
        assert.ok(pane?.object.material.isMeshBasicMaterial);
    }
    for(const offset of [-1.9,-1.1,-.3,.3,1.1,1.9]){
        for(let y=2.28;y<3.35-Math.abs(offset)*.46;y+=.06){
            const hit=ray(34,y,24.9+offset,-1);
            assert.ok(hit?.point.x>30.16,'no gap under the eave at '+offset+', '+y);
        }
    }
    for(const y of [.4,1.6,2.03])assert.equal(ray(25,y,24.9,1),undefined);
});
