const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame,THREE}=require('./harness');
const {enemyHit}=require('../combat');

// Trace through the painted pupils, both level and from the actual camera.
// Use the live bow's entire aim ray. A short segment can end in front of
// the hit sphere when a large creature leans toward us at close range.
function checkAim(api,rig,e){
    rig.eyes.geometry.computeBoundingBox();
    rig.eyes.updateWorldMatrix(true,false);
    const eye=rig.eyes.localToWorld(rig.eyes.geometry.boundingBox.getCenter(new THREE.Vector3()));
    api.updateCamera(0);
    const camera=api.state.camera.position;
    for(const from of [camera,camera.clone().setY(eye.y)]){
        const to=eye.clone().sub(from).setLength(65).add(from);
        assert.ok(enemyHit(from,to,e)?.headshot,e.name+' still takes a headshot through the eyes');
    }
}

// Run the real floor's combat controller and renderer sync from the same
// practice links as the contact sheet, leaving all the attack clocks intact.
function watch(t,model,motion=true){
    const moment={33:'lookout',36:'embers',37:'guardian'}[model];
    const game=openGame({town:true,motion,query:'?opening='+(model===36?2:1)+'&moment='+moment+'#playtest'});
    t.after(()=>{game.window.close();assert.deepEqual(game.errors,[])});
    const {api}=game,{combat:run,world}=api.state;
    const e=run.enemies.find(e=>model===37?e.model===37:e.id===run.encounterSite.lead);
    assert.equal(e.model,model);
    const {x,z}=api.position;
    assert.equal(run.time,0);
    assert.equal(run.health,run.maxHealth);
    assert.ok(Math.hypot(x-e.x,z-e.z)<e.notice);
    assert.ok(run.canStand(x,z,.32)&&run.clearLine({x,z},e));
    api.syncCombat();
    const rig=world.children.find(o=>o.userData.strikeTarget===e).userData;
    const left=rig.limbs[0].arm,right=rig.limbs[1].arm;
    const reach=condition=>{
        for(let i=0;i<130;i++){
            run.update(1/30,api.position);
            api.syncCombat();
            if(condition())return;
        }
        assert.fail('missed '+e.name+' pose');
    };
    return {rig,run,e,left,right,reach,api};
}

test('west bridge lookout lifts one hand to the alarm, drops both on broken sight',t=>{
    const {rig,e,run,left,right,reach,api}=watch(t,33);
    reach(()=>e.signal>0&&e.signal-run.time<.35);
    assert.ok(rig.beacon.visible&&right.rotation.z>2.5&&left.rotation.z<-1.2);
    assert.equal(rig.body.children.length,4);
    assert.ok(rig.body.position.y>.05);
    checkAim(api,rig,e);
    const clearLine=run.clearLine.bind(run);
    run.clearLine=(a,b)=>a!==api.position&&b!==api.position&&clearLine(a,b);
    reach(()=>!e.signal);
    assert.ok(!e.called&&!rig.beacon.visible);
    assert.equal(rig.body.rotation.z,0);
    assert.ok(right.rotation.z<.3);
});

test('alcove moth braces before Embers, then downstrokes only at ignition',t=>{
    const {rig,e,run,right,reach,api}=watch(t,36);
    let tracked=0;
    function tracksMark(){
        if(run.fire?.id!==e.id||run.fire.kind!=='Embers'||!run.fire.initial)return;
        const target=Math.atan2(e.x-run.fire.x,e.z-run.fire.z);
        const facing=rig.body.parent.rotation.y+rig.body.rotation.y;
        assert.ok(Math.cos(facing-target)>.9999,'mark stays in front through each sidestep');
        checkAim(api,rig,e);
        tracked++;
    }
    reach(()=>{
        tracksMark();
        return run.fire?.id===e.id&&run.fire.kind==='Embers'&&run.fire.next-run.time<.35;
    });
    assert.ok(run.fire.initial&&!e.markClock);
    assert.equal(rig.body.children.length,4);
    assert.ok(right.rotation.z>.7&&rig.body.position.y>.1);
    reach(()=>{tracksMark();return !run.fire.initial});
    assert.ok(tracked>30);
    assert.ok(right.rotation.z<-.4&&rig.body.position.y<-.06);
    reach(()=>run.fire.pulses===1);
    assert.equal(rig.body.rotation.y,0);
    assert.ok(Math.abs(right.rotation.z)<.15&&Math.abs(rig.body.position.y)<.03);
});

test('guardian draws both fists up, follows through on the close bell, then settles',t=>{
    const {rig,e,left,right,reach,api}=watch(t,37);
    reach(()=>e.bellClock>0&&e.bellClock<.3);
    assert.equal(rig.body.children.length,6);
    assert.ok(left.rotation.z<-.8&&right.rotation.x>2.7);
    assert.ok(rig.body.scale.y<e.height);
    checkAim(api,rig,e);
    reach(()=>e.bellClock===0);
    assert.ok(right.rotation.x>1&&right.rotation.x<1.4&&rig.body.rotation.x<-.1);
    checkAim(api,rig,e);
    reach(()=>e.attack<.95);
    assert.equal(rig.body.scale.y,e.height);
    assert.ok(right.rotation.x<.4);
});

test('a headshot interrupt cannot replay a phantom bell strike during the cooldown',t=>{
    const {run,e,right,reach,api}=watch(t,37);
    reach(()=>e.bellClock>0&&e.bellClock<.38);
    assert.ok(right.rotation.x>2.5);
    run.hurtEnemy(e,1,true,api.position);
    assert.equal(e.bellClock,0);
    reach(()=>{
        assert.ok(right.rotation.x<.36);
        return e.attack<.95;
    });
});

test('reduced motion holds one alarm pose with a steady beacon, then restores the resting shoulder',t=>{
    const {rig,e,run,right,reach,api}=watch(t,33,false);
    const resting=right.rotation.z;
    reach(()=>e.signal>0&&e.signal-run.time<.35);
    assert.ok(rig.beacon.visible);
    assert.equal(rig.beacon.scale.x,.25);
    assert.equal(rig.eyes.scale.y,1);
    assert.equal(rig.eyes.position.x,0);
    const arm=right.rotation.z,lift=rig.body.position.y;
    assert.ok(arm>2.5 && lift>0);
    for(let i=0;i<7;i++){
        run.update(1/30,api.position);
        api.syncCombat();
        assert.ok(e.signal&&rig.beacon.visible);
        assert.equal(rig.beacon.scale.x,.25);
        assert.equal(right.rotation.z,arm);
        assert.equal(rig.body.position.y,lift);
    }
    reach(()=>!e.signal);
    assert.ok(!rig.beacon.visible);
    assert.equal(right.rotation.z,resting);
    assert.equal(rig.body.position.y,0);
});
