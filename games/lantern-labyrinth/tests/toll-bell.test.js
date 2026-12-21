const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const T = require('../../../libs/three-0.128.0/three.min.js');
const Bell = require('../toll-bell');
const Floor = require('../campaign-floor');
const {Run,ECHO_DELAY} = require('../combat');

function rig(t, factory = Bell) {
    const exit = new T.Group();
    const update = factory.build(T,exit);
    const bell = exit.getObjectByName('Shift bell');
    const clapper = exit.getObjectByName('Clapper');
    const glow = exit.getObjectByName('Six lights and the family mark');
    t.after(() => {
        const mats = new Set();
        exit.traverse(o => {
            if (!o.isMesh) return;
            o.geometry.dispose();
            mats.add(o.material);
        });
        for (const m of mats) m.dispose();
    });
    return {exit,update,bell,clapper,glow};
}

test('the actual 1.35-second first response drives the swing and an interrupt cancels it', t => {
    const {bell,clapper,glow,update} = rig(t);
    const run = new Run(Floor.create('rowan-5',5),5);
    const guardian = run.bronzeToll;
    run.enemies = [guardian];
    const p = {x:guardian.x-6.4,z:guardian.z,y:0};
    const sync = () => update(run.time,guardian.echoClock,!run.exitLocked,false);
    sync();
    assert.equal(glow.visible,false);
    run.update(1/30,p);
    sync();
    assert.equal(guardian.echoClock,1.35);
    assert.ok(glow.visible && glow.geometry.drawRange.start === 0);
    const start = bell.material.emissiveIntensity;
    run.update(ECHO_DELAY/4,p);
    sync();
    const angle = bell.rotation.z;
    assert.ok(angle>.2 && clapper.rotation.z + angle < 0);
    assert.ok(bell.material.emissiveIntensity > start);
    update(run.time + 10,guardian.echoClock,false,false);
    assert.equal(bell.rotation.z,angle,'elapsed render time cannot advance the attack');
    run.update(ECHO_DELAY/2,p);
    sync();
    assert.ok(bell.rotation.z < -.2);
    run.hurtEnemy(guardian,1,true,p,'balanced');
    sync();
    assert.equal(glow.visible,false);
    assert.equal(bell.rotation.z,0);
    assert.equal(clapper.rotation.z,0);
    assert.equal(bell.material.emissiveIntensity,0);
    assert.ok(run.exitLocked);
});

test('both exit routes reveal the stitched mark and six separate tag windows on both faces', t => {
    for (const byChest of [false,true]) {
        const {update,glow,exit} = rig(t);
        const run = new Run(Floor.create('rowan-5',5),5);
        const guardian = run.bronzeToll;
        update(0,0,false,false);
        if (byChest) {
            run.openChest(run.chests[0]);
            run.openChest(run.chests[2]);
        } else run.hurtEnemy(guardian,guardian.health);
        assert.equal(run.bellStage,byChest ? 3 : 2);
        const lengths = new Set();
        for (let n=0; n<6; n++) {
            update(n*.11,guardian.echoClock,!run.exitLocked,false);
            assert.ok(glow.visible && glow.geometry.drawRange.start > 0);
            lengths.add(glow.geometry.drawRange.count);
        }
        assert.equal(lengths.size,6);
        const {start,count} = glow.geometry.drawRange;
        assert.equal(start+count,glow.geometry.index.count);
        exit.updateMatrixWorld(true);
        for (const s of [-1,1]) {
            const view = (x,y) => new T.Raycaster(new T.Vector3(x,y,s),new T.Vector3(0,0,-s)).intersectObject(glow)[0];
            for (const x of [-1,1]) for (const [u,v] of [[.994,3.578],[.969,3.989],[.871,4.382]]) {
                assert.ok(view(x*u,v));
            }
            const fabric = glow.geometry.attributes.color;
            const patch = (x,y) => fabric.getX(view(x*s,4.014+y).face.a);
            assert.ok(patch(-.087,-.087) < patch(.087,-.087),'scorch remains at the lower left');
        }
    }
});

test('muted, reduced-motion and restored browser states retain the distinction without animation',t => {
    const world = vm.createContext({});
    for (const file of ['heritage-town.js','toll-bell.js']) {
        vm.runInContext(fs.readFileSync(require.resolve('../'+file),'utf8'),world,{filename:file});
    }
    const {update,bell,clapper,glow} = rig(t,world.TollBell);
    update(10,1.35,false,true);
    const warm = bell.material.emissiveIntensity;
    update(11,.3,false,true);
    assert.ok(glow.visible && warm>0);
    assert.equal(bell.rotation.z,0);
    assert.equal(clapper.rotation.z,0);
    assert.equal(bell.material.emissiveIntensity,warm);
    update(12,0,true,true);
    const complete = {...glow.geometry.drawRange};
    assert.equal(complete.start+complete.count,glow.geometry.index.count);
    const restored = rig(t);
    restored.update(12,0,true,false);
    assert.deepEqual(restored.glow.geometry.drawRange,complete);
});

test('the assembly fits the overhead bay throughout the swing with no lights or dynamic buffers', t => {
    const {update,exit} = rig(t);
    const v = new T.Vector3();
    for (let i=0; i<=60; i++) {
        update(i/30,Math.max(0,ECHO_DELAY-i/30),i>42,false);
        exit.updateMatrixWorld(true);
        let draws = 0, faces = 0;
        exit.traverseVisible(o => {
            assert.ok(!o.isLight);
            if (!o.isMesh) return;
            assert.ok(!o.castShadow && o.userData.noBatch && !Array.isArray(o.material));
            assert.equal(o.geometry.groups.length,0);
            draws++;
            faces += Math.min(o.geometry.drawRange.count,o.geometry.index.count)/3;
            const p = o.geometry.attributes.position;
            assert.equal(p.version,0);
            for (let k=0; k<p.count; k++) {
                v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld);
                assert.ok(v.y >= 3.32 && v.y <= 4.72 && Math.abs(v.x) < 1.25 && Math.abs(v.z) < .66);
            }
        });
        assert.ok(draws <= 4 && faces < 3200);
    }
});

test('the striker nearly touches the inside of the casting at each end of the swing', t => {
    const {update,bell,clapper} = rig(t);
    const shell = new T.Mesh(bell.geometry,bell.material);
    const points = clapper.geometry.attributes.position;
    const ray = new T.Raycaster();
    for (const fraction of [.25,.75]) {
        update(0,ECHO_DELAY*fraction,false,false);
        clapper.updateMatrix();
        let clearance = Infinity;
        for (let i=0; i<points.count; i++) {
            // Work in the bell's frame. Shoot from its axis to the inside
            // wall, ignoring the freely hanging tip below the mouth.
            const v = new T.Vector3().fromBufferAttribute(points,i).applyMatrix4(clapper.matrix);
            if (v.y > -.6 || v.y < -1.012) continue;
            ray.ray.origin.set(0,v.y,0);
            ray.ray.direction.set(v.x,0,v.z).normalize();
            const hit = ray.intersectObject(shell)[0];
            clearance = Math.min(clearance,hit.distance - Math.hypot(v.x,v.z));
        }
        assert.ok(clearance >= 0 && clearance < .01);
    }
});
