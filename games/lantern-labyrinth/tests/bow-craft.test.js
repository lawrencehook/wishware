const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,THREE:T}=require('./harness');
const {BOWS}=require('../combat');
const {build}=require('../bow-craft');
const {bows}=require('../vault-lighting');

test('four equipment studies use the live bows and reuse their own fittings',()=>{
    const {bow,pose,string,arrow}=build(T);
    assert.deepEqual(bows.map(row=>row.id),Object.keys(BOWS));
    const shapes=new Set(),material=new Set();
    for(const {id} of bows){
        pose(id,0);
        const body=bow.getObjectByName('Stave '+id);
        const geo=body.geometry;
        assert.ok(geo.index.count/3<3200);
        for(const a of Object.values(geo.attributes))assert.ok(a.array.every(Number.isFinite));
        assert.equal(geo.attributes.position.count,geo.attributes.color.count);
        assert.ok(geo.morphTargetsRelative);
        assert.ok(geo.morphAttributes.position.every(a=>a.count===geo.attributes.position.count));
        shapes.add(geo);material.add(body.material);
        const version=string.geometry.attributes.position.version;
        pose(id,0);
        assert.equal(string.geometry.attributes.position.version,version);
    }
    assert.equal(shapes.size,4);
    assert.equal(material.size,1);
    pose('balanced',.7);
    assert.ok(shapes.has(bow.getObjectByName('Stave balanced').geometry));
    const held=bow.children.filter(o=>o.isMesh);
    assert.equal(held.length,2,'one stave and one arrow mesh');
    assert.ok(held.includes(arrow)&&held.includes(bow.getObjectByName('Stave balanced')));
});

test('a hundred draw positions keep both half strings taut and attached to the moving nocks',()=>{
    const {bow,pose,string,arrow}=build(T);
    const line=string.geometry.attributes.position,point=i=>new T.Vector3().fromBufferAttribute(line,i);
    for(const {id} of bows){
        pose(id,0);
        const body=bow.getObjectByName('Stave '+id),g=body.geometry;
        const nockIndices=sign=>Array.from(g.attributes.position.array)
            .flatMap((v,i)=>i%3===1&&Math.abs(v-sign*.62)<.0001?[(i-1)/3]:[]);
        const nocks=[nockIndices(-1),nockIndices(1)];
        for(let step=0;step<100;step++){
            pose(id,step/99);
            assert.ok(arrow.position.distanceTo(point(1))<1e-6);
            for(let tip=0;tip<2;tip++){
                const end=point(tip*2);
                assert.ok(Math.abs(end.distanceTo(point(1))-.62)<1e-6);
                const centre=new T.Vector3();
                for(const i of nocks[tip]){
                    centre.add(new T.Vector3().fromBufferAttribute(g.attributes.position,i));
                    g.morphAttributes.position.forEach((a,k)=>centre.addScaledVector(
                        new T.Vector3().fromBufferAttribute(a,i),body.morphTargetInfluences[k]));
                }
                centre.divideScalar(nocks[tip].length);
                assert.ok(centre.distanceTo(end)<1e-6);
            }
        }
    }
});

test('portrait and landscape tilt the same rig around an identical physical arrow rest',t=>{
    const g=openGame({query:'?opening=2&kit=1&bow=quick#playtest'});
    t.after(()=>g.window.close());
    g.api.start();
    const {camera,bow,bowString,weaponRig,leftArm}=g.api.state;
    const sleeve=leftArm.userData.lower;
    assert.ok(sleeve.geometry.parameters.height>0&&sleeve.scale.y>0);
    assert.ok(bow.getObjectByName('Stave quick'));
    assert.equal(bow.parent,weaponRig);
    assert.ok(g.api.shoot());g.api.animateBow(.155);
    for(const aspect of [390/844,1,1.5,16/9]){
        camera.aspect=aspect;camera.updateProjectionMatrix();
        g.api.animateBow(0);
        camera.updateMatrixWorld(true);
        const nock=bowString.localToWorld(new T.Vector3().fromBufferAttribute(bowString.geometry.attributes.position,2)).project(camera);
        assert.ok(nock.x>-.99&&nock.x<-.12&&Math.abs(nock.y)<1);
        const rest=camera.worldToLocal(bow.localToWorld(new T.Vector3(0,0,-.13)));
        assert.ok(rest.distanceTo(new T.Vector3(-.22,-.32,-.7405))<1e-6);
    }
    assert.deepEqual(g.errors,[]);
});

test('wood and hide share one small pigment map and keep it through every pose',()=>{
    const craft=require('../bow-craft');
    const {bow,pose,grip,arrow}=build(T),piece=craft.glove(T,true);
    const map=piece.sleeve.material.map;
    assert.ok(map.isDataTexture && map.generateMipmaps);
    assert.equal(map,piece.hand.material.map);
    assert.ok(map.image.data.byteLength<=512*1024);
    assert.equal(map.magFilter,T.LinearFilter);
    const version=map.version;
    for(const {id} of bows){
        pose(id,.84);
        const body=bow.getObjectByName('Stave '+id);
        assert.equal(body.material.map,map);
        for(const mesh of [body,piece.sleeve,piece.hand]){
            const {position,uv}=mesh.geometry.attributes;
            assert.equal(position.count,uv.count);
            assert.ok(uv.array.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
            for(let i=0;i<uv.count;i++)assert.equal(uv.getX(i)<.5,mesh===body);
        }
    }
    assert.equal(map.version,version);
    assert.ok(grip.x<-.035&&grip.y<-.05);
    assert.ok(arrow.isMesh&&arrow.geometry.index.count/3<320);
    for(const held of [false,true]){
        const shot=craft.broadhead(T,held);
        assert.ok(shot.geometry.index.array.every(i=>i<shot.geometry.attributes.position.count));
        assert.equal(shot.geometry.attributes.position.count,shot.geometry.attributes.color.count);
    }
});
