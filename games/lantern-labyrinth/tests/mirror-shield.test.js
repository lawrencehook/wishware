'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../../../libs/three-0.128.0/three.min.js');
const {vertical}=require('../dungeon-sight');
const {create}=require('../mirror-shield');

function setup(){
    const camera=new T.PerspectiveCamera(68,16/9,.06,80);
    const rig=create(T,camera),mesh=camera.children[0];
    function project(time,age=null,reduced=false){
        rig.update(time,age,reduced);
        camera.updateMatrixWorld(true);
        const p=new T.Vector3();
        let calls=0,near=Infinity,right=-Infinity,top=-Infinity;
        camera.traverseVisible(m=>{
            if(!m.isMesh)return;
            calls++;
            const a=m.geometry.attributes.position;
            for(let i=0;i<a.count;i++){
                p.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);
                near=Math.min(near,-p.z);
                p.project(camera);
                right=Math.max(right,p.x);
                top=Math.max(top,p.y);
            }
        });
        return {calls,near,right,top};
    }
    return {camera,rig,mesh,project};
}

test('one Warden guard fits the live bow camera and leaves the centre of the lane visible',()=>{
    const {camera,rig,mesh,project}=setup();
    assert.ok(!mesh.visible);
    assert.equal(mesh.castShadow,false);
    assert.ok(mesh.geometry.index.count/3<3800);
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    assert.ok(!Array.isArray(mesh.material));
    const version=mesh.geometry.attributes.position.version;
    for(const aspect of [390/844,320/568,1,4/3,16/9,844/390,21/9]){
        camera.aspect=aspect;
        camera.fov=vertical(aspect);
        camera.updateProjectionMatrix();
        for(const t of [0,.034,.084,.141,.42,.68,.81,.937]){
            const {calls,near,right,top}=project(t);
            assert.equal(calls,1);
            assert.ok(near>camera.near,'whole sleeve clears the near plane');
            assert.ok(right<-.08&&top<.3,'open sightline at '+aspect);
        }
        const held=project(.2);
        assert.ok(project(.05).top<held.top&&held.top>.04);
        assert.deepEqual(held,project(.68));
        assert.ok(project(.81).top<held.top);
        assert.equal(project(.95).calls,0);
    }
    assert.equal(mesh.geometry.attributes.position.version,version);
    rig.dispose();
});

test('deflect starts at the current wrist pose, clears the bow and leaves no glow on a later raise',()=>{
    const {mesh,rig,project}=setup(),u=mesh.material.uniforms;
    for(const t of [.036,.59]){
        const start=project(t);
        assert.deepEqual(project(t,0),start);
        assert.ok(u.gleam.value>0);
        const lower=project(t+.04,.04);
        assert.ok(lower.top<start.top&&lower.right<-.3);
        assert.ok(u.sweep.value>0);
        assert.equal(project(t+.15,.15).calls,0);
        assert.equal(project(t+.25,.25).calls,0);
    }
    project(.47,.01);
    rig.hide();
    assert.equal(mesh.visible,false);
    assert.equal(project(.32).calls,1);
    assert.equal(u.gleam.value,0);
    rig.dispose();
});

test('reduced motion keeps the mirror steady, with a quiet stationary catch',()=>{
    const {mesh,rig,project}=setup(),u=mesh.material.uniforms;
    const held=project(0,null,true);
    assert.deepEqual(held,project(.68,null,true));
    assert.deepEqual(held,project(.25,.018,true));
    assert.ok(u.gleam.value>0&&u.gleam.value<.5);
    assert.equal(u.sweep.value,0);
    assert.equal(project(.39,.15,true).calls,0);
    assert.equal(project(.71,null,true).calls,0);
    rig.dispose();
});

test('hiding, invalid clocks and disposal leave the camera and bow alone',()=>{
    const {camera,rig,mesh,project}=setup(),bow=new T.Group();
    camera.add(bow);
    let released=0,warmed=0;
    const renderer={compile(object,view){
        assert.equal(view,camera);
        assert.equal(object,mesh);
        assert.equal(object.visible,false);
        warmed++;
    }};
    rig.compile({});
    rig.compile(renderer);
    for(const resource of [mesh.geometry,mesh.material])resource.addEventListener('dispose',()=>released++);
    for(const t of [Infinity,NaN,-1,null])assert.equal(project(t).calls,0);
    project(.31);
    rig.dispose();rig.dispose();
    rig.compile(renderer);
    assert.equal(warmed,1);
    assert.equal(released,2);
    assert.equal(project(.22).calls,0);
    assert.deepEqual(camera.children,[bow]);
    assert.ok(bow.visible&&camera.matrix.equals(new T.Matrix4()));
});
